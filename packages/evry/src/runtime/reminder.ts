import { createLaunchReader } from "@everyfield/domain/launch";
import type { Database } from "@everyfield/db/client";
import type { z } from "zod";
import { listTasks, ownerOrAdmin } from "../adapters/tasks/reads/index.ts";
import { listPeople } from "../adapters/people/reads/index.ts";
import { clarification, deadline, reminder, resumeReminder } from "../calendar/index.ts";
import type { EvryActor } from "../context/actor.ts";
import type { ConversationEvent } from "../conversations/store.ts";
import type { ReadAdapter, SourceResult } from "../catalog/types.ts";
import type { ToolHandlers } from "./tools.ts";

export type Pending = z.infer<typeof clarification>;
type Answer = { text: string; pending?: Pending };
export async function reminderTurn(
	db: Database,
	actor: EvryActor,
	zone: string,
	now: Date,
	message: { sequence: number; body: { text: string } },
	history: ConversationEvent[],
	read: <I>(adapter: ReadAdapter<I>, input: I) => Promise<{ result: SourceResult } | { error: string }>,
	prepare: ToolHandlers["propose"],
): Promise<Answer | null> {
	if (!ownerOrAdmin(actor)) return null;
	const last = history.at(-1);
	const pending =
		last?.kind === "status" && last.body.text ? clarification.safeParse(last.body.deadline).data : undefined;
	const fresh = reminder(message.body.text);
	const prior =
		!fresh && pending ? history.find((e) => e.sequence === pending.sequence && e.kind === "user_message") : undefined;
	const original = typeof prior?.body.text === "string" ? reminder(prior.body.text) : null;
	const request = fresh ?? (original && pending && resumeReminder(original, pending.choice, message.body.text));
	if (!request) return null;
	const sequence = prior?.sequence ?? message.sequence;
	let launch = null;
	if (request.day?.includes("before launch")) {
		const plan = await createLaunchReader().readPlan(db, actor.authority);
		if (plan.status !== "ok") return { text: "I couldn’t check the launch plan. Please try again." };
		launch = plan.value.plan.launch?.targetDate ?? null;
	}
	const when = deadline(
		request,
		zone,
		now,
		launch,
		prior ? pending?.choice : undefined,
		prior ? message.body.text : "",
	);
	if ("question" in when)
		return { text: when.question, ...(when.choice && { pending: { sequence, choice: when.choice } }) };
	const { due, offsetSeconds } = when;
	const { kind } = request;
	const previous = history.filter((e) => e.sequence < sequence).slice(-2);
	const named = previous.find((e) => e.kind === "user_message")?.body.text;
	const subject =
		typeof named === "string"
			? /\btask (?:called|titled|named|is) ["“]?(.+?)["”]?[.!?]*$/i.exec(named)?.[1]
			: undefined;
	const title = request.title || subject || "";
	const propose = async (operation: string, input: object) => {
		const reply = await prepare({ operation, input, offsetSeconds });
		return {
			text: reply.proposalId
				? "I prepared a review. Nothing changes until you approve it."
				: "I couldn’t prepare that reminder. Nothing changed.",
		};
	};
	if (kind === "create")
		return propose("tasks.create", { title: title.charAt(0).toUpperCase() + title.slice(1), due, assigneeIds: ["me"] });
	const people = kind === "follow";
	const adapter = people ? listPeople : listTasks;
	const query = adapter.input.safeParse(
		people ? { search: title } : { mine: true, followUps: "exclude", ...(title && { search: title }) },
	);
	const reply = query.success ? await read(adapter, query.data) : null;
	if (!reply || "error" in reply) return { text: "I couldn’t check that reminder. Nothing changed." };
	const { result } = reply;
	const found = result.rows.filter((row) =>
		title
			? row.label.toLowerCase() === title.toLowerCase()
			: previous.some(
					(e) => typeof e.body.text === "string" && e.body.text.toLowerCase().includes(row.label.toLowerCase()),
				),
	);
	const target = found.length === 1 && result.total === result.rows.length ? found[0] : undefined;
	if (!target)
		return { text: people ? "Which person should I follow up with?" : "Which of your tasks should I update?" };
	return people
		? propose("tasks.createFollowUp", { personId: target.id, due, assigneeIds: ["me"] })
		: propose("tasks.edit", { taskId: target.id, patch: { due } });
}
