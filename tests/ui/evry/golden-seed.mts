import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { createHmac } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
	JOHNSON_STATES,
	NOW,
	PLANT,
	SEATS,
	seedGolden,
	setJohnsonCall,
	taskId,
	type JohnsonState,
} from "../../evry/evals/golden-church.mts";
import { fixturePath } from "../setup.mjs";
import { dropSeed, openSeedEnvironment, writeFixture } from "../seed-env.mts";

const ENV_FILE = fileURLToPath(new URL("../../../apps/web/.env.local", import.meta.url));

function shiftDays() {
	const local = (at: Date) => at.toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
	return Math.round((Date.parse(local(new Date())) - Date.parse(local(NOW))) / 86_400_000);
}
function cookie(origin: string, token: string, secret: string) {
	const signature = createHmac("sha256", secret).update(token).digest("base64");
	const name = origin.startsWith("https:") ? "__Secure-better-auth.session_token" : "better-auth.session_token";
	return `${name}=${encodeURIComponent(`${token}.${signature}`)}`;
}

async function up(origin: string) {
	const env = await openSeedEnvironment(origin);
	try {
		const days = shiftDays();
		await seedGolden(env.admin as Parameters<typeof seedGolden>[0], { shiftDays: days, preview: true });
		await env.admin.execute(
			sql`UPDATE auth_session SET expires_at=clock_timestamp()+interval '14 days' WHERE token LIKE 'golden-%'`,
		);
		if (!/^EVRY_SCRIPTED_MODEL=1$/m.test(readFileSync(ENV_FILE, "utf8")))
			appendFileSync(ENV_FILE, "EVRY_SCRIPTED_MODEL=1\n");
		const cookies = Object.fromEntries(
			(["owner", "admin", "member", "org"] as const).map((who) => [who, cookie(origin, `golden-${who}`, env.secret)]),
		);
		const fixture = writeFixture("golden", env.schema, { origin, plant: PLANT, shiftDays: days, cookies });
		console.log(JSON.stringify({ schema: env.schema, fresh: env.fresh, shiftDays: days, fixture }));
	} finally {
		await env.close();
	}
}

async function state(fact: string, value: string) {
	const { origin } = JSON.parse(readFileSync(fixturePath("golden"), "utf8")) as { origin: string };
	const env = await openSeedEnvironment(origin);
	const run = (q: ReturnType<typeof sql>) => env.admin.execute(q);
	try {
		if (fact === "johnsons") {
			if (!(JOHNSON_STATES as readonly string[]).includes(value))
				throw Error("johnsons contacted|attempted|admin|none");
			const { shiftDays } = JSON.parse(readFileSync(fixturePath("golden"), "utf8")) as { shiftDays: number };
			await setJohnsonCall(run, value as JohnsonState, shiftDays);
		} else if (fact === "daniel") {
			await run(sql`DELETE FROM task_assignee WHERE task_id=${taskId("daniel")}`);
			if (value === "ana")
				await run(
					sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${PLANT},${taskId("daniel")},${SEATS.ana.account})`,
				);
			else if (value !== "none") throw Error("daniel ana|none");
			await run(sql`UPDATE task SET revision=revision+1 WHERE id=${taskId("daniel")}`);
		} else throw Error("Usage: golden-seed.mts johnsons … | daniel …");
		console.log(JSON.stringify({ [fact]: value }));
	} finally {
		await env.close();
	}
}

const [action, ...args] = process.argv.slice(2);
if (action === "up") await up(args[0] ?? "");
else if (action === "down") console.log(JSON.stringify(await dropSeed("golden")));
else if (action === "johnsons" || action === "daniel") await state(action, args[0] ?? "");
else throw Error("Usage: golden-seed.mts up <preview-url> | johnsons <state> | daniel <state> | down");
