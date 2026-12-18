/**
 * The conversation: messages, sources, run status, proposed memories. A proposal is shown as
 * "awaiting your approval", never as done.
 */
import { Bot, Send, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { EmptyState, LoadingBlock } from "@/components/feedback/states";
import { PlainText } from "@/components/common/layout-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ChatMessage, ChatResponse } from "@/features/assistant/api";
import { useConversation, useSendMessage } from "@/features/assistant/hooks";
import { errorDetail, errorMessage } from "@/lib/errors";
import { formatRelative, humanize } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useIsOffline } from "@/store/network-store";

const SUGGESTIONS = [
  "Which skills should I learn next for my target roles?",
  "Summarise my application pipeline.",
  "Why is my top job a good match?",
];

function MessageBubble({
  message,
  meta,
  onRun,
}: {
  message: ChatMessage;
  meta?: ChatResponse | undefined;
  onRun: (id: string) => void;
}) {
  const mine = message.role === "user";
  const Icon = mine ? UserRound : Bot;
  return (
    <li className={cn("flex gap-2", mine && "flex-row-reverse")}>
      <span className="mt-1 shrink-0 rounded-full bg-surface-muted p-1.5" aria-hidden>
        <Icon className="h-4 w-4" />
      </span>
      <div
        className={cn(
          "max-w-[85%] rounded-lg px-3 py-2 text-sm",
          mine ? "bg-accent-muted" : "border border-border bg-surface",
        )}
      >
        <span className="sr-only">{mine ? "You" : "Assistant"}: </span>
        <PlainText text={message.content} />
        {meta && meta.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <span className="text-xs text-muted-foreground">Sources:</span>
            {meta.sources.map((s) => (
              <Badge key={s}>{humanize(s)}</Badge>
            ))}
          </div>
        )}
        {meta && meta.pending_approvals.length > 0 && (
          <p className="mt-2 rounded-md bg-warning-muted px-2 py-1 text-xs text-warning">
            {meta.pending_approvals.length} proposed memor
            {meta.pending_approvals.length === 1 ? "y is" : "ies are"} awaiting your approval —
            nothing was saved yet.{" "}
            <Link
              to="/profile-optimizer?section=career_memory&status=pending"
              className="font-medium underline"
            >
              Review
            </Link>
          </p>
        )}
        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
          {formatRelative(message.created_at)}
          {message.agent_run_id && (
            <button
              type="button"
              className="cursor-pointer underline"
              onClick={() => onRun(message.agent_run_id ?? "")}
            >
              {meta?.intent ? `${humanize(meta.intent)} · ` : ""}run details
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

interface ChatPanelProps {
  conversationId: string | null;
  onConversation: (id: string) => void;
  onRun: (id: string) => void;
}

export function ChatPanel({ conversationId, onConversation, onRun }: ChatPanelProps) {
  const conversation = useConversation(conversationId);
  const send = useSendMessage();
  const offline = useIsOffline();
  const [draft, setDraft] = useState("");
  const [pendingText, setPendingText] = useState<string | null>(null);
  // Response metadata (sources, approvals) is only returned by chat; keep it per message id.
  const [metaById, setMetaById] = useState<Record<string, ChatResponse>>({});
  const endRef = useRef<HTMLLIElement>(null);
  const messages = conversationId ? (conversation.data?.messages ?? []) : [];

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length, pendingText]);

  const submit = (text: string) => {
    const message = text.trim();
    if (!message || message.length > 4000 || send.isPending) return;
    setPendingText(message);
    setDraft("");
    send.mutate(
      { message, ...(conversationId ? { conversation_id: conversationId } : {}) },
      {
        onSuccess: (r) => {
          setMetaById((m) => ({ ...m, [r.message.id]: r }));
          onConversation(r.conversation_id);
        },
        onSettled: () => setPendingText(null),
      },
    );
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(draft);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(draft);
    }
  };
  const failedRun = errorDetail(send.error, "run_id");

  return (
    <div className="flex h-[calc(100vh-13rem)] min-h-96 flex-col rounded-lg border border-border bg-surface">
      <div className="flex-1 overflow-y-auto p-4" aria-live="polite">
        {conversationId && conversation.isPending ? (
          <LoadingBlock rows={4} />
        ) : messages.length === 0 && !pendingText ? (
          <EmptyState
            icon={<Bot className="h-6 w-6" aria-hidden />}
            title="Ask about your jobs, skills or career"
            description="Answers cite the sections of your data they used. Only your sanitized question and context leave this machine."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant="secondary"
                    disabled={offline}
                    onClick={() => submit(s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            }
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} meta={metaById[m.id]} onRun={onRun} />
            ))}
            {pendingText && (
              <>
                <MessageBubble
                  message={{
                    id: "pending",
                    role: "user",
                    content: pendingText,
                    agent_run_id: null,
                    created_at: new Date().toISOString(),
                  }}
                  onRun={onRun}
                />
                <li role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Bot className="h-4 w-4 animate-pulse" aria-hidden />
                  Working: reading your data and drafting an answer…
                </li>
              </>
            )}
            <li ref={endRef} aria-hidden />
          </ul>
        )}
        {send.isError && (
          <p role="alert" className="mt-3 rounded-md bg-danger-muted px-3 py-2 text-sm text-danger">
            {errorMessage(send.error)}{" "}
            {failedRun && (
              <>
                Your question was kept.{" "}
                <button
                  type="button"
                  className="cursor-pointer underline"
                  onClick={() => onRun(failedRun)}
                >
                  See the failed run
                </button>
              </>
            )}
          </p>
        )}
      </div>
      <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-border p-3">
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={4000}
          placeholder={
            offline
              ? "Offline — the assistant needs the backend"
              : "Ask about your jobs, skills or career…"
          }
          disabled={offline}
          className="flex-1 resize-none rounded-md border border-border-strong bg-surface px-3 py-2 text-sm"
        />
        <Button
          type="submit"
          loading={send.isPending}
          disabled={offline || !draft.trim()}
          aria-label="Send"
        >
          <Send className="h-4 w-4" aria-hidden />
        </Button>
      </form>
    </div>
  );
}
