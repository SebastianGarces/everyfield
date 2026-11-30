import { existsSync, watch } from "node:fs";
import { join } from "node:path";

// Resolves once the test writes the release file into the census folder, which it does only after the census
// printed its limit diagnosis, so a suite that waits on it runs past the limit without any timer.
export function released(directory = process.env.CENSUS_FIXTURE) {
	const file = join(directory, "release");
	return new Promise((resolve) => {
		const watcher = watch(directory, () => existsSync(file) && done());
		const done = () => {
			watcher.close();
			resolve();
		};
		if (existsSync(file)) done();
	});
}
