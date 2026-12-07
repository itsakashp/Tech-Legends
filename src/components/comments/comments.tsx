"use client";

import { LoaderCircle, MessageCircle, Pencil, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addComment, deleteComment, editComment } from "@/actions/comments";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { LIMITS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import type { CommentData } from "@/lib/types";

export function Comments({
  legendId,
  initial,
  viewer,
  loginHref,
}: {
  legendId: string;
  initial: CommentData[];
  viewer: string | null;
  loginHref: string;
}) {
  const [comments, setComments] = useState(initial);
  const [text, setText] = useState("");
  const [posting, startPosting] = useTransition();

  function submit() {
    const value = text.trim();
    if (!value) return;
    const temp: CommentData = {
      id: `temp-${Date.now()}`,
      text: value,
      createdAt: new Date().toISOString(),
      editedAt: null,
      author: viewer ? { username: viewer } : null,
      canModify: false,
    };
    setComments((c) => [temp, ...c]);
    setText("");
    startPosting(async () => {
      const res = await addComment(legendId, value);
      if (res.ok && res.data) {
        setComments((c) => c.map((x) => (x.id === temp.id ? res.data! : x)));
      } else {
        setComments((c) => c.filter((x) => x.id !== temp.id));
        setText(value);
        if (!res.ok) toast.error(res.error);
      }
    });
  }

  return (
    <section aria-labelledby="comments-heading" className="space-y-6">
      <h2 id="comments-heading" className="flex items-center gap-3 font-display text-2xl font-semibold">
        <MessageCircle className="size-6 text-violet" /> Discussion
        <span className="rounded-full bg-surface-2 px-2.5 py-0.5 font-mono text-sm text-muted">{comments.length}</span>
      </h2>

      {viewer ? (
        <form
          className="glass rounded-[24px] p-3 focus-within:border-violet/50"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="flex gap-3">
            <Avatar name={viewer} size={40} className="mt-1" />
            <label className="flex-1">
              <span className="sr-only">Add a comment</span>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
                }}
                placeholder="Why does this legend matter to you?"
                maxLength={LIMITS.commentChars}
                rows={2}
                className="min-h-14 resize-none border-0 bg-transparent px-1 shadow-none focus:shadow-none"
              />
            </label>
          </div>
          <div className="mt-2 flex items-center justify-end gap-3">
            <span className="font-mono text-xs text-muted">
              {text.length}/{LIMITS.commentChars}
            </span>
            <Button type="submit" size="sm" disabled={posting || !text.trim()}>
              {posting && <LoaderCircle className="animate-spin" />} Post
            </Button>
          </div>
        </form>
      ) : (
        <div className="glass flex flex-col items-start justify-between gap-3 rounded-[24px] p-5 sm:flex-row sm:items-center">
          <p className="text-muted">Join the conversation about this legend.</p>
          <Button asChild size="sm">
            <Link href={loginHref}>Sign in to comment</Link>
          </Button>
        </div>
      )}

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {comments.map((c) => (
            <motion.li
              key={c.id}
              layout
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: c.id.startsWith("temp-") ? 0.6 : 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: -30, height: 0, marginTop: 0 }}
              transition={{ duration: 0.3 }}
            >
              <CommentItem
                comment={c}
                onChange={(patch) => setComments((all) => all.map((x) => (x.id === c.id ? { ...x, ...patch } : x)))}
                onRemove={() => setComments((all) => all.filter((x) => x.id !== c.id))}
              />
            </motion.li>
          ))}
        </AnimatePresence>
        {comments.length === 0 && (
          <li className="rounded-[24px] border border-dashed border-line px-6 py-10 text-center text-muted">
            No comments yet. Be the first to share why they inspire you.
          </li>
        )}
      </ul>
    </section>
  );
}

function CommentItem({
  comment,
  onChange,
  onRemove,
}: {
  comment: CommentData;
  onChange: (patch: Partial<CommentData>) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const [pending, startTransition] = useTransition();
  const name = comment.author?.username ?? "former member";

  return (
    <article className="glass rounded-[24px] p-4 sm:p-5">
      <header className="flex items-center gap-3">
        <Avatar name={name} size={36} />
        <div className="min-w-0 flex-1">
          {comment.author ? (
            <Link href={`/u/${comment.author.username}`} className="font-medium hover:underline">
              @{comment.author.username}
            </Link>
          ) : (
            <span className="font-medium text-muted">Former member</span>
          )}
          <p className="text-xs text-muted">
            <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
            {comment.editedAt && " · edited"}
          </p>
        </div>
        {comment.canModify && !editing && (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
              aria-label="Edit comment"
            >
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await deleteComment(comment.id);
                  if (res.ok) onRemove();
                  else toast.error(res.error);
                })
              }
              className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-danger/10 hover:text-danger"
              aria-label="Delete comment"
            >
              {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Trash className="size-4" />}
            </button>
          </div>
        )}
      </header>
      {editing ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await editComment(comment.id, draft);
              if (res.ok && res.data) {
                onChange({ text: res.data.text, editedAt: res.data.editedAt });
                setEditing(false);
              } else if (!res.ok) toast.error(res.error);
            });
          }}
        >
          <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={LIMITS.commentChars} rows={3} autoFocus />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending || !draft.trim()}>
              Save
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-3 whitespace-pre-wrap break-words leading-relaxed text-fg/90">{comment.text}</p>
      )}
    </article>
  );
}
