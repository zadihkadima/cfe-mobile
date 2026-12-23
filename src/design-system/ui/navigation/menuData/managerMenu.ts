import {
  Home,
  FolderKanban,
  Settings,
  Users,
  UserPlus,
  ClipboardCheck,
} from "lucide-react-native";

export const managerMenu = {
  drawerItems: [
    {
      title: "Home",
      href: "/user/manager",
      icon: Home,
    },
    {
      title: "Clients",
      href: "/user/manager/clients",
      icon: Users,
    },
    {
      title: "Workspaces",
      href: "/user/workspaces",
      icon: FolderKanban,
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
