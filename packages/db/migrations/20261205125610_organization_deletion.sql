ALTER TABLE "audit_event" DROP CONSTRAINT "audit_action";
ALTER TABLE "lifecycle_witness" DROP CONSTRAINT "lifecycle_witness_ck_3";
ALTER TABLE "lifecycle_witness" ADD COLUMN "organization_id" uuid;
ALTER TABLE "lifecycle_witness" ADD CONSTRAINT "lifecycle_witness_fk_7" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE restrict ON UPDATE no action;
CREATE INDEX "lifecycle_witness_ref_5" ON "lifecycle_witness" USING btree ("organization_id");
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_action" CHECK ((action IN ('account.deletion_requested','affiliation.approved','affiliation.ended','attestation.corrected','attestation.recorded','branding.changed','communication.draft_deleted','communication.draft_saved','communication.rescheduled','communication.scheduled','communication.send_intended','communication.template_archived','communication.template_created','communication.template_deleted','communication.template_forked','communication.template_updated','deletion.cancelled','deletion.live_purge_completed','development.enrolled','development.enrollment_updated','development.feedback_recorded','development.milestone_confirmed','development.milestone_marked','development.milestone_recorded','development.plan_saved','development.program_created','development.version_applied','development.version_published','documents.archived','documents.church_archived','documents.church_restored','documents.branding_changed','documents.copied','documents.created_from_template','documents.designated','documents.export_deleted','documents.exported','documents.generated','documents.imported','documents.purged','documents.saved','documents.template_deleted','documents.template_details_changed','documents.template_saved','documents.template_updated','evry.conversation_created','evry.proposal_approved','evry.proposal_cancelled','evry.proposal_prepared','evry.proposal_retried','evry.proposal_revised','evry.turn_cancelled','evry.turn_retried','evry.turn_submitted','feedback.publication_held','feedback.publication_intended','feedback.publication_unknown','feedback.published','feedback.received','feedback.status_changed','files.finalized','flags.changed','followup.corrected','followup.recorded','identity.credential_changed','identity.credential_observed','identity.domain_accepted','identity.email_changed','identity.sessions_revoked','intelligence.assessed','intelligence.assessment_opened','intelligence.feedback_saved','intelligence.refresh_requested','intelligence.released','invitation.changed','invitation.claimed','invitation.revoked','launch.changed','launch.corrected','launch.debrief_submitted','launch.outcome_recorded','launch.summary_published','mail.accepted','mail.cancelled','mail.delivered','mail.reconciled','mail.refused','meetings.changed','meetings.corrected','meetings.finalized','meetings.response_recorded','meetings.rsvp_recorded','membership.created','membership.ended','membership.role_changed','organization.profile_changed','people.corrected','people.created','people.duplicate_dismissed','people.duplicate_restored','people.merged','people.recorded','people.removed','people.restored','people.retired','people.stage_changed','people.unmerged','people.updated','phase.created','phase.declared','phase.transitioned','plant.created','organization.deletion_requested','plant.deletion_requested','plant.profile_changed','recovery.copy_expired','recovery.restored','reference.activated','roles.changed','settings.changed','sharing.changed','tasks.changed','tasks.completed','tasks.waived','teams.changed','training.assigned','training.assignment_removed','training.completed','training.corrected','training.revoked','wiki.bookmark_changed','wiki.hidden','wiki.published','wiki.reading_recorded','wiki.source_order_changed')));
ALTER TABLE "lifecycle_witness" ADD CONSTRAINT "lifecycle_witness_ck_18" CHECK (((organization_id IS NULL) OR (kind = 'organization'::text)));
ALTER TABLE "lifecycle_witness" ADD CONSTRAINT "lifecycle_witness_ck_3" CHECK ((kind = ANY (ARRAY['account'::text, 'plant'::text, 'organization'::text])));
CREATE FUNCTION settings_purge_organization(s uuid, final boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $function$
DECLARE n bigint; removed bigint; pass integer;
BEGIN
 UPDATE development_program SET current_version_id=NULL WHERE organization_id=s AND current_version_id IS NOT NULL;
 UPDATE task SET step_organization_id=NULL WHERE step_organization_id=s;
 UPDATE launch SET gathering_organization_id=NULL WHERE gathering_organization_id=s;
 FOR pass IN 1..50 LOOP
  removed=0;
  BEGIN
   DELETE FROM "leadership_conversation" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "pipeline_stage_move" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "assignment_feedback" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "enrollment_milestone" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "development_enrollment" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "development_reading" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "development_milestone" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "development_stage" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "development_program_version" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "development_program" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "pipeline_sharing" WHERE organization_id=s OR network_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "residency_link" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "pipeline_person" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "pipeline_stage" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "organization_person_removal" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "sending_goal" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "answer_review" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "article_editor_state" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "network_intelligence_run" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "wiki_default_source" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "relationship_invitation" WHERE organization_id=s OR sending_church_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "affiliation" WHERE organization_id=s OR sending_church_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "seat" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  BEGIN
   DELETE FROM "person" WHERE organization_id=s;
   GET DIAGNOSTICS n=ROW_COUNT; removed=removed+n;
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN NULL; END;
  EXIT WHEN removed=0;
 END LOOP;
 IF NOT final THEN RETURN; END IF;
 IF EXISTS(SELECT FROM "leadership_conversation" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:leadership_conversation' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "pipeline_stage_move" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:pipeline_stage_move' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "assignment_feedback" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:assignment_feedback' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "enrollment_milestone" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:enrollment_milestone' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "development_enrollment" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:development_enrollment' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "development_reading" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:development_reading' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "development_milestone" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:development_milestone' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "development_stage" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:development_stage' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "development_program_version" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:development_program_version' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "development_program" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:development_program' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "pipeline_sharing" WHERE organization_id=s OR network_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:pipeline_sharing' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "residency_link" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:residency_link' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "pipeline_person" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:pipeline_person' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "pipeline_stage" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:pipeline_stage' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "organization_person_removal" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:organization_person_removal' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "sending_goal" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:sending_goal' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "answer_review" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:answer_review' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "article_editor_state" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:article_editor_state' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "network_intelligence_run" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:network_intelligence_run' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "wiki_default_source" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:wiki_default_source' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "relationship_invitation" WHERE organization_id=s OR sending_church_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:relationship_invitation' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "affiliation" WHERE organization_id=s OR sending_church_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:affiliation' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "seat" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:seat' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT FROM "person" WHERE organization_id=s) THEN RAISE EXCEPTION 'incomplete_owned_cleanup:person' USING ERRCODE='23514'; END IF;
 UPDATE organization SET name='Removed organization',city=NULL,state_province=NULL,country=NULL,description=NULL,contact_email=NULL,contact_phone=NULL,statement_of_faith=NULL,pipeline_import_columns='{}',gathering_milestone_offered=false,gathering_milestone_name=NULL,gathering_milestone_description=NULL WHERE id=s;
END $function$;
REVOKE ALL ON FUNCTION settings_purge_organization(uuid,boolean) FROM PUBLIC;
CREATE OR REPLACE FUNCTION settings_suspend_subject(witness uuid, request uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $function$
DECLARE w lifecycle_witness%ROWTYPE;
BEGIN
 SELECT * INTO w FROM lifecycle_witness WHERE id=witness AND request_id=request AND state='pending_deletion' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'unavailable' USING ERRCODE='42501'; END IF;
 DELETE FROM auth_session WHERE user_id IN (SELECT auth_user_id FROM account WHERE id=w.account_id OR id IN (SELECT account_id FROM seat WHERE ended_at IS NULL AND (plant_id=w.plant_id OR organization_id=w.organization_id)));
 UPDATE mail SET cancel_requested_at=coalesce(cancel_requested_at,clock_timestamp()),state=CASE WHEN state='pending' THEN 'cancelled' ELSE state END WHERE tenant_id=w.opaque_subject_id OR recipient_account_id=w.account_id;
 UPDATE job SET state='cancelled',finished_at=clock_timestamp(),lease_owner=NULL,lease_until=NULL,claim_generation=claim_generation+1 WHERE tenant_id=w.opaque_subject_id AND state IN ('ready','retry_wait','claimed') AND kind<>'lifecycle_purge';
END $function$;
DO $patch$
DECLARE def text; patched text;
BEGIN
 def := pg_get_functiondef('settings_purge_content(uuid,uuid,bigint)'::regprocedure);
 patched := replace(def, E' s=w.opaque_subject_id;\n', E' s=w.opaque_subject_id;\n IF w.kind=\'organization\' THEN PERFORM settings_purge_organization(s,false); END IF;\n');
 patched := replace(patched, E' IF w.kind=\'plant\' THEN\n  UPDATE plant SET name=', E' IF w.kind=\'organization\' THEN PERFORM settings_purge_organization(s,true); END IF;\n IF w.kind=\'plant\' THEN\n  UPDATE plant SET name=');
 IF (length(patched) - length(replace(patched, 'settings_purge_organization(s,', ''))) / length('settings_purge_organization(s,') <> 2 THEN
  RAISE EXCEPTION 'settings_purge_content patch did not apply';
 END IF;
 EXECUTE patched;
END
$patch$;
