import { Code, Rss } from "lucide-react";
import type { Metadata } from "next";
import { CopyButton, EmbedBuilder } from "@/components/widgets/embed-builder";
import { Reveal } from "@/components/motion/primitives";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = {
  title: "Widgets and feeds",
  description: "Embed a free “Born on this day” card on your site, or follow new legends and birthdays by RSS.",
  alternates: { canonical: "/widgets" },
};

export default function WidgetsPage() {
  const site = siteUrl();
  const feeds = [
    { url: `${site}/born/feed.xml`, title: "Born on this day", detail: "One item a day naming the legends born on it." },
    { url: `${site}/feed.xml`, title: "New legends", detail: "Every legend as it's added to the site." },
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Code className="size-4" /> Widgets and feeds
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Take the legends <span className="text-gradient">with you</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Show who was born today on your blog, newsletter page or class site, or follow along in your feed reader. Free, no
          sign-up.
        </p>
      </Reveal>

      <div className="glass mt-10 rounded-[28px] p-5 sm:p-7">
        <h2 className="mb-5 font-display text-2xl font-semibold">“Born on this day” card</h2>
        <EmbedBuilder site={site} />
      </div>

      <div className="glass mt-8 rounded-[28px] p-5 sm:p-7">
        <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
          <Rss className="size-6 text-lime" /> RSS feeds
        </h2>
        <p className="mt-1 text-sm text-muted">Add these to any feed reader, or to newsletter tools that build emails from RSS.</p>
        <ul className="mt-5 space-y-3">
          {feeds.map((f) => (
            <li key={f.url} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4">
              <div className="min-w-0">
                <p className="font-medium">{f.title}</p>
                <p className="text-sm text-muted">{f.detail}</p>
                <a href={f.url} className="mt-1 block truncate font-mono text-xs text-muted hover:text-fg">
                  {f.url}
                </a>
              </div>
              <CopyButton text={f.url} label="Feed address" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
