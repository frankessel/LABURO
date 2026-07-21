import { describe, expect, it } from "vitest";
import { parseInviteInput } from "./inviteUtils";

describe("parseInviteInput", () => {
  it("extracts a code from a full invitation URL", () => {
    expect(parseInviteInput("https://app.example.com/join?code=ABC12345")).toBe("ABC12345");
  });

  it("keeps a plain code unchanged", () => {
    expect(parseInviteInput("XYZ999")).toBe("XYZ999");
  });
});
