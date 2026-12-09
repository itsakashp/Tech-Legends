"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";

type Theme = "auto" | "light" | "dark";

const THEME_LABELS: Record<Theme, string> = { auto: "Reader's setting", light: "Light", dark: "Dark" };

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success(`${label} copied`);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-sm text-muted transition hover:text-fg"
    >
      {copied ? <Check className="size-4 text-lime" /> : <Copy className="size-4" />} Copy
    </button>
  );
}

/** Options, a live preview and the copy-paste snippet for the "Born today" widget. */
export function EmbedBuilder({ site }: { site: string }) {
  const [theme, setTheme] = useState<Theme>("auto");
  const [limit, setLimit] = useState(3);
  const src = `${site}/embed/born-today?theme=${theme}&limit=${limit}`;
  const height = 120 + limit * 58;
  const snippet = `<iframe src="${src}" title="Born on this day · Tech Legends" width="360" height="${height}" style="border:0;max-width:100%" loading="lazy"></iframe>`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-6">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Theme</legend>
            <div className="inline-flex rounded-full border border-line p-1">
              {(["auto", "light", "dark"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={theme === t}
                  onClick={() => setTheme(t)}
                  className={cn("rounded-full px-4 py-1.5 text-sm transition", theme === t ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}
                >
                  {THEME_LABELS[t]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Legends shown</legend>
            <div className="inline-flex rounded-full border border-line p-1">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={limit === n}
                  onClick={() => setLimit(n)}
                  className={cn("size-8 rounded-full text-sm transition", limit === n ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm font-medium">Paste this into your site</p>
            <CopyButton text={snippet} label="Snippet" />
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-2xl border border-line bg-surface-2/60 p-4 font-mono text-xs leading-relaxed">
            {snippet}
          </pre>
          <p className="mt-2 text-xs text-muted">
            It shows the legends born on your visitor&apos;s date, links back here, and needs no account or script tag.
          </p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Preview</p>
        <iframe key={src} src={src} title="Widget preview" width="360" height={height} className="max-w-full rounded-[18px]" />
      </div>
    </div>
  );
}

export { CopyButton };
