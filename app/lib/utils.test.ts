import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("slår sammen klasser og lar siste Tailwind-klasse vinne", () => {
    expect(cn("p-2", false && "hidden", "p-4")).toBe("p-4");
  });
});
