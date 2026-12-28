/** MSW handlers mirroring the backend envelope. Used by tests and optional mock development. */
import { http, HttpResponse } from "msw";
import { config } from "@/lib/config";
import { fixtures as f } from "@/mocks/data";

export const api = (path: string) => `${config.apiBaseUrl}${path}`;

export const ok = (data: unknown, meta: Record<string, unknown> = {}, status = 200) =>
  HttpResponse.json({ success: true, data, message: "Operation completed", meta }, { status });

export const list = (items: unknown[]) =>
  ok(items, { page: 1, page_size: 20, total: items.length });

export const fail = (
  status: number,
  code: string,
  message: string,
  details: { field: string; message: string }[] = [],
) =>
  HttpResponse.json(
    { success: false, error: { code, message, details } },
    { status, headers: { "X-Request-ID": "req-test" } },
  );

export const handlers = [
  http.post(api("/auth/login"), () =>
    ok({ access_token: "test-token", token_type: "bearer", expires_in: 3600 }),
  ),
  http.get(api("/auth/me"), () => ok(f.user)),
  http.post(api("/auth/logout"), () => ok(null)),
  http.post(api("/auth/change-password"), () => ok(null)),

  http.get(api("/dashboard/overview"), () => ok(f.overview)),
  http.get(api("/dashboard/activity"), () => list(f.activity)),
  http.get(api("/dashboard/health"), () => ok(f.health)),

  http.get(api("/career-profile"), () => ok(f.profile)),
  http.put(api("/career-profile"), async ({ request }) =>
    ok({ ...f.profile, ...((await request.json()) as object) }, { snapshot_version: 4 }),
  ),
  http.get(api("/career-profile/snapshots"), () => list(f.snapshots)),

  http.get(api("/skills"), () => list(f.skills)),
  http.post(api("/skills"), async ({ request }) =>
    ok({ ...f.skills[1], ...((await request.json()) as object), id: "sk-new" }, {}, 201),
  ),
  http.post(api("/career-profile/resume/extract-skills"), () =>
    ok({
      skills: [
        {
          name: "Python",
          category: "Backend",
          proficiency: "advanced",
          evidence_excerpt: "Built ETL pipelines in Python",
        },
        { name: "Docker", category: "Cloud", proficiency: null, evidence_excerpt: null },
      ],
      truncated: false,
    }),
  ),
  http.patch(api("/skills/:id"), () => ok(f.skills[0])),
  http.post(api("/skills/:id/verify"), () =>
    ok({ ...f.skills[1], verification_status: "verified", evidence: [] }, {}, 201),
  ),

  http.post(api("/profile-optimizer/evaluate"), () =>
    ok({ created: [f.recommendation], superseded: 0, unchanged: 0, missing_profile_fields: [] }),
  ),
  http.get(api("/profile-optimizer/recommendations"), () => list([f.recommendation])),
  http.get(api("/profile-optimizer/recommendations/:id"), () =>
    ok({ ...f.recommendation, decisions: [], update: null }),
  ),
  http.post(api("/profile-optimizer/recommendations/:id/approve"), () =>
    ok({ ...f.recommendation, status: "approved", decisions: [], update: null }),
  ),
  http.post(api("/profile-optimizer/recommendations/:id/reject"), () =>
    ok({ ...f.recommendation, status: "rejected", decisions: [], update: null }),
  ),
  http.post(api("/profile-optimizer/recommendations/:id/edit"), () =>
    ok({ ...f.recommendation, decisions: [], update: null }),
  ),
  http.post(api("/profile-optimizer/recommendations/:id/alternative"), () =>
    ok({ ...f.recommendation, id: "r-2", decisions: [], update: null }, {}, 201),
  ),
  http.get(api("/profile-optimizer/updates"), () => list([f.update])),
  http.post(api("/profile-optimizer/updates/:id/:action"), () =>
    ok({ ...f.update, status: "user_saved" }),
  ),

  http.get(api("/jobs"), () => list([f.job])),
  http.get(api("/jobs/recommendations"), () => list([f.job])),
  http.get(api("/jobs/feeds"), () => ok([])),
  http.get(api("/jobs/market-insights"), () =>
    ok({
      open_jobs: 18,
      new_last_7_days: 4,
      top_skills: [{ name: "Python", jobs: 9 }],
      top_locations: [],
      top_companies: [],
      by_source: [{ name: "manual", jobs: 18 }],
    }),
  ),
  http.get(api("/jobs/:id"), () =>
    ok({
      ...f.job,
      description: "Build APIs.",
      sources: [],
      latest_match: f.match,
      created_at: f.job.collected_at,
      updated_at: f.job.collected_at,
    }),
  ),
  http.patch(api("/jobs/:id"), async ({ request }) =>
    ok({
      ...f.job,
      description: "Build APIs.",
      sources: [],
      latest_match: f.match,
      ...((await request.json()) as object),
    }),
  ),
  http.delete(api("/jobs/:id"), () => ok(null)),
  http.post(api("/jobs/import"), () =>
    ok(
      { ...f.job, description: "Build APIs.", sources: [], latest_match: null },
      { duplicate: false },
      201,
    ),
  ),
  http.post(api("/jobs/:id/evaluate"), () => ok(f.match, {}, 201)),
  http.post(api("/jobs/:id/explain"), () =>
    ok({ run_id: "run-1", score: { ...f.match, explanation: "Strong Python overlap." } }),
  ),

  http.get(api("/applications"), () => list([f.application])),
  http.get(api("/applications/:id"), () => ok(f.application)),
  http.post(api("/applications"), () => ok(f.application, {}, 201)),
  http.patch(api("/applications/:id"), async ({ request }) =>
    ok({ ...f.application, ...((await request.json()) as object) }),
  ),
  http.delete(api("/applications/:id"), () => ok(null)),

  http.get(api("/interviews"), () => list([f.interview])),
  http.get(api("/interviews/:id"), () => ok(f.interview)),
  http.get(api("/interviews/:id/preparation"), () => fail(404, "NOT_FOUND", "Not found")),

  http.get(api("/recruiters"), () => list([f.recruiter])),
  http.get(api("/recruiters/:id/interactions"), () => list([f.interaction])),

  http.get(api("/learning/roadmap"), () => ok(f.roadmap)),
  http.get(api("/learning/activities"), () => list([f.activityItem])),

  http.get(api("/projects"), () => list([f.project])),
  http.get(api("/projects/:id"), () => ok(f.project)),
  http.post(api("/projects"), async ({ request }) =>
    ok({ ...f.project, ...((await request.json()) as object), id: "pr-new" }, {}, 201),
  ),
  http.patch(api("/projects/:id"), async ({ request }) =>
    ok({ ...f.project, ...((await request.json()) as object) }),
  ),
  http.delete(api("/projects/:id"), () => ok(null)),
  http.post(api("/career-profile/resume/extract-projects"), () =>
    ok({
      projects: [
        { name: "Billing service", tech_stack: ["Python"], url: null },
        { name: "Search revamp", role: "Lead", tech_stack: [], url: null },
      ],
      truncated: false,
    }),
  ),
  http.post(api("/projects/:id/questions/generate"), () =>
    ok({
      questions: [
        {
          question: "Why PostgreSQL?",
          kind: "decision",
          technology: "PostgreSQL",
          hint: "Compare the alternatives you considered.",
        },
        {
          question: "Describe the architecture.",
          kind: "architecture",
          technology: null,
          hint: "Components and data flow.",
        },
      ],
    }),
  ),

  http.get(api("/questions"), () => list([f.question])),
  http.post(api("/questions"), async ({ request }) =>
    ok({ ...f.question, ...((await request.json()) as object), id: "q-new" }, {}, 201),
  ),
  http.patch(api("/questions/:id"), async ({ request }) =>
    ok({ ...f.question, ...((await request.json()) as object) }),
  ),
  http.delete(api("/questions/:id"), () => ok(null)),
  http.post(api("/questions/:id/review"), () => ok({ ...f.question, box: 2 })),

  http.get(api("/assistant/conversations"), () => list([f.conversation])),
  http.get(api("/assistant/conversations/:id"), () =>
    ok({ ...f.conversation, messages: f.messages }),
  ),
  http.post(api("/assistant/chat"), () =>
    ok({
      conversation_id: "cv-1",
      run_id: "run-1",
      intent: "skills",
      sources: ["skills"],
      message: f.messages[1],
      pending_approvals: [],
    }),
  ),
  http.get(api("/assistant/runs/:id"), () => ok(f.run)),
  http.get(api("/assistant/memory"), () => list([f.memory])),

  http.get(api("/notifications"), () => list([f.notification])),
  http.patch(api("/notifications/:id/read"), () =>
    ok({ ...f.notification, read_at: "2026-12-17T10:00:00Z" }),
  ),
  http.post(api("/notifications/read-all"), () => ok({ updated: 1 })),

  http.get(api("/settings"), () => ok(f.settings)),
  http.get(api("/settings/providers/:name/models"), ({ params }) =>
    ok({ provider: params.name, models: [] }),
  ),
  http.get(api("/dashboard/llm-calls"), () => list([])),
  http.get(api("/telegram/status"), () => ok(f.telegram)),
  http.get(api("/sync/status"), () => ok(f.sync)),
  http.get(api("/sync/queue"), () => list([])),
];
