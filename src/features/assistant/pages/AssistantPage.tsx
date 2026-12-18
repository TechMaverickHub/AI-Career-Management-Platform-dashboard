import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Tabs } from "@/components/common/layout-parts";
import { Pagination } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { ChatPanel } from "@/features/assistant/components/ChatPanel";
import { MemoryPanel } from "@/features/assistant/components/MemoryPanel";
import { RunDetails } from "@/features/assistant/components/RunDetails";
import { useConversations } from "@/features/assistant/hooks";
import { formatRelative } from "@/lib/formatters";
import { cn } from "@/lib/utils";

function ConversationList({
  activeId,
  onSelect,
}: {
  activeId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [page, setPage] = useState(1);
  const query = useConversations(page);
  return (
    <nav aria-label="Conversations" className="rounded-lg border border-border bg-surface p-2">
      <Button variant="secondary" size="sm" className="mb-2 w-full" onClick={() => onSelect(null)}>
        <MessageSquarePlus className="h-4 w-4" aria-hidden />
        New conversation
      </Button>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title="No conversations yet" />}
      >
        {(d) => (
          <>
            <ul className="flex max-h-[calc(100vh-18rem)] flex-col gap-0.5 overflow-y-auto">
              {d.items.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-current={c.id === activeId ? "true" : undefined}
                    className={cn(
                      "w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-sm",
                      c.id === activeId ? "bg-accent-muted text-accent" : "hover:bg-surface-muted",
                    )}
                  >
                    <span className="block truncate">{c.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {c.message_count} messages · {formatRelative(c.updated_at)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination meta={d.meta} onPage={setPage} />
          </>
        )}
      </QueryState>
    </nav>
  );
}

export default function AssistantPage() {
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<"chat" | "memory">("chat");
  const [runId, setRunId] = useState<string | null>(null);
  const conversationId = params.get("c");
  // Remount the chat only when the user switches conversation, not when a new one gets its
  // id, so the first answer keeps its sources and approval notes.
  const [panelKey, setPanelKey] = useState(0);
  const setConversation = (id: string | null) => setParams(id ? { c: id } : {});
  const select = (id: string | null) => {
    setPanelKey((k) => k + 1);
    setConversation(id);
  };
  return (
    <>
      <PageHeader
        title="AI career assistant"
        description="Evidence-based answers from your own data. It proposes; you decide."
      />
      <Tabs
        label="Assistant sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "chat", label: "Chat" },
          { value: "memory", label: "Career memory" },
        ]}
      />
      {tab === "chat" ? (
        <div className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <ConversationList activeId={conversationId} onSelect={select} />
          </div>
          <div className="lg:col-span-3">
            <ChatPanel
              key={panelKey}
              conversationId={conversationId}
              onConversation={(id) => id !== conversationId && setConversation(id)}
              onRun={setRunId}
            />
          </div>
        </div>
      ) : (
        <MemoryPanel />
      )}
      <RunDetails runId={runId} onClose={() => setRunId(null)} />
    </>
  );
}
