# Running the friends-and-target-users pilot

The goal is one honest answer: do people keep using LiveBoard in week two without being reminded? Everything below
serves that. `docs/deployment.md` has the deeper checklists; this is the order to do things in.

## What testers get

The pilot build (`LIVEBOARD_PILOT=1`) is the core loop only: import a lecture or write a note, mark what matters, ask
the marker, and get quizzed on it each morning, with the dial, folders, search, streaks, sign-in, sync across devices
and backups. Focus, the calendar and voice, classes and live lessons, the teacher side, the folder wheel, the map and the
dev switch are hidden (not deleted). The first screen asks only "Just me" or "Student". A **Feedback** button in the
header opens your form. On your own device, add `?full=1` to the address to see everything; `?full=0` hides it again.

## Steps

1. **Make the feedback form** (Google Forms is fine). Keep it short:
   - What did you use LiveBoard for this week?
   - What was the most useful moment? What annoyed you?
   - Did you do the morning recall? Why or why not?
   - How disappointed would you be if you could no longer use it? (very / somewhat / not)
   - What do you use for notes today, and would you switch?

   Copy the form's share link; it becomes `LIVEBOARD_FEEDBACK_URL`.

2. **Accounts and money** (about $25–60 a month plus a domain):
   - **Supabase**: new project for the pilot. Pro ($25/month) is worth it while people rely on it: it doesn't pause and has backups.
   - **Vercel**: Hobby (free) is fine for an unpaid pilot.
   - **Anthropic console**: add credit, create a key for the pilot, and set a monthly spend limit.
   - **A domain** (about $10–15/year) and an email sending service (Resend or Postmark free tier) for sign-in emails.

3. **Set up Supabase** (details in the README, step 1, and `docs/deployment.md`):
   1. **SQL Editor** → paste and run `supabase/schema.sql`.
   2. **Database → Backups**: turn on daily backups.
   3. **Authentication → Emails → SMTP Settings**: connect the sending service. **Authentication → Rate Limits**: about 30 emails an hour.
   4. **Authentication → Emails → Templates → Magic Link**: include the code as well as the link (template in `docs/deployment.md`). iPad home-screen users need the code.
   5. **Project Settings → API**: copy the Project URL and the anon public key.

4. **Deploy on Vercel**:
   1. **Add New → Project** → import `Vinuboi321/LiveBoard`.
   2. **Settings → Environment Variables** (Production):
      - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
      - `SUPABASE_URL`, `SUPABASE_ANON_KEY` (same two values, for the server)
      - `ANTHROPIC_API_KEY`
      - `AI_DAILY_LIMIT=40`, `AI_PER_MINUTE_LIMIT=6`, `AI_GLOBAL_DAILY_LIMIT` = number of testers × 40
      - `LIVEBOARD_PILOT=1`, `LIVEBOARD_FEEDBACK_URL=<your form link>`, `VITE_DEV_SWITCH=0`
   3. **Deploy**. Then **Settings → Domains** → add your domain and set the DNS records Vercel shows at your registrar.
   4. Back in Supabase, **Authentication → URL Configuration**: Site URL = your domain; add it under Redirect URLs.

5. **Test it yourself before anyone else** (half an hour, on your phone, an iPad if you can, and a laptop):
   - Sign in on two devices with the emailed code, edit a note on one, see it on the other.
   - Import a real lecture PDF, place markers, ask one, run a calculation.
   - Next morning: the recall shows up and works.
   - Turn on airplane mode, write, turn it off: it syncs.
   - Install it: Safari → Share → **Add to Home Screen** (iPhone/iPad); the install icon in the address bar (Chrome/Edge on a laptop).

6. **Write a short note for testers** that says: what it is, how to install it, that notes are stored in LiveBoard's
   database and marked passages go to Anthropic when they ask the AI, that they can delete their data in Settings,
   and that the Feedback button is how to reach you. Ask them not to import a professor's slides without asking the professor.

7. **Invite 8–15 people**: a mix of close friends and people you don't know well who are actually in a course right
   now (close friends are too kind to be your only signal). Start everyone on the same day.

8. **Run two weeks**:
   - Week 1: check in once around day 3, only to unblock problems ("did sign-in work? anything broken?").
   - Week 2: don't remind anyone. Whether they come back on their own is the result.
   - Daily, glance at **Vercel → Logs** (`/api/marker` errors) and Supabase `ai_global` (AI use against the cap).

9. **Collect and measure**:
   - The form from everyone, plus a 15-minute call with 4–5 of them: watch them use it and ask what they'd miss.
   - Counts from Supabase (**Table editor**): who signed in during week 2, markers per person, recall days per person (`recall_events`).
   - The number that matters: how many came back in week 2 without a reminder.

10. **Decide**. Most people back in week 2 and "very disappointed" answers: build out (handwriting next) and take the
    numbers to Transcend and other funding. Few back: look at what the ones who stayed did, and change that before a
    bigger round.

Rollback and emergency switches (`AI_DISABLED=true`, promoting an older deployment) are in `docs/deployment.md`.
