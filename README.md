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
| `/admin/clients/[id]` | Aestima team | one client: tasks, history, access (invite, new password, remove), "add this month's tasks" |
| `/invitation/[token]` | invited salon | choose a password (one-time link, 7 days) |
| `/app` | salon, signed in | its private space: tasks, delays, history, content to approve, requests |
| `/app?b=<client>` | Aestima team | preview of a client's space, nothing is saved |
| `/s/demo-0001-lumiere` | anyone, demo mode only | sample of the salon's space |
| `/app/connexions` | salon owner with an account | connect Instagram, TikTok, Google, Planity email forwarding address |


## Live updates
- Tycoon listens to `tasks` and `content_items` (Postgres changes, row level security applies).
- A salon's space listens to the channel `space:<client_links.token>`. Database triggers send an empty "changed" message there, and the page reloads its data through `space_get()`. The token only names the channel: it opens nothing. Supabase Realtime must allow public channels (the default).
- Both pages also reload when they come back to the screen, and every minute.

## Salon accounts
1. In Tycoon, open the client, type the salon's email and tap "Créer l'invitation". Send the link by email or WhatsApp. No email is sent automatically yet.
2. The salon opens the link and chooses a password. The Edge Function `accept-invite` (`supabase/functions/`) checks the one-time token, creates the account and adds the row in `members`. It runs inside Supabase with Supabase's own secret key, so the app needs no secret for this. It is deployed with `verify_jwt` off because it checks the invitation itself.
3. The salon signs in at `/login`. "Nouveau mot de passe" in Tycoon makes the same kind of link for a forgotten password, and signs out the old devices.

Salons read and answer only through `space_get`, `space_task`, `space_request` and `space_content`, which find the salon from the signed-in person. They cannot read `tasks`, `content_items`, `client_links`, `payments` or `invites` directly. Hours, payments and hidden tasks are never returned. One email belongs to one salon.

## Real time, salon form and photos (migration 0008)
- Each Aestima task has a timer in Tycoon. `task_timer` keeps one timer running at a time, and finishing a task stops it. "Temps réel" compares real and planned hours, by job and by salon.
- The salon fills in one form (`salon_forms`, questions in `src/lib/salon-form.ts`) through `space_form`. Sending it closes the "Remplir la fiche du salon" task.
- Photos go from the salon's phone straight to the private storage bucket `salon-photos`, in a folder named after the salon (300 photos at most). Each salon reaches only its own folder.
- Before 0008 is applied, the app hides these three features and works as before.

## Demo vs live
In demo mode the salon space (`/app`) shows the final client demo of December 21 from `public/espace/index.html` (Accueil, Agenda, Contenu, Suivi, Plus) with sample data. The client page has its own, more premium layout on real data, without Agenda until bookings are connected. Tycoon (`/admin`) and the salon's space (`/s/demo-0001-lumiere`) use the app's own pages.

The app shows sample data (demo mode) until `LIVE_MODE=1` is set. Set it only once the Supabase project, migrations and keys are ready.

## Setup
1. The database is the Supabase project `aestima-app` (Paris). Its public address and key are in `src/lib/supabase/config.ts`. The files in `supabase/migrations/` are applied to it in order, and `supabase/functions/accept-invite` is deployed to it.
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
- `invites`: pending invitations. Only a hash of the token is stored.

## Next steps
- Auto-approve after 48 h (n8n schedule calling Supabase).
- Publishing approved posts (Meta API) and Instagram DM requests.
- Daily sync jobs filling `metrics_daily`, then the report page.
- Reviews, loyalty QR card, monthly report.
