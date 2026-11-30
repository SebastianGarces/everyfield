# Release rehearsal, 2026-11-29 (T-714, WP-058)

Times are UTC. No production database, production bucket or customer data was used. G-SETUP and G-RECOVERY stay
open: the restore drill and the backup checks did not run (section 3).

## 1. Fresh setup

The approved environments: the Neon project `everyfield-v3` (aws-us-east-1, Postgres 18) with the production branch
`main` and the `development` branch, and the Vercel project that deploys `main`. Seats make no Vercel preview and do not
touch production, so the fresh environment was this head built from zero on the restricted host (D-3126):

| Step | Command |
|---|---|
| Install the locked dependencies | `corepack pnpm install --offline` |
| Start an empty Postgres 18, run every migration from zero, load the QA seed, check each persona can sign in, build for production and start it | `bin/app up --mode prod` |
| Sign in through the sign-in form as the Owner of Harvest Point (QA) | `/signin`, Email and Password, Sign in |
| Open the sample church and a core screen | `/overview`, `/meetings` |

At commit 7c081e6ad, `bin/app up --mode prod` began at 15:33:42 and served at 15:34:04. The sign-in form led to Overview
for Harvest Point (QA), and Meetings showed its meetings, with no page errors. Screenshots of sign-in, Overview and
Meetings at 390 and 1440 px are in the task's evidence folder.

## 2. Privacy policy against the provider settings (AI44-001)

Sebastian confirmed the production Evry settings on 2026-11-29 (D-3128): the key's project has zero data retention on
and data sharing off, and the region is global. A production provider record can only hold `programSharing: "off"` and
`zeroDataRetention: "verified"`, so production Evry runs only with those settings.

| Place | What it says | Matches |
|---|---|---|
| `/privacy`, "Evry and other model use" | Our AI model provider does not use your data to train its models and does not keep it after answering. | Yes |
| `/privacy`, service providers | Our AI model provider runs the models Evry and Plant Intelligence use. These services may process information outside your country. | Yes, region global; no US-only claim for the model provider |
| `/terms` | No statement about provider training or retention | Yes |
| Product screens (`apps/web/src/features`, `apps/web/src/app/(product)`) | No statement about provider training, keeping or sharing | Yes |

`tests/unit/marketing/provider-privacy-cases.test.mts` runs AC:AI44-001 against the served pages and the screen sources.
A string planted in a screen that says the provider keeps conversations fails it. `python3 docs/acceptance/check.py
--release` passes with no exception.

## 3. Held: backups and the restore drill

On 2026-11-28 (D-3127), Sebastian chose to wait: "lets hold on the backup for now, we will work on it once we are
good to let people on". So no production backup was turned on, the Neon project still keeps 86,400 s of history, and
no live restore drill, daily-copy fallback, damaged-copy refusal or purged-church expiry check ran in this package. The
last measured drill is `recovery-drill-2026-11-24.md`, on drill data. These are internal targets, never a customer
promise.

When he says go, the remaining steps are, in order: his key, source and key-restriction steps in `recovery.md`, 7-day
Neon history (604,800 s), the loaded schedule and `backup-status`, then the live drill with its own dated record.
T-724 carries these steps, held for his go.
