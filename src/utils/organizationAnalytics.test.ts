import { describe, expect, it } from "vitest";
import { buildOrganizationSummary, buildPreventiveHistoryEntry } from "./organizationAnalytics";

describe("organization analytics", () => {
  it("builds change history for modified values", () => {
    const entry = buildPreventiveHistoryEntry(
      { motor: "OK", observation: "Revisado" },
      { motor: "NOK", observation: "Pendiente" },
      "Ana",
      "ana@demo.com"
    );

    expect(entry.changedFields).toEqual(expect.arrayContaining(["motor", "observation"]));
    expect(entry.performedBy).toBe("Ana");
  });

  it("summarizes templates and issues", () => {
    const summary = buildOrganizationSummary(
      [
        { templateId: "t1", templateName: "Tablero", createdAt: "2024-01-01T00:00:00.000Z", values: { estado: "NOK" } },
        { templateId: "t1", templateName: "Tablero", createdAt: "2024-01-02T00:00:00.000Z", values: { estado: "OK" } },
      ],
      [{ id: "t1", name: "Tablero" }]
    );

    expect(summary.totalRecords).toBe(2);
    expect(summary.issueCount).toBe(1);
    expect(summary.templatesWithRecords).toBe(1);
    expect(summary.templateAnalytics[0].recordCount).toBe(2);
  });
});
