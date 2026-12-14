import { randomUUID } from "node:crypto";
import { owner, sessionId } from "../../../packages/contracts/src/common/values.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import type { Database } from "../../../packages/db/src/client.ts";
import { createAttendanceWriter, meetingsWriter } from "../../../packages/domain/src/meetings/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

export async function seedVisionHistory(
	admin: Database,
	runtime: Database,
	context: { session: string; selected: { kind: "plant"; id: string } },
	guests: string[],
) {
	const ctx = { session: sessionId.parse(context.session), selected: owner.parse(context.selected) };
	const attendance = createAttendanceWriter({ reminders: async () => {} });
	const dates = await admin.execute<{ day: string }>(sql`
		WITH local AS (SELECT (now() AT TIME ZONE timezone)::date AS today FROM plant WHERE id = ${ctx.selected.id})
		SELECT (today + 1 + (4 - extract(dow FROM today + 1)::int + 7) % 7 - weeks * 7)::text AS day
		FROM local CROSS JOIN generate_series(4, 2, -1) weeks ORDER BY day`);
	for (const [index, { day }] of dates.rows.entries()) {
		const scheduled = await gatedTransaction(runtime, (tx) =>
			meetingsWriter.schedule(tx, ctx, {
				requestKey: randomUUID(),
				input: { type: "vision_meeting", title: `Vision night ${index + 1}`, date: day, time: "18:30", guests },
			}),
		);
		if (scheduled.status !== "ok") throw new Error("Could not schedule QA vision night");
		const meetingId = scheduled.value.meeting.id;
		await admin.execute(sql`UPDATE participation SET rsvp = 'confirmed', rsvp_at = ${day}::date - interval '1 day',
			rsvp_source = 'admin' WHERE meeting_id = ${meetingId}`);
		if (index === 1) continue;
		const finalized = await gatedTransaction(runtime, (tx) =>
			attendance.finalizeAttendance(tx, ctx, {
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: { meetingId, attendeeIds: index === 0 ? [] : guests },
			}),
		);
		if (finalized.status !== "ok") throw new Error("Could not finalize QA vision night");
	}
}

export const visionPrep = sql`
DO $seed$
DECLARE
  church plant;
  vision meeting;
  sunday uuid;
  family uuid;
  thursday date;
BEGIN
  SELECT * INTO STRICT church FROM plant WHERE name = 'Harvest Point (QA)';
  SELECT * INTO STRICT vision FROM meeting WHERE plant_id = church.id AND title = 'QA vision meeting';
  SELECT id INTO STRICT sunday FROM meeting WHERE plant_id = church.id AND title = 'QA orientation';
  IF (SELECT count(*) FROM meeting WHERE plant_id = church.id) <> 5 THEN
    RAISE EXCEPTION 'Expected a fresh Harvest Point QA seed';
  END IF;

  SELECT local_date + 14 INTO STRICT thursday FROM meeting WHERE plant_id = church.id AND vision_number = 3;
  UPDATE meeting SET local_date = thursday,
    starts_at = (thursday + local_time) AT TIME ZONE church.timezone
  WHERE id = vision.id;
  UPDATE meeting SET type = 'vision_meeting', title = 'Sunday vision gathering', vision_number = 5,
    local_date = thursday + 3, starts_at = (thursday + 3 + local_time) AT TIME ZONE church.timezone,
    venue_id = vision.venue_id, venue_name = vision.venue_name, venue_address = vision.venue_address,
    agenda_version = 1, agenda = jsonb_build_array(
      jsonb_build_object('id', gen_random_uuid(), 'title', 'Neighborhood stories', 'minutes', 10),
      jsonb_build_object('id', gen_random_uuid(), 'title', 'Meet the launch team', 'minutes', 15),
      jsonb_build_object('id', gen_random_uuid(), 'title', 'Questions and prayer', 'minutes', 5))
  WHERE id = sunday;

  DELETE FROM meeting_kit_item WHERE meeting_id = vision.id AND position >= 4;
  UPDATE meeting_kit_item SET checked = true, checked_at = now()
    WHERE meeting_id = vision.id AND position IN (0, 2);

  -- Pending means no reply. The RSVP contract accepts only confirmed and declined.
  UPDATE participation g SET rsvp = CASE p.display_name WHEN 'Sara Nunez' THEN 'confirmed' ELSE 'declined' END,
    rsvp_at = now(), rsvp_source = 'admin'
  FROM person p WHERE g.meeting_id = vision.id AND g.person_id = p.id AND p.display_name IN ('Sara Nunez', 'Leo Pratt');

  INSERT INTO household(plant_id, name) VALUES (church.id, 'Garcia') RETURNING id INTO family;
  INSERT INTO person(tenant_id, plant_id, household_id, household_role, display_name, email, source, created_at, state,
    stage, adult_classification, commitment_state, pipeline_position)
  SELECT church.id, church.id, family, family_role, first_name || ' Garcia', lower(first_name) || '.garcia@example.test',
    'other', now(), 'live', 'prospect', 'adult', 'unknown', 500
  FROM (VALUES ('Ana', 'head'), ('Luis', 'spouse')) names(first_name, family_role);

  INSERT INTO person(tenant_id, plant_id, display_name, source, created_at, state,
    stage, adult_classification, commitment_state, pipeline_position)
  VALUES (church.id, church.id, 'Luis', 'other', now(), 'live', 'attendee', 'adult', 'unknown', 500);
END
$seed$;`;
