import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { config } from "@/lib/config";
import "@/styles/globals.css";

/** The mock backend loads only in development with VITE_ENABLE_MOCKS=true; never in a build. */
async function enableMocks(): Promise<void> {
  if (!import.meta.env.DEV || !config.enableMocks) return;
  const { worker } = await import("@/mocks/browser");
  await worker.start({ onUnhandledFrame: "bypass" });
}

const root = document.getElementById("root");
if (!root) throw new Error("Root element missing");

void enableMocks().then(() => {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
