/**
 * Access to the backend contract generated from its OpenAPI schema (`npm run api:types`).
 * Feature `api.ts` files alias these instead of hand-writing response shapes.
 */
import type { components } from "@/types/api.generated";

export type Schema<Name extends keyof components["schemas"]> = components["schemas"][Name];

/**
 * Replaces fields the backend types as plain `string` with the documented enum the UI maps
 * exhaustively. Only fields listed in task 008 are narrowed.
 */
export type Narrow<T, Fields extends { [K in keyof T]?: unknown }> = Omit<T, keyof Fields> & Fields;
