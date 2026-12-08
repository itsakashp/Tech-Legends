"use client";

import { Check, EyeOff, Flag, LoaderCircle, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { moderateComment } from "@/actions/reports";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import type { ReportQueueItem } from "@/lib/types";

const reasonLabel = (id: string) => REPORT_REASONS.find((r) => r.id === id)?.label ?? id;

export function ReportQueue({ items: initial }: { items: ReportQueueItem[] }) {
  const [items, setItems] = useState(initial);

  if (items.length === 0) {
    return (
      <p className="glass flex items-center gap-3 rounded-[28px] p-6 text-muted">
        <Check className="size-5 text-lime" /> Nothing to review. No comments have open reports.
      </p>
    );
  }

  return (
    <ul className="space-y-4">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <motion.li
            key={item.commentId}
            layout
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="overflow-hidden"
          >
            <ReportCard item={item} onDone={() => setItems((all) => all.filter((i) => i.commentId !== item.commentId))} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function ReportCard({ item, onDone }: { item: ReportQueueItem; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const [decision, setDecision] = useState<"keep" | "delete" | null>(null);

  function decide(next: "keep" | "delete") {
    setDecision(next);
    startTransition(async () => {
      const res = await moderateComment(item.commentId, next);
      if (res.ok) {
        toast.success(res.message ?? "Done");
        onDone();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <article className="glass rounded-[28px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-medium">{item.author ? `@${item.author.username}` : "Deleted user"}</span>
        <span className="text-muted">{timeAgo(item.commentedAt)}</span>
        {item.legend && (
          <span className="text-muted">
            on{" "}
            <Link href={`/legends/${item.legend.slug}#comments-heading`} className="text-fg underline-offset-4 hover:underline">
              {item.legend.name}
            </Link>
          </span>
        )}
        {item.hidden && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-2.5 py-0.5 text-xs text-danger">
            <EyeOff className="size-3.5" /> Hidden
          </span>
        )}
      </div>
      <blockquote className="mt-3 whitespace-pre-wrap break-words border-l-2 border-line pl-4 leading-relaxed text-fg/90">
        {item.text}
      </blockquote>

      <div className="mt-5">
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
          <Flag className="size-3.5" /> {item.reports.length} {item.reports.length === 1 ? "report" : "reports"}
        </p>
        <ul className="mt-2 space-y-2">
          {item.reports.map((r, i) => (
            <li key={i} className="rounded-2xl bg-surface-2/60 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium">{reasonLabel(r.reason)}</span>
                <span className="text-muted">
                  by {r.reporter ? `@${r.reporter}` : "a deleted user"}, {timeAgo(r.createdAt)}
                </span>
              </div>
              {r.note && <p className="mt-1 whitespace-pre-wrap break-words text-muted">{r.note}</p>}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={pending} onClick={() => decide("keep")}>
          {pending && decision === "keep" ? <LoaderCircle className="animate-spin" /> : <Check />} Keep comment
        </Button>
        <Button variant="danger" disabled={pending} onClick={() => decide("delete")}>
          {pending && decision === "delete" ? <LoaderCircle className="animate-spin" /> : <Trash />} Delete comment
        </Button>
      </div>
    </article>
  );
}
