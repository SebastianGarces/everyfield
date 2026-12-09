CREATE TABLE "early_access_invitation" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"max_uses" integer NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "early_access_invitation_pkey" PRIMARY KEY("id"),
	CONSTRAINT "early_access_invitation_code_key" UNIQUE("code"),
	CONSTRAINT "early_access_invitation_code" CHECK ((code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'::text)),
	CONSTRAINT "early_access_invitation_uses" CHECK (((max_uses >= 1) AND (max_uses <= 500))),
	CONSTRAINT "early_access_invitation_expiry" CHECK ((expires_at > created_at)),
	CONSTRAINT "early_access_invitation_revoked" CHECK (((revoked_at IS NULL) OR (revoked_at >= created_at)))
);
CREATE TABLE "early_access_invitation_use" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"account_id" uuid,
	"used_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "early_access_invitation_use_pkey" PRIMARY KEY("id"),
	CONSTRAINT "early_access_invitation_use_account_key" UNIQUE("account_id")
);
ALTER TABLE "admission_attempt" DROP CONSTRAINT "admission_attempt_ck_0";
ALTER TABLE "invitation" ADD COLUMN "code" text;
ALTER TABLE "early_access_invitation" ADD CONSTRAINT "early_access_invitation_created_by_fk" FOREIGN KEY ("created_by") REFERENCES "account"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "early_access_invitation_use" ADD CONSTRAINT "early_access_invitation_use_invitation_fk" FOREIGN KEY ("invitation_id") REFERENCES "early_access_invitation"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "early_access_invitation_use" ADD CONSTRAINT "early_access_invitation_use_account_fk" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE set null ON UPDATE no action;
CREATE INDEX "early_access_invitation_use_invitation" ON "early_access_invitation_use" USING btree ("invitation_id");
ALTER TABLE "admission_attempt" ADD CONSTRAINT "admission_attempt_ck_0" CHECK ((kind = ANY (ARRAY['login'::text, 'password_change'::text, 'registration'::text, 'reset'::text, 'email_change'::text, 'seat_invite'::text, 'relationship_invite'::text, 'invitation_code'::text])));
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_code" CHECK (((code IS NULL) OR ((purpose = 'seat'::text) AND (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'::text))));
REVOKE ALL ON "early_access_invitation" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE ON "early_access_invitation" TO everyfield_runtime;
REVOKE ALL ON "early_access_invitation_use" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE,DELETE ON "early_access_invitation_use" TO everyfield_runtime;
