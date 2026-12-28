import { FolderGit2, Settings } from "lucide-react";

interface SidebarLinkItem {
  href: string;
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  pattern: RegExp;
}

const sidebarLinks: SidebarLinkItem[] = [
  {
    href: "/projects",
    icon: FolderGit2,
    label: "Projects",
    pattern: /^\/projects/,
  },
  {
    href: "/settings",
    icon: Settings,
    label: "Settings",
    pattern: /^\/settings/,
  },
];

export default sidebarLinks;
