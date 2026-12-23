import { FlatList, Pressable, View } from "react-native";

import { useMemo } from "react";

import { useRouter } from "expo-router";
import { useSelector } from "react-redux";

import { RootState } from "@/core/store";
import { useWorkspaces } from "@/modules/workspace/hooks/useWorkspaces";
import { Workspace } from "@/modules/workspace/api/types";
import { SharedLayout } from "@/design-system/ui/layout/SharedLayout";
import { QueryState } from "@/core/components/QueryState";
import { ListItem } from "@/design-system/ui";
import { Text } from "@/design-system/ui/typography/Text";
import { UnreadBadge } from "@/design-system/ui/display/UnreadBadge";
import { useUnread } from "@/modules/notification/hooks/useUnread";
import { formatRelativeTime } from "@/core/format/formatRelativeTime";
import { useDirectConversations } from "../hooks/useDirectConversations";
import { useDirectMessageSocket } from "../hooks/useDirectMessageSocket";
import { DirectMessageConversation } from "../api/directTypes";
import { AdminDirectMessageStarter } from "../components/AdminDirectMessageStarter";

const breadcrumbs = [
  { label: "Home", href: "/" },
  { label: "Messages" },
];

function WorkspaceThread({
  workspace,
  unread,
}: {
  workspace: Workspace;
  unread: number;
}) {
  const router = useRouter();

  return (
    <ListItem
      title={workspace.name}
      subtitle={workspace.description || undefined}
      trailing={
        <View className="flex-row items-center gap-2">
          <UnreadBadge
            count={unread}
            label={`unread messages in ${workspace.name}`}
          />

          <Text
            variant="caption"
            className="text-text-muted dark:text-dark-text-muted"
          >
            {formatRelativeTime(workspace.updated_at)}
          </Text>
        </View>
      }
      onPress={() => router.push(`/user/workspaces/${workspace.id}/messages`)}
    />
  );
}

function DirectThread({
  conversation,
}: {
  conversation: DirectMessageConversation;
}) {
  const router = useRouter();

  return (
    <ListItem
      title={conversation.other_participant.name}
      subtitle={conversation.last_message?.content || "Start a conversation"}
      trailing={
        <View className="flex-row items-center gap-2">
          <UnreadBadge
            count={conversation.unread_count}
            label={`unread direct messages with ${conversation.other_participant.name}`}
          />
          <Text
            variant="caption"
            className="text-text-muted dark:text-dark-text-muted"
          >
            {formatRelativeTime(
              conversation.last_message?.created_at ?? conversation.updated_at,
            )}
          </Text>
        </View>
      }
      onPress={() => router.push(`/user/direct-messages/${conversation.id}`)}
    />
  );
}

export function MessageInboxScreen({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useWorkspaces({
      page: 1,
      limit: 100,
      sort: "updated_at",
      order: "desc",
      is_archived: false,
    });

  const unread = useUnread();
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const canUseDirectMessages = role === "admin" || role === "manager";
  const directConversations = useDirectConversations();
  useDirectMessageSocket(canUseDirectMessages);

  /*
   * Conversations with something waiting are floated to the top.
   *
   * Unlike the workspace list, sorting here is honest: this screen asks for
   * every conversation in one page rather than paginating, so nothing can be
   * left stranded on a later page while appearing to have been reordered.
   *
   * Within each group the server's ordering by recency is preserved, because
   * `sort` is stable and the comparison only distinguishes the two groups.
   */
  const workspaces = useMemo(() => {
    const items = [...(data?.items ?? [])];

    return items.sort(
      (a, b) =>
        Number(unread.forWorkspaceKind(b.id, "message") > 0) -
        Number(unread.forWorkspaceKind(a.id, "message") > 0),
    );
  }, [data?.items, unread]);

  const content = (
    <QueryState
        isLoading={
          isLoading ||
          (canUseDirectMessages && directConversations.isLoading)
        }
        isError={isError}
        error={error}
        onRetry={() => {
          void refetch();
          if (canUseDirectMessages) {
            void directConversations.refetch();
          }
        }}
        isEmpty={
          workspaces.length === 0 &&
          (!canUseDirectMessages ||
            (directConversations.data?.items.length ?? 0) === 0) &&
          !directConversations.isError
        }
        emptyMessage="No conversations yet"
        emptyDescription="Your direct and workspace conversations appear here."
        skeletonCount={6}
      >
        <FlatList
          data={workspaces}
          keyExtractor={(workspace) => workspace.id}
          // The list scrolls itself rather than sitting inside the layout's
          // ScrollView. It was previously `scrollEnabled={false}` under a
          // scrolling parent, which silently defeats virtualisation: every row
          // mounts at once, so the limit of 100 above meant a hundred rows
          // rendered to show the eight that fit on screen.
          contentContainerClassName="pb-6"
          ItemSeparatorComponent={() => (
            <View className="ml-4 h-px bg-divider dark:bg-dark-divider" />
          )}
          ListHeaderComponent={
            canUseDirectMessages ? (
              <View className="mb-3">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text variant="heading">Direct messages</Text>
                  {role === "admin" ? <AdminDirectMessageStarter /> : null}
                </View>
                {directConversations.isError ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void directConversations.refetch()}
                    className="py-3"
                  >
                    <Text className="text-danger">
                      Direct conversations could not be loaded. Tap to retry.
                    </Text>
                  </Pressable>
                ) : null}
                {(directConversations.data?.items ?? []).map((conversation) => (
                  <DirectThread
                    key={conversation.id}
                    conversation={conversation}
                  />
                ))}
                {workspaces.length > 0 ? (
                  <Text variant="heading" className="mb-2 mt-4">
                    Workspace messages
                  </Text>
                ) : null}
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <WorkspaceThread
              workspace={item}
              unread={unread.forWorkspaceKind(item.id, "message")}
            />
          )}
        />
    </QueryState>
  );

  if (embedded) {
    return content;
  }

  return (
    <SharedLayout
      title="Messages"
      breadcrumbs={breadcrumbs}
      refreshing={isRefetching || directConversations.isRefetching}
      onRefresh={() => {
        void refetch();
        if (canUseDirectMessages) {
          void directConversations.refetch();
        }
      }}
      scroll={false}
    >
      {content}
    </SharedLayout>
  );
}
