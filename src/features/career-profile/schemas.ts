/** Career profile form: mirrors the backend limits for early feedback (backend stays authoritative). */
import { z } from "zod";
import type { CareerProfile, CareerProfileInput } from "@/features/career-profile/api";

const list = z.array(z.string().max(100)).max(20, "At most 20 items");
const money = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 100_000_000),
    "Whole rupees, 0–100,000,000",
  );

export const CareerProfileSchema = z.object({
  target_roles: list,
  experience_years: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+(\.\d)?$/.test(v) && Number(v) <= 60), "0–60, one decimal"),
  preferred_locations: list,
  preferred_company_types: list,
  current_salary: money,
  expected_salary: money,
  career_goals: z.string().max(2000, "At most 2,000 characters"),
});

export type CareerProfileForm = z.infer<typeof CareerProfileSchema>;

export const PROFILE_FIELDS = Object.keys(CareerProfileSchema.shape);

export function toForm(p: CareerProfile): CareerProfileForm {
  return {
    target_roles: p.target_roles,
    experience_years: p.experience_years?.toString() ?? "",
    preferred_locations: p.preferred_locations,
    preferred_company_types: p.preferred_company_types,
    current_salary: p.current_salary?.toString() ?? "",
    expected_salary: p.expected_salary?.toString() ?? "",
    career_goals: p.career_goals ?? "",
  };
}

/** PUT is a full replacement: every field is sent, empty ones as null or []. */
export function toInput(f: CareerProfileForm): CareerProfileInput {
  const num = (v: string) => (v === "" ? null : Number(v));
  return {
    target_roles: f.target_roles,
    experience_years: num(f.experience_years),
    preferred_locations: f.preferred_locations,
    preferred_company_types: f.preferred_company_types,
    current_salary: num(f.current_salary),
    expected_salary: num(f.expected_salary),
    career_goals: f.career_goals.trim() === "" ? null : f.career_goals,
  };
}
