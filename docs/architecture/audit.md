# Platform audit and domain history

Meaningful changes have append-only attributable audit records and the domain history needed by authorized readers. History and audit may share storage. Domain packages own history meaning; platform audit permits only safe attribution and purpose-bound investigation. Audit never supplies current authority. Private care has original-author history and no central audit identity. Mechanisms follow [Everyfield patterns](patterns.md).

## Envelope and closed actions

Audit identifies the actual owner, action, subject type and identity, actor or identified service cause, time and known outcome. It preserves enough lineage to inspect the exact human review and any external work where applicable. A service cannot invent a human approver. The action families below define required coverage; they do not require an event table or a separate receipt per operation.

Audit records changed fields and their permitted before/after values, safe status, bounded counts and required lineage. Each action has an allowlisted projection, bounded to 2048 UTF-8 bytes. Never serialize whole rows, arbitrary narratives or unbounded metadata. Authorized domain history may retain its content evidence; platform audit cannot expose that content.

| Action family | Safe metadata examples | Producer/meaning |
|---|---|---|
| identity.credential_observed, identity.domain_accepted, identity.credential_changed, identity.email_changed, identity.sessions_revoked | result code, revoked-session count | Domain activation and truthful significant credential outcomes; no secret, address or proof token |
| membership.created, membership.role_changed, membership.ended, invitation.changed, invitation.claimed, invitation.revoked | old/new role/status, invitation revision | Exact seat lifecycle; not an inferred CRM/title grant |
| plant.created, plant.profile_changed, organization.profile_changed | changed non-sensitive field names, profile revision | Owned roots/settings; organization kind and scope remain immutable |
| branding.changed | changed field names with their before and after values; no file bytes | Owner or Admin brand kit save, asset attach, asset removal and reset; the church plant owns the kit |
| flags.changed | flag name and scope (global, workspace or account) in metadata; before and after flag values, null when unset | A flag value set or cleared at one scope; recorded under the global tenant, the workspace owner or the account. Flags hold no personal data (T-470) |
| settings.changed | changed field names and section revision; no credential, private-care or changed-value payload. An Overview prompt dismissal also names the prompt | Authenticated self or exact current plant/team/organization scope; a dismissal hides that prompt for its actor in that plant and changes no evidence |
| affiliation.approved, affiliation.ended, sharing.changed | recognition episode, named category booleans, policy revision | Exact bilateral pair; current projections and notice intent atomic |
| people.created, people.updated, people.duplicate_dismissed, people.duplicate_restored, people.retired, people.restored, people.removed, people.stage_changed, people.merged, people.unmerged, people.recorded, people.corrected | operation subtype, record/version IDs, stage transition, reviewed move-manifest hash; created/updated also household role, commitment state, skill proficiency and changed field names | No Person rows, contact values, note/interview/commitment narratives or record snapshots |
| teams.changed, roles.changed, training.assigned, training.assignment_removed, training.completed, training.revoked, training.corrected | status/program/requirement-version IDs, bounded counts, selection manifest hash | Native roster/history remains independently queryable |
| meetings.changed, meetings.finalized, meetings.corrected, meetings.rsvp_recorded, meetings.response_recorded | meeting type, participation revision, generated-effect manifest hash, bounded counts | Cards and RSVP remain distinct; token/body omitted |
| tasks.changed, tasks.completed, tasks.waived, followup.recorded, followup.corrected | task/outcome type, successor or obligation IDs | Complete, no longer needed and actual contact remain distinct |
| phase.created, phase.declared, phase.transitioned, attestation.recorded, attestation.corrected | phase/criterion/source version and type | Human ownership; no private-care or pastoral narrative |
| intelligence.assessed | run ID, outcome, reason, demand, grounding, draft count and drafter ID | One settled Plant Intelligence assessment run (WP-041 to WP-043): published, failed, degraded or superseded, by system cause assessment_job. Facts, model input, draft text, citations and passage text stay on the frozen `assessment_run` row, never in audit |
| intelligence.refresh_requested | request ID | An Owner or Admin asked for a fresh assessment (WP-043); a repeated request ID writes nothing more |
| intelligence.assessment_opened | run ID | An Owner's or Admin's explicit first open of one published assessment (WP-044); it can release the run to the plant's organizations. Rendering, a repeated open and an organization seat write nothing |
| intelligence.released | run ID, cause | One published assessment released to the plant's organizations by the 72-hour release, by system cause assessment_release; an open's release goes with its intelligence.assessment_opened row. A replay of the same request key writes nothing more |
| intelligence.feedback_saved | run ID, insight ordinal, rubric version, changed field names | The reader's own rating or comment on one point (WP-044); the comment and the rating stay on the author's `assessment_feedback` row, never in audit |
| launch.changed, launch.outcome_recorded, launch.corrected, launch.debrief_submitted, launch.summary_published | domain revision; old and new planned date and status; recorded counts and date with their corrections; guest Person ID and, when a guest is corrected, the old and new Person IDs and named-guest counts; debrief version and its guest answer; summary version and source categories | Launch history reads these rows. Outcome notes, debrief answers and summary text stay on their own versioned rows, never in audit |
| wiki.published, wiki.hidden, wiki.source_order_changed, wiki.reading_recorded, wiki.bookmark_changed, reference.activated, documents.generated, documents.saved, documents.imported, documents.designated, documents.archived, documents.church_archived, documents.church_restored, documents.copied, documents.created_from_template, documents.branding_changed, documents.exported, documents.export_deleted, documents.purged, documents.template_saved, documents.template_updated, documents.template_details_changed, documents.template_deleted, documents.uploaded, files.finalized | logical/source/version IDs, content hash, format/byte count where permitted | Body/attachment bytes and signed URL omitted; reading progress and bookmarks stay on the account |
| communication.send_intended, mail.accepted, mail.delivered, mail.refused, mail.reconciled, mail.cancelled | payload/audience hash, provider receipt ID, safe result | Accepted is not delivered; addresses/body omitted; unknown remains unknown |
| communication.draft_saved, communication.draft_deleted, communication.scheduled, communication.rescheduled, communication.template_created, communication.template_forked, communication.template_updated, communication.template_archived, communication.template_deleted | state, subject, audience ids, meeting, template, schedule time, review digest, body hash | One action per write. Body text and addresses stay out. Send handoff stays communication.send_intended |
| development.program_created, development.plan_saved, development.version_published, development.enrolled, development.enrollment_updated, development.milestone_recorded, development.milestone_marked, development.milestone_confirmed, development.feedback_recorded, development.version_applied | program, version or enrollment ID; version number; milestone ID; before/after revisions; for an applied version, the from and to version numbers; for an updated enrollment, the changed field names and, when it ended, the outcome | No plan text, milestone titles, reading titles, cohort labels or feedback bodies |
| feedback.received, feedback.status_changed | feedback ID; for a status change the before and after status and revision | Private original/body/identity/screenshots/logs omitted |
| feedback.publication_intended, feedback.published, feedback.publication_unknown, feedback.publication_held | feedback ID, publication state, public issue number or held reason | System cause feedback_publication; the public title/body, repository and words stay out |
| evry.conversation_created, evry.turn_submitted, evry.turn_cancelled, evry.turn_retried | conversation and turn IDs, message sequence | The initiating account's private Evry activity; no message text, read results or model output |
| evry.proposal_prepared, evry.proposal_revised, evry.proposal_approved, evry.proposal_cancelled, evry.proposal_retried | proposal ID, revision and review digest | The initiating account's review decisions; the executed change writes its own domain audit row with the change, keyed by the proposal and revision |
| account.deletion_requested, plant.deletion_requested, organization.deletion_requested, deletion.cancelled, deletion.live_purge_completed, recovery.copy_expired, recovery.restored | request revision/deadline/completion/copy expiry and manifest hash | No private-care subject/count metadata |

Planned packages add their own actions when they are built (D72):

- WP-041 and WP-042 added intelligence.assessed for one assessment run; WP-043 added intelligence.refresh_requested and records every settled outcome, supersession included, as intelligence.assessed; WP-044 added intelligence.assessment_opened and intelligence.feedback_saved.


Each action has its own safe field projection. Raw interviews/four Cs, notes, photos, contact/address values, model prompts, mail bodies/attachments, secrets, headers and signed URLs are excluded from platform audit. Action/resource types cannot come from a URL or untrusted user/model instruction.

## Transactional truth

Meaningful domain facts, required history/audit, reported outcomes and recoverable side effects agree. A failure leaves no partial domain change. Exact retry returns the known outcome without adding a fictitious change. Bulk history names exact same-owner targets or a bounded selection; cross-tenant content cannot hide in readable metadata.

Better Auth owns credential/session changes separately. Append the app security event only after the supported call succeeds. A later event failure cannot undo credentials; report that gap truthfully for restricted reconciliation. Do not store passwords for retry or claim atomic credential-plus-domain writes. Pending registration remains unprivileged until domain acceptance, which is atomic. Ordinary renewal and bounded failed-auth telemetry are not business audit.

Denied or rolled-back changes have no successful audit action. Significant denial or failure evidence may be recorded separately with a safe truthful code. Provider acceptance, delivery, refusal and unknown reconciliation stay linked to the actual original work. Duplicate or out-of-order callbacks cannot invent or regress delivery.

## Private-care and investigation boundary

Private-care answers, notes, identities, timestamps, weekly periods, existence, nudge counts and access-open activity never enter central audit, model/Evry, organization, export, email, log, trace or evaluation paths. A broad purge outcome may say authorized cleanup completed but cannot identify or count care subjects. Original-author private history remains separate in purpose and access.

Audit investigation or export requires current explicitly bounded operator purpose and scope with safe field projections. Owner/Admin, affiliation or general platform administration grants no broad audit browser or private narrative access. Record significant audit inspection/export itself and keep reads bounded to the authorized owner, subject and action.

## Deletion and retention

Live actor links are nullable. Personal purge preserves legitimate shared attribution only as an opaque deleted-account token local to the owning scope, clearing unnecessary identity linkage. No universal cross-tenant token map, email or name copy is retained. The token is pseudonymous, not guaranteed anonymous. One recipe, the SHA-256 of the canonical JSON pair of tenant and account, makes it at live writes and at purge, so an account has one token per church or organization.

Account-owned audit details purge with the account; plant-owned history purges with the plant. Counterparts retain only minimum independent relationship evidence. There is no blanket audit retention exception or separately approved retention period. Ordinary writers cannot change or delete history; corrections append evidence, and restricted policy cleanup may scrub or purge. This is not a tamper-proof storage guarantee. Current deletion/access authority overrides restored history before access and cannot reset copy expiry.

The tests named for AUDIT-001 through AUDIT-008 and the tenancy, schema and deletion cases prove this contract.
