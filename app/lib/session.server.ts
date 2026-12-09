import {
  createContext,
  data,
  type MiddlewareFunction,
  redirect,
} from "react-router";
import { getMembership } from "~/db/queries/households.server";
import { auth } from "~/lib/auth.server";

export type CurrentUser = {
  userId: string;
  name: string;
  email: string;
  householdId: string;
  householdName: string;
};

export const currentUserContext = createContext<CurrentUser>();

/**
 * Krever innlogget bruker med husstand. Legger brukeren i context, og videresender
 * cookies fra Better Auth når sesjonen fornyes.
 */
export const requireUser: MiddlewareFunction<Response> = async (
  { request, context },
  next,
) => {
  const { headers, response: session } = await auth.api.getSession({
    headers: request.headers,
    returnHeaders: true,
  });

  if (!session) {
    const url = new URL(request.url);
    const returnTo = `${url.pathname}${url.search}`;
    throw redirect(`/logg-inn?neste=${encodeURIComponent(returnTo)}`);
  }

  const membership = await getMembership(session.user.id);
  if (!membership) {
    throw data("Brukeren hører ikke til en husstand.", { status: 403 });
  }

  context.set(currentUserContext, {
    userId: session.user.id,
    name: session.user.name,
    email: session.user.email,
    ...membership,
  });

  const response = await next();
  for (const cookie of headers.getSetCookie()) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
};

/** Sender innloggede brukere videre, f.eks. bort fra innloggingssiden. */
export async function redirectIfSignedIn(request: Request, to = "/uke") {
  const session = await auth.api.getSession({ headers: request.headers });
  if (session) throw redirect(to);
}
