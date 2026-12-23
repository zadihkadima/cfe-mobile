import { api } from "@/core/api/client";

import {
  DirectMessage,
  DirectMessageConversation,
  DirectMessageConversationsResponse,
  DirectMessagesResponse,
  DirectMessageUnreadResponse,
} from "./directTypes";

export async function getDirectConversations() {
  const { data } =
    await api.get<DirectMessageConversationsResponse>("/direct-messages");
  return data;
}

export async function createDirectConversation(managerId: string) {
  const { data } = await api.post<DirectMessageConversation>(
    "/direct-messages",
    {
      manager_id: managerId,
    },
  );
  return data;
}

export async function getDirectMessages(
  conversationId: string,
  cursor?: string,
) {
  const { data } = await api.get<DirectMessagesResponse>(
    `/direct-messages/${conversationId}/messages`,
    {
      params: cursor ? { cursor } : undefined,
    },
  );
  return data;
}

export async function sendDirectMessage(
  conversationId: string,
  content: string,
) {
  const { data } = await api.post<DirectMessage>(
    `/direct-messages/${conversationId}/messages`,
    { content },
  );
  return data;
}

export async function markDirectMessagesRead(conversationId: string) {
  await api.patch(`/direct-messages/${conversationId}/read`);
}

export async function getDirectMessageUnreadCount() {
  const { data } = await api.get<DirectMessageUnreadResponse>(
    "/direct-messages/unread-count",
  );
  return data.count;
}
