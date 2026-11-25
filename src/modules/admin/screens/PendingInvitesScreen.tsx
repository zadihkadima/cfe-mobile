import React, { useState } from "react";
import { View, FlatList } from "react-native";
import { useRouter } from "expo-router";
import { Users, UserCheck } from "lucide-react-native";

import { useClients } from "@/modules/admin/hooks/client/useClients";
import { useManagers } from "@/modules/admin/hooks/manager/useManagers";
import { PersonRow } from "@/modules/admin/components/PersonRow";
import { resendInvite } from "@/modules/admin/api/users";
import { SegmentedControl } from "@/design-system/ui/input/SegmentedControl";
import { EmptyState } from "@/design-system/ui/feedback/EmptyState";
import { Icon } from "@/design-system/ui/display/Icon";
import type { SegmentedControlOption } from "@/design-system/ui/input/SegmentedControl";

type Tab = "clients" | "managers";

type Person = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  is_active: boolean;
  invited: boolean;

  /**
   * A link to this person's picture, absent when they have not set one.
   */
  avatar_url?: string;
};

export function PendingInvitesScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("clients");

  const clients = useClients({ page: 1, limit: 100, invited: true });
  const managers = useManagers({ page: 1, limit: 100, invited: true });

  const clientCount = clients.data?.items.length ?? 0;
  const managerCount = managers.data?.items.length ?? 0;

  const tabs: SegmentedControlOption<Tab>[] = [
    { value: "clients", label: `Clients (${clientCount})` },
    { value: "managers", label: `Managers (${managerCount})` },
  ];

  const renderInviteCard = (person: Person) => (
    <PersonRow
      person={person}
      onPress={() =>
        router.push(
          `/user/admin/${activeTab === "clients" ? "clients" : "managers"}/${person.id}`,
        )
      }
      onResend={async (id) => await resendInvite(id)}
    />
  );

  const renderEmptyState = () => (
    <EmptyState
      icon={
        <Icon
          as={activeTab === "clients" ? Users : UserCheck}
          size="xl"
          tone="muted"
        />
      }
      title={
        activeTab === "clients"
          ? "No pending client invites"
          : "No pending manager invites"
      }
      description={
        activeTab === "clients"
          ? "All invited clients have accepted their invitations."
          : "All invited managers have accepted their invitations."
      }
    />
  );

  return (
    <View className="flex-1 bg-background dark:bg-dark-background">
      <View className="px-4 py-4">
        <SegmentedControl
          options={tabs}
          value={activeTab}
          onChange={(tab: Tab) => setActiveTab(tab)}
          accessibilityLabel="Pending invite type"
        />
      </View>

      <FlatList<Person>
        data={
          activeTab === "clients"
            ? clients.data?.items ?? []
            : managers.data?.items ?? []
        }
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderInviteCard(item)}
        ItemSeparatorComponent={() => (
          <View className="h-px bg-divider dark:bg-dark-divider" />
        )}
        ListEmptyComponent={renderEmptyState}
        contentContainerClassName="pb-6"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
    </View>
  );
}
