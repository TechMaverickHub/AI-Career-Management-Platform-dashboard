/** mammoth ships no types; only the browser build's Markdown conversion is used. */
declare module "mammoth/mammoth.browser" {
  export function convertToMarkdown(input: {
    arrayBuffer: ArrayBuffer;
  }): Promise<{ value: string; messages: unknown[] }>;
}
