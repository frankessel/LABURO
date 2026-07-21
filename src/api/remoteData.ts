import { API_BASE_URL } from "@/config";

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

export async function fetchRemoteCollection<T>(collection: string, token: string, organizationId?: string | null): Promise<T[]> {
  const query = organizationId ? `?organizationId=${encodeURIComponent(organizationId)}` : "";
  return request<T[]>(`/data/${encodeURIComponent(collection)}${query}`, {}, token);
}

export async function saveRemoteCollection<T>(collection: string, items: T[], token: string, organizationId?: string | null): Promise<T[]> {
  const query = organizationId ? `?organizationId=${encodeURIComponent(organizationId)}` : "";
  return request<T[]>(`/data/${encodeURIComponent(collection)}${query}`, {
    method: "PUT",
    body: JSON.stringify(items),
  }, token);
}
