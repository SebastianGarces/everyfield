# QA previews

Recorded QA defaults to local. For a separately approved hosted exception, follow the [runbook](../../docs/runbooks/qa-preview.md).
Supply `--owner` and `--expires` to `bin/qa up`. Use the same `--run` folder for creation and driving.
Only `--replace <id>` designates a predecessor. Check ownership, deadlines and provider status with `bin/qa list`.

On previews created with `bin/qa up`, only `delivered+qa-triage@resend.dev` (`QA_LOGINS.triage`) has staff access to
`/early-access`. Sign in with that login to see **Create invitation**.
