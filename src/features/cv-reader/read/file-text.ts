// A CV file to its text, on this device (spec FR-3, FR-4, FR-8, FR-11): a text file as it is; a PDF through pdf.js,
// downloaded from this site only when a PDF is read, its first ten pages, the line ends it gives kept (the reader
// decides line by line). Anything else, or a file over 20 MB, is refused before a byte of it is read.

export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_PAGES = 10;
// Under this many letters a file is no CV (a scanned PDF has none).
export const MIN_CHARACTERS = 200;

export type FileProblem = "type" | "size" | "protected" | "damaged";

export class CvFileError extends Error {
  constructor(readonly problem: FileProblem) {
    super(problem);
    this.name = "CvFileError";
  }
}

type PdfJs = Pick<typeof import("pdfjs-dist"), "getDocument">;

const isPdf = (file: File) =>
  /\.pdf$/i.test(file.name) || file.type === "application/pdf";
const isText = (file: File) =>
  /\.(txt|md)$/i.test(file.name) || file.type.startsWith("text/");

// The browser's pdf.js, its worker bundled from this site (no CDN), made once.
let browserPdf: Promise<PdfJs> | null = null;
function loadBrowserPdf(): Promise<PdfJs> {
  browserPdf ??= import("pdfjs-dist").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerPort = new Worker(
      new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
      { type: "module" },
    );
    return pdfjs;
  });
  return browserPdf.catch((error: unknown) => {
    browserPdf = null;
    throw error;
  });
}

async function pdfText(file: File, pdfjs: PdfJs): Promise<string> {
  const loading = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });
  let document;
  try {
    document = await loading.promise;
  } catch (error) {
    void loading.destroy();
    const name = error instanceof Error ? error.name : "";
    if (name === "PasswordException") throw new CvFileError("protected");
    if (name === "InvalidPDFException") throw new CvFileError("damaged");
    throw error;
  }
  try {
    const pages: string[] = [];
    for (let i = 1; i <= Math.min(document.numPages, MAX_PAGES); i++) {
      const content = await (await document.getPage(i)).getTextContent();
      pages.push(
        content.items
          .map((item) =>
            "str" in item ? `${item.str}${item.hasEOL ? "\n" : " "}` : " ",
          )
          .join(""),
      );
    }
    return pages.join("\n");
  } finally {
    void loading.destroy();
  }
}

// The file's text; `loadPdf` is the browser's pdf.js unless a test gives Node's.
export async function fileText(
  file: File,
  loadPdf: () => Promise<PdfJs> = loadBrowserPdf,
): Promise<string> {
  const pdf = isPdf(file);
  if (!pdf && !isText(file)) throw new CvFileError("type");
  if (file.size > MAX_BYTES) throw new CvFileError("size");
  return pdf ? pdfText(file, await loadPdf()) : file.text();
}
