/** assistant endpoints: chat, conversations, run audit and career memory. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { MemoryKind, MemoryStatus, RunStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

export type ChatMessage = Narrow<Schema<"MessageResponse">, { role: "user" | "assistant" }>;
/** `pending_approvals`: ids of the approval drafts (e.g. memory proposals) the run created. */
export type ChatResponse = Narrow<Schema<"ChatResponse">, { message: ChatMessage }>;
export type ConversationSummary = Schema<"ConversationSummary">;
export type Conversation = Narrow<Schema<"ConversationDetail">, { messages: ChatMessage[] }>;
export type RunAuditLog = Schema<"AuditLogResponse">;
export type AgentRun = Narrow<Schema<"RunResponse">, { status: RunStatus }>;
export type Memory = Narrow<Schema<"MemoryResponse">, { kind: MemoryKind; status: MemoryStatus }>;
export type MemoryPatch = Schema<"MemoryUpdate">;

export const assistantApi = {
  chat: (body: Schema<"ChatInput">) => apiSend<ChatResponse>("post", "/assistant/chat", body),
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
  updateMemory: (id: string, body: MemoryPatch) =>
    apiSend<Memory>("patch", `/assistant/memory/${id}`, body),
};
