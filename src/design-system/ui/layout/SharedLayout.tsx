import { ArrowLeft } from "lucide-react-native";
import React, { PropsWithChildren, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

import { Screen } from "./Screen";
import { KeyboardAvoidingContainer } from "./KeyboardAvoidingContainer";
import { AppHeader } from "../navigation/AppHeader";
import { Drawer } from "../navigation/Drawer";
import { Breadcrumbs, BreadcrumbItem } from "../navigation/Breadcrumbs";
import { useNotifications } from "@/modules/notification/hooks/useNotifications";
import { useUnread } from "@/modules/notification/hooks/useUnread";
import { useSelector } from "react-redux";
import { RootState } from "@/core/store";
import { clientMenu } from "../navigation/menuData";
import { managerMenu } from "../navigation/menuData";
import { adminMenu } from "../navigation/menuData";

type BackButton = {
  onPress(): void;
  label?: string;
  /** "pill" shows a rounded pill with text; "icon" shows a compact circular arrow button. */
  variant?: "pill" | "icon";
};

interface Props extends PropsWithChildren {
  title: string;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?(): void;
  breadcrumbs?: BreadcrumbItem[];
  backButton?: BackButton;
}

export function SharedLayout({
  children,
  // Accepted for interface compatibility but not rendered here; breadcrumbs
  // carry the page identity in this layout.
  title: _title,
  scroll = true,
  refreshing = false,
  onRefresh,
  breadcrumbs = [],
  backButton,
}: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const user = useSelector((state: RootState) => state.auth.user);

  let menu = clientMenu;
  if (user?.role === "manager") menu = managerMenu;
  else if (user?.role === "admin") menu = adminMenu;

  const { data: notifications } = useNotifications();
  const unread = useUnread();

  const unreadMessages = unread.forKind("message");
  const unreadMessageNotifications = unread.forNotificationKind("message");

  // Messages have their own entry in the drawer, so counting them here as well
  // would light up two rows for one new message.
  const unreadNotifications = Math.max(
    (notifications?.unread ?? 0) - unreadMessageNotifications,
    0,
  );

  const drawerItems = menu.drawerItems.map((item) => {
    if (item.title === "Messages") {
      return { ...item, badge: unreadMessages };
    }
    if (item.title === "Notifications") {
      return { ...item, badge: unreadNotifications };
    }
    return item;
  });

  return (
    <Screen>
      <View className="flex-1 bg-background dark:bg-dark-background">
        <AppHeader
          onMenu={() => setDrawerOpen(true)}
        />

      {backButton && (
        <View className="py-2 pl-4">
          {backButton.variant === "icon" ? (
            <Pressable
              onPress={backButton.onPress}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.12)",
                backgroundColor: "rgba(255,255,255,0.06)",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.18,
                shadowRadius: 2,
                elevation: 2,
              }}
            >
              <ArrowLeft size={18} color="#2563EB" />
            </Pressable>
          ) : (
            <Pressable
              onPress={backButton.onPress}
              accessibilityRole="button"
              accessibilityLabel={backButton.label ?? "Go back"}
              style={{
                flexDirection: "row",
                alignItems: "center",
                alignSelf: "flex-start",
                gap: 6,
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.12)",
                backgroundColor: "rgba(255,255,255,0.06)",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.15,
                shadowRadius: 2,
                elevation: 2,
              }}
            >
              <ArrowLeft size={16} color="#2563EB" />
              {backButton.label ? (
                <Text className="text-primary" style={{ fontSize: 14 }}>
                  {backButton.label}
                </Text>
              ) : null}
            </Pressable>
          )}
        </View>
      )}

        {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <KeyboardAvoidingContainer className="flex-1">
          {scroll ? (
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{
                padding: 24,
                paddingBottom: 40,
              }}
              refreshControl={
                onRefresh ? (
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                  />
                ) : undefined
              }
            >
              {children}
            </ScrollView>
          ) : (
            <View className="flex-1 px-6 pt-6">
              {children}
            </View>
          )}
        </KeyboardAvoidingContainer>

        <Drawer
          drawerItems={drawerItems}
          drawerBottomItems={menu.drawerBottomItems}
          visible={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        />
      </View>
    </Screen>
  );
}
