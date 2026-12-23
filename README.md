# Tech Legends

**A community tribute to the people who built computing.** Browse legends from Ada Lovelace to Linus Torvalds, travel the timeline, and add your own heroes.

Live: <https://techlegends.onrender.com>

## Features

- **Animated home page.** Interactive "legend constellation" hero, kinetic headline, live stats, legend of the day and a hall of fame.
- **Explore.** Instant search, filters by era and field, five sort orders, grid or list view, and "load more". All of it is kept in the URL, so filtered views can be shared.
- **Timeline.** Legends placed by birth year across five eras. It scrolls sideways on desktop and runs vertically on phones.
- **Legend pages.**
  - Face-aware portraits with parallax, a facts panel and a quote.
  - A gallery with a swipeable lightbox.
  - Favourites, sharing, comments, and related legends with previous/next links.
- **Contribute.**
  - A form with a live preview card.
  - Drag-and-drop image uploads, with reordering and a cover image.
  - Edit and delete your own legends.
- **Accounts.** Sign in with username or email, a password strength meter, profiles, settings, and an admin role.
- **Polish.**
  - ⌘K command palette, dark/light theme and a mobile tab bar.
  - Respects reduced motion.
  - Per-legend Open Graph images, a sitemap and JSON-LD.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styling and motion | Tailwind CSS v4, Radix UI primitives, Motion, Lenis, canvas graphics |
| Data | MongoDB with Mongoose, Zod validation |
| Auth | Encrypted cookie sessions (iron-session), scrypt hashes, transparent upgrade of v1 pbkdf2 hashes |
| Images | Cloudinary (face-aware crops via a custom `next/image` loader); local-disk fallback for development |
| Tests | Vitest; GitHub Actions runs lint, typecheck, tests and build |

## Run it locally

You only need Docker.

```bash
docker compose up -d
docker compose exec app npm run seed
docker compose exec app npm run curate -- --apply   # optional: the full 38-legend set with Commons portraits
docker compose exec app npm run connections -- --apply   # optional: curated connections between them
docker compose exec app npm run collections -- --apply   # optional: curated collections such as Turing Award winners
docker compose exec app npm run birthplaces -- --apply   # optional: birthplace coordinates from Wikidata for the map
```

Open <http://localhost:3000>.

The seed creates 18 legends and three demo accounts (`admin`, `ada_fan`, `turing_test`). Their local-only password is in [scripts/seed.ts](scripts/seed.ts).

Without Cloudinary credentials, uploads are stored in `.uploads/` and served from `/media`. To use Cloudinary locally, copy `.env.example` to `.env.local` and fill in the `CLOUDINARY_*` values.

Useful commands (run them inside the container with `docker compose exec app …`, or on the host with Node 22):

```bash
npm run dev         # development server
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # unit tests
npm run build       # production build
npm run seed -- --legacy   # v1-shaped data, for rehearsing the migration
npm run migrate            # dry-run the v1 → v2 migration (add --apply to write)
npm run curate             # dry-run the curated content in scripts/data/curation.ts (add --apply to write)
npm run connections        # dry-run the curated connections in scripts/data/connections.ts (add --apply to write)
npm run collections        # dry-run the curated collections in scripts/data/collections.ts (add --apply to write)
npm run birthplaces        # dry-run birthplace coordinates (and Wikidata ids) from Wikidata (add --apply to write)
```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URL` | yes | MongoDB connection string |
| `SESSION_PASSWORD` | yes | At least 32 random characters; encrypts the session cookie |
| `NEXT_PUBLIC_SITE_URL` | yes in production | Public URL, used for metadata, sitemap and social images |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | yes in production | Image uploads |
| `ADMIN_USERNAMES` | no | Comma-separated usernames with admin rights |
| `MAX_PAGE_BUILDS` | no | How many pages the server builds at once (default 1; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#staying-up-under-load)) |
| `BREVO_API_KEY`, `MAIL_FROM` | no | Send password reset emails through [Brevo](https://www.brevo.com) from a verified sender address. Without them, production hides password reset |
| `MAIL_FROM_NAME` | no | Sender name on emails (default "Tech Legends") |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | no | "Sign in with GitHub". Create an OAuth app at github.com/settings/developers with the callback URL `<NEXT_PUBLIC_SITE_URL>/auth/github/callback` |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | no | `content` value of the Search Console / Bing Webmaster verification meta tags |

## Project layout

```
server/           production server: page cache and a limit on how many pages are built at once
src/app/          routes (pages, API routes, metadata images, sitemap)
src/components/   UI: layout shell, motion primitives, home, legends, comments, timeline, auth, profile
src/actions/      server actions (auth, legends, comments, favourites, profile, browse)
src/lib/          data queries, auth, validation, images, rate limiting, formatting
src/models/       Mongoose models (same collections as v1)
scripts/          seed and v1 → v2 migration, curated legend data
tests/            unit tests
docs/             project analysis and deployment guide
```

## Deployment

The site runs on Render and deploys automatically from `main`. For build settings and the one-time v1 → v2 cutover, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Author

Designed and built by [Akash Purushotham](https://www.linkedin.com/in/akashp33/). The original Express version is preserved under the `legacy-express` git tag.
