/**
 * Mutations with the project's rules: report failures as a toast, invalidate the affected
 * query keys on success, refetch current state on a conflict (409).
 */
import {
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseMutationResult,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage, isApiError } from "@/lib/errors";

interface Options<TData, TVars> {
  mutationFn: (vars: TVars) => Promise<TData>;
  invalidate?: QueryKey[] | ((data: TData, vars: TVars) => QueryKey[]);
  success?: string | ((data: TData) => string);
  onSuccess?: (data: TData, vars: TVars) => void;
  /** Leave error display to the caller (e.g. forms mapping field errors). */
  silentErrors?: boolean;
}

export function useApiMutation<TData, TVars = void>(
  options: Options<TData, TVars>,
): UseMutationResult<TData, unknown, TVars> {
  const queryClient = useQueryClient();
  const keysFor = (data: TData | undefined, vars: TVars): QueryKey[] => {
    if (!options.invalidate) return [];
    if (typeof options.invalidate === "function") {
      return data === undefined ? [] : options.invalidate(data, vars);
    }
    return options.invalidate;
  };
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: async (data, vars) => {
      await Promise.all(
        keysFor(data, vars).map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      if (options.success) {
        toast.success(
          typeof options.success === "function" ? options.success(data) : options.success,
        );
      }
      options.onSuccess?.(data, vars);
    },
    onError: async (error, vars) => {
      if (
        isApiError(error) &&
        error.code === "CONFLICT" &&
        options.invalidate &&
        typeof options.invalidate !== "function"
      ) {
        await Promise.all(
          options.invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        );
      }
      if (!options.silentErrors) toast.error(errorMessage(error));
      void vars;
    },
  });
}
