# Aestima app

Client app for Aestima: salons (then barbers, pilates and yoga studios) see their monthly content plan,
approve posts or ask for changes. The Aestima team manages every client from the cockpit.

## Stack
- Next.js (App Router), installable on the phone (web app manifest)
- Supabase: logins, database, row level security (each business sees only its own data)
- Vercel: hosting
- n8n (later): Planity emails, Instagram DMs, review requests, monthly report

## Screens
| Path | Who | What |
| --- | --- | --- |
| `/login` | Aestima team, salon owners with an account | email + password |
| `/admin` | Aestima team | Tycoon: every task by urgency, client requests, delays, hours for the next 7 days |
| `/admin/clients` | Aestima team | client list, new client, content, payments |
| `/admin/clients/[id]` | Aestima team | one client: tasks, history, private link, "add this month's tasks" |
| `/s/[token]` | the client, no password | follow-up page: tasks, delays, history, content to approve, requests |
| `/app` | salon owner with an account | content plan by month |
| `/app/connexions` | salon owner with an account | connect Instagram, TikTok, Google, Planity email forwarding address |

There is no invitation screen yet: it needs a "choose your password" page first. Until then clients use their private link.

## Live updates
- Tycoon listens to `tasks` and `content_items` (Postgres changes, row level security applies).
- A client page listens to the channel `space:<token>`. Database triggers send an empty "changed" message there, and the page reloads its data through `space_get(token)`. Supabase Realtime must allow public channels (the default).
- Both pages also reload when they come back to the screen, and every minute.

## Private links
- One token per client in `client_links`. "Create a new link" replaces it, which closes the old one.
- Signed-out visitors can only call `space_get`, `space_task`, `space_request` and `space_content`. Each checks the token. Hours, payments and hidden tasks are never returned.

## Demo vs live
In demo mode the salon space (`/app`) shows the final client demo of December 21 from `public/espace/index.html` (Accueil, Agenda, Contenu, Suivi, Plus) with sample data. The client page has its own, more premium layout on real data, without Agenda until bookings are connected. Tycoon (`/admin`) and the client page (`/s/demo-0001-lumiere`) use the app's own pages.

The app shows sample data (demo mode) until `LIVE_MODE=1` is set. Set it only once the Supabase project, migrations and keys are ready.

## Setup
1. The database is the Supabase project `aestima-app` (Paris). Its public address and key are in `src/lib/supabase/config.ts`. The files in `supabase/migrations/` are applied to it in order.
2. Create your own user in Supabase Auth, then run:
   `update profiles set is_admin = true where id = '<your user id>';`
3. To use another database (local tests), copy `.env.example` to `.env.local` and fill `APP_SUPABASE_URL` and `APP_SUPABASE_KEY`.
4. `npm install` then `npm run dev`, open http://localhost:3000.
5. Deploy: import the GitHub repo in Vercel, add `LIVE_MODE=1` for Production. Previews stay on sample data.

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
- `tasks`: the work for each client. Names and the monthly plan come from `src/lib/catalog.ts`. A task moved later keeps its first date in `original_due_on`.
- Owners can only change a status through `decide_content()` (approve or ask for changes).

## Next steps
- Auto-approve after 48 h (n8n schedule calling Supabase).
- Publishing approved posts (Meta API) and Instagram DM requests.
- Daily sync jobs filling `metrics_daily`, then the report page.
- Reviews, loyalty QR card, monthly report.
