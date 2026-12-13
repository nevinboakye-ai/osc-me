# Putting the prototype online (about 15 minutes)

Three free services: GitHub holds the code, Supabase stores accounts and recordings in London, Vercel runs the site.
Nothing here costs money on the free plans. Never paste keys into chat or into code, only into the settings boxes below.

## 1. Supabase (storage and database)
1. Go to supabase.com and sign in with GitHub.
2. **New project**. Name `osc-me`. Set a database password (save it in your password manager). Region **London (eu-west-2)**. Free plan.
3. When it's ready, open **SQL Editor** → **New query**, paste the whole of `web/supabase/migrations/0001_init.sql`, and press **Run**. You should see "Success". Then do the same with `web/supabase/migrations/0002_grants.sql` (newer Supabase projects need it, or sign-up fails with "the database refused the request").
4. Open **Project Settings** → **API** (or **Data API** / **API Keys**). Keep this tab open; you need:
   - the **Project URL** (looks like `https://abcd.supabase.co`)
   - the **service_role** secret key (click Reveal). This key is powerful: it only ever goes into Vercel.

## 2. Vercel (the website)
1. Go to vercel.com and sign in with GitHub. Hobby (free) plan.
2. **Add New** → **Project** → import **osc-me**. If you don't see it, click "Adjust GitHub App Permissions" and allow the repository.
3. Before deploying:
   - **Root Directory**: `web`
   - **Branch**: after the first deploy, Settings → Git → Production Branch → `prototype` (until it is merged into `main`).
   - **Environment Variables**, add these five:
     | Name | Value |
     | --- | --- |
     | `GEMINI_API_KEY` | your Gemini key |
     | `SUPABASE_URL` | Project URL from step 1.4 |
     | `SUPABASE_SERVICE_ROLE_KEY` | service_role key from step 1.4 |
     | `OSCME_SESSION_SECRET` | any long random text, e.g. 64 random letters and numbers |
     | `OSCME_INVITE_CODE` | a code you choose; people need it to sign up |
4. **Deploy**. You get a link like `osc-me.vercel.app`.

If you deployed before setting these: fix them in Settings, then push any commit to `prototype`. Vercel then builds that branch fresh. "Redeploy" on the old deployment reuses the old branch, and Vercel shows "No deployments found" for a branch it has never built.

## 3. Check it works
1. Open the link, **Get started**, create a student account with your invite code.
2. Record or upload a short practice video (someone who has agreed to be filmed), and mark it.
3. Create a second account as **Educator** to see the cohort view and review.

## Things to know
- Each marked recording costs roughly $0.05–0.10 of Gemini credit (about double from January 2027).
- Anyone with the link *and* the invite code can sign up. Change the code in Vercel to stop new sign-ups.
- Recordings are private in Supabase Storage; the browser only gets 10-minute links.
- Vercel's free plan is for non-commercial use.
