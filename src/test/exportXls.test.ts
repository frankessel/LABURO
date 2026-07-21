import { describe, it, expect } from "vitest";
import { createExportWorksheet } from "@/utils/exportXls";

describe("createExportWorksheet", () => {
  it("places mapped values into the configured cells", () => {
    const sheet = createExportWorksheet(
      [{ "Campo 1": "OK", "Campo 2": "NOK" }],
      { "Campo 1": "B2", "Campo 2": "C3" }
    );

    expect(sheet?.B2?.v).toBe("OK");
    expect(sheet?.C3?.v).toBe("NOK");
  });

  it("uses the next row for each subsequent record", () => {
    const sheet = createExportWorksheet(
      [{ Campo: "A" }, { Campo: "B" }],
      { Campo: "A2" }
    );

    expect(sheet?.A2?.v).toBe("A");
    expect(sheet?.A3?.v).toBe("B");
  });
});
