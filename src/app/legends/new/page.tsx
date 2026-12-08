import type { Metadata } from "next";
import { EMPTY_LEGEND, LegendForm } from "@/components/legends/legend-form";
import { requireUserOrRedirect } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Add a legend", robots: { index: false } };

export default async function NewLegendPage() {
  const user = await requireUserOrRedirect("/legends/new");
  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Contribute</p>
        <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.8rem)] font-bold leading-none">
          Add a <span className="text-gradient">legend</span>
        </h1>
        <p className="mt-4 max-w-xl text-muted">Honour someone who shaped computing. Check that they aren&apos;t already here first.</p>
      </header>
      <LegendForm defaults={EMPTY_LEGEND} isAdmin={user.role === "admin"} />
    </section>
  );
}
