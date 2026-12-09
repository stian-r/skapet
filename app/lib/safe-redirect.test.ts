import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it("godtar interne stier med spørring", () => {
    expect(safeRedirectPath("/handleliste?uke=2")).toBe("/handleliste?uke=2");
  });

  it.each([
    ["mangler", null],
    ["full URL", "https://example.com"],
    ["protokoll-relativ", "//example.com"],
    ["bakoverstrek", "/\\example.com"],
    ["relativ", "uke"],
  ])("faller tilbake når stien er %s", (_, value) => {
    expect(safeRedirectPath(value)).toBe("/uke");
  });
});
