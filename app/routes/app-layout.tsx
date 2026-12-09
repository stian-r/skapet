import { Outlet } from "react-router";
import { BottomNav } from "~/components/bottom-nav";
import { requireUser } from "~/lib/session.server";
import type { Route } from "./+types/app-layout";

// Alle sider under denne layouten krever innlogget bruker med husstand.
export const middleware: Route.MiddlewareFunction[] = [requireUser];

// En loader gjør at middlewaren kjører på hver klientnavigasjon, ikke bare ved
// første sidelasting. Se docs/how-to/middleware.md i react-router.
export function loader() {
  return null;
}

export default function AppLayout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <main className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-24">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
