// Run once after a fresh bin/app up with node tools/qa/fixtures/evry-meetings.ts.
// Use the Owner of Harvest Point for MON-02 and PREP-01 through PREP-05.
import { execFileSync } from "node:child_process";
import { readLocalApp, repoAt } from "../../app/state.ts";

const app = readLocalApp(repoAt(process.cwd()));
if (app?.phase !== "ready" || !/^evf-app-[a-f0-9]{12}$/.test(app.container)) {
	throw new Error("Start this worktree's disposable QA app with bin/app up first.");
}

const fixture = `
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
  IF (SELECT count(*) FROM meeting WHERE plant_id = church.id) <> 2 THEN
    RAISE EXCEPTION 'Expected a fresh Harvest Point QA seed';
  END IF;

  -- The next Thursday and the Sunday immediately following it, even across a clock change.
  thursday := (now() AT TIME ZONE church.timezone)::date;
  thursday := thursday + 1 + (4 - extract(dow FROM thursday + 1)::int + 7) % 7;
  UPDATE meeting SET local_date = thursday, vision_number = 4,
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

  -- Both a finalized zero and an unfinalized meeting have affirmative RSVPs.
  WITH dates AS (
    SELECT n, thursday - 7 * (5 - n) AS day FROM generate_series(1, 3) n
  ), past AS (
    INSERT INTO meeting(plant_id, type, vision_number, title, creator_id, local_date, local_time, timezone,
      starts_at, resolver_version, status, attendance_revision, finalized_revision, finalized_at)
    SELECT church.id, vision.type, n, 'Vision night ' || n, vision.creator_id, day, vision.local_time,
      church.timezone, (day + vision.local_time) AT TIME ZONE church.timezone, vision.resolver_version,
      CASE WHEN n = 2 THEN 'planning' ELSE 'completed' END, 2, CASE WHEN n <> 2 THEN 2 END,
      CASE WHEN n <> 2 THEN (day + time '20:00') AT TIME ZONE church.timezone END
    FROM dates RETURNING id, vision_number, starts_at
  )
  INSERT INTO participation(plant_id, meeting_id, person_id, roster_member, rsvp, rsvp_at, rsvp_source, presence, classification)
  SELECT church.id, past.id, g.person_id, false, 'confirmed', past.starts_at - interval '1 day', 'admin',
    CASE WHEN past.vision_number = 3 THEN 'attended' ELSE 'absent' END,
    CASE WHEN past.vision_number = 3 THEN 'first_time' END
  FROM past CROSS JOIN participation g WHERE g.meeting_id = vision.id;
END
$seed$;`;

execFileSync(
	"docker",
	["exec", "-i", app.container, "psql", "-X", "-U", "ci", "-d", "everyfield_ci", "-v", "ON_ERROR_STOP=1"],
	{
		input: fixture,
		stdio: ["pipe", "inherit", "inherit"],
	},
);
