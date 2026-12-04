// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { CvFileError, fileText, MAX_BYTES } from "./file-text";

// The fixtures are written by scripts/cv-pdfs.mts; pdf.js's Node build reads them (the browser's needs a Worker).

const fixture = (name: string, type = "") =>
  new File(
    [
      readFileSync(
        join(process.cwd(), "src/features/cv-reader/test-fixtures", name),
      ),
    ],
    name,
    { type },
  );
const nodePdf = () => import("pdfjs-dist/legacy/build/pdf.mjs");
const problemOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return "read";
  } catch (error) {
    return error instanceof CvFileError ? error.problem : String(error);
  }
};

describe("a CV's text (spec FR-3)", () => {
  it("reads a PDF's pages with their line ends", async () => {
    const text = await fileText(
      fixture("cv-en.pdf", "application/pdf"),
      nodePdf,
    );
    expect(text).toContain(
      "Naval Architect (graduate), Shipyard BV, 2023-2024\n",
    );
    expect(text).toContain("Spanish (native), English (C1), Dutch (A2)");
    expect(text.split("\n").filter(Boolean)).toHaveLength(12);
  });

  it("reads a long PDF to its tenth page only", async () => {
    const text = await fileText(fixture("cv-long.pdf"), nodePdf);
    expect(text).toContain("Project 9:");
    expect(text).not.toContain("Electrical engineer");
  });

  it("reads a text file as it is, without pdf.js", async () => {
    const loadPdf = vi.fn(nodePdf);
    const text = await fileText(fixture("cv-en.txt", "text/plain"), loadPdf);
    expect(text).toBe(
      readFileSync(
        join(process.cwd(), "src/features/cv-reader/test-fixtures/cv-en.txt"),
        "utf8",
      ),
    );
    expect(loadPdf).not.toHaveBeenCalled();
  });

  it("finds no text in a scanned PDF (spec FR-8)", async () => {
    expect((await fileText(fixture("cv-scanned.pdf"), nodePdf)).trim()).toBe(
      "",
    );
  });
});

describe("files it does not read (spec FR-3, FR-11)", () => {
  it("refuses a Word document or a picture before reading it", async () => {
    const loadPdf = vi.fn(nodePdf);
    expect(await problemOf(fileText(fixture("cv.docx"), loadPdf))).toBe("type");
    expect(
      await problemOf(
        fileText(new File(["x"], "photo.jpg", { type: "image/jpeg" }), loadPdf),
      ),
    ).toBe("type");
    expect(loadPdf).not.toHaveBeenCalled();
  });

  it("refuses a file over 20 MB before reading it", async () => {
    const loadPdf = vi.fn(nodePdf);
    const big = new File([new Uint8Array(MAX_BYTES + 1)], "cv.pdf");
    expect(await problemOf(fileText(big, loadPdf))).toBe("size");
    expect(loadPdf).not.toHaveBeenCalled();
  });

  it("tells a protected PDF from a damaged one", async () => {
    expect(
      await problemOf(fileText(fixture("cv-protected.pdf"), nodePdf)),
    ).toBe("protected");
    expect(await problemOf(fileText(fixture("cv-damaged.pdf"), nodePdf))).toBe(
      "damaged",
    );
  });
});
