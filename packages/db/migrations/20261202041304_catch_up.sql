CREATE TABLE "catch_up_step" (
	"plant_id" uuid NOT NULL,
	"step_key" text NOT NULL,
	"answer" text NOT NULL,
	"answered_at" timestamp with time zone NOT NULL,
	CONSTRAINT "catch_up_step_pkey" PRIMARY KEY("plant_id","step_key"),
	CONSTRAINT "catch_up_step_answer" CHECK (answer IN ('done','declined'))
);
ALTER TABLE "up_next_plant" ADD COLUMN "catch_up_dismissed_at" timestamp with time zone;ALTER TABLE "catch_up_step" ADD CONSTRAINT "catch_up_step_plant_id_plant_id_fk" FOREIGN KEY ("plant_id") REFERENCES "plant"("id") ON DELETE cascade ON UPDATE no action;
REVOKE ALL ON "catch_up_step" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE,DELETE ON "catch_up_step" TO everyfield_runtime;