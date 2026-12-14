import assert from "node:assert/strict";
import test from "node:test";
import { timeline } from "../timeline.mjs";

test("INV-qa: index links the recording and timestamps steps and problems from its start", () => {
	let clock = 57000;
	const index = timeline("seat3-people-edit-G12", () => clock);
	index.step("Open People");
	clock += 54000;
	index.problem("Save is disabled");
	clock += 1800;
	index.step("Retry");
	assert.equal(
		index.markdown(90000, 100),
		`# [seat3-people-edit-G12.mp4](seat3-people-edit-G12.mp4)

- 00:00  Open People
- 01:00  **Problem** — Save is disabled
- 01:02  Retry
`,
	);
});
