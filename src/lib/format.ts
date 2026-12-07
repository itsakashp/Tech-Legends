export const yearOf = (iso: string | null | undefined) => (iso ? new Date(iso).getUTCFullYear() : null);

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso),
  );
}

/** "1912 – 1954" or "b. 1969". */
export function lifespanLabel(born: string | null, died: string | null): string {
  const b = yearOf(born);
  const d = yearOf(died);
  if (b && d) return `${b} – ${d}`;
  if (b) return `b. ${b}`;
  return "";
}

/** Age at death, or current age. */
export function ageLabel(born: string | null, died: string | null, now = new Date()): string | null {
  if (!born) return null;
  const start = new Date(born);
  const end = died ? new Date(died) : now;
  let age = end.getUTCFullYear() - start.getUTCFullYear();
  const beforeBirthday =
    end.getUTCMonth() < start.getUTCMonth() ||
    (end.getUTCMonth() === start.getUTCMonth() && end.getUTCDate() < start.getUTCDate());
  if (beforeBirthday) age--;
  if (age < 0 || age > 130) return null;
  return died ? `Lived ${age} years` : `${age} years old`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((now - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return rtf.format(-Math.floor(seconds / size), unit);
  }
  return "just now";
}

export function excerpt(text: string, max = 180): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[,.;:\s]+$/, "")}…`;
}

export function initials(name: string): string {
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/** Stable hue per string, for gradient avatars. */
export function hueFor(text: string): number {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

export const compactNumber = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n);
