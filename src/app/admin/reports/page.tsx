import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CitationQueue } from "@/components/admin/citation-queue";
import { ReportQueue } from "@/components/admin/report-queue";
import { requireUserOrRedirect } from "@/lib/auth/guards";
import { getCitationQueue } from "@/lib/citation-queries";
import { AUTO_HIDE_REPORTS } from "@/lib/constants";
import { getReportQueue } from "@/lib/queries";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };

export default async function ReportsPage() {
  const user = await requireUserOrRedirect("/admin/reports");
  if (user.role !== "admin") notFound();
  const [queue, citations] = await Promise.all([getReportQueue(), getCitationQueue()]);
  return (
    <section className="mx-auto max-w-4xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">Admin</p>
        <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-none">
          Reported <span className="text-gradient">comments</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Keep a comment to dismiss its reports, or delete it. A comment with {AUTO_HIDE_REPORTS} or more open reports is
          hidden from readers until you decide.
        </p>
      </header>
      <ReportQueue items={queue} />

      <header className="mb-6 mt-16">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">Claims that need a source</h2>
        <p className="mt-2 max-w-2xl text-muted">
          Members flagged these sentences. Mark one as sourced once a source is on the page, or dismiss it if it doesn&apos;t
          need one.
        </p>
      </header>
      <CitationQueue items={citations} />
    </section>
  );
}
