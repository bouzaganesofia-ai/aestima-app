# Aestima app

Client app for Aestima: salons (then barbers, pilates and yoga studios) see their monthly content plan,
approve posts or ask for changes. The Aestima team manages every client from the cockpit.

## Stack
- Next.js (App Router), installable on the phone (web app manifest)
- Supabase: logins, database, row level security (each business sees only its own data)
- Vercel: hosting
- n8n (later): Planity emails, Instagram DMs, review requests, monthly report

## Screens (step 1)
| Path | Who | What |
| --- | --- | --- |
| `/login` | everyone | email + password |
| `/app` | salon owner | content plan by month, approve / ask for changes, "approve all" |
| `/app/connexions` | salon owner | connect Instagram, TikTok, Google (official logins), Planity email forwarding address |
| `/admin` | Aestima team | client list with pending items and payment status, create client, invite owner, add content, record a payment (cash, transfer) |

## Demo vs live
In demo mode the salon space (`/app`) shows the full Aestima experience from `public/espace/index.html` (home, calendar, messages, 30-day content plan with strategy, profile preview, stories and videos with music, loyalty, report, connections) with sample data. The cockpit (`/admin`) uses the app's own pages.

The app shows sample data (demo mode) until `LIVE_MODE=1` is set. Set it only once the Supabase project, migrations and keys are ready.

## Setup
1. Create a Supabase project (free plan). In SQL editor, run the files in `supabase/migrations/` in order.
2. Create your own user in Supabase Auth, then run:
   `update profiles set is_admin = true where id = '<your user id>';`
3. Copy `.env.example` to `.env.local` and fill the 3 keys (Supabase > Project settings > API).
4. `npm install` then `npm run dev`, open http://localhost:3000.
5. Deploy: import the GitHub repo in Vercel, add the same 3 environment variables and `LIVE_MODE=1`.

## Connections (Instagram, TikTok, Google, Planity)
- Owners tap "Connecter", log in on the platform, and come back to `/api/connect/<provider>/callback`.
- Tokens are stored in `connection_tokens`, which has no access policy: only the server (service role) reads it. Owners only see `connections` (account name, status).
- Each platform must review the Aestima app before any salon can connect; until then only test accounts added in each developer console work:
  - Meta: create an app with "Instagram API with Instagram Login", add the redirect URL, request advanced access for `instagram_business_basic`, `instagram_business_manage_insights`, `instagram_business_manage_messages`.
  - TikTok for Developers: Login Kit + Display API (`user.info.basic`, `user.info.stats`, `video.list`).
  - Google Cloud: OAuth client, Calendar API, Business Profile APIs (access must be requested).
- Planity has no API: each salon forwards its Planity emails to its private address shown on the page; an n8n inbound-email flow parses them into `metrics_daily`.
- Daily stats go to `metrics_daily` (sync jobs come next).

## Data model
- `businesses`: one row per client, with `type` (beauty, barber, studio) and `plan`.
- `members`: which user owns which business.
- `content_items`: the content plan (date, time, reel/post/story, caption, media, status).
- Owners can only change a status through `decide_content()` (approve or ask for changes).

## Next steps
- Auto-approve after 48 h (n8n schedule calling Supabase).
- Publishing approved posts (Meta API) and Instagram DM requests.
- Daily sync jobs filling `metrics_daily`, then the report page.
- Reviews, loyalty QR card, monthly report.
