# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server on http://localhost:3000
- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — ESLint (`eslint-config-next` core-web-vitals + TypeScript presets, configured in `eslint.config.mjs`)

There is no test runner configured.

## Environment

Local Supabase credentials live in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

The Supabase project (`rkqtjiouzzczjcuylevi`) already contains the schema, RLS policies, a private `recipe-images` storage bucket, an hourly cron job, and the `send-meal-prep-email` Edge Function. Edge Function secrets (`RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MEAL_PREP_FROM_EMAIL`) are configured in Supabase, not in this repo.

## Architecture

Next.js 16 App Router + React 19 + Tailwind v4 + Supabase (auth, Postgres, Storage, Edge Functions). TypeScript strict mode; path alias `@/*` → `src/*`.

### Auth & session flow

Three Supabase client factories — keep them straight:

- `src/lib/supabase/server.ts` — `createServerClient` for Server Components / Server Actions / Route Handlers. Reads cookies via `next/headers`. Its `setAll` swallows write errors because Server Components can't mutate cookies; the proxy is responsible for refreshing them.
- `src/lib/supabase/client.ts` — `createBrowserClient` for client components.
- `src/lib/supabase/proxy.ts` — used by the root `proxy.ts` (Next.js proxy). On every matched request it calls `supabase.auth.getUser()` to refresh the session cookies and redirects unauthenticated users to `/login?next=<path>`. Public routes are hard-coded: `/`, `/login`, `/auth/confirm`, `/invite`. Adding a new public route means editing `publicRoutes` in `src/lib/supabase/proxy.ts`. The proxy matcher excludes `_next/*` and image extensions.
- Email confirmation lands at `src/app/auth/confirm/route.ts` which calls `verifyOtp` then redirects to `/families`. Sign-out posts to `src/app/auth/signout/route.ts`.

### Server Actions are the write path

All mutations live in `src/lib/actions.ts` (`"use server"`). Pages render data via the server Supabase client and submit forms directly to these actions — there is no separate API layer. Each action calls `requireUser()` which redirects to `/login` if unauthenticated. After writes, actions call `revalidatePath` and usually `redirect`.

### Domain model & Postgres RPCs

Core tables (see `src/lib/types.ts` for the TS shapes): `families` (self-referential via `parent_family_id` for sub-families), `family_members`, `family_invites`, `profiles`, `recipes`, `recipe_ingredients`, `recipe_steps`, `recipe_family_shares`, `meal_prep_plans`, `meal_prep_plan_recipes`, `meal_prep_plan_ingredients`.

Two Postgres RPCs do multi-row, RLS-sensitive writes atomically — call these instead of inserting directly:

- `create_family_with_admin(family_name, family_description, parent_id)` — creates a family and the creator's admin membership.
- `create_recipe_for_family(target_family_id, recipe_title, …, recipe_is_meal_prep, recipe_meal_prep_lunch, recipe_meal_prep_dinner)` — creates a recipe row scoped to a family.

### Meal-prep planning

`generateMealPrepPlan(familyId)` in `src/lib/actions.ts` is the canonical example of the planner:

1. Week is keyed by `mondayFor()` in `src/lib/utils.ts` (UTC Monday, `YYYY-MM-DD`).
2. Selects the most-recent meal-prep recipes (`is_meal_prep = true`) — one with `meal_prep_lunch`, one with `meal_prep_dinner` (and not the same recipe).
3. Upserts `meal_prep_plans` keyed on `(family_id, week_start)`, then **deletes and re-inserts** `meal_prep_plan_recipes` and `meal_prep_plan_ingredients` for that plan.
4. Scales each ingredient by `family.{lunch,dinner}_servings / recipe.servings`, rounding to 2 decimals.

The hourly Supabase cron + `send-meal-prep-email` Edge Function send weekly emails based on `families.meal_prep_email_day`, `meal_prep_email_time`, and `timezone`; this code lives in Supabase, not in the repo.

### Recipe images

Stored in the private `recipe-images` bucket at `recipes/<recipeId>/{cover,step-N}-<uuid>.<ext>`. `uploadRecipeImage` in `src/lib/actions.ts` does the upload; `getSignedImageUrl` in `src/lib/utils.ts` mints 1-hour signed URLs for rendering. Never store raw public URLs.

### Form parsing conventions

Ingredients and steps come from textareas — one item per line — and are parsed by `parseIngredients` / `parseSteps` in `src/lib/utils.ts`. `parseIngredients` extracts a leading number-or-fraction quantity, an optional unit token, and the remainder as the name. Step images are uploaded per step using form fields named `step_image_<sort_order>`.

### Routes

App Router under `src/app`. Dynamic segments: `families/[familyId]`, `families/[familyId]/{meal-prep,settings,recipes/new}`, `recipes/[recipeId]`, `invite/[token]`. Note `params` is a `Promise` in Next 16 — `await params` before destructuring.
