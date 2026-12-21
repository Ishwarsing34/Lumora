import { FolderGit2, Settings } from "lucide-react";

interface SidebarLinkItem {
  href: string;
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  iconColor: string;
  pattern: RegExp;
}

const sidebarLinks: SidebarLinkItem[] = [
  {
    href: "/projects",
    icon: FolderGit2,
    label: "Projects",
    iconColor: "hsl(var(--aurora-violet))",
    pattern: /^\/projects/,
  },
  {
    href: "/settings",
    icon: Settings,
    label: "Settings",
    iconColor: "hsl(var(--aurora-aqua))",
    pattern: /^\/settings/,
  },
];

export default sidebarLinks;
