"use client";

import { LoaderCircle, Save, Send } from "lucide-react";
import { useActionState, useState, type ChangeEvent, type ReactNode } from "react";
import { saveLegend, type LegendFormState } from "@/actions/legends";
import { suggestEdit } from "@/actions/revisions";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Textarea } from "@/components/ui/field";
import { FIELDS, LIMITS } from "@/lib/constants";
import { SUMMARY_CHARS } from "@/lib/revisions";
import { excerpt } from "@/lib/format";
import { MAX_SOURCES } from "@/lib/sources";
import type { LegendImage } from "@/lib/types";
import { LegendCard } from "./legend-card";
import { Uploader, type UploadItem } from "./uploader";
import { WikidataFill } from "./wikidata-fill";

export type LegendFormValues = {
  name: string;
  born: string;
  died: string;
  POB: string;
  knownFor: string;
  fields: string[];
  about: string;
  quote: string;
  quoteSource: string;
  sourceUrl: string;
  /** Further sources, one "Title | https://…" per line. */
  sources: string;
  /** One award per line. */
  awards: string;
  wikidataId: string;
  images: LegendImage[];
};

export const EMPTY_LEGEND: LegendFormValues = {
  name: "",
  born: "",
  died: "",
  POB: "",
  knownFor: "",
  fields: [],
  about: "",
  quote: "",
  quoteSource: "",
  sourceUrl: "",
  sources: "",
  awards: "",
  wikidataId: "",
  images: [],
};

const initial: LegendFormState = { ok: true };

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <fieldset className="glass space-y-5 rounded-[28px] p-5 sm:p-7">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {children}
    </fieldset>
  );
}

export function LegendForm({
  id,
  defaults,
  isAdmin = false,
  mode = "edit",
}: {
  id?: string;
  defaults: LegendFormValues;
  isAdmin?: boolean;
  /** "suggest" proposes changes for review instead of saving them; portraits can't be changed. */
  mode?: "edit" | "suggest";
}) {
  const suggesting = mode === "suggest";
  const [state, action, pending] = useActionState(suggesting ? suggestEdit : saveLegend, initial);
  const [v, setV] = useState(defaults);
  const [summary, setSummary] = useState("");
  const [images, setImages] = useState<UploadItem[]>(() =>
    defaults.images.map((img) => ({ key: img.filename, url: img.url, filename: img.filename, credit: img.credit, creditUrl: img.creditUrl })),
  );
  const errors = state.ok ? undefined : state.fieldErrors;
  const uploading = images.some((i) => i.progress !== undefined);
  const set = <K extends keyof LegendFormValues>(key: K) => (value: LegendFormValues[K]) => setV((prev) => ({ ...prev, [key]: value }));
  const bind = (key: Exclude<keyof LegendFormValues, "fields" | "images" | "wikidataId">) => ({
    id: key,
    name: key,
    value: v[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key)(e.target.value),
    "aria-invalid": Boolean(errors?.[key]),
    "aria-describedby": errors?.[key] ? `${key}-error` : undefined,
  });

  const finished = images.filter((i) => i.url && i.progress === undefined);
  const preview = {
    id: "preview",
    slug: "#",
    name: v.name || "Legend name",
    knownFor: v.knownFor || "What are they known for?",
    excerpt: excerpt(v.about, 120),
    born: v.born ? `${v.born}T00:00:00.000Z` : null,
    died: v.died ? `${v.died}T00:00:00.000Z` : null,
    POB: v.POB || "Birthplace",
    fields: v.fields,
    image: finished[0]?.url ?? null,
    favoriteCount: 0,
    commentCount: 0,
    featured: false,
  };
  const previewImage = images[0]?.preview;

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]" noValidate>
      {id && <input type="hidden" name="id" value={id} />}
      <input
        type="hidden"
        name="images"
        value={JSON.stringify(
          finished.map(({ url, filename, token, credit, creditUrl, creditToken }) => ({
            url,
            filename,
            ...(token ? { token } : {}),
            ...(credit ? { credit } : {}),
            ...(creditUrl ? { creditUrl } : {}),
            ...(creditToken ? { creditToken } : {}),
          })),
        )}
      />
      <input type="hidden" name="wikidataId" value={v.wikidataId} />
      {v.fields.map((f) => (
        <input key={f} type="hidden" name="fields" value={f} />
      ))}

      <div className="min-w-0 space-y-6">
        {!state.ok && (
          <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        )}

        {!suggesting && (
          <WikidataFill
            legendId={id}
            values={v}
            imageCount={images.length}
            onApply={(patch, image) => {
              setV((prev) => ({ ...prev, ...patch }));
              if (image) setImages((prev) => [...prev, image].slice(0, LIMITS.imagesPerLegend));
            }}
          />
        )}

        <Section title="Who are they?" description="The essentials that appear on every card.">
          <Field label="Full name" htmlFor="name" error={errors?.name}>
            <Input {...bind("name")} placeholder="e.g. Grace Hopper" maxLength={60} required />
          </Field>
          <Field
            label="Known for"
            htmlFor="knownFor"
            optional
            error={errors?.knownFor}
            counter={{ value: v.knownFor.length, max: LIMITS.knownForChars }}
          >
            <Input {...bind("knownFor")} placeholder="e.g. Pioneered compilers and COBOL" />
          </Field>
          <div>
            <p className="mb-2 text-sm font-medium">
              Fields <span className="font-normal text-muted">(up to 4)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {FIELDS.map((f) => {
                const active = v.fields.includes(f);
                return (
                  <Chip
                    key={f}
                    active={active}
                    onClick={() =>
                      set("fields")(active ? v.fields.filter((x) => x !== f) : v.fields.length < 4 ? [...v.fields, f] : v.fields)
                    }
                  >
                    {f}
                  </Chip>
                );
              })}
            </div>
            {errors?.fields && <p className="mt-2 text-sm text-danger">{errors.fields[0]}</p>}
          </div>
        </Section>

        <Section title="Life" description="Used to place them on the timeline.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Date of birth" htmlFor="born" error={errors?.born}>
              <Input {...bind("born")} type="date" max={new Date().toISOString().slice(0, 10)} required />
            </Field>
            <Field label="Date of death" htmlFor="died" optional error={errors?.died}>
              <Input {...bind("died")} type="date" max={new Date().toISOString().slice(0, 10)} />
            </Field>
          </div>
          <Field label="Place of birth" htmlFor="POB" error={errors?.POB}>
            <Input {...bind("POB")} placeholder="City, Country" maxLength={100} required />
          </Field>
          <Field
            label="Awards and honours"
            htmlFor="awards"
            optional
            error={errors?.awards}
            hint={`One per line, best known first. Up to ${LIMITS.awards}.`}
          >
            <Textarea {...bind("awards")} rows={3} className="min-h-24" placeholder={"Turing Award\nFellow of the Royal Society"} />
          </Field>
        </Section>

        <Section title="Their story" description="Write it in your own words and link your source.">
          <Field label="Biography" htmlFor="about" error={errors?.about} counter={{ value: v.about.length, max: LIMITS.aboutChars }}>
            <Textarea {...bind("about")} rows={9} placeholder="What did they build, and why does it matter? Blank lines start new paragraphs." />
          </Field>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Field label="Famous quote" htmlFor="quote" optional error={errors?.quote} counter={{ value: v.quote.length, max: LIMITS.quoteChars }}>
              <Input {...bind("quote")} placeholder="Only if you're sure they said it" />
            </Field>
            <Field label="Quote source" htmlFor="quoteSource" optional error={errors?.quoteSource}>
              <Input {...bind("quoteSource")} placeholder="Book, talk, year" />
            </Field>
          </div>
          <Field label="Source link" htmlFor="sourceUrl" optional error={errors?.sourceUrl} hint="Wikipedia or another reliable page (https).">
            <Input {...bind("sourceUrl")} type="url" inputMode="url" placeholder="https://en.wikipedia.org/wiki/…" />
          </Field>
          <Field
            label="Further sources"
            htmlFor="sources"
            optional
            error={errors?.sources}
            hint={`One per line as "Title | https://link". Cite them in the biography as [2], [3]… (the source link above is [1]). Up to ${MAX_SOURCES}.`}
          >
            <Textarea
              {...bind("sources")}
              rows={3}
              className="min-h-24"
              placeholder={"Turing's 1936 paper | https://…\nObituary, The Guardian | https://…"}
            />
          </Field>
        </Section>

        {!suggesting && (
          <Section title="Portraits" description="The first image is the cover. Faces are auto-centred when cropped.">
            <Uploader items={images} onChange={setImages} canEditCredits={isAdmin} />
            {errors?.images && <p className="text-sm text-danger">{errors.images[0]}</p>}
          </Section>
        )}

        {(suggesting || id) && (
          <Section
            title={suggesting ? "Your suggestion" : "Edit summary"}
            description={
              suggesting
                ? "The author or an admin reviews it before it goes live. A source helps them say yes."
                : "Shown in the legend's history next to this change."
            }
          >
            <Field
              label={suggesting ? "What did you change, and why?" : "What changed?"}
              htmlFor="summary"
              optional={!suggesting}
              error={errors?.summary}
              counter={{ value: summary.length, max: SUMMARY_CHARS }}
            >
              <Input
                id="summary"
                name="summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                maxLength={SUMMARY_CHARS}
                placeholder={suggesting ? "e.g. Fixed the birth date, per the Britannica entry" : "e.g. Expanded the biography"}
                required={suggesting}
              />
            </Field>
          </Section>
        )}

        <div className="glass sticky bottom-24 z-10 flex items-center justify-between gap-4 rounded-full p-2 pl-5 md:bottom-4">
          <p className="hidden text-sm text-muted sm:block">
            {uploading
              ? "Waiting for uploads to finish…"
              : suggesting
                ? "Nothing changes until it's approved."
                : id
                  ? "Changes go live immediately."
                  : "Your legend will be public."}
          </p>
          <Button type="submit" size="lg" disabled={pending || uploading} className="ml-auto">
            {pending ? <LoaderCircle className="animate-spin" /> : suggesting ? <Send /> : <Save />}
            {suggesting ? "Send suggestion" : id ? "Save changes" : "Publish legend"}
          </Button>
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-muted">Live preview</p>
          <div className="pointer-events-none relative">
            <LegendCard legend={preview} />
            {previewImage && !finished[0] && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview while uploading
              <img src={previewImage} alt="" className="absolute inset-x-0 top-0 aspect-[4/5] w-full rounded-t-[28px] object-cover opacity-80" />
            )}
          </div>
        </div>
      </aside>
    </form>
  );
}
