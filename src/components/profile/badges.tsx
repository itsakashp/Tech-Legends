import { ArrowBigUp, BadgeCheck, MessageCircle, PencilLine, Puzzle, ShieldCheck, Sparkles, Trophy, Waypoints, type LucideIcon } from "lucide-react";
import type { BadgeIcon, BadgeProgress } from "@/lib/badges";
import { cn } from "@/lib/cn";

const ICONS: Record<BadgeIcon, LucideIcon> = {
  sparkles: Sparkles,
  trophy: Trophy,
  pencil: PencilLine,
  check: BadgeCheck,
  shield: ShieldCheck,
  waypoints: Waypoints,
  message: MessageCircle,
  upvote: ArrowBigUp,
  puzzle: Puzzle,
};

export function BadgeMark({ icon, earned = true, size = "md" }: { icon: BadgeIcon; earned?: boolean; size?: "sm" | "md" }) {
  const Icon = ICONS[icon];
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-2xl",
        size === "sm" ? "size-7 rounded-lg" : "size-12",
        earned ? "bg-[linear-gradient(135deg,var(--violet),var(--cyan))] text-white shadow-[0_8px_24px_-10px_var(--glow)]" : "bg-surface-2 text-muted",
      )}
    >
      <Icon className={size === "sm" ? "size-4" : "size-6"} />
    </span>
  );
}

/** Every badge: earned ones in colour, the rest greyed out with progress. */
export function BadgeGrid({ badges }: { badges: BadgeProgress[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {badges.map((b) => (
        <li key={b.id} className={cn("glass flex items-center gap-3 rounded-3xl p-4", !b.earned && "opacity-70")}>
          <BadgeMark icon={b.icon} earned={b.earned} />
          <div className="min-w-0 flex-1">
            <p className="font-medium leading-tight">{b.label}</p>
            <p className="mt-0.5 text-xs text-muted">{b.description}</p>
            {!b.earned && b.goal > 1 && (
              <div className="mt-2 flex items-center gap-2" aria-label={`${b.current} of ${b.goal}`}>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-violet" style={{ width: `${(b.current / b.goal) * 100}%` }} />
                </span>
                <span className="font-mono text-[11px] text-muted">
                  {b.current}/{b.goal}
                </span>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
