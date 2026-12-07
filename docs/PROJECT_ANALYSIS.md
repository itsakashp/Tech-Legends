# Tech Legends — Project Analysis

_Analysis date: 2026-12-07 · Commit analysed: `e3d8cee` (main) · Live site: <https://techlegends.onrender.com/legends>_

This document is a full review of the Tech Legends codebase and its live deployment on Render: what the app is, how it is built, how requests flow through it, and every bug, security risk, and maintenance issue found, ranked by priority, with a suggested plan for the makeover.

Each finding is labelled with how it was established:

- **[Live]**: reproduced against the production site.
- **[Code]**: established by reading the source. Not triggered live because doing so would alter or take down production.

---

## Table of contents

1. [What the app is](#1-what-the-app-is)
2. [Tech stack](#2-tech-stack)
3. [Repository layout](#3-repository-layout)
4. [Architecture and request flow](#4-architecture-and-request-flow)
5. [Data model](#5-data-model)
6. [Routes and authorization matrix](#6-routes-and-authorization-matrix)
7. [Views and frontend](#7-views-and-frontend)
8. [Configuration and deployment](#8-configuration-and-deployment)
9. [Live site observations](#9-live-site-observations)
10. [Findings: security](#10-findings-security)
11. [Findings: bugs and correctness](#11-findings-bugs-and-correctness)
12. [Findings: frontend, UX and accessibility](#12-findings-frontend-ux-and-accessibility)
13. [Findings: performance and operations](#13-findings-performance-and-operations)
14. [Dependency health](#14-dependency-health)
15. [Code quality and maintainability](#15-code-quality-and-maintainability)
16. [Recommended makeover plan](#16-recommended-makeover-plan)
17. [Appendix: quick reference](#17-appendix-quick-reference)

---

## 1. What the app is

Tech Legends is a small community site that pays tribute to people who shaped computing. Visitors can browse "legends" (name, date and place of birth, biography, up to 3 photos per upload). Registered users can add legends, edit or delete the ones they posted, and comment on any legend.

It is a classic server-rendered **Express + MongoDB + EJS** CRUD app. Its structure (Express, Mongoose, Passport, Cloudinary, Joi, ejs-mate, flash messages, `catchAsync`/`ExpressError` helpers) closely follows the well-known "YelpCamp" course architecture, applied to a different domain.

**Core features**

| Feature | Status |
|---|---|
| List all legends | ✅ |
| View legend details with image carousel | ✅ |
| Register / login / logout (username + password) | ✅ |
| Create legend with image upload to Cloudinary | ✅ (logged-in) |
| Edit legend, add images, delete selected images | ✅ (author only) |
| Delete legend (cascades comments) | ✅ (author only) |
| Add comment / delete own comment | ✅ (logged-in / comment author) |
| Search, sort, pagination, profiles, password reset, admin | ❌ not implemented |
| Tests, linting, CI | ❌ none |

---

## 2. Tech stack

| Layer | Technology | Locked version |
|---|---|---|
| Runtime | Node.js | not pinned (no `engines` field, no `.nvmrc`) |
| Web framework | Express | 4.17.1 |
| Templating | EJS + ejs-mate (layouts) | 2.7.4 / 3.0.0 |
| Database | MongoDB via Mongoose | 5.12.5 (driver 3.6.6) |
| Sessions | express-session + connect-mongo | 1.17.1 / 4.4.1 |
| Auth | passport + passport-local + passport-local-mongoose | 0.4.1 / 1.0.0 / 6.1.0 |
| Uploads | multer + multer-storage-cloudinary + cloudinary | 1.4.2 / 4.0.0 / 1.25.1 |
| Validation | Joi (with a custom `escapeHTML` rule built on sanitize-html) | 17.4.0 / 2.4.0 |
| Security headers | helmet (CSP disabled) | 4.6.0 |
| Misc | method-override, connect-flash, dotenv | 3.0.0 / 0.1.1 / 9.0.2 |
| CSS/JS (CDN) | Bootstrap **5.0.0-beta3** (most pages), Bootstrap **5.0.0-alpha1** + Popper 1.16 (home page), Font Awesome kit | — |
| Hosting | Render (web service, auto-deploys from GitHub `main`) behind Cloudflare | — |
| Media | Cloudinary account `dzyljmuqo`, folder `Tech-Legends/` (uploads) and `techLegends/` (site logos) | — |

The lockfile is `lockfileVersion: 2` with 157 packages.

---

## 3. Repository layout

```
Tech-Legends/
├── app.js                  # Entry point: DB connection, sessions, passport, middleware, error handler, listen
├── middleware.js           # isLoggedIn, isAuthor, isCommentAuthor, validateLegend
├── schemas.js              # Joi schema for legends + custom escapeHTML extension
├── cloudinary/index.js     # Cloudinary config + multer storage engine
├── controllers/
│   ├── legends.js          # index, details, create, edit, delete
│   ├── comments.js         # newComment, deleteComment
│   └── users.js            # register, login, logout
├── routes/
│   ├── legends.js          # mounted at /legends
│   ├── comments.js         # mounted at / (paths include /legends/...)
│   └── users.js            # mounted at /
├── models/
│   ├── legend.js           # Legend + embedded Image subdocs; cascade-deletes comments
│   ├── comment.js
│   └── user.js             # email + passport-local-mongoose plugin
├── utils/
│   ├── ExpressError.js
│   └── catchAsync.js
├── views/
│   ├── layouts/boilerplate.ejs
│   ├── partials/{navbar,footer,flash}.ejs
│   ├── home.ejs            # standalone landing page (does NOT use the layout)
│   ├── error.ejs
│   ├── legends/{index,details,new,edit}.ejs   # details.ejs does NOT use the layout
│   └── users/{login,register}.ejs
├── public/
│   ├── css/{home,info}.css
│   ├── js/formValidation.js   # Bootstrap client-side validation starter
│   └── images/{info,logo}.png # unused (logos are served from Cloudinary)
├── .env_sample             # only SESSION_SECRET listed
├── package.json / package-lock.json
└── README.md
```

About 600 lines of first-party code across 37 tracked files. Git history: 48 commits, mostly single-file "Update X.ejs" edits made through the GitHub web UI (Dec 2021 to Apr 2023), plus one recent fix (`e3d8cee`, May 2026) guarding against legends with no images.

---

## 4. Architecture and request flow

### Middleware pipeline (order in `app.js`)

```
request
  → express-session (MongoStore)      ← runs for EVERY request, including static files
  → connect-flash
  → helmet (CSP off)
  → method-override (_method query param)
  → express.urlencoded({extended:true})
  → express.static('public')
  → passport.initialize / passport.session
  → res.locals: currentUser, success, error, warning
  → routers: /legends (legends), / (comments), / (users)
  → GET /  → home
  → app.all('*') → 404 ExpressError
  → error handler → views/error.ejs (default status 401)
```

### Typical write flow (create legend)

```
POST /legends/new
  → isLoggedIn
  → multer.array('images', 3) → streams files straight to Cloudinary
  → validateLegend (Joi)       ← validation happens AFTER the upload
  → catchAsync(createNewLegend) → new Legend(req.body) + images → save → flash → redirect
```

### Patterns in use

- **MVC-ish split**: routes → controllers → Mongoose models, with EJS views.
- **`catchAsync`** wraps async controllers so rejections reach the error handler. It is **not** applied to the async middleware (`isAuthor`, `isCommentAuthor`), which is the root of the most serious bug ([§11.1](#111-async-middleware-can-crash-the-whole-server--critical-code)).
- **`ExpressError`** carries an HTTP status; errors without one fall back to **401** in the error handler.
- **Flash messages** for success, error and warning feedback.
- **Cascade delete** of comments via a `findOneAndDelete` post-hook on Legend.

---

## 5. Data model

```
User                          Legend                              Comment
────                          ──────                              ───────
_id                           _id                                 _id
username  (plugin, unique)    name        String                  text    String
hash      (plugin)            DOB         String  ← not a Date    author  → User
salt      (plugin)            POB         String
email     String, required,   about       String
          unique              images      [{ url, filename }]
                              author      → User
                              comments    [→ Comment]
```

Observations:

- **`DOB` is stored as a `String`.** Joi validates it with `Joi.date()`, but the converted value is discarded (`req.body` is saved raw). Dates are displayed raw (`Born: 1912-06-23`) and can't be sorted or formatted reliably.
- **No `timestamps`** on any schema, so there's no "added on" or "last edited" information and no sensible default sort order. The legends list relies on MongoDB natural order.
- **No mongoose-level validation** (`required`, `maxlength`, `trim`). All constraints live in Joi, and only for legends. Users and comments are not validated server-side.
- **`email`** has no `lowercase`/`trim`, so `A@x.com` and `a@x.com` are different accounts.
- **Comments** don't store their parent legend or a timestamp. A one-to-many with an array of ObjectIds on the parent is fine at this scale, but unbounded arrays grow the legend document.
- **Image cleanup**: deleting a legend removes its comments but **not its Cloudinary images** ([§11.5](#115-orphaned-cloudinary-images--medium-code)).
- `models/user.js` imports `passport` but never uses it.

---

## 6. Routes and authorization matrix

| Method | Path | Middleware | Controller | Notes |
|---|---|---|---|---|
| GET | `/` | — | inline → `home` | standalone page |
| GET | `/legends` | — | `index` | loads every legend in full, no pagination |
| GET | `/legends/new` | isLoggedIn | `renderNewForm` | |
| POST | `/legends/new` | isLoggedIn → **upload** → validate | `createNewLegend` | non-RESTful path (usually `POST /legends`) |
| GET | `/legends/:id` | — | `details` | bad ObjectId → **401** page |
| GET | `/legends/:id/edit` | isLoggedIn → **isAuthor** | `renderEditForm` | isAuthor not wrapped in catchAsync |
| PUT | `/legends/:id` | isLoggedIn → **isAuthor** → upload → validate | `editLegend` | |
| DELETE | `/legends/:id` | isLoggedIn → **isAuthor** | `deleteLegend` | |
| POST | `/legends/:id/comments` | isLoggedIn | `newComment` | no server-side validation |
| DELETE | `/legends/:lid/comments/:cid` | isLoggedIn → **isCommentAuthor** | `deleteComment` | isCommentAuthor not wrapped |
| GET | `/register` | — | `registerForm` | |
| POST | `/register` | — | `registerUser` | logs the full user document (incl. hash and salt) |
| GET | `/login` | — | `loginForm` | |
| POST | `/login` | passport.authenticate | `loginUser` | no rate limiting |
| GET | `/logout` | — | `logoutUser` | state change over GET |
| ALL | `*` | — | 404 | |

---

## 7. Views and frontend

- **Layout**: `boilerplate.ejs` (ejs-mate) wraps most pages with navbar, flash and footer.
- **Two pages bypass the layout**:
  - `home.ejs` is a full standalone document using a **different Bootstrap build** (5.0.0-alpha1 from StackPath) plus **Popper 1.16**, which belongs to Bootstrap 4 and isn't used by Bootstrap 5.
  - `details.ejs` copies the entire boilerplate just to change the page background. Any change to the head, scripts or footer has to be made twice.
- **Styling**: Bootstrap utilities plus lots of inline `style=""`. Custom CSS is tiny (`info.css`: a card hover gradient; `home.css`: cover page).
- **Client JS**: only the Bootstrap form-validation starter. Validation is client-side only for users and comments.
- **Images**: legend photos come from Cloudinary. Login/register header images and the home background are hot-linked from Unsplash. The no-image fallback is hot-linked from `via.placeholder.com`.
- **Output escaping**: all user content is rendered with `<%= %>` (escaped). No XSS vector was found in the templates. ✅

---

## 8. Configuration and deployment

### Environment variables actually used

| Variable | Used in | In `.env_sample`? | Notes |
|---|---|---|---|
| `MONGO_URL` | app.js | ❌ | falls back to `mongodb://localhost:27017/techLegends` |
| `SESSION_SECRET` | app.js | ✅ | no fallback; express-session errors at startup if missing |
| `CLOUDINARY_CLOUD_NAME` | cloudinary/index.js | ❌ | |
| `CLOUDINARY_API_KEY` | cloudinary/index.js | ❌ | |
| `CLOUDINARY_API_SECRET` | cloudinary/index.js | ❌ | |
| `PORT` | app.js | ❌ | **no fallback**: locally, `app.listen(undefined)` binds a random port and logs `listening on undefined` |
| `NODE_ENV` | app.js | ❌ | `dotenv` is only loaded when not `production` |

### Render

- Auto-deploys from GitHub `main`, so every push to `main` goes live.
- Start command presumably `npm start` (`node app.js`).
- No `engines` field, so the Node version is whatever Render defaults to. On Node ≥ 15 an unhandled promise rejection terminates the process, which matters for [§11.1](#111-async-middleware-can-crash-the-whole-server--critical-code).
- Served through Cloudflare (`server: cloudflare`, `cf-ray` headers) with Brotli compression.
- No health-check route.

### Local setup (currently undocumented)

```bash
git clone https://github.com/itsakashp/Tech-Legends.git && cd Tech-Legends
npm install
cp .env_sample .env   # then add MONGO_URL, CLOUDINARY_*, PORT=3000
npm start
```

---

## 9. Live site observations

Probed on 2026-12-07.

**Content**

- 18 legends, 9 comments in total, posted by 3 distinct accounts.
- Records were created between Nov 2021 and Mar 2022 (from ObjectId timestamps), plus one added in Nov 2025 ("Ronald Rivest", which has **no images**; this is what the recent `e3d8cee` index fix guards against).
- All images load. 17 of 18 cards use Cloudinary; one uses the `via.placeholder.com` fallback.
- Typos in the data: "**Mac** Andreessen" (Marc), bio starting "Marc Lowell born July 9, 1971)" (missing surname and opening parenthesis), "Cedar Falls, **Lowa**" (Iowa), "Bjarne Stroustrup born 30 December 1950)" (missing "(").
- Biographies appear to be adapted from Wikipedia, which is licensed CC BY-SA and asks for attribution. Consider adding a source link per legend.

**HTTP behaviour**

| Request | Result | Expected |
|---|---|---|
| `GET /` | 200 | ✅ |
| `GET /legends` | 200, ~33 KB HTML | ✅ |
| `GET /legends/<valid id>` | 200 | ✅ |
| `GET /legends/abc` | **401** + page shows `Cast to ObjectId failed for value "abc" at path "_id" for model "Legend"` | 404, no internal error text |
| `GET /legends/000000000000000000000000` | 302 → /legends with flash | ✅ |
| `GET /nope` | 404 | ✅ |
| `GET /legends/new` (logged out) | 302 → /login | ✅ |
| `GET /legends/:id/edit` (logged out) | 302 → /login | ✅ |

**Response headers** (from helmet 4): HSTS (180 days), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, no `X-Powered-By`. **No Content-Security-Policy** (deliberately disabled). Deprecated `Expect-CT` is still sent.

**Front end**

- Footer "Akash Purushotham" LinkedIn link **has no `href`**. The markup `<a style="..."https://www.linkedin.com/...">` is missing `href=`, so the browser parses the URL as junk attributes and the link goes nowhere. **[Live]**
- At 375 px wide, listing images render at a fixed **450×380 inside a 351 px card**, so about 100 px is clipped. Portrait photos (e.g. 799×999) are also squashed into a landscape box, distorting faces. **[Live]**
- Navbar "About Developer" points to `http://www.itsakash.ml/`. `.ml` was a Freenom free TLD, and Freenom stopped operating free domains in 2023. Check whether this link still resolves.
- No favicon, no `<meta name="description">`, and every page has the same `<title>Tech Legends</title>`.

---

## 10. Findings: security

Ordered by severity.

### 10.1 Any logged-in user can delete arbitrary Cloudinary assets — **High** [Code]

`controllers/legends.js:56-61`

```js
if(req.body.deleteImages){
    for(let filename of req.body.deleteImages){
        await cloudinary.uploader.destroy(filename);   // ← any public_id from the client
    }
    await legend.updateOne({$pull:{images:{filename:{$in:req.body.deleteImages}}}});
}
```

`deleteImages` comes straight from the form, and `schemas.js` only checks that it is an array (`Joi.array()`). The `$pull` is scoped to the user's own legend, but **`cloudinary.uploader.destroy` is not**. A user who has posted any legend (registration is open) can submit `deleteImages[]=Tech-Legends/<someone else's image>` and permanently delete other users' photos. They can also delete the site's own logo assets (`techLegends/logo_c8p8mf`, `techLegends/phone_neifj7`, …), which live in the same Cloudinary account.

**Fix**: only destroy filenames that belong to this legend:

```js
const owned = new Set(legend.images.map(i => i.filename));
const toDelete = [].concat(req.body.deleteImages || []).filter(f => owned.has(f));
```

### 10.2 Server crash by any logged-in user (denial of service) — **High** [Code]

See [§11.1](#111-async-middleware-can-crash-the-whole-server--critical-code). A single request such as `GET /legends/abc/edit` from any logged-in account can terminate the Node process.

### 10.3 Password hash and salt written to logs — **Medium** [Code]

`controllers/users.js:14` runs `console.log(req.user)` right after `User.register()`. At that moment the in-memory document still contains the freshly computed `hash` and `salt` (they're only `select: false` on later queries), so every registration writes the user's password hash, salt and email into Render's log stream. Other debug logs (`console.log(req.body)`, `console.log(legend)`, `console.log(req.files)`) also leak user data and add noise.

**Fix**: remove all `console.log` debugging from controllers and middleware.

### 10.4 No CSRF protection — **Medium** [Code]

No CSRF tokens are used and the session cookie sets no `sameSite`. Chrome treats unset cookies as `Lax`, but other browsers (e.g. Firefox, Safari) don't apply that default. In those browsers a malicious page can auto-submit a form to `POST /legends/<id>?_method=DELETE` (method-override reads the query string) and delete the victim's legend, or post comments as them. `GET /logout` can be triggered by any `<img src>`.

**Fix**: set `cookie.sameSite: 'lax'`, add CSRF tokens (e.g. `csrf-csrf`, or the synchroniser-token pattern), and make logout a `POST`.

### 10.5 Session fixation (passport < 0.6) — **Medium** [Code]

passport 0.4.1 does not regenerate the session ID on login (CVE-2022-25896). Upgrading fixes it; see the migration notes in [§14](#14-dependency-health).

### 10.6 Internal error messages shown to users, wrong status codes — **Medium** [Live]

The error handler renders `err.message` for every error and defaults the status to **401** (`app.js:101`). Mongoose cast errors (confirmed live), duplicate-key errors on register (`E11000 duplicate key error collection: <db>.users index: email_1 …`), and Multer errors are all shown verbatim, revealing database, collection and index names. "Unauthorized" is also the wrong status for "not found" or "server error".

**Fix**: default to 500 with a generic message, map `CastError` to 404, and show `err.message` only for `ExpressError`s or in development.

### 10.7 No rate limiting or account-enumeration protection — **Low/Medium** [Code]

`/login` and `/register` have no throttling, so passwords can be brute-forced. `/register` flashes passport-local-mongoose's "A user with the given username is already registered" and the raw E11000 email message, which reveals which usernames and emails exist. There's no password strength policy.

**Fix**: `express-rate-limit` on auth routes (or passport-local-mongoose's `limitAttempts`), generic messages, and a minimum password length.

### 10.8 Cookie and proxy hardening — **Low** [Code]

- The session cookie has no `secure` flag, and `app.set('trust proxy', 1)` is missing. HSTS mitigates this, but on Render you should set both in production.
- `saveUninitialized: true` creates and stores a session for **every anonymous visitor**, which bloats the sessions collection and sets a cookie before any consent.
- `cookie.expires` is computed once at boot (`Date.now()+…`). It's overridden by `maxAge`, so it's just misleading dead code.
- `mongoStore.create({ secret })`: `secret` isn't a connect-mongo v4 option (encryption moved to `crypto.secret`), so it does nothing.

### 10.9 Content-Security-Policy disabled — **Low** [Live]

`helmet({contentSecurityPolicy:false})`. With escaped templates the XSS risk is currently low, but a CSP is cheap defence-in-depth. Allowed sources would be: `cdn.jsdelivr.net`, `kit.fontawesome.com` / `ka-f.fontawesome.com`, `res.cloudinary.com`, `images.unsplash.com`, plus the placeholder host if it's kept.

### 10.10 NoSQL operator injection reaches queries — **Low** [Code]

`express.urlencoded({extended:true})` lets clients send nested objects (e.g. `username[$ne]=x`), and Mongoose 5 doesn't sanitise filters. The login password check still blocks auth bypass, but add `express-mongo-sanitize`, or Mongoose ≥ 6 `sanitizeFilter`, or `extended:false` plus explicit validation.

### 10.11 Unvalidated comment and user input — **Low** [Code]

There are no Joi schemas for comments or users. Empty comments are accepted server-side (the `required` attribute is client-only), comment length is unbounded, and a malformed body (no `comment` object) throws a TypeError that surfaces as a "401" page.

### What's done right ✅

- All template output is escaped (`<%= %>`). Joi's custom `escapeHTML` rejects HTML in `name` and `POB`.
- Joi object schemas reject unknown keys, which blocks mass-assignment into `findByIdAndUpdate`.
- Passwords are hashed with PBKDF2 by passport-local-mongoose.
- Authorization checks exist for legend edit/delete and comment delete, and upload middleware runs **after** `isLoggedIn`/`isAuthor`.
- `.env` is git-ignored and no secrets are committed.
- helmet is enabled. HSTS, nosniff and frame-options are present.

---

## 11. Findings: bugs and correctness

### 11.1 Async middleware can crash the whole server — **Critical** [Code]

`middleware.js:15-33`. `isAuthor` and `isCommentAuthor` are `async` functions used as Express 4 middleware **without** `catchAsync`. Express 4 ignores returned promises, so any exception inside them becomes an **unhandled promise rejection**, which terminates the process on Node ≥ 15.

Triggers (any logged-in user):

| Request | What throws |
|---|---|
| `GET /legends/abc/edit` | `Legend.findById('abc')` → CastError |
| `GET /legends/000000000000000000000000/edit` | `legend` is `null` → `null.author` TypeError |
| `PUT` / `DELETE /legends/<bad or missing id>` | same |
| `DELETE /legends/x/comments/<bad or missing id>` | `Comment.findById` CastError or `null.author` |

Render will restart the service, but every visitor sees errors during the restart, and the request is repeatable.

**Fix**: wrap both with `catchAsync`, and handle `null`:

```js
module.exports.isAuthor = catchAsync(async (req, res, next) => {
    const legend = await Legend.findById(req.params.id);
    if (!legend) { req.flash('error', "Couldn't Find The Legend"); return res.redirect('/legends'); }
    if (!legend.author.equals(req.user._id)) { /* … */ }
    next();
});
```

Also add `process.on('unhandledRejection', …)` logging as a safety net, and treat invalid ObjectIds as 404.

### 11.2 Error handler defaults to 401 — **High** [Live]

`app.js:101`: `const {status = 401} = err;`. Every unexpected error (DB failures, cast errors, Multer errors, TypeErrors) is reported as "401 Unauthorized". It should default to 500, with cast errors mapped to 404.

### 11.3 Uploads happen before validation (orphaned images) — **Medium** [Code]

`routes/legends.js:17,21`: `upload.array('images', 3)` runs **before** `validateLegend`. If a form fails validation (e.g. a name under 4 characters), the images are already stored in Cloudinary and nothing deletes them.

**Fix**: on validation failure, destroy `req.files[*].filename`. Alternatively, validate text fields first, either with an in-memory upload that's sent to Cloudinary afterwards, or with a pre-check of a non-multipart field.

### 11.4 Upload limits and messages — **Medium** [Code]

- Selecting more than 3 files throws `MulterError: Unexpected field`, which shows as a "401" error page with a cryptic message. The form doesn't mention the 3-file limit.
- There's no `limits.fileSize`, so large files are streamed to Cloudinary until it rejects them.
- When editing, each request may add 3 more images, so the total per legend is unbounded.
- Images aren't required on create, so legends can have zero images (confirmed live: Ronald Rivest).

### 11.5 Orphaned Cloudinary images — **Medium** [Code]

`deleteLegend` removes the document (and its comments via the hook) but never calls `cloudinary.uploader.destroy` for its images. Over time this wastes Cloudinary storage and quota. Extend the `findOneAndDelete` post-hook to destroy `doc.images[*].filename`.

### 11.6 Malformed HTML in `details.ejs` — **Medium** [Code]

- The closing `</div>` of `.carousel-inner` sits **inside** `<% if(legend.images.length > 1){ %>` (line 33-34). For legends with 0 or 1 image the div is never closed, and the browser repairs the DOM unpredictably.
- `data-bs-slide-to="<%=i%> "` and `aria-label="Slide <%=i+1%> "` have trailing spaces.
- Carousel indicators render even for a single image. With 0 images the carousel renders empty, with no placeholder.
- Comments markup: `<ul ...></ul>` is closed immediately, the `<li>` sits outside any list, and a stray `</ul>` follows.

### 11.7 Comment login redirect lands on a 404 — **Low** [Code]

`isLoggedIn` stores `req.originalUrl` for every method. If a session expires and the user submits a comment, `returnTo` becomes `/legends/:id/comments`. After logging in they're redirected with a **GET** to that path, which has no GET route, so they land on "Page not Found". Only store `returnTo` for GET requests, or fall back to the referer.

### 11.8 `editLegend` relies on a stale document — **Low** [Code]

`findByIdAndUpdate` returns the **pre-update** document. The code then runs `updateOne($pull)` and `legend.save()` on that stale copy. It works today because Mongoose only sends the `$push` for `images`, but it's fragile. Use `findById`, then `legend.set(fields)`, modify `images`, and call a single `save()`, or pass `{ new: true }`.

### 11.9 Data handling details — **Low**

- `DOB` is stored as the raw string (see [§5](#5-data-model)). Any format Joi accepts (e.g. "June 23 1912") is stored verbatim and won't pre-fill the `<input type="date">` on edit.
- `name` must be 4–30 characters, so short real names (e.g. "Ada") are rejected.
- `index.ejs` always appends "......." even to short bios, and cuts mid-word. `String.prototype.substr` is deprecated.
- Deleting a user (not currently possible) would break `legend.author.username` and `comment.author.username` on render.

### 11.10 Local development footguns — **Low**

- `PORT` has no fallback, so the app listens on a random port locally.
- A failed `mongoose.connect` is only logged. The app keeps serving and fails on every DB call.
- `.env_sample` lists 1 of 6 required variables.
- There's no seed script, so a fresh clone starts with an empty database.

---

## 12. Findings: frontend, UX and accessibility

| # | Issue | Where | Evidence |
|---|---|---|---|
| 1 | Footer LinkedIn link has no `href` (missing `href=`) | `partials/footer.ejs:19` | [Live] |
| 2 | Listing images fixed at 450×380: clipped on mobile, distorted aspect ratio | `legends/index.ejs:7` | [Live] |
| 3 | Three Bootstrap builds: 5.0.0-beta3 (layout and details), 5.0.0-alpha1 + Popper 1.16 (home). Pre-release versions, inconsistent look | `boilerplate.ejs`, `home.ejs`, `details.ejs` | [Code] |
| 4 | `details.ejs` duplicates the whole layout instead of using it | `legends/details.ejs` | [Code] |
| 5 | Navbar contrast: white text on the `#13adc7` end of the gradient is about **2.7:1**, below WCAG AA's 4.5:1, and the right-side links (Login/Register, which sit on that end) are also translucent | `partials/navbar.ejs:1` | [Code] |
| 6 | Invalid markup: `<li>` directly inside `<div class="navbar-nav">`; extra `</i>`; duplicate `class` attributes on footer images (the second is ignored) | navbar, footer | [Code] |
| 7 | "Contact Us?" (`#contact`) only works on pages with the footer; the contact block contains a placeholder address (`###, Jain University`) | navbar, footer | [Code] |
| 8 | `© 2021` hard-coded in two places | footer, home | [Code] |
| 9 | Success flash has no close button (error and warning do) | `partials/flash.ejs` | [Code] |
| 10 | No favicon, no meta description, same `<title>` on every page, no Open Graph tags | all | [Live] |
| 11 | `error.ejs` uses `col-6 offset-3` (cramped on mobile) and calls `console.log(err.stack)` from inside the template | `error.ejs` | [Code] |
| 12 | `public/images/info.png` and `logo.png` are unused; the logo is loaded from Cloudinary instead | `public/images` | [Code] |
| 13 | Third-party hot-links (Unsplash, via.placeholder.com) can disappear; keep fallbacks local | various | [Code] |
| 14 | No search, sort or pagination; the whole list is a single page | `legends/index.ejs` | [Live] |
| 15 | Legends show "Posted By" but there's no date and no user profile page | `details.ejs` | [Live] |

---

## 13. Findings: performance and operations

- **Session store hit on every static file.** `session()` is registered before `express.static`, so CSS, JS and image requests all go through the session middleware and MongoStore. Combined with `saveUninitialized: true`, a first-time visitor's parallel asset requests can each create a session document. **Fix**: move `express.static` above `session()`, and set `saveUninitialized: false`.
- **Two MongoDB connection pools.** Mongoose and connect-mongo each open their own. Reuse one: `MongoStore.create({ client: mongoose.connection.getClient() })`.
- **Index query loads full documents.** `Legend.find({})` fetches every field of every legend, then the template truncates `about`. Add `.select('name about POB images')`, `.lean()`, a sort, and pagination.
- **No caching headers for static assets** (express.static defaults). Add `maxAge` for `/css`, `/js` and `/images`.
- **No `engines` field.** Pin Node (e.g. `"node": ">=20"`) so Render deploys are reproducible.
- **No health-check endpoint** for Render (e.g. `GET /healthz` returning 200 after a DB ping).
- **Cold starts.** If the service is on Render's free instance type, it spins down after about 15 minutes idle and the first request takes tens of seconds.
- **Observability.** Logging is ad-hoc `console.log`. Use a request logger (`morgan`/`pino-http`) and structured error logging instead.
- **Every push to `main` deploys** with no tests or CI gate in between.

---

## 14. Dependency health

Every dependency is 3–5 years old. `npm audit` couldn't be run in this environment (Node isn't installed locally). The table lists **known published advisories** for the exact locked versions. Run `npm audit` to confirm the full list.

| Package (locked) | Known issues | Fixed in |
|---|---|---|
| express 4.17.1 → qs 6.7.0 | CVE-2022-24999 (qs prototype poisoning, DoS) | express ≥ 4.17.3 |
| express → path-to-regexp 0.1.7 | CVE-2024-45296, CVE-2024-52798 (ReDoS) | express ≥ 4.21.2 |
| express → body-parser 1.19.0 | CVE-2024-45590 (DoS with `extended: true`, which this app uses) | express ≥ 4.20.0 |
| express → send 0.17.1 / serve-static 1.14.1 | CVE-2024-43799 / CVE-2024-43800 (template injection in redirects) | express ≥ 4.20.0 |
| express → cookie 0.4.0 | CVE-2024-47764 | express ≥ 4.21.1 |
| passport 0.4.1 | CVE-2022-25896 (session fixation) | ≥ 0.6.0 |
| multer 1.4.2 → dicer 0.2.5 | CVE-2022-24434 (malformed multipart crashes the process) | multer ≥ 1.4.4-lts.1 / 2.x |
| ejs 2.7.4 | CVE-2022-29078, CVE-2024-33883 (not directly exploitable here, since render options aren't user-controlled) | ≥ 3.1.10 |
| mongoose 5.12.5 | CVE-2022-2564, CVE-2023-3696 (prototype pollution); the 5.x line is end-of-life | 5.13.20+ / 8.x |
| mongodb driver 3.6.6 | EOL; not on the official compatibility matrix for current Atlas server versions | via mongoose 8 |
| helmet 4.6.0 | outdated (sends deprecated `Expect-CT`); current major is 8 | 8.x |
| multer-storage-cloudinary 4.0.0 | appears unmaintained; peer-depends on cloudinary v1 | replace with direct `cloudinary.uploader.upload_stream` |
| Bootstrap 5.0.0-alpha1 / beta3 (CDN) | pre-release builds | 5.3.x |

### Upgrade gotchas

- **Mongoose 5 → 8**: remove the `useNewUrlParser`/`useUnifiedTopology`/`useFindAndModify` options (Mongoose 6+ errors on unknown options). Callbacks are gone. Consider `sanitizeFilter: true`.
- **passport 0.4 → 0.7**: `req.logout()` now requires a callback, and the session is regenerated on login, so `req.session.returnTo` is wiped. Copy it to `res.locals` in a middleware that runs before `passport.authenticate`.
- **helmet 4 → 8**: CSP is on by default. Add directives for jsDelivr, Font Awesome, Cloudinary and Unsplash, or pages will break.
- **Express 5** (optional): `app.all('*')` must become `app.all('/{*splat}')` or `app.use(...)`, and async errors are forwarded automatically (which would make `catchAsync` redundant).
- **ejs 3**: works with ejs-mate 4.

---

## 15. Code quality and maintainability

**Strengths**

- A clear, conventional folder structure (routes / controllers / models / views / middleware) that's easy to navigate.
- A small surface area, readable controllers, and consistent use of flash messages.
- A reusable Joi extension for HTML-escaping validation.

**Weaknesses**

- **No tests, no linter, no formatter, no CI.** `npm test` exits 1 by design.
- **Debug `console.log`s** left in 6 places, including one that leaks password hashes ([§10.3](#103-password-hash-and-salt-written-to-logs--medium-code)).
- **Inconsistent formatting** (spacing, semicolons, quote style, indentation in EJS).
- **Duplicated layout code** (`details.ejs`, `home.ejs`) and heavy inline styles.
- **Commented-out dead code** in views (old single-image `legend.image` field, LinkedIn badge, dropdown menu).
- **Route mounting is inconsistent**: legend routes are mounted at `/legends`, but comment routes are mounted at `/` with `/legends/...` hard-coded inside.
- **Package metadata**: `name: "project-tech-greats"`, with empty `description` and `author`.
- **README**: no setup steps, no environment variables, no architecture notes; "Version History" links are empty (`[commit change]()`).
- **Git history**: about 45 "Update X.ejs" web-UI commits with no descriptive messages.

---

## 16. Recommended makeover plan

### Phase 0: Urgent fixes (about an hour, no new dependencies)

1. Wrap `isAuthor` and `isCommentAuthor` in `catchAsync` and handle `null` results ([§11.1](#111-async-middleware-can-crash-the-whole-server--critical-code)).
2. Restrict `deleteImages` to the legend's own filenames ([§10.1](#101-any-logged-in-user-can-delete-arbitrary-cloudinary-assets--high-code)).
3. Remove every `console.log` from controllers and middleware ([§10.3](#103-password-hash-and-salt-written-to-logs--medium-code)).
4. Error handler: default to 500, map `CastError` to 404, and hide internal messages in production ([§10.6](#106-internal-error-messages-shown-to-users-wrong-status-codes--medium-live)).
5. Fix the footer `href`, the carousel `</div>`, and the comments `<ul>` markup.
6. `PORT` fallback (`process.env.PORT || 3000`); document all environment variables in `.env_sample`.

### Phase 1: Hardening and dependency refresh

1. Upgrade express 4.21.x, passport 0.7, multer 2.x, ejs 3, helmet 8 (with a CSP), and mongoose 8 (see the gotchas in [§14](#14-dependency-health)).
2. Sessions: `saveUninitialized:false`, `sameSite:'lax'`, `secure` + `trust proxy` in production, and move `express.static` above `session`.
3. CSRF tokens, `POST /logout`, and rate limiting on `/login` and `/register`.
4. Joi schemas for comments and registration; trim and lowercase email.
5. Clean up Cloudinary on validation failure and on legend delete; add a `fileSize` limit and a clear "max 3 images" message.
6. Add `"engines": {"node": ">=20"}` and a `/healthz` route.

### Phase 2: Data and UX

1. Store `DOB` as a `Date` and add `timestamps: true` to all schemas. Write a one-off migration for the existing 18 records.
2. Listing: pagination, search by name, sort (name, birth date, newest), responsive image cards (`object-fit: cover`, `img-fluid`).
3. Use one layout everywhere: make `details.ejs` and `home.ejs` use `boilerplate.ejs`, with a single Bootstrap 5.3 build.
4. Accessibility: navbar contrast, close buttons on all flashes, alt text, and focus styles.
5. SEO: per-page `<title>`, meta description, Open Graph image (first legend photo), and a favicon.
6. Fix the content typos ([§9](#9-live-site-observations)), add an image to Ronald Rivest, and add a source/attribution link field for biographies.
7. Nice-to-haves: user profile pages ("legends posted by X"), comment timestamps, edit comment, password reset via email, an admin role for moderation.

### Phase 3: Engineering hygiene

1. ESLint + Prettier, and `npm run lint` / `npm run format` scripts.
2. Tests: Jest or Vitest + supertest + mongodb-memory-server covering auth, authorization (non-author cannot edit or delete), validation, and the crash cases in [§11.1](#111-async-middleware-can-crash-the-whole-server--critical-code).
3. GitHub Actions: lint + test on PRs, and protect `main` so Render only deploys green builds.
4. A seed script (`npm run seed`) with a few sample legends for local development.
5. Rewrite the README: features, screenshots, stack, setup, environment variables, deployment, contributing.

---

## 17. Appendix: quick reference

### Priority summary

| Priority | Count | Items |
|---|---|---|
| 🔴 Critical / High | 4 | Server crash via async middleware · arbitrary Cloudinary deletion · 401 default status / error leakage · password hash in logs |
| 🟠 Medium | 9 | CSRF · session fixation · orphaned uploads (validation and delete) · upload limits · malformed carousel HTML · rate limiting · outdated dependencies with CVEs · mobile image layout · inconsistent Bootstrap builds |
| 🟡 Low | 15+ | Cookie flags · CSP · NoSQL operator passthrough · returnTo-on-POST · stale-document edit · DOB as string · PORT fallback · SEO · contrast · dead code · README |

### Files touched by the Phase 0 fixes

| File | Change |
|---|---|
| `middleware.js` | catchAsync + null checks; remove `console.log(req.files)` |
| `controllers/legends.js` | filter `deleteImages` to owned images; remove logs |
| `controllers/comments.js` | remove log; validate comment |
| `controllers/users.js` | remove `console.log(req.user)` |
| `app.js` | error handler status/message; PORT fallback |
| `views/legends/details.ejs` | carousel `</div>`; comments list markup |
| `views/partials/footer.ejs` | `href=` on the LinkedIn link |
| `.env_sample` | list all 6 variables |
