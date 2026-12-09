import { CheckIcon, CopyIcon, LogOutIcon, Share2Icon } from "lucide-react";
import { useState } from "react";
import { Form, useFetcher } from "react-router";
import { PageHeader } from "~/components/page-header";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { createInvitation, listMembers } from "~/db/queries/households.server";
import { INVITATION_TTL_DAYS, invitationExpiresAt } from "~/domain/invitation";
import { generateInvitationToken } from "~/lib/invitation-token.server";
import { currentUserContext } from "~/lib/session.server";
import type { Route } from "./+types/household";

export function meta() {
  return [{ title: "Husstand – Skapet" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  return {
    householdName: me.householdName,
    userId: me.userId,
    members: await listMembers(me.householdId),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const me = context.get(currentUserContext);
  const { token, tokenHash } = generateInvitationToken();
  await createInvitation({
    householdId: me.householdId,
    createdByUserId: me.userId,
    tokenHash,
    expiresAt: invitationExpiresAt(new Date()),
  });
  const url = new URL("/registrer", request.url);
  url.searchParams.set("invitasjon", token);
  return { inviteUrl: url.toString() };
}

export default function Household({ loaderData }: Route.ComponentProps) {
  const invite = useFetcher<typeof action>();
  const inviteUrl = invite.data?.inviteUrl;

  return (
    <>
      <PageHeader title={loaderData.householdName} />

      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Medlemmer</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {loaderData.members.map((m) => (
                <li key={m.userId} className="flex flex-col">
                  <span className="font-medium">
                    {m.name}
                    {m.userId === loaderData.userId && (
                      <span className="text-muted-foreground"> (deg)</span>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {m.email}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inviter</CardTitle>
            <CardDescription>
              Lenken kan brukes én gang og varer i {INVITATION_TTL_DAYS} dager.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {inviteUrl ? (
              <InviteLink url={inviteUrl} />
            ) : (
              <invite.Form method="post">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={invite.state !== "idle"}
                >
                  Lag invitasjonslenke
                </Button>
              </invite.Form>
            )}
          </CardContent>
        </Card>

        <Form method="post" action="/logg-ut">
          <Button type="submit" variant="outline" className="w-full">
            <LogOutIcon aria-hidden />
            Logg ut
          </Button>
        </Form>
      </div>
    </>
  );
}

function InviteLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <>
      <Input
        readOnly
        value={url}
        aria-label="Invitasjonslenke"
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {copied ? "Kopiert" : "Kopier"}
        </Button>
        <Button
          type="button"
          disabled={!canShare}
          onClick={() =>
            navigator.share({ title: "Bli med i Skapet", url }).catch(() => {})
          }
        >
          <Share2Icon aria-hidden />
          Del
        </Button>
      </div>
    </>
  );
}
