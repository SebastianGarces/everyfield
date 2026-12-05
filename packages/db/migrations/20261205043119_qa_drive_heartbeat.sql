CREATE TABLE "qa_drive_heartbeat" (
	"id" uuid DEFAULT '00000000-0000-0000-0000-000000000000'::uuid NOT NULL,
	"heard_at" timestamp with time zone NOT NULL,
	CONSTRAINT "qa_drive_heartbeat_pkey" PRIMARY KEY("id"),
	CONSTRAINT "qa_drive_heartbeat_one_row" CHECK (id = '00000000-0000-0000-0000-000000000000'::uuid)
);
REVOKE ALL ON "qa_drive_heartbeat" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE ON "qa_drive_heartbeat" TO everyfield_runtime;
