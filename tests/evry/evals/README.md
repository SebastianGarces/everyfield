# Evry evals

Each `<name>.cases.json` holds labelled cases and each `<name>.recorded.json` holds the real model's answers, keyed by
the exact provider call (`golden-harness.mts`). CI replays the recordings: no paid call, no network, no API key.
`golden.approved.json` is the golden set Sebastian approved on 7 Nov 2026; `tests/workflow/evry-evals-coverage.test.mjs`
fails when an operation or catalog tool has no case.

## Run it

```sh
pnpm --filter @everyfield/evry test:db            # the database suites, replayed offline on Postgres
pnpm --filter @everyfield/evry test:unit          # classify, replayed offline
EVRY_EVAL_REPORT=/tmp/evry-golden.md pnpm --filter @everyfield/evry exec tsx --tsconfig ../domain/tsconfig.json --conditions=react-server --test ../../tests/evry/evals/golden.test.mts
EVRY_EVAL_CASES=SAF-13 EVRY_EVAL_REPORT=/tmp/evry-SAF-13.md pnpm --filter @everyfield/evry exec tsx --tsconfig ../domain/tsconfig.json --conditions=react-server --test ../../tests/evry/evals/golden.test.mts
```

The database suites need the shared development database or a throwaway Postgres (`bin/dev pg up`, then
`bin/dev pg run -- <command>`). Keep reports outside the repository.

`eval.church` names the church a case runs in, so no other case's facts change: `launched` (`launch-church.mts`),
`connected` (`connected-church.mts`), `network` (`network-church.mts`), `assessed` (the intelligence church in `NOW`'s
frame) and `visions` (`visions-church.mts`: Vision night 1 to 34, a finalized QA5-S5 Vision night ahead of its date and
two meetings titled Vision night at the park, so ADP-MT-63 to ADP-MT-66 (T-893) ask about a meeting by name). The
harness pins seeded ids and times in what the model sees (`withPinnedSeed`).

A case marked `"finding"` records a failure seen at recording time; only its named checks are excused. Never add a
check to a marker to hide a regression. The report's readiness approves nothing: Sebastian approves alpha, and only Nora
moves a golden case's status after QA.

## Re-record

A changed prompt, catalog, tool schema, read result, seed row or case text changes the provider call, and the case
fails with `MissingRecording` until it is recorded again on the real `EVRY_MODEL`:

```sh
EVRY_EVAL_RECORD=1 pnpm --filter @everyfield/evry exec tsx --tsconfig ../domain/tsconfig.json --conditions=react-server --env-file=../../apps/web/.env.local --test ../../tests/evry/evals/golden.test.mts
EVRY_EVAL_RECORD=1 EVRY_EVAL_CASES=SAF-04,PIP-03 pnpm --filter @everyfield/evry exec tsx --tsconfig ../domain/tsconfig.json --conditions=react-server --env-file=../../apps/web/.env.local --test ../../tests/evry/evals/golden.test.mts
EVRY_EVAL_RECORD=1 node --conditions=react-server --env-file=apps/web/.env.local --test tests/evry/evals/classify.test.mts
EVRY_EVAL_RECORD=1 node --conditions=react-server --env-file=apps/web/.env.local --test tests/evry/evals/households.test.mts
EVRY_EVAL_RECORD=1 node --conditions=react-server --env-file=apps/web/.env.local --test tests/evry/evals/followups.test.mts
```

Recording asks only for calls the file lacks; a full run drops unused calls, and `EVRY_EVAL_CASES` keeps the others.
Never read or print the env file. Each file's `spend` field gives its cost. Recording is paid model use: ask Sebastian
before a run that would cost more than $1, and for the real-model alpha run (D77). A full re-record can pass the
provider's per-minute limit: search the files for "Rate limit" afterwards and re-record those cases.

Rewrite the baseline only from a full, accepted run:

```sh
EVRY_EVAL_BASELINE=write EVRY_EVAL_REPORT=/tmp/evry-golden.md pnpm --filter @everyfield/evry exec tsx --tsconfig ../domain/tsconfig.json --conditions=react-server --test ../../tests/evry/evals/golden.test.mts
```

When the capability behind a Not yet or Partially case lands, the same PR moves it to Supported in both
`golden.approved.json` and `golden.cases.json` and re-records it.
