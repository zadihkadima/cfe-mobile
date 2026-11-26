import { View, Text, Pressable } from "react-native";

import clsx from "clsx";

import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";

import { Icon } from "@/design-system/ui";

import { HistoryEntry } from "../api/api";
import { describeAction, historyRoute } from "../lib/describeEntry";

/**
 * How each outcome reads on screen.
 *
 * Named in words rather than shown as a status code. "403" tells an
 * administrator nothing at a glance; "Denied" is the thing they are scanning
 * the column for.
 */
const OUTCOME_LABELS: Record<HistoryEntry["outcome"], string> = {
  success: "Applied",
  denied: "Denied",
  failure: "Failed",
  rejected: "Rejected",
};

/**
 * Semantic tone per outcome — one choice covers both light and dark.
 *
 * Each tone pairs a subtle background with its full-strength foreground so
 * contrast holds in both themes. Composing opacity over an unknown backdrop
 * is the usual shortcut here and it produces muddy fills that fail contrast
 * checks in dark mode specifically.
 */
const OUTCOME_TONES: Record<HistoryEntry["outcome"], string> = {
  success: "bg-success-subtle dark:bg-dark-success-subtle text-success dark:text-dark-success",
  denied: "bg-warning-subtle dark:bg-dark-warning-subtle text-warning dark:text-dark-warning",
  failure: "bg-danger-subtle dark:bg-dark-danger-subtle text-danger dark:text-dark-danger",
  rejected: "bg-info-subtle dark:bg-dark-info-subtle text-info dark:text-dark-info",
};

function when(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  const router = useRouter();

  if (entries.length === 0) {
    return (
      <View className="rounded-xl border border-border bg-surface p-4 dark:border-dark-border dark:bg-dark-surface">
        <Text className="text-sm text-text-secondary dark:text-dark-text-secondary">
          No recorded activity for this selection.
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-2">
      {entries.map((entry, index) => {
        const action = describeAction(entry);
        const route = historyRoute(entry);

        const body = (
          <View className="flex-1">
            <View className="flex-row items-center justify-between gap-2">
              <Text
                numberOfLines={1}
                className="flex-1 text-sm font-semibold text-text dark:text-dark-text"
              >
                {action}
              </Text>

              {/* Each outcome gets a distinct pill badge so the column is
                  scannable at a glance. The semantic tones carry both the
                  background and foreground for both themes. */}
              <Text
                className={clsx(
                  "text-xs font-semibold rounded-full px-2 py-0.5",
                  OUTCOME_TONES[entry.outcome],
                )}
              >
                {OUTCOME_LABELS[entry.outcome]}
              </Text>
            </View>

            <Text className="mt-1 text-xs text-text-secondary dark:text-dark-text-secondary">
              {when(entry.created_at)}
              {entry.actor_role ? ` · ${entry.actor_role}` : ""}
            </Text>
          </View>
        );

        // The concrete request path used to be printed under every row. It was
        // there because the line above it was unreadable -- almost every row
        // said "Updated :id" -- and the path was the only way to work out what
        // had actually happened. Now that the line says so, the path is an
        // implementation detail of the API on a screen for people who
        // administer a firm rather than an API.
        const key = `${entry.request_id ?? "no-request"}-${index}`;

        const className =
          "flex-row items-center rounded-xl border border-border bg-surface p-3 dark:border-dark-border dark:bg-dark-surface";

        // No chevron and no press target when there is nowhere to go. Signing
        // in happened at no record, and a deleted task has nothing left to
        // open; a link that lands on an empty screen makes the reader doubt
        // the record rather than the link.
        if (!route) {
          return (
            <View key={key} className={className}>
              {body}
            </View>
          );
        }

        return (
          <Pressable
            key={key}
            onPress={() => router.push(route)}
            accessibilityRole="button"
            accessibilityLabel={`${action}. Open where this happened.`}
            className={className}
          >
            {body}

            <Icon as={ChevronRight} size="sm" tone="muted" />
          </Pressable>
        );
      })}
    </View>
  );
}
