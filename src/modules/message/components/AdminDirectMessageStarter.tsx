import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { Manager } from "@/modules/admin/api/manager/types";
import { useManagers } from "@/modules/admin/hooks/manager/useManagers";
import { queryKeys } from "@/core/query/queryKeys";
import { ListItem } from "@/design-system/ui";

import { createDirectConversation } from "../api/directApi";

export function AdminDirectMessageStarter() {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Start a direct conversation"
        onPress={() => setVisible(true)}
        className="self-start rounded-lg bg-primary px-4 py-2.5"
      >
        <Text className="font-semibold text-white">New direct message</Text>
      </Pressable>
      {visible ? <ManagerPicker onClose={() => setVisible(false)} /> : null}
    </>
  );
}

function ManagerPicker({ onClose }: { onClose(): void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [starting, setStarting] = useState<string | null>(null);
  const { data, isLoading, isError, refetch } = useManagers({
    page: 1,
    limit: 100,
    is_active: true,
  });

  async function start(manager: Manager) {
    if (starting) {
      return;
    }

    setStarting(manager.id);
    try {
      const conversation = await createDirectConversation(manager.id);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.directMessages.all,
      });
      onClose();
      router.push(`/user/direct-messages/${conversation.id}`);
    } catch {
      Alert.alert(
        "Could not start conversation",
        "Please try again. The conversation was not opened.",
      );
    } finally {
      setStarting(null);
    }
  }

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-background px-5 pt-6 dark:bg-dark-background">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-lg font-semibold text-text dark:text-dark-text">
            Choose a manager
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close manager picker"
            onPress={onClose}
            className="rounded-lg px-3 py-2"
          >
            <Text className="font-semibold text-primary">Close</Text>
          </Pressable>
        </View>

        {isLoading ? <ActivityIndicator /> : null}
        {isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void refetch()}
            className="py-4"
          >
            <Text className="text-danger">
              Managers could not be loaded. Tap to retry.
            </Text>
          </Pressable>
        ) : null}
        {!isLoading && !isError && (data?.items.length ?? 0) === 0 ? (
          <Text className="py-4 text-text-secondary dark:text-dark-text-secondary">
            No active managers are available.
          </Text>
        ) : null}
        <FlatList
          data={data?.items ?? []}
          keyExtractor={(manager) => manager.id}
          ItemSeparatorComponent={() => (
            <View className="ml-4 h-px bg-divider dark:bg-dark-divider" />
          )}
          renderItem={({ item }) => (
            <ListItem
              title={
                `${item.first_name} ${item.last_name}`.trim() || item.email
              }
              subtitle={item.email}
              trailing={
                starting === item.id ? <ActivityIndicator size="small" /> : null
              }
              onPress={() => void start(item)}
            />
          )}
        />
      </View>
    </Modal>
  );
}
