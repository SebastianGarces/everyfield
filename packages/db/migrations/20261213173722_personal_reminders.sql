CREATE TABLE "personal_reminder" (
	"task_id" uuid PRIMARY KEY NOT NULL,
	"plant_id" uuid NOT NULL,
	"series_id" uuid,
	"account_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminder_delivery" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"device_id" uuid NOT NULL,
	"notice_id" uuid NOT NULL,
	"retry_at" timestamp with time zone,
	"received_at" timestamp with time zone,
	CONSTRAINT "reminder_delivery_once" UNIQUE("device_id","notice_id")
);
--> statement-breakpoint
CREATE TABLE "reminder_device" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"plant_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"enrolled_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "reminder_device_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
ALTER TABLE "personal_reminder" ADD CONSTRAINT "personal_reminder_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_reminder" ADD CONSTRAINT "personal_reminder_task" FOREIGN KEY ("task_id","plant_id") REFERENCES "task"("id","plant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_reminder" ADD CONSTRAINT "personal_reminder_series_owner" FOREIGN KEY ("series_id","plant_id") REFERENCES "recurrence"("id","plant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_delivery" ADD CONSTRAINT "reminder_delivery_device_id_reminder_device_id_fk" FOREIGN KEY ("device_id") REFERENCES "reminder_device"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_delivery" ADD CONSTRAINT "reminder_delivery_notice_id_notice_id_fk" FOREIGN KEY ("notice_id") REFERENCES "notice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_device" ADD CONSTRAINT "reminder_device_session_id_auth_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "auth_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_device" ADD CONSTRAINT "reminder_device_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_device" ADD CONSTRAINT "reminder_device_plant_id_plant_id_fk" FOREIGN KEY ("plant_id") REFERENCES "plant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "personal_reminder_series" ON "personal_reminder" USING btree ("series_id");
REVOKE ALL ON personal_reminder, reminder_device, reminder_delivery FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT, INSERT ON personal_reminder TO everyfield_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON reminder_device TO everyfield_runtime;
GRANT SELECT, INSERT, UPDATE ON reminder_delivery TO everyfield_runtime;
