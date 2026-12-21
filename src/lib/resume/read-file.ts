const MAX_BYTES = 8 * 1024 * 1024;

/** A problem the recruiter can act on. The message is shown as it is. */
export class ResumeFileError extends Error {}

type TextPiece = { str: string; hasEOL: boolean; transform: number[] };

async function readPdf(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data });
  try {
    const document = await task.promise;
    const lines: string[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const content = await (await document.getPage(number)).getTextContent();
      let line = "";
      let lastY: number | undefined;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const piece = item as TextPiece;
        const y = piece.transform[5];
        if (lastY !== undefined && Math.abs(y - lastY) > 3 && line) {
          lines.push(line);
          line = "";
        }
        line += piece.str;
        lastY = y;
        if (piece.hasEOL) {
          lines.push(line);
          line = "";
          lastY = undefined;
        }
      }
      if (line) lines.push(line);
    }
    return lines.join("\n");
  } finally {
    await task.destroy();
  }
}

async function readDocx(data: ArrayBuffer): Promise<string> {
  const { default: mammoth } = await import("mammoth");
  const { value } = await mammoth.convertToHtml({ arrayBuffer: data });
  // Plain text extraction would lose the bullets that separate job titles from duties.
  const html = value.replace(/<li>/g, "<li>• ").replace(/<br\s*\/?>|<\/(?:p|li|h[1-6]|tr)>/g, "$&\n");
  return new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
}

/** Reads resume text inside the browser. The file is never sent anywhere. */
export async function readResumeFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new ResumeFileError("This file is larger than 8 MB. Save a smaller copy and try again.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  let text: string;
  try {
    if (extension === "pdf") text = await readPdf(await file.arrayBuffer());
    else if (extension === "docx") text = await readDocx(await file.arrayBuffer());
    else if (extension === "txt") text = await file.text();
    else throw new ResumeFileError("Use a PDF, DOCX or TXT file.");
  } catch (error) {
    if (error instanceof ResumeFileError) throw error;
    throw new ResumeFileError("This file could not be opened. It may be damaged or locked with a password.");
  }
  if (text.trim().length < 40) {
    throw new ResumeFileError("No text found. This looks like a scanned image, so ask for a text version.");
  }
  return text;
}
