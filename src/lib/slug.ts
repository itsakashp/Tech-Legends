export const RESERVED_SLUGS = new Set(["new", "edit", "search"]);

export function slugify(input: string): string {
  const base = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return base || "legend";
}

/** Returns `base`, or `base-2`, `base-3`… — the first candidate `isTaken` rejects. */
export async function uniqueSlug(name: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  const base = slugify(name);
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    if (RESERVED_SLUGS.has(candidate)) continue;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new Error("Could not generate a unique slug");
}
