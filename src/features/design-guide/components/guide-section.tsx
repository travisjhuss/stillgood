import type { ReactNode } from "react";

/** One titled part of the design guide. */
export function GuideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-subtitle font-medium tracking-title uppercase">{title}</h2>
      {children}
    </section>
  );
}
