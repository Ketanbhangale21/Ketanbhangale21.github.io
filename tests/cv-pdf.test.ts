import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const PDF = new URL("../public/Ketan_Bhangale_CV.pdf", import.meta.url);

// Same rule as content.test.ts; the real number never appears in this public repo.
const PHONE = /\+?91[-\s]?\d{5}|\b\d{10}\b/;

function pdfText(): string {
  try {
    return execFileSync("pdftotext", ["-q", PDF.pathname, "-"], { encoding: "utf8" });
  } catch {
    // macOS without poppler: read the text layer with PDFKit (CI installs poppler-utils instead).
    const jxa = `ObjC.import("PDFKit"); $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(${JSON.stringify(PDF.pathname)})).string.js`;
    return execFileSync("osascript", ["-l", "JavaScript", "-e", jxa], { encoding: "utf8" });
  }
}

describe("public CV PDF", () => {
  it("cv pdf exists, is a PDF, and has no phone number", () => {
    expect(existsSync(PDF)).toBe(true);
    expect(readFileSync(PDF).subarray(0, 4).toString()).toBe("%PDF");
    const text = pdfText();
    expect(text).toMatch(/ketan bhangale/i);
    expect(text).not.toMatch(PHONE);
  });
});
