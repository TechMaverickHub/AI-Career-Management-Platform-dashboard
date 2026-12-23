import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { LoadingBlock, QueryState } from "@/components/feedback/states";
import {
  DefinitionList,
  ExternalLink,
  PageHeader,
  Panel,
  PlainText,
} from "@/components/common/layout-parts";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { Project } from "@/features/projects/api";
import { GenerateQuestions } from "@/features/projects/components/GenerateQuestions";
import { ProjectFormDialog } from "@/features/projects/components/ProjectFormDialog";
import { useDeleteProject, useProject } from "@/features/projects/hooks";
import { QuestionFormDialog } from "@/features/questions/components/QuestionFormDialog";
import { QuestionList } from "@/features/questions/components/QuestionList";
import { useIsOffline } from "@/store/network-store";

function Actions({ project }: { project: Project }) {
  const remove = useDeleteProject();
  const navigate = useNavigate();
  const offline = useIsOffline();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <Button variant="secondary" disabled={offline} onClick={() => setEditing(true)}>
        <Pencil className="h-4 w-4" aria-hidden />
        Edit
      </Button>
      <Button variant="ghost" disabled={offline} onClick={() => setDeleting(true)}>
        <Trash2 className="h-4 w-4" aria-hidden />
        Delete
      </Button>
      {editing && <ProjectFormDialog project={project} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete this project?"
        description="The project is deleted permanently. Its questions are kept, without the project."
        confirmLabel="Delete project"
        tone="danger"
        onConfirm={async () => {
          await remove.mutateAsync(project.id);
          void navigate("/projects", { replace: true });
        }}
      />
    </>
  );
}

function ProjectQuestions({ projectId }: { projectId: string }) {
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const offline = useIsOffline();
  return (
    <Panel
      title="Questions"
      actions={
        <Button size="sm" disabled={offline} onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Add question
        </Button>
      }
    >
      <QuestionList
        params={{ project_id: projectId, page, page_size: 20 }}
        onPage={setPage}
        emptyTitle="No questions for this project yet"
      />
      {adding && (
        <QuestionFormDialog
          question={null}
          defaults={{ project_id: projectId }}
          onClose={() => setAdding(false)}
        />
      )}
    </Panel>
  );
}

export default function ProjectDetailPage() {
  const { id = "" } = useParams();
  const query = useProject(id);
  return (
    <>
      <Link
        to="/projects"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Projects
      </Link>
      <QueryState query={query} loading={<LoadingBlock rows={8} />}>
        {(project) => (
          // Keyed so paging and pending proposals never carry over to another project.
          <div key={project.id} className="flex flex-col gap-4">
            <PageHeader title={project.name} actions={<Actions project={project} />} />
            <Panel title="Details">
              <DefinitionList
                items={[
                  ["Role", project.role ?? "—"],
                  ["Period", project.period ?? "—"],
                  ["Tech stack", project.tech_stack.join(", ") || "—"],
                  [
                    "URL",
                    project.url ? (
                      <ExternalLink href={project.url}>{project.url}</ExternalLink>
                    ) : (
                      "—"
                    ),
                  ],
                ]}
              />
              <PlainText text={project.description} className="mt-3 text-sm leading-relaxed" />
            </Panel>
            <ProjectQuestions projectId={project.id} />
            <GenerateQuestions project={project} />
          </div>
        )}
      </QueryState>
    </>
  );
}
