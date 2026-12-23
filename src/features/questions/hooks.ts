import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  questionsApi,
  type QuestionInput,
  type QuestionListParams,
  type QuestionPatch,
  type ReviewResult,
} from "@/features/questions/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { errorMessage, isApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { saveEach } from "@/lib/save-each";

const AFFECTED = [queryKeys.questions.all];

export function useQuestions(params: QuestionListParams) {
  return useQuery({
    queryKey: queryKeys.questions.list({ ...params }),
    queryFn: ({ signal }) => questionsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** The next due card and how many are due; shared by the revision screen and the nav badge. */
export function useDueQuestions() {
  return useQuestions({ due: "true", page: 1, page_size: 1 });
}

export function useCreateQuestion() {
  return useApiMutation({
    mutationFn: (body: QuestionInput) => questionsApi.create(body),
    invalidate: AFFECTED,
    success: "Question added",
    silentErrors: true,
  });
}

export function useUpdateQuestion() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id: string; body: QuestionPatch }) =>
      questionsApi.update(id, body),
    invalidate: AFFECTED,
    success: "Question saved",
    silentErrors: true,
  });
}

export function useDeleteQuestion() {
  return useApiMutation({
    mutationFn: (id: string) => questionsApi.remove(id),
    invalidate: AFFECTED,
    success: "Question deleted",
  });
}

/** Stays pending until the next card is loaded, so one card cannot be answered twice. */
export function useReviewQuestion() {
  return useApiMutation({
    mutationFn: async ({ id, result }: { id: string; result: ReviewResult }) => {
      try {
        return await questionsApi.review(id, result);
      } catch (error) {
        // 409: already reviewed (second tab). Not a failure; the refetch moves on.
        if (isApiError(error) && error.code === "CONFLICT") return null;
        toast.error(errorMessage(error));
        // Deleted elsewhere: resolve so the refetch drops the card.
        if (isApiError(error) && error.code === "NOT_FOUND") return null;
        throw error;
      }
    },
    invalidate: AFFECTED,
    silentErrors: true,
  });
}

/** Saves the chosen AI proposals. The hint is guidance, never stored as the answer. */
export function useSaveQuestions(projectId: string) {
  return useApiMutation({
    mutationFn: (questions: string[]) =>
      saveEach(questions, (question) => questionsApi.create({ question, project_id: projectId })),
    invalidate: AFFECTED,
    silentErrors: true,
  });
}
