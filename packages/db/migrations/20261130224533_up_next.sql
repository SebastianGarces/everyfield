CREATE TABLE "up_next_plant" (
	"plant_id" uuid PRIMARY KEY NOT NULL,
	"releases" integer NOT NULL,
	"swept_at" timestamp with time zone,
	"dismissed_phase" integer,
	"dismissed_at" timestamp with time zone,
	CONSTRAINT "up_next_plant_releases" CHECK (releases >= 0),
	CONSTRAINT "up_next_plant_dismissed" CHECK ((dismissed_phase IS NULL) = (dismissed_at IS NULL))
);
CREATE TABLE "up_next_step" (
	"plant_id" uuid NOT NULL,
	"step_key" text NOT NULL,
	"phase" integer NOT NULL,
	"cause" text NOT NULL,
	"release_number" integer NOT NULL,
	"after_move" boolean NOT NULL,
	"released_at" timestamp with time zone NOT NULL,
	"answer" text,
	"answered_at" timestamp with time zone,
	"answered_phase" integer,
	CONSTRAINT "up_next_step_pkey" PRIMARY KEY("plant_id","step_key"),
	CONSTRAINT "up_next_step_cause" CHECK (cause IN ('phase','launch_sunday','first_vision_meeting','step','sign')),
	CONSTRAINT "up_next_step_answer" CHECK (answer IS NULL OR answer IN ('later','declined')),
	CONSTRAINT "up_next_step_answered" CHECK ((answer IS NULL) = (answered_at IS NULL) AND (answer IS NULL) = (answered_phase IS NULL))
);
ALTER TABLE "notice" DROP CONSTRAINT "notice_ck_2";ALTER TABLE "notification_preference" DROP CONSTRAINT "notification_preference_ck_1";ALTER TABLE "up_next_plant" ADD CONSTRAINT "up_next_plant_plant_id_plant_id_fk" FOREIGN KEY ("plant_id") REFERENCES "plant"("id") ON DELETE cascade ON UPDATE no action;ALTER TABLE "up_next_step" ADD CONSTRAINT "up_next_step_plant_id_plant_id_fk" FOREIGN KEY ("plant_id") REFERENCES "plant"("id") ON DELETE cascade ON UPDATE no action;CREATE INDEX "up_next_step_release" ON "up_next_step" USING btree ("plant_id","released_at");ALTER TABLE "notice" ADD CONSTRAINT "notice_ck_2" CHECK ((purpose = ANY (ARRAY['answer_review'::text, 'communication_unsubscribed'::text, 'insight_available'::text, 'launch_milestone'::text, 'meeting_evaluation'::text, 'meeting_invitation'::text, 'meeting_reminder'::text, 'oversight_digest'::text, 'phase_offer'::text, 'phase_transition'::text, 'planter_digest'::text, 'reference_update'::text, 'relationship_decision'::text, 'relationship_invitation'::text, 'residency_confirmation'::text, 'residency_feedback'::text, 'task_assignment'::text, 'task_due'::text, 'up_next'::text])));ALTER TABLE "notification_preference" ADD CONSTRAINT "notification_preference_ck_1" CHECK (category IN ('task_due','task_overdue','meeting_announcement','meeting_reminder','planter_digest','oversight_digest','relationship_milestone','sharing_milestone','phase_milestone','launch_milestone','wiki_upstream_review','scheduled_email_unsubscribe','residency_confirmation','residency_feedback','answer_review','up_next'));
REVOKE ALL ON "up_next_plant" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE,DELETE ON "up_next_plant" TO everyfield_runtime;
REVOKE ALL ON "up_next_step" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE,DELETE ON "up_next_step" TO everyfield_runtime;
