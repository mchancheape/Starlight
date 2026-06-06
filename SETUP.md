# Starlight — Setup Guide

This walks you through getting Starlight running on your own machine and online.
No prior coding experience needed — just follow each step in order.

You'll set up three free accounts:

1. **Supabase** — handles login, the database, and storing CVs.
2. **Anthropic (Claude)** — the AI that analyses CVs and scores answers.
3. **Vercel** — puts the site online (you can do this last).

---

## 1. Install the tools (one time)

1. Install **Node.js** (version 20 or newer) from <https://nodejs.org> — pick the
   "LTS" download and run the installer.
2. Open the **Terminal** app, go to this project folder, and install the
   project's building blocks:

   ```bash
   cd /Users/melissa/Desktop/Ripple
   npm install
   ```

---

## 2. Set up Supabase (login + database + CV storage)

1. Go to <https://supabase.com> → **Start your project** → sign in with GitHub or email.
2. Click **New project**. Give it a name (e.g. "starlight"), set a database
   password (save it somewhere), pick the closest region, and create it.
3. Wait ~2 minutes for it to finish setting up.
4. **Create the database tables:**
   - In the left sidebar click **SQL Editor** → **New query**.
   - Open the file `supabase/schema.sql` in this project, copy *all* of it,
     paste it into the editor, and click **Run**. You should see "Success".
   - This creates the tables, the private CV storage bucket, and the security
     rules so each user only ever sees their own data.
5. **Get your keys:**
   - Left sidebar → **Project Settings** (gear icon) → **API**.
   - Copy the **Project URL** and the **anon public** key.
6. **(Optional, makes testing easier)** Left sidebar → **Authentication** →
   **Sign In / Providers** (or **Settings**) → turn **off** "Confirm email".
   This lets you sign up and use the app immediately without clicking an email
   link. You can turn it back on before launch.

---

## 3. Set up Claude (the AI)

1. Go to <https://console.anthropic.com> and create an account.
2. Add a small amount of billing credit (**Settings → Billing**). A few dollars
   is plenty to start — a full practice session typically costs only a few cents.
3. Go to **API keys** → **Create key**, name it "starlight", and copy the key.
   You won't be able to see it again, so paste it somewhere safe for the next step.

---

## 4. Add your keys to the project

1. In the project folder, make a copy of `.env.local.example` and name the copy
   `.env.local`.
2. Open `.env.local` and fill in the three values:

   ```
   NEXT_PUBLIC_SUPABASE_URL=   ← Supabase Project URL (step 2.5)
   NEXT_PUBLIC_SUPABASE_ANON_KEY=   ← Supabase anon public key (step 2.5)
   ANTHROPIC_API_KEY=   ← Claude API key (step 3.3)
   ```

3. Save the file. `.env.local` is private and is never shared or uploaded.

---

## 5. Run it

```bash
npm run dev
```

Open <http://localhost:3000> in **Chrome** (the voice feature works best in
Chrome or Edge). You should see the Starlight sunrise. Click **Begin your prep**
— if you're not signed in, you'll be sent to the login page first.

To stop the app, press `Ctrl + C` in the Terminal.

---

## 6. Put it online with Vercel (optional, do this when ready)

1. Push this project to a **GitHub** repository.
2. Go to <https://vercel.com>, sign in with GitHub, and **Import** the repo.
3. When asked for **Environment Variables**, add the same three values from your
   `.env.local`.
4. Click **Deploy**. Vercel gives you a public web address.
5. Back in Supabase → **Authentication → URL Configuration**, add your Vercel
   address to the allowed redirect URLs.

---

## Troubleshooting

- **"Begin your prep" just reloads the login page** — you're not signed in yet,
  or your Supabase keys are missing/incorrect in `.env.local`.
- **The microphone doesn't work** — use Chrome or Edge, and allow microphone
  access when the browser asks. There's always a "type your answer" fallback.
- **AI steps fail** — check your `ANTHROPIC_API_KEY` is correct and that your
  Anthropic account has billing credit.
