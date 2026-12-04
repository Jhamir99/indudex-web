// Writes the CV reader's test files into src/features/cv-reader/test-fixtures/ (007-cv-reader T004): PDFs written
// here by hand, byte by byte, so no PDF tool is needed and each file holds exactly what its test says.
//
//   node scripts/cv-pdfs.mts
//
// - cv-en.pdf: the legacy's English CV over two pages (Helvetica, one line of text per PDF line).
// - cv-long.pdf: 11 pages; page 11 alone names "Electrical engineer" (read only to its tenth page, spec FR-3).
// - cv-scanned.pdf: one page holding only a picture, no text (spec FR-8).
// - cv-protected.pdf: the English CV under the standard security handler (RC4, 40 bits), user password "secret".
// - cv-damaged.pdf: a PDF header and nothing a reader can use.
// - cv-en.txt: the English CV as text; cv.docx: a few bytes under a Word name (refused by its type).
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const OUT = resolve(
  import.meta.dirname,
  "../src/features/cv-reader/test-fixtures",
);

export const ENGLISH_CV = `Jane Doe
Naval architect with 2 years in offshore mooring design.
EXPERIENCE
Mooring Engineer, Acme Offshore, 2024-2026
Naval Architect (graduate), Shipyard BV, 2023-2024
EDUCATION
MSc Naval Architecture and Marine Engineering, Delft University of Technology, 2023
BSc Mechanical Engineering, University of Cadiz, 2021
LANGUAGES
Spanish (native), English (C1), Dutch (A2)
SKILLS
OrcaFlex, AutoCAD, Python`;

// A string in a PDF literal, Latin-1 (WinAnsi covers the CVs' letters).
const literal = (text: string) =>
  `(${text.replace(/[\\()]/g, (c) => `\\${c}`)})`;

// One page's content: each line placed on its own line.
const textStream = (lines: readonly string[]) =>
  [
    "BT /F1 11 Tf 14 TL 50 790 Td",
    ...lines.map((line) => `${literal(line)} '`),
    "ET",
  ].join("\n");

// RC4, for the standard security handler (Node's OpenSSL may not offer it).
function rc4(key: Buffer, data: Buffer): Buffer {
  const s = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + s[i]! + key[i % key.length]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
  }
  const out = Buffer.alloc(data.length);
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255;
    j = (j + s[i]!) & 255;
    [s[i], s[j]] = [s[j]!, s[i]!];
    out[n] = data[n]! ^ s[(s[i]! + s[j]!) & 255]!;
  }
  return out;
}
const md5 = (...parts: Buffer[]) =>
  createHash("md5").update(Buffer.concat(parts)).digest();
const PAD = Buffer.from(
  "28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a",
  "hex",
);
const padded = (password: string) =>
  Buffer.concat([Buffer.from(password, "latin1"), PAD]).subarray(0, 32);

interface Encryption {
  key: Buffer;
  dictionary: string;
}
// Revision 2 of the standard security handler (PDF 1.7, 7.6.3): algorithms 2, 3 and 4.
function encryption(user: string, owner: string, id: Buffer): Encryption {
  const permissions = -4;
  const o = rc4(md5(padded(owner)).subarray(0, 5), padded(user));
  const p = Buffer.alloc(4);
  p.writeInt32LE(permissions);
  const key = md5(padded(user), o, p, id).subarray(0, 5);
  const u = rc4(key, PAD);
  return {
    key,
    dictionary: `<< /Filter /Standard /V 1 /R 2 /Length 40 /P ${permissions} /O <${o.toString("hex")}> /U <${u.toString("hex")}> >>`,
  };
}
const objectKey = (key: Buffer, number: number) => {
  const extra = Buffer.from([
    number & 255,
    (number >> 8) & 255,
    (number >> 16) & 255,
    0,
    0,
  ]);
  return md5(key, extra).subarray(0, Math.min(key.length + 5, 16));
};

// A whole PDF: the catalogue, the pages, a font, each page's content (and a picture when asked).
function pdf(
  pages: readonly { lines?: readonly string[]; picture?: boolean }[],
  { password }: { password?: string } = {},
): Buffer {
  const id = md5(Buffer.from(JSON.stringify(pages)));
  const secured = password ? encryption(password, "owner", id) : null;
  const objects: Buffer[] = [];
  const add = (body: string | Buffer) => {
    objects.push(Buffer.isBuffer(body) ? body : Buffer.from(body, "latin1"));
    return objects.length;
  };
  const stream = (dictionary: string, data: Buffer) => {
    const number = objects.length + 1;
    const bytes = secured ? rc4(objectKey(secured.key, number), data) : data;
    return add(
      Buffer.concat([
        Buffer.from(
          `<< ${dictionary} /Length ${bytes.length} >>\nstream\n`,
          "latin1",
        ),
        bytes,
        Buffer.from("\nendstream", "latin1"),
      ]),
    );
  };
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add(""); // the pages, filled once their numbers are known
  const font = add(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  );
  const kids: number[] = [];
  for (const page of pages) {
    const picture = page.picture
      ? stream(
          "/Type /XObject /Subtype /Image /Width 8 /Height 8 /ColorSpace /DeviceGray /BitsPerComponent 8",
          Buffer.alloc(64, 128),
        )
      : null;
    const content = stream(
      "",
      Buffer.from(
        page.picture
          ? "q 400 0 0 400 100 300 cm /Im1 Do Q"
          : textStream(page.lines ?? []),
        "latin1",
      ),
    );
    const resources = picture
      ? `<< /XObject << /Im1 ${picture} 0 R >> >>`
      : `<< /Font << /F1 ${font} 0 R >> >>`;
    kids.push(
      add(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources ${resources} /Contents ${content} 0 R >>`,
      ),
    );
  }
  objects[1] = Buffer.from(
    `<< /Type /Pages /Kids [${kids.map((kid) => `${kid} 0 R`).join(" ")}] /Count ${kids.length} >>`,
    "latin1",
  );
  const encrypt = secured ? add(secured.dictionary) : null;

  const parts: Buffer[] = [
    Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1"),
  ];
  let at = parts[0]!.length;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(at);
    const chunk = Buffer.concat([
      Buffer.from(`${i + 1} 0 obj\n`, "latin1"),
      body,
      Buffer.from("\nendobj\n", "latin1"),
    ]);
    parts.push(chunk);
    at += chunk.length;
  });
  const xref = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n `),
    "trailer",
    `<< /Size ${objects.length + 1} /Root 1 0 R${encrypt ? ` /Encrypt ${encrypt} 0 R` : ""} /ID [<${id.toString("hex")}> <${id.toString("hex")}>] >>`,
    "startxref",
    String(at),
    "%%EOF",
    "",
  ].join("\n");
  parts.push(Buffer.from(xref, "latin1"));
  return Buffer.concat(parts);
}

const lines = ENGLISH_CV.split("\n");
const write = (name: string, data: Buffer | string) =>
  writeFileSync(resolve(OUT, name), data);

write(
  "cv-en.pdf",
  pdf([{ lines: lines.slice(0, 6) }, { lines: lines.slice(6) }]),
);
write(
  "cv-long.pdf",
  pdf([
    { lines },
    ...Array.from({ length: 9 }, (_, i) => ({
      lines: [`Project ${i + 1}: offshore mooring analysis and reporting.`],
    })),
    { lines: ["Electrical engineer, Iberdrola, 2026"] },
  ]),
);
write("cv-scanned.pdf", pdf([{ picture: true }]));
write("cv-protected.pdf", pdf([{ lines }], { password: "secret" }));
write("cv-damaged.pdf", "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages\n");
write("cv-en.txt", `${ENGLISH_CV}\n`);
write("cv.docx", Buffer.from("504b0304140000000000", "hex"));
console.log(`wrote the CV fixtures into ${OUT}`);
