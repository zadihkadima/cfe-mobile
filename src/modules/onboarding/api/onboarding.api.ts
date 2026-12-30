import axios from "axios";

import { api } from "@/core/api/client";
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "@/core/config/env";

const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
});

export type OnboardingStatus =
  | "invited"
  | "submitted"
  | "waiting_for_approval"
  | "approving"
  | "approved"
  | "rejected"
  | "expired"
  | "revoked";

export interface ProspectiveInvitation {
  id: string;
  email: string;
  status: OnboardingStatus;
  expires_at: string;
  created_at: string;
}

export interface ClientApplication {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth?: string;
  social_security_number?: string;
  filing_status?: string;
  client_code?: string;
  reason_for_consultation?: string;
  status: OnboardingStatus;
  submitted_at: string;
  created_at: string;
}

export interface ProspectiveApplicationRequest {
  token: string;
  first_name: string;
  last_name: string;
  password: string;
  date_of_birth?: string;
  social_security_number?: string;
  filing_status?: string;
  client_code?: string;
  reason_for_consultation?: string;
}

export async function createProspectiveInvitation(email: string) {
  const response = await api.post<ProspectiveInvitation>(
    "/onboarding/invitations",
    { email },
  );
  return response.data;
}

export async function listProspectiveInvitations() {
  const response = await api.get<ProspectiveInvitation[]>(
    "/onboarding/invitations",
  );
  return response.data;
}

export async function revokeProspectiveInvitation(id: string) {
  await api.delete(`/onboarding/invitations/${id}`);
}

export async function listClientApplications() {
  const response = await api.get<ClientApplication[]>(
    "/onboarding/applications",
  );
  return response.data;
}

export async function approveClientApplication(id: string) {
  await api.post(`/onboarding/applications/${id}/approve`);
}

export async function rejectClientApplication(id: string) {
  await api.post(`/onboarding/applications/${id}/reject`);
}

export async function getProspectiveInvitationStatus(token: string) {
  const response = await publicApi.get<{ status: OnboardingStatus }>(
    "/auth/pre-onboarding/status",
    { params: { token } },
  );
  return response.data;
}

export async function submitProspectiveApplication(
  application: ProspectiveApplicationRequest,
) {
  const response = await publicApi.post<{ status: OnboardingStatus }>(
    "/auth/pre-onboarding/submit",
    application,
  );
  return response.data;
}
