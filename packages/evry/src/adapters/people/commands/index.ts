import { sql, type SQL } from "@everyfield/db/query";
import { contactColumns, peopleWriter, personFields } from "@everyfield/domain/people";
import type { TaskReminders } from "@everyfield/domain/tasks";
import {
	changeStatusRequest,
	createPersonRequest,
	moveWarningLines,
	moveWarnings,
	removePersonPhotoRequest,
	retirePersonRequest,
	setPersonPhotoRequest,
	updatePersonRequest,
	type PeopleContext,
	type PeopleReply,
} from "@everyfield/contracts/people";
import { z } from "zod";
import type { EvryActor } from "../../../context/actor.ts";
import { savedRevision, type EffectResult, type ReviewedWrite } from "../../../proposals/types.ts";
import type { WriteTx } from "@everyfield/domain/access";
import { gatedTransaction } from "@everyfield/domain/operations";
import { PEOPLE_RECORD_COMMANDS } from "./records.ts";
import { stageWarnings } from "../stage-warnings.ts";
import { claimStagedPhoto, requireStagedPhoto, stagedPhotoIn } from "../../../attachments/store.ts";

export const ownerOrAdmin = (actor: EvryActor) =>
	actor.owner.kind === "plant" && (actor.role === "owner" || actor.role === "admin");
export const target = (actor: EvryActor, personId: string) =>
	sql`FROM person p WHERE p.id=${personId}::uuid AND p.tenant_id=${actor.owner.id}::uuid AND p.plant_id=${actor.owner.id}::uuid AND p.state='live'`;
export const person = sql`jsonb_build_object('kind','person','id',p.id,'label',p.display_name)`;
const change = (field: string, before: SQL, after: unknown) =>
	sql`jsonb_build_object('field',${field}::text,'before',${before},'after',${JSON.stringify(after ?? null)}::jsonb)`;
const openTasks = sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('kind','needs_owner','dutyId',t.id,'expectedRevision',t.revision::text) ORDER BY t.id),'[]'::jsonb)
	FROM task t WHERE t.plant_id=p.plant_id AND (t.person_id=p.id OR EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id=t.id AND ta.account_id=p.linked_account_id))
		AND t.deleted_at IS NULL AND t.status NOT IN ('complete','no_longer_needed'))`;
const tasksChange = (handoffs: SQL) =>
	sql`CASE WHEN jsonb_array_length(${handoffs})>0 THEN jsonb_build_array(jsonb_build_object('field','openTasksNeedingOwner','before',NULL,'after',jsonb_array_length(${handoffs}))) ELSE '[]'::jsonb END`;

export type Receipt = { receiptId: string; revision: string };
export function reviewed<I, R extends z.ZodType>(spec: {
	operation: string;
	description: string;
	input: z.ZodType<I>;
	review: ReviewedWrite<I>["review"];
	request: R;
	again?(args: unknown): I;
	run(
		tx: WriteTx,
		context: PeopleContext,
		request: z.output<R>,
		reminders: TaskReminders,
	): Promise<PeopleReply<Receipt>>;
}): ReviewedWrite<I> {
	return {
		operation: spec.operation,
		description: spec.description,
		input: spec.input,
		allowed: ownerOrAdmin,
		review: spec.review,
		...(spec.again && { again: spec.again }),
		async execute(tx, context, args, effectKey, ports): Promise<EffectResult> {
			const request = spec.request.parse({ ...z.record(z.string(), z.unknown()).parse(args), requestKey: effectKey });
			const reply = await spec.run(tx, context, request, ports.reminders);
			if (reply.status !== "ok") return { refused: reply.error.code };
			return { receiptId: reply.value.receiptId, revision: reply.value.revision };
		},
	};
}
const personReceipt = <T extends { receiptId: string; person: { revision: string } }>(reply: PeopleReply<T>) =>
	reply.status === "ok"
		? { status: "ok" as const, value: { receiptId: reply.value.receiptId, revision: reply.value.person.revision } }
		: reply;
const photoReceipt = <T extends { receiptId: string; personRevision: string }>(reply: PeopleReply<T>) =>
	reply.status === "ok"
		? { status: "ok" as const, value: { receiptId: reply.value.receiptId, revision: reply.value.personRevision } }
		: reply;

const personId = z.uuid();
const reason = changeStatusRequest.shape.input.shape.reason;

const createInput = createPersonRequest.shape.input;
const QUICK_COUNTRY = "US";
const createPerson = reviewed({
	operation: "people.createPerson",
	description:
		"Propose adding one person to this church with their name, contact, address, stage, source and notes. When the user says how they came, such as to vision night, set source to match (vision_meeting) and keep the rest, such as who invited them, in sourceDetails: it needs no meeting, so don't ask which one. Nothing changes until the user approves the exact review.",
	input: createInput,
	review(_actor, asked) {
		const value = { ...asked, country: asked.country === undefined ? QUICK_COUNTRY : asked.country };
		const changes = Object.entries(value).flatMap(([field, after]) =>
			after === undefined ? [] : [{ field, before: null, after }],
		);
		return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',${JSON.stringify(changes)}::jsonb) AS review,
			jsonb_build_object('input',${JSON.stringify(value)}::jsonb) AS args`;
	},
	request: createPersonRequest,
	run: async (tx, context, request) => personReceipt(await peopleWriter.createPerson(tx, context, request)),
});

const patch = updatePersonRequest.shape.input.shape.patch.refine((p) => Object.keys(p).length > 0, "empty patch");
const columns = new Map<string, string>(Object.entries(contactColumns));
const updatePersonInput = z.strictObject({ personId, patch });
const updatePerson = reviewed({
	operation: "people.updatePerson",
	description:
		"Propose a change to one person's name, contact, address, source, notes or birth date. Nothing changes until the user approves the exact review.",
	input: updatePersonInput,
	review(actor, value) {
		const changes = Object.entries(value.patch).map(([field, after], n) => {
			const col = columns.get(field);
			if (col === undefined) throw new Error(`The patch field ${field} has no column`);
			return { n, field, col, after: after ?? null };
		});
		return sql`SELECT jsonb_build_object('target',${person},
				'changes',(SELECT jsonb_agg(jsonb_build_object('field',k.field,'before',to_jsonb(p)->k.col,'after',k.after) ORDER BY k.n)
					FROM jsonb_to_recordset(${JSON.stringify(changes)}::jsonb) k(n int,field text,col text,after jsonb))) AS review,
			jsonb_build_object('expectedRevision',p.revision::text,'input',jsonb_build_object('personId',p.id,'patch',${JSON.stringify(value.patch)}::jsonb)) AS args
			${target(actor, value.personId)}`;
	},
	again: (args) => updatePersonInput.parse(savedRevision.parse(args).input),
	request: updatePersonRequest,
	run: async (tx, context, request) => personReceipt(await peopleWriter.updatePerson(tx, context, request)),
});

const core = sql`('core_group','launch_team','leader')`;
const changeStatusInput = z.strictObject({ personId, stage: changeStatusRequest.shape.input.shape.stage, reason });
const storedStatus = changeStatusInput
	.extend({ handoffs: changeStatusRequest.shape.input.shape.handoffs })
	.transform(({ personId: id, stage, reason: why }) => ({ personId: id, stage, reason: why }));
const changeStatus = reviewed({
	operation: "people.changeStatus",
	description:
		"Propose moving one person to another pipeline stage, with the reason. Leaving the core stages hands their open tasks back as needing an owner. Nothing changes until the user approves the exact review.",
	input: changeStatusInput,
	async review(actor, value, context) {
		const found = await gatedTransaction(context.db, (tx) => stageWarnings(tx, actor, value.personId));
		const lines = found
			? moveWarningLines(moveWarnings(found.person.stage, value.stage, found.warnings), ownerOrAdmin(actor))
			: [];
		const notes = lines.length ? sql`||jsonb_build_object('notes',${JSON.stringify(lines)}::jsonb)` : sql``;
		const handoffs = sql`CASE WHEN p.stage IN ${core} AND ${value.stage}::text NOT IN ${core} THEN ${openTasks} ELSE '[]'::jsonb END`;
		return sql`SELECT jsonb_build_object('target',${person},'changes',
				jsonb_build_array(${change("stage", sql`to_jsonb(p.stage)`, value.stage)},${change("reason", sql`NULL`, value.reason)})||${tasksChange(sql`h.handoffs`)})${notes} AS review,
			jsonb_build_object('expectedRevision',p.revision::text,'input',jsonb_build_object('personId',p.id,'stage',${value.stage}::text,'reason',${value.reason}::text,'handoffs',h.handoffs)) AS args
			FROM person p CROSS JOIN LATERAL (SELECT ${handoffs} AS handoffs) h
			WHERE p.id=${value.personId}::uuid AND p.tenant_id=${actor.owner.id}::uuid AND p.plant_id=${actor.owner.id}::uuid AND p.state='live'`;
	},
	again: (args) => storedStatus.parse(savedRevision.parse(args).input),
	request: changeStatusRequest,
	run: async (tx, context, request, reminders) =>
		personReceipt(await peopleWriter.changeStatus(tx, context, request, reminders)),
});

const deletePerson = reviewed({
	operation: "people.deletePerson",
	description:
		"Propose removing one person from this church's current people, with the reason. Their history stays and their open tasks need a new owner. Nothing changes until the user approves the exact review.",
	input: z.strictObject({ personId, reason }),
	review(actor, value) {
		return sql`SELECT jsonb_build_object('target',${person},'changes',
				jsonb_build_array(${change("state", sql`to_jsonb(p.state)`, "retired")},${change("reason", sql`NULL`, value.reason)})||${tasksChange(sql`h.handoffs`)}) AS review,
			jsonb_build_object('expectedRevision',p.revision::text,'input',jsonb_build_object('personId',p.id,'reason',${value.reason}::text,
				'reviewRevision',(SELECT material_revision::text FROM plant WHERE id=p.plant_id),'handoffs',h.handoffs)) AS args
			FROM person p CROSS JOIN LATERAL (SELECT ${openTasks} AS handoffs) h
			WHERE p.id=${value.personId}::uuid AND p.tenant_id=${actor.owner.id}::uuid AND p.plant_id=${actor.owner.id}::uuid AND p.state='live'`;
	},
	request: retirePersonRequest,
	run: async (tx, context, request, reminders) =>
		personReceipt(await peopleWriter.retirePerson(tx, context, request, reminders)),
});

const setPersonPhoto = reviewed({
	operation: "people.setPersonPhoto",
	description:
		"Propose making a photo the user uploaded in this church the person's photo. Nothing changes until the user approves the exact review.",
	input: z.strictObject({ personId, uploadId: z.uuid() }),
	async review(actor, value, context) {
		await requireStagedPhoto(context.db, actor, context.conversationId, value.uploadId);
		return sql`SELECT jsonb_build_object('target',${person},'changes',jsonb_build_array(${change("photo", sql`to_jsonb(p.photo_object_id)`, value.uploadId)})) AS review,
			jsonb_build_object('expectedRevision',p.revision::text,'input',jsonb_build_object('personId',p.id,'uploadId',${value.uploadId}::uuid)) AS args
			${target(actor, value.personId)} AND EXISTS(SELECT FROM file_object f WHERE f.id=${value.uploadId}::uuid AND f.tenant_id=p.tenant_id
				AND ${stagedPhotoIn("f", sql`${context.conversationId}::text`)})`;
	},
	request: setPersonPhotoRequest,
	run: async (tx, context, request) => {
		await claimStagedPhoto(tx, context.selected.id, request.input.uploadId);
		return photoReceipt(await personFields.setPersonPhoto(tx, context, request));
	},
});

const removePersonPhoto = reviewed({
	operation: "people.removePersonPhoto",
	description: "Propose removing one person's photo. Nothing changes until the user approves the exact review.",
	input: z.strictObject({ personId }),
	review(actor, value) {
		return sql`SELECT jsonb_build_object('target',${person},'changes',jsonb_build_array(${change("photo", sql`to_jsonb(p.photo_object_id)`, null)})) AS review,
			jsonb_build_object('expectedRevision',p.revision::text,'input',jsonb_build_object('personId',p.id)) AS args
			${target(actor, value.personId)} AND p.photo_object_id IS NOT NULL`;
	},
	request: removePersonPhotoRequest,
	run: async (tx, context, request) => photoReceipt(await personFields.removePersonPhoto(tx, context, request)),
});

export const PEOPLE_COMMANDS = {
	"people.createPerson": createPerson,
	"people.updatePerson": updatePerson,
	"people.changeStatus": changeStatus,
	"people.deletePerson": deletePerson,
	"people.setPersonPhoto": setPersonPhoto,
	"people.removePersonPhoto": removePersonPhoto,
	...PEOPLE_RECORD_COMMANDS,
} as const;
