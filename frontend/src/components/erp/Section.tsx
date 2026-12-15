import { SectionProps } from "@/lib/schema/node";
import { ReactNode } from "react";

type Props = SectionProps & { children?: ReactNode };

export function Section({ title, columns = 1, children }: Props) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
      {title ? (
        <h2 className="mb-4 text-lg font-semibold text-zinc-900">{title}</h2>
      ) : null}
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {children}
      </div>
    </section>
  );
}
