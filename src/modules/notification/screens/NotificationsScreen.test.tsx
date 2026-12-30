import { fireEvent, screen, waitFor } from "@testing-library/react-native";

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
      items: [1, 2, 3, 4, 5].map((number) => ({
        id: `n-${number}`,
        type: "task.created",
        title: "Task",
        body: "A task was created",
        entity_type: "task",
        entity_id: `task-${number}`,
        created_at: "2026-12-23T00:00:00Z",
      })),
      total: 5,
      unread: 5,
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
  it("does not mark every notification read just because the feed opens", async () => {
    const queryClient = makeTestQueryClient();
    const items = [
      {
        id: "n-1",
        type: "task.created",
        title: "Task",
        body: "A task was created",
        entity_type: "task",
        entity_id: "task-1",
        created_at: "2026-12-23T00:00:00Z",
      },
    ];
    queryClient.setQueryData(queryKeys.notifications.all, {
      items,
      total: 1,
      unread: 1,
    });

    await renderScreen(<NotificationsScreen embedded />, {
      ...signedIn,
      queryClient,
    });

    expect(patch).not.toHaveBeenCalledWith(
      "/notifications/read-all",
      null,
      expect.anything(),
    );
  });

  it("decrements one unread notification when that row is opened", async () => {
    const queryClient = makeTestQueryClient();
    const items = [1, 2, 3, 4, 5].map((number) => ({
      id: `n-${number}`,
      type: "task.created",
      title: "Task",
      body: "A task was created",
      entity_type: "task",
      entity_id: `task-${number}`,
      created_at: "2026-12-23T00:00:00Z",
    }));
    queryClient.setQueryData(queryKeys.notifications.all, {
      items,
      total: 5,
      unread: 5,
    });

    await renderScreen(<NotificationsScreen embedded />, {
      ...signedIn,
      queryClient,
    });

    await fireEvent.press(
      screen.getAllByLabelText(/Task — A task was created.*unread/i)[0],
    );

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith("/notifications/n-1/read");
      const cached = queryClient.getQueryData<{
        unread: number;
        items: Array<{ id: string; read_at?: string }>;
      }>(queryKeys.notifications.all);
      expect(cached?.unread).toBe(4);
      expect(
        cached?.items.find((item) => item.id === "n-1")?.read_at,
      ).toBeDefined();
      expect(
        cached?.items.find((item) => item.id === "n-2")?.read_at,
      ).toBeUndefined();
    });
  });
});
