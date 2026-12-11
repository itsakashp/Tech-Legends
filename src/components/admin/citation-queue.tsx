"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { closeCitationFlag } from "@/actions/citations";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";

type Item = { id: string; claim: string; note: string; createdAt: string; legend: { slug: string; name: string }; reporter: string | null };

export function CitationQueue({ items }: { items: Item[] }) {
  const [done, setDone] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const open = items.filter((i) => !done.includes(i.id));
  if (open.length === 0) return <p className="glass rounded-3xl p-6 text-center text-muted">No claims are waiting for a source.</p>;

  const close = (id: string, decision: "resolved" | "dismissed") =>
    startTransition(async () => {
      const res = await closeCitationFlag(id, decision);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Done");
      setDone((d) => [...d, id]);
    });

  return (
    <ul className="space-y-3">
      {open.map((item) => (
        <li key={item.id} className="glass rounded-3xl p-5">
          <p className="text-sm text-muted">
            <Link href={`/legends/${item.legend.slug}#sources-heading`} className="font-medium text-fg underline-offset-4 hover:underline">
              {item.legend.name}
            </Link>{" "}
            · flagged by {item.reporter ? `@${item.reporter}` : "a former member"} {timeAgo(item.createdAt)}
          </p>
          <blockquote className="mt-2 border-l-2 border-amber/60 pl-3">“{item.claim}”</blockquote>
          {item.note && <p className="mt-2 text-sm text-muted">{item.note}</p>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => close(item.id, "dismissed")}>
              <X /> Dismiss
            </Button>
            <Button size="sm" disabled={pending} onClick={() => close(item.id, "resolved")}>
              <Check /> Source added
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
