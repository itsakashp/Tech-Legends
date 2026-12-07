"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[80svh] max-w-2xl flex-col items-center justify-center px-5 pt-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-lime">Kernel panic</p>
      <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Something went wrong</h1>
      <p className="mt-4 text-muted">
        An unexpected error interrupted this page. It&apos;s not you, it&apos;s us. Try again in a moment.
      </p>
      {error.digest && <p className="mt-3 font-mono text-xs text-muted">Reference: {error.digest}</p>}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={reset}>
          <RotateCcw /> Try again
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </section>
  );
}
