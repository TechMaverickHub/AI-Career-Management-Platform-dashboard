/** Runtime configuration from public VITE_* variables, validated once at startup. */
import { z } from "zod";

const ConfigSchema = z.object({
  apiBaseUrl: z.string().url(),
  enableMocks: z.boolean(),
});

export const config = ConfigSchema.parse({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1",
  enableMocks: import.meta.env.VITE_ENABLE_MOCKS === "true",
});
