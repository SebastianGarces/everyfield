import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { section } from "./timeline.mjs";

function nextNumber(root) {
	const counter = join(root, ".last-id");
	let highest = existsSync(counter) ? Number(readFileSync(counter, "utf8")) : 0;
	for (const entry of readdirSync(root, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;
		const path = join(root, entry.name, "manifest.json");
		if (!existsSync(path)) continue;
		const manifest = JSON.parse(readFileSync(path, "utf8"));
		for (const { id } of manifest.recordings) {
			if (!/^QAV-\d{3,}$/.test(id)) throw Error("Invalid recording ID in " + path);
			highest = Math.max(highest, Number(id.slice(4)));
		}
	}
	if (!Number.isSafeInteger(highest + 1)) throw Error("Invalid QA recording counter");
	return highest + 1;
}

export async function publish(root, run, recording, marks, output) {
	const lock = join(root, ".publish-lock");
	const deadline = Date.now() + 30000;
	while (true) {
		try {
			mkdirSync(lock);
			break;
		} catch (error) {
			if (error.code !== "EEXIST" || Date.now() >= deadline) throw error;
			await wait(50);
		}
	}
	try {
		const directory = join(root, run.id);
		mkdirSync(directory, { recursive: true });
		const manifestPath = join(directory, "manifest.json");
		const indexPath = join(directory, "index.md");
		const destination = join(directory, recording.file);
		const manifest = existsSync(manifestPath)
			? JSON.parse(readFileSync(manifestPath, "utf8"))
			: { version: 1, run, recordings: [] };
		if (manifest.version !== 1 || manifest.run.build !== run.build || manifest.run.base_url !== run.base_url)
			throw Error("Choose a new run ID for a different app build or URL.");
		if (existsSync(destination) || manifest.recordings.some((clip) => clip.file === recording.file))
			throw Error("Already recorded. Choose a new run ID or filename.");
		const index = manifest.recordings.length
			? readFileSync(indexPath, "utf8")
			: `# ${run.title}\n\n${run.id} · ${run.started_at} · ${run.build} · ${run.base_url}\n`;
		const number = nextNumber(root);
		const clip = {
			id: "QAV-" + String(number).padStart(3, "0"),
			...recording,
			issues: marks.filter((mark) => mark.kind === "problem").map(({ at_s, text }) => ({ at_s, text })),
		};
		manifest.recordings.push(clip);
		const scratch = dirname(output);
		writeFileSync(join(scratch, "index.md"), index + section(clip, marks));
		writeFileSync(join(scratch, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
		writeFileSync(join(scratch, "counter"), String(number));
		renameSync(join(scratch, "counter"), join(root, ".last-id"));
		if (clip.screenshot) renameSync(join(scratch, clip.screenshot), join(directory, clip.screenshot));
		renameSync(output, destination);
		renameSync(join(scratch, "index.md"), indexPath);
		renameSync(join(scratch, "manifest.json"), manifestPath);
		return [destination, indexPath, manifestPath];
	} finally {
		rmdirSync(lock);
	}
}
