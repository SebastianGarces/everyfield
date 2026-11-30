CREATE TABLE "wiki_default_source" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"plant_id" uuid NOT NULL,
	"organization_id" uuid,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "wiki_default_source_key" UNIQUE("account_id","plant_id")
);
ALTER TABLE "wiki_default_source" ADD CONSTRAINT "wiki_default_source_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "wiki_default_source" ADD CONSTRAINT "wiki_default_source_plant_id_plant_id_fk" FOREIGN KEY ("plant_id") REFERENCES "plant"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "wiki_default_source" ADD CONSTRAINT "wiki_default_source_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE cascade ON UPDATE no action;
CREATE INDEX "wiki_default_source_plant" ON "wiki_default_source" USING btree ("plant_id");
CREATE INDEX "wiki_default_source_organization" ON "wiki_default_source" USING btree ("organization_id");
REVOKE ALL ON "wiki_default_source" FROM everyfield_runtime, everyfield_cleanup;
GRANT SELECT,INSERT,UPDATE,DELETE ON "wiki_default_source" TO everyfield_runtime;
