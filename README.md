# Family Cookbook

A Next.js + Supabase recipe app for families to share recipes, invite members, manage sub-families, and generate weekly meal-prep plans.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The app uses the Supabase project configured in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

## Supabase

The database schema, row-level security policies, private `recipe-images` bucket, hourly cron job, and `send-meal-prep-email` Edge Function have been created in Supabase project `rkqtjiouzzczjcuylevi`.

For weekly meal-prep emails, configure these Edge Function secrets in Supabase:

```bash
RESEND_API_KEY=
SUPABASE_SERVICE_ROLE_KEY=
MEAL_PREP_FROM_EMAIL=
```
