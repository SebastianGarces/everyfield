CREATE TABLE "task_invitee" (
	"plant_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"added_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "task_invitee_pkey" PRIMARY KEY("task_id")
);
ALTER TABLE "task_invitee" ADD CONSTRAINT "task_invitee_task_fk" FOREIGN KEY ("task_id","plant_id") REFERENCES "task"("id","plant_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "task_invitee" ADD CONSTRAINT "task_invitee_invitation_fk" FOREIGN KEY ("invitation_id","plant_id") REFERENCES "invitation"("id","tenant_id") ON DELETE cascade ON UPDATE no action;
CREATE INDEX "task_invitee_invitation" ON "task_invitee" USING btree ("invitation_id");
REVOKE ALL ON "task_invitee" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT ON "task_invitee" TO everyfield_runtime;