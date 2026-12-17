/** assistant endpoints: chat, conversations, run audit and career memory. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { MemoryKind, MemoryStatus, RunStatus } from "@/lib/constants";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  agent_run_id: string | null;
  created_at: string;
}

export interface ChatResponse {
  conversation_id: string;
  run_id: string;
  intent: string | null;
  sources: string[];
  message: ChatMessage;
  /** Approval drafts the run created (career memory proposals); shape varies by section. */
  pending_approvals: unknown[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
}

export interface RunAuditLog {
  event_type: string;
  sanitized_input_reference: string | null;
  sanitized_output_reference: string | null;
  sources: string[] | null;
  validation_result: unknown;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}

export interface AgentRun {
  id: string;
  conversation_id: string | null;
  agent_name: string;
  workflow_name: string;
  provider: string | null;
  model: string | null;
  prompt_version: string | null;
  status: RunStatus;
  intent: string | null;
  confidence: number | null;
  started_at: string;
  completed_at: string | null;
  error_summary: string | null;
  resumed_from_run_id: string | null;
  audit_logs: RunAuditLog[];
}

export interface Memory {
  id: string;
  kind: MemoryKind;
  content: string;
  status: MemoryStatus;
  version: number;
  source_run_id: string | null;
  source_message_id: string | null;
  pending_recommendation_id: string | null;
  created_at: string;
  updated_at: string;
}

export const assistantApi = {
  chat: (body: { message: string; conversation_id?: string }) =>
    apiSend<ChatResponse>("post", "/assistant/chat", body),
  conversations: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<ConversationSummary>("/assistant/conversations", params, signal),
  conversation: (id: string, signal?: AbortSignal) =>
    apiGet<Conversation>(`/assistant/conversations/${id}`, undefined, signal),
  run: (id: string, signal?: AbortSignal) =>
    apiGet<AgentRun>(`/assistant/runs/${id}`, undefined, signal),
  memory: (
    params: { page: number; page_size: number; status?: string; kind?: string },
    signal?: AbortSignal,
  ) => apiList<Memory>("/assistant/memory", { ...params }, signal),
  updateMemory: (
    id: string,
    body: { kind?: MemoryKind; content?: string; status?: "active" | "archived" },
  ) => apiSend<Memory>("patch", `/assistant/memory/${id}`, body),
};
