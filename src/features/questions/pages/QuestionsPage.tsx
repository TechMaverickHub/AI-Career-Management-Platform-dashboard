import { Plus } from "lucide-react";
import { useState } from "react";
import { PageHeader, Panel, Tabs } from "@/components/common/layout-parts";
import { SearchInput } from "@/components/forms/SearchInput";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { QuestionFormDialog } from "@/features/questions/components/QuestionFormDialog";
import { QuestionList } from "@/features/questions/components/QuestionList";
import { LinkSelect, type LinkField } from "@/features/questions/components/QuestionLinkSelects";
import { Revision } from "@/features/questions/components/Revision";
import { useListParams } from "@/hooks/use-list-params";
import { useIsOffline } from "@/store/network-store";

const FILTERS: [LinkField, string][] = [
  ["skill_id", "All skills"],
  ["interview_id", "All interviews"],
  ["project_id", "All projects"],
];

const SORTS = [
  { value: "due_on", label: "Due date" },
  { value: "-created_at", label: "Newest" },
  { value: "-forgot_count", label: "Most forgotten" },
];

const KEYS = ["view", "q", "due", "sort", "skill_id", "interview_id", "project_id"] as const;

function AllQuestions() {
  const { values, page, setValue, setPage } = useListParams(KEYS, { sort: "due_on" });
  return (
    <>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <SearchInput label="Search questions" value={values.q} onChange={(v) => setValue("q", v)} />
        {FILTERS.map(([field, all]) => (
          <LinkSelect
            key={field}
            field={field}
            aria-label={all}
            placeholder={all}
            value={values[field]}
            onChange={(e) => setValue(field, e.target.value)}
          />
        ))}
        <Select
          aria-label="Due"
          placeholder="Any due date"
          options={[{ value: "true", label: "Due now" }]}
          value={values.due}
          onChange={(e) => setValue("due", e.target.value)}
        />
        <Select
          aria-label="Sort"
          options={SORTS}
          value={values.sort}
          onChange={(e) => setValue("sort", e.target.value)}
        />
      </div>
      <QuestionList
        params={{
          page,
          page_size: 20,
          q: values.q,
          sort: values.sort,
          due: values.due ? "true" : undefined,
          skill_id: values.skill_id,
          interview_id: values.interview_id,
          project_id: values.project_id,
        }}
        onPage={setPage}
        emptyTitle="No questions found"
      />
    </>
  );
}

export default function QuestionsPage() {
  const { values, setValue } = useListParams(KEYS);
  const offline = useIsOffline();
  const [adding, setAdding] = useState(false);
  const all = values.view === "all";
  return (
    <>
      <PageHeader
        title="Question bank"
        description="Keep interview questions and revise the ones that are due."
        actions={
          <Button disabled={offline} onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add question
          </Button>
        }
      />
      <Tabs
        label="Question views"
        value={all ? "all" : "due"}
        onChange={(v) => setValue("view", v === "all" ? "all" : "")}
        tabs={[
          { value: "due", label: "Due today" },
          { value: "all", label: "All" },
        ]}
      />
      <Panel>{all ? <AllQuestions /> : <Revision />}</Panel>
      {adding && <QuestionFormDialog question={null} onClose={() => setAdding(false)} />}
    </>
  );
}
