import React from "react";

import {
  ActivityIndicator,
  Pressable,
  View,
  Text,
} from "react-native";

import * as Clipboard from "expo-clipboard";
import { Copy, Mail } from "lucide-react-native";

import { Client } from "@/modules/admin/api/client/types";
import { Avatar, CopyableId, Icon, useToast } from "@/design-system/ui";

type Props = {
  client: Client;
  onSendActivationEmail?: () => Promise<void>;
};

export function ClientProfile({ client, onSendActivationEmail }: Props) {
  const toast = useToast();

  const copyDetails = async () => {
    const details = [
      ["Client ID", client.id],
      ["Name", `${client.first_name} ${client.last_name}`.trim()],
      ["Email", client.email],
      ["Role", client.role],
      ["Active", client.is_active ? "Yes" : "No"],
      ["Invited", client.invited ? "Yes" : "No"],
      ["Created", new Date(client.created_at).toLocaleDateString()],
      ["Client code", client.client_code],
      [
        "Date of birth",
        client.date_of_birth
          ? new Date(`${client.date_of_birth}T00:00:00`).toLocaleDateString()
          : undefined,
      ],
      ["Reason for consultation", client.reason_for_consultation],
    ]
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([label, value]) => `${label}: ${value}`)
      .join("\n");

    try {
      await Clipboard.setStringAsync(details);
      toast.show("Client details copied.", { tone: "success" });
    } catch {
      toast.show("Could not copy client details. Please try again.", {
        tone: "danger",
      });
    }
  };

  const [sendingActivationEmail, setSendingActivationEmail] =
    React.useState(false);

  const sendActivationEmail = async () => {
    if (!onSendActivationEmail || sendingActivationEmail) {
      return;
    }

    setSendingActivationEmail(true);
    try {
      await onSendActivationEmail();
      toast.show("Activation email sent.", { tone: "success" });
    } catch {
      toast.show("Could not send the activation email. Please try again.", {
        tone: "danger",
      });
    } finally {
      setSendingActivationEmail(false);
    }
  };

  return (
    <View className="bg-surface dark:bg-dark-surface rounded-[12px] p-5 border border-border dark:border-dark-border">
      {/* Beside the name rather than above it. This card is the record of one
          person, and a face is how a reader confirms they opened the one they
          meant to -- particularly among clients with similar names. */}
      <View className="flex-row items-center">
        <Avatar
          size="lg"
          name={`${client.first_name} ${client.last_name}`.trim() || client.email}
          image={client.avatar_url}
        />

        <View className="ml-4 flex-1">
          <Text className="text-2xl font-bold text-text dark:text-dark-text">
            {client.first_name}{" "}
            {client.last_name}
          </Text>

          <Text className="mt-1 text-text-secondary dark:text-dark-text-secondary">
            {client.email}
          </Text>
        </View>

        <Pressable
          onPress={() => void copyDetails()}
          accessibilityRole="button"
          accessibilityLabel="Copy client details"
          accessibilityHint="Copies the client details shown in this profile, excluding tax ID and Social Security number"
          hitSlop={10}
          className="ml-2 h-11 w-11 items-center justify-center rounded-full active:bg-muted dark:active:bg-dark-muted"
        >
          <Icon as={Copy} size="md" tone="muted" />
        </Pressable>
      </View>

      {/* Under the name rather than among the fields below. It identifies the
          record as a whole, where those describe the person. */}
      <View className="mt-1 mb-5 flex-row">
        <CopyableId id={client.id} label="Client" />
      </View>

      <View className="flex-row justify-between py-2">
        <Text className="font-semibold text-text dark:text-dark-text">
          Role
        </Text>

        <Text className="text-text dark:text-dark-text">
          {client.role}
        </Text>
      </View>

      <View className="flex-row justify-between py-2">
        <Text className="font-semibold text-text dark:text-dark-text">
          Active
        </Text>

        <Text className="text-text dark:text-dark-text">
          {client.is_active
            ? "Yes"
            : "No"}
        </Text>
      </View>

      <View className="flex-row justify-between py-2">
        <Text className="font-semibold text-text dark:text-dark-text">
          Invited
        </Text>

        <Text className="text-text dark:text-dark-text">
          {client.invited
            ? "Yes"
            : "No"}
        </Text>
      </View>

      <View className="flex-row justify-between py-2">
        <Text className="font-semibold text-text dark:text-dark-text">
          Created
        </Text>

        <Text className="text-text dark:text-dark-text">
          {new Date(
            client.created_at
          ).toLocaleDateString()}
        </Text>
      </View>

      {/*
        Registration details the client feedback asked to appear on the record:
        birthdate, the firm-assigned code, and why the client came. Each is
        omitted rather than rendered as an empty value, so a field the client
        never filled does not read as a missing record.
      */}
      {client.date_of_birth ? (
        <View className="flex-row justify-between py-2">
          <Text className="font-semibold text-text dark:text-dark-text">
            Date of birth
          </Text>

          <Text className="text-text dark:text-dark-text">
            {new Date(
              `${client.date_of_birth}T00:00:00`
            ).toLocaleDateString()}
          </Text>
        </View>
      ) : null}

      {client.client_code ? (
        <View className="flex-row justify-between py-2">
          <Text className="font-semibold text-text dark:text-dark-text">
            Client code
          </Text>

          <Text className="text-text dark:text-dark-text">
            {client.client_code}
          </Text>
        </View>
      ) : null}

      {client.reason_for_consultation ? (
        <View className="py-2">
          <Text className="font-semibold text-text dark:text-dark-text">
            Reason for consultation
          </Text>

          <Text className="mt-1 text-text dark:text-dark-text">
            {client.reason_for_consultation}
          </Text>
        </View>
      ) : null}

      {client.invited && onSendActivationEmail ? (
        <Pressable
          onPress={() => void sendActivationEmail()}
          disabled={sendingActivationEmail}
          accessibilityRole="button"
          accessibilityLabel="Send activation email"
          accessibilityState={{
            disabled: sendingActivationEmail,
            busy: sendingActivationEmail,
          }}
          className="mt-4 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 dark:bg-dark-primary"
        >
          {sendingActivationEmail ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Icon as={Mail} size="sm" tone="inverted" />
          )}
          <Text className="font-semibold text-text-inverted">
            {sendingActivationEmail ? "Sending..." : "Send activation email"}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
