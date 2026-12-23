export const WS_EVENTS = {
  WORKSPACE_JOIN:
    "workspace.join",

  WORKSPACE_LEAVE:
    "workspace.leave",

  MESSAGE_SEND:
    "message.send",

  MESSAGE_CREATED:
    "message.created",

  DIRECT_MESSAGE_CREATED:
    "direct_message.created",

  MESSAGE_UPDATED:
    "message.updated",

  NOTIFICATION_CREATED:
    "notification.created",

  ERROR:
    "error",
} as const;