import * as XLSX from "xlsx";

export type ExcelTemplateFieldType = "number" | "text" | "checklist" | "select";

export interface ParsedExcelField {
  name: string;
  type: ExcelTemplateFieldType;
}

function inferTypeFromName(header: string): ExcelTemplateFieldType {
  const normalized = header.toLowerCase();
  if (/(volt|tension|amper|corriente|temp|presion|peso|frecuencia|rpm|km|kg|mm|hz|kw|bar|pa|ohm|v\b|a\b)/i.test(normalized)) return "number";
  if (/(estado|status|resultado|check|ok|nok|nivel|modo|condicion)/i.test(normalized)) return "checklist";
  if (/(selecc|opcion|categoria|valor|tipo)/i.test(normalized)) return "select";
  return "text";
}

function inferTypeFromValues(values: Array<string | number | null>): ExcelTemplateFieldType {
  const cleanValues = values
    .map((value) => String(value ?? "").trim())
    .filter(Boolean)
    .slice(0, 10);

  if (!cleanValues.length) return "text";

  const numericValues = cleanValues.filter((value) => {
    const normalized = value.replace(/\s+/g, "").replace(",", ".");
    return normalized !== "" && /^[-+]?\d*\.?\d+(?:e[-+]?\d+)?$/.test(normalized);
  });
  if (numericValues.length === cleanValues.length) return "number";

  const normalizedChecklist = cleanValues.map((value) => value.toLowerCase());
  const checklistWords = new Set(["ok", "nok", "na", "n/a", "normal", "alerta", "bajo", "alto", "bueno", "malo"]);
  const checklistMatches = normalizedChecklist.filter((value) => checklistWords.has(value) || value === "ok" || value === "nok");
  if (checklistMatches.length === cleanValues.length) return "checklist";

  const uniqueValues = [...new Set(normalizedChecklist)];
  if (uniqueValues.length <= 4 && uniqueValues.some((value) => /^(ok|nok|na|n\/a|bueno|malo|alta|baja|normal|alerta)$/.test(value))) {
    return "checklist";
  }

  return "text";
}

export function parseExcelTemplateFields(sheet: XLSX.WorkSheet): ParsedExcelField[] {
  const rows = XLSX.utils.sheet_to_json<Array<string | number | null>>(sheet, {
    header: 1,
    raw: false,
    defval: "",
  });

  if (!rows.length) return [];

  const headerRow = rows[0] as Array<string | number | null>;
  const headers = headerRow
    .map((value) => String(value ?? "").trim())
    .filter(Boolean);

  if (!headers.length) return [];

  const dataRows = rows.slice(1) as Array<Array<string | number | null>>;

  return headers.map((header, index) => {
    const sampleValues = dataRows
      .map((row) => row[index])
      .filter((value) => value !== undefined && value !== null && String(value).trim() !== "")
      .slice(0, 10);

    const inferredType = inferTypeFromValues(sampleValues) === "text"
      ? inferTypeFromName(header)
      : inferTypeFromValues(sampleValues);

    return {
      name: header,
      type: inferredType,
    };
  });
}
