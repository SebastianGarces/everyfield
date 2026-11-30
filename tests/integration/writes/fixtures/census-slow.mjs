import { test } from "node:test";
import { setTimeout } from "node:timers/promises";

test("passes after a while", () => setTimeout(Number(process.env.CENSUS_LATE_MS)));
