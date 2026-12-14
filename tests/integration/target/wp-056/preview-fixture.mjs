import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";

// Seats deny reads of every .env* file. Supply only the disposable checkout's
// input to the preview child. Missing input would produce the same refusal.
const settings = join(process.cwd(), "apps/web/.env.local");
const { existsSync, readFileSync } = fs;
fs.existsSync = (path) => path === settings || existsSync(path);
fs.readFileSync = (path, options) => {
	if (path !== settings) return readFileSync(path, options);
	const value = readFileSync("preview.fixture", options);
	console.log("preview fixture read");
	return value;
};
syncBuiltinESMExports();
