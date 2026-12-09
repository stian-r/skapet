import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseForm } from "./form";

const schema = z.object({
  email: z.email("Ugyldig e-post"),
  password: z.string().min(8, "For kort"),
});

function formData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

describe("parseForm", () => {
  it("gir data når skjemaet er gyldig", () => {
    expect(
      parseForm(schema, formData({ email: "a@b.no", password: "12345678" })),
    ).toEqual({ ok: true, data: { email: "a@b.no", password: "12345678" } });
  });

  it("gir én feil per felt og sender ikke passordet tilbake", () => {
    expect(
      parseForm(schema, formData({ email: "ikke-epost", password: "kort" })),
    ).toEqual({
      ok: false,
      errors: { email: "Ugyldig e-post", password: "For kort" },
      values: { email: "ikke-epost" },
    });
  });
});
