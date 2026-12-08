# Deployment and v1 → v2 cutover

Tech Legends runs as a single Node web service on Render, deploying automatically from the `main` branch. v2 uses the **same MongoDB database and Cloudinary account** as v1.

## Render settings

| Setting | Value |
|---|---|
| Runtime | Node (version comes from `"engines": { "node": "22.x" }`) |
| Build command | `npm ci && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Environment variables:

- **Keep:** `MONGO_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **Add:**
  - `SESSION_PASSWORD`: generate it with `openssl rand -base64 32`.
  - `NEXT_PUBLIC_SITE_URL`: `https://techlegends.onrender.com`.
  - `ADMIN_USERNAMES`: your username.
- **Remove after the cutover:** `SESSION_SECRET`, which v1 used.

If the build runs out of memory on a small instance, use `npm ci && NODE_OPTIONS=--max-old-space-size=460 npm run build` as the build command.

## One-time cutover

Nothing touches production until step 2. Steps 2–5 take about 15 minutes.

1. **Back up the database.**

   ```bash
   docker run --rm -v "$PWD/backup:/backup" mongo:8 mongodump --uri "<production MONGO_URL>" --out /backup
   ```

2. **Migrate.** The migration is additive: it fills in slugs, birth dates, timestamps and the curated "known for", fields and quotes, and fixes three known typos. The v1 site keeps working on the migrated data.

   ```bash
   docker compose run --rm -e MONGO_URL="<production MONGO_URL>" -e ADMIN_USERNAMES="<you>" app npm run migrate
   ```

   Read the printed diff. Then run the same command again with `-- --apply` added at the end.

3. **Update Render.** Note down the current build and start commands (you need them for a rollback). Then change them and the environment variables, as listed in [Render settings](#render-settings).

4. **Merge** the v2 pull request into `main`. Render builds and deploys it. If the build fails, Render keeps serving the previous version.

5. **Smoke test** the live site:
   - `/api/health` returns `{"status":"ok"}`.
   - Signing in with an existing account works.
   - An old `/legends/<id>` link redirects to the new slug URL.
   - Uploading an image works.

Everyone is signed out once at the switch, because the session system changed. Passwords keep working: v1 hashes are verified and silently upgraded on the next sign-in.

## Search engines

1. In Google Search Console, add a **URL prefix** property for `https://techlegends.onrender.com/` and pick **HTML tag** verification.
2. Copy only the `content` value from the tag (`<meta name="google-site-verification" content="THIS-PART" />`).
3. On Render, add the environment variable `GOOGLE_SITE_VERIFICATION` with that value and save. Render redeploys automatically.
4. Once the deploy is live, click **Verify** in Search Console, then submit `https://techlegends.onrender.com/sitemap.xml` under **Sitemaps**.

Keep the variable in place afterwards: Google re-checks it periodically. Bing Webmaster Tools works the same way with `BING_SITE_VERIFICATION` (or import the site straight from Search Console).

## Curated content

`scripts/curate.ts` applies the reviewed content in `scripts/data/curation.ts`: corrected facts, consistent bios, credited Wikimedia Commons portraits and additional legends. Deploy the code first, then run it against production. Portraits are uploaded to Cloudinary, so the Cloudinary keys are needed as well:

```bash
docker compose run --rm --no-deps -e MONGO_URL -e CLOUDINARY_CLOUD_NAME -e CLOUDINARY_API_KEY -e CLOUDINARY_API_SECRET app npm run curate
```

Review the printed changes, then add `-- --apply`. Each legend is curated once (tracked by its `curation` field), so later edits made on the site are not overwritten unless you pass `--force`. Renamed legends keep their old URLs as permanent redirects.

## Rollback

1. Revert the merge commit on `main`.
2. Restore the build and start commands you had before the cutover, and `SESSION_SECRET`.

The database stays compatible with v1, because the migration only adds fields.

After a rollback:

- Legends created in v2 still show up in v1.
- Accounts created in v2, or whose password was changed in v2, can't sign in to v1. v1 only understands its own password format, and changing a password in v2 clears the old v1 hash.
