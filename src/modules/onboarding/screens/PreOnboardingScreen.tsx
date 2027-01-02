import { useEffect } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Lock } from "lucide-react-native";

import { DateField } from "@/design-system/ui/input/DateField";
import { Select } from "@/design-system/ui/input/Select";
import { useTheme } from "@/design-system/theme/useTheme";
import { AuthFormLayout } from "@/modules/auth/components/AuthFormLayout";
import { CFELogo } from "@/modules/auth/components/CFELogo";
import { FormInput } from "@/modules/auth/components/FormInput";

import {
  getProspectiveInvitationStatus,
  submitProspectiveApplication,
} from "../api/onboarding.api";
import {
  preOnboardingSchema,
  type PreOnboardingFormData,
} from "../schemas/preOnboarding.schema";

export function PreOnboardingScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const inviteToken = typeof token === "string" ? token : "";

  const statusQuery = useQuery({
    queryKey: ["pre-onboarding", inviteToken],
    queryFn: () => getProspectiveInvitationStatus(inviteToken),
    enabled: inviteToken.length > 0,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === "waiting_for_approval" ||
      query.state.data?.status === "approving"
        ? 15000
        : false,
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PreOnboardingFormData>({
    resolver: zodResolver(preOnboardingSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      password: "",
      confirmPassword: "",
      date_of_birth: "",
      social_security_number: "",
      filing_status: "",
      client_code: "",
      reason_for_consultation: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: (data: PreOnboardingFormData) =>
      submitProspectiveApplication({
        token: inviteToken,
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        password: data.password,
        date_of_birth: data.date_of_birth || undefined,
        social_security_number:
          data.social_security_number.trim() || undefined,
        filing_status: data.filing_status || undefined,
        client_code: data.client_code.trim() || undefined,
        reason_for_consultation:
          data.reason_for_consultation.trim() || undefined,
      }),
    onSuccess: async (result) => {
      queryClient.setQueryData(["pre-onboarding", inviteToken], result);
      await statusQuery.refetch();
    },
  });

  const status = statusQuery.data?.status;

  useEffect(() => {
    if (status === "approved") {
      router.replace("/auth/login");
    }
  }, [router, status]);

  if (
    !inviteToken ||
    statusQuery.isError ||
    status === "expired" ||
    status === "revoked"
  ) {
    return (
      <AuthFormLayout>
        <StatusMessage
          title="Invitation unavailable"
          message="This invitation is invalid, expired, or has been revoked. Ask the person who invited you to send a new one."
          onLogin={() => router.replace("/auth/login")}
        />
      </AuthFormLayout>
    );
  }

  if (statusQuery.isLoading || !status) {
    return (
      <AuthFormLayout>
        <View className="items-center">
          <ActivityIndicator color={theme.colors.primary} />
          <Text className="mt-4 text-text-secondary dark:text-dark-text-secondary">
            Checking your invitation...
          </Text>
        </View>
      </AuthFormLayout>
    );
  }

  if (status === "waiting_for_approval" || status === "approving") {
    return (
      <AuthFormLayout>
        <StatusMessage
          title="Please wait"
          message="Your information has been submitted for staff review. You cannot sign in until it is approved."
          note="This screen will update when your application is reviewed."
        />
      </AuthFormLayout>
    );
  }

  if (status === "rejected") {
    return (
      <AuthFormLayout>
        <StatusMessage
          title="Application not approved"
          message="Your application was not approved. Contact the person who invited you if you need more information."
          onLogin={() => router.replace("/auth/login")}
        />
      </AuthFormLayout>
    );
  }

  if (status !== "invited") {
    return (
      <AuthFormLayout>
        <StatusMessage
          title="Application complete"
          message="This invitation has already been used. Sign in if your account has been approved."
          onLogin={() => router.replace("/auth/login")}
        />
      </AuthFormLayout>
    );
  }

  return (
    <AuthFormLayout>
      <View>
        <View className="mb-8 items-center">
          <View className="rounded-[32px] bg-surface/95 p-5 shadow-2xl shadow-slate-900/10 dark:bg-dark-surface/90 dark:shadow-slate-950/20">
            <CFELogo size="large" />
          </View>
          <Text className="mt-6 text-3xl font-bold text-text dark:text-dark-text">
            Client application
          </Text>
          <Text className="mt-2 max-w-[320px] text-center text-sm font-medium text-text-secondary dark:text-dark-text-secondary">
            Submit your information and set a password. You will be able to sign
            in after approval.
          </Text>
        </View>

        <View className="rounded-[32px] border border-slate-200/80 bg-white/95 p-6 shadow-2xl shadow-slate-900/10 dark:border-slate-700/80 dark:bg-slate-900/90 dark:shadow-slate-950/20">
          <Controller
            control={control}
            name="first_name"
            render={({ field }) => (
              <FormInput
                label="First name"
                placeholder="First name"
                autoCapitalize="words"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.first_name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="last_name"
            render={({ field }) => (
              <FormInput
                label="Last name"
                placeholder="Last name"
                autoCapitalize="words"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.last_name?.message}
              />
            )}
          />

          <Text className="mb-4 text-sm text-text-secondary dark:text-dark-text-secondary">
            The email address is the one this invitation was sent to.
          </Text>

          <Controller
            control={control}
            name="date_of_birth"
            render={({ field }) => (
              <DateField
                label="Date of birth (optional)"
                value={field.value}
                onChange={field.onChange}
                error={errors.date_of_birth?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="social_security_number"
            render={({ field }) => (
              <FormInput
                label="Social Security number"
                placeholder="123-45-6789"
                keyboardType="number-pad"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.social_security_number?.message}
                secureTextEntry
              />
            )}
          />

          <Controller
            control={control}
            name="filing_status"
            render={({ field }) => (
              <Select
                label="Filing status"
                placeholder="Select filing status"
                value={field.value}
                onChange={field.onChange}
                accessibilityLabel="Filing status"
                options={[
                  { value: "single", label: "Single" },
                  {
                    value: "married_filing_jointly",
                    label: "Married filing jointly",
                  },
                  {
                    value: "married_filing_separately",
                    label: "Married filing separately",
                  },
                  {
                    value: "head_of_household",
                    label: "Head of household",
                  },
                  {
                    value: "qualifying_surviving_spouse",
                    label: "Qualifying surviving spouse",
                  },
                ]}
              />
            )}
          />

          <Controller
            control={control}
            name="client_code"
            render={({ field }) => (
              <FormInput
                label="Client code (optional)"
                placeholder="Client code"
                autoCapitalize="characters"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.client_code?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="reason_for_consultation"
            render={({ field }) => (
              <FormInput
                label="Reason for consultation (optional)"
                placeholder="How can we help?"
                multiline
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.reason_for_consultation?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <FormInput
                label="Password"
                placeholder="At least 8 characters"
                secureTextEntry
                icon={<Lock size={20} color={theme.colors.primary} />}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.password?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field }) => (
              <FormInput
                label="Confirm password"
                placeholder="Enter your password again"
                secureTextEntry
                icon={<Lock size={20} color={theme.colors.primary} />}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={errors.confirmPassword?.message}
              />
            )}
          />

          <TouchableOpacity
            className="mt-2 h-14 items-center justify-center rounded-3xl bg-primary shadow-lg dark:bg-dark-primary"
            disabled={submitMutation.isPending}
            onPress={() =>
              void handleSubmit((data) => submitMutation.mutate(data))()
            }
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            {submitMutation.isPending ? (
              <ActivityIndicator
                color={theme.colors.textInverted}
                size="small"
              />
            ) : (
              <Text className="text-base font-semibold text-text-inverted">
                Submit for approval
              </Text>
            )}
          </TouchableOpacity>

          {submitMutation.isError ? (
            <View className="mt-4 flex-row items-center rounded-3xl border border-danger bg-danger/10 px-4 py-3 dark:border-dark-danger dark:bg-dark-danger/10">
              <AlertCircle size={16} color={theme.colors.danger} />
              <Text className="ml-3 flex-1 text-sm font-medium text-danger dark:text-dark-danger">
                We could not submit your information. Check the fields and try
                again.
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </AuthFormLayout>
  );
}

function StatusMessage({
  title,
  message,
  onLogin,
  note,
}: {
  title: string;
  message: string;
  onLogin?: () => void;
  note?: string;
}) {
  return (
    <View className="items-center rounded-[32px] border border-slate-200/80 bg-white/95 p-6 dark:border-slate-700/80 dark:bg-slate-900/90">
      <CFELogo size="large" />
      <Text className="mt-6 text-2xl font-bold text-text dark:text-dark-text">
        {title}
      </Text>
      <Text className="mt-3 text-center text-sm text-text-secondary dark:text-dark-text-secondary">
        {message}
      </Text>
      {note ? (
        <Text className="mt-3 text-center text-sm text-text-secondary dark:text-dark-text-secondary">
          {note}
        </Text>
      ) : null}
      {onLogin ? (
        <TouchableOpacity
          className="mt-6 h-12 items-center justify-center rounded-3xl bg-primary px-6 dark:bg-dark-primary"
          onPress={onLogin}
          accessibilityRole="button"
        >
          <Text className="font-semibold text-text-inverted">
            Go to sign in
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
