import { PageHeader } from "~/components/page-header";

export function meta() {
  return [{ title: "Kjøleskap – Skapet" }];
}

export default function Fridge() {
  return (
    <>
      <PageHeader title="Kjøleskap" />
      <p className="text-muted-foreground">Kjøleskapet kommer her.</p>
    </>
  );
}
