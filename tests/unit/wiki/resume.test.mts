import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { resumeArticle } from "../../../apps/web/src/features/wiki/model.ts";

test("INV-wiki-resume: the index keeps the last visit while a reader resumes the latest other unfinished article", () => {
	const recent = [
		{ articleId: "done", completed: true },
		{ articleId: "open", completed: false },
		{ articleId: "partial", completed: false },
		{ articleId: "older", completed: false },
	];
	assert.equal(resumeArticle(recent)?.articleId, "done");
	assert.equal(resumeArticle(recent, "open")?.articleId, "partial");
	assert.equal(resumeArticle(recent.slice(0, 2), "open"), undefined);
	assert.equal(resumeArticle([]), undefined);
});
