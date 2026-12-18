/** PDF → plain text lines. pdf.js is loaded on demand so it stays out of the main bundle. */

export interface PositionedText {
  text: string;
  x: number;
  y: number;
}

// Items within this many points vertically belong to the same line.
const LINE_TOLERANCE = 3;

/** Groups positioned text fragments into reading-order lines (top to bottom, left to right). */
export function groupIntoLines(items: PositionedText[]): string[] {
  const sorted = [...items]
    .filter((i) => i.text.trim() !== "")
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { y: number; parts: PositionedText[] }[] = [];
  for (const item of sorted) {
    const line = lines.find((l) => Math.abs(l.y - item.y) <= LINE_TOLERANCE);
    if (line) line.parts.push(item);
    else lines.push({ y: item.y, parts: [item] });
  }
  return lines.map((l) =>
    l.parts
      .sort((a, b) => a.x - b.x)
      .map((p) => p.text.trim())
      .join(" "),
  );
}

export async function pdfToText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerSrc } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const task = pdfjs.getDocument({ data: new Uint8Array(data) });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      const items: PositionedText[] = [];
      for (const item of content.items) {
        if ("str" in item) {
          items.push({ text: item.str, x: item.transform[4] ?? 0, y: item.transform[5] ?? 0 });
        }
      }
      pages.push(groupIntoLines(items).join("\n"));
    }
    return pages.join("\n\n");
  } finally {
    await task.destroy();
  }
}
