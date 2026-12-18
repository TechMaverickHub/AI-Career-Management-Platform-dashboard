/** Mock backend for `npm run dev` with VITE_ENABLE_MOCKS=true (development only). */
import { setupWorker } from "msw/browser";
import { handlers } from "@/mocks/handlers";

export const worker = setupWorker(...handlers);
