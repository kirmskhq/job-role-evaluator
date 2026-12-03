"use client";

/**
 * Reads a CV file in the browser and returns its text. The file never leaves the device:
 * only the extracted text is sent (with the job ad) when the person presses Evaluate.
 */
export const MAX_CV_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_PAGES = 5;
export const MAX_CV_CHARS = 15_000;

export class CvFileError extends Error {}

async function pdfToText(buf: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, MAX_PAGES); i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let line = "";
    const lines: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        lines.push(line);
        line = "";
      } else line += " ";
    }
    if (line.trim()) lines.push(line);
    pages.push(lines.join("\n"));
  }
  await doc.cleanup?.();
  return pages.join("\n\n");
}

async function docxToText(buf: ArrayBuffer): Promise<string> {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ arrayBuffer: buf });
  return value;
}

export async function readCvFile(file: File): Promise<string> {
  if (file.size > MAX_CV_BYTES) throw new CvFileError("That file is over 2 MB. Try a smaller file or paste the text.");
  const name = file.name.toLowerCase();
  const buf = await file.arrayBuffer();
  let text: string;
  try {
    if (name.endsWith(".pdf") || file.type === "application/pdf") text = await pdfToText(buf);
    else if (name.endsWith(".docx")) text = await docxToText(buf);
    else throw new CvFileError("Please upload a PDF or Word (.docx) file.");
  } catch (e) {
    if (e instanceof CvFileError) throw e;
    console.error(e);
    throw new CvFileError("We couldn't read that file. Try another file or paste the text.");
  }
  text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 50) {
    throw new CvFileError("We couldn't find text in that file. If it's a scanned PDF, paste the text instead.");
  }
  return text.slice(0, MAX_CV_CHARS);
}
