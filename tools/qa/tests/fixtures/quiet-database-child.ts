import test from "node:test";
import { spawn } from "node:child_process";
import { source, startQuietDatabase } from "../fixtures.ts";

const started = () => console.log(startQuietDatabase(source, "cleanup").container);
const mode = process.argv[2];
if (mode === "fail")
	test("fails after its database started", () => {
		started();
		throw new Error("the QA test failed");
	});
else {
	// EOF follows the whole chain, even when the test worker is killed.
	process.stdin.on("end", () => process.exit(0)).resume();
	if (mode === "parent") {
		const child = spawn(process.execPath, [import.meta.filename, "wait"], { stdio: ["pipe", "inherit", "inherit"] });
		child.on("exit", (code) => process.exit(code ?? 1));
	} else started();
}
