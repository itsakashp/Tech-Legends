"use client";

import { ArrowBigUp, EyeOff, Flag, LoaderCircle, MessageCircle, Pencil, Reply, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addComment, deleteComment, editComment, toggleUpvote } from "@/actions/comments";
import { reportComment } from "@/actions/reports";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/field";
import { LIMITS, REPORT_REASONS } from "@/lib/constants";
import { cn } from "@/lib/cn";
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
  /** Thread being replied to, and the comment the reply answers. */
  const [replying, setReplying] = useState<{ thread: string; to: CommentData } | null>(null);

  /** Posts optimistically; returns false if it failed so the caller can keep the text. */
  function post(value: string, parent?: CommentData, onFail?: (value: string) => void) {
    const temp: CommentData = {
      id: `temp-${Date.now()}`,
      text: value,
      createdAt: new Date().toISOString(),
      editedAt: null,
      author: viewer ? { username: viewer } : null,
      canModify: false,
      hidden: false,
      reported: false,
      parentId: parent ? (parent.parentId ?? parent.id) : null,
      upvotes: 0,
      upvoted: false,
    };
    setComments((c) => (parent ? [...c, temp] : [temp, ...c]));
    startPosting(async () => {
      const res = await addComment(legendId, value, parent?.id);
      if (res.ok && res.data) {
        setComments((c) => c.map((x) => (x.id === temp.id ? res.data! : x)));
      } else {
        setComments((c) => c.filter((x) => x.id !== temp.id));
        onFail?.(value);
        if (!res.ok) toast.error(res.error);
      }
    });
  }

  function submit() {
    const value = text.trim();
    if (!value) return;
    setText("");
    post(value, undefined, setText);
  }

  const update = (id: string) => (patch: Partial<CommentData>) =>
    setComments((all) => all.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  // Removing a thread's first comment removes its replies too, as on the server.
  const remove = (id: string) => () => setComments((all) => all.filter((x) => x.id !== id && x.parentId !== id));
  const threads = comments.filter((c) => !c.parentId);
  const repliesTo = (id: string) =>
    comments.filter((c) => c.parentId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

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
          {threads.map((c) => {
            const replies = repliesTo(c.id);
            return (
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
                  signedIn={Boolean(viewer)}
                  onChange={update(c.id)}
                  onRemove={remove(c.id)}
                  onReply={() => setReplying({ thread: c.id, to: c })}
                />
                {(replies.length > 0 || replying?.thread === c.id) && (
                  <ul className="ml-4 mt-2 space-y-2 border-l border-line pl-3 sm:ml-8 sm:pl-5" aria-label={`Replies to ${c.author?.username ?? "a comment"}`}>
                    {replies.map((r) => (
                      <li key={r.id} className={r.id.startsWith("temp-") ? "opacity-60" : undefined}>
                        <CommentItem
                          comment={r}
                          signedIn={Boolean(viewer)}
                          onChange={update(r.id)}
                          onRemove={remove(r.id)}
                          onReply={() => setReplying({ thread: c.id, to: r })}
                          compact
                        />
                      </li>
                    ))}
                    {replying?.thread === c.id && viewer && (
                      <li>
                        <ReplyForm
                          key={replying.to.id}
                          viewer={viewer}
                          to={replying.to}
                          posting={posting}
                          onCancel={() => setReplying(null)}
                          onSubmit={(value, restore) => {
                            setReplying(null);
                            post(value, replying.to, (v) => {
                              setReplying({ thread: c.id, to: replying.to });
                              restore(v);
                            });
                          }}
                        />
                      </li>
                    )}
                  </ul>
                )}
              </motion.li>
            );
          })}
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
  signedIn,
  onChange,
  onRemove,
  onReply,
  compact = false,
}: {
  comment: CommentData;
  signedIn: boolean;
  onChange: (patch: Partial<CommentData>) => void;
  onRemove: () => void;
  onReply: () => void;
  compact?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const [pending, startTransition] = useTransition();
  const [voting, startVoting] = useTransition();
  const name = comment.author?.username ?? "former member";
  const temp = comment.id.startsWith("temp-");

  function vote() {
    const next = !comment.upvoted;
    onChange({ upvoted: next, upvotes: comment.upvotes + (next ? 1 : -1) });
    startVoting(async () => {
      const res = await toggleUpvote(comment.id);
      if (res.ok && res.data) onChange(res.data);
      else {
        onChange({ upvoted: comment.upvoted, upvotes: comment.upvotes });
        if (!res.ok) toast.error(res.error);
      }
    });
  }

  return (
    <article id={`comment-${comment.id}`} className={cn("glass scroll-mt-28", compact ? "rounded-[20px] p-3.5 sm:p-4" : "rounded-[24px] p-4 sm:p-5")}>
      <header className="flex items-center gap-3">
        <Avatar name={name} size={compact ? 30 : 36} />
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
        {!comment.canModify && signedIn && !comment.id.startsWith("temp-") && !comment.hidden && (
          <ReportButton comment={comment} onReported={() => onChange({ reported: true })} />
        )}
      </header>
      {comment.hidden && comment.canModify && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-3 py-1 text-xs text-danger">
          <EyeOff className="size-3.5" /> Hidden from readers while moderators review reports
        </p>
      )}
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
        <p
          className={cn(
            "mt-3 whitespace-pre-wrap break-words leading-relaxed",
            comment.hidden && !comment.canModify ? "italic text-muted" : "text-fg/90",
          )}
        >
          {comment.hidden && !comment.canModify ? "This comment is hidden while moderators review it." : comment.text}
        </p>
      )}
      {!editing && !temp && (
        <footer className="-mb-1 -ml-2 mt-2 flex items-center gap-1">
          <button
            type="button"
            onClick={vote}
            disabled={!signedIn || comment.canModify || voting}
            aria-pressed={comment.upvoted}
            aria-label={comment.upvoted ? "Remove upvote" : "Upvote"}
            title={!signedIn ? "Sign in to upvote" : comment.canModify ? "Your comment" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-full px-2 text-sm transition disabled:cursor-default",
              comment.upvoted ? "text-lime" : "text-muted enabled:hover:bg-surface-2 enabled:hover:text-fg",
            )}
          >
            <ArrowBigUp className={cn("size-[18px]", comment.upvoted && "fill-current")} />
            <span className="font-mono text-xs">{comment.upvotes}</span>
          </button>
          {signedIn && (
            <button
              type="button"
              onClick={onReply}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm text-muted transition hover:bg-surface-2 hover:text-fg"
            >
              <Reply className="size-4" /> Reply
            </button>
          )}
        </footer>
      )}
    </article>
  );
}

function ReplyForm({
  viewer,
  to,
  posting,
  onSubmit,
  onCancel,
}: {
  viewer: string;
  to: CommentData;
  posting: boolean;
  onSubmit: (value: string, restore: (value: string) => void) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(to.parentId && to.author ? `@${to.author.username} ` : "");
  const send = () => {
    const value = text.trim();
    if (value) onSubmit(value, setText);
  };
  return (
    <form
      className="glass rounded-[20px] p-3"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <div className="flex gap-3">
        <Avatar name={viewer} size={30} className="mt-1" />
        <label className="flex-1">
          <span className="sr-only">Reply to {to.author?.username ?? "this comment"}</span>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
              if (e.key === "Escape") onCancel();
            }}
            placeholder={`Reply to @${to.author?.username ?? "them"}`}
            maxLength={LIMITS.commentChars}
            rows={2}
            autoFocus
            className="min-h-12 resize-none border-0 bg-transparent px-1 shadow-none focus:shadow-none"
          />
        </label>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={posting || !text.trim()}>
          {posting && <LoaderCircle className="animate-spin" />} Reply
        </Button>
      </div>
    </form>
  );
}

function ReportButton({ comment, onReported }: { comment: CommentData; onReported: () => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  if (comment.reported) {
    return (
      <span className="inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-xs text-muted" title="You reported this comment">
        <Flag className="size-3.5 fill-current" /> Reported
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
          aria-label="Report comment"
          title="Report comment"
        >
          <Flag className="size-4" />
        </button>
      </DialogTrigger>
      <DialogContent title="Report this comment" description="Moderators will review it. Comments with several reports are hidden until reviewed.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await reportComment(comment.id, reason, note);
              if (res.ok) {
                toast.success(res.message ?? "Reported");
                onReported();
                setOpen(false);
              } else {
                toast.error(res.error);
              }
            });
          }}
        >
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Why are you reporting it?</legend>
            {REPORT_REASONS.map((r) => (
              <label
                key={r.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm transition",
                  reason === r.id ? "border-violet bg-surface-2" : "border-line hover:border-violet/50",
                )}
              >
                <input
                  type="radio"
                  name="reason"
                  value={r.id}
                  checked={reason === r.id}
                  onChange={() => setReason(r.id)}
                  className="accent-[var(--violet)]"
                />
                {r.label}
              </label>
            ))}
          </fieldset>
          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Details <span className="font-normal text-muted">(optional)</span>
            </span>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} className="min-h-20" />
          </label>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!reason || pending}>
              {pending && <LoaderCircle className="animate-spin" />} Send report
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
