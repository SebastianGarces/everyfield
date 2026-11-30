import { existsSync, watch } from "node:fs";
import { join } from "node:path";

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
