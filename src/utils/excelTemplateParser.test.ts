import * as XLSX from "xlsx";
import { parseExcelTemplateFields } from "./excelTemplateParser";

describe("parseExcelTemplateFields", () => {
  it("extracts headers and infers simple field types from the sheet data", () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ["Equipo", "Voltaje", "Estado", "Observación"],
      ["Motor 1", 220, "OK", "Sin novedades"],
      ["Motor 2", 230, "NOK", "Revisar"],
    ]);

    expect(parseExcelTemplateFields(sheet)).toEqual([
      { name: "Equipo", type: "text" },
      { name: "Voltaje", type: "number" },
      { name: "Estado", type: "checklist" },
      { name: "Observación", type: "text" },
    ]);
  });

  it("detects numeric and checklist columns from data values, even when the headers are descriptive", () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ["Nombre equipo", "Tensión V", "Resultado", "Observaciones"],
      ["Batería 1", 48.2, "OK", "Sin fallas"],
      ["Batería 2", 49.1, "NOK", "Revisar conexión"],
    ]);

    expect(parseExcelTemplateFields(sheet)).toEqual([
      { name: "Nombre equipo", type: "text" },
      { name: "Tensión V", type: "number" },
      { name: "Resultado", type: "checklist" },
      { name: "Observaciones", type: "text" },
    ]);
  });
});
