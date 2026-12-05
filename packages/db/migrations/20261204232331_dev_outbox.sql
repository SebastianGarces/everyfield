CREATE TABLE "dev_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sender" text NOT NULL,
	"recipient" text NOT NULL,
	"subject" text NOT NULL,
	"html" text NOT NULL,
	"body_text" text NOT NULL,
	"headers" jsonb,
	"scheduled_at" timestamp with time zone,
	"cancelled" boolean DEFAULT false NOT NULL,
	CONSTRAINT "dev_outbox_message_key" UNIQUE("message_id")
);
REVOKE ALL ON "dev_outbox" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE ON "dev_outbox" TO everyfield_runtime;
