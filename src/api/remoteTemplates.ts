import { API_BASE_URL } from "@/config";
import type { PreventiveTemplate } from "@/store/useAppStore";

const API_ROOT = `${API_BASE_URL}/api`;

async function request<T>(endpoint: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_ROOT}${endpoint}`, {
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

export async function fetchRemoteTemplates(token: string): Promise<PreventiveTemplate[]> {
  return request<PreventiveTemplate[]>("/templates", {}, token);
}

export async function saveRemoteTemplate(template: PreventiveTemplate, token: string): Promise<PreventiveTemplate> {
  return request<PreventiveTemplate>(`/templates/${encodeURIComponent(template.id)}`, {
    method: "PUT",
    body: JSON.stringify(template),
  }, token);
}

export async function deleteRemoteTemplate(id: string, token: string): Promise<void> {
  await request<void>(`/templates/${encodeURIComponent(id)}`, {
    method: "DELETE",
  }, token);
}
