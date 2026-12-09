import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import type { Database } from "../../../packages/db/src/client.ts";
import { ACTOR_SPECS, PEOPLE, PLANT } from "./golden-church.mts";

const id = (n: number) => `5b6d1f0e-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
export const VISIONS = {
	nightFive: id(0xd5105),
	qa: id(0xd5201),
	parkSeptember: id(0xd5202),
	parkOctober: id(0xd5203),
} as const;

const day = (from: string, days: number) => new Date(Date.parse(`${from}T12:00:00Z`) + days * 86_400_000);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const crowd = PEOPLE.filter((p) => p.state === "live" && p.stage === "prospect");

type Night = { id: string; title: string; date: string; time: string; status: string };
type Attendance = { firstTime: number; returning: number };

export async function seedVisions(admin: Database) {
	const run = (q: ReturnType<typeof sql>) => admin.execute(q);
	const owner = ACTOR_SPECS.owner.account;
	const nights: Night[] = Array.from({ length: 34 }, (_, k) => {
		const date = iso(day("2026-09-17", 7 * k));
		return {
			id: k === 4 ? VISIONS.nightFive : id(0xd5101 + k),
			title: `Vision night ${k + 1}`,
			date,
			time: "19:00",
			status: date < "2026-11-09" ? "completed" : "planning",
		};
	});
	const others: Night[] = [
		{ id: VISIONS.qa, title: "QA5-S5 Vision night", date: "2026-11-14", time: "18:00", status: "ready" },
		{
			id: VISIONS.parkSeptember,
			title: "Vision night at the park",
			date: "2026-09-26",
			time: "17:00",
			status: "completed",
		},
		{
			id: VISIONS.parkOctober,
			title: "Vision night at the park",
			date: "2026-10-24",
			time: "17:00",
			status: "completed",
		},
	];
	for (const m of [...nights, ...others])
		await run(sql`INSERT INTO meeting(id,plant_id,type,title,creator_id,local_date,local_time,timezone,starts_at,resolver_version,status,
				attendance_revision,actual_occurrence_at)
			VALUES(${m.id},${PLANT},'vision_meeting',${m.title},${owner},${m.date}::date,${m.time}::time,'America/Chicago',
				(${m.date}::date + ${m.time}::time) AT TIME ZONE 'America/Chicago','1',${m.status},1,
				CASE WHEN ${m.status} = 'completed' THEN (${m.date}::date + ${m.time}::time) AT TIME ZONE 'America/Chicago' END)`);
	let guest = 0xd5400;
	const finalize = async (meeting: string, at: string, counts: Attendance) => {
		const people = crowd.slice(0, counts.firstTime + counts.returning);
		for (const [k, p] of people.entries())
			await run(sql`INSERT INTO participation(id,plant_id,meeting_id,person_id,roster_member,rsvp,presence,classification,
					classification_stage,classification_as_of,actual_occurrence_at)
				VALUES(${id(++guest)},${PLANT},${meeting},${p.id},false,'pending','attended',
					${k < counts.firstTime ? "first_time" : "returning"},'prospect',${at}::timestamptz,${at}::timestamptz)`);
		await run(sql`UPDATE meeting SET finalized_at=${at}::timestamptz,finalized_revision=1 WHERE id=${meeting}`);
	};
	await finalize(VISIONS.nightFive, "2026-10-16T03:00:00Z", { firstTime: 9, returning: 3 });
	await finalize(VISIONS.qa, "2026-11-08T20:00:00Z", { firstTime: 3, returning: 2 });
	await finalize(VISIONS.parkSeptember, "2026-09-27T02:00:00Z", { firstTime: 7, returning: 0 });
	await finalize(VISIONS.parkOctober, "2026-10-25T02:00:00Z", { firstTime: 6, returning: 3 });
}
