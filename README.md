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
| `/admin` | Aestima team | client list with pending items and payment status, create client, invite owner, add content, record a payment (cash, transfer) |

## Setup
1. Create a Supabase project (free plan). In SQL editor, run the files in `supabase/migrations/` in order.
2. Create your own user in Supabase Auth, then run:
   `update profiles set is_admin = true where id = '<your user id>';`
3. Copy `.env.example` to `.env.local` and fill the 3 keys (Supabase > Project settings > API).
4. `npm install` then `npm run dev`, open http://localhost:3000.
5. Deploy: import the GitHub repo in Vercel and add the same 3 environment variables.

## Data model
- `businesses`: one row per client, with `type` (beauty, barber, studio) and `plan`.
- `members`: which user owns which business.
- `content_items`: the content plan (date, time, reel/post/story, caption, media, status).
- Owners can only change a status through `decide_content()` (approve or ask for changes).

## Next steps
- Auto-approve after 48 h (n8n schedule calling Supabase).
- Publishing approved posts (Meta API) and Instagram DM requests.
- Reviews, loyalty QR card, monthly report.
