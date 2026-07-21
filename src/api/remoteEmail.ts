import { API_BASE_URL } from "@/config";

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Remote API error ${res.status}: ${text}`);
  }

  return res.status === 204 ? ({} as T) : (await res.json());
}

export interface EmailAttachmentPayload {
  to: string;
  subject: string;
  text: string;
  fileName?: string;
  attachmentBase64?: string;
}

export async function sendEmailAttachment(payload: EmailAttachmentPayload): Promise<void> {
  await request<void>(`/api/email/send`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
