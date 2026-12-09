import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "~/db/client.server";
import * as schema from "~/db/schema";
import { env } from "~/lib/env.server";

const day = 60 * 60 * 24;

// Better Auth brukes bare fra server-kode (actions og middleware). HTTP-handleren
// monteres ikke, så det finnes ingen offentlig registreringsendepunkt: nye brukere
// opprettes bare via registreringsruten, som krever invitasjon.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  session: {
    // Lang sesjon: man skal ikke måtte logge inn på mobilen hver uke.
    expiresIn: 90 * day,
    updateAge: day,
  },
});
