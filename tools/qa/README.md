# QA previews

`bin/qa` makes, lists and removes Nora's QA previews. `bin/qa help` lists the commands and flags. The steps, logins and tear-down are in
`docs/runbooks/qa-preview.md`.

| File             | What it holds                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| `main.ts`        | The `bin/qa` commands                                                                              |
| `qa.ts`          | `up`, `list` and `down`                                                                            |
| `cron-driver.ts` | `drive`: calls every open preview's `/api/cron/jobs` once a minute and its heartbeat until Ctrl-C  |
| `stop.ts`        | STOP-P0: reads `STOP-P0.md` and `STOP-P0-EXEMPT-*.md` in a run folder, the seat hook's notice      |
| `store.ts`       | The preview records: `<git common dir>/qa/previews.json`, one file for every worktree, not tracked |
| `qa-guard.ts`    | The database rules every step obeys                                                                |
| `qa-seed.ts`     | The two test churches, run from the previewed branch's own code                                    |
| `tests/`         | The tests. `.github/workflows/ci.yml` runs them in the `tooling` job, with Docker                  |

Scheduled sends need `bin/qa drive` running. Jonah starts it in a terminal outside any seat and stops it with Ctrl-C
or SIGTERM. Seats never start a driver: `up` writes the preview's cron secret file and `down` deletes it, and the one
`drive` of the repository picks up and drops previews on its own. The "Scheduled sends" section of the runbook has the
details. `drive --run <run folder>` also pushes STOP-P0 to each preview through `/api/qa/stop`; the runbook's "STOP-P0"
section says how.

Every QA preview also needs `drive` running to take writes, including one shared with an outside tester. Drive sends
each preview a heartbeat through `/api/qa/heartbeat` at least every 30 seconds, with or without `--run`. A preview that
has not heard one for more than 2 minutes, or never, refuses writes with "Writes are refused on this QA preview: it has
not heard from bin/qa drive since <time> ET. Writes resume once drive runs again (for example bin/qa drive --run <run
folder>)." Start drive again to recover; its first scan reopens writes unless STOP-P0 applies. `list` shows each
preview's last good heartbeat and `writes:refused (drive silent)`. The runbook's "Fail closed" part of the STOP-P0
section has the details.
