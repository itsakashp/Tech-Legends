"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db";
import { commonsPageUrl, fetchCommonsPortrait } from "@/lib/images/commons";
import { storeImage, UploadError } from "@/lib/images/storage";
import { parseImportItem, parseImportText } from "@/lib/import";
import { uniqueSlug } from "@/lib/slug";
import { Legend } from "@/models/Legend";

export type PreviewRow = {
  index: number;
  name: string;
  status: "ready" | "exists" | "invalid";
  messages: string[];
  born?: string;
  hasPortrait: boolean;
  item?: unknown;
};

async function requireAdmin() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

const existsByName = (name: string) =>
  Legend.exists({ name }).collation({ locale: "en", strength: 2 });

/** Validates pasted JSON and checks which legends already exist. Writes nothing. */
export async function previewImport(text: string): Promise<{ error: string } | { rows: PreviewRow[] }> {
  if (!(await requireAdmin())) return { error: "Only admins can import legends." };
  if (text.length > 2_000_000) return { error: "That file is too large (2 MB maximum)." };
  const parsed = parseImportText(text);
  if ("error" in parsed) return parsed;
  await dbConnect();
  const raw = JSON.parse(text) as unknown[] | { legends: unknown[] };
  const items = Array.isArray(raw) ? raw : raw.legends;

  const rows = await Promise.all(
    parsed.rows.map(async (row): Promise<PreviewRow> => {
      if (!row.ok) return { index: row.index, name: row.name, status: "invalid", messages: row.errors, hasPortrait: false };
      const exists = await existsByName(row.legend.name);
      return {
        index: row.index,
        name: row.legend.name,
        status: exists ? "exists" : "ready",
        messages: exists ? ["Already on Tech Legends, will be skipped"] : [],
        born: row.legend.born,
        hasPortrait: Boolean(row.legend.portrait),
        item: exists ? undefined : items[row.index],
      };
    }),
  );
  return { rows };
}

/** Creates a single legend (the client calls this once per row, so long imports never time out). */
export async function importLegend(item: unknown): Promise<{ ok: true; slug: string; warning?: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only admins can import legends." };
  const row = parseImportItem(item);
  if (!row.ok) return { ok: false, error: row.errors.join("; ") };
  const input = row.legend;

  await dbConnect();
  if (await existsByName(input.name)) return { ok: false, error: "Already exists" };

  const images: { url: string; filename: string; credit?: string; creditUrl?: string }[] = [];
  let warning: string | undefined;
  if (input.portrait) {
    try {
      const photo = await fetchCommonsPortrait(input.portrait.commonsFile);
      const stored = await storeImage(new File([photo.bytes as BlobPart], `portrait.${photo.ext}`, { type: photo.mime }));
      images.push({
        ...stored,
        credit: input.portrait.credit || photo.credit,
        creditUrl: photo.pageUrl || commonsPageUrl(input.portrait.commonsFile),
      });
    } catch (err) {
      // The legend is still created; the portrait can be added later from the edit page.
      warning = `Portrait skipped: ${err instanceof UploadError || err instanceof Error ? err.message : "download failed"}`;
    }
  }

  const slug = await uniqueSlug(input.name, async (s) => Boolean(await Legend.exists({ slug: s })));
  await Legend.create({
    name: input.name,
    slug,
    born: new Date(`${input.born}T00:00:00Z`),
    DOB: input.born,
    ...(input.died ? { died: new Date(`${input.died}T00:00:00Z`) } : {}),
    POB: input.POB,
    knownFor: input.knownFor,
    fields: input.fields,
    about: input.about,
    quote: input.quote,
    quoteSource: input.quoteSource,
    sourceUrl: input.sourceUrl,
    images,
    author: admin.id,
    comments: [],
  });
  revalidatePath("/", "layout");
  return { ok: true, slug, ...(warning ? { warning } : {}) };
}
