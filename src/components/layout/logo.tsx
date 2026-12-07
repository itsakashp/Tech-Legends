import { cn } from "@/lib/cn";

/** "TL" monogram drawn as circuit traces. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="tl-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#945dd6" />
          <stop offset="1" stopColor="#13adc7" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="9" fill="none" stroke="url(#tl-g)" strokeWidth="1.6" opacity=".9" />
      <path
        d="M8 9.5h10M13 9.5v13.5M19.5 13.5v9.5h6"
        fill="none"
        stroke="url(#tl-g)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="9.5" r="1.9" fill="#b8f97a" />
      <circle cx="19.5" cy="13.5" r="1.9" fill="#b8f97a" />
      <circle cx="25.5" cy="23" r="1.9" fill="#b8f97a" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-display text-[17px] font-semibold tracking-tight", className)}>
      <LogoMark />
      <span>
        Tech <span className="text-gradient">Legends</span>
      </span>
    </span>
  );
}
