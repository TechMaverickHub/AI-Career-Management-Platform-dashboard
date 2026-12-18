import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  skillsApi,
  type EvidenceInput,
  type ExtractedSkill,
  type SkillInput,
  type SkillListParams,
} from "@/features/skills/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { errorMessage as errorText, isApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";

const AFFECTED = [queryKeys.skills.all, queryKeys.dashboard.all];

export function useSkills(params: SkillListParams) {
  return useQuery({
    queryKey: queryKeys.skills.list({ ...params }),
    queryFn: ({ signal }) => skillsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCreateSkill() {
  return useApiMutation({
    mutationFn: (body: SkillInput) => skillsApi.create(body),
    invalidate: AFFECTED,
    success: "Skill added",
    silentErrors: true,
  });
}

/** A material change to a verified skill returns 409 APPROVAL_REQUIRED with a draft id. */
export function useUpdateSkill() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<SkillInput> }) =>
      skillsApi.update(id, body),
    invalidate: [...AFFECTED, queryKeys.optimizer.all],
    success: "Skill updated",
    silentErrors: true,
  });
}

export function useVerifySkill() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id: string; body: EvidenceInput }) => skillsApi.verify(id, body),
    invalidate: AFFECTED,
    success: "Evidence recorded — skill verified",
    silentErrors: true,
  });
}

/** A one-shot preview: nothing is saved, so no query is invalidated. */
export function useExtractResumeSkills() {
  return useApiMutation({
    mutationFn: (body: { filename: string; markdown: string }) => skillsApi.extractFromResume(body),
    silentErrors: true,
  });
}

export interface AddOutcome {
  added: number;
  existing: string[];
  failed: { name: string; message: string }[];
}

/** Saves approved proposals one by one as ordinary skills; the backend keeps them unverified. */
export function useAddExtractedSkills() {
  return useApiMutation({
    mutationFn: async (skills: ExtractedSkill[]): Promise<AddOutcome> => {
      const outcome: AddOutcome = { added: 0, existing: [], failed: [] };
      for (const s of skills) {
        try {
          await skillsApi.create({
            name: s.name,
            category: s.category,
            proficiency: s.proficiency,
          });
          outcome.added += 1;
        } catch (error) {
          if (isApiError(error) && error.code === "CONFLICT") outcome.existing.push(s.name);
          else outcome.failed.push({ name: s.name, message: errorText(error) });
        }
      }
      return outcome;
    },
    invalidate: AFFECTED,
    silentErrors: true,
  });
}
