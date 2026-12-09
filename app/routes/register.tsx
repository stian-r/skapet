import { isAPIError } from "better-auth/api";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { z } from "zod";
import { TextField } from "~/components/text-field";
import { Button, buttonVariants } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { FieldError, FieldGroup } from "~/components/ui/field";
import {
  acceptInvitation,
  createHouseholdWithMember,
  findInvitationByTokenHash,
  type Membership,
} from "~/db/queries/households.server";
import { countUsers, deleteUser } from "~/db/queries/users.server";
import { invitationStatus } from "~/domain/invitation";
import { auth } from "~/lib/auth.server";
import { type FieldErrors, parseForm } from "~/lib/form";
import { hashInvitationToken } from "~/lib/invitation-token.server";
import { redirectIfSignedIn } from "~/lib/session.server";
import type { Route } from "./+types/register";

type Mode =
  | { kind: "bootstrap" }
  | { kind: "invitation"; tokenHash: string; householdName: string }
  | { kind: "invalid"; reason: "unknown" | "used" | "expired" }
  | { kind: "closed" };

async function resolveMode(request: Request): Promise<Mode> {
  const token = new URL(request.url).searchParams.get("invitasjon");
  if (token) {
    const tokenHash = hashInvitationToken(token);
    const invitation = await findInvitationByTokenHash(tokenHash);
    if (!invitation) return { kind: "invalid", reason: "unknown" };
    const status = invitationStatus(invitation, new Date());
    if (status !== "valid") return { kind: "invalid", reason: status };
    return {
      kind: "invitation",
      tokenHash,
      householdName: invitation.householdName,
    };
  }
  return (await countUsers()) === 0
    ? { kind: "bootstrap" }
    : { kind: "closed" };
}

const accountFields = {
  name: z.string().trim().min(1, "Skriv inn navnet ditt.").max(100),
  email: z.email("Skriv inn en gyldig e-postadresse."),
  password: z
    .string()
    .min(8, "Passordet må ha minst 8 tegn.")
    .max(128, "Passordet kan ha maks 128 tegn."),
};

const invitationSchema = z.object(accountFields);
const bootstrapSchema = z.object({
  ...accountFields,
  householdName: z
    .string()
    .trim()
    .min(1, "Gi husstanden et navn.")
    .max(60, "Navnet kan ha maks 60 tegn."),
});

export function meta() {
  return [{ title: "Registrer deg – Skapet" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await redirectIfSignedIn(request);
  const mode = await resolveMode(request);
  // Hashen skal ikke til klienten.
  if (mode.kind === "invitation") {
    return { kind: mode.kind, householdName: mode.householdName };
  }
  return mode;
}

export async function action({ request }: Route.ActionArgs) {
  const mode = await resolveMode(request);
  const formData = await request.formData();

  if (mode.kind === "bootstrap") {
    const form = parseForm(bootstrapSchema, formData);
    if (!form.ok) return data(form, { status: 400 });
    return register(request, form.data, (userId) =>
      createHouseholdWithMember({ name: form.data.householdName, userId }),
    );
  }

  if (mode.kind === "invitation") {
    const form = parseForm(invitationSchema, formData);
    if (!form.ok) return data(form, { status: 400 });
    return register(request, form.data, (userId) =>
      acceptInvitation({ tokenHash: mode.tokenHash, userId, now: new Date() }),
    );
  }

  return invitationUnusable();
}

/**
 * Oppretter brukeren og legger den i en husstand. Klarer vi ikke det siste, slettes
 * brukeren igjen, så det aldri blir liggende brukere uten husstand.
 */
async function register(
  request: Request,
  input: { name: string; email: string; password: string },
  join: (userId: string) => Promise<Membership | null>,
) {
  let signUp: Awaited<ReturnType<typeof signUpEmail>>;
  try {
    signUp = await signUpEmail(request, input);
  } catch (error) {
    if (
      isAPIError(error) &&
      String(error.body?.code ?? "").startsWith("USER_ALREADY_EXISTS")
    ) {
      const { password: _, ...values } = input;
      return data(
        {
          ok: false as const,
          errors: {
            email: "Det finnes allerede en bruker med denne e-posten.",
          } as FieldErrors,
          values,
        },
        { status: 400 },
      );
    }
    throw error;
  }

  const userId = signUp.response.user.id;
  let joined: Membership | null = null;
  try {
    joined = await join(userId);
  } finally {
    if (!joined) await deleteUser(userId);
  }
  // Invitasjonen ble brukt eller utløp mens skjemaet ble fylt ut.
  if (!joined) return invitationUnusable();

  return redirect("/uke", { headers: signUp.headers });
}

function invitationUnusable() {
  return data(
    {
      ok: false as const,
      errors: {
        form: "Invitasjonen kan ikke brukes. Be om en ny lenke.",
      } as FieldErrors,
      values: {} as Record<string, string>,
    },
    { status: 400 },
  );
}

function signUpEmail(
  request: Request,
  input: { name: string; email: string; password: string },
) {
  return auth.api.signUpEmail({
    body: { name: input.name, email: input.email, password: input.password },
    headers: request.headers,
    returnHeaders: true,
  });
}

const invalidMessages = {
  unknown: "Lenken er ikke gyldig.",
  used: "Denne invitasjonen er allerede brukt.",
  expired: "Denne invitasjonen har gått ut.",
} as const;

export default function Register({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";
  const errors: Partial<Record<string, string>> = actionData?.errors ?? {};
  const values: Partial<Record<string, string>> = actionData?.values ?? {};

  if (loaderData.kind === "invalid" || loaderData.kind === "closed") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Du trenger en invitasjon</CardTitle>
          <CardDescription>
            {loaderData.kind === "invalid"
              ? `${invalidMessages[loaderData.reason]} Be noen i husstanden om en ny lenke.`
              : "Be noen i husstanden om en invitasjonslenke."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            to="/logg-inn"
            className={buttonVariants({
              variant: "outline",
              className: "w-full",
            })}
          >
            Til innlogging
          </Link>
        </CardContent>
      </Card>
    );
  }

  const bootstrap = loaderData.kind === "bootstrap";

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {bootstrap
            ? "Opprett husstanden"
            : `Bli med i ${loaderData.householdName}`}
        </CardTitle>
        <CardDescription>
          {bootstrap
            ? "Du er den første. Andre i husstanden inviterer du etterpå."
            : "Lag en bruker for å dele ukeplan, handleliste og kjøleskap."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form method="post" noValidate>
          <FieldGroup>
            {bootstrap && (
              <TextField
                label="Navn på husstanden"
                name="householdName"
                placeholder="F.eks. Hjemme"
                defaultValue={values.householdName}
                error={errors.householdName}
                required
              />
            )}
            <TextField
              label="Ditt navn"
              name="name"
              autoComplete="name"
              defaultValue={values.name}
              error={errors.name}
              required
            />
            <TextField
              label="E-post"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              defaultValue={values.email}
              error={errors.email}
              required
            />
            <TextField
              label="Passord"
              name="password"
              type="password"
              autoComplete="new-password"
              error={errors.password}
              required
            />
            {errors.form && <FieldError>{errors.form}</FieldError>}
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting
                ? "Oppretter …"
                : bootstrap
                  ? "Opprett husstand"
                  : "Bli med"}
            </Button>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  );
}
