/** Converts an uploaded resume (PDF or DOCX) to Markdown in the browser; nothing is uploaded here. */

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
/** The backend's request limit for the Markdown body. */
export const MAX_MARKDOWN_CHARS = 100_000;

export class ResumeFileError extends Error {}

type Kind = "pdf" | "docx";

function kindOf(file: File): Kind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
  if (
    name.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  return null;
}

async function convert(kind: Kind, data: ArrayBuffer): Promise<string> {
  if (kind === "pdf") return (await import("@/features/skills/resume/pdf")).pdfToText(data);
  const mammoth = await import("mammoth/mammoth.browser");
  return (await mammoth.convertToMarkdown({ arrayBuffer: data })).value;
}

export async function resumeToMarkdown(file: File): Promise<string> {
  const kind = kindOf(file);
  if (!kind) throw new ResumeFileError("Choose a PDF or DOCX file.");
  if (file.size > MAX_RESUME_BYTES) throw new ResumeFileError("The file is larger than 5 MB.");
  let text: string;
  try {
    text = await convert(kind, await file.arrayBuffer());
  } catch {
    throw new ResumeFileError(
      "This file could not be read. It may be corrupt or password-protected.",
    );
  }
  const markdown = text.trim();
  if (!markdown) {
    throw new ResumeFileError("No readable text found. Scanned resumes are not supported.");
  }
  return markdown.slice(0, MAX_MARKDOWN_CHARS);
}
