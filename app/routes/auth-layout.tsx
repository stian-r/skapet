import { Outlet } from "react-router";

export default function AuthLayout() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4 py-[max(2rem,env(safe-area-inset-top))]">
      <p className="text-center font-heading text-3xl font-semibold">Skapet</p>
      <Outlet />
    </main>
  );
}
