import * as XLSX from "xlsx";

function normalizeValue(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return value;
  return String(value);
}

function isNumericHeader(header: string) {
  const numericHeaders = [
    "VCA",
    "VDC",
    "ACA",
    "ADC",
    "Temp. ambiente °C",
    "Temp. electrolito °C",
  ];
  return numericHeaders.includes(header) || header.startsWith("Tensión C") || header.startsWith("Densidad C");
}

function parseCellAddress(cellAddress: string) {
  const match = cellAddress.trim().match(/^([A-Za-z]+)(\d+)$/);
  if (!match) return null;

  const letters = match[1].toUpperCase();
  let column = 0;
  for (const char of letters) {
    column = column * 26 + (char.charCodeAt(0) - 64);
  }

  return {
    c: column - 1,
    r: Number(match[2]) - 1,
  };
}

export function createExportWorksheet(
  data: Record<string, any>[],
  cellMap?: Record<string, string>
) {
  if (data.length === 0) return null;

  const headerOrder = Object.keys(data[0]);
  const hasCellMap = Boolean(cellMap && Object.keys(cellMap).length > 0);

  if (!hasCellMap) {
    const rows = [headerOrder, ...data.map((row) => headerOrder.map((key) => row[key] ?? ""))];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = headerOrder.map((header) => ({ wch: Math.max(14, header.length + 2) }));

    const range = XLSX.utils.decode_range(ws["!ref"]!);
    for (let c = 0; c <= range.e.c; c++) {
      const header = headerOrder[c];
      if (!isNumericHeader(header)) continue;

      for (let r = 1; r <= range.e.r; r++) {
        const cellRef = XLSX.utils.encode_cell({ c, r });
        const cell = ws[cellRef];
        if (!cell || cell.v === null || cell.v === undefined) continue;
        if (typeof cell.v === "string") {
          const parsed = parseFloat(cell.v.toString().replace(",", "."));
          if (!Number.isNaN(parsed)) {
            cell.v = parsed;
            cell.t = "n";
            cell.z = "0.000";
          }
        }
      }
    }

    return ws;
  }

  const ws: XLSX.WorkSheet = {};

  data.forEach((row, rowIndex) => {
    headerOrder.forEach((header) => {
      const cellAddress = cellMap?.[header];
      if (!cellAddress) return;

      const parsedAddress = parseCellAddress(cellAddress);
      if (!parsedAddress) return;

      const targetRow = parsedAddress.r + rowIndex;
      const targetCellRef = XLSX.utils.encode_cell({ c: parsedAddress.c, r: targetRow });
      const value = normalizeValue(row[header]);
      const numeric = typeof value === "number" || (typeof value === "string" && !Number.isNaN(Number(value)) && isNumericHeader(header));

      ws[targetCellRef] = {
        t: numeric ? "n" : typeof value === "string" ? "s" : "s",
        v: numeric ? Number(value) : value,
        z: numeric ? "0.000" : undefined,
      };
    });
  });

  return ws;
}

export function exportToXls(
  data: Record<string, any>[],
  fileName: string,
  sheetName = "Datos",
  cellMap?: Record<string, string>
) {
  const ws = createExportWorksheet(data, cellMap);
  if (!ws) return;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${fileName}.xlsx`);
}

export function buildXlsBase64(
  data: Record<string, any>[],
  sheetName = "Datos",
  cellMap?: Record<string, string>
): string {
  const ws = createExportWorksheet(data, cellMap);
  if (!ws) return "";

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { bookType: "xlsx", type: "base64" });
}

export function sendMailWithAttachment(email: string, subject: string, body: string) {
  const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.open(mailto, "_blank");
}
