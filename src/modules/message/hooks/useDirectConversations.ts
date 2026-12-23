import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";

import { RootState } from "@/core/store";
import { queryKeys } from "@/core/query/queryKeys";

import { getDirectConversations } from "../api/directApi";

export function useDirectConversations() {
  const user = useSelector((state: RootState) => state.auth.user);
  const hydrated = useSelector((state: RootState) => state.auth.hydrated);
  const canAccess = user?.role === "admin" || user?.role === "manager";

  return useQuery({
    queryKey: queryKeys.directMessages.list,
    queryFn: getDirectConversations,
    enabled: hydrated && !!user && canAccess,
  });
}
