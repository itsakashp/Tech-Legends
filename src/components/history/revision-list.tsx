"use client";

import { Check, LoaderCircle, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { reviewSuggestion, revertRevision, withdrawSuggestion } from "@/actions/revisions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDate, timeAgo } from "@/lib/format";
import type { RevisionChange, RevisionItem } from "@/lib/revision-queries";
import { condense, diffList, diffWords, trackedInfo } from "@/lib/revisions";

const KIND_LABEL: Record<RevisionItem["kind"], string> = {
  create: "Created",
  edit: "Edited",
  suggestion: "Suggested",
  revert: "Reverted",
};

const STATUS: Record<RevisionItem["status"], { label: string; className: string } | null> = {
  applied: null,
  pending: { label: "Waiting for review", className: "border-violet/50 bg-violet/10 text-violet" },
  rejected: { label: "Declined", className: "border-line text-muted" },
  withdrawn: { label: "Withdrawn", className: "border-line text-muted" },
};

export function RevisionList({ items }: { items: RevisionItem[] }) {
  return (
    <ol className="relative space-y-5 border-l border-line pl-6">
      {items.map((item) => (
        <RevisionCard key={item.id} item={item} />
      ))}
    </ol>
  );
}

function RevisionCard({ item }: { item: RevisionItem }) {
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const status = STATUS[item.status];

  const act = (name: string, run: () => Promise<{ ok: boolean; message?: string; error?: string }>) => {
    setBusy(name);
    startTransition(async () => {
      const res = await run();
      if (res.ok) toast.success(res.message ?? "Done");
      else toast.error(res.error ?? "Something went wrong");
      setBusy(null);
    });
  };

  return (
    <li className="relative">
      <span
        className={cn(
          "absolute -left-[31px] top-5 size-2.5 rounded-full ring-4 ring-bg",
          item.status === "pending" ? "bg-violet" : item.status === "applied" ? "bg-lime" : "bg-line",
        )}
      />
      <article className={cn("glass rounded-[24px] p-5", item.status !== "applied" && item.status !== "pending" && "opacity-70")}>
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-medium">
            {KIND_LABEL[item.kind]} by{" "}
            {item.author ? (
              <Link href={`/u/${item.author}`} className="hover:underline">
                @{item.author}
              </Link>
            ) : (
              "a former member"
            )}
          </span>
          <time dateTime={item.createdAt} title={formatDate(item.createdAt)} className="text-muted">
            {timeAgo(item.createdAt)}
          </time>
          {status && <span className={cn("rounded-full border px-2.5 py-0.5 text-xs", status.className)}>{status.label}</span>}
          {item.kind === "suggestion" && item.status === "applied" && item.reviewer && (
            <span className="text-xs text-muted">approved by @{item.reviewer}</span>
          )}
        </header>
        {item.summary && <p className="mt-2 text-[15px]">{item.summary}</p>}

        {item.kind === "create" ? (
          <p className="mt-3 text-sm text-muted">First version of this legend.</p>
        ) : (
          <dl className="mt-4 space-y-3">
            {item.changes.map((change) => (
              <ChangeRow key={change.key} change={change} />
            ))}
          </dl>
        )}

        {(item.canReview || item.canRevert || item.canWithdraw) && (
          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            {item.canWithdraw && (
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => act("withdraw", () => withdrawSuggestion(item.id))}>
                {busy === "withdraw" ? <LoaderCircle className="animate-spin" /> : <X />} Withdraw
              </Button>
            )}
            {item.canReview && (
              <>
                <Button variant="outline" size="sm" disabled={pending} onClick={() => act("reject", () => reviewSuggestion(item.id, "reject"))}>
                  {busy === "reject" ? <LoaderCircle className="animate-spin" /> : <X />} Decline
                </Button>
                <Button size="sm" disabled={pending} onClick={() => act("approve", () => reviewSuggestion(item.id, "approve"))}>
                  {busy === "approve" ? <LoaderCircle className="animate-spin" /> : <Check />} Approve and apply
                </Button>
              </>
            )}
            {item.canRevert && (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => {
                  if (window.confirm("Put these facts back to how they were before this change?")) {
                    act("revert", () => revertRevision(item.id));
                  }
                }}
              >
                {busy === "revert" ? <LoaderCircle className="animate-spin" /> : <Undo2 />} Revert
              </Button>
            )}
          </div>
        )}
      </article>
    </li>
  );
}

const Empty = () => <span className="italic text-muted">empty</span>;

function ChangeRow({ change }: { change: RevisionChange }) {
  const info = trackedInfo(change.key);
  let body: ReactNode;
  if (info.kind === "list") {
    const { added, removed } = diffList(change.before as string[], change.after as string[]);
    body = (
      <span className="flex flex-wrap gap-1.5">
        {removed.map((x) => (
          <span key={`-${x}`} className="rounded-full bg-danger/15 px-2.5 py-0.5 text-sm text-danger line-through">
            {x}
          </span>
        ))}
        {added.map((x) => (
          <span key={`+${x}`} className="rounded-full bg-lime/15 px-2.5 py-0.5 text-sm text-lime">
            + {x}
          </span>
        ))}
        {added.length === 0 && removed.length === 0 && <span className="text-sm text-muted">Reordered</span>}
      </span>
    );
  } else if (info.kind === "long") {
    const parts = condense(diffWords(change.before as string, change.after as string));
    body = (
      <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl bg-surface-2/60 p-3 text-sm leading-relaxed">
        {parts.map((p, i) =>
          p.type === "same" ? (
            <span key={i} className="text-muted">
              {p.text}
            </span>
          ) : p.type === "add" ? (
            <ins key={i} className="rounded bg-lime/20 text-fg no-underline">
              {p.text}
            </ins>
          ) : (
            <del key={i} className="rounded bg-danger/15 text-danger">
              {p.text}
            </del>
          ),
        )}
      </p>
    );
  } else {
    body = (
      <span className="flex flex-wrap items-baseline gap-2 text-sm">
        <span className="rounded bg-danger/10 px-1.5 text-danger line-through">{(change.before as string) || <Empty />}</span>
        <span className="text-muted">→</span>
        <span className="rounded bg-lime/15 px-1.5">{(change.after as string) || <Empty />}</span>
      </span>
    );
  }
  return (
    <div className="grid gap-1.5 sm:grid-cols-[110px_minmax(0,1fr)] sm:gap-4">
      <dt className="font-mono text-xs uppercase tracking-wider text-muted sm:pt-0.5">{info.label}</dt>
      <dd className="min-w-0">{body}</dd>
    </div>
  );
}
