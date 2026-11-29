import { parseArgs } from "node:util";
import { REPORT_SHAPE, runLoad, TEST_SHAPE } from "./harness.mts";
import { summarize, table } from "./summary.mts";

const { values } = parseArgs({
	options: {
		shape: { type: "string", default: "report" },
		keep: { type: "boolean" },
	},
});
const shape = values.shape === "test" ? TEST_SHAPE : REPORT_SHAPE;
const result = await runLoad(shape, { keep: values.keep, log: (line) => console.log(line) });
console.log(table(summarize(result)));
if (values.keep) console.log(`schema kept: ${result.schema}`);
process.exit(0);
