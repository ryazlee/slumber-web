# Slumber Web

Public web surfaces for Slumber — marketing pages, a signed-in app view (feed, profiles, community, challenges, kudos, comments), and the admin dashboard. Source lives in this folder on disk for convenience; it deploys from its own public GitHub repo (nested git in `website/`).

The main Slumber app repo only tracks this README; all other `website/*` files are gitignored here and live in the public repo.

## Public repo

| | |
|---|---|
| **Repo** | [`ryazlee/slumber-web`](https://github.com/ryazlee/slumber-web) |
| **Visibility** | Public |
| **Deploy** | GitHub Actions on push to `main` → GitHub Pages |
| **Live URL** | `https://useslumber.com` |
| **Legacy** | `https://ryazlee.github.io/slumber-web` (redirects to custom domain) |

```bash
cd website
git remote set-url origin git@github.com:ryazlee/slumber-web.git
npm install && npm run dev
```

## Routes

| Route | Auth | Purpose |
|-------|------|---------|
| `/` | No | Marketing home — store CTAs; signed-in users get a “See your feed” link |
| `/login` | Login | Web sign-in — email OTP, Google, magic link; redirects to `/feed` when signed in |
| `/login-callback` | — | Supabase auth return (magic link + Google OAuth) |
| `/feed` | Yes | Friends feed — posts sit on the page background with a line between nights; kudos + comments; stage metrics on one line (dynamic sizing) |
| `/profile` | Yes | Your profile and recent posts (header avatar; not a tab) |
| `/social` | Yes | Redirects to Leaderboards (`/social/global`) |
| `/social/global` | Yes | Leaderboards — All-time (default) / Weekly (rolling last 7 days); one Rank by metric (Avg hours / Deep / REM / Core / Dream rate); optional club scope; place Δ vs board 7 days ago |
| `/social/clubs` | Yes | Clubs you’re in, plus club analytics (last night, 7 days, 30 days) |
| `/social/friends` | Yes | Friends list + inbound requests |
| `/social/community` | Yes | Regional community — confirm a country or US state; People / Feed / Board; share posts with members |
| `/stats` | Yes | My Stats — this week, last 30 days, sleep compatibility, personal records, lifetime, dreams, monthly recap |
| `/stats/compare` | Yes | Friend compare table (wearable-only; bedtime/wake not rankable) |
| `/challenges` | Yes | Active and completed challenges |
| `/home` | No | Same marketing home as `/` (About / legacy links) |
| `/download` | No | Dedicated App Store + Google Play download page |
| `/contact` | No | Support email + developer contact |
| `*` (unknown) | No | Not-found page (Home / Download CTAs) |
| `/privacy` | No | Privacy policy (App Store / Play link) |
| `/terms` | No | Terms of service |
| `/prize-drawing-rules` | No | Prize drawing official rules (no site nav link yet; paste as Official rules URL) |
| `/delete-account` | No | Account deletion (Play Console account deletion URL) |
| `/delete-data` | No | Data deletion request (Play Console Data safety URL) |
| `/invite/:token` | Partial | Friend invite landing — `@username` preview; opens app to connect |
| `/open/?challenge=` / `?invite=` / `?club=&token=` | Partial | **Share entry for iMessage/Messenger** — static shell returns HTTP 200 + `og-image.png` on GitHub Pages; app builds these via `buildChallengeJoinUrl` / friend / club helpers |
| `/post/:id` | Partial | Post landing + app handoff |
| `/profile/:userId` | Partial | Profile landing + app handoff |
| `/challenge/join/:token` | Partial | Open challenge join landing (legacy path; still works, but GHP serves HTTP 404 so previews need the Cloudflare worker or `/open/`) |
| `/club/:clubId/invite/:token` | Partial | Club invite landing |
| `/admin` | OTP / Google + admin role | Health snapshot, people insights, notify, campaigns, moderation, delete accounts |
| `/admin/communities` | Admin | Regional community metrics: members, sharing, 7-day joins and board posts, roster by place |
| `/admin/campaigns` | Admin | In-app campaign prompts (challenge, message, or link — image + popup + header + banner + inbox). Challenge campaigns link an existing open-link challenge; promo dates are independent of the challenge window |
| `/admin/races` | Admin | Create / edit / Start / End official Slumber-hosted challenges (races and drawings; not tied to a campaign). Drawing Entries is a searchable, paginated roster; the dialog scrolls so Grant stays reachable |

**Partial auth:** deep-link landings show preview when logged out; signed-in users get full in-app views where applicable. Friend invite links are generated in the iOS app (**Profile → Share**); URL shape matches `buildFriendInviteUrl()` in the main repo.

## Local setup

```bash
cp .env.example .env.local
# VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY — same publishable key as the app
# VITE_SITE_URL=https://useslumber.com  VITE_BASE_PATH=/  (production mirror)
```

**Production deploy:** `VITE_SITE_URL` and `VITE_BASE_PATH` are set in `.github/workflows/deploy.yml` (`https://useslumber.com`, `/`). Repo secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

**Supabase redirect URLs** must include `https://useslumber.com/login-callback` (and `slumber://login-callback` for the app).

**App mirror:** `EXPO_PUBLIC_WEB_BASE_URL=https://useslumber.com` (+ optional `EXPO_PUBLIC_WEB_LEGACY_BASE_URL`); new iOS build required for universal links on the custom domain. See repo root `.env.example` and `docs/feature-plans/completed/DEEP-LINKING.md`.

## Admin

Requires `developer` or `founder` (or any role with `is_admin` in `role_definitions`) in `profiles.user_roles`. See migration docs in the main Slumber repo.

## App config

```
EXPO_PUBLIC_PRIVACY_POLICY_URL=https://useslumber.com/privacy
EXPO_PUBLIC_TERMS_OF_SERVICE_URL=https://useslumber.com/terms
```

Defaults derive from `EXPO_PUBLIC_WEB_BASE_URL` when omitted (`lib/legal.ts`).

## Link previews (iMessage, Messenger, etc.)

Crawlers do not run React. Open Graph tags are injected at build time into `index.html` and `404.html` via `lib/spaShellScripts.ts` (`og-image.png` 1200×630, `apple-touch-icon.png`, etc. in `public/`).

**Why challenge / invite links show no card today:** GitHub Pages serves those SPA paths from `404.html` with **HTTP 404**. The OG tags are in the body, but iMessage and Messenger often **skip rich previews on non-200 responses**. Example:

`https://useslumber.com/challenge/join/TOKEN` → `404` + `og:image` (ignored)  
`https://useslumber.com/og-image.png` → `200` (image is fine)  
`https://useslumber.com/privacy/` → `200` (static shell)

**Mitigations in this repo:**

1. **Build-time static shells** — `vite` copies `index.html` into `privacy/`, `terms/`, `delete-account/`, `delete-data/`, `home/`, `download/`, and `contact/` so those URLs return **HTTP 200** on GitHub Pages (required for Play Console).
2. **`/open/` share entry (works on GitHub Pages today)** — build also emits `open/index.html` with deeplink OG tags. New app share links look like `https://useslumber.com/open/?challenge=TOKEN` and return **HTTP 200** + `og-image.png` without Cloudflare. Legacy `/challenge/join/TOKEN` paths still land in the app/web UI.
3. **Cloudflare Worker (for legacy path URLs)** — put Cloudflare in front of Pages and deploy `cloudflare/link-preview-worker.mjs` on `useslumber.com/*` so old `/challenge/join/*` links also unfurl. Step-by-step: [`cloudflare/README.md`](cloudflare/README.md).
4. **Cloudflare Pages** (alternative) — deploy `dist/` with `public/_redirects` (`/* /index.html 200`) instead of GitHub Pages.
5. **Verify** — `curl -sI https://useslumber.com/open/?challenge=TOKEN` → `200`; `og-image.png` → `200`. After the Worker is live, `/challenge/join/TOKEN` should also be `200`.
