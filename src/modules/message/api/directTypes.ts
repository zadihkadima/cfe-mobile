export type DirectMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export type DirectMessageParticipant = {
  id: string;
  name: string;
  role: "admin" | "manager";
};

export type DirectMessageConversation = {
  id: string;
  other_participant: DirectMessageParticipant;
  last_message?: DirectMessage;
  unread_count: number;
  updated_at: string;
};

export type DirectMessageConversationsResponse = {
  items: DirectMessageConversation[];
};

export type DirectMessagesResponse = {
  items: DirectMessage[];
  has_more: boolean;
  next_cursor?: string;
};

export type DirectMessageUnreadResponse = {
  count: number;
};
