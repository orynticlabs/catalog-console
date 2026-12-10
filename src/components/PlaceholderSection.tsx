export default function PlaceholderSection({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-console-border bg-white p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-console-blue/10 text-console-blue">
        ◆
      </div>
      <h2 className="text-sm font-semibold text-console-black">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-console-black/50">
        {description}
      </p>
    </div>
  );
}
