# Record a QA scenario

1. From the worktree root, run `bin/app up` and check the printed build and QA seed.
   This uses the local app and scripted Evry. Use only seeded personas and masked password fields.
   You need the repo's Playwright Chromium and ffmpeg installation plus `ffprobe` and `ffmpeg` on PATH
   with VP8 and libx264. On macOS the recorder temporarily points Playwright at the PATH
   encoder in its own scratch directory.
2. Try the walkthrough. The desktop run edits Mia Hall's summary and asks Evry about tasks.
   The phone run stops after sign-in and Overview.

   ```sh
   evf run -- bin/dev browser run -- node tools/qa/record.mjs tools/qa/walkthrough.mjs seat1 people-walkthrough T-1017 1440
   evf run -- bin/dev browser run -- node tools/qa/record.mjs tools/qa/walkthrough.mjs seat1 phone-signin T-1017 390
   ```

3. For your own check, copy `walkthrough.mjs` beside it. Keep the default async function and
   replace its steps. Use `page` for Playwright locators and assertions. Call `step("Open People")`
   as coverage begins and `problem("Save stayed disabled")` when an issue appears. Both mark
   the current video time. Finish the function normally to publish the recording.

   ```js
   step("Open People");
   await click(page.getByRole("link", { name: "People", exact: true }));
   await type(page.getByRole("searchbox", { name: "Search people" }), "Mia Hall");
   await wait(3000);
   ```

4. Replace the script path, seat, scenario and check ID in the command. Use letters,
   digits, underscores and hyphens. Choose 1440 (default) or 390 for the viewport width.
   Use `go("/signin")`, `click(locator)`, `type(locator, text)` and `press("PageDown")`
   for paced actions. Each pauses 1350 ms afterward. Typing clicks first and takes 175 ms
   per key. Append two numbers after the width to change those delays, e.g. `390 1500 200`.
   Use `wait(ms)` for extra reading time. Wait for slow results before moving on.
5. Open the printed MP4 and matching Markdown index in the main checkout's
   `.notes/qa-videos/`. A repeat with the same seat, scenario and check ID replaces both.
   Times are estimates scaled to the encoded duration. Check each mark at normal speed,
   correct any drift and add any problems spotted on playback with their mm:ss.
   Run `bin/app close` and, when finished with this local build, `bin/app down`.
