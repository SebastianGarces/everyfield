import * as C from "@everyfield/contracts/onboarding";
import { z } from "zod";
import {
	begin,
	needsReload,
	reload,
	settle,
	type Command,
	type Entry,
	type Hold,
	type Op,
	type OnboardingError,
	type Reply,
	type Results,
	type Settled,
	type State,
} from "./model.ts";

export interface OnboardingTransport {
	entry(): Promise<unknown>;
	command(op: Op, command: Command): Promise<unknown>;
}

const resume = C.resumeResult.options[1];
const entry = z.discriminatedUnion("kind", [
	z.strictObject({
		kind: z.literal("confirm_email"),
		email: z.email(),
		from: z.email(),
		mailDelayed: z.literal(true).optional(),
	}),
	z.strictObject({
		kind: z.literal("start"),
		offer: z.enum(["planter", "discovery", "either"]),
		accountRevision: z.string().regex(/^[1-9][0-9]*$/),
	}),
	z.strictObject({ kind: z.literal("plant"), plantName: z.string().nullable(), resume }),
	z.strictObject({ kind: z.literal("discovery"), profile: C.discoveryProfileResult.options[1].shape.profile }),
	z.strictObject({
		kind: z.literal("elsewhere"),
		reason: z.enum(["member", "member_waiting", "organization", "unavailable", "church_deletion", "church_closed"]),
	}),
]);
const RESULT: { [K in Op]: z.ZodType<Results[K]> } = {
	createPlant: C.createPlantResult,
	createDiscovery: C.createDiscoveryResult,
	convertDiscovery: C.convertDiscoveryResult,
	declareJourney: C.journeyResult,
	answerLead: C.leadAnswerResult,
	complete: C.completeOnboardingResult,
};

function refusal(code: "unavailable" | "unknown"): OnboardingError {
	return C.onboardingError.parse({
		code,
		details: {},
		correlationId: crypto.randomUUID(),
		retry: code === "unknown" ? "reconcile" : "never",
	});
}

function parseReply<T>(schema: z.ZodType<T>, raw: unknown): Reply<T> {
	const shape = z.object({ status: z.enum(["ok", "refused"]), value: z.unknown(), error: z.unknown() }).partial();
	const r = shape.safeParse(raw);
	if (r.success && r.data.status === "ok") {
		const value = schema.safeParse(r.data.value);
		if (value.success) return { status: "ok", value: value.data };
	}
	if (r.success && r.data.status === "refused") {
		const error = C.onboardingError.safeParse(r.data.error);
		if (error.success) return { status: "refused", error: error.data };
	}
	return { status: "refused", error: refusal("unavailable") };
}

export type ParsedEntry =
	| { kind: "entry"; entry: Entry }
	| { kind: "signed_out" }
	| { kind: "organization" }
	| { kind: "organization_name"; organization: "sending_church" | "network" };
type EntryLoad = ParsedEntry | { kind: "offline" };
export function parseEntry(raw: unknown): ParsedEntry {
	const away = z.object({ kind: z.enum(["signed_out", "organization"]) }).safeParse(raw);
	if (away.success) return { kind: away.data.kind };
	const naming = z
		.object({ kind: z.literal("organization_name"), organization: z.enum(["sending_church", "network"]) })
		.safeParse(raw);
	if (naming.success) return naming.data;
	const parsed = entry.safeParse(raw);
	return { kind: "entry", entry: parsed.success ? parsed.data : { kind: "elsewhere", reason: "unavailable" } };
}

export type OnboardingPort = {
	entry(): Promise<EntryLoad>;
	command<O extends Op>(op: O, command: Command): Promise<Reply<Results[O]>>;
};

export function createPort(transport: OnboardingTransport): OnboardingPort {
	return {
		async entry() {
			try {
				return parseEntry(await transport.entry());
			} catch {
				return { kind: "offline" };
			}
		},
		async command<O extends Op>(op: O, command: Command): Promise<Reply<Results[O]>> {
			let raw: unknown;
			try {
				raw = await transport.command(op, command);
			} catch {
				return { status: "refused", error: refusal("unknown") };
			}
			return parseReply<Results[O]>(RESULT[op], raw);
		},
	};
}

export type StateCell = { get(): State; set(next: State): void };

export type Leave = (to: "sign_in" | "organization") => void;
async function freshEntry(port: OnboardingPort, leave: Leave): Promise<Entry | null> {
	const load = await port.entry();
	if (load.kind === "signed_out") leave("sign_in");
	if (load.kind === "organization" || load.kind === "organization_name") leave("organization");
	return load.kind === "entry" ? load.entry : null;
}

export async function runCommand(
	port: OnboardingPort,
	cell: StateCell,
	op: Op,
	input: unknown,
	newKey: () => string,
	leave: Leave,
): Promise<Hold | "ok" | "refused"> {
	const started = begin(cell.get(), op, input, newKey);
	if ("hold" in started) return started.hold;
	cell.set(started.state);
	const reply = await port.command(op, started.send);
	const settled = { op, reply } as Settled;
	const entry = needsReload(settled) ? await freshEntry(port, leave) : null;
	cell.set(settle(cell.get(), settled, entry));
	return reply.status;
}

export async function refreshEntry(port: OnboardingPort, cell: StateCell, leave: Leave): Promise<void> {
	const entry = await freshEntry(port, leave);
	if (entry) cell.set(reload(cell.get(), entry));
}
