import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MailPlus } from "lucide-react-native";
import { Redirect } from "expo-router";
import { useSelector } from "react-redux";

import { RootState } from "@/core/store";

import { FormInput } from "@/modules/auth/components/FormInput";
import { SharedLayout } from "@/design-system/ui/layout/SharedLayout";
import { useToast } from "@/design-system/ui/feedback/Toast";

import {
  createProspectiveInvitation,
  listProspectiveInvitations,
  revokeProspectiveInvitation,
  type OnboardingStatus,
} from "../api/onboarding.api";

const revocableStatuses: OnboardingStatus[] = [
  "invited",
  "waiting_for_approval",
];

export function InviteProspectiveClientScreen() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const [email, setEmail] = useState("");
  const queryClient = useQueryClient();
  const toast = useToast();
  const invitationsQuery = useQuery({
    queryKey: ["onboarding", "invitations"],
    queryFn: listProspectiveInvitations,
  });

  const createMutation = useMutation({
    mutationFn: createProspectiveInvitation,
    onSuccess: async () => {
      setEmail("");
      toast.show("Invitation email sent", { tone: "success" });
      await queryClient.invalidateQueries({
        queryKey: ["onboarding", "invitations"],
      });
    },
    onError: () => {
      toast.show("Could not send the invitation. Please try again.", {
        tone: "danger",
      });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: revokeProspectiveInvitation,
    onSuccess: async () => {
      toast.show("Invitation revoked", { tone: "success" });
      await queryClient.invalidateQueries({
        queryKey: ["onboarding", "invitations"],
      });

      if (role !== "admin" && role !== "manager") {
        return <Redirect href="/user/client" />;
      }
    },
    onError: () => {
      toast.show("Could not revoke the invitation.", { tone: "danger" });
    },
  });

  function confirmRevoke(id: string) {
    Alert.alert(
      "Revoke invitation?",
      "The recipient will no longer be able to submit this application.",
      [
        { text: "Keep invitation", style: "cancel" },
        {
          text: "Revoke",
          style: "destructive",
          onPress: () => revokeMutation.mutate(id),
        },
      ],
    );
  }

  return (
    <SharedLayout title="Invite a prospective client">
      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="py-5"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-2xl font-bold text-text dark:text-dark-text">
          Invite a prospective client
        </Text>
        <Text className="mt-2 text-sm text-text-secondary dark:text-dark-text-secondary">
          We will email a secure link. The recipient submits their information
          and remains pending until approved. Sending a link does not create an
          account or grant approval rights.
        </Text>

        <View className="mt-6 rounded-3xl border border-border bg-surface p-5 dark:border-dark-border dark:bg-dark-surface">
          <FormInput
            label="Prospective client email"
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
          />
          <TouchableOpacity
            className="h-12 flex-row items-center justify-center rounded-2xl bg-primary px-4 dark:bg-dark-primary"
            accessibilityRole="button"
            disabled={createMutation.isPending || email.trim().length === 0}
            style={{
              opacity: createMutation.isPending || !email.trim() ? 0.6 : 1,
            }}
            onPress={() => createMutation.mutate(email.trim())}
          >
            {createMutation.isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <MailPlus size={18} color="white" />
                <Text className="ml-2 font-semibold text-white">
                  Send invitation
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text className="mb-3 mt-8 text-lg font-semibold text-text dark:text-dark-text">
          Invitations you sent
        </Text>
        {invitationsQuery.isLoading ? (
          <ActivityIndicator />
        ) : invitationsQuery.isError ? (
          <View className="rounded-2xl border border-danger/40 bg-danger/10 p-4">
            <Text className="text-sm text-danger dark:text-dark-danger">
              Invitations could not be loaded. Pull to refresh or try again.
            </Text>
            <Pressable
              onPress={() => void invitationsQuery.refetch()}
              className="mt-2 self-start"
              accessibilityRole="button"
            >
              <Text className="font-semibold text-primary">Retry</Text>
            </Pressable>
          </View>
        ) : invitationsQuery.data?.length ? (
          invitationsQuery.data.map((invitation) => (
            <View
              key={invitation.id}
              className="mb-3 rounded-2xl border border-border bg-surface p-4 dark:border-dark-border dark:bg-dark-surface"
            >
              <Text className="font-semibold text-text dark:text-dark-text">
                {invitation.email}
              </Text>
              <View className="mt-1 flex-row items-center justify-between">
                <Text className="text-sm capitalize text-text-secondary dark:text-dark-text-secondary">
                  {invitation.status.replaceAll("_", " ")}
                </Text>
                {revocableStatuses.includes(invitation.status) ? (
                  <Pressable
                    onPress={() => confirmRevoke(invitation.id)}
                    disabled={revokeMutation.isPending}
                    accessibilityRole="button"
                    accessibilityLabel={`Revoke invitation for ${invitation.email}`}
                    className="px-2 py-1"
                  >
                    <Text className="font-semibold text-danger dark:text-dark-danger">
                      Revoke
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))
        ) : (
          <Text className="text-sm text-text-secondary dark:text-dark-text-secondary">
            You have not sent any prospective-client invitations yet.
          </Text>
        )}
      </ScrollView>
    </SharedLayout>
  );
}
