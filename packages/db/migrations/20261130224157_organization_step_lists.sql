ALTER TABLE "article_revision" ADD COLUMN "steps" jsonb;
ALTER TABLE "task" ADD COLUMN "step_organization_id" uuid;
ALTER TABLE "task" ADD CONSTRAINT "task_fk_15" FOREIGN KEY ("step_organization_id") REFERENCES "organization"("id") ON DELETE restrict ON UPDATE no action;
ALTER TABLE "article_revision" ADD CONSTRAINT "article_revision_ck_4" CHECK (((steps IS NULL) OR ((tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid) AND (jsonb_typeof(steps) = 'array'::text))));
ALTER TABLE "task" ADD CONSTRAINT "task_ck_13" CHECK (((step_organization_id IS NULL) OR (step_key IS NOT NULL)));