import { test } from "node:test";
import { released } from "./released.mjs";

test("passes once released", () => released());
