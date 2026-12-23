/** Routes (UI.md). Feature pages are lazy-loaded; everything but /login needs a session. */
import { lazy } from "react";
import type { RouteObject } from "react-router";
import { Link } from "react-router";
import { RouteErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { EmptyState } from "@/components/feedback/states";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";

const LoginPage = lazy(() => import("@/features/auth/pages/LoginPage"));
const OverviewPage = lazy(() => import("@/features/dashboard/pages/OverviewPage"));
const CareerProfilePage = lazy(() => import("@/features/career-profile/pages/CareerProfilePage"));
const ProfileOptimizerPage = lazy(
  () => import("@/features/profile-optimizer/pages/ProfileOptimizerPage"),
);
const JobsPage = lazy(() => import("@/features/jobs/pages/JobsPage"));
const JobDetailPage = lazy(() => import("@/features/jobs/pages/JobDetailPage"));
const ApplicationsPage = lazy(() => import("@/features/applications/pages/ApplicationsPage"));
const ApplicationDetailPage = lazy(
  () => import("@/features/applications/pages/ApplicationDetailPage"),
);
const RecruitersPage = lazy(() => import("@/features/recruiters/pages/RecruitersPage"));
const SkillsPage = lazy(() => import("@/features/skills/pages/SkillsPage"));
const LearningPage = lazy(() => import("@/features/learning/pages/LearningPage"));
const InterviewsPage = lazy(() => import("@/features/interviews/pages/InterviewsPage"));
const InterviewDetailPage = lazy(() => import("@/features/interviews/pages/InterviewDetailPage"));
const ProjectsPage = lazy(() => import("@/features/projects/pages/ProjectsPage"));
const ProjectDetailPage = lazy(() => import("@/features/projects/pages/ProjectDetailPage"));
const QuestionsPage = lazy(() => import("@/features/questions/pages/QuestionsPage"));
const AssistantPage = lazy(() => import("@/features/assistant/pages/AssistantPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/pages/NotificationsPage"));
const SettingsPage = lazy(() => import("@/features/settings/pages/SettingsPage"));

function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      action={
        <Link to="/" className="text-accent hover:underline">
          Go to the overview
        </Link>
      }
    />
  );
}

export const routes: RouteObject[] = [
  { path: "/login", element: <LoginPage />, errorElement: <RouteErrorBoundary /> },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        element: <DashboardLayout />,
        errorElement: <RouteErrorBoundary />,
        children: [
          { index: true, element: <OverviewPage /> },
          { path: "career-profile", element: <CareerProfilePage /> },
          { path: "profile-optimizer", element: <ProfileOptimizerPage /> },
          { path: "jobs", element: <JobsPage /> },
          { path: "jobs/:id", element: <JobDetailPage /> },
          { path: "applications", element: <ApplicationsPage /> },
          { path: "applications/:id", element: <ApplicationDetailPage /> },
          { path: "recruiters", element: <RecruitersPage /> },
          { path: "skills", element: <SkillsPage /> },
          { path: "learning", element: <LearningPage /> },
          { path: "interviews", element: <InterviewsPage /> },
          { path: "interviews/:id", element: <InterviewDetailPage /> },
          { path: "projects", element: <ProjectsPage /> },
          { path: "projects/:id", element: <ProjectDetailPage /> },
          { path: "questions", element: <QuestionsPage /> },
          { path: "assistant", element: <AssistantPage /> },
          { path: "notifications", element: <NotificationsPage /> },
          { path: "settings", element: <SettingsPage /> },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
];
