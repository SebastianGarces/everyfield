import "server-only";
import type { Database } from "@everyfield/db/client";
import { privateStorage } from "@everyfield/db/schema";
import { readSwitches, type Switches } from "@everyfield/domain/flags";
import { dashboardReader } from "@everyfield/domain/dashboard";
import {
	approveProposal,
	cancelProposal,
	cancelTurn,
	checkProposal,
	createConversation,
	flushTraces,
	listConversations,
	observeRun,
	openLatestConversation,
	pipelineListsPeople,
	projectError,
	readCatalog,
	readConversation,
	readReview,
	readStagedPhoto,
	retryTurn,
	retryUnresolvedEffects,
	reviseProposal,
	shownReview,
	stageAttachment,
	submitTurn,
	withMailDelays,
	type EvryActor,
	type Proposal,
} from "@everyfield/evry";
import { logFailure } from "@everyfield/domain/log";
import { after as afterResponse } from "next/server";
import { mutatingRoute, privateHeaders } from "../platform/boundary";
import { drainEffects, drainTurns, errorResponse, evryMail, evryResponse, requestActor } from "./index";
import { requestDatabase } from "../database";
import { evryNative } from "./native";
import { parseJson } from "../platform/json.ts";
import { privateNoStoreNoTransform } from "../platform/cache-control.ts";
import { serverConfig } from "../config.ts";
import { joinLink, type InvitationCode, type SignupCode } from "@everyfield/contracts/identity";

type IdParams = { params: Promise<{ id: string }> };

const withLink = <C extends { code: InvitationCode }>(c: C) => ({
	...c,
	link: joinLink(serverConfig().IDENTITY_ORIGIN, c.code),
});
const linked = <P extends Proposal>(p: P) => ({
	...p,
	...(p.invitationShare && { invitationShare: withLink(p.invitationShare) }),
	...(p.signupCode && { signupCode: withLink(p.signupCode) }),
});

const shownPage = async <
	P extends {
		reviews: Record<string, Proposal | null>;
		invitationCodes: Record<string, InvitationCode>;
		signupCodes: Record<string, SignupCode>;
	},
>(
	db: Database,
	actor: EvryActor,
	{ invitationCodes, signupCodes, ...page }: P,
) => ({
	...page,
	reviews: Object.fromEntries(
		Object.entries(await withMailDelays(db, actor, page.reviews)).map(([id, p]) => [id, p && linked(p)]),
	),
	invitationShares: Object.fromEntries(Object.entries(invitationCodes).map(([id, code]) => [id, withLink({ code })])),
	signupCodes: Object.fromEntries(Object.entries(signupCodes).map(([id, code]) => [id, withLink(code)])),
});

async function shownReply<R extends { proposal: Proposal }>(
	db: Database,
	actor: EvryActor,
	reply: R,
	switches?: () => Promise<Switches>,
) {
	return { ...reply, proposal: linked(await shownReview(db, actor, reply.proposal, switches)) };
}

export const catalogGet = () => evryResponse(async (_db, actor) => readCatalog(actor));

export const conversationsGet = (request: Request) =>
	evryResponse((db, actor) => {
		const url = new URL(request.url);
		return listConversations(db, actor, {
			search: url.searchParams.get("q") ?? undefined,
			page: Number(url.searchParams.get("page") ?? 1),
		});
	});

export const conversationsPost = mutatingRoute((request: Request) =>
	evryResponse(async (db, actor) => createConversation(db, actor, parseJson(await request.text()) ?? null)),
);

export const conversationGet = async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) =>
		shownPage(
			db,
			actor,
			await readConversation(db, actor, id, Number(new URL(request.url).searchParams.get("after") ?? 0)),
		),
	);
};

export const conversationStreamGet = async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	const given = Number(request.headers.get("last-event-id") ?? new URL(request.url).searchParams.get("after") ?? 0);
	const after = Number.isInteger(given) && given >= 0 ? given : 0;
	let db, actor, first;
	try {
		db = requestDatabase();
		actor = await requestActor();
		first = await readConversation(db, actor, id, after);
	} catch (error) {
		return errorResponse(error);
	}
	afterResponse(flushTraces);
	const encoder = new TextEncoder();
	const stream = new ReadableStream({
		async start(controller) {
			const heartbeat = setInterval(() => controller.enqueue(encoder.encode(": keep-alive\n\n")), 15_000);
			try {
				for await (const item of observeRun(db, actor, id, after, request.signal, { first }))
					controller.enqueue(
						encoder.encode(
							"event" in item
								? `id: ${item.event.sequence}\nevent: ${item.event.kind}\ndata: ${JSON.stringify(item.event)}\n\n`
								: `event: live\ndata: ${JSON.stringify(item.live)}\n\n`,
						),
					);
				controller.enqueue(encoder.encode("event: idle\ndata: {}\n\n"));
			} catch (error) {
				logFailure({ component: "evry", outcome: "stream_failed" }, error);
				controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify(projectError(error))}\n\n`));
			} finally {
				clearInterval(heartbeat);
				controller.close();
			}
		},
	});
	return new Response(stream, {
		headers: {
			"Content-Type": "text/event-stream; charset=utf-8",
			...privateNoStoreNoTransform,
			"X-Content-Type-Options": "nosniff",
			"X-Accel-Buffering": "no",
		},
	});
};

export const conversationCancelPost = mutatingRoute(async (_request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse((db, actor) => cancelTurn(db, actor, id));
});

export const conversationRetryPost = mutatingRoute(async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => {
		const submitted = await retryTurn(db, actor, id, parseJson(await request.text()) ?? null);
		if (!submitted.replayed) drainTurns();
		return submitted;
	});
});

export const conversationTurnsPost = mutatingRoute(async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => {
		const submitted = await submitTurn(db, actor, id, parseJson(await request.text()) ?? null);
		if (!submitted.replayed) drainTurns();
		return submitted;
	});
});

export const conversationAttachmentsPost = mutatingRoute(async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) =>
		stageAttachment(db, privateStorage(), actor, id, parseJson(await request.text()) ?? null),
	);
});

export const openGet = () =>
	evryResponse(async (db, actor) => {
		const page = await openLatestConversation(db, actor);
		return {
			...(page ? await shownPage(db, actor, page) : { conversation: null }),
			pipeline: await pipelineListsPeople(db, actor),
			churchName: await churchName(db, actor),
		};
	});

async function churchName(db: Database, actor: EvryActor) {
	if (actor.owner.kind !== "plant") return null;
	const reply = await dashboardReader.readPlantName(db, actor.authority);
	return reply.status === "ok" ? reply.value : null;
}

export const proposalGet = async (_request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => linked(await shownReview(db, actor, await readReview(db, actor, id))));
};

export const proposalApprovePost = mutatingRoute(async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => {
		const switches = await readSwitches(db);
		const mail = evryMail(!switches["outbound-mail"]);
		const approved = await approveProposal(
			db,
			actor,
			id,
			parseJson(await request.text()) ?? null,
			privateStorage(),
			mail,
		);
		if (!approved.replayed || approved.proposal.executing) drainEffects();
		return shownReply(db, actor, approved, async () => switches);
	});
});

export const proposalCancelPost = mutatingRoute(async (_request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => shownReply(db, actor, await cancelProposal(db, actor, id)));
});

export const proposalCheckPost = mutatingRoute(async (_request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => shownReply(db, actor, await checkProposal(db, actor, id, evryMail(false))));
});

export const proposalPhotoGet = async (_request: Request, { params }: IdParams) => {
	const { id } = await params;
	try {
		const photo = await readStagedPhoto(requestDatabase(), privateStorage(), await requestActor(), id);
		return new Response(Buffer.from(photo.bytes), {
			headers: { ...privateHeaders, "Content-Type": photo.mediaType, "Content-Length": String(photo.bytes.length) },
		});
	} catch (error) {
		return errorResponse(error);
	}
};

export const proposalRetryPost = mutatingRoute(async (_request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) => {
		const retried = await retryUnresolvedEffects(db, actor, id);
		if (retried.retried) drainEffects();
		return shownReply(db, actor, retried);
	});
});

export const proposalRevisePost = mutatingRoute(async (request: Request, { params }: IdParams) => {
	const { id } = await params;
	return evryResponse(async (db, actor) =>
		reviseProposal(db, actor, id, parseJson(await request.text()) ?? null, evryMail(false), evryNative()),
	);
});
