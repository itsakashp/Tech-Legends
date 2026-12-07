import { cn } from "@/lib/cn";
import { hueFor, initials } from "@/lib/format";

export function Avatar({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const hue = hueFor(name);
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-display font-semibold text-white", className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 60) % 360} 75% 45%))`,
        boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.18)",
      }}
    >
      {initials(name) || "?"}
    </span>
  );
}
