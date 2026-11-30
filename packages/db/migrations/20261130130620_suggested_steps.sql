ALTER TABLE "task" ADD COLUMN "step_key" text;
CREATE UNIQUE INDEX "task_uq_6" ON "task" USING btree ("plant_id","step_key") WHERE ((step_key IS NOT NULL) AND (deleted_at IS NULL));
ALTER TABLE "task" ADD CONSTRAINT "task_ck_12" CHECK (((step_key IS NULL) OR (parent_id IS NULL)));