import { test } from "node:test";
import { setTimeout } from "node:timers/promises";

test("fails after a while", async () => {
	await setTimeout(Number(process.env.CENSUS_LATE_MS));
	throw Error("planted late failure");
});
