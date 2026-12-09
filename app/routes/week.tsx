import { PageHeader } from "~/components/page-header";

export function meta() {
  return [{ title: "Uke – Skapet" }];
}

export default function Week() {
  return (
    <>
      <PageHeader title="Uke" />
      <p className="text-muted-foreground">Ukeplanen kommer her.</p>
    </>
  );
}
