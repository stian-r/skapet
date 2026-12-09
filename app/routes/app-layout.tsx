import { Outlet } from "react-router";
import { BottomNav } from "~/components/bottom-nav";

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
