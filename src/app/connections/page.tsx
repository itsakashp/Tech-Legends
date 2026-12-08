import { Waypoints } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConnectionGraph } from "@/components/connections/connection-graph";
import { KIND_TEXT } from "@/components/connections/legend-connections";
import { Reveal } from "@/components/motion/primitives";
import { cn } from "@/lib/cn";
import { getConnectionGraph } from "@/lib/connection-queries";
import { CONNECTION_KINDS } from "@/lib/connections";

export const metadata: Metadata = {
  title: "Connections",
  description:
    "Who influenced whom, who mentored whom and who built things together: an interactive map of the people behind computing.",
  alternates: { canonical: "/connections" },
};

type Props = { searchParams: Promise<{ focus?: string }> };

export default async function ConnectionsPage({ searchParams }: Props) {
  const { focus } = await searchParams;
  const { nodes, edges } = await getConnectionGraph();
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <Waypoints className="size-4" /> Connections
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Who shaped <span className="text-gradient">whom</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Advisors and students, co-founders, co-authors and the ideas that passed between them. {nodes.length} legends,{" "}
          {edges.length} connections, and you can add more from any legend&apos;s page.
        </p>
      </Reveal>

      <div className="mt-10">
        {nodes.length > 0 ? (
          <ConnectionGraph nodes={nodes} edges={edges} focus={focus} />
        ) : (
          <p className="glass rounded-[28px] p-6 text-muted">No connections yet. Add the first one from a legend&apos;s page.</p>
        )}
      </div>

      {edges.length > 0 && (
        <div className="mt-20">
          <h2 className="mb-6 font-display text-2xl font-bold">Every connection</h2>
          <div className="grid gap-8 md:grid-cols-2">
            {CONNECTION_KINDS.map((kind) => {
              const list = edges.filter((e) => e.kind === kind.id);
              if (list.length === 0) return null;
              return (
                <div key={kind.id}>
                  <h3 className={cn("mb-3 font-mono text-xs uppercase tracking-[0.2em]", KIND_TEXT[kind.id])}>
                    {kind.outLabel} · {list.length}
                  </h3>
                  <ul className="space-y-3 text-sm">
                    {list.map((e) => {
                      const from = byId.get(e.from)!;
                      const to = byId.get(e.to)!;
                      return (
                        <li key={e.id}>
                          <Link href={`/legends/${from.slug}`} className="font-medium hover:underline">
                            {from.name}
                          </Link>{" "}
                          <span className="text-muted">{kind.verb}</span>{" "}
                          <Link href={`/legends/${to.slug}`} className="font-medium hover:underline">
                            {to.name}
                          </Link>
                          {e.note && <p className="mt-0.5 text-muted">{e.note}</p>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
