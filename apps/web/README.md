# Everyfield web app

The Next.js app for Everyfield: the marketing and legal pages, sign-in and account pages, and the signed-in product.
Features live in `src/features/<feature>/`; files under `src/app/` only re-export their routes.

## Environment

Next loads `apps/web/.env.local`; shell values win. The `IDENTITY_*` settings the server requires, and the refusal it
logs when one is missing or malformed, are in `src/server/config.ts` (`docs/runbooks/production-identity.md`). Never
copy production settings into a preview or print a secret. Without `RESEND_API_KEY`, mail outside production is only
captured. Outside production every mail, sent or captured, is also recorded in the database and listed at
`/api/dev/outbox`.

- `EVERYFIELD_SIGNUP`: unset (the default in every environment) keeps sign-up invite-only, so a new account needs an
  invitation code. `open` reopens sign-up without a code.
- `EVERYFIELD_STAFF_EMAILS`: comma-separated email addresses of the Everyfield staff accounts that may open
  `/early-access` and create early-access invitation codes. An account counts only once its email is confirmed.

## Scheduled routes

`apps/web/vercel.json` schedules the cron routes. `/api/cron/jobs` stays at `*/15`: a shorter interval keeps the
database awake and needs a cost review (`docs/runbooks/background-jobs.md`).

## Previews

`bin/dev stack up|status|check|down` runs one Portless preview per worktree (`bin/dev help`, the `portless-preview`
skill). A preview boots with throwaway `IDENTITY_*` values and no database, so sign-in stays off until you give it the
shared development database's settings in the shell or this worktree's ignored `apps/web/.env.local`. A passing
`bin/dev stack check` proves the preview is up, not that the behavior works.
