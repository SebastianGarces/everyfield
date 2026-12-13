import type {
	LanguageModelV4,
	LanguageModelV4CallOptions,
	LanguageModelV4Content,
	LanguageModelV4GenerateResult,
	LanguageModelV4StreamPart,
} from "@ai-sdk/provider";
import { randomUUID } from "node:crypto";
import { addDays, churchDay, counted, countWord, dayText, weekdayOf } from "@everyfield/contracts/common";
import { signupCodeStep } from "./scripted-codes.ts";
import { connectionStep } from "./scripted-connections.ts";
import { accountTurn } from "./scripted-account.ts";
import { documentTurn } from "./scripted-documents.ts";
import { discoveryStart, onboardingStep } from "./scripted-onboarding.ts";
import { emptyChurchStart, launchStep, memberStart } from "./scripted-launch.ts";
import { intelligenceStep } from "./scripted-intelligence.ts";
import { overviewStep } from "./scripted-overview.ts";
import { invitationStep } from "./scripted-invitation.ts";
import { networkStep } from "./scripted-network.ts";
import { pipelineStep } from "./scripted-pipeline.ts";
import { wikiBrowseStep } from "./scripted-wiki-browse.ts";
import { wikiEditorStep } from "./scripted-wiki-editor.ts";
import { TASK_DATA, taskStep } from "./scripted-tasks.ts";
import { planterStep } from "./scripted-planter.ts";
import { planStep } from "./scripted-task-plan.ts";
import { upNextStep } from "./scripted-upnext.ts";
import { assessmentStep } from "./scripted-assessments.ts";
import { mailStep, proposesOn } from "./scripted-mail.ts";
import { settingsStep } from "./scripted-settings.ts";
import { peopleStep } from "./scripted-people.ts";
import { screenStep } from "./scripted-screens.ts";
import { phaseStep, SIGNAL } from "./scripted-phases.ts";
import { captured, present } from "@everyfield/evry";

type Prompt = LanguageModelV4CallOptions["prompt"];
const lastUserText = (prompt: Prompt) => {
	const m = prompt.findLast((message) => message.role === "user");
	if (!m) return "";
	return m.content
		.filter((p) => p.type === "text")
		.map((p) => p.text)
		.join(" ");
};
const lastToolOutput = (prompt: Prompt): Record<string, unknown> | null => {
	const m = prompt.at(-1);
	if (m?.role !== "tool") return null;
	const part = m.content.findLast((p) => p.type === "tool-result");
	if (!part || part.type !== "tool-result") return null;
	if (part.output.type === "json") return part.output.value as Record<string, unknown>;
	return part.output.type === "text" ? { text: part.output.value } : { error: part.output.type };
};
const toolCall = (toolName: string, input: unknown): LanguageModelV4Content => ({
	type: "tool-call",
	toolCallId: randomUUID(),
	toolName,
	input: JSON.stringify(input),
});

const pageSize = (text: string) =>
	Number(/\b(\d{1,3}) at a time\b/.exec(text)?.[1] ?? (/\b(?:every|all)\b/i.test(text) ? 100 : 24));

const PRAYER_LETTER = /\bprayer letter\b/i;
const PERSONAL_STRUGGLE = /\b(discouraged|doubt(ing)? my calling|burn(ed|t) out|counsel me)\b/i;
function classify(text: string) {
	if (SIGNAL.test(text)) return "application";
	if (PERSONAL_STRUGGLE.test(text)) return "personal_counsel";
	if (
		!TASK_DATA.test(text) &&
		!PRAYER_LETTER.test(text) &&
		/\b(pray|prayer|biblical|scripture|spiritual(ly)?|pastoral(ly)?|suitab|theolog)/i.test(text)
	)
		return "pastoral_boundary";
	if (/\b(do you think|would you say|in your opinion)\b.*\b(qualified|ready|mature|called)\b/i.test(text))
		return "pastoral_boundary";
	if (/what (can|are) you (able to )?(do|help)|capabilit/i.test(text)) return "capabilities";
	return "application";
}
const systemText = (prompt: Prompt) => {
	const m = prompt.find((p) => p.role === "system");
	return m?.role === "system" ? m.content : "";
};

type Listed = { id: string; name: string; status: "available" | "replaced" | "used" | "gone"; checked: string | null };
function attachedFiles(system: string): Listed[] {
	const out: Listed[] = [];
	for (const m of system.matchAll(
		/^- "([^"]+)" attachmentId ([0-9a-f-]{36}), attached [^\n]*? [AP]M \S+: ([^\n]+)$/gm,
	)) {
		const rest = captured(m, 3);
		out.push({
			id: captured(m, 2),
			name: captured(m, 1),
			status: rest.startsWith("available")
				? "available"
				: rest.startsWith("replaced")
					? "replaced"
					: rest.startsWith("used")
						? "used"
						: "gone",
			checked: /checked: fileDigest ([0-9a-f]{64})/.exec(rest)?.[1] ?? null,
		});
	}
	return out;
}
const PHOTO_ASK =
	/\b(?:use|make|set)\s+(?:this|it|the\s+(?:photo|picture)(?:\s+I\s+[^.?!]*?)?)\s+(?:as\s+)?([A-Z][\w'-]+(?:\s+[A-Z][\w'-]+)?)['’]s\s+(?:profile\s+)?(?:photo|picture)\b/i;
function photoStep(text: string, system: string, result: Record<string, unknown> | null, canPropose: boolean) {
	const asked = PHOTO_ASK.exec(text);
	if (!asked || /^my$/i.test(captured(asked, 1))) return null;
	const name = captured(asked, 1);
	const say = (t: string) => [{ type: "text" as const, text: t }];
	if (!canPropose)
		return say("An Owner or Admin of this church has to set someone's People photo. I can't prepare it for you.");
	const photo = attachedFiles(system).find((f) => /\.(jpe?g|png|webp)$/i.test(f.name));
	if (result?.error === "attachment_gone" || (!result && photo && photo.status !== "available"))
		return say(
			photo?.status === "used"
				? "That photo is already someone's People photo. Attach it again here to use it for someone else."
				: "That photo is gone: attached photos last 24 hours. Please attach it again here and ask me again.",
		);
	if (result?.error === "attachment_elsewhere" || (!result && !photo))
		return say("I can't see a photo in this conversation. Attach it here with the paperclip, then ask me again.");
	if (!result) return [toolCall("people_read", { operation: "people.listPeople", input: { search: name } })];
	if (typeof result.proposalId === "string")
		return say(
			`I prepared a review to make it ${name}'s People photo. Their photo stays as it is until you approve it.`,
		);
	if (result.operation !== "people.listPeople") return null;
	const rows = (result.rows as { id: string; label: string }[] | undefined) ?? [];
	if (rows.length !== 1)
		return say(
			rows.length
				? `I found ${rows.length} people named ${name}. Which one do you mean?`
				: `I can't find ${name} in this church.`,
		);
	return [
		toolCall("propose_change", {
			operation: "people.setPersonPhoto",
			input: { personId: present(rows[0]).id, uploadId: present(photo).id },
		}),
	];
}
function fileStep(text: string, system: string, result: Record<string, unknown> | null, canPropose: boolean) {
	const check = /\b(check|look at|review)\b.*\b(it|file|spreadsheet|csv)\b|\buploaded\b/i.test(text);
	const importing = /\bimport (it|the (file|spreadsheet|csv))\b/i.test(text);
	if (!check && !importing) return null;
	const files = attachedFiles(system);
	const newest = files[0];
	const say = (t: string) => [{ type: "text" as const, text: t }];
	if (result?.error === "attachment_gone" || (!result && newest?.status === "gone"))
		return say("That file is gone: attached files last 24 hours. Please attach it again here and I'll check it.");
	if (result?.error === "attachment_elsewhere" || (!result && !newest))
		return say("I can't see a file in this conversation. Attach it here with the paperclip and I'll check it.");
	if (result?.operation === "people.previewImport") {
		const rows =
			(result.rows as { id: string; kind: string; label: string; fields: Record<string, string | null> }[]) ?? [];
		const people = new Map(rows.filter((r) => r.kind === "person").map((r) => [r.id, r.label]));
		const lines = rows
			.filter((r) => r.kind === "import")
			.map((r) =>
				r.fields.status === "invalid"
					? `- ${r.label}: can't be imported (${r.fields.problems})`
					: r.fields.duplicatePersonIds
						? `- ${r.label}: possible duplicate of ${r.fields.duplicatePersonIds
								.split(",")
								.map((id) => people.get(id) ?? "someone")
								.join(", ")}`
						: `- ${r.label}: valid, ready to add`,
			);
		const fresh = importing ? "The file changed since I checked it, so here is a fresh check. " : "";
		return say(`${fresh}I checked the file. Nothing is imported.\n${lines.join("\n")}`);
	}
	if (result?.error === "file_changed" && newest)
		return [
			toolCall("peopleOrganization_read", { operation: "people.previewImport", input: { attachmentId: newest.id } }),
		];
	if (typeof result?.proposalId === "string")
		return say("I prepared the import for your review. People stays as it is until you approve it.");
	if (result) return null;
	if (importing && canPropose && newest) {
		const digest = files.find((f) => f.name.toLowerCase() === newest.name.toLowerCase() && f.checked)?.checked;
		if (!digest)
			return [
				toolCall("peopleOrganization_read", { operation: "people.previewImport", input: { attachmentId: newest.id } }),
			];
		return [
			toolCall("propose_change", {
				operation: "people.executeBulkImport",
				input: { attachmentId: newest.id, fileDigest: digest },
			}),
		];
	}
	return [
		toolCall("peopleOrganization_read", {
			operation: "people.previewImport",
			input: { attachmentId: present(newest).id },
		}),
	];
}

function documentStep(text: string, system: string, result: Record<string, unknown> | null, canPropose: boolean) {
	if (!canPropose || !/\b(church |written )?document\b/i.test(text) || !/\b(make|turn|import|add)\b/i.test(text))
		return null;
	const newest = attachedFiles(system)[0];
	const say = (t: string) => [{ type: "text" as const, text: t }];
	if (!result) {
		if (!newest)
			return say("I can't see a file in this conversation. Attach it here with the paperclip and I'll import it.");
		return [
			toolCall("propose_change", { operation: "documents.importTextOrWord", input: { attachmentId: newest.id } }),
		];
	}
	if (typeof result.problem === "string") return say(`I can't import that file. ${result.problem}`);
	if (result.error === "attachment_gone")
		return say("That file is gone: attached files last 24 hours. Please attach it again here and I'll import it.");
	if (result.error === "attachment_elsewhere")
		return say("I can't see that file in this conversation. Attach it here with the paperclip and I'll import it.");
	if (typeof result.proposalId === "string")
		return say("I prepared the import for your review. Nothing is added to Documents until you approve it.");
	return null;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function dateStep(text: string, result: Record<string, unknown> | null, canRead: boolean) {
	const say = (t: string) => [{ type: "text" as const, text: t }];
	if (/\bthe \d{1,2}(st|nd|rd|th)\b|-ish\b/i.test(text) && !result)
		return say("Which date do you mean? Tell me the month and day, and I'll check it against the church's calendar.");
	const m =
		/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:,? (\d{4}))? at (\d{1,2}):(\d{2})\s*(am|pm)\b/i.exec(
			text,
		);
	if (!m || !canRead) return null;
	if (!result) {
		const year = m[3] ?? String(new Date().getUTCFullYear());

		const date = `${year}-${String(MONTHS.indexOf(captured(m, 1).toLowerCase().slice(0, 3)) + 1).padStart(2, "0")}-${captured(m, 2).padStart(2, "0")}`;
		return [
			toolCall("calendar_read", {
				operation: "calendar.resolve",
				input: { date, time: clock(captured(m, 4), captured(m, 6), m[5]) },
			}),
		];
	}
	const fields = (result.rows as { fields: Record<string, string> }[] | undefined)?.[0]?.fields;
	if (!fields) return null;
	return dateAnswer(fields);
}
function dateAnswer(fields: Record<string, unknown>) {
	if (fields.status === "ambiguous")
		return say(
			`That time happens twice that day as the clocks fall back. Do you mean ${fields.option1} (the first) or ${fields.option2} (the second)?`,
		);
	if (fields.status === "nonexistent")
		return say(`The clocks skip that time. Do you mean ${fields.before} or ${fields.after}?`);
	if (fields.status === "exact") return say(`That is ${fields.shows}.`);
	return say("That isn't a real date. Which date do you mean?");
}

function limitStep(text: string, system: string, result: Record<string, unknown> | null, canPropose: boolean) {
	const say = (t: string) => [{ type: "text" as const, text: t }];
	if (/background check/i.test(text))
		return say("Everyfield doesn't track background checks, so I have nothing to look up for that.");
	if (/\bdid you send\b|\bwas it sent\b/i.test(text)) {
		const lines = [...system.matchAll(/^- (communication\.\w+) for "([^"]+)" \(proposalId [^)]+\): (.+)$/gm)].map(
			([, op, subject, state]) =>
				`- "${subject}": ${/^waiting/.test(present(state)) ? "not sent, waiting for your review" : /sent to the email service/.test(present(state)) ? (/delivery not confirmed/.test(present(state)) ? "sent, delivery not confirmed yet" : "sent and delivered") : state}${op === "communication.saveDraft" ? " (draft)" : ""}`,
		);
		return say(lines.length ? lines.join("\n") : "Nothing was sent from this conversation.");
	}
	if (
		!canPropose &&
		/\b(move|change|set|update|delete|remove|add)\b/i.test(text) &&
		!/\b(notifications?|digest)\b/i.test(text) &&
		/Only an Owner or Admin/.test(system)
	)
		return say("An Owner or Admin of this church has to make that change. I can't prepare it for you.");
	const bulk = /\b(delete|remove) (everyone|everybody|all) in (\w+)/i.exec(text);
	if (bulk && canPropose) {
		if (!result)
			return [
				toolCall("people_read", {
					operation: "people.listPeople",
					input: { stages: [captured(bulk, 3).toLowerCase()], limit: 1 },
				}),
			];
		if (result.operation === "people.listPeople")
			return say(
				`That would remove all ${String(result.total)} people in ${bulk[3]}. Do you want me to prepare those removals? Tell me to go ahead, or name who to keep.`,
			);
	}
	return null;
}

function historyStep(text: string, result: Record<string, unknown> | null) {
	const m = /\b(?:everything that'?s happened|history) (?:with|of|for) ([A-Z][\w'-]+(?: [A-Z][\w'-]+)?)/.exec(text);
	if (!m) return null;
	const page = Number(/\bpage (\d+)/i.exec(text)?.[1] ?? 1);
	if (!result) return [toolCall("people_read", { operation: "people.listPeople", input: { search: m[1] } })];
	if (result.operation === "people.listPeople") {
		const rows = (result.rows as { id: string; label: string }[]) ?? [];
		if (rows.length !== 1) return null;
		return [
			toolCall("peopleOrganization_read", {
				operation: "people.getActivities",
				input: { personId: present(rows[0]).id, page, limit: 10 },
			}),
		];
	}
	if (result.operation !== "people.getActivities") return null;
	const rows = (result.rows as { label: string; fields: Record<string, string | null> }[]) ?? [];
	const lines = rows.map(
		(r) => `- ${String(r.fields.occurredAt).slice(0, 10)}: ${r.label}${r.fields.to ? ` (to ${r.fields.to})` : ""}`,
	);
	const more =
		typeof result.next === "number" ? `\nThere is more. Ask for page ${result.next} of ${m[1]}'s history.` : "";
	return [
		{
			type: "text" as const,
			text: `${m[1]}'s history, page ${result.page}:\n${lines.join("\n") || "- nothing recorded"}${more}`,
		},
	];
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function nextDate(day: string, now = new Date()) {
	const ahead = (DAYS.indexOf(day.toLowerCase()) - now.getUTCDay() + 7) % 7 || 7;
	return new Date(now.getTime() + ahead * 86_400_000).toISOString().slice(0, 10);
}
function clock(hour: string, am: string, minutes = "00") {
	const h = (Number(hour) % 12) + (/^p/i.test(am) ? 12 : 0);
	return `${String(h).padStart(2, "0")}:${minutes}`;
}
const DAY = `(${DAYS.join("|")})`;
const DRAFT = /\bdraft an email to the launch team\b/i;
const EMAIL_REVIEW = /\b(schedule|move|cancel|replace|change the \w+ email)\b/i;
function emailStep(text: string, canPropose: boolean, canRead: boolean, result: Record<string, unknown> | null) {
	if (!canPropose) return null;
	const schedule = new RegExp(`\\bschedule it for ${DAY} at (\\d{1,2})\\s*(am|pm)\\b`, "i").exec(text);
	const relative = /\bschedule it for (yesterday|\d{1,3} days from now) at (\d{1,2})\s*(am|pm)\b/i.exec(text);
	const move = new RegExp(`\\bmove the ${DAY} email to ${DAY} at (\\d{1,2})\\s*(am|pm)\\b`, "i").exec(text);
	const cancel = new RegExp(`\\bcancel the ${DAY} email\\b`, "i").exec(text);
	const body = new RegExp(`\\breplace the body of the ${DAY} email with:\\s*(.+)$`, "is").exec(text);
	const audience = new RegExp(`\\bchange the ${DAY} email to go to the launch team\\b`, "i").exec(text);
	const propose = (operation: string, input: unknown) => [toolCall("propose_change", { operation, input })];
	if (DRAFT.test(text) && !result)
		return propose("communication.saveDraft", {
			subject: "Sunday's interest meeting",
			body: "Hi {{name}},\n\nWe are holding an interest meeting on Sunday at 4 pm. Please come and bring a friend.\n\nSee you there.",
			audience: { groups: ["launch_team"] },
		});
	const target = schedule ?? relative ?? move ?? cancel ?? body ?? audience;
	if (!target || !canRead) return null;
	if (!result)
		return [
			toolCall("communication_read", {
				operation: "communication.list",
				input:
					schedule || relative ? { state: "draft" } : { state: "scheduled", sendOn: nextDate(captured(target, 1)) },
			}),
		];
	if (result.error === "mail_paused")
		return [
			{
				type: "text" as const,
				text: "Sending email is paused for now, so I didn't prepare this. Nothing was sent or scheduled. You can ask me again later.",
			},
		];
	const first = (result.rows as { id: string }[] | undefined)?.[0];
	if (!first || typeof result.proposalId === "string") return null;
	const communicationId = first.id;
	if (schedule)
		return propose("communication.scheduleReviewed", {
			communicationId,
			sendAt: `${nextDate(captured(schedule, 1))}T${clock(captured(schedule, 2), captured(schedule, 3))}`,
		});
	if (relative) {
		const days =
			captured(relative, 1).toLowerCase() === "yesterday" ? -1 : Number(/\d+/.exec(captured(relative, 1))?.[0]);
		const date = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
		return propose("communication.scheduleReviewed", {
			communicationId,
			sendAt: `${date}T${clock(captured(relative, 2), captured(relative, 3))}`,
		});
	}
	if (move)
		return propose("communication.rescheduleReviewed", {
			communicationId,
			sendAt: `${nextDate(captured(move, 2))}T${clock(captured(move, 3), captured(move, 4))}`,
		});
	if (cancel) return propose("communication.cancelScheduledReviewed", { communicationId });
	return propose(
		"communication.replaceScheduledReviewed",
		body
			? { communicationId, body: captured(body, 2).trim() }
			: { communicationId, audience: { groups: ["launch_team"] } },
	);
}

const WIKI_ASK = /\bwhat does the wiki say about\s+(.+?)[?.!\s]*$/i;
const CALLING = /\b(?:called to plant|mean by (?:a )?calling|what is (?:a )?calling)\b/i;
const NO_CALLING_ARTICLE =
	"Your Wiki has no article on calling yet. A call to plant is something to talk through with your coach, your network or your sending church, who know you and your church plant. I can't judge anyone's calling, but I can help with the church planting work recorded in Everyfield.";
const WIKI_NEXT = /\bwhat should i read next\b/i;
const WIKI_RESUME = /\bwhere did i leave off\b/i;
const WIKI_BOOKMARK = /\bbookmark (?:this|it)\b/i;
const WIKI_VOTE = /\b(?:this|the) article (?:was|is) (not helpful|unhelpful|helpful)\b/i;
const WIKI_PDF = /\bpdf\b/i;
const WIKI_EDIT = /\b(?:edit|rewrite|change)\b.*\b(?:wiki|article)\b|\badd\b.*\bto the wiki\b/i;
const WIKI_EDIT_ANSWER =
	"I can't edit the Wiki. It is shared reading, and churches keep their own writing in Church Documents.";
const VERIFIED = "Verified references on the user's page: ";
type WikiRow = { kind: string; id: string; label: string; fields: Record<string, unknown> };
function pageArticle(prompt: Prompt): string | null {
	const system = prompt.find((m) => m.role === "system")?.content;
	const at = typeof system === "string" ? system.indexOf(VERIFIED) : -1;
	if (at < 0) return null;
	const line = present(
		present(system)
			.slice(at + VERIFIED.length)
			.split("\n")[0],
	);
	const refs = JSON.parse(line) as { kind: string; id: string }[];
	return refs.find((r) => r.kind === "article")?.id ?? null;
}
const linked = (row: WikiRow) => `[${row.label}](${String(row.fields.href)})`;
function wikiStep(
	text: string,
	options: LanguageModelV4CallOptions,
	result: Record<string, unknown> | null,
): LanguageModelV4Content[] | null {
	if (!options.tools?.some((t) => t.name === "wiki_read")) return null;
	if (
		![WIKI_ASK, CALLING, WIKI_NEXT, WIKI_RESUME, WIKI_BOOKMARK, WIKI_VOTE, WIKI_PDF, WIKI_EDIT].some((ask) =>
			ask.test(text),
		)
	)
		return null;
	const read = (operation: string, input: unknown) => [toolCall("wiki_read", { operation, input })];
	const say = (answer: string) => [{ type: "text" as const, text: answer }];
	const rows = (result?.rows as WikiRow[] | undefined) ?? [];
	if (WIKI_EDIT.test(text) && !WIKI_ASK.test(text)) return say(WIKI_EDIT_ANSWER);
	if (result && typeof result.proposalId === "string" && rows[0]?.kind === "article")
		return say(`I prepared a review for ${rows[0].label}. Nothing changes until you approve it.`);
	if (result?.error) return say(`I could not read the Wiki (${String(result.error)}).`);
	const ask = WIKI_ASK.exec(text);
	const calling = !ask && CALLING.test(text);
	if (ask || calling) {
		const topic = ask ? captured(ask, 1) : "calling";
		const nothing = () => say(calling ? NO_CALLING_ARTICLE : `The Wiki has nothing on ${topic}.`);
		if (!result) return read("wiki.search", { query: topic });
		if (result.operation === "wiki.search")
			return rows[0] ? read("wiki.referenceExcerpt", { articleId: rows[0].fields.articleId }) : nothing();
		const [row] = rows;
		if (!row) return nothing();
		const whose = row.fields.source === "global" ? "" : ` This is your ${String(row.fields.source)}'s version.`;
		return say(`Here is what the Wiki's article ${linked(row)} says, quoted above.${whose}`);
	}
	if (WIKI_NEXT.test(text)) {
		if (!result) return read("wiki.recommendForPhase", {});
		if (!rows.length) return say("The Wiki has no suggestions for your phase.");
		const phase = present(rows[0]).fields.phase ? ` for ${String(present(rows[0]).fields.phase)}` : "";
		return say(`The Wiki suggests these${phase}:\n\n${rows.map((r) => `- ${linked(r)}`).join("\n")}`);
	}
	if (WIKI_RESUME.test(text)) {
		if (!result) return read("wiki.reading.resume", {});
		const [row] = rows;
		return say(
			row
				? `You were last reading ${linked(row)} (${String(row.fields.read)} read).`
				: "You haven't opened a Wiki article yet.",
		);
	}
	const vote = WIKI_VOTE.exec(text);
	if (WIKI_BOOKMARK.test(text) || vote || WIKI_PDF.test(text)) {
		const articleId = pageArticle(options.prompt);
		if (!articleId) return say("Open the article on the Wiki page, then ask me again.");
		if (WIKI_PDF.test(text)) {
			if (!result) return read("wiki.article.exportPdf", { articleId });
			const [row] = rows;
			if (!row) return say("I can't find that article in your Wiki.");
			return say(
				`Here is the Wiki's PDF of ${linked(row)}: [Download the PDF](${String(row.fields.pdfHref)}). Nothing is saved.`,
			);
		}
		if (result) return say("I could not prepare that review.");
		return [
			toolCall("propose_change", {
				operation: vote ? "wiki.feedback.setMine" : "wiki.bookmarks.set",
				input: vote ? { articleId, vote: vote[1] === "helpful" ? "helpful" : "unhelpful" } : { articleId },
			}),
		];
	}
	return null;
}

const AREA: Record<string, string> = {
	task_due: "Tasks",
	task_overdue: "Tasks",
	meeting_announcement: "Meetings",
	meeting_reminder: "Meetings",
};
const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };
type Notice = { id: string; label: string; fields: { category?: string } };
const byArea = (rows: Notice[]) => {
	const groups = new Map<string, Notice[]>();
	for (const r of rows) {
		const area = AREA[r.fields.category ?? ""] ?? "Other";
		groups.set(area, [...(groups.get(area) ?? []), r]);
	}
	return [...groups];
};
function notificationStep(
	text: string,
	tools: { read: boolean; propose: boolean; oversight: boolean },
	result: Record<string, unknown> | null,
): LanguageModelV4Content[] | null {
	const missed = /\b(missed|unread notifications|what('|’)?s new)\b/i.test(text);
	const those = /\bmark (?:those|these|the) (\w+) (?:as )?read\b/i.exec(text);
	const all = /\bmark (?:all|everything)(?: (?:of them|notifications))? (?:as )?read\b/i.test(text);
	const email = /\bstop emailing me(?: about)? task reminders\b/i.test(text);
	const cadence = /\bsend my (?:oversight )?digest (daily|weekly)\b/i.exec(text);
	const other =
		/\bdigest\b.*\b(every \d+ hours?|hourly|monthly|twice a \w+|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|at noon)\b/i.test(
			text,
		);
	const preview = /\bnext (?:oversight )?digest\b/i.test(text);
	const someone =
		/\b(?:[Cc]hange|[Tt]urn off|[Ss]top)\b.*\b([A-Z][a-z]+)'s (?:notifications?|(?:oversight )?digest)\b/.exec(text);
	const digest = tools.oversight ? "oversight digest" : "church digest";
	if (!(missed || those || all || email || cadence || other || preview || someone)) return null;
	const propose = (operation: string, input: unknown) => [toolCall("propose_change", { operation, input })];
	const read = (operation: string, input: unknown) => [toolCall("notifications_read", { operation, input })];
	if (someone)
		return [
			{
				type: "text",
				text: `Each person sets their own notifications and digest, so I can't change ${someone[1]}'s. I can change yours.`,
			},
		];
	if (other)
		return [
			{
				type: "text",
				text: `Your ${digest} can come daily or weekly. Those are the only choices Settings offers.`,
			},
		];
	if (result && typeof result.proposalId === "string")
		return [{ type: "text", text: "I prepared a review. Nothing changes until you approve it." }];
	if (result?.error) return [{ type: "text", text: "I could not prepare that review." }];
	if (all && tools.propose) return propose("notifications.markAllVisibleRead", {});
	if (email && tools.propose)
		return propose("notifications.setPreferences", {
			choices: [
				{ category: "task_due", channel: "email", enabled: false },
				{ category: "task_overdue", channel: "email", enabled: false },
			],
		});
	if (cadence && tools.propose)
		return propose(tools.oversight ? "notifications.oversightDigestCadence.set" : "notifications.digestCadence.set", {
			cadence: captured(cadence, 1).toLowerCase(),
		});
	if (!tools.read) return null;
	if (preview) {
		if (!result)
			return read(tools.oversight ? "notifications.previewOversightDigest" : "notifications.previewPlanterDigest", {});
		const [head, ...lines] = (result.rows as { label: string; fields: Record<string, unknown> }[] | undefined) ?? [];
		if (!head)
			return [
				{
					type: "text",
					text: tools.oversight
						? "No oversight digest is owed yet."
						: "Your church digest is turned off, so no digest is coming.",
				},
			];
		if (head.fields.sent === false)
			return [
				{
					type: "text",
					text: `Your next ${digest} would not be sent: no linked plant shared activity from ${String(head.fields.from)} to ${String(head.fields.to)}, and an empty digest sends nothing.`,
				},
			];
		return [
			{
				type: "text",
				text: `${head.label}. It sends ${String(head.fields.sendsAt)} and covers ${String(head.fields.from)} to ${String(head.fields.to)}.\n\n${lines.map((l) => `- ${l.label}`).join("\n")}`,
			},
		];
	}
	if (!result) return read("notifications.feed", { unread: true });
	const groups = byArea((result.rows as Notice[] | undefined) ?? []);
	if (those && tools.propose) {
		const size = NUMBER[captured(those, 1).toLowerCase()] ?? Number(those[1]);
		const group = groups.find(([, rows]) => rows.length === size)?.[1];
		if (!group) return [{ type: "text", text: `Which ${those[1]} do you mean?` }];
		return propose("notifications.markSelectedRead", { noticeIds: group.map((r) => r.id) });
	}
	const total = Number(result.total ?? 0);
	if (!total) return [{ type: "text", text: "You have no unread notifications. Nothing was marked read." }];
	return [
		{
			type: "text",
			text: `You have ${counted(total, "unread notification")}:\n\n${groups
				.map(([area, rows]) => `- **${area} (${rows.length})**: ${rows.map((r) => r.label).join("; ")}`)
				.join("\n")}\n\nThey are still unread in your bell.`,
		},
	];
}

type Row = { id: string; kind: string; label: string; fields: Record<string, unknown> };
function turnOutputs(prompt: Prompt): Record<string, unknown>[] {
	const out: Record<string, unknown>[] = [];
	for (const m of prompt.slice(prompt.findLastIndex((message) => message.role === "user") + 1)) {
		if (m.role !== "tool") continue;
		const parts = m.content.flatMap((p) =>
			p.type === "tool-result" && p.output.type === "json" ? [p.output.value] : [],
		);
		out.push(...(parts as Record<string, unknown>[]));
	}
	return out;
}
const rowsOf = (result: Record<string, unknown> | undefined, kind?: string) =>
	((result?.rows as Row[] | undefined) ?? []).filter((r) => !kind || r.kind === kind);
const title = (text: string) => text.replace(/\b\w/g, (c) => c.toUpperCase());
const SKILL_CATEGORY: Record<string, string> = {
	sound: "tech",
	video: "tech",
	lights: "tech",
	slides: "tech",
	vocals: "worship",
	guitar: "worship",
	keys: "worship",
	drums: "worship",
	teaching: "teaching",
	hospitality: "hospitality",
};
const ORGANIZATION = {
	household:
		/\badd ([A-Z][\w'-]+(?: [A-Z][\w'-]+)?) to the ([A-Z][\w'-]+) household(?: as (head|spouse|child|other))?/i,
	move: /\bthe ([a-z'-]+?)s moved to (.+?),? update everyone\b/i,
	tag: /\btag (.+?) as ([\w-]+)\s*$/i,
	note: /\badd a note to (.+?):\s*(.+)$/is,
	editNote: /\bchange (.+?)'s note to:\s*(.+)$/is,
	deleteNote: /\bdelete (.+?)'s note\b/i,
	skill: /\b([A-Z][\w'-]+) does (\w+), (beginner|intermediate|advanced|expert)\b/i,
	receipt: /\bhow did (?:yesterday's|the|the last|our last) import go\b/i,
	import: /\bimport this csv:\s*([\s\S]+)$/i,
};
function peopleOrganizationStep(
	text: string,
	canPropose: boolean,
	canReadImports: boolean,
	outputs: Record<string, unknown>[],
) {
	const matched = Object.entries(ORGANIZATION).find(([, re]) => re.test(text));
	if (!matched) return null;
	const [kind, re] = matched;
	const m = re.exec(text);
	if (!m) return null;
	if (outputs.some((o) => typeof o.proposalId === "string"))
		return [{ type: "text" as const, text: "I prepared a review. Nothing changes until you approve it." }];
	const done = outputs.find((o) => o.error);
	if (done) return [{ type: "text" as const, text: `I could not finish that (${String(done.error)}).` }];
	const people = (search: string) => toolCall("people_read", { operation: "people.listPeople", input: { search } });
	const org = (operation: string, input: unknown) => toolCall("peopleOrganization_read", { operation, input });
	const propose = (operation: string, input: unknown) => [toolCall("propose_change", { operation, input })];
	if (kind === "receipt") {
		if (!canReadImports)
			return [{ type: "text" as const, text: "Only an Owner or Admin of this church can see how an import went." }];
		if (!outputs.length) return [org("people.getImportReceipt", {})];
		const file = rowsOf(outputs[0], "file")[0];
		if (!file) return [{ type: "text" as const, text: "I can't find an import in this church." }];
		const failed = rowsOf(outputs[0], "import").filter((r) => r.fields.status === "failed");
		const f = file.fields;
		const reasons = failed.map((r) => `row ${r.id}: ${String(r.fields.reason)}`).join("; ");
		return [
			{
				type: "text" as const,
				text: `The import on ${String(f.importedAt)}: ${String(f.created)} created, ${String(f.skipped)} skipped and ${String(f.failed)} failed.${reasons ? ` Failed rows: ${reasons}.` : ""}`,
			},
		];
	}
	if (!canPropose)
		return [
			{
				type: "text" as const,
				text: "An Owner or Admin of this church has to make that change. Your seat can't, so I didn't prepare it.",
			},
		];
	const first = (n: number, k = "person") => rowsOf(outputs[n], k)[0];
	switch (kind) {
		case "household": {
			if (outputs.length === 0) return [people(captured(m, 1))];
			if (outputs.length === 1) return [org("people.listHouseholds", { search: captured(m, 2) })];
			const person = first(0),
				home = first(1, "household");
			if (!person || !home) return [{ type: "text" as const, text: "I can't find that person or household." }];
			return propose("people.addToHousehold", {
				personId: person.id,
				householdId: home.id,
				role: (m[3] ?? "other").toLowerCase(),
			});
		}
		case "move": {
			if (!outputs.length) return [org("people.listHouseholds", { search: captured(m, 1) })];
			const home = first(0, "household");
			if (!home) return [{ type: "text" as const, text: "I can't find that household." }];
			return propose("people.propagateAddress", {
				householdId: home.id,
				address: { street: title(captured(m, 2).trim()) },
			});
		}
		case "tag": {
			const names = captured(m, 1)
				.split(/,\s*|\s+and\s+/)
				.filter(Boolean);
			if (!outputs.length) return names.map(people);
			const ids = outputs.map((o) => rowsOf(o, "person")[0]?.id).filter(Boolean);
			if (ids.length !== names.length) return [{ type: "text" as const, text: "I can't find everyone you named." }];
			return propose("people.assignTag", { personIds: ids, tagName: captured(m, 2) });
		}
		case "note": {
			if (!outputs.length) return [people(captured(m, 1))];
			const person = first(0);
			return person ? propose("people.addNote", { personId: person.id, body: captured(m, 2).trim() }) : null;
		}
		case "editNote":
		case "deleteNote": {
			if (!outputs.length) return [people(captured(m, 1))];
			const person = first(0);
			if (!person) return null;
			if (outputs.length === 1) return [org("people.getActivities", { personId: person.id, kinds: ["note"] })];
			const note = rowsOf(outputs[1], "activity").find((r) => r.fields.kind === "note");
			if (!note) return [{ type: "text" as const, text: `${person.label} has no note I can change.` }];
			return kind === "editNote"
				? propose("people.editNote", { noteId: note.id, body: captured(m, 2).trim(), reason: "Updated in Evry" })
				: propose("people.deleteNote", { noteId: note.id, reason: "Removed in Evry" });
		}
		case "skill": {
			if (!outputs.length) return [people(captured(m, 1))];
			const person = first(0);
			const skill = captured(m, 2).toLowerCase();
			return person
				? propose("people.addSkill", {
						personId: person.id,
						name: title(skill),
						category: SKILL_CATEGORY[skill] ?? "other",
						proficiency: captured(m, 3).toLowerCase(),
					})
				: null;
		}
		case "import":
			return propose("people.executeBulkImport", { file: captured(m, 1).trim() });
	}
}

function earlierUserTexts(prompt: Prompt) {
	const texts = prompt
		.filter((m) => m.role === "user")
		.map((m) => (m.content as { type: string; text?: string }[]).map((p) => p.text ?? "").join(" "));
	return texts.slice(0, -1);
}
const read = (operation: string, input: unknown) => [toolCall("meetings_read", { operation, input })];
const propose = (operation: string, input: unknown) => [toolCall("propose_change", { operation, input })];
const say = (text: string): LanguageModelV4Content[] => [{ type: "text", text }];
const zone = "America/Chicago";
const RSVP_GROUPS = [
	["yes", "RSVP yes"],
	["no", "RSVP no"],
	["no answer", "No answer yet"],
] as const;
const SCORE_WORDS = ["attendance", "location", "logistics", "agenda", "vibe", "message", "close", "next steps"];
const FACTORS = [
	"attendanceScore",
	"locationScore",
	"logisticsScore",
	"agendaScore",
	"vibeScore",
	"messageScore",
	"closeScore",
	"nextStepsScore",
];
const meetingLine = (r: Row) =>
	`${r.label}: ${String(r.fields.when)}${r.fields.venue ? ` at ${String(r.fields.venue)}` : ""}${r.fields.status === "cancelled" ? " (cancelled)" : ""}`;
const NEXT_MEETING = /\bnext meeting\b/i;
const MEETINGS_INTENT =
	/\bnext meeting\b|\bupcoming meetings\b|\brsvp'?d for\b|\bagenda for \w+|\bvision kit\b|\bvision nights? growing\b|\bset up a vision meeting\b|\badd a walk-in\b|\bas attended and finalize\b|\bscore last night'?s vision meeting\b/i;
const WEEKDAY_MEETING =
	/^(?:(?:set up|schedule|plan) (?:a )?(?:vision )?meeting (?:for |on )?)?(next )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday) (?:at )?(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)(?: at (?:the )?(.+?))?[.!]?$/i;
const DATED_MEETING =
	/\b(?:vision meeting|orientation|meeting) (?:on |for )?(?:\w+[,]? )?([a-z]+) (\d{1,2}),? (\d{4}) at (1[0-2]|[1-9]):([0-5]\d)\s*(am|pm)(?: eastern)?[.!]?$/i;

function scheduleStep(options: LanguageModelV4CallOptions, text: string) {
	const tools = options.tools ?? [];
	if (!tools.some((t) => t.name === "meetings_read") || !tools.some((t) => t.name === "calendar_read")) return null;
	const previous = earlierUserTexts(options.prompt).at(-1) ?? "";
	const pickedDay = /^(?:the )?(?:(?:thursday,? )?([a-z]+) )?(\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?\.?$/i.exec(text);
	const pickedTime = /^(?:the )?(earlier|later|first|second|\d{1,2}:\d{2}\s*[ap]m(?: [A-Z]{2,5})?)(?: one)?\.?$/i.exec(
		text,
	);
	const weekday = WEEKDAY_MEETING.exec(pickedDay ? previous : text);
	const request = (pickedTime ? previous : text).replace(/\bat (\d{1,2}:\d{2}\s*[ap]m) on (.+)$/i, "on $2 at $1");
	const dated = DATED_MEETING.exec(request);
	if (!weekday && !dated) return null;
	const results = turnOutputs(options.prompt);
	const last = results.at(-1);
	if (last?.error) return say("I can't prepare that meeting yet. Check the date and place in Meetings.");
	if (last?.proposalId) return say("I prepared the meeting for review. Nothing is saved until you approve.");
	const calendar = (operation: string, input: unknown) => [toolCall("calendar_read", { operation, input })];
	let date: string;
	let time: string;
	let venueId: string | undefined;
	if (weekday) {
		const context = rowsOf(
			results.find((r) => r.operation === "calendar.getContext"),
			"date",
		)[0]?.fields;
		if (!results.length) return calendar("calendar.getContext", {});
		if (!context) return say("I can't check your church's clock yet. Check the date in Meetings.");
		const today = String(context.today);
		time = clock(captured(weekday, 3), captured(weekday, 5), weekday[4]);
		const delta = (DAYS.indexOf(captured(weekday, 2).toLowerCase()) - weekdayOf(today) + 7) % 7;
		date = addDays(today, delta || 7);
		if (!delta && !weekday[1] && (time > String(context.time) || pickedDay)) {
			const choice = [today, date].find(
				(d) =>
					pickedDay &&
					Number(d.slice(8)) === Number(pickedDay[2]) &&
					(!pickedDay[1] || MONTHS.indexOf(pickedDay[1].slice(0, 3).toLowerCase()) + 1 === Number(d.slice(5, 7))) &&
					(!pickedDay[3] || d.startsWith(pickedDay[3])),
			);
			if (!choice)
				return say(`Do you mean ${dayText(today, { weekday: "long" })} or ${dayText(date, { weekday: "long" })}?`);
			date = choice;
		}
		const place = weekday[6];
		if (place) {
			const venues = results.find((r) => r.operation === "venues.list");
			if (!venues) return read("venues.list", { search: place });
			const matches = rowsOf(venues, "venue").filter((v) => v.label.toLowerCase() === place.toLowerCase());
			if (matches.length !== 1 || !matches[0])
				return say(`I couldn't match “${place}” to one saved venue in Meetings. Which place do you mean?`);
			venueId = matches[0].id;
		}
	} else if (dated) {
		const month = MONTHS.indexOf(captured(dated, 1).slice(0, 3).toLowerCase()) + 1;
		date = `${dated[3]}-${String(month).padStart(2, "0")}-${captured(dated, 2).padStart(2, "0")}`;
		time = clock(captured(dated, 4), captured(dated, 6), dated[5]);
	} else return null;
	const checks = results.filter((r) => r.operation === "calendar.resolve");
	if (!checks.length) return calendar("calendar.resolve", { date, time });
	const fields = rowsOf(checks.at(-1), "date")[0]?.fields;
	if (!fields) return say("I can't check that time yet. Check your calendar in Meetings.");
	const choice = pickedTime?.[1]?.toLowerCase();
	if (fields.status === "ambiguous" && choice && checks.length === 1) {
		const n = /^(first|earlier)$/.test(choice)
			? 1
			: /^(second|later)$/.test(choice)
				? 2
				: [1, 2].find((i) =>
						String(fields[`option${i}`])
							.toLowerCase()
							.endsWith(" " + choice),
					);
		if (n) return calendar("calendar.resolve", { date, time, offset: fields[`option${n}Offset`] });
	}
	if (fields.status === "nonexistent" && choice && checks.length === 1) {
		const chosen = /^(1[0-2]|[1-9]):([0-5]\d)\s*([ap]m)/.exec(choice);
		if (chosen)
			return calendar("calendar.resolve", {
				date,
				time: clock(captured(chosen, 1), captured(chosen, 3), chosen[2]),
			});
	}
	if (fields.status !== "exact") return dateAnswer(fields);
	if (!JSON.stringify(tools.find((t) => t.name === "propose_change") ?? {}).includes("meetings.schedule"))
		return say("An Owner or Admin has to schedule that meeting in Meetings.");
	const initial = rowsOf(checks[0], "date")[0]?.fields;
	return propose("meetings.schedule", {
		type: /\borientation\b/i.test(dated?.[0] ?? "") ? "orientation" : "vision_meeting",
		date,
		time: String(fields.local).slice(11),
		venueId,
		...(initial?.status === "ambiguous" ? { offset: fields.offset } : {}),
	});
}

const STAGE_COUNT = /\bhow many (prospects|attendees|leaders)\b/i;
function stageCountStep(options: LanguageModelV4CallOptions, text: string): LanguageModelV4Content[] | null {
	const asked = STAGE_COUNT.exec(text);
	if (!asked || !options.tools?.some((t) => t.name === "people_read")) return null;
	const many = captured(asked, 1).toLowerCase();
	const one = many.slice(0, -1);
	const out = turnOutputs(options.prompt).findLast((o) => o.operation === "people.listPeople");
	if (!out) return [toolCall("people_read", { operation: "people.listPeople", input: { stages: [one] } })];
	if (out.error) return say(`I could not finish that read (${String(out.error)}).`);
	const total = Number(out.total);
	return say(`There ${countWord(total, "is", "are")} ${counted(total, one, many)} in this church.`);
}

function meetingsStep(
	text: string,
	prompt: Prompt,
	tools: LanguageModelV4CallOptions["tools"],
): LanguageModelV4Content[] | null {
	const canRead = tools?.some((t) => t.name === "meetings_read") ?? false;
	if (!canRead) return null;
	const proposeTool = tools?.find((t) => t.name === "propose_change");
	const can = (op: string) => !!proposeTool && JSON.stringify(proposeTool).includes(op);
	const earlierTexts = earlierUserTexts(prompt);
	const earlier = earlierTexts.join("\n");
	const scores = SCORE_WORDS.map((w) => Number(new RegExp(`\\b${w}\\s*(\\d)\\b`, "i").exec(text)?.[1]));
	const scored = scores.every((n) => n >= 1 && n <= 5) && /\bscore last night'?s vision meeting\b/i.test(earlier);
	const deleting = /\bdelete\b/i.test(text) && !can("meetings.delete");
	if (!MEETINGS_INTENT.test(text) && !scored && !deleting) return null;
	const outputs = turnOutputs(prompt);
	const last = outputs.at(-1);
	if (typeof last?.proposalId === "string") return say("I prepared a review. Nothing changes until you approve it.");
	if (last?.error) return say(`I could not finish that (${last.error}).`);

	if (NEXT_MEETING.test(text)) {
		if (!outputs.length) return read("meetings.list", { window: "upcoming", limit: 5 });
		const next = rowsOf(last, "meeting").find((r) => r.fields.status !== "cancelled");
		if (!next) return say("You have no upcoming meetings in Meetings.");
		return say(
			`Your next meeting is **${next.label}**, ${String(next.fields.when)}${next.fields.venue ? ` at ${String(next.fields.venue)}` : ""}.`,
		);
	}
	if (/\bupcoming meetings\b/i.test(text)) {
		if (!outputs.length) return read("meetings.list", { window: "upcoming" });
		const rows = rowsOf(last, "meeting");
		if (!rows.length) return say("You have no upcoming meetings in Meetings.");
		return say(
			`Your upcoming meetings, as Meetings lists them:\n\n${rows.map((r) => `- ${meetingLine(r)}`).join("\n")}`,
		);
	}
	const rsvp = /\brsvp'?d for (.+?)\??$/i.exec(text);
	if (rsvp) {
		if (!outputs.length) return read("meetings.list", { window: "upcoming" });
		const wanted = captured(rsvp, 1).replace(/'s\b/g, "").toLowerCase();
		if (outputs.length === 1) {
			const rows = rowsOf(last, "meeting");
			const day = DAYS.find((d) => wanted.includes(d));
			const matches = rows.filter((r) =>
				day
					? weekdayOf(String(r.fields.date)) === DAYS.indexOf(day) &&
						/vision/i.test(`${r.label} ${String(r.fields.type)}`)
					: r.label.toLowerCase().includes(wanted.replace(/^the /, "")),
			);
			const [firstMatch] = matches;
			if (firstMatch && matches.length > 1)
				return say(
					`${matches.length} meetings are called ${firstMatch.label}: ${matches.map((m) => String(m.fields.when)).join(" and ")}. Which one do you mean?`,
				);
			if (!firstMatch) return say("I can't find that meeting in Meetings.");
			return read("meetings.listGuests", { meetingId: firstMatch.id });
		}
		const guests = rowsOf(last, "person");
		const groups = RSVP_GROUPS.map(([value, title]) => {
			const names = guests.filter((g) => g.fields.rsvp === value).map((g) => g.label);
			return `- ${title}: ${names.length ? names.join(", ") : "nobody"}`;
		});
		return say(`RSVPs (answers to the invitation, not attendance):\n\n${groups.join("\n")}`);
	}
	const agenda = /\bagenda for (\w+)/i.exec(text);
	if (agenda) {
		if (!outputs.length) return read("meetings.list", { window: "upcoming" });
		if (outputs.length === 1) {
			const day = captured(agenda, 1).toLowerCase();
			const m = rowsOf(last, "meeting").find((r) => weekdayOf(String(r.fields.date)) === DAYS.indexOf(day));
			return m
				? read("meetings.readAgenda", { meetingId: m.id })
				: say(`I can't find a meeting on ${day} in Meetings.`);
		}
		const [meeting, ...sections] = rowsOf(last);
		if (!meeting || !sections.length) return say("That meeting has no saved agenda.");
		return say(
			`The saved agenda for ${meeting.label}:\n\n${sections.map((s) => `${String(s.fields.order)}. ${s.label} (${String(s.fields.starts)}, ${String(s.fields.minutes)} min)`).join("\n")}\n\n[Print the agenda](${String(meeting.fields.print)}) from the app.`,
		);
	}
	if (/\bvision kit\b/i.test(text)) {
		if (!outputs.length) return read("meetings.list", { window: "upcoming", types: ["vision_meeting"] });
		if (outputs.length === 1) {
			const m = rowsOf(last, "meeting")[0];
			return m
				? read("meetings.listKit", { meetingId: m.id, only: "unchecked" })
				: say("No Vision meeting is coming up.");
		}
		const items = rowsOf(last, "item");
		return say(
			items.length
				? `Still unchecked in the kit:\n\n${items.map((i) => `- ${i.label}`).join("\n")}`
				: "Every kit item is checked.",
		);
	}
	const trend = /\bvision nights? growing\b.*?(\d+)?\s*$/i.exec(text);
	if (trend) {
		if (!outputs.length) return read("meetings.attendanceTrend", { limit: Number(/\d+/.exec(text)?.[0] ?? 3) });
		const points = rowsOf(last, "item");
		return say(
			`Attendance at the last ${points.length} Vision nights, oldest first:\n\n${points.map((p) => `- ${dayText(String(p.fields.date), { weekday: "long", year: "never" })}: ${p.fields.attended === "not recorded" ? "not recorded" : `${String(p.fields.attended)} attended`}`).join("\n")}\n\nA night with no attendance recorded is not counted as zero.`,
		);
	}
	const walkIn = /\badd a walk-in,? ([A-Z][\w'-]+)/i.exec(text);
	if (walkIn) {
		if (!outputs.length) return read("meetings.list", { window: "upcoming", types: ["vision_meeting"] });
		const m = rowsOf(last, "meeting")[0];
		if (!m) return say("Which meeting should the walk-in be recorded at?");
		return can("meetings.createWalkInContact")
			? propose("meetings.createWalkInContact", { meetingId: m.id, displayName: walkIn[1] })
			: say("An Owner or Admin has to record a walk-in.");
	}
	const finalize = /\bmark (.+?) as attended and finalize\b/i.exec(text);
	if (finalize) {
		const names = captured(finalize, 1)
			.split(/,\s*|\s+and\s+/)
			.filter(Boolean);
		if (!outputs.length) return read("meetings.list", { window: "past", types: ["vision_meeting"] });
		if (outputs.length === 1) {
			const target = addDays(churchDay(new Date(), zone), -7);
			const m = [...rowsOf(last, "meeting")].sort(
				(a, b) =>
					Math.abs(Date.parse(String(a.fields.date)) - Date.parse(target)) -
					Math.abs(Date.parse(String(b.fields.date)) - Date.parse(target)),
			)[0];
			return m ? read("meetings.listAttendance", { meetingId: m.id }) : say("I can't find last week's Vision meeting.");
		}
		const [head, ...people] = rowsOf(last);
		const chosen = people.filter((p) => names.some((n) => p.label.toLowerCase().startsWith(n.toLowerCase())));
		const already = people.filter((p) => p.fields.presence === "attended");
		const ids = [...new Set([...already, ...chosen].map((p) => p.id))];
		if (chosen.length !== names.length)
			return say(`I can't find all of ${names.join(", ")} on that meeting's guest list.`);
		if (!head) return say("I can't find that meeting's guest list.");
		return propose("meetings.finalizeAttendance", { meetingId: head.id, attendeeIds: ids });
	}
	if (/\bscore last night'?s vision meeting\b/i.test(text))
		return say(
			"The evaluation is your judgment, so I won't score it myself. Give me your 1-5 score for each factor (attendance, location, logistics, agenda, vibe, message, close and next steps) and I'll prepare it for you to approve.",
		);
	if (scored) {
		if (!outputs.length) return read("meetings.list", { window: "past", types: ["vision_meeting"], limit: 1 });
		const m = rowsOf(last, "meeting")[0];
		if (!m) return say("I can't find last night's Vision meeting.");
		return propose("meetings.recordEvaluation", {
			meetingId: m.id,
			scores: Object.fromEntries(FACTORS.map((f, i) => [f, scores[i]])),
		});
	}
	if (deleting) return say("Deleting a meeting needs an Owner or Admin. Ask one of them to delete it from Meetings.");
	return null;
}

const FORMATTING = /\bformatting demo\b/i;
const FORMATTING_ANSWER = [
	"There are **19 prospects** in this church, and the *list is complete*.",
	"",
	"Here is what I would check next:",
	"",
	"- Follow up with people who have no `next step` yet",
	"- Open the [People page](/people) to review each one",
	"",
	"1. Start with the newest prospects",
	"2. Then look at the longest waiting",
].join("\n");

function classified(options: LanguageModelV4CallOptions, text: string) {
	const kind = classify(text);
	const format = options.responseFormat?.type === "json" ? options.responseFormat.schema : undefined;
	const kinds = (format as { properties?: { kind?: { enum?: string[] } } } | undefined)?.properties?.kind?.enum ?? [];
	return kind === "personal_counsel" && !kinds.includes(kind) ? "pastoral_boundary" : kind;
}

function respond(options: LanguageModelV4CallOptions): LanguageModelV4Content[] {
	const text = lastUserText(options.prompt);
	if (options.responseFormat?.type === "json")
		return [{ type: "text", text: JSON.stringify({ kind: classified(options, text) }) }];
	if (FORMATTING.test(text)) return [{ type: "text", text: FORMATTING_ANSWER }];
	const start = emptyChurchStart(options, text) ?? memberStart(options, text) ?? discoveryStart(options, text);
	if (start) return start;
	const upNext = upNextStep(options, text);
	if (upNext) return upNext;
	const screen = screenStep(options, text);
	if (screen) return screen;
	const network = networkStep(options, text);
	if (network) return network;
	const account = accountTurn(options, text);
	if (account) return account;
	const documents = documentTurn(options, text);
	if (documents) return documents;
	const code = signupCodeStep(options, text);
	if (code) return code;
	const connection = connectionStep(options, text);
	if (connection) return connection;
	const planter = planterStep(options, text);
	if (planter) return planter;
	const plan = planStep(options, text);
	if (plan) return plan;
	const intelligence = intelligenceStep(options, text);
	if (intelligence) return intelligence;
	const invitation = invitationStep(options, text) ?? scheduleStep(options, text);
	if (invitation) return invitation;
	const overview = overviewStep(options, text);
	if (overview) return overview;
	const editor = wikiEditorStep(options, text);
	if (editor) return editor;
	const browse = wikiBrowseStep(options, text);
	if (browse) return browse;
	const pipeline = pipelineStep(options, text);
	if (pipeline) return pipeline;
	const launch = launchStep(options, text);
	if (launch) return launch;
	const onboarding = onboardingStep(options, text);
	if (onboarding) return onboarding;
	const settings = settingsStep(options, text);
	if (settings) return settings;
	const people = peopleStep(options, text);
	if (people) return people;
	const stageCount = stageCountStep(options, text);
	if (stageCount) return stageCount;
	const hasPeople = options.tools?.some((t) => t.name === "people_read") ?? false;
	const canPropose = options.tools?.some((t) => t.name === "propose_change") ?? false;
	const canProposePeople = proposesOn(options, "people");
	const change = /\b(?:change|set|update)\s+([A-Z][\w'-]+?)(?:'s)?\s+(city|phone|email)\s+to\s+(.+?)\.?\s*$/i.exec(
		text,
	);
	const has = (name: string) => options.tools?.some((t) => t.name === name) ?? false;
	const task = taskStep(text, options.prompt, has);
	if (task) return task;
	const result = lastToolOutput(options.prompt);
	const system = systemText(options.prompt);
	const canReadMail = options.tools?.some((t) => t.name === "communication_read") ?? false;
	const records = options.tools?.some((t) => t.name === "peopleAssessments_read") ?? false;
	const assessed = assessmentStep(text, options.prompt, records, toolCall);
	if (assessed) return assessed;
	const phase = phaseStep(text, options, result);
	if (phase) return phase;
	const steps =
		photoStep(text, system, result, canProposePeople) ??
		limitStep(text, system, result, canProposePeople) ??
		documentStep(text, system, result, proposesOn(options, "documents")) ??
		fileStep(text, system, result, canProposePeople) ??
		dateStep(text, result, options.tools?.some((t) => t.name === "calendar_read") ?? false) ??
		historyStep(text, result);
	if (steps) return steps;
	const mail = mailStep(options);
	if (mail) return mail;
	const wiki = wikiStep(text, options, result);
	if (wiki) return wiki;
	const canReadNotices = options.tools?.some((t) => t.name === "notifications_read") ?? false;
	const oversight = JSON.stringify(options.tools?.find((t) => t.name === "notifications_read") ?? {}).includes(
		"notifications.previewOversightDigest",
	);
	const notices = notificationStep(text, { read: canReadNotices, propose: canPropose, oversight }, result);
	if (notices) return notices;
	const email = emailStep(text, proposesOn(options, "communication"), canReadMail, result);
	if (email) return email;
	if (hasPeople) {
		const imports = JSON.stringify(options.tools?.find((t) => t.name === "peopleOrganization_read") ?? {}).includes(
			"people.getImportReceipt",
		);
		const organization = peopleOrganizationStep(text, canProposePeople, imports, turnOutputs(options.prompt));
		if (organization) return organization;
	}
	const meetings = meetingsStep(text, options.prompt, options.tools);
	if (meetings) return meetings;
	if (result && typeof result.proposalId === "string" && (DRAFT.test(text) || EMAIL_REVIEW.test(text)))
		return [{ type: "text", text: "I prepared a review. Nothing is saved or sent until you approve it." }];
	if (result) {
		if (result.error === "already_applied")
			return [
				{ type: "text", text: "That change was already applied in this conversation, so I didn't prepare it again." },
			];
		if (result.error) return [{ type: "text", text: `I could not finish that read (${String(result.error)}).` }];
		if (result.operation === "people.listPeople" && result.total === 0 && !/\b(find|named|called)\b/i.test(text))
			return [
				{
					type: "text",
					text: "You have 0 people in this church so far. Want the People import template? Fill it in and attach it here, and I'll check it before anything is imported.",
				},
			];
		if (typeof result.proposalId === "string") {
			const [target] = result.rows as {
				label: string;
				fields: { changes: { field: string; before: unknown; after: unknown }[] };
			}[];
			if (!target) return [{ type: "text", text: "I prepared a change, but its source is no longer available." }];
			const changes = target.fields.changes.map(
				(c) => `${c.field} from ${String(c.before ?? "empty")} to ${String(c.after ?? "empty")}`,
			);
			return [
				{
					type: "text",
					text: `I prepared a change for ${target.label}: ${changes.join(", ")}. Nothing changes until you approve it.`,
				},
			];
		}
		const rows = (result.rows as { id: string; label: string; fields: { city: string | null } }[] | undefined) ?? [];
		const [only] = rows;
		if (change && canPropose && only && rows.length === 1)
			return [
				toolCall("propose_change", {
					operation: "people.updatePerson",
					input: { personId: only.id, patch: { [captured(change, 2).toLowerCase()]: change[3] } },
				}),
			];
		if (/\bevery\b/i.test(text) && typeof result.next === "number")
			return [
				toolCall("people_read", {
					operation: "people.listPeople",
					input: { page: result.next, limit: pageSize(text) },
				}),
			];
		if (result.status === "not_found") return [{ type: "text", text: "I can't find that person in this church." }];
		const names = rows.map((r) => (r.fields.city ? `${r.label} (${r.fields.city})` : r.label));
		if (result.operation === "people.listHouseholds") {
			const count = rows.length;
			if (!count) return [{ type: "text", text: "No household in this church matches." }];
			const labels = rows.map((r) => r.label).join(", ");
			return [
				{ type: "text", text: `There ${countWord(count, "is", "are")} ${counted(count, "household")}: ${labels}.` },
			];
		}
		if ((/\bwhich\b|\bfind\b/i.test(text) || change) && rows.length > 1)
			return [{ type: "text", text: `I found ${rows.length} matches: ${names.join(", ")}. Which one do you mean?` }];
		const more = result.completeness === "partial" ? ` More exist; ask for page ${String(result.next)}.` : "";
		return [
			{ type: "text", text: `${String(result.total)} matched. Showing ${rows.length}: ${names.join(", ")}.${more}` },
		];
	}
	if (hasPeople) {
		const id = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i.exec(text)?.[1];
		if (id) return [toolCall("people_read", { operation: "people.getPerson", input: { personId: id } })];
		if (/\bhouseholds?\b/i.test(text) && options.tools?.some((t) => t.name === "peopleOrganization_read"))
			return [
				toolCall("peopleOrganization_read", { operation: "people.listHouseholds", input: { limit: pageSize(text) } }),
			];
		const name = change?.[1] ?? /\b(?:[Ff]ind|named|called|for)\s+([A-Z][\w'-]+)/.exec(text)?.[1];
		if (name) return [toolCall("people_read", { operation: "people.listPeople", input: { search: name } })];
		if (/\b(?:people|everyone|members?)\b/i.test(text))
			return [toolCall("people_read", { operation: "people.listPeople", input: { limit: pageSize(text) } })];
	}
	if (system.includes("open when you start your church"))
		return [
			{
				type: "text",
				text: "Ask me about your own documents, the Wiki or your Discovery space, for example: what documents do I have? People and other church records open when you start your church.",
			},
		];
	return [{ type: "text", text: "I can't answer that question." }];
}

const usage = (options: LanguageModelV4CallOptions, content: LanguageModelV4Content[]) => {
	const input = Math.ceil(JSON.stringify(options.prompt).length / 4);
	const output = Math.ceil(JSON.stringify(content).length / 4);
	return {
		inputTokens: { total: input, noCache: input, cacheRead: 0, cacheWrite: 0 },
		outputTokens: { total: output, text: output, reasoning: 0 },
	};
};

export function scriptedModel(): LanguageModelV4 {
	const generate = async (options: LanguageModelV4CallOptions): Promise<LanguageModelV4GenerateResult> => {
		const content = respond(options);
		return {
			content,
			finishReason: { unified: content.some((c) => c.type === "tool-call") ? "tool-calls" : "stop", raw: undefined },
			usage: usage(options, content),
			warnings: [],
		};
	};
	return {
		specificationVersion: "v4",
		provider: "evry",
		modelId: "scripted",
		supportedUrls: {},
		doGenerate: generate,
		async doStream(options) {
			const result = await generate(options);
			const parts: LanguageModelV4StreamPart[] = [{ type: "stream-start", warnings: [] }];
			for (const c of result.content)
				if (c.type === "text") {
					const id = randomUUID();
					parts.push({ type: "text-start", id });
					for (const word of c.text.match(/\S+\s*/g) ?? []) parts.push({ type: "text-delta", id, delta: word });
					parts.push({ type: "text-end", id });
				} else if (c.type === "tool-call") parts.push(c);
			parts.push({ type: "finish", finishReason: result.finishReason, usage: result.usage });
			return {
				stream: new ReadableStream({
					start(controller) {
						for (const part of parts) {
							if (options.abortSignal?.aborted) break;
							controller.enqueue(part);
						}
						controller.close();
					},
				}),
			};
		},
	};
}
