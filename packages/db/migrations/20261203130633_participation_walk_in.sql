ALTER TABLE "participation" ADD COLUMN "walk_in" boolean DEFAULT false NOT NULL;
UPDATE participation g SET walk_in = true
 WHERE g.id::text IN (SELECT a.result->'guest'->>'id' FROM audit_event a
   WHERE a.request_identity->>'operation' = 'meetings.createWalkInContact' AND a.result->'guest'->>'id' IS NOT NULL)
 OR EXISTS (SELECT 1 FROM audit_event a
   WHERE a.tenant_id = g.plant_id AND a.subject_id = g.meeting_id AND a.metadata->>'event' = 'attendance_changed'
   AND a.before_value->'presence'->(g.person_id::text) = 'null'::jsonb);
SET CONSTRAINTS ALL IMMEDIATE;
