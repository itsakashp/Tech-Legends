/** Rules for curated collections, shared by the admin editor, the server actions and the seed script. */
import { z } from "zod";
import { RESERVED_SLUGS } from "@/lib/slug";

export const COLLECTION_LIMITS = { title: 80, description: 400, note: 80, items: 60 } as const;

export const collectionSchema = z.object({
  title: z.string().trim().min(3, "Give it a title").max(COLLECTION_LIMITS.title, `Keep the title under ${COLLECTION_LIMITS.title} characters`),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "At least 3 characters")
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and single dashes")
    .refine((s) => !RESERVED_SLUGS.has(s), "That address is reserved"),
  description: z.string().trim().max(COLLECTION_LIMITS.description, `Keep it under ${COLLECTION_LIMITS.description} characters`).default(""),
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        note: z.string().trim().max(COLLECTION_LIMITS.note, `Notes must be under ${COLLECTION_LIMITS.note} characters`).default(""),
      }),
    )
    .min(2, "Add at least two legends")
    .max(COLLECTION_LIMITS.items, `Up to ${COLLECTION_LIMITS.items} legends`)
    .refine((items) => new Set(items.map((i) => i.slug)).size === items.length, "Each legend can only appear once"),
});

export type CollectionInput = z.input<typeof collectionSchema>;
