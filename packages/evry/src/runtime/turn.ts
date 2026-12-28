import type { Database } from "@everyfield/db/client";
import { reminderTurn, type Pending } from "./reminder.ts";
import { streamText, type ModelMessage, type StopCondition, type ToolSet } from "ai";
import { READ_DRAFT, readCatalog, SELECT_RETURNED_ROWS } from "../catalog/catalog.ts";
import { invokeRead } from "../catalog/invoke.ts";
import { guestCoverageQuestion } from "@everyfield/contracts/followups";
import { onlyCoverage } from "../adapters/followups/reads/index.ts";
import { teamComparison } from "../adapters/oversight/reads/index.ts";
import { ownerZone } from "../adapters/clock.ts";
import { verifyPeople } from "../adapters/people/reads/index.ts";
import { stepPointer } from "../adapters/tasks/reads/upnext.ts";
import { liveRowKeys } from "../conversations/liveness.ts";
import type { ReadAdapter, SourceResult } from "../catalog/types.ts";
import { sameContext, type EvryActor } from "../context/actor.ts";
import { resolveLeadsTeam, resolveSelf } from "../context/self.ts";
import { resolveResidency } from "../context/residency.ts";
import { resolveEmptyChurch } from "../context/empty-church.ts";
import { discoveryStartHere, memberWelcome } from "../context/first-answer.ts";
import { resolveLaunchTeamGoal } from "../context/launch-goal.ts";
import {
	BOUNDARY_TEXT,
	capabilitiesAnswer,
	classifyRequest,
	compileContext,
	resolveReferences,
} from "../context/compile.ts";
import { readAttachment } from "../attachments/store.ts";
import { conversationState, readReviews } from "../conversations/store.ts";
import { notesRead, readNotes, updateNotes } from "../conversations/notes.ts";
import type { PrivateStorage } from "@everyfield/db/schema";
import { EvryRefusal, projectError, scrub } from "../context/errors.ts";
import { LIMITS, type StopReason } from "../context/limits.ts";
import { prepareProposal } from "../proposals/store.ts";
import type { MailPort, NativePorts } from "../proposals/types.ts";
import type { QualifiedModel } from "./model.ts";
import { appendEvent, loadHistory, loadTurn, savedResult, type RunLease, type Turn } from "./run-store.ts";
import { liveRoom } from "./live.ts";
import {
	type ToolHandlers,
	modelTools,
	proposalForModel,
	refusalForModel,
	resultForModel,
	reviewsRead,
} from "./tools.ts";
import { meteredModel } from "./spend.ts";
import { traced, traceTurn, type Claimed } from "./trace.ts";
import { isTransient } from "@everyfield/domain/log";

export type RunDeps = {
	db: Database;
	model: QualifiedModel;
	freshActor(session: string): Promise<EvryActor | null>;
	mail?: MailPort | null;
	storage?: PrivateStorage | null;
	native?: NativePorts | null;
	now?: () => Date;
};
function meetingRequest(text: string) {
	return (
		/\b(meetings?|orientation|invitations?|invites?|vision night|\d{1,2}:\d{2}(?:am|pm)?)\b/i.test(text) ||
		/^(?:next )?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday) (?:at )?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(
			text.trim(),
		)
	);
}

const WITHHELD_TEXT = "[An earlier part of this answer used a source that is no longer available.]";

export type RunOutcome = "succeeded" | "failed" | "lost";

const ATTACHMENT_REFUSALS = new Set<string>(["attachment_elsewhere", "attachment_gone"]);
const blocked = (model: QualifiedModel) => model.status === "unavailable" && model.releaseGate === "blocked";
export async function runTurn(deps: RunDeps, lease: RunLease, claimed?: Claimed): Promise<RunOutcome> {
	const turn = await loadTurn(deps.db, lease);
	if (!turn) return "lost";
	if (blocked(deps.model)) return run(deps, lease, turn, () => undefined);
	const { conversation_id: conversationId, message } = turn;
	return traceTurn(
		{
			turnId: lease.turnId,
			conversationId,
			submittedAt: message.createdAt,
			request: scrub(message.body.text),
			claimed,
		},
		(report) => run(deps, lease, turn, report),
	);
}

async function run(
	deps: RunDeps,
	lease: RunLease,
	turn: Turn,
	report: (output: Record<string, unknown>) => void,
): Promise<RunOutcome> {
	const { db } = deps;
	const abort = new AbortController();
	const wall = setTimeout(() => abort.abort("wall_time"), LIMITS.wallMs);
	let lost = false;
	let stop: StopReason = "completed";
	let failure: EvryRefusal | null = null;
	let teamSharing: string | undefined;
	let text = "";
	let pending = "";
	let deadline: Pending | undefined;
	let toolCalls = 0;
	let cards = 0;
	const filesOf = (fresh: EvryActor) => ({
		read: (id: string) => readAttachment(db, deps.storage ?? null, fresh, turn.conversation_id, id),
	});
	const usage = { inputTokens: 0, outputTokens: 0 };
	let meter: ReturnType<typeof meteredModel> | null = null;
	let firstText = true;
	const room = liveRoom(turn.conversation_id);
	room.begin(lease.turnId);
	const saves: { running: Promise<void> | null; failed: { error: unknown } | null } = { running: null, failed: null };
	const save = async (kind: "assistant_text" | "tool_result", body: Record<string, unknown>) => {
		if (kind === "tool_result") await drain();
		const append = () => appendEvent(db, lease, turn.conversation_id, kind, body);
		const first = kind === "assistant_text" && firstText;
		firstText &&= !first;
		const sequence = lost
			? null
			: first
				? await traced("first text saved", append, () => ({
						submitToFirstTextMs: Date.now() - turn.message.createdAt.getTime(),
					}))
				: await append();
		if (sequence === null && !lost) {
			lost = true;
			abort.abort("lost");
		}
		return sequence;
	};
	const kick = () => {
		if (saves.running || !pending || lost) return;
		saves.running = (async () => {
			try {
				while (pending && !lost) {
					const delta = pending;
					pending = "";
					await save("assistant_text", { text: delta });
				}
			} catch (error) {
				saves.failed = { error };
			} finally {
				saves.running = null;
			}
		})();
	};
	const drain = async () => {
		kick();
		while (saves.running) await saves.running;
		if (saves.failed) throw saves.failed.error;
	};
	const fail = (error: EvryRefusal) => {
		failure ??= error;
		stop = "failed";
		abort.abort("failed");
	};
	const finish = async (awaitingPlant?: boolean): Promise<RunOutcome> => {
		if (lost) return "lost";
		const failed = stop === "failed";
		const sequence = await appendEvent(
			db,
			lease,
			turn.conversation_id,
			"status",
			{
				state: failed ? "failed" : stop === "completed" || stop === "policy_boundary" ? "completed" : "stopped",
				reason: stop,
				...(deadline && { deadline }),
				awaitingPlant,
				teamSharing,
				text,
				usage: { ...usage, toolCalls, ...(meter && { costMicroUsd: meter.charged() }) },
				...(failed ? { error: projectError(failure) } : {}),
			},
			true,
		);
		if (sequence === null) return "lost";
		report({ text, stop });
		return failed ? "failed" : "succeeded";
	};

	try {
		if (blocked(deps.model)) throw new EvryRefusal("evry_unavailable");
		if (deps.model.status === "paused") throw new EvryRefusal("model_paused");
		const session = turn.session_id;
		const checked = session ? await traced("access check", () => deps.freshActor(session)) : null;
		if (!session || !checked || checked.accountId !== turn.account_id || checked.owner.id !== turn.tenant_id)
			throw new EvryRefusal("access_denied");
		const selfPersonId = await traced("self row", () => resolveSelf(db, checked));
		const { browserZone } = turn.message.body;
		const held = { selfPersonId, ...(browserZone && { browserZone }) };
		const actor: EvryActor = { ...checked, ...held };
		const residency = await traced("residency", () => resolveResidency(db, actor));
		const launchTeamGoal = await traced("launch goal", () => resolveLaunchTeamGoal(db, actor));
		const emptyChurch = await traced("empty church", () => resolveEmptyChurch(db, actor));
		if (deps.model.status !== "qualified") throw new EvryRefusal("model_unavailable");
		if (deps.model.spend) meter = meteredModel(db, deps.model.model, deps.model.spend);
		const model = meter?.model ?? deps.model.model;

		const request = turn.message.body.text;

		const recent = async () => {
			const history = await loadHistory(db, lease, turn.conversation_id, actor);
			if (!history) throw new EvryRefusal("access_denied");
			return history;
		};
		const networkHistory = actor.contextKind === "sending_network" && actor.role ? await recent() : undefined;
		if (networkHistory) {
			const answer = await teamComparison(
				db,
				actor,
				request,
				turn.message.body.references,
				networkHistory.at(-1)?.body.awaitingPlant === true,
			);
			if (answer) {
				text = answer.text;
				teamSharing = answer.teamSharing;
				await save("assistant_text", { text, teamSharing });
				return await finish(answer.awaitingPlant);
			}
		}
		const classified = await classifyRequest(model, request, abort.signal).catch((error) => {
			throw abort.signal.aborted ? error : new EvryRefusal("model_unavailable");
		});
		usage.inputTokens += classified.usage.inputTokens ?? 0;
		usage.outputTokens += classified.usage.outputTokens ?? 0;
		if (classified.kind !== "application") {
			stop = classified.kind === "capabilities" ? "completed" : "policy_boundary";
			const leads =
				classified.kind === "capabilities" &&
				actor.role === "member" &&
				(await traced("team leader", () => resolveLeadsTeam(db, actor)));
			text =
				classified.kind === "capabilities"
					? capabilitiesAnswer(readCatalog(actor), actor, leads)
					: BOUNDARY_TEXT[classified.kind];
			const pointer = classified.kind === "pastoral_boundary" ? await stepPointer(db, actor, request) : null;
			if (pointer) text = `${text} ${pointer}`;
			const start =
				classified.kind === "pastoral_boundary"
					? null
					: await traced("start here", () => discoveryStartHere(db, actor, deps.native ?? null));
			if (start) text = `${text}\n\n${start}`;
			const welcome =
				classified.kind === "capabilities" ? await traced("member welcome", () => memberWelcome(db, actor)) : null;
			if (welcome) text = `${welcome}\n\n${text}`;
			await save("assistant_text", { text });
			return await finish();
		}

		const zone = await traced("zone", () => ownerZone(db, actor));
		const now = deps.now?.() ?? new Date();
		const initial = networkHistory ?? (await recent());
		const previous = initial.findLast((e) => e.kind === "user_message")?.body.text;
		const meetingPlanning = meetingRequest(request) || (typeof previous === "string" && meetingRequest(previous));
		const guestCoverage = actor.contextKind === "plant" && guestCoverageQuestion(request);
		const offered = guestCoverage ? onlyCoverage : undefined;
		const turnActor = { ...actor, meetingPlanning, guestCoverage };
		const catalog = readCatalog(turnActor, offered);
		const compile = async (history: typeof initial) => {
			const references = await resolveReferences(db, actor, turn.message.body.references);
			const state = await conversationState(db, actor, turn.conversation_id);
			if (!state) throw new EvryRefusal("access_denied");
			return compileContext({
				actor: turnActor,
				catalog,
				history,
				text: request,
				references,
				now,
				zone,
				state,
				residency,
				launchTeamGoal,
				emptyChurch,
			});
		};
		const context = await compile(initial);
		let current = actor;
		const withLiveRows = async (messages: ModelMessage[]) => {
			type Row = { kind: string; id: string };
			const key = (row: Row) => `${row.kind}:${row.id}`;
			const rows = new Map<string, Row>();
			type Section = Record<string, unknown>;
			const valueOf = (part: unknown) => {
				const { output } = part as { output?: { type?: string; value?: Section } };
				return output?.type === "json" && output.value ? output.value : null;
			};
			const sectionsOf = (value: Section): Section[] =>
				Array.isArray(value.results) ? [value, ...(value.results as Section[])] : [value];
			for (const m of messages)
				if (m.role === "tool")
					for (const part of m.content)
						for (const section of sectionsOf(valueOf(part) ?? {}))
							if (Array.isArray(section.rows)) for (const row of section.rows as Row[]) rows.set(key(row), row);
			if (!rows.size) return messages;
			const live = await liveRowKeys(db, current, [...rows.values()]);
			const withheld = [...rows.keys()].some((k) => !live.has(k));
			if (!withheld) return messages;
			const liveOnly = (section: Section): Section => {
				const results = Array.isArray(section.results) ? { results: (section.results as Section[]).map(liveOnly) } : {};
				if (!Array.isArray(section.rows)) return { ...section, ...results };
				const own = section.rows as Row[];
				const kept = own.filter((r) => live.has(key(r)));
				if (kept.length === own.length) return { ...section, ...results };
				return {
					...section,
					...results,
					rows: kept,
					total: null,
					completeness: "partial",
					withheldRows: own.length - kept.length,
				};
			};
			return messages.map((m): ModelMessage => {
				if (m.role === "assistant")
					return {
						...m,
						content:
							typeof m.content === "string"
								? WITHHELD_TEXT
								: m.content
										.filter((part) => part.type !== "reasoning")
										.map((part) => (part.type === "text" ? { ...part, text: WITHHELD_TEXT } : part)),
					};
				if (m.role !== "tool") return m;
				return {
					...m,
					content: m.content.map((part) => {
						const value = valueOf(part);
						return value
							? ({ ...part, output: { type: "json" as const, value: liveOnly(value) } } as typeof part)
							: part;
					}),
				};
			});
		};

		const admit = async () => {
			if (++toolCalls > LIMITS.toolCalls) {
				toolCalls = LIMITS.toolCalls;
				stop = "tool_budget";
				return null;
			}
			const fresh = await traced("access check", () => deps.freshActor(session));
			if (!fresh || !sameContext(fresh, actor)) {
				fail(new EvryRefusal("access_denied"));
				return null;
			}
			return (current = { ...fresh, ...held, meetingPlanning, guestCoverage });
		};
		const runRead = async <I>(adapter: ReadAdapter<I>, input: I) => {
			const fresh = await admit();
			if (!fresh) return { error: stop === "tool_budget" ? "tool_budget" : "access_denied" };
			let result: SourceResult | undefined;
			for (let attempt = 0; result === undefined; attempt++) {
				try {
					result = await invokeRead(
						db,
						fresh,
						adapter,
						input,
						deps.native ?? null,
						filesOf(fresh),
						deps.mail ?? null,
						now,
					);
				} catch (error) {
					if (error instanceof EvryRefusal && ATTACHMENT_REFUSALS.has(error.code)) return { error: error.code };
					if (error instanceof EvryRefusal && error.problem) return { error: error.code, problem: error.problem };
					if (attempt < LIMITS.readRetries && isTransient(error)) continue;
					const still = await deps.freshActor(session).catch(() => null);
					const lost = error instanceof EvryRefusal && error.code === "access_denied";
					if (!lost && still && sameContext(still, fresh) && still.role === fresh.role)
						return { error: "source_unavailable", operation: adapter.operation };
					fail(error instanceof EvryRefusal ? error : new EvryRefusal("source_unavailable"));
					return { error: "source_unavailable" };
				}
			}
			const sequence = await save("tool_result", { operation: adapter.operation, input, result });
			return sequence === null ? { error: "cancelled" } : { sequence, result };
		};

		const handlers: ToolHandlers = {
			read: async (adapter, input) => {
				const reply = await runRead(adapter, input);
				return reply.result ? resultForModel(reply.sequence, reply.result) : reply;
			},
			select: async ({ resultId, ids }) => {
				const fresh = await admit();
				if (!fresh) return { error: stop === "tool_budget" ? "tool_budget" : "access_denied" };
				const saved = await savedResult(db, turn.conversation_id, resultId);
				const source = saved?.result as SourceResult | undefined;
				const returned = new Set(source?.rows.filter((r) => r.kind === "person").map((r) => r.id) ?? []);
				const rejected = ids.filter((id) => !returned.has(id));
				if (!source || rejected.length) return { error: "not_returned", rejected: rejected.length };
				const rows = await verifyPeople(db, fresh, ids);
				const result: SourceResult = {
					operation: SELECT_RETURNED_ROWS,
					status: "available",
					rows,
					total: rows.length,
					page: 1,
					next: null,
					completeness: "complete",
					exclusions: source.total === null ? [] : [`selected from ${source.total} matched`],
				};
				const sequence = await save("tool_result", {
					operation: SELECT_RETURNED_ROWS,
					input: { resultId, ids },
					result,
					originalTotal: source.total,
				});
				return sequence === null ? { error: "cancelled" } : resultForModel(sequence, result);
			},
			propose: async ({ offsetSeconds, ...call }) => {
				if (++cards > LIMITS.reviewCards) return { error: "review_limit" };
				const fresh = await admit();
				if (!fresh) return { error: stop === "tool_budget" ? "tool_budget" : "access_denied" };
				const proposal = await prepareProposal(
					db,
					fresh,
					lease,
					turn.conversation_id,
					call,
					deps.mail,
					deps.native ?? null,
					filesOf(fresh),
					offsetSeconds,
				).catch((error: unknown) =>
					error instanceof EvryRefusal
						? { ...refusalForModel(error.code, call.operation), ...(error.problem && { problem: error.problem }) }
						: { error: "unknown" },
				);
				if (proposal && "error" in proposal) return proposal;
				if (!proposal) return { error: "source_unavailable" };
				const target = proposal.review.target;
				const sequence = await save("tool_result", {
					operation: "evry.prepareProposal",
					input: { operation: call.operation },
					result: {
						operation: "evry.prepareProposal",
						status: "available",
						rows: target ? [{ kind: target.kind, id: target.id, label: target.label, fields: {} }] : [],
						total: 1,
						page: 1,
						next: null,
						completeness: "complete",
						exclusions: [],
						proposalId: proposal.id,
					},
				});
				return sequence === null ? { error: "cancelled" } : proposalForModel(proposal);
			},
			readNotes: async () => {
				const fresh = await admit();
				if (!fresh) return { error: stop === "tool_budget" ? "tool_budget" : "access_denied" };
				const found = await readNotes(db, fresh, turn.conversation_id);
				if (!found) return { error: "source_unavailable" };
				const sequence = await save("tool_result", { operation: READ_DRAFT, result: notesRead(found) });
				if (sequence === null) return { error: "cancelled" };
				const { notes, revision, withheld } = found;
				return withheld ? { notes: "", revision, withheld } : { notes, revision };
			},
			updateNotes: async (call) => {
				const fresh = await admit();
				if (!fresh) return { error: stop === "tool_budget" ? "tool_budget" : "access_denied" };
				await drain();
				const saved = await updateNotes(db, fresh, lease, turn.conversation_id, call);
				if (saved.status === "saved") return { revision: saved.revision };
				if (saved.status === "stale") return { error: "stale_notes", revision: saved.revision };
				if (saved.status === "too_long") return { error: "notes_too_long", limit: LIMITS.notesChars };
				return { error: "cancelled" };
			},
			readReview: async ({ proposalId }) => {
				const fresh = await admit();
				if (!fresh) return { error: stop === "tool_budget" ? "tool_budget" : "access_denied" };
				const found = await readReviews(db, fresh, turn.conversation_id, proposalId ?? null);
				if (!found) return { error: "source_unavailable" };
				const result = reviewsRead(found.total, found.reviews, zone);
				const sequence = await save("tool_result", { operation: result.operation, result });
				return sequence === null ? { error: "cancelled" } : resultForModel(sequence, result);
			},
		};
		const reminder = guestCoverage
			? null
			: await reminderTurn(db, actor, zone, now, turn.message, initial, runRead, handlers.propose);
		if (reminder) {
			text = reminder.text;
			deadline = reminder.pending;
			await save("assistant_text", { text });
			return await finish();
		}
		const tools = modelTools(turnActor, handlers, offered);
		const before = { ...usage };
		const budget: StopCondition<ToolSet> = ({ steps }) => {
			const input = before.inputTokens + Math.max(0, ...steps.map((s) => s.usage.inputTokens ?? 0));
			const output = before.outputTokens + steps.reduce((n, s) => n + (s.usage.outputTokens ?? 0), 0);
			if (stop !== "completed") return true;
			if (toolCalls >= LIMITS.toolCalls) stop = "tool_budget";
			else if (input >= LIMITS.inputTokens) stop = "input_budget";
			else if (output >= LIMITS.outputTokens) stop = "output_budget";
			return stop !== "completed";
		};
		const stream = streamText({
			model,
			system: context.system,
			messages: context.messages,
			tools,
			stopWhen: budget,
			prepareStep: async ({ stepNumber, messages }) => {
				const current = stepNumber === 0 ? context : await compile(await recent());
				const providerOptions =
					model.provider === "evry" && model.modelId === "scripted"
						? { evry: { mailReviews: current.mailReviews } }
						: undefined;
				if (stepNumber === 0) return { providerOptions };
				const thisTurn = messages.slice(context.messages.length);
				return {
					providerOptions,
					system: current.system,
					messages: [...current.messages, ...(await withLiveRows(thisTurn))],
				};
			},
			maxRetries: 0,
			maxOutputTokens: LIMITS.outputTokensPerCall,
			abortSignal: abort.signal,
			onError: () => undefined,
			telemetry: { functionId: "evry.answer" },
		});
		for await (const part of stream.fullStream) {
			if (saves.failed) throw saves.failed.error;
			if (part.type === "text-delta") {
				text += part.text;
				pending += part.text;
				room.push(part.text);
				kick();
			} else if (part.type === "finish-step") {
				usage.inputTokens += part.usage.inputTokens ?? 0;
				usage.outputTokens += part.usage.outputTokens ?? 0;
			} else if (part.type === "error") {
				if (!abort.signal.aborted) throw new EvryRefusal("model_unavailable");
			} else if (part.type === "abort") break;
		}
		await drain();
	} catch (error) {
		if (!abort.signal.aborted) fail(error instanceof EvryRefusal ? error : new EvryRefusal("unknown"));
	} finally {
		clearTimeout(wall);
		room.end(lease.turnId);
	}
	if (abort.signal.reason === "wall_time" && stop === "completed") stop = "wall_time";
	await drain().catch(() => undefined);
	return finish();
}
