# Build progress for coordinators

evf v2 runs the work and its task records are the live state (`evf status`, the dashboard at `http://localhost:4384`).
`evf.toml` sets the roles, their prompt files, the checks and the owner classes; the seat brief evf writes gives each
step. `docs/build-progress.json` holds package gate evidence that the explorer reads; it is not the live task state.

Split packages ship an api part, then a ui part that `--depends-on` it; dependencies are set when a task is filed. The
merged api part unlocks dependents and leaves the package in progress. Feedback and maintenance do not complete build
packages. A package closes only after every part is reviewed and merged, its direct prerequisites are done and its owned
acceptance cases and case actions pass their checks. File presence or scaffold checks never establish application
acceptance. Full-target WP-056/WP-057 integration verifies every closing package; its verifier's report names the
packages it closes.

`python3 docs/acceptance/check.py --release` is the release check; an exception needs an entry in
[`release-exceptions.json`](acceptance/release-exceptions.json) naming the package that proves it and why only a
browser, file parity, a fresh bootstrap or the product privacy text can.

G-WORKFLOW is the evf v2 workflow gate; its record in [`docs/plan/release-gates.json`](plan/release-gates.json) defines
its closure. Kickoff and spending approvals stay separate from milestone readiness.

File a change to evf itself as a task in the evf-v2 project (`~/dev/evf-v2`), not in this repo. A landed evf task
installs itself (`~/dev/evf-v2/README.md`, "Self-install"); nobody swaps the binary by hand.
