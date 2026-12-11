import Link from "next/link";
import { LogoMark } from "./logo";

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1.1 1.9 2.9 1.3 3.6 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line pb-32 pt-16 md:pb-14">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <div className="flex items-center gap-3">
            <LogoMark className="size-10" />
            <span className="font-display text-xl font-semibold">Tech Legends</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            A tribute to the people who built computing, from the first algorithm to the web in your pocket. Add your
            favourite legend and tell the community why they matter.
          </p>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="transition hover:text-lime" href="/legends">All legends</Link></li>
            <li><Link className="transition hover:text-lime" href="/fields">Browse by field</Link></li>
            <li><Link className="transition hover:text-lime" href="/timeline">Timeline</Link></li>
            <li><Link className="transition hover:text-lime" href="/milestones">Milestones</Link></li>
            <li><Link className="transition hover:text-lime" href="/connections">Connections</Link></li>
            <li><Link className="transition hover:text-lime" href="/collections">Collections</Link></li>
            <li><Link className="transition hover:text-lime" href="/compare">Compare legends</Link></li>
            <li><Link className="transition hover:text-lime" href="/born">Born on this day</Link></li>
            <li><Link className="transition hover:text-lime" href="/widgets">Widgets and RSS</Link></li>
            <li><Link className="transition hover:text-lime" href="/play">Daily game</Link></li>
            <li><Link className="transition hover:text-lime" href="/legends/new">Add a legend</Link></li>
            <li><Link className="transition hover:text-lime" href="/contributors">Contributors</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted">Made by</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a className="transition hover:text-lime" href="https://www.linkedin.com/in/akashp33/" target="_blank" rel="noreferrer">
                Akash Purushotham
              </a>
            </li>
            <li>
              <a
                className="inline-flex items-center gap-2 transition hover:text-lime"
                href="https://github.com/itsakashp/Tech-Legends"
                target="_blank"
                rel="noreferrer"
              >
                <GitHubIcon /> Source on GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-14 flex max-w-7xl flex-col gap-2 px-5 text-xs text-muted sm:flex-row sm:justify-between sm:px-8">
        <p>© {new Date().getFullYear()} Tech Legends. Biographies link to their sources.</p>
        <p className="font-mono">Press ⌘K to search anything</p>
      </div>
      <p
        aria-hidden
        className="pointer-events-none mx-auto mt-10 max-w-7xl select-none px-5 text-center font-display text-[18vw] font-bold leading-none tracking-tighter text-transparent opacity-60 [-webkit-text-stroke:1px_var(--line)] sm:px-8 md:text-[12vw]"
      >
        LEGENDS
      </p>
    </footer>
  );
}
