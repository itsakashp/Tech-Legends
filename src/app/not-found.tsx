import { ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[85svh] max-w-3xl flex-col items-center justify-center px-5 pt-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-lime">Error 404 · segmentation fault</p>
      <div className="relative mt-6 select-none font-display text-[clamp(6rem,26vw,13rem)] font-bold leading-none" aria-hidden>
        <span className="text-gradient">404</span>
        <span className="absolute inset-0 animate-glitch-1 text-cyan opacity-70 mix-blend-screen">404</span>
        <span className="absolute inset-0 animate-glitch-2 text-violet opacity-70 mix-blend-screen">404</span>
      </div>
      <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">Legend not found</h1>
      <p className="mt-3 max-w-md text-muted">
        This page dereferenced a null pointer. Maybe the legend moved, or maybe they haven&apos;t been added yet.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/legends">
            <Search /> Explore legends
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/">
            <ArrowLeft /> Back home
          </Link>
        </Button>
      </div>
    </section>
  );
}
