export interface PreventiveRecordHistoryEntry {
  id: string;
  createdAt: string;
  performedBy: string;
  performedByEmail?: string;
  values: Record<string, unknown>;
  changedFields: string[];
}

export interface OrganizationTemplateAnalytics {
  templateId: string;
  templateName: string;
  recordCount: number;
  issueCount: number;
  latestDate?: string;
  trend: "stable" | "attention";
}

export interface OrganizationSummary {
  totalRecords: number;
  templatesWithRecords: number;
  issueCount: number;
  lastRecordDate?: string;
  templateAnalytics: OrganizationTemplateAnalytics[];
}

function normalizeValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return JSON.stringify(value);
}

export function buildPreventiveHistoryEntry(
  values: Record<string, unknown>,
  previousValues: Record<string, unknown> | undefined,
  performedBy: string,
  performedByEmail?: string
): PreventiveRecordHistoryEntry {
  const previousKeys = Object.keys(previousValues ?? {});
  const currentKeys = Object.keys(values ?? {});
  const changedFields = Array.from(new Set([...previousKeys, ...currentKeys])).filter((key) => {
    const prevValue = previousValues?.[key];
    const nextValue = values?.[key];
    return normalizeValue(prevValue) !== normalizeValue(nextValue);
  });

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    performedBy,
    performedByEmail,
    values,
    changedFields,
  };
}

export function buildOrganizationSummary(
  records: Array<{ templateId: string; templateName: string; createdAt: string; values: Record<string, unknown> }>,
  templates: Array<{ id: string; name: string }>
): OrganizationSummary {
  const templateAnalytics = templates.map((template) => {
    const templateRecords = records.filter((record) => record.templateId === template.id);
    const issueCount = templateRecords.reduce((count, record) => {
      const values = Object.values(record.values ?? {});
      return count + values.filter((value) => normalizeValue(value).toUpperCase() === "NOK").length;
    }, 0);

    return {
      templateId: template.id,
      templateName: template.name,
      recordCount: templateRecords.length,
      issueCount,
      latestDate: templateRecords[0]?.createdAt,
      trend: issueCount > 0 ? "attention" : "stable",
    };
  });

  const sortedRecords = [...records].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const issueCount = sortedRecords.reduce((count, record) => {
    const values = Object.values(record.values ?? {});
    return count + values.filter((value) => normalizeValue(value).toUpperCase() === "NOK").length;
  }, 0);

  return {
    totalRecords: records.length,
    templatesWithRecords: templateAnalytics.filter((item) => item.recordCount > 0).length,
    issueCount,
    lastRecordDate: sortedRecords[0]?.createdAt,
    templateAnalytics,
  };
}
