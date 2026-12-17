import { Link } from "react-router";
import { PageHeader, Panel, Tabs } from "@/components/common/layout-parts";
import { AiSettings } from "@/features/settings/components/AiSettings";
import { GeneralSettings } from "@/features/settings/components/GeneralSettings";
import { TelegramSettings } from "@/features/settings/components/TelegramSettings";
import { SyncPanel } from "@/features/sync/components/SyncPanel";
import { useListParams } from "@/hooks/use-list-params";

const TABS = [
  { value: "general", label: "General" },
  { value: "career", label: "Career preferences" },
  { value: "notifications", label: "Notifications" },
  { value: "ai", label: "AI configuration" },
  { value: "sync", label: "Synchronisation" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export default function SettingsPage() {
  const { values, setValue } = useListParams(["tab"] as const, { tab: "general" });
  const tab = (TABS.some((t) => t.value === values.tab) ? values.tab : "general") as Tab;
  return (
    <>
      <PageHeader title="Settings" />
      <Tabs
        label="Settings sections"
        value={tab}
        onChange={(v) => setValue("tab", v === "general" ? "" : v)}
        tabs={[...TABS]}
      />
      {tab === "general" && <GeneralSettings />}
      {tab === "career" && (
        <Panel>
          <p className="text-sm">
            Target roles, experience, locations, company types and salary preferences live in your{" "}
            <Link to="/career-profile" className="text-accent hover:underline">
              career profile
            </Link>
            .
          </p>
        </Panel>
      )}
      {tab === "notifications" && <TelegramSettings />}
      {tab === "ai" && <AiSettings />}
      {tab === "sync" && <SyncPanel />}
    </>
  );
}
