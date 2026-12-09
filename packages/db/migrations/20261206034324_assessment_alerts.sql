ALTER TABLE "assessment_run" ADD COLUMN "alerts" jsonb;
ALTER TABLE "assessment_run" ADD CONSTRAINT "assessment_run_alerts" CHECK (((alerts IS NULL) OR ((outcome = 'published'::text) AND (jsonb_typeof(alerts) = 'array'::text))));
CREATE TRIGGER published_alerts BEFORE UPDATE ON "assessment_run" FOR EACH ROW WHEN (OLD.outcome = 'published') EXECUTE FUNCTION freeze_fields('alerts');
