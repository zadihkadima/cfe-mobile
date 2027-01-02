import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";

import { queryKeys } from "@/core/query/queryKeys";
import { RootState } from "@/core/store";
import { SharedLayout } from "@/design-system/ui/layout/SharedLayout";
import { formatMessageTime } from "@/core/format/formatMessageTime";

import {
  getDirectMessages,
  markDirectMessagesRead,
  sendDirectMessage,
} from "../api/directApi";
import { DirectMessage } from "../api/directTypes";
import { useDirectConversations } from "../hooks/useDirectConversations";
import { useDirectMessageSocket } from "../hooks/useDirectMessageSocket";
import { useKeyboardVisible } from "@/core/hooks/useKeyboardVisible";

export function DirectMessageScreen({
  conversationId,
}: {
  conversationId: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useSelector((state: RootState) => state.auth.user);
  const canAccess = user?.role === "admin" || user?.role === "manager";
  const conversations = useDirectConversations();
  const messages = useInfiniteQuery({
    queryKey: queryKeys.directMessages.messages(conversationId),
    queryFn: ({ pageParam }) => getDirectMessages(conversationId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.has_more ? lastPage.next_cursor : undefined,
    enabled: canAccess && !!conversationId,
  });
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<DirectMessage>>(null);
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  useDirectMessageSocket(canAccess);

  const otherParticipant = useMemo(
    () =>
      conversations.data?.items.find((item) => item.id === conversationId)
        ?.other_participant,
    [conversationId, conversations.data?.items],
  );

  useEffect(() => {
    if (!canAccess || !messages.data) {
      return;
    }

    let active = true;
    void markDirectMessagesRead(conversationId)
      .then(async () => {
        if (!active) {
          return;
        }
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: queryKeys.directMessages.list,
          }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.directMessages.unread,
          }),
        ]);
      })
      .catch(() => {
        if (active) {
          Alert.alert(
            "Read status could not be updated",
            "Your messages are visible, but the unread count may be stale.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [canAccess, conversationId, messages.data, queryClient]);

  const items = useMemo(
    () =>
      [...(messages.data?.pages ?? [])].reverse().flatMap((page) => page.items),
    [messages.data?.pages],
  );
  const newestMessageID = items[items.length - 1]?.id;

  useEffect(() => {
    if (newestMessageID) {
      listRef.current?.scrollToEnd({ animated: false });
    }
  }, [newestMessageID]);

  const send = useCallback(async () => {
    const content = draft.trim();
    if (!content || sending) {
      return;
    }

    setSending(true);
    try {
      await sendDirectMessage(conversationId, content);
      setDraft("");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.directMessages.messages(conversationId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.directMessages.list,
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.directMessages.unread,
        }),
      ]);
    } catch {
      Alert.alert(
        "Message not sent",
        "Your text is still here. Check your connection and try again.",
      );
    } finally {
      setSending(false);
    }
  }, [conversationId, draft, queryClient, sending]);

  if (!canAccess) {
    return (
      <SharedLayout
        title="Direct messages"
        backButton={{ onPress: () => router.back(), label: "Back" }}
      >
        <Text className="text-danger">
          Direct conversations are available to administrators and managers.
        </Text>
      </SharedLayout>
    );
  }

  return (
    <SharedLayout
      title="Direct messages"
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Messages", href: "/user/messages" },
        { label: otherParticipant?.name ?? "Direct conversation" },
      ]}
      backButton={{ onPress: () => router.back(), label: "Messages" }}
      scroll={false}
    >
      <View className="flex-1">
        {messages.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : messages.isError ? (
          <View className="flex-1 items-center justify-center">
            <Text className="mb-3 text-danger">
              This conversation could not be loaded.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void messages.refetch()}
            >
              <Text className="font-semibold text-primary">Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerClassName="flex-grow justify-end py-3"
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              messages.hasNextPage ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Load earlier direct messages"
                  disabled={messages.isFetchingNextPage}
                  onPress={() => void messages.fetchNextPage()}
                  className="items-center py-3"
                >
                  {messages.isFetchingNextPage ? (
                    <ActivityIndicator size="small" />
                  ) : (
                    <Text className="font-semibold text-primary">
                      Load earlier messages
                    </Text>
                  )}
                </Pressable>
              ) : null
            }
            renderItem={({ item }) => {
              const own = item.sender_id === user?.id;
              return (
                <View
                  className={`my-1.5 w-full flex-row px-2 ${
                    own ? "justify-end" : "justify-start"
                  }`}
                >
                  <View
                    className={`max-w-[82%] rounded-[18px] px-4 py-2.5 ${
                      own
                        ? "bg-text dark:bg-dark-text"
                        : "bg-surface dark:bg-dark-surface"
                    }`}
                  >
                    <Text
                      selectable
                      className={
                        own
                          ? "text-background dark:text-dark-background"
                          : "text-text dark:text-dark-text"
                      }
                    >
                      {item.content}
                    </Text>
                    <Text
                      className={`mt-1 text-right text-[10px] ${
                        own
                          ? "text-background/70 dark:text-dark-background/70"
                          : "text-text-muted dark:text-dark-text-muted"
                      }`}
                    >
                      {formatMessageTime(item.created_at)}
                    </Text>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <Text className="px-4 py-6 text-center text-text-secondary dark:text-dark-text-secondary">
                Send a message to start this conversation.
              </Text>
            }
          />
        )}

        <View
          className="flex-row items-end border-t border-border bg-surface p-2.5 dark:border-dark-border dark:bg-dark-surface"
          style={{
            paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 10),
          }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            accessibilityLabel="Write a direct message"
            editable={!sending}
            multiline
            returnKeyType="send"
            submitBehavior="submit"
            blurOnSubmit={false}
            onSubmitEditing={() => void send()}
            className="max-h-[120px] min-h-11 flex-1 rounded-[22px] border border-border bg-background px-4 py-2.5 text-text dark:border-dark-border dark:bg-dark-background dark:text-dark-text"
          />
          <Pressable
            onPress={() => void send()}
            disabled={sending || !draft.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send direct message"
            accessibilityState={{
              disabled: sending || !draft.trim(),
              busy: sending,
            }}
            className={`ml-2 h-11 min-w-16 items-center justify-center rounded-full bg-primary px-4 ${
              sending || !draft.trim() ? "opacity-40" : ""
            }`}
          >
            <Text className="font-semibold text-white">
              {sending ? "Sending" : "Send"}
            </Text>
          </Pressable>
        </View>
      </View>
    </SharedLayout>
  );
}
