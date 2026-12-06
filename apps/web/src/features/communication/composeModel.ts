import { counted } from "@everyfield/contracts/common";
import { BODY_LIMIT, SUBJECT_LIMIT } from "@everyfield/contracts/communication";
import { bodyToTextResult, textToBody } from "./body.ts";
import { fieldProblem, fieldProblemText, usableKeys } from "./fields.ts";
import {
	emptyAudience,
	groupLabel,
	type Audience,
	type AudienceSummary,
	type Draft,
	type DraftState,
	type Team,
	type Template,
} from "./model.ts";

type PersonRef = { id: string; displayName: string | null; email: string | null };

export type Form = {
	communicationId: string | null;
	revision: string | null;
	state: DraftState | "new";
	subject: string;
	text: string;
	audience: Audience;
	people: PersonRef[];
	templateKey: string;
	templateId: string | null;
	templateSource: string | null;
	meetingId: string | null;
	lossy: boolean;
};

export const blankForm = (): Form => ({
	communicationId: null,
	revision: null,
	state: "new",
	subject: "",
	text: "",
	audience: emptyAudience(),
	people: [],
	templateKey: "none",
	templateId: null,
	templateSource: null,
	meetingId: null,
	lossy: false,
});

export function formFrom(draft: Draft, templates: readonly Template[], known: readonly PersonRef[] = []): Form {
	const body = bodyToTextResult(draft.bodyHtml ?? "");
	const byId = new Map(known.map((person) => [person.id, person]));
	const template = templates.find((item) =>
		draft.templateId
			? item.templateId === draft.templateId
			: draft.templateSource && item.sourceKey === draft.templateSource,
	);
	return {
		communicationId: draft.communicationId,
		revision: draft.revision,
		state: draft.state,
		subject: draft.subject ?? "",
		text: body.text,
		audience: {
			groups: [...draft.audience.groups],
			teamIds: [...draft.audience.teamIds],
			personIds: [...draft.audience.personIds],
		},
		people: draft.audience.personIds.map((id) => byId.get(id) ?? { id, displayName: null, email: null }),
		templateKey: template?.templateId ?? "none",
		templateId: draft.templateId,
		templateSource: draft.templateSource,
		meetingId: draft.meetingId,
		lossy: body.lossy,
	};
}

export function draftPayload(form: Form) {
	const body = textToBody(form.text);
	return {
		...(form.communicationId ? { communicationId: form.communicationId } : {}),
		subject: form.subject.trim() ? form.subject.trim() : null,
		bodyHtml: body ? body : null,
		audience: form.audience,
		meetingId: form.meetingId,
		templateId: form.templateId,
		templateSource: form.templateSource,
	};
}

export const chipLabel = (
	label: string,
	summary: Pick<AudienceSummary, "resolvedDistinctPeople" | "eligibleRecipients">,
) =>
	`${label} · ${counted(summary.resolvedDistinctPeople, "person", "people")} · ${summary.eligibleRecipients} can get email`;

export const audienceSize = (audience: Audience) =>
	audience.groups.length + audience.teamIds.length + audience.personIds.length;

export type WriteProblem = { reason: string; subject: string | null; body: string | null };

const limitText = (what: string, limit: number, length: number) =>
	`${what} can be up to ${limit.toLocaleString("en-US")} characters. It has ${length.toLocaleString("en-US")}.`;

function subjectProblem(subject: string): string | null {
	if (subject.includes("{{")) return "Fields work in the message, not the subject.";
	const length = subject.trim().length;
	if (length === 0) return "Enter a subject.";
	if (length > SUBJECT_LIMIT) return limitText("The subject", SUBJECT_LIMIT, length);
	return null;
}

function bodyProblem(text: string, hasMeeting: boolean): string | null {
	const problem = fieldProblem(text, usableKeys(hasMeeting));
	if (problem) return fieldProblemText(problem);
	if (!text.trim()) return "Write the message.";
	const length = textToBody(text).length;
	if (length > BODY_LIMIT) return limitText("The message, with its formatting,", BODY_LIMIT, length);
	return null;
}

export function writeReason(form: Form, hasMeeting: boolean): WriteProblem | null {
	const subject = subjectProblem(form.subject);
	const body = bodyProblem(form.text, hasMeeting);
	const reason = subject ?? body;
	return reason ? { reason, subject, body } : null;
}

export const isLocked = (form: Form) => form.state === "reviewed" || form.state === "scheduled";

export function listed(items: string[], max = 4): string {
	if (items.length <= max) return items.join(", ");
	return `${items.slice(0, max).join(", ")}, and ${items.length - max} more`;
}

export function toLine(form: Form, summary: AudienceSummary | null, teams: readonly Team[]): string {
	const named = new Map((summary?.recipients ?? []).map((r) => [r.id, r.displayName]));
	const notDirect = new Set([
		...(summary?.childExclusions ?? []).map((person) => person.id),
		...(summary?.guardianRoutes ?? []).map((person) => person.id),
		...(summary?.unsubscribedExclusions ?? []).map((person) => person.id),
		...(summary?.blockedExclusions ?? []).map((person) => person.id),
	]);
	const noEmailNames = new Set(summary?.missingEmailExclusions ?? []);
	const hasNoEmail = (p: PersonRef) => !p.email?.trim() && p.displayName !== null && noEmailNames.has(p.displayName);
	const beyondNamedCap = (p: PersonRef) => summary?.complete === false && !notDirect.has(p.id) && !hasNoEmail(p);
	const getsEmail = (p: PersonRef) => !summary || named.has(p.id) || beyondNamedCap(p);
	const chosen = [
		...form.audience.groups.map((g) => groupLabel[g as keyof typeof groupLabel] ?? g),
		...form.audience.teamIds.map((id) => teams.find((t) => t.id === id)?.name ?? "A team"),
		...form.people.filter(getsEmail).map((p) => p.displayName ?? named.get(p.id) ?? "A person"),
	];
	const count = counted(summary?.eligibleRecipients ?? 0, "person", "people");
	return chosen.length ? `${count} · ${listed(chosen)}` : count;
}
