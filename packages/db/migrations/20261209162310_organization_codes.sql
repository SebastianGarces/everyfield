CREATE TABLE "organization_code" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"max_uses" integer NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "organization_code_pkey" PRIMARY KEY("id"),
	CONSTRAINT "organization_code_code_key" UNIQUE("code"),
	CONSTRAINT "organization_code_code" CHECK ((code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'::text)),
	CONSTRAINT "organization_code_uses" CHECK (((max_uses >= 2) AND (max_uses <= 500))),
	CONSTRAINT "organization_code_expiry" CHECK ((expires_at > created_at)),
	CONSTRAINT "organization_code_revoked" CHECK (((revoked_at IS NULL) OR (revoked_at >= created_at)))
);

CREATE TABLE "organization_code_use" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"code_id" uuid NOT NULL,
	"account_id" uuid,
	"used_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"affiliation_id" uuid,
	CONSTRAINT "organization_code_use_pkey" PRIMARY KEY("id"),
	CONSTRAINT "organization_code_use_account_key" UNIQUE("account_id")
);

ALTER TABLE "organization_code" ADD CONSTRAINT "organization_code_organization_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "organization_code" ADD CONSTRAINT "organization_code_created_by_fk" FOREIGN KEY ("created_by") REFERENCES "account"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "organization_code_use" ADD CONSTRAINT "organization_code_use_code_fk" FOREIGN KEY ("code_id") REFERENCES "organization_code"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "organization_code_use" ADD CONSTRAINT "organization_code_use_account_fk" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "organization_code_use" ADD CONSTRAINT "organization_code_use_affiliation_fk" FOREIGN KEY ("affiliation_id") REFERENCES "affiliation"("id") ON DELETE set null ON UPDATE no action;
CREATE INDEX "organization_code_organization" ON "organization_code" USING btree ("organization_id");
CREATE INDEX "organization_code_use_code" ON "organization_code_use" USING btree ("code_id");
CREATE INDEX "organization_code_use_affiliation" ON "organization_code_use" USING btree ("affiliation_id");
REVOKE ALL ON "organization_code" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE ON "organization_code" TO everyfield_runtime;
REVOKE ALL ON "organization_code_use" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE,DELETE ON "organization_code_use" TO everyfield_runtime;
