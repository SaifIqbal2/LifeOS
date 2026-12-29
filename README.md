# LifeOS

LifeOS is a React/Vite/TypeScript dashboard backed by a standalone Supabase project. Gemini and all external credentials are used only inside Supabase Edge Functions.

## 1. Supabase setup

1. Create a new standalone Supabase project.
2. Open **SQL Editor**, paste `supabase/schema.sql`, and run it.
   For an existing project whose `messages` table already exists, also run `supabase/migrations/20261228_add_message_reply_tracking.sql`. This adds the `handled_by` and `needs_attention` fields needed to identify AI/manual replies and clear reply alerts. Existing historical messages are left as `system` because their author cannot be reliably inferred.
3. Create the first authenticated user in **Authentication > Users**.
4. Set Edge Function secrets:

```bash
supabase secrets set GEMINI_API_KEY=your_gemini_key
supabase secrets set BUDGETPRO_API_URL=https://your-budgetpro-api.example/tasks
supabase secrets set BUDGETPRO_API_KEY=your_budgetpro_key
```

Deploy:

```bash
supabase functions deploy ingest-message
supabase functions deploy reschedule-schedule
supabase functions deploy manual-reply
supabase functions deploy sync-budgetpro
supabase functions deploy budgetpro-summary
supabase functions deploy device-heartbeat
```

For BudgetPro finance cards, set `BUDGETPRO_API_URL` to the BudgetPro
`/api/external/tasks` URL and `BUDGETPRO_API_KEY` to its server API key. The
`budgetpro-summary` function calls the corresponding `/api/external/summary`
route server-to-server; the key is never included in the browser bundle.
Apply `supabase/migrations/20261229_add_lifeos_dashboard_features.sql` before
using persistent daily habits or the WhatsApp Business channel.

Android device heartbeat requests should `POST` to
`https://<project-ref>.supabase.co/functions/v1/device-heartbeat` with the
registered token in `x-device-token`. Optional `telemetry` fields are
documented in `docs/device-heartbeat.md`.

Register devices from **Devices & Apps** and save the one-time token when it is shown. Phone and laptop integrations send it in `x-device-token`; only its SHA-256 hash is stored in device metadata.

## 2. Frontend setup

```bash
cp .env.example .env
npm install
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from **Project Settings > API**. The client also accepts `VITE_SUPABASE_ANON_KEY` for backward compatibility. Demo mode is available from the login screen.

## 3. Vercel deployment

Import this repository into Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, and deploy. `vercel.json` supplies the SPA rewrite.

## Edge Function contracts

- `ingest-message` validates device tokens, classifies incoming messages, replies or alerts the owner, creates confirmed tasks, schedules work, and queues device commands.
- `reschedule-schedule` accepts natural-language owner input and applies schedule changes.
- `manual-reply` records owner text, voice, or document replies and queues the appropriate device command.
- `sync-budgetpro` creates or updates external tasks without breaking LifeOS if BudgetPro is unavailable.
