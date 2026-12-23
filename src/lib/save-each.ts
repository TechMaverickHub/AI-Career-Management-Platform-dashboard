import { errorMessage, isApiError } from "@/lib/errors";

export interface SaveOutcome<T> {
  added: T[];
  existing: T[];
  failed: { item: T; message: string }[];
}

/** Saves approved proposals one by one: one failure never blocks the rest and nothing retries. */
export async function saveEach<T>(
  items: T[],
  save: (item: T) => Promise<unknown>,
): Promise<SaveOutcome<T>> {
  const outcome: SaveOutcome<T> = { added: [], existing: [], failed: [] };
  for (const item of items) {
    try {
      await save(item);
      outcome.added.push(item);
    } catch (error) {
      if (isApiError(error) && error.code === "CONFLICT") outcome.existing.push(item);
      else outcome.failed.push({ item, message: errorMessage(error) });
    }
  }
  return outcome;
}
