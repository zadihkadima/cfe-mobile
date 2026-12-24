// src/menuData/adminMenu.ts

import {
  Building2,
  Home,
  FolderKanban,
  LockKeyhole,
  Settings,
  Users,
  UserPlus,
  ClipboardCheck,
  Inbox,
} from "lucide-react-native";

export const adminMenu = {
  drawerItems: [
    {
      title: "Home",
      href: "/user/admin",
      icon: Home,
    },
    {
      title: "Managers",
      href: "/user/admin/managers",
      icon: Users,
    },
    {
      title: "Clients",
      href: "/user/admin/clients",
      icon: Building2,
    },
    {
      title: "Locked Accounts",
      href: "/user/admin/locked-accounts",
      icon: LockKeyhole,
    },

    {
      title: "Workspaces",
      href: "/user/admin/workspaces",
      icon: FolderKanban,
    },
    {
      title: "Public uploads",
      href: "/user/admin/public-quick-uploads",
      icon: Inbox,
    },
    // Single pending invites entry
    {
      title: "Pending Invites",
      href: "/user/admin/invites/clients",
      icon: Users,
    },
    {
      title: "Invite a Client",
      href: "/user/onboarding/invite",
      icon: UserPlus,
    },
    {
      title: "Client Applications",
      href: "/user/onboarding/applications",
      icon: ClipboardCheck,
    },
  ],

  drawerBottomItems: [
    {
      title: "Settings",
      href: "/user/settings",
      icon: Settings,
    },
  ],
};
