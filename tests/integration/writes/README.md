# Statement census driver

`statements.test.mts` runs the statement census (`INV-census: every request and write stays within its statement
budget`). Its driver lives in `limit.mjs` and `turn.mjs`, and its messages in `failures.mjs`.

## Census turns

Only `CENSUS_TURNS` (2) censuses run their phases at once on one machine. Each census writes a ticket to
`~/.everyfield/census-turns/` (under the home folder, because every evf slot has its own `TMPDIR`) and starts when its
ticket is among the first two live tickets, oldest first. A census that has to wait logs `Census turn: waiting` once,
with the runs ahead of it, and `Census turn: started after …` when its turn comes. It looks again whenever the folder
changes and at least every 10 s. A ticket whose process is gone, checked by pid and process start time, is deleted by
the next census that looks, so a killed check or a crashed slot frees its turn. The census's 30-minute limit starts
when its turn starts.

Two at a time is measured, not guessed: on Dec 4–5, 2026 a census alone took about 10 minutes, two side by side about
15 minutes each, and four side by side 36 to 43 minutes each. Two at a time finishes the most censuses per hour and
keeps each well inside its limit.

## Retry

When the census reaches its limit and no suite file has failed, `withinLimit` prints the limit diagnosis, logs
`Census retry: running the N suite files that had not finished, once`, and runs only those files, keeping the counts
already written to `counts.jsonl`. It logs the retry's duration when it ends. The budget check then reads the counts of
both attempts. A suite file that failed is never retried: a failure before the limit, at the limit or on the retry
fails the census and names the failed files.

## Timeouts and stops

A census still running at the end of its retry fails with an error whose first line begins `Census timed out under
load`, followed by the limit diagnosis: phase, elapsed time, load average, suite files finished, still running and
slowest. Under evf (`EVF_EVIDENCE_DIR` set) the census also ends 3 minutes before the census check's
`timeout_minutes` in `evf.toml`, counted from the start of the check's process group (ignored when that group is older than the timeout), with the same kind of message
(`Census timed out waiting … for a census turn` when it never got one). A child process the census stops is reported
as `The census stopped its <phase> phase because <reason>; evidence: <log>`, never as an exit-code assertion.
