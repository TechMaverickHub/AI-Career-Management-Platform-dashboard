/**
 * Obviously fake fixtures for tests and optional mock development (VITE_ENABLE_MOCKS=true).
 * Never imported by production code paths.
 */
import type { ProfileUpdate, Recommendation } from "@/features/profile-optimizer/api";
import type { Schema } from "@/types/api";

/** Every fixture is checked against the backend contract (task 008). */
interface Fixtures {
  user: Schema<"UserResponse">;
  overview: Schema<"DashboardOverview">;
  health: Schema<"DashboardHealth">;
  activity: Schema<"AuditEventResponse">[];
  profile: Schema<"CareerProfileResponse">;
  snapshots: Schema<"ProfileSnapshotResponse">[];
  skills: Schema<"SkillResponse">[];
  recommendation: Recommendation;
  update: ProfileUpdate;
  job: Schema<"JobSummary">;
  match: Schema<"MatchScoreResponse">;
  application: Schema<"ApplicationResponse">;
  interview: Schema<"InterviewResponse">;
  recruiter: Schema<"RecruiterResponse">;
  interaction: Schema<"InteractionResponse">;
  roadmap: Schema<"RoadmapResponse">;
  activityItem: Schema<"LearningActivityResponse">;
  conversation: Schema<"ConversationSummary">;
  messages: Schema<"MessageResponse">[];
  run: Schema<"RunResponse">;
  memory: Schema<"MemoryResponse">;
  notification: Schema<"NotificationResponse">;
  settings: Schema<"SettingsResponse">;
  telegram: Schema<"TelegramStatusResponse">;
  sync: Schema<"SyncStatusResponse">;
  project: Schema<"ProjectResponse">;
  question: Schema<"QuestionResponse">;
}

const now = "2026-12-17T09:00:00Z";
const company = {
  id: "c-1",
  name: "Example Corp",
  website: "https://example.com",
  industry: "Software",
};

export const fixtures: Fixtures = {
  user: { id: "u-1", username: "demo" },
  overview: {
    profile: {
      completeness_percent: 67,
      missing_fields: ["expected_salary", "career_goals"],
      latest_snapshot_version: 3,
      updated_at: now,
    },
    activity: { events_last_7_days: 12, last_login_at: now },
    jobs: {
      total: 24,
      by_status: { new: 6, active: 12, applied: 3, archived: 2, expired: 1, manual_review: 0 },
    },
    applications: {
      total: 5,
      by_status: {
        planned: 1,
        applied: 2,
        screening: 1,
        interview: 1,
        offer: 0,
        accepted: 0,
        rejected: 0,
        withdrawn: 0,
      },
      follow_ups_due: 2,
    },
    skills: { total: 10, verified: 4 },
    learning: {
      by_status: { planned: 2, in_progress: 1, completed: 3, dropped: 0 },
      hours_total: 42.5,
    },
    interviews: { total: 3, upcoming: 1, next_scheduled_at: "2026-12-20T05:30:00Z" },
    notifications: { unread: 3 },
  },
  health: {
    status: "ok",
    database: "ok",
    migrations: { current: "0023", head: "0023", up_to_date: true },
    version: "0.1.0",
    providers: { groq: "configured", ollama: "not_configured" },
  },
  activity: [
    {
      id: "e-1",
      event_type: "auth.login",
      entity_type: null,
      entity_id: null,
      summary: "Signed in",
      metadata: {},
      created_at: now,
    },
  ],
  profile: {
    id: "p-1",
    target_roles: ["Backend Engineer"],
    experience_years: 4.5,
    preferred_locations: ["Remote"],
    preferred_company_types: ["Product"],
    current_salary: null,
    expected_salary: null,
    career_goals: "Grow into a staff role.",
    created_at: now,
    updated_at: now,
  },
  snapshots: [
    {
      id: "s-2",
      profile_version: 2,
      source: "manual",
      captured_at: now,
      sanitized_content: {
        target_roles: ["Backend Engineer"],
        experience_years: 4.5,
        preferred_locations: ["Remote"],
        preferred_company_types: ["Product"],
        career_goals: "Grow into a staff role.",
      },
    },
    {
      id: "s-1",
      profile_version: 1,
      source: "manual",
      captured_at: "2026-12-01T09:00:00Z",
      sanitized_content: {
        target_roles: ["Developer"],
        experience_years: 4,
        preferred_locations: [],
        preferred_company_types: [],
        career_goals: null,
      },
    },
  ],
  skills: [
    {
      id: "sk-1",
      name: "Python",
      category: "Backend",
      proficiency: "advanced",
      verification_status: "verified",
      evidence_count: 2,
      last_assessed_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      id: "sk-2",
      name: "Kubernetes",
      category: "Cloud",
      proficiency: "beginner",
      verification_status: "unverified",
      evidence_count: 0,
      last_assessed_at: null,
      created_at: now,
      updated_at: now,
    },
  ],
  recommendation: {
    id: "r-1",
    section: "headline",
    original_content: "Developer",
    suggested_content: "Backend Engineer | 4.5 years | Python",
    reason: "Names your target role and a verified skill.",
    supporting_evidence: [{ kind: "verified_skill", skill: "Python" }],
    confidence: 75,
    status: "pending",
    prompt_version: "rules-1.0",
    entity_type: null,
    entity_id: null,
    proposed_changes: null,
    created_at: now,
    updated_at: now,
    expires_at: "2026-12-31T09:00:00Z",
  },
  update: {
    id: "q-1",
    recommendation_id: "r-0",
    section: "key_skills",
    approved_content: "Python, FastAPI",
    status: "ready_for_review",
    queued_at: now,
    created_at: now,
    processed_at: null,
    failure_reason: null,
    verifications: [],
  },
  job: {
    id: "j-1",
    title: "Backend Engineer",
    company,
    location: "Remote",
    experience_min: 3,
    experience_max: 6,
    salary_min: 2000000,
    salary_max: 3000000,
    salary_type: "annual",
    employment_type: "full_time",
    job_url: "https://example.com/jobs/1",
    status: "active",
    published_at: now,
    collected_at: now,
    expires_at: null,
    match_score: 82,
  },
  match: {
    id: "m-1",
    job_id: "j-1",
    overall_score: 82,
    band: "strong",
    is_stretch: false,
    technical_fit: 90,
    experience_fit: 85,
    role_relevance: 95,
    location_fit: 100,
    salary_fit: 70,
    company_quality: 50,
    matched_skills: ["Python"],
    missing_skills: ["Kubernetes"],
    uncertainty: [{ factor: "company_quality", reason: "unknown_company" }],
    explanation: null,
    scoring_model_version: "1.0",
    evaluated_at: now,
  },
  application: {
    id: "a-1",
    job_id: "j-1",
    company,
    role: "Backend Engineer",
    status: "applied",
    allowed_statuses: ["screening", "interview", "offer", "rejected", "withdrawn"],
    application_date: "2026-12-10",
    next_follow_up: "2026-12-18",
    resume_version: "v3",
    notes: null,
    created_at: now,
    updated_at: now,
  },
  interview: {
    id: "i-1",
    application: { id: "a-1", role: "Backend Engineer", status: "interview", company },
    round: 1,
    interview_type: "technical",
    scheduled_at: "2026-12-20T05:30:00Z",
    feedback: null,
    strengths: [],
    weaknesses: [],
    next_actions: [],
    created_at: now,
    updated_at: now,
  },
  recruiter: {
    id: "rc-1",
    name: "Test Recruiter",
    company,
    email: "recruiter@example.com",
    phone: null,
    notes: null,
    last_contacted_at: now,
    created_at: now,
    updated_at: now,
  },
  interaction: {
    id: "in-1",
    recruiter_id: "rc-1",
    interaction_type: "email",
    message: "Please send your resume by tomorrow.",
    interaction_date: now,
    next_follow_up: null,
    created_at: now,
    extracted_actions: [
      { type: "send_resume", due_date: "2026-12-18", evidence: "send your resume by tomorrow" },
    ],
    confirmation_status: "pending",
  },
  roadmap: {
    id: "rm-1",
    items: [
      {
        skill: "Kubernetes",
        activity: "Deploy a service to a local cluster",
        reason: "Asked for by 3 open jobs",
        estimated_hours: 10,
        adopted_activity_id: null,
      },
    ],
    gaps: [{ skill: "Kubernetes", jobs: 3 }],
    agent_run_id: "run-1",
    created_at: now,
  },
  activityItem: {
    id: "la-1",
    activity: "Kubernetes basics",
    skill: { id: "sk-2", name: "Kubernetes", verification_status: "unverified" },
    status: "in_progress",
    hours_spent: 4,
    evidence: null,
    completed_at: null,
    created_at: now,
    updated_at: now,
  },
  conversation: {
    id: "cv-1",
    title: "Which skills next?",
    message_count: 2,
    created_at: now,
    updated_at: now,
  },
  messages: [
    {
      id: "msg-1",
      role: "user",
      content: "Which skills next?",
      agent_run_id: null,
      created_at: now,
    },
    {
      id: "msg-2",
      role: "assistant",
      content: "Kubernetes appears in 3 of your open jobs.",
      agent_run_id: "run-1",
      created_at: now,
    },
  ],
  run: {
    id: "run-1",
    conversation_id: "cv-1",
    agent_name: "assistant",
    workflow_name: "assistant_chat",
    provider: "groq",
    model: "test-model",
    prompt_version: "assistant/v1",
    status: "completed",
    intent: "skills",
    confidence: null,
    started_at: now,
    completed_at: now,
    error_summary: null,
    resumed_from_run_id: null,
    audit_logs: [
      {
        event_type: "run.completed",
        sanitized_input_reference: null,
        sanitized_output_reference: "conversation_messages:msg-2",
        sources: ["skills"],
        validation_result: null,
        metadata: {},
        timestamp: now,
      },
    ],
  },
  memory: {
    id: "mem-1",
    kind: "goal",
    content: "Wants a remote role",
    status: "active",
    version: 1,
    source_run_id: null,
    source_message_id: null,
    pending_recommendation_id: null,
    created_at: now,
    updated_at: now,
  },
  notification: {
    id: "n-1",
    notification_type: "follow_up_due",
    title: "Follow up: Example Corp",
    message: "Follow-up due today.",
    priority: "normal",
    channel: "in_app",
    entity_type: "application",
    entity_id: "a-1",
    read_at: null,
    created_at: now,
  },
  settings: {
    llm: {
      primary_provider: "groq",
      fallback_enabled: true,
      call_log_enabled: false,
      models: {
        groq: "openai/gpt-oss-20b",
        ollama: "llama3.1:8b",
        openrouter: "z-ai/glm-5.3:free",
      },
    },
    environment: {
      log_level: "INFO",
      jwt_expires_minutes: 60,
      cors_allowed_origins: ["http://localhost:5173"],
      llm_timeout_seconds: 30,
      groq_api_key_set: true,
      openrouter_api_key_set: false,
    },
    updated_at: now,
  },
  telegram: { configured: false, last_polled_at: null, last_delivered_at: null },
  sync: {
    configured: false,
    repo: null,
    branch: null,
    last_push_at: null,
    last_pull_at: null,
    events: {},
  },
  project: {
    id: "pr-1",
    name: "Billing service",
    description: "Rebuilt the invoicing pipeline.",
    role: "Backend engineer",
    period: "2024 – 2025",
    tech_stack: ["Python", "PostgreSQL"],
    url: "https://example.com/billing",
    created_at: now,
    updated_at: now,
  },
  question: {
    id: "q-1",
    question: "How do you make a payment retry safe?",
    answer: "Use an idempotency key.",
    skill: { id: "sk-1", name: "Python", verification_status: "verified" },
    interview_id: null,
    project_id: "pr-1",
    box: 1,
    due_on: "2026-12-17",
    review_count: 2,
    forgot_count: 1,
    last_reviewed_at: now,
    created_at: now,
    updated_at: now,
  },
};
