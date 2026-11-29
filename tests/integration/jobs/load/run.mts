import { parseArgs } from "node:util";
import { writeFile } from "node:fs/promises";
import { REPORT_SHAPE, runLoad, TEST_SHAPE } from "./harness.mts";
import { summarize, table } from "./summary.mts";

const { values } = parseArgs({
	options: {
		shape: { type: "string", default: "report" },
		out: { type: "string" },
		keep: { type: "boolean" },
		quiet: { type: "boolean" },
	},
});
const shape = values.shape === "test" ? TEST_SHAPE : REPORT_SHAPE;
const result = await runLoad(shape, { keep: values.keep, log: values.quiet ? undefined : (line) => console.log(line) });
const summary = summarize(result);
console.log(table(summary));
if (values.keep) console.log(`schema kept: ${result.schema}`);
if (values.out) await writeFile(values.out, JSON.stringify({ result, summary }, null, "\t"));
process.exit(0);
