"use client";

import { ArrowDown, ArrowUp, LoaderCircle, Save, Trash, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteCollection, saveCollection, type CollectionFormState } from "@/actions/collections";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { COLLECTION_LIMITS } from "@/lib/collections";
import { slugify } from "@/lib/slug";
import type { SearchEntry } from "@/lib/types";

export type EditorItem = { slug: string; name: string; note: string };
export type EditorValues = { id?: string; title: string; slug: string; description: string; items: EditorItem[] };

const initial: CollectionFormState = { ok: true };

export function CollectionEditor({ defaults }: { defaults: EditorValues }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveCollection, initial);
  const [title, setTitle] = useState(defaults.title);
  const [slug, setSlug] = useState(defaults.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(defaults.id));
  const [description, setDescription] = useState(defaults.description);
  const [items, setItems] = useState(defaults.items);
  const [index, setIndex] = useState<SearchEntry[]>([]);
  const [query, setQuery] = useState("");
  const [deleting, startDelete] = useTransition();
  const errors = state.ok ? undefined : state.fieldErrors;

  useEffect(() => {
    fetch("/api/search")
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => toast.error("Couldn't load the list of legends."));
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return index.filter((e) => !items.some((i) => i.slug === e.slug) && e.name.toLowerCase().includes(q)).slice(0, 6);
  }, [index, items, query]);

  const move = (from: number, to: number) =>
    setItems((list) => {
      if (to < 0 || to >= list.length) return list;
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });

  return (
    <form action={action} className="space-y-6">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      <input type="hidden" name="items" value={JSON.stringify(items.map(({ slug: s, note }) => ({ slug: s, note })))} />
      {!state.ok && (
        <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {state.error}
        </p>
      )}

      <fieldset className="glass min-w-0 space-y-5 rounded-[28px] p-5 sm:p-7">
        <legend className="sr-only">Details</legend>
        <Field label="Title" htmlFor="title" error={errors?.title} counter={{ value: title.length, max: COLLECTION_LIMITS.title }}>
          <Input
            id="title"
            name="title"
            value={title}
            maxLength={COLLECTION_LIMITS.title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            placeholder="e.g. Women in computing"
            required
          />
        </Field>
        <Field label="Address" htmlFor="slug" error={errors?.slug} hint={`techlegends…/collections/${slug || "…"}`}>
          <Input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
            required
          />
        </Field>
        <Field
          label="Description"
          htmlFor="description"
          optional
          error={errors?.description}
          counter={{ value: description.length, max: COLLECTION_LIMITS.description }}
        >
          <Textarea
            id="description"
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={COLLECTION_LIMITS.description}
            rows={3}
            className="min-h-24"
          />
        </Field>
      </fieldset>

      <fieldset className="glass min-w-0 space-y-4 rounded-[28px] p-5 sm:p-7">
        <legend className="sr-only">Legends</legend>
        <div>
          <h2 className="font-display text-xl font-semibold">Legends ({items.length})</h2>
          <p className="mt-1 text-sm text-muted">In display order. A short note says why each one is here, e.g. “1983 · Unix”.</p>
        </div>
        <div className="relative">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Add a legend: start typing a name" aria-label="Add a legend" />
          {matches.length > 0 && (
            <ul className="glass absolute inset-x-0 top-14 z-20 overflow-hidden rounded-2xl !bg-glass-strong shadow-xl">
              {matches.map((m) => (
                <li key={m.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      setItems((list) => [...list, { slug: m.slug, name: m.name, note: "" }]);
                      setQuery("");
                    }}
                    className="flex w-full justify-between px-4 py-2.5 text-left text-sm hover:bg-surface-2"
                  >
                    <span className="font-medium">{m.name}</span>
                    {m.year && <span className="font-mono text-xs text-muted">{m.year}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {errors?.items && <p className="text-sm text-danger">{errors.items[0]}</p>}
        <ol className="space-y-2">
          {items.map((item, i) => (
            <li key={item.slug} className="flex flex-wrap items-center gap-2 rounded-2xl border border-line p-2 pl-4 sm:flex-nowrap">
              <span className="w-6 font-mono text-xs text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-medium sm:w-48 sm:flex-none">{item.name}</span>
              <Input
                value={item.note}
                onChange={(e) => setItems((list) => list.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                maxLength={COLLECTION_LIMITS.note}
                placeholder="Note (optional)"
                aria-label={`Note for ${item.name}`}
                className="h-10 min-w-0 flex-1 basis-full sm:basis-auto"
              />
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 disabled:opacity-30" aria-label={`Move ${item.name} up`}>
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 disabled:opacity-30" aria-label={`Move ${item.name} down`}>
                  <ArrowDown className="size-4" />
                </button>
                <button type="button" onClick={() => setItems((list) => list.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger" aria-label={`Remove ${item.name}`}>
                  <X className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {defaults.id ? (
          <Button
            type="button"
            variant="ghost"
            disabled={deleting}
            onClick={() => {
              if (!window.confirm(`Delete “${defaults.title}”? This can't be undone.`)) return;
              startDelete(async () => {
                const res = await deleteCollection(defaults.id!);
                if (res.ok) {
                  toast.success(res.message ?? "Deleted");
                  router.push("/admin/collections");
                } else toast.error(res.error);
              });
            }}
          >
            {deleting ? <LoaderCircle className="animate-spin" /> : <Trash />} Delete collection
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Save />} {defaults.id ? "Save changes" : "Create collection"}
        </Button>
      </div>
    </form>
  );
}
