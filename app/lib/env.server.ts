import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.url(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(
    `Ugyldige miljøvariabler:\n${z.prettifyError(parsed.error)}\nKopier .env.example til .env.`,
  );
}

export const env = parsed.data;
