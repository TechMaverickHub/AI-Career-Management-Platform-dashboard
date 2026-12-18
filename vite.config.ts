/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";

const DEFAULT_API = "http://127.0.0.1:8000/api/v1";

/**
 * Production builds get a Content-Security-Policy meta tag: scripts from this origin only,
 * network calls only to this origin and the configured API. Dev keeps Vite's HMR working.
 * Inline styles stay allowed because charts and toasts set style attributes.
 */
function contentSecurityPolicy(apiBaseUrl: string): Plugin {
  const apiOrigin = new URL(apiBaseUrl).origin;
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: (html) =>
      html.replace(
        "<head>",
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
      ),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiBaseUrl = env.VITE_API_BASE_URL || DEFAULT_API;
  return {
    plugins: [react(), tailwindcss(), contentSecurityPolicy(apiBaseUrl)],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    // Fixed host and port: the backend CORS allow-list names this exact origin (localhost, not 127.0.0.1).
    server: { host: "localhost", port: 5173, strictPort: true },
    preview: { host: "localhost", port: 4173, strictPort: true },
    test: {
      globals: true,
      environment: "jsdom",
      // Tests run the page on the API's origin: jsdom enforces CORS preflights, which the
      // real backend answers but the MSW mocks do not need to model.
      environmentOptions: { jsdom: { url: new URL(DEFAULT_API).origin } },
      env: { VITE_API_BASE_URL: DEFAULT_API, VITE_ENABLE_MOCKS: "false" },
      setupFiles: ["./src/test/setup.ts"],
      // The first test to load a lazy page and the chart library can exceed 5 s on a busy machine.
      testTimeout: 15_000,
      include: ["src/**/*.test.{ts,tsx}"],
      css: false,
    },
  };
});
