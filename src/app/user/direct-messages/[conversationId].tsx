import { useLocalSearchParams } from "expo-router";

import { DirectMessageScreen } from "@/modules/message/screens/DirectMessageScreen";

export default function DirectMessagePage() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();

  if (!conversationId) {
    return null;
  }

  return <DirectMessageScreen conversationId={conversationId} />;
}
