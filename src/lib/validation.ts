import { z } from "zod";
import { FIELDS, LIMITS, REPORT_REASONS, type ReportReason } from "@/lib/constants";
import { MAX_SOURCES, parseSource } from "@/lib/sources";
import { passwordScore } from "@/lib/auth/password-score";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker (YYYY-MM-DD)")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Not a valid date")
  .refine((v) => Date.parse(v) <= Date.now(), "Date can't be in the future")
  .refine((v) => Number(v.slice(0, 4)) >= 1000, "Year looks too early");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .optional()
    .transform((v) => v || undefined);

export const imageRefSchema = z.object({
  url: z.string().min(1).max(500),
  filename: z.string().min(1).max(200),
  token: z.string().max(200).optional(),
  /** Server receipt for a credit added by the Wikidata photo import. */
  creditToken: z.string().max(200).optional(),
  /** Photo credit, e.g. "Jane Doe · CC BY 4.0". Only admins can set it. */
  credit: optionalText(120),
  creditUrl: z
    .union([z.url({ protocol: /^https$/, message: "Use a full https:// link" }), z.literal("")])
    .optional()
    .transform((v) => v || undefined),
});

export const legendSchema = z
  .object({
    name: z.string().trim().min(2, "Name is too short").max(60, "Keep the name under 60 characters"),
    born: isoDate,
    died: z.union([isoDate, z.literal("")]).optional().transform((v) => v || undefined),
    POB: z.string().trim().min(2, "Where were they born?").max(100),
    knownFor: optionalText(LIMITS.knownForChars),
    fields: z.array(z.enum(FIELDS)).max(4, "Pick up to 4 fields").default([]),
    about: z
      .string()
      .trim()
      .min(40, "Tell us a bit more (at least 40 characters)")
      .max(LIMITS.aboutChars, `Keep it under ${LIMITS.aboutChars} characters`),
    quote: optionalText(LIMITS.quoteChars),
    quoteSource: optionalText(120),
    sourceUrl: z
      .union([z.url({ protocol: /^https$/, message: "Use a full https:// link" }), z.literal("")])
      .optional()
      .transform((v) => v || undefined),
    sources: z
      .array(z.string().trim().max(300, "Keep each source under 300 characters"))
      .transform((list) => [...new Set(list.filter(Boolean))])
      .pipe(
        z
          .array(z.string().refine((line) => parseSource(line) !== null, "Each source needs a full https:// link"))
          .max(MAX_SOURCES, `Up to ${MAX_SOURCES} sources`),
      )
      .default([]),
    images: z.array(imageRefSchema).max(LIMITS.imagesPerLegend, `Up to ${LIMITS.imagesPerLegend} images`).default([]),
    awards: z
      .array(z.string().trim().max(100, "Keep each award under 100 characters"))
      .transform((list) => [...new Set(list.filter(Boolean))])
      .pipe(z.array(z.string()).max(LIMITS.awards, `Up to ${LIMITS.awards} awards`))
      .default([]),
    wikidataId: z
      .union([z.string().regex(/^Q[1-9]\d{0,11}$/, "Not a Wikidata item id"), z.literal("")])
      .optional()
      .transform((v) => v || undefined),
  })
  .refine((v) => !v.died || v.died > v.born, { path: ["died"], message: "Must be after the birth date" });

export type LegendInput = z.input<typeof legendSchema>;

export const commentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Write something first")
    .max(LIMITS.commentChars, `Keep it under ${LIMITS.commentChars} characters`),
});

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(24, "At most 24 characters")
  .regex(/^[a-zA-Z0-9_.-]+$/, "Letters, numbers, dots, dashes and underscores only");

export const newPasswordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .max(128, "At most 128 characters")
  .refine((p) => passwordScore(p) >= 2, "Too easy to guess: mix in length, cases, numbers or symbols");

export const registerSchema = z.object({
  username: usernameSchema,
  email: z.email("Enter a valid email").trim().toLowerCase().max(120),
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email").max(120),
  password: z.string().min(1, "Enter your password").max(128),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email").max(120),
});

export const resetPasswordSchema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export const citationFlagSchema = z.object({
  claim: z.string().trim().min(10, "Paste the sentence that needs a source").max(300, "Keep it under 300 characters"),
  note: z.string().trim().max(280, "Keep the note under 280 characters").default(""),
});

export const profileSchema = z.object({
  bio: z.string().trim().max(280, "Keep your bio under 280 characters"),
});

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password").max(128),
    next: newPasswordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS.map((r) => r.id) as [ReportReason, ...ReportReason[]], { message: "Choose a reason" }),
  note: z.string().trim().max(300, "Keep it under 300 characters").default(""),
});
