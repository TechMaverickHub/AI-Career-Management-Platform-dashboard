import { useState } from "react";
import { Link } from "react-router";
import { LoadingBlock, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel, Tabs } from "@/components/common/layout-parts";
import { ProfileForm } from "@/features/career-profile/components/ProfileForm";
import { SnapshotHistory } from "@/features/career-profile/components/SnapshotHistory";
import { useCareerProfile } from "@/features/career-profile/hooks";
import { useSkills } from "@/features/skills/hooks";
import { Badge } from "@/components/ui/badge";

function SkillsSummary() {
  const query = useSkills({ page: 1, page_size: 100, sort: "name" });
  return (
    <Panel
      title="Technical skills"
      actions={
        <Link to="/skills" className="text-sm text-accent hover:underline">
          Manage
        </Link>
      }
    >
      <QueryState query={query} loading={<LoadingBlock rows={2} />}>
        {(data) => {
          const verified = data.items.filter((s) => s.verification_status === "verified");
          const learning = data.items.filter((s) => s.verification_status !== "verified");
          return (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["Verified", verified, "success"],
                  ["Learning", learning, "neutral"],
                ] as const
              ).map(([title, list, tone]) => (
                <div key={title}>
                  <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                    {title} ({list.length})
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {list.length === 0 ? (
                      <span className="text-sm text-muted-foreground">None</span>
                    ) : (
                      list.map((s) => (
                        <Badge key={s.id} tone={tone}>
                          {s.name}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        }}
      </QueryState>
    </Panel>
  );
}

export default function CareerProfilePage() {
  const [tab, setTab] = useState<"profile" | "history">("profile");
  const profile = useCareerProfile();
  return (
    <>
      <PageHeader
        title="Career profile"
        description="Your career direction. Salaries stay private and are never part of snapshots or AI input."
      />
      <Tabs
        label="Career profile sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "profile", label: "Profile" },
          { value: "history", label: "Version history" },
        ]}
      />
      {tab === "profile" ? (
        <div className="flex flex-col gap-4">
          <QueryState query={profile} loading={<LoadingBlock rows={8} />}>
            {(data) => <ProfileForm key={data.updated_at} profile={data} />}
          </QueryState>
          <SkillsSummary />
        </div>
      ) : (
        <SnapshotHistory />
      )}
    </>
  );
}
