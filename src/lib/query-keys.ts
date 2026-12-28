/**
 * Every React Query key, in one factory. Keys start with the feature, hold ids only (never
 * personal text) and include every parameter that changes the result (database.md).
 */
type P = Record<string, unknown>;

export const queryKeys = {
  auth: { me: () => ["auth", "me"] as const },
  dashboard: {
    all: ["dashboard"] as const,
    overview: () => ["dashboard", "overview"] as const,
    activity: (p: P) => ["dashboard", "activity", p] as const,
    health: () => ["dashboard", "health"] as const,
  },
  careerProfile: {
    all: ["career-profile"] as const,
    detail: () => ["career-profile", "detail"] as const,
    snapshots: (p: P) => ["career-profile", "snapshots", p] as const,
  },
  optimizer: {
    all: ["profile-optimizer"] as const,
    recommendations: (p: P) => ["profile-optimizer", "recommendations", p] as const,
    recommendation: (id: string) => ["profile-optimizer", "recommendation", id] as const,
    updates: (p: P) => ["profile-optimizer", "updates", p] as const,
  },
  jobs: {
    all: ["jobs"] as const,
    list: (p: P) => ["jobs", "list", p] as const,
    detail: (id: string) => ["jobs", "detail", id] as const,
    recommendations: (p: P) => ["jobs", "recommendations", p] as const,
    feeds: () => ["jobs", "feeds"] as const,
    run: (id: string) => ["jobs", "run", id] as const,
    insights: () => ["jobs", "insights"] as const,
  },
  applications: {
    all: ["applications"] as const,
    list: (p: P) => ["applications", "list", p] as const,
    detail: (id: string) => ["applications", "detail", id] as const,
  },
  recruiters: {
    all: ["recruiters"] as const,
    list: (p: P) => ["recruiters", "list", p] as const,
    interactions: (id: string, p: P) => ["recruiters", "interactions", id, p] as const,
  },
  skills: {
    all: ["skills"] as const,
    list: (p: P) => ["skills", "list", p] as const,
  },
  learning: {
    all: ["learning"] as const,
    roadmap: () => ["learning", "roadmap"] as const,
    activities: (p: P) => ["learning", "activities", p] as const,
  },
  projects: {
    all: ["projects"] as const,
    lists: () => ["projects", "list"] as const,
    list: (p: P) => ["projects", "list", p] as const,
    detail: (id: string) => ["projects", "detail", id] as const,
  },
  questions: {
    all: ["questions"] as const,
    list: (p: P) => ["questions", "list", p] as const,
  },
  interviews: {
    all: ["interviews"] as const,
    list: (p: P) => ["interviews", "list", p] as const,
    detail: (id: string) => ["interviews", "detail", id] as const,
    preparation: (id: string) => ["interviews", "preparation", id] as const,
  },
  assistant: {
    all: ["assistant"] as const,
    conversations: (p: P) => ["assistant", "conversations", p] as const,
    conversation: (id: string) => ["assistant", "conversation", id] as const,
    run: (id: string) => ["assistant", "run", id] as const,
    memory: (p: P) => ["assistant", "memory", p] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: (p: P) => ["notifications", "list", p] as const,
  },
  settings: {
    all: ["settings"] as const,
    detail: () => ["settings", "detail"] as const,
    providers: () => ["settings", "providers"] as const,
    models: (name: string) => ["settings", "models", name] as const,
    telegram: () => ["settings", "telegram"] as const,
    callsAll: () => ["settings", "llm-calls"] as const,
    calls: (p: P) => ["settings", "llm-calls", p] as const,
    call: (id: string) => ["settings", "llm-call", id] as const,
  },
  sync: {
    all: ["sync"] as const,
    status: () => ["sync", "status"] as const,
    queue: (p: P) => ["sync", "queue", p] as const,
  },
};
