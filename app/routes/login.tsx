import { isAPIError } from "better-auth/api";
import { data, Form, redirect, useNavigation } from "react-router";
import { z } from "zod";
import { TextField } from "~/components/text-field";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { FieldError, FieldGroup } from "~/components/ui/field";
import { countUsers } from "~/db/queries/users.server";
import { auth } from "~/lib/auth.server";
import { type FieldErrors, parseForm } from "~/lib/form";
import { safeRedirectPath } from "~/lib/safe-redirect";
import { redirectIfSignedIn } from "~/lib/session.server";
import type { Route } from "./+types/login";

const loginSchema = z.object({
  email: z.email("Skriv inn en gyldig e-postadresse."),
  password: z.string().min(1, "Skriv inn passordet."),
  next: z.string().optional(),
});

export function meta() {
  return [{ title: "Logg inn – Skapet" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await redirectIfSignedIn(request);
  // Helt ny installasjon: første bruker oppretter husstanden.
  if ((await countUsers()) === 0) throw redirect("/registrer");
  return { next: new URL(request.url).searchParams.get("neste") ?? "" };
}

export async function action({ request }: Route.ActionArgs) {
  const form = parseForm(loginSchema, await request.formData());
  if (!form.ok) return data(form, { status: 400 });

  try {
    const { headers } = await auth.api.signInEmail({
      body: { email: form.data.email, password: form.data.password },
      headers: request.headers,
      returnHeaders: true,
    });
    return redirect(safeRedirectPath(form.data.next), { headers });
  } catch (error) {
    if (isAPIError(error) && error.statusCode === 401) {
      return data(
        {
          ok: false as const,
          errors: { form: "Feil e-post eller passord." },
          values: { email: form.data.email },
        },
        { status: 401 },
      );
    }
    throw error;
  }
}

export default function Login({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";
  const errors: FieldErrors = actionData?.errors ?? {};

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logg inn</CardTitle>
        <CardDescription>
          Ny i husstanden? Bruk invitasjonslenken du har fått.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form method="post" noValidate>
          <input type="hidden" name="next" value={loaderData.next} />
          <FieldGroup>
            <TextField
              label="E-post"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              defaultValue={actionData?.values?.email}
              error={errors.email}
              required
            />
            <TextField
              label="Passord"
              name="password"
              type="password"
              autoComplete="current-password"
              error={errors.password}
              required
            />
            {errors.form && <FieldError>{errors.form}</FieldError>}
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? "Logger inn …" : "Logg inn"}
            </Button>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  );
}
