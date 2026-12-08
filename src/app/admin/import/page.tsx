import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ImportTool } from "@/components/admin/import-tool";
import { requireUserOrRedirect } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Import legends", robots: { index: false } };

export default async function ImportPage() {
  const user = await requireUserOrRedirect("/admin/import");
  if (user.role !== "admin") notFound();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Admin</p>
        <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">
          Bulk <span className="text-gradient">import</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Paste or load a JSON list of legends, check the preview, then import. Legends that already exist are skipped,
          and new ones are credited to you.
        </p>
      </header>
      <ImportTool />
    </section>
  );
}
