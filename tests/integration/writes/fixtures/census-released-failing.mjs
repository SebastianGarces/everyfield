import { test } from "node:test";
import { released } from "./released.mjs";

test("fails once released", async () => {
	await released();
	throw Error("planted late failure");
});
