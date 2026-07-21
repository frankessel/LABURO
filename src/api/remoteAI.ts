import { API_BASE_URL } from "@/config";
import type { PreventiveBlock } from "@/store/useAppStore";

export type AIFieldType = "number" | "text" | "checklist" | "textarea" | "separator";

export interface AnalyzePreventiveField {
  label: string;
  type: AIFieldType;
  placeholder?: string;
  size?: "small" | "medium" | "large";
}

export interface AnalyzePreventiveResult {
  nombre?: string;
  campos: AnalyzePreventiveField[];
}

const API_ROOT = `${API_BASE_URL}/api`;

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_ROOT}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Remote API error ${res.status}: ${text}`);
  }

  return res.status === 204 ? ({} as T) : (await res.json());
}

export async function analyzePreventiveTemplate(payload: {
  imageData?: string;
  mimeType?: string;
  textoDescripcion?: string;
}): Promise<AnalyzePreventiveResult> {
  return request<AnalyzePreventiveResult>("/preventivo/analizar-imagen", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function mapAIFieldsToBlocks(fields: AnalyzePreventiveField[]): PreventiveBlock[] {
  return fields.map((field) => {
    const type = field.type === "textarea" ? "observations" : field.type;
    const width = field.size === "small" ? "half" : "full";

    return {
      id: crypto.randomUUID(),
      name: field.label,
      type: type as PreventiveBlock["type"],
      required: false,
      placeholder: field.placeholder,
      width,
    };
  });
}
