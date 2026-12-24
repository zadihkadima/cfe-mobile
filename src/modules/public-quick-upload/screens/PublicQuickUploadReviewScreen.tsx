import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/core/api/client";
import { API_BASE_URL } from "@/core/config/env";
import { QueryState } from "@/core/components/QueryState";

type PublicQuickUpload = {
  id: string;
  contact_name: string;
  email: string;
  message?: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  status: "received" | "reviewed";
  created_at: string;
  reviewed_at?: string;
  review_note?: string;
};

type PublicQuickUploadList = {
  items: PublicQuickUpload[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

export function PublicQuickUploadReviewScreen() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState("");
  const [page, setPage] = useState(1);
  const queryKey = ["public-quick-uploads"] as const;
  const query = useQuery({
    queryKey: [...queryKey, page],
    queryFn: async () => {
      const response = await api.get<PublicQuickUploadList>(
        `/public-quick-uploads?page=${page}&limit=20`,
      );
      return response.data;
    },
  });
  const review = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/public-quick-uploads/${id}/review`, { note: "" });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  const download = async (id: string) => {
    setActionError("");
    try {
      const response = await api.get<{ url: string; expires_at: string }>(
        `/public-quick-uploads/${id}/access-url`,
      );
      await Linking.openURL(
        new URL(response.data.url, `${API_BASE_URL}/`).toString(),
      );
    } catch {
      setActionError(
        "Could not create or open the secure download link. Try again.",
      );
    }
  };

  return (
    <ScrollView className="flex-1 bg-background dark:bg-dark-background">
      <View className="p-4">
        <Text className="mb-1 text-2xl font-bold text-text dark:text-dark-text">
          Public quick uploads
        </Text>
        <Text className="mb-4 text-text-secondary dark:text-dark-text-secondary">
          Private submissions from people without a portal profile. Download
          links expire after five minutes.
        </Text>
        {actionError ? (
          <Text accessibilityRole="alert" className="mb-3 text-sm text-danger">
            {actionError}
          </Text>
        ) : null}
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          isEmpty={!query.data?.items.length}
          emptyMessage="No public submissions"
          emptyDescription="New public uploads will appear here for staff review."
          onRetry={() => query.refetch()}
        >
          {(query.data?.items ?? []).map((item) => (
            <View
              key={item.id}
              className="mb-3 rounded-xl border border-border bg-surface p-4 dark:border-dark-border dark:bg-dark-surface"
            >
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-base font-bold text-text dark:text-dark-text">
                    {item.contact_name}
                  </Text>
                  <Text className="mt-1 text-text-secondary dark:text-dark-text-secondary">
                    {item.email}
                  </Text>
                </View>
                <Text className="rounded-full border border-border px-2 py-1 text-xs capitalize text-text-secondary dark:border-dark-border dark:text-dark-text-secondary">
                  {item.status}
                </Text>
              </View>
              <Text className="mt-3 font-semibold text-text dark:text-dark-text">
                {item.original_name}
              </Text>
              <Text className="mt-1 text-xs text-text-secondary dark:text-dark-text-secondary">
                {(item.size_bytes / (1024 * 1024)).toFixed(2)} MiB ·{" "}
                {new Date(item.created_at).toLocaleString()}
              </Text>
              {item.message ? (
                <Text className="mt-3 text-text-secondary dark:text-dark-text-secondary">
                  {item.message}
                </Text>
              ) : null}
              {item.review_note ? (
                <Text className="mt-2 text-xs text-text-secondary dark:text-dark-text-secondary">
                  Review note: {item.review_note}
                </Text>
              ) : null}
              <View className="mt-4 flex-row flex-wrap gap-2">
                <Pressable
                  accessibilityRole="button"
                  className="rounded-lg border border-primary px-3 py-2"
                  onPress={() => void download(item.id)}
                >
                  <Text className="font-semibold text-primary">
                    Secure download
                  </Text>
                </Pressable>
                {item.status === "received" ? (
                  <Pressable
                    accessibilityRole="button"
                    className="rounded-lg bg-primary px-3 py-2"
                    disabled={review.isPending}
                    onPress={() => {
                      setActionError("");
                      review.mutate(item.id, {
                        onError: () =>
                          setActionError(
                            "Could not mark this submission as reviewed.",
                          ),
                      });
                    }}
                  >
                    <Text className="font-semibold text-white">
                      Mark reviewed
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </QueryState>
        {query.data && query.data.total_pages > 1 ? (
          <View className="mb-6 flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              className="rounded-lg border border-primary px-3 py-2"
              disabled={page <= 1}
              onPress={() => setPage((current) => current - 1)}
            >
              <Text className="font-semibold text-primary">Previous</Text>
            </Pressable>
            <Text className="text-sm text-text-secondary dark:text-dark-text-secondary">
              Page {query.data.page} of {query.data.total_pages}
            </Text>
            <Pressable
              accessibilityRole="button"
              className="rounded-lg border border-primary px-3 py-2"
              disabled={page >= query.data.total_pages}
              onPress={() => setPage((current) => current + 1)}
            >
              <Text className="font-semibold text-primary">Next</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
