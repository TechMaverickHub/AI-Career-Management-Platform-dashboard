/** Sidebar navigation, in the order of UI.md. */
import {
  Bell,
  Bot,
  Briefcase,
  CalendarClock,
  FolderGit2,
  GraduationCap,
  KanbanSquare,
  LayoutDashboard,
  ListChecks,
  Settings,
  Sparkles,
  UserRound,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/career-profile", label: "Career profile", icon: UserRound },
  { to: "/profile-optimizer", label: "Profile optimizer", icon: Sparkles },
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/applications", label: "Applications", icon: KanbanSquare },
  { to: "/recruiters", label: "Recruiters", icon: Users },
  { to: "/skills", label: "Skills", icon: Wrench },
  { to: "/learning", label: "Learning", icon: GraduationCap },
  { to: "/interviews", label: "Interviews", icon: CalendarClock },
  { to: "/projects", label: "Projects", icon: FolderGit2 },
  { to: "/questions", label: "Question bank", icon: ListChecks },
  { to: "/assistant", label: "AI assistant", icon: Bot },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings },
];
