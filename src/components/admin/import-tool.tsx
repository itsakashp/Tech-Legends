"use client";

import { Check, CircleX, FileUp, Image as ImageIcon, LoaderCircle, Upload } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { importLegend, previewImport, type PreviewRow } from "@/actions/import";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { IMPORT_EXAMPLE, MAX_IMPORT } from "@/lib/import";

type RowState = PreviewRow & { result?: { ok: boolean; message: string; slug?: string }; working?: boolean };

const STATUS: Record<PreviewRow["status"], { label: string; className: string }> = {
  ready: { label: "Ready", className: "border-lime/40 text-lime" },
  exists: { label: "Exists", className: "border-line text-muted" },
  invalid: { label: "Invalid", className: "border-danger/50 text-danger" },
};

export function ImportTool() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<RowState[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewing, startPreview] = useTransition();
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const ready = rows?.filter((r) => r.status === "ready" && !r.result) ?? [];
  const done = rows?.filter((r) => r.result?.ok).length ?? 0;

  function preview(source = text) {
    setError(null);
    startPreview(async () => {
      const res = await previewImport(source);
      if ("error" in res) {
        setRows(null);
        setError(res.error);
      } else {
        setRows(res.rows);
      }
    });
  }

  async function runImport() {
    if (!rows) return;
    setImporting(true);
    for (const row of ready) {
      setRows((all) => all!.map((r) => (r.index === row.index ? { ...r, working: true } : r)));
      const res = await importLegend(row.item).catch((e: Error) => ({ ok: false as const, error: e.message }));
      setRows((all) =>
        all!.map((r) =>
          r.index === row.index
            ? {
                ...r,
                working: false,
                result: res.ok
                  ? { ok: true, slug: res.slug, message: res.warning ?? "Imported" }
                  : { ok: false, message: res.error },
              }
            : r,
        ),
      );
    }
    setImporting(false);
    toast.success("Import finished");
  }

  return (
    <div className="space-y-6">
      <div className="glass rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Legends JSON</h2>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setText(IMPORT_EXAMPLE)}>
              Insert example
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
              <FileUp /> Load .json file
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const content = await file.text();
                setText(content);
                preview(content);
              }}
            />
          </div>
        </div>
        <p className="mt-2 text-sm text-muted">
          An array of up to {MAX_IMPORT} legends. Each needs name, born (YYYY-MM-DD), POB and about; died, knownFor,
          fields, quote, quoteSource, sourceUrl and portrait are optional. A portrait is a Wikimedia Commons file name;
          the photo credit is filled in from Commons unless you set <code className="font-mono">portrait.credit</code>.
        </p>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          rows={12}
          placeholder={IMPORT_EXAMPLE}
          className="mt-4 font-mono text-[13px] leading-relaxed"
          aria-label="Legends JSON"
        />
        {error && (
          <p role="alert" className="mt-3 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mt-4 flex justify-end">
          <Button type="button" onClick={() => preview()} disabled={!text.trim() || previewing || importing}>
            {previewing && <LoaderCircle className="animate-spin" />} Check and preview
          </Button>
        </div>
      </div>

      {rows && (
        <div className="glass rounded-[28px] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold">Preview</h2>
              <p className="text-sm text-muted">
                {rows.filter((r) => r.status === "ready").length} ready · {rows.filter((r) => r.status === "exists").length}{" "}
                already exist · {rows.filter((r) => r.status === "invalid").length} invalid
                {done > 0 && ` · ${done} imported`}
              </p>
            </div>
            <Button type="button" onClick={runImport} disabled={importing || ready.length === 0}>
              {importing ? <LoaderCircle className="animate-spin" /> : <Upload />}
              {importing ? "Importing…" : `Import ${ready.length} legend${ready.length === 1 ? "" : "s"}`}
            </Button>
          </div>
          <ul className="mt-5 divide-y divide-line">
            {rows.map((r) => (
              <li key={r.index} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4">
                <span className="w-8 shrink-0 font-mono text-xs text-muted">#{r.index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {r.result?.ok && r.result.slug ? (
                      <Link href={`/legends/${r.result.slug}`} className="underline-offset-4 hover:underline">
                        {r.name}
                      </Link>
                    ) : (
                      r.name
                    )}
                    {r.born && <span className="font-mono text-xs text-muted">b. {r.born.slice(0, 4)}</span>}
                    {r.hasPortrait && <ImageIcon className="size-3.5 text-muted" aria-label="Has portrait" />}
                  </p>
                  {[...r.messages, ...(r.result ? [r.result.message] : [])].map((m, i) => (
                    <p key={i} className={cn("text-sm", r.result && !r.result.ok ? "text-danger" : "text-muted")}>
                      {m}
                    </p>
                  ))}
                </div>
                <span className="shrink-0">
                  {r.working ? (
                    <LoaderCircle className="size-4 animate-spin text-muted" />
                  ) : r.result ? (
                    r.result.ok ? (
                      <Check className="size-4 text-lime" aria-label="Imported" />
                    ) : (
                      <CircleX className="size-4 text-danger" aria-label="Failed" />
                    )
                  ) : (
                    <span className={cn("rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase", STATUS[r.status].className)}>
                      {STATUS[r.status].label}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
