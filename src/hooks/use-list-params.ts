/** List filters, sort and page in the URL (reload-safe, shareable, back-button friendly). */
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";

export function useListParams<K extends string>(
  keys: readonly K[],
  defaults: Partial<Record<K, string>> = {},
) {
  const [searchParams, setSearchParams] = useSearchParams();

  const values = useMemo(() => {
    const out = {} as Record<K, string>;
    for (const key of keys) out[key] = searchParams.get(key) ?? defaults[key] ?? "";
    return out;
    // `keys` and `defaults` are static per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  /** Changing a filter resets to page 1. */
  const setValue = useCallback(
    (key: K, value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (value: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (value > 1) next.set("page", String(value));
        else next.delete("page");
        return next;
      });
    },
    [setSearchParams],
  );

  return { values, page, setValue, setPage };
}
