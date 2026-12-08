"use client";

import { Check, Heart, LoaderCircle, Pencil, Share2, Star, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { toggleFavorite } from "@/actions/favorites";
import { deleteLegend, toggleFeatured } from "@/actions/legends";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";

export function FavoriteButton({
  legendId,
  initial,
  count,
  signedIn,
}: {
  legendId: string;
  initial: boolean;
  count: number;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState({ favorite: initial, count });
  const [optimistic, setOptimistic] = useOptimistic(state);
  const [, startTransition] = useTransition();

  function onClick() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    startTransition(async () => {
      setOptimistic({ favorite: !optimistic.favorite, count: optimistic.count + (optimistic.favorite ? -1 : 1) });
      const res = await toggleFavorite(legendId);
      if (res.ok && res.data) setState(res.data);
      else if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <Button
      variant={optimistic.favorite ? "primary" : "secondary"}
      onClick={onClick}
      aria-pressed={optimistic.favorite}
      aria-label={optimistic.favorite ? "Remove from favourites" : "Add to favourites"}
    >
      <motion.span
        key={String(optimistic.favorite)}
        initial={{ scale: 0.4 }}
        animate={{ scale: [0.4, 1.35, 1] }}
        transition={{ duration: 0.45 }}
        className="inline-flex"
      >
        <Heart className={cn(optimistic.favorite && "fill-current")} />
      </motion.span>
      <span className="tabular-nums">{optimistic.count}</span>
      <span className="hidden sm:inline">{optimistic.favorite ? "Loved" : "Love"}</span>
    </Button>
  );
}

export function ShareButton({ title, text, url: shareUrl }: { title: string; text: string; url?: string }) {
  const [copied, setCopied] = useState(false);
  async function onClick() {
    const url = shareUrl ?? window.location.href.split("?")[0]!;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <Button variant="secondary" onClick={onClick} aria-label="Share this legend">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={String(copied)} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
          {copied ? <Check /> : <Share2 />}
        </motion.span>
      </AnimatePresence>
      <span className="hidden sm:inline">Share</span>
    </Button>
  );
}

export function OwnerActions({
  legendId,
  slug,
  name,
  isAdmin,
  featured,
}: {
  legendId: string;
  slug: string;
  name: string;
  isAdmin: boolean;
  featured: boolean;
}) {
  const [deleting, startDelete] = useTransition();
  const [featuring, startFeature] = useTransition();
  const [isFeatured, setFeatured] = useState(featured);

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline" size="sm">
        <Link href={`/legends/${slug}/edit`}>
          <Pencil /> Edit
        </Link>
      </Button>
      {isAdmin && (
        <Button
          variant="outline"
          size="sm"
          disabled={featuring}
          onClick={() =>
            startFeature(async () => {
              const res = await toggleFeatured(legendId);
              if (res.ok && res.data) {
                setFeatured(res.data.featured);
                toast.success(res.data.featured ? "Featured on the home page" : "Removed from featured");
              } else if (!res.ok) toast.error(res.error);
            })
          }
        >
          <Star className={cn(isFeatured && "fill-current text-lime")} /> {isFeatured ? "Featured" : "Feature"}
        </Button>
      )}
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="hover:border-danger hover:text-danger">
            <Trash /> Delete
          </Button>
        </DialogTrigger>
        <DialogContent
          title={`Delete ${name}?`}
          description="This removes the legend, its images and all of its comments. It can't be undone."
        >
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              disabled={deleting}
              onClick={() =>
                startDelete(async () => {
                  const res = await deleteLegend(legendId);
                  if (res && !res.ok) toast.error(res.error);
                })
              }
            >
              {deleting && <LoaderCircle className="animate-spin" />} Delete forever
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
