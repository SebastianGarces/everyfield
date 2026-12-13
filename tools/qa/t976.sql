-- Apply once with psql to the disposable local app's Hope QA seed.
\set ON_ERROR_STOP on
BEGIN;
SELECT id AS church, (now() AT TIME ZONE timezone)::date AS today, timezone AS zone
FROM plant WHERE name='Hope Fellowship (QA)' AND current_database()='everyfield_ci' \gset
SELECT account_id AS planter FROM seat WHERE plant_id=:'church' AND role='owner' \gset
UPDATE task SET status='complete', completed_at=now()
WHERE plant_id=:'church' AND category='general' AND status!='complete'
AND title NOT IN ('Submit the insurance forms','Call the worship leader','Review the volunteer schedule',
                  'Buy coffee for Sunday','Pray for the launch');
UPDATE task_assignee SET account_id=(SELECT account_id FROM seat WHERE plant_id=:'church' AND role='admin')
WHERE task_id=(SELECT id FROM task WHERE plant_id=:'church' AND title='Follow up with Daniel Cruz');
UPDATE person SET notes='Prefers morning calls.' WHERE plant_id=:'church' AND display_name='Jessica Wu';
UPDATE person SET linked_account_id=NULL WHERE plant_id=:'church' AND display_name='Alex Rivera';
UPDATE person SET linked_account_id=(SELECT s.account_id FROM seat s JOIN account a ON a.id=s.account_id
  JOIN auth_user u ON u.id=a.auth_user_id WHERE s.plant_id=:'church' AND u.name='Carlos Mendez')
WHERE plant_id=:'church' AND display_name='Carlos Mendez';

SELECT id AS last_meeting FROM meeting WHERE plant_id=:'church' AND status='completed'
AND local_date=:'today'::date-1 \gset
DELETE FROM participation r USING person p WHERE r.person_id=p.id AND meeting_id=:'last_meeting'
AND p.display_name NOT IN ('Hannah Barnes','Gavin Barnes','Isaac Barnes');
INSERT INTO participation(plant_id,meeting_id,person_id,roster_member,presence,classification)
SELECT m.plant_id,m.id,p.id,false,'attended','first_time' FROM meeting m JOIN person p ON p.plant_id=m.plant_id
WHERE m.plant_id=:'church' AND m.status='completed' AND m.local_date=:'today'::date-4 AND p.display_name='Isaac Barnes';
UPDATE participation SET classification='returning' WHERE meeting_id=:'last_meeting'
AND person_id=(SELECT id FROM person WHERE plant_id=:'church' AND display_name='Isaac Barnes');

INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,
                   eligible_at,created_at,schedule_date,timezone)
SELECT gen_random_uuid(),:'church',:'planter',category,purpose,:'church'||'/'||CASE WHEN category='task' THEN 'task_due' ELSE 'meeting_announcement' END||'/'||source_id,source_id,1,label,at_time,at_time,due,:'zone'
FROM (SELECT 'task' category,'task_due' purpose,id source_id,title||' is due' label,due_date due FROM task
      WHERE plant_id=:'church' AND title IN ('Call the worship leader','Review the volunteer schedule')
      UNION ALL SELECT 'meeting','meeting_invitation',:'last_meeting','Vision meeting at 6 PM',NULL) notices
CROSS JOIN (SELECT ((:'today'::date-(extract(isodow from :'today'::date)::int+1)%7)+time '06:00') AT TIME ZONE :'zone' at_time) weekend;
COMMIT;
