import { router } from "expo-router";
import { View } from "react-native";

import { ActionChip } from "./ActionChip";

type QuickAction = {
  title: string;
  href: string;
};

export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const dashboardAction = actions.find((action) => action.title === "Dashboard");
  const needsAttentionAction: QuickAction = {
    title: "Needs Your Attention",
    href: dashboardAction?.href ?? "/",
  };
  const visibleActions = [
    needsAttentionAction,
    ...actions.filter(
      (action) => action.title !== "Needs Your Attention",
    ),
  ];

  return (
    <View
      className="
      flex-row
      flex-wrap
      gap-3
      "
    >
      {visibleActions.map((action) => (
        <ActionChip
          key={action.href}
          title={action.title}
          onPress={() => router.push(action.href)}
        />
      ))}
    </View>
  );
}