import { EmptyState, QueryState } from "@/components/feedback/states";
import { DefinitionList, Panel } from "@/components/common/layout-parts";
import { Button } from "@/components/ui/button";
import { useTelegramActions, useTelegramStatus } from "@/features/settings/hooks";
import { formatDateTime } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

export function TelegramSettings() {
  const status = useTelegramStatus();
  const { deliver, poll } = useTelegramActions();
  const offline = useIsOffline();
  return (
    <Panel title="Telegram">
      <QueryState query={status}>
        {(s) =>
          s.configured ? (
            <div className="flex flex-col gap-4">
              <DefinitionList
                items={[
                  ["Status", "Configured (token and ids stay in the backend .env)"],
                  ["Last delivery", formatDateTime(s.last_delivered_at)],
                  ["Last poll", formatDateTime(s.last_polled_at)],
                ]}
              />
              <p className="text-sm text-muted-foreground">
                Digests contain counts only — never company, role or recruiter names. Approvals by
                Telegram come only from your configured chat and user.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={deliver.isPending}
                  disabled={offline}
                  onClick={() => deliver.mutate()}
                >
                  Send digest now
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={poll.isPending}
                  disabled={offline}
                  onClick={() => poll.mutate()}
                >
                  Check for commands
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Telegram is not configured"
              description="Set TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID and TELEGRAM_USER_ID in the backend .env."
            />
          )
        }
      </QueryState>
    </Panel>
  );
}
