import { randomUUID } from "node:crypto";
import { forkTemplate, nativeFromText } from "../../../../packages/contracts/src/documents/index.ts";
import { docTemplateById } from "../../../../packages/domain/src/documents/doc-templates.ts";
import { sql } from "../../../../packages/db/src/query.ts";
import type { Database } from "../../../../packages/db/src/client.ts";

export type Seeded = { id: string; title: string; text: string | null };

export async function seedUpload(admin: Database, tenant: string, title: string) {
	const id = randomUUID();
	const object = randomUUID();
	const hash = "a".repeat(64);
	await admin.execute(sql`INSERT INTO file_object(id,tenant_id,purpose,opaque_key,media_type,byte_count,max_bytes,sha256,state,upload_key,claim_generation)
		VALUES(${object},${tenant},'native_import',${`private/${tenant}/${object}`},'application/pdf',9,9,${hash},'ready',${object},0)`);
	await admin.execute(
		sql`INSERT INTO document(id,tenant_id,kind,title) VALUES(${id},${tenant},'church_file',${title})`,
	);
	await admin.execute(sql`INSERT INTO document_revision(tenant_id,document_id,version_number,body,content_hash,import_object_id,import_state,recorded_at)
		VALUES(${tenant},${id},1,'',${hash},${object},'ready',clock_timestamp())`);
	return id;
}

export async function seedDocument(
	admin: Database,
	tenant: string,
	kind: "native" | "core_values" | "church_document",
	title: string,
	text: string | object | null,
	daysAgo = 1,
): Promise<Seeded> {
	const id = randomUUID();
	const revision = randomUUID();
	const policy = docTemplateById("conflict-of-interest-policy")!;
	const church = kind === "church_document";
	const body = church
		? JSON.stringify({
				...(await forkTemplate(policy, { id: `doc-${id}`, data: { church_name: "Synthetic" } })),
				title,
			})
		: JSON.stringify(text && typeof text === "object" ? text : nativeFromText(text ?? ""));
	await admin.execute(sql`INSERT INTO document(id,tenant_id,kind,title,revision,template_id,template_version,document_class,use_church_branding,input_provenance)
		VALUES(${id},${tenant},${kind},${title},1,${church ? policy.id : null},${church ? policy.version : null},
			${church ? policy.class : null},${church ? true : null},${church ? "[]" : null}::jsonb)`);
	await admin.execute(sql`INSERT INTO document_revision(id,tenant_id,document_id,version_number,body,content_hash,published_at,recorded_at)
		VALUES(${revision},${tenant},${id},1,${body},${"0".repeat(64)},clock_timestamp()-make_interval(days=>${daysAgo}),
			clock_timestamp()-make_interval(days=>${daysAgo}))`);
	await admin.execute(sql`UPDATE document SET current_revision_id=${revision} WHERE id=${id}`);
	return { id, title, text: typeof text === "string" ? text : null };
}
