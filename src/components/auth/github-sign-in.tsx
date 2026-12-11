import { GitHubIcon } from "@/components/ui/github-icon";
import type { GithubNotice } from "@/lib/github-auth";

/** "Continue with GitHub" above the password form, plus any message the GitHub callback sent back. */
export function GithubSignIn({ next, notice }: { next: string; notice?: { code: GithubNotice; text: string } | null }) {
  return (
    <div className="mb-6 space-y-5">
      {notice && (
        <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {notice.text}
        </p>
      )}
      <a
        href={`/auth/github?next=${encodeURIComponent(next)}`}
        className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-line bg-surface/60 text-sm font-medium transition hover:border-violet/60 hover:bg-surface-2"
      >
        <GitHubIcon /> Continue with GitHub
      </a>
      <p className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        or
      </p>
    </div>
  );
}
