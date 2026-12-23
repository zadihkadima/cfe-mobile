import { Home, FolderKanban, Settings, UserPlus } from "lucide-react-native";

export const clientMenu = {
  drawerItems: [
    {
      title: "Home",
      href: "/user/client",
      icon: Home,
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
  ],

  drawerBottomItems: [
    {
      title: "Settings",
      href: "/user/settings",
      icon: Settings,
    },
  ],
};
