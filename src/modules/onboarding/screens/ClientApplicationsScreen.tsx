import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Redirect } from "expo-router";
import { useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { SharedLayout } from "@/design-system/ui/layout/SharedLayout";
import { RootState } from "@/core/store";
import { queryKeys } from "@/core/query/queryKeys";
import { useToast } from "@/design-system/ui/feedback/Toast";

import {
  approveClientApplication,
  listClientApplications,
  rejectClientApplication,
} from "../api/onboarding.api";

export function ClientApplicationsScreen() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const queryClient = useQueryClient();
  const toast = useToast();

  const applicationsQuery = useQuery({
    queryKey: ["onboarding", "applications"],
    queryFn: listClientApplications,
    enabled: role === "admin" || role === "manager",
  });

  const decisionMutation = useMutation({
    mutationFn: async ({
      id,
      decision,
    }: {
      id: string;
      decision: "approve" | "reject";
    }) => {
      if (decision === "approve") {
        await approveClientApplication(id);
      } else {
        await rejectClientApplication(id);
      }
    },
    onSuccess: async (_, variables) => {
      toast.show(
        variables.decision === "approve"
          ? "Client application approved"
          : "Client application rejected",
        { tone: "success" },
      );
      await queryClient.invalidateQueries({
        queryKey: ["onboarding", "applications"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["onboarding", "invitations"],
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.all,
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.unreadByWorkspace,
      });
    },
    onError: () => {
      toast.show("The application could not be updated.", { tone: "danger" });
    },
  });

  if (role === "client") {
    return <Redirect href="/user/onboarding/invite" />;
  }

  function confirmReject(id: string, name: string) {
    Alert.alert(
      "Reject application?",
      `Reject the application from ${name}? They will not be able to sign in.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: () => decisionMutation.mutate({ id, decision: "reject" }),
        },
      ],
    );
  }

  return (
    <SharedLayout title="Client applications">
      <ScrollView className="flex-1 px-5" contentContainerClassName="py-5">
        <Text className="text-2xl font-bold text-text dark:text-dark-text">
          Client applications
        </Text>
        <Text className="mb-6 mt-2 text-sm text-text-secondary dark:text-dark-text-secondary">
          Review submitted information before granting account access.
        </Text>

        {applicationsQuery.isLoading ? (
          <ActivityIndicator />
        ) : applicationsQuery.isError ? (
          <View className="rounded-2xl border border-danger/40 bg-danger/10 p-4">
            <Text className="text-sm text-danger dark:text-dark-danger">
              Applications could not be loaded.
            </Text>
            <Pressable
              onPress={() => void applicationsQuery.refetch()}
              accessibilityRole="button"
              className="mt-2 self-start"
            >
              <Text className="font-semibold text-primary">Retry</Text>
            </Pressable>
          </View>
        ) : applicationsQuery.data?.length ? (
          applicationsQuery.data.map((application) => {
            const name = `${application.first_name} ${application.last_name}`;
            return (
              <View
                key={application.id}
                className="mb-4 rounded-3xl border border-border bg-surface p-5 dark:border-dark-border dark:bg-dark-surface"
              >
                <Text className="text-lg font-semibold text-text dark:text-dark-text">
                  {name}
                </Text>
                <Text className="mt-1 text-sm text-text-secondary dark:text-dark-text-secondary">
                  {application.email}
                </Text>
                {application.date_of_birth ? (
                  <Detail
                    label="Date of birth"
                    value={application.date_of_birth}
                  />
                ) : null}
                {application.filing_status ? (
                  <Detail
                    label="Filing status"
                    value={application.filing_status.replaceAll("_", " ")}
                  />
                ) : null}
                {application.client_code ? (
                  <Detail label="Client code" value={application.client_code} />
                ) : null}
                {application.reason_for_consultation ? (
                  <Detail
                    label="Reason for consultation"
                    value={application.reason_for_consultation}
                  />
                ) : null}

                <View className="mt-5 flex-row gap-3">
                  <Pressable
                    onPress={() =>
                      decisionMutation.mutate({
                        id: application.id,
                        decision: "approve",
                      })
                    }
                    disabled={decisionMutation.isPending}
                    accessibilityRole="button"
                    className="flex-1 items-center rounded-2xl bg-primary px-3 py-3 dark:bg-dark-primary"
                  >
                    <Text className="font-semibold text-white">Approve</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => confirmReject(application.id, name)}
                    disabled={decisionMutation.isPending}
                    accessibilityRole="button"
                    className="flex-1 items-center rounded-2xl border border-danger px-3 py-3"
                  >
                    <Text className="font-semibold text-danger dark:text-dark-danger">
                      Reject
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : (
          <Text className="text-sm text-text-secondary dark:text-dark-text-secondary">
            No client applications are waiting for your review.
          </Text>
        )}
      </ScrollView>
    </SharedLayout>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View className="mt-3">
      <Text className="text-xs font-semibold uppercase text-text-secondary dark:text-dark-text-secondary">
        {label}
      </Text>
      <Text className="mt-1 text-sm text-text dark:text-dark-text">
        {value}
      </Text>
    </View>
  );
}
