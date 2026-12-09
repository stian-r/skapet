import { data } from "react-router";
import { z } from "zod";

/** Gir 404 for en id i URL-en som ikke er en gyldig UUID, før den treffer databasen. */
export function requireUuid(value: string | undefined): string {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) throw data("Fant ikke siden.", { status: 404 });
  return parsed.data;
}
