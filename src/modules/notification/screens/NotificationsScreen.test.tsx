import { waitFor } from "@testing-library/react-native";

import { api } from "@/core/api/client";
import { queryKeys } from "@/core/query/queryKeys";
import { makeTestQueryClient, renderScreen } from "@/test-utils/renderScreen";

import { NotificationsScreen } from "./NotificationsScreen";

jest.mock("@/core/api/client", () => ({
  api: { get: jest.fn(), patch: jest.fn() },
}));

jest.mock("../hooks/useNotifications", () => ({
  useNotifications: () => ({
    data: {
      items: [
        {
          id: "n-1",
          type: "task.created",
          title: "Task",
          body: "A task was created",
          entity_type: "task",
          entity_id: "task-1",
          created_at: "2026-12-23T00:00:00Z",
        },
      ],
      total: 1,
      unread: 1,
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
  }),
}));

const patch = api.patch as jest.Mock;

const signedIn = {
  preloadedState: {
    auth: {
      user: { id: "u-1", email: "ada@acme.test", role: "manager" as const },
      hydrated: true,
    },
  },
};

beforeEach(() => {
  patch.mockReset();
  patch.mockResolvedValue({});
});

describe("NotificationsScreen", () => {
  it("marks the general notification feed read when it opens", async () => {
    const queryClient = makeTestQueryClient();
    queryClient.setQueryData(queryKeys.notifications.all, {
      items: [
        {
          id: "n-1",
          type: "task.created",
          title: "Task",
          body: "A task was created",
          entity_type: "task",
          entity_id: "task-1",
          created_at: "2026-12-23T00:00:00Z",
        },
      ],
      total: 1,
      unread: 1,
    });

    await renderScreen(<NotificationsScreen embedded />, {
      ...signedIn,
      queryClient,
    });

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("/notifications/read-all", null, {
        params: { scope: "general" },
      });
    });

    await waitFor(() => {
      const cached = queryClient.getQueryData<{ unread: number }>(
        queryKeys.notifications.all,
      );
      expect(cached?.unread).toBe(0);
    });
  });
});
