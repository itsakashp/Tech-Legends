"use client";

import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, Star, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRef, useState, type ComponentProps, type DragEvent } from "react";
import { toast } from "sonner";
import { IMAGE_TYPES, LIMITS } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { withTransform } from "@/lib/images/url";

export type UploadItem = {
  key: string;
  url: string;
  filename: string;
  token?: string;
  preview?: string;
  progress?: number;
  error?: string;
  credit?: string;
  creditUrl?: string;
  /** Server receipt for a credit written by the Commons photo import. */
  creditToken?: string;
};

function upload(file: File, onProgress: (p: number) => void) {
  return new Promise<{ url: string; filename: string; token: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      const body = (() => {
        try {
          return JSON.parse(xhr.responseText);
        } catch {
          return {};
        }
      })();
      if (xhr.status >= 200 && xhr.status < 300) resolve(body);
      else reject(new Error(body.error || "Upload failed"));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    const data = new FormData();
    data.append("file", file);
    xhr.send(data);
  });
}

export function Uploader({
  items,
  onChange,
  canEditCredits = false,
}: {
  items: UploadItem[];
  onChange: (update: (prev: UploadItem[]) => UploadItem[]) => void;
  canEditCredits?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<UploadItem | null>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const room = LIMITS.imagesPerLegend - items.length;
    const files = Array.from(list).slice(0, Math.max(0, room));
    if (list.length > room) toast.error(`Up to ${LIMITS.imagesPerLegend} images per legend.`);
    for (const file of files) {
      if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG and WebP are supported.`);
        continue;
      }
      if (file.size > LIMITS.imageBytes) {
        toast.error(`${file.name} is larger than 5 MB.`);
        continue;
      }
      const key = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      onChange((prev) => [...prev, { key, url: "", filename: "", preview, progress: 0 }]);
      upload(file, (p) => onChange((prev) => prev.map((it) => (it.key === key ? { ...it, progress: p } : it))))
        .then((res) => onChange((prev) => prev.map((it) => (it.key === key ? { ...it, ...res, progress: undefined } : it))))
        .catch((err: Error) => {
          toast.error(`${file.name}: ${err.message}`);
          onChange((prev) => prev.filter((it) => it.key !== key));
          URL.revokeObjectURL(preview);
        });
    }
  }

  function remove(item: UploadItem) {
    onChange((prev) => prev.filter((it) => it.key !== item.key));
    if (item.token) {
      // Discard a fresh upload right away; images already saved on the legend are removed on save.
      void fetch("/api/uploads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: item.url, filename: item.filename, token: item.token }),
      });
    }
    if (item.preview) URL.revokeObjectURL(item.preview);
  }

  function move(index: number, delta: number) {
    onChange((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        disabled={items.length >= LIMITS.imagesPerLegend}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-3 rounded-[24px] border-2 border-dashed px-6 py-10 text-center transition",
          dragging ? "border-lime bg-lime/5" : "border-line hover:border-violet/60 hover:bg-surface-2/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-surface-2 text-violet">
          <ImagePlus className="size-6" />
        </span>
        <span className="font-medium">
          {items.length >= LIMITS.imagesPerLegend ? "Image limit reached" : "Drop portraits here, or tap to choose"}
        </span>
        <span className="text-sm text-muted">
          JPG, PNG or WebP · up to 5 MB each · {items.length}/{LIMITS.imagesPerLegend}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <AnimatePresence initial={false}>
            {items.map((item, i) => (
              <motion.li
                key={item.key}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-surface-2"
              >
                {item.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <img src={item.preview} alt="" className="size-full object-cover" />
                ) : (
                  <Image src={withTransform(item.url, "c_fill,g_face,ar_4:5")} alt="" fill sizes="200px" className="object-cover" />
                )}
                {i === 0 && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] text-white backdrop-blur">
                    <Star className="size-3 fill-current text-lime" /> Cover
                  </span>
                )}
                {item.credit && (
                  <span
                    title={item.credit}
                    className="absolute right-2 top-2 max-w-[70%] truncate rounded-full bg-black/60 px-2 py-1 text-[10px] text-white/90 backdrop-blur"
                  >
                    © {item.credit}
                  </span>
                )}
                {item.progress !== undefined && (
                  <div className="absolute inset-0 grid place-items-center bg-black/50">
                    <LoaderCircle className="size-6 animate-spin text-white" />
                    <div className="absolute inset-x-3 bottom-3 h-1.5 overflow-hidden rounded-full bg-white/20">
                      <div className="bg-brand h-full transition-[width]" style={{ width: `${Math.round(item.progress * 100)}%` }} />
                    </div>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/70 p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <div className="flex gap-1">
                    <IconButton label="Move earlier" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowLeft />
                    </IconButton>
                    <IconButton label="Move later" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                      <ArrowRight />
                    </IconButton>
                    {canEditCredits && item.progress === undefined && (
                      <IconButton label="Edit photo credit" onClick={() => setEditing(item)}>
                        <span className="text-[13px] font-semibold leading-none">©</span>
                      </IconButton>
                    )}
                  </div>
                  <IconButton label="Remove image" onClick={() => remove(item)} disabled={item.progress !== undefined}>
                    <X />
                  </IconButton>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <CreditDialog
        item={editing}
        onClose={() => setEditing(null)}
        onSave={(credit, creditUrl) => {
          const key = editing?.key;
          onChange((prev) => prev.map((it) => (it.key === key ? { ...it, credit, creditUrl } : it)));
          setEditing(null);
        }}
      />
    </div>
  );
}

/** Admin-only editor for a photo's attribution line and source link. */
function CreditDialog({
  item,
  onClose,
  onSave,
}: {
  item: UploadItem | null;
  onClose: () => void;
  onSave: (credit: string | undefined, creditUrl: string | undefined) => void;
}) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      {item && (
        <DialogContent
          title="Photo credit"
          description="Shown on the portrait, e.g. “Jane Doe · CC BY 4.0”. Link to the photo's source page so readers can see its licence."
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const credit = String(data.get("credit") ?? "").trim();
              const creditUrl = String(data.get("creditUrl") ?? "").trim();
              onSave(credit || undefined, creditUrl || undefined);
            }}
          >
            <Field label="Credit" htmlFor="credit">
              <Input id="credit" name="credit" defaultValue={item.credit} maxLength={120} placeholder="Author · Licence" autoFocus />
            </Field>
            <Field label="Source link" htmlFor="creditUrl" optional hint="https:// link, e.g. the Wikimedia Commons file page.">
              <Input id="creditUrl" name="creditUrl" type="url" defaultValue={item.creditUrl} placeholder="https://commons.wikimedia.org/wiki/File:…" />
            </Field>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Save credit</Button>
            </div>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}

function IconButton({ label, children, ...props }: { label: string } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/30 disabled:opacity-30 [&_svg]:size-4"
      {...props}
    >
      {children}
    </button>
  );
}
