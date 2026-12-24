import { useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import { isAxiosError } from "axios";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import {
  QuickUploadAsset,
  QuickUploadReceipt,
  submitPublicQuickUpload,
} from "@/core/api/publicQuickUpload";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const allowedExtensions = [".pdf", ".png", ".jpg", ".jpeg"];

function isAllowedAsset(asset: QuickUploadAsset): boolean {
  const extension = asset.name.slice(asset.name.lastIndexOf(".")).toLowerCase();
  return (
    allowedExtensions.includes(extension) &&
    (asset.size === undefined ||
      asset.size === null ||
      asset.size <= MAX_FILE_BYTES)
  );
}

function newIdempotencyKey(): string {
  return Array.from(Crypto.getRandomBytes(24))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function errorMessage(error: unknown): string {
  if (isAxiosError<{ error?: string }>(error)) {
    const message = error.response?.data?.error;
    if (message) return message;
  }
  return error instanceof Error
    ? error.message
    : "The upload could not be completed.";
}

export function PublicQuickUploadScreen() {
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [asset, setAsset] = useState<QuickUploadAsset | null>(null);
  const [receipt, setReceipt] = useState<QuickUploadReceipt | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const retryKey = useRef<string | null>(null);

  const clearRetryKey = () => {
    retryKey.current = null;
    setReceipt(null);
  };

  const pickFile = async () => {
    setError("");
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/png", "image/jpeg"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets.length) return;

    const selected = result.assets[0];
    const nextAsset: QuickUploadAsset = {
      uri: selected.uri,
      name: selected.name,
      mimeType: selected.mimeType,
      size: selected.size,
    };
    if (!isAllowedAsset(nextAsset)) {
      setAsset(null);
      setError("Choose a PDF, PNG, or JPEG file no larger than 10 MiB.");
      return;
    }
    clearRetryKey();
    setAsset(nextAsset);
  };

  const submit = async () => {
    setError("");
    if (!contactName.trim() || !email.trim() || !asset) {
      setError("Enter your name and email address, then choose a document.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    retryKey.current ??= newIdempotencyKey();
    setSubmitting(true);
    try {
      const result = await submitPublicQuickUpload({
        contactName: contactName.trim(),
        email: email.trim(),
        message: message.trim(),
        asset,
        idempotencyKey: retryKey.current,
      });
      setReceipt(result);
      retryKey.current = null;
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background dark:bg-dark-background"
      contentContainerClassName="mx-auto w-full max-w-2xl p-4"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <View className="rounded-2xl border border-border bg-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <Text className="text-2xl font-bold text-text dark:text-dark-text">
          Send a document securely
        </Text>
        <Text className="mt-2 text-text-secondary dark:text-dark-text-secondary">
          Submit a document for staff review without signing in or creating a
          profile.
        </Text>

        {receipt ? (
          <View className="mt-6 rounded-xl border border-primary p-4">
            <Text className="font-bold text-text dark:text-dark-text">
              Submission received
            </Text>
            <Text className="mt-2 text-text-secondary dark:text-dark-text-secondary">
              Receipt: {receipt.id}
            </Text>
            <Text className="mt-2 text-text-secondary dark:text-dark-text-secondary">
              No account or profile was created. Keep this receipt for your
              records.
            </Text>
            <Pressable
              className="mt-4 self-start rounded-lg border border-primary px-4 py-2"
              onPress={() => {
                setReceipt(null);
                setContactName("");
                setEmail("");
                setMessage("");
                setAsset(null);
              }}
            >
              <Text className="font-semibold text-primary">
                Send another document
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="mt-5 gap-4">
            <View>
              <Text className="mb-1 font-semibold text-text dark:text-dark-text">
                Your name
              </Text>
              <TextInput
                accessibilityLabel="Your name"
                autoComplete="name"
                className="rounded-lg border border-border bg-background px-3 py-3 text-text dark:border-dark-border dark:bg-dark-background dark:text-dark-text"
                maxLength={120}
                onChangeText={(value) => {
                  clearRetryKey();
                  setContactName(value);
                }}
                value={contactName}
              />
            </View>
            <View>
              <Text className="mb-1 font-semibold text-text dark:text-dark-text">
                Email
              </Text>
              <TextInput
                accessibilityLabel="Email"
                autoCapitalize="none"
                autoComplete="email"
                className="rounded-lg border border-border bg-background px-3 py-3 text-text dark:border-dark-border dark:bg-dark-background dark:text-dark-text"
                keyboardType="email-address"
                maxLength={254}
                onChangeText={(value) => {
                  clearRetryKey();
                  setEmail(value);
                }}
                value={email}
              />
            </View>
            <View>
              <Text className="mb-1 font-semibold text-text dark:text-dark-text">
                Note (optional)
              </Text>
              <TextInput
                accessibilityLabel="Note (optional)"
                className="min-h-24 rounded-lg border border-border bg-background px-3 py-3 text-text dark:border-dark-border dark:bg-dark-background dark:text-dark-text"
                maxLength={1000}
                multiline
                onChangeText={(value) => {
                  clearRetryKey();
                  setMessage(value);
                }}
                textAlignVertical="top"
                value={message}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              className="rounded-lg border border-primary px-4 py-3"
              onPress={() => void pickFile()}
            >
              <Text className="text-center font-semibold text-primary">
                {asset ? `Selected: ${asset.name}` : "Choose PDF, PNG, or JPEG"}
              </Text>
              <Text className="mt-1 text-center text-xs text-text-secondary dark:text-dark-text-secondary">
                Maximum file size: 10 MiB
              </Text>
            </Pressable>
            {error ? (
              <Text accessibilityRole="alert" className="text-sm text-danger">
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              className="rounded-lg bg-primary px-4 py-3"
              disabled={submitting}
              onPress={() => void submit()}
            >
              <Text className="text-center font-bold text-white">
                {submitting ? "Sending securely..." : "Submit document"}
              </Text>
            </Pressable>
            <Text className="text-xs text-text-secondary dark:text-dark-text-secondary">
              Your document is stored privately and is available only to
              authorised staff.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
