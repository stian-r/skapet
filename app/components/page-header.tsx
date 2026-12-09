export function PageHeader({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex items-center justify-between gap-2">
      <h1 className="font-heading text-2xl font-semibold">{title}</h1>
      {children}
    </header>
  );
}
