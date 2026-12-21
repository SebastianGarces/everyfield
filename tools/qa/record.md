# Record a desktop QA scenario

1. For a [local campaign](../../docs/runbooks/qa-preview.md), work in the assigned checkout and use its
   exact ID (including `-read`, `-write` or `-fresh`) as the run name. The campaign handles startup and
   shutdown. For standalone checks run `bin/app up` in your worktree. Check the printed build and QA seed. Use only seeded
   personas, masked password fields and local scripted Evry. Install Playwright Chromium
   and its video tools, plus `ffprobe` and `ffmpeg` with VP8 and libx264 on PATH. On macOS
   the recorder uses the PATH encoder in a temporary Playwright cache. It checks the WebM
   stream range and converts full-range video to TV range before adding the caption.
2. Try the walkthrough at 1440 px. It edits Mia Hall’s summary and asks Evry about tasks.
   Pick a fresh run name like `qa-YYYY-MM-DD-people` using lowercase letters, digits and hyphens.

   ```sh
   evf run -- bin/dev browser run -- node tools/qa/record.mjs tools/qa/walkthrough.mjs seat1 people-walkthrough T-1017 qa-2026-12-14-example
   ```

3. For another check, copy `walkthrough.mjs` beside it. Change its exported `title` and
   `description` and replace the steps in the default function. Change the script path,
   seat, scenario, check ID and run name in the command. Use letters, digits, underscores
   and hyphens for the seat, scenario and check. The last two appear throughout the video.
4. Mark each step with `step("Edit the summary")`. Use `page` for locators and assertions.
   Use `go("/signin")`, `click(locator)`, `type(locator, text)` and `press("PageDown")` for
   actions. Each pauses 450 ms afterward. Clicks show a ring 200 ms before landing.
   Typing clicks first and takes 85 ms per character. Append two numbers
   after the run name to change pause and key delays, for example `900 170`
   for the former pace. Use the defaults for new footage and review at 1×.
   For every submit and slow input, pass the expected result locator last. The recorder
   waits until it appears and holds it for at least one second. Add a short `wait(ms)`
   only when more reading time is needed. Keep captions short.

   ```js
   step("Save and check the summary");
   await click(page.getByRole("button", { name: "Save changes" }), page.getByText(summary, { exact: true }));
   ```

5. Keep each step under **15 seconds** including typing, result holds, waits and retries.
   The clock starts at capture and restarts on a different step label. Mark real progress,
   such as opening a form before filling it. Repeating a label gives no extra time.
   Never rename a retry to restart the clock. Split long tasks at visible milestones.
   If a submit fails, show the error and correct the input once if safe. If it fails again,
   call `problem("Sign-in still blocked")` and skip to an independent check or return.
   Do troubleshooting off camera.

   If a field or page hangs, the recorder stops capture at the deadline, marks the problem
   in the index and manifest, publishes the partial clip and exits nonzero. Check the printed
   paths before resuming. Fix the setup off camera and record the remaining steps in a fresh
   run. Leave completed clips and their metadata alone.
6. Call `problem("Save stayed disabled")` at any issue. Return normally to publish.
   Open the linked final PNG, the printed MP4, `manifest.json` and `index.md` under the shared checkout’s
   `.notes/qa-videos/<run-name>/`. Check the estimated timestamps at normal speed.
   Use one build and URL per run. A repeat filename needs a fresh run. Keep the manifests
   and hidden ID counter so seats retain stable IDs. For standalone checks run `bin/app close` and then
   `bin/app down` when finished with this build.
