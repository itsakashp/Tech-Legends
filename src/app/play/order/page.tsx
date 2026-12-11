import { ArrowDownUp } from "lucide-react";
import type { Metadata } from "next";
import { GamesNav } from "@/components/game/game-parts";
import { OrderGame } from "@/components/game/order-game";
import { Reveal } from "@/components/motion/primitives";
import { ORDER_SIZE } from "@/lib/games";

export const metadata: Metadata = {
  title: "Birth order",
  description: `Put ${ORDER_SIZE} tech legends in the order they were born. A new set every day.`,
  alternates: { canonical: "/play/order" },
};

export default function OrderPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
      <Reveal>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-lime">
          <ArrowDownUp className="size-4" /> Daily game
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-none">
          Birth <span className="text-gradient">order</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted">
          Drag the {ORDER_SIZE} legends (or use the arrows) so the earliest born is at the top. One try a day.
        </p>
        <div className="mt-6">
          <GamesNav current="order" />
        </div>
      </Reveal>
      <div className="mt-10">
        <OrderGame />
      </div>
    </section>
  );
}
