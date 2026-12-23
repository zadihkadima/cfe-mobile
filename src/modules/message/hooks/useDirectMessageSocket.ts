import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { tokenService } from "@/core/auth/tokenService";
import { queryKeys } from "@/core/query/queryKeys";
import { websocketClient } from "@/core/websocket/client";
import { WS_EVENTS } from "@/core/websocket/events";

export function useDirectMessageSocket(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    websocketClient.connect(() => tokenService.getAccessToken());
    return websocketClient.listen((event) => {
      if (event.type !== WS_EVENTS.DIRECT_MESSAGE_CREATED) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey: queryKeys.directMessages.all,
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.directMessages.unread,
      });
    });
  }, [enabled, queryClient]);
}
