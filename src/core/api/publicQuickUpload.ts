import axios from "axios";
import { Platform } from "react-native";

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "@/core/config/env";

export type QuickUploadAsset = {
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
};

export type QuickUploadReceipt = {
  id: string;
  status: "received" | "reviewed";
  created_at: string;
};

const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
});

export async function submitPublicQuickUpload(input: {
  contactName: string;
  email: string;
  message: string;
  asset: QuickUploadAsset;
  idempotencyKey: string;
}): Promise<QuickUploadReceipt> {
  const form = new FormData();
  form.append("contact_name", input.contactName);
  form.append("email", input.email);
  form.append("message", input.message);

  if (Platform.OS === "web") {
    const response = await fetch(input.asset.uri);
    if (!response.ok) {
      throw new Error(`Could not read the selected file (${response.status}).`);
    }
    form.append("file", await response.blob(), input.asset.name);
  } else {
    form.append("file", {
      uri: input.asset.uri,
      name: input.asset.name,
      type: input.asset.mimeType ?? "application/octet-stream",
    } as unknown as Blob);
  }

  const response = await publicApi.post<QuickUploadReceipt>(
    "/public-quick-uploads",
    form,
    { headers: { "X-Submission-Key": input.idempotencyKey } },
  );
  return response.data;
}
