import { redirect } from "react-router";
import { auth } from "~/lib/auth.server";
import type { Route } from "./+types/logout";

export async function action({ request }: Route.ActionArgs) {
  const { headers } = await auth.api.signOut({
    headers: request.headers,
    returnHeaders: true,
  });
  return redirect("/logg-inn", { headers });
}

// Utlogging skjer bare med POST, så en lenke eller forhåndslasting ikke logger ut.
export function loader() {
  return redirect("/");
}
