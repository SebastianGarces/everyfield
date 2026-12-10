# Adopted target schema

[target.json](target.json) is generated from the Drizzle declarations in [tables.ts](../../packages/db/src/schema/tables.ts). Those declarations own modeled structure; reviewed custom migrations and supplemental catalog expectations own triggers, functions and privileges. Applied SQL remains immutable. `python3 docs/check-all.py` runs the schema checks.

`schema-diagram.html` is an offline ERD generated on demand with `python3 docs/schema/render-diagram.py`; it is not committed. Capability inventories are under `capabilities/`.

## Accepted rulings

| ID | Ruling |
|---|---|
| SCHEMA-ADOPT-1 | Adopt the seven v2 recruitment sources plus the v3 meeting guest value as the literal Person source CHECK and `ApprovedRecruitmentSource` enum. Sebastian may change this reviewed starting list through review. |
| SCHEMA-ADOPT-2 | Adopt `record` with the actual subtype PK and owner. Trusted insert/deferred triggers validate exact subtype kind, owner and uniqueness. Retained body-free identities confer no access. |
| SCHEMA-ADOPT-3 | Adopt `mail_request` and ordered `mail_request_member`; keep exact request replay, membership, provider key and original clock relational. |
| SCHEMA-ADOPT-4 | Derive current assessment publication from the latest still-authorized complete result, ordered by durable availability and ID. No mutable publication pointer. |
| SCHEMA-ADOPT-5 | Canonical reference definitions remain packaged reviewed release artifacts. Customer editing would require a separate reviewed product change and typed owned rows. |

## Design rules used
1. Use third normal form for current domain data. Keep immutable evidence separately when the capability requires it.
2. Every UUID relation is a real FK. Cross-domain targets go through the stable `record` identity and typed subtype FKs.
3. Keep one current row plus event history for mutable facts. Published versions are immutable; current state is derived, never a mutable pointer.
4. JSONB holds only whole opaque snapshots, provider payloads, presentation content and audit diffs. Selections, standings and permission gates get typed columns or links.
5. Derive counts, averages, urgency, readiness and current publication choices instead of storing them.
6. Keep timestamps only for real occurrences, deadlines, leases and publication. Concurrency uses row revisions; there is no blanket `updated_at`.
7. Every consolidation states its cost. Sparse typed unions count every physical column.

## Named scope exceptions

- `account(id) -> record(id)`: Root identity FK uses id as owner; record CHECK kind not in ('account','plant','organization') or tenant_id = id enforces equal ownership, and the trusted subtype trigger validates the exact root kind.
- `affiliation(invitation_id) -> invitation(id)`: Invitation owner is an endpoint, not always the plant. Serialized acceptance validates exact endpoints and tenant kind; consent cannot be inherited.
- `affiliation(recognition_operation_id) -> audit_event(id)`: D70 command identity correlation; the producer validates the actual owner, exact source and current authority in its transaction. Retained evidence grants no access.
- `affiliation(id) -> record(id)`: Subtype trigger binds actual record owner for a global/public or retained body-free variant whose live root pointer is nullable.
- `answer_review(note_id) -> person_note(id)`: The send's note is a person_note of the same organization: the send's write reads it by note, organization and live pipeline person in the same statement. Deleting the note leaves the send with no note, so it reads as no longer shared.
- `answer_review(reviewer_seat_id) -> seat(id)`: Current reviewer seat belongs to the exact organization. The send's write checks the seat's organization and that it is current; each read checks it again and grants nothing beyond the send.
- `article_editor_state(article_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `article_editor_state(based_on_upstream_id) -> article_revision(id)`: Inherited upstream revision is a cross-owner source; editing validates exact source rights, canonical article identity and published lineage.
- `article_revision(article_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `article_revision(upstream_revision_id) -> article_revision(id)`: Entitled upstream content may belong to global or another organization source; publication validates source rights, canonical article identity and immutable lineage.
- `article_revision(parent_article_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `article_revision(section_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `audit_event(command_id) -> audit_event(id)`: Original command correlation may cross the owned endpoint of a reviewed conversion. Cleanup may sever correlation while retaining only independently owned facts.
- `audit_event(subject_id) -> record(id)`: D70 audit subject or original-command correlation may name an authorized bilateral endpoint or retained identity; pair/source checks and current authority remain mandatory. Operator projections omit protected history and retry content.
- `communication(meeting_id) -> meeting(id)`: A meeting can be removed while a draft still names it. The pointer clears. The draft stays in its plant. The app checks the meeting belongs to the plant before it saves the pointer.
- `development_program(director_seat_id) -> seat(id)`: Current eligible duty seat belongs to the exact organization. Serialized boundary checks seat tenant/kind and current authority; the relation grants no broader access.
- `development_reading(article_id) -> reference_item(id)`: A reading pins an article of the global library or of the organization's own Wiki, never another owner's. The program-plan save in programs.ts takes the article from a published revision whose tenant_id is the global library or the organization. The row grants no library access.
- `development_reading(revision_id) -> article_revision(id)`: A reading pins a published revision of the global library or of the organization's own Wiki, never another owner's. The program-plan save in programs.ts accepts a revision only when its tenant_id is the global library or the organization. The row grants no library access.
- `discovery(conversion_operation_id) -> audit_event(id)`: D70 command identity correlation; the producer validates the actual owner, exact source and current authority in its transaction. Retained evidence grants no access.
- `document(copied_from_revision_id) -> document_revision(id)`: Explicit account-to-plant copy may cite a differently owned source; validate source rights and immutable hash without transferring ownership.
- `identity_proof(deletion_subject_id) -> lifecycle_witness(id)`: Cancellation proof names the exact deletion witness; addressed proof boundary locks the witness and validates requester, subject, purpose, original deadline and current cancellation authority.
- `job(subject_record_id) -> record(id)`: Restricted global purge/cleanup sweep may process an explicitly authorized other-owner subject; producer validates purpose/owner.
- `lifecycle_witness(id) -> record(id)`: Subtype trigger binds actual record owner for a global/public or retained body-free variant whose live root pointer is nullable.
- `network_intelligence_feedback(run_id) -> network_intelligence_run(id)`: A rating belongs to its author's account inside the run's organization. Reads and writes check the author's current seat in that organization; the relation grants no plant access.
- `network_intelligence_plant(region_item_id) -> reference_item(id)`: The Region is a global official reference item (OMB 23-01), not a tenant body; it grants nothing.
- `network_intelligence_plant(released_run_id) -> assessment_run(id)`: The released result a run captured belongs to the plant; each read rechecks the plant's current link and sharing, so the relation grants no plant access.
- `network_intelligence_plant(run_id) -> network_intelligence_run(id)`: A run's plant rows and ratings belong to the run's organization. Each read joins the run on its organization and rechecks the plant's current link and sharing; the relation grants no plant access.
- `notice(source_record_id) -> record(id)`: Own inbox context may refer to an exact entitled source in another tenant; no inherited grant.
- `onboarding_setup(creation_operation_id) -> audit_event(id)`: D70 command identity correlation; the producer validates the actual owner, exact source and current authority in its transaction. Retained evidence grants no access.
- `organization(id) -> record(id)`: Root identity FK uses id as owner; record CHECK kind not in ('account','plant','organization') or tenant_id = id enforces equal ownership, and the trusted subtype trigger validates the exact root kind.
- `organization_code(created_by) -> account(id)`: The creator is the organization's Owner or Admin account, kept only for attribution.
- `organization_code_use(account_id) -> account(id)`: The joining account is not the organization's tenant; the organization sees its name and email only as the person who used its code.
- `organization_code_use(affiliation_id) -> affiliation(id)`: The connection's owner is the new church plant or Discovery account; the use only records which connection the code made.
- `organization_code_use(code_id) -> organization_code(id)`: The code belongs to the organization; the use is reached only through the code's organization Owner or Admin.
- `phase_transition(operation_id) -> audit_event(id)`: D70 command identity correlation; the producer validates the actual owner, exact source and current authority in its transaction. Retained evidence grants no access.
- `pipeline_person(responsible_seat_id) -> seat(id)`: Current eligible duty seat belongs to the exact organization. Serialized boundary checks seat tenant/kind and current authority; the relation grants no broader access.
- `pipeline_sharing(relationship_id) -> affiliation(id)`: The affiliation must name this sending church and exact current sending network; no inherited or transitive sharing.
- `pipeline_sharing(changed_by) -> account(id)`: Account identity is an attribution or explicitly accepted resident endpoint, not an organization seat. Revalidate exact link and consent; purge private originals and retain minimal scope-local attribution on account removal.
- `plant(id) -> record(id)`: Root identity FK uses id as owner; record CHECK kind not in ('account','plant','organization') or tenant_id = id enforces equal ownership, and the trusted subtype trigger validates the exact root kind.
- `plant_geography(region_item_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `provider_event(mail_id) -> mail(id)`: Signed external event may refer to mail in any tenant; restrict callback processing to its exact provider/message identity.
- `reading(article_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `reading(last_revision_id) -> article_revision(id)`: Private account reading refers to global or entitled organization content; read boundary validates canonical article, exact plant context and current source rights.
- `reading(completed_revision_id) -> article_revision(id)`: Private completion evidence pins an entitled published source revision; completion boundary validates canonical article and exact reader/source rights.
- `reference_activation(release_id) -> reference_release(id)`: Serving reference activation is global-only; trusted activation boundary verifies a complete approved global release and binds its record to the global tenant.
- `reference_activation(id) -> record(id)`: Serving reference activation is global-only; trusted activation boundary verifies a complete approved global release and binds its record to the global tenant.
- `reference_version(item_id) -> reference_item(id)`: Canonical item is a global or entitled organization source identity; serialized boundary validates item kind, canonical identity and exact current source rights, without transferring ownership.
- `reference_version(release_id) -> reference_release(id)`: Packaged reference versions are global-only; trusted subtype trigger binds the record to the global tenant and validates that both release and item are global approved definitions.
- `reference_version(id) -> record(id)`: Packaged reference versions are global-only; trusted subtype trigger binds the record to the global tenant and validates that both release and item are global approved definitions.
- `relationship_invitation(invitation_id) -> invitation(id)`: Invitation owner is the initiating endpoint. The native invitation command validates this exact typed pair and current subject authority.
- `residency_link(account_id) -> account(id)`: Account identity is an attribution or explicitly accepted resident endpoint, not an organization seat. Revalidate exact link and consent; purge private originals and retain minimal scope-local attribution on account removal.
- `residency_link(affiliation_id) -> affiliation(id)`: The current exact account/organization affiliation must match the accepted link endpoints; it never authorizes general account or organization reads.
- `seat(invitation_id) -> invitation(id)`: Invitation owner is an endpoint, not always the plant. Serialized acceptance validates exact endpoints and tenant kind; consent cannot be inherited.
- `seat(id) -> record(id)`: Subtype trigger binds actual record owner for a global/public or retained body-free variant whose live root pointer is nullable.
- `suppression(clear_operation_id) -> audit_event(id)`: D70 command identity correlation; the producer validates the actual owner, exact source and current authority in its transaction. Retained evidence grants no access.
- `task(launch_id) -> launch(plant_id)`: Launch uses plant_id as its primary key; task CHECK launch_id = plant_id enforces the same plant whenever this optional relation exists.
