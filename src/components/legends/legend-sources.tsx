"use client";

import { ExternalLink, Flag, LoaderCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { flagCitation } from "@/actions/citations";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/field";
import type { Source } from "@/lib/sources";

type Props = {
  legendId: string;
  slug: string;
  references: Source[];
  wikidataUrl: string | null;
  flags: { id: string; claim: string }[];
  signedIn: boolean;
  loginHref: string;
  canEdit: boolean;
};

/** Numbered sources under the biography, claims flagged as needing a source, and the button to flag one. */
export function LegendSources({ legendId, slug, references, wikidataUrl, flags, signedIn, loginHref, canEdit }: Props) {
  return (
    <section aria-labelledby="sources-heading" className="space-y-4">
      <h2 id="sources-heading" className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
        Sources
      </h2>
      {references.length > 0 ? (
        <ol className="space-y-1.5 text-sm">
          {references.map((r, i) => (
            <li key={r.url} id={`source-${i + 1}`} className="flex scroll-mt-28 gap-2 target:text-lime">
              <span className="font-mono text-muted">{i + 1}.</span>
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1.5 underline-offset-4 hover:underline">
                <span className="truncate">{r.title}</span> <ExternalLink className="size-3.5 shrink-0 text-muted" />
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">No sources yet.</p>
      )}
      {wikidataUrl && (
        <a href={wikidataUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          Facts on Wikidata <ExternalLink className="size-3.5" />
        </a>
      )}

      {flags.length > 0 && (
        <div className="rounded-2xl border border-amber/40 bg-amber/10 p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <TriangleAlert className="size-4 text-amber" /> {flags.length === 1 ? "A claim needs a source" : `${flags.length} claims need a source`}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted">
            {flags.map((f) => (
              <li key={f.id}>“{f.claim}”</li>
            ))}
          </ul>
          <Link href={canEdit ? `/legends/${slug}/edit` : `/legends/${slug}/suggest`} className="mt-3 inline-flex text-sm font-medium underline-offset-4 hover:underline">
            {canEdit ? "Add a source" : "Suggest a source"}
          </Link>
        </div>
      )}

      {signedIn ? (
        <FlagDialog legendId={legendId} />
      ) : (
        <Link href={loginHref} className="inline-flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          <Flag className="size-3.5" /> Sign in to flag a claim that needs a source
        </Link>
      )}
    </section>
  );
}

function FlagDialog({ legendId }: { legendId: string }) {
  const [open, setOpen] = useState(false);
  const [claim, setClaim] = useState("");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-fg hover:underline">
          <Flag className="size-3.5" /> Flag a claim that needs a source
        </button>
      </DialogTrigger>
      <DialogContent title="Citation needed" description="Paste the sentence from the biography that needs a source. It's listed on the page until someone adds one.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await flagCitation(legendId, claim, note);
              if (!res.ok) return void toast.error(res.error);
              toast.success(res.message ?? "Flagged");
              setClaim("");
              setNote("");
              setOpen(false);
            });
          }}
        >
          <label className="block space-y-2">
            <span className="text-sm font-medium">The claim</span>
            <Textarea value={claim} onChange={(e) => setClaim(e.target.value)} maxLength={300} rows={3} className="min-h-24" required />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Why it needs a source <span className="font-normal text-muted">(optional)</span>
            </span>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={2} className="min-h-20" />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || claim.trim().length < 10}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Flag />} Flag it
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
