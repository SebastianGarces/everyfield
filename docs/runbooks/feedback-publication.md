# Feedback publication runbook

Each new piece of product feedback is published as one issue in Everyfield's public feedback repository and emailed to
the operator inbox (REQ-ADM-003). The issue and the email carry only the closed summary from
`packages/domain/src/feedback/public.ts`: a title such as `Bug report — Documents`, one sentence and the `FB-<12 hex>`
reference. The sender's words and private details stay in Everyfield for triage.

## How it runs

`/api/cron/jobs` (every minute, `apps/web/vercel.json`) runs two steps for feedback:

- `feedback-publication` creates the issue with the configured token (`apps/web/src/server/jobs/github.ts`) and, in the
  same statement that records the result, queues the operator email. Without the GitHub configuration the step reports
  `skipped` and feedback waits as pending.
- `feedback-mail` sends the queued operator email through the shared mail transport
  (`apps/web/src/features/feedback/mail.ts`). Without an operator inbox it reports `skipped` and no email is queued.

## Configuration

Set these in the Vercel production environment of the `everyfield` project. Only Sebastian sets the token.

| Variable | Value |
|---|---|
| `FEEDBACK_GITHUB_REPOSITORY` | The feedback repository as `owner/name`. It is public and separate from the product repository. |
| `FEEDBACK_GITHUB_REPOSITORY_ID` | That repository's numeric `id` from `https://api.github.com/repos/<owner/name>`, not the node id. |
| `FEEDBACK_GITHUB_TOKEN` | A fine-grained personal access token. Secret: never printed, committed or read by a seat. |
| `FEEDBACK_OPERATOR_EMAIL` | The operator inbox that receives one email per feedback. |

`FEEDBACK_GITHUB_API` names a development or test fake. It stays unset in production, so the publisher calls GitHub
itself.

The token's scope is exactly one repository (the feedback repository) with the repository permission Issues: read and
write, plus the Metadata: read permission GitHub adds. It has no other repository, no other permission and no account
permission.

A variable change takes effect only in a new deployment: redeploy production after any change below.

## Check after going live

When the triager's feedback screens no longer show "Not configured", send one harmless feedback (for example category
Bug from Documents). Within a few cron ticks the repository has exactly one issue with the serializer's title and body,
no labels, assignees or comments; the inbox has one email with the same title, sentence, reference, issue link and
triage link; the triage item shows the issue as published and the email as sent.

## Pause publication

Remove `FEEDBACK_GITHUB_TOKEN` from production and redeploy. `feedback-publication` then reports `skipped`: nothing is
sent to GitHub, no operator email is queued, and new feedback waits as pending. Restore the token and redeploy to
resume; the pending feedback publishes on the next ticks.

## Rotate the token

1. Create a new fine-grained token with the same scope as above.
2. Replace `FEEDBACK_GITHUB_TOKEN` in production with it and redeploy.
3. Once a cron tick reports `feedback-publication` as `ok`, revoke the old token in GitHub.

A feedback whose publication answered unknown is retried against the repository it saved, so rotation never moves it.
Changing the repository applies only to feedback not yet sent.
