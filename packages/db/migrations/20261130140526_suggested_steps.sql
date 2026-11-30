ALTER TABLE "task" ADD COLUMN "step_key" text;
ALTER TABLE "task" ADD CONSTRAINT "task_ck_12" CHECK (((step_key IS NULL) OR (parent_id IS NULL)));