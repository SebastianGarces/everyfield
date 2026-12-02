"use server";

import { organizationBodyFits, type DefaultSourceView } from "@everyfield/contracts/wiki";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { viewerActor } from "@/server/request-context";
import { editorContext, plantContext, mountFor } from "./server.ts";
import { isTransient, logFailure } from "@everyfield/domain/log";
import { transient, unexpected } from "../../server/platform/transient.ts";
import { lost, nextRevision, type Lost } from "@everyfield/contracts/common";
import { command as organizationCommand, viewerOf } from "../organizations/mount.ts";

type WriteOk = {
	status: "ok";
	revision: string;
	bookmarked: boolean;
	observedFraction: string;
	completed: boolean;
	updated: boolean;
};
export type WriteResult = WriteOk | { status: "denied" } | { status: "conflict" } | Lost;

const readingKey = z.object({ requestKey: z.string(), articleId: z.string(), plantId: z.string().optional() });
const bookmarkKey = readingKey.extend({ expectedRevision: z.string() });
const invalidKey = { status: "denied" } as const;

const actorMount = async () => mountFor(await viewerActor());

function mapReading(value: {
	errorCode: "content_access_denied" | null;
	revision: string;
	bookmarked: boolean;
	observedFraction: string;
	completed: boolean;
	meaningfulUpdateLabel: boolean;
}): WriteResult {
	if (value.errorCode) return { status: "denied" };
	return {
		status: "ok",
		revision: value.revision,
		bookmarked: value.bookmarked,
		observedFraction: value.observedFraction,
		completed: value.completed,
		updated: value.meaningfulUpdateLabel,
	};
}

export async function recordArticleView(raw: unknown): Promise<WriteResult> {
	const key = readingKey.safeParse(raw);
	if (!key.success) return invalidKey;
	const envelope = key.data;
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	return transient(
		{ component: "wiki", outcome: "view-failed" },
		async () => {
			const reply = await ready.mount.producer.recordView(ready.mount.db, ready.actor, {
				requestKey: envelope.requestKey,
				input: { articleId: envelope.articleId, ...(envelope.plantId ? { plantId: envelope.plantId } : {}) },
			});
			if (reply.status !== "ok") return reply.error.code === "conflict" ? { status: "conflict" } : { status: "denied" };
			return mapReading(reply.value);
		},
		lost,
	);
}

export async function saveProgress(raw: unknown, fraction: unknown): Promise<WriteResult> {
	const key = readingKey.safeParse(raw);
	if (!key.success) return invalidKey;
	const envelope = key.data;
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	return transient(
		{ component: "wiki", outcome: "progress-failed" },
		async () => {
			const reply = await ready.mount.producer.updateProgress(ready.mount.db, ready.actor, {
				requestKey: envelope.requestKey,
				input: {
					articleId: envelope.articleId,
					fraction,
					...(envelope.plantId ? { plantId: envelope.plantId } : {}),
				},
			});
			if (reply.status !== "ok") return reply.error.code === "conflict" ? { status: "conflict" } : { status: "denied" };
			return mapReading(reply.value);
		},
		lost,
	);
}

export async function saveBookmark(raw: unknown, desired: unknown): Promise<WriteResult> {
	const key = bookmarkKey.safeParse(raw);
	if (!key.success) return invalidKey;
	const envelope = key.data;
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	return transient(
		{ component: "wiki", outcome: "bookmark-failed" },
		async () => {
			const reply = await ready.mount.producer.setBookmark(ready.mount.db, ready.actor, {
				requestKey: envelope.requestKey,
				expectedRevision: envelope.expectedRevision,
				input: { articleId: envelope.articleId, desired },
			});
			if (reply.status !== "ok") return reply.error.code === "conflict" ? { status: "conflict" } : { status: "denied" };
			return mapReading(reply.value);
		},
		lost,
	);
}

export type SearchResult =
	| {
			status: "results";
			hits: {
				articleId: string;
				title: string;
				slug: string;
				excerpt: string | null;
				observedFraction: string;
				completed: boolean;
				originalBy: string | null;
			}[];
			nextPage: string | null;
	  }
	| { status: "empty" }
	| { status: "unavailable" }
	| { status: "denied" }
	| Lost;

export type GuideResult =
	| { status: "found"; title: string; section: string | null; excerpt: string; href: string }
	| { status: "missing" }
	| { status: "denied" }
	| { status: "unavailable" };

export type ExportResult =
	{ status: "pdf"; bytes: string } | { status: "print"; html: string; fallback: boolean } | { status: "denied" } | Lost;

export type OrderRow = { id: string; name: string };
export type OrderRead =
	{ status: "ok"; revision: string; churches: OrderRow[]; networks: OrderRow[] } | { status: "denied" } | Lost;

export type OrderSave =
	| { status: "ok"; revision: string }
	| { status: "denied" }
	| { status: "invalid" }
	| { status: "conflict"; revision: string }
	| { status: "required" }
	| Lost;

export async function saveSourceOrder(
	requestKey: string,
	expectedRevision: string,
	churches: unknown,
	networks: unknown,
): Promise<OrderSave> {
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	if (!plantContext(ready.actor).canOrder) return { status: "denied" };
	return transient(
		{ component: "wiki", outcome: "order-save-failed" },
		async () => {
			const reply = await ready.mount.producer.setSourceOrder(ready.mount.db, ready.actor, {
				requestKey,
				expectedRevision,
				input: { churches, networks },
			});
			if (reply.status !== "ok")
				return reply.error.code === "conflict" ? { status: "conflict", revision: expectedRevision } : lost;
			if (reply.value.errorCode === "revision_conflict") return { status: "conflict", revision: reply.value.revision };
			if (reply.value.errorCode === "source_order_required") return { status: "required" };
			if (reply.value.errorCode === "invalid_source_order") return { status: "invalid" };
			if (reply.value.errorCode) return { status: "denied" };
			return { status: "ok", revision: reply.value.revision };
		},
		lost,
	);
}

export type DefaultRead = { status: "ok"; view: DefaultSourceView | null } | { status: "denied" } | Lost;
export type DefaultSave = { status: "ok" } | { status: "unavailable" } | { status: "denied" } | Lost;

export async function saveDefaultSource(requestKey: string, source: unknown): Promise<DefaultSave> {
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	if (!plantContext(ready.actor).plantId) return { status: "denied" };
	return transient(
		{ component: "wiki", outcome: "default-source-save-failed" },
		async () => {
			const reply = await ready.mount.producer.setDefaultSource(ready.mount.db, ready.actor, {
				requestKey,
				input: { source },
			});
			if (reply.status !== "ok") return reply.error.code === "invalid_input" ? { status: "unavailable" } : lost;
			if (reply.value.errorCode === "source_unavailable") return { status: "unavailable" };
			if (reply.value.errorCode) return { status: "denied" };
			return { status: "ok" };
		},
		lost,
	);
}

export type FeedbackResult =
	{ status: "ok"; vote: "helpful" | "unhelpful" } | { status: "denied" } | { status: "conflict" } | Lost;

const feedbackVote = z.object({ requestKey: z.string(), articleId: z.string(), vote: z.unknown() });

export async function setFeedback(raw: unknown): Promise<FeedbackResult> {
	const parsed = feedbackVote.safeParse(raw);
	if (!parsed.success) return { status: "denied" };
	const input = parsed.data;
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	if (!plantContext(ready.actor).plantId) return { status: "denied" };
	return transient(
		{ component: "wiki", outcome: "feedback-failed" },
		async () => {
			const reply = await ready.mount.producer.setMine(ready.mount.db, ready.actor, {
				requestKey: input.requestKey,
				expectedRevision: "0",
				input: { articleId: input.articleId, vote: input.vote },
			});
			if (reply.status !== "ok") return reply.error.code === "conflict" ? { status: "conflict" } : { status: "denied" };
			const vote = reply.value.currentVote;
			if (vote !== "helpful" && vote !== "unhelpful") return lost;
			return { status: "ok", vote };
		},
		lost,
	);
}

export type OrgResult =
	| { status: "ok"; revision: string; state: "published" | "hide" | "draft" | "inherited" | null; slug: string | null }
	| { status: "denied" }
	| { status: "invalid" }
	| { status: "conflict" }
	| { status: "review" }
	| Lost;

const orgCommand = z.object({
	requestKey: z.string(),
	expectedRevision: z.string(),
	articleId: z.string(),
	organizationId: z.string(),
	body: z.string().optional(),
	steps: z.array(z.unknown()).optional(),
	article: z.unknown().optional(),
	cachePath: z.string().optional(),
});
type OrgCommand = z.output<typeof orgCommand>;

function refreshWiki(path: string | undefined) {
	if (!path || path.length > 400 || !path.startsWith("/wiki")) return;
	if (path.includes("..") || path.includes("//") || path.includes("\\") || path.includes("?")) return;
	revalidatePath(path);
	if (!path.endsWith("/edit")) revalidatePath(path === "/wiki" ? "/wiki/edit" : `${path}/edit`);
}

async function orgWrite(mode: "add" | "edit" | "publish" | "hide", command: OrgCommand): Promise<OrgResult> {
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	const editor = editorContext(ready.actor);
	if (!editor || editor.organizationId !== command.organizationId) return { status: "denied" };
	if (!/^(0|[1-9]\d*)$/.test(command.expectedRevision)) return { status: "invalid" };
	const original = mode !== "hide" && command.article !== undefined;
	if (original ? command.body !== undefined && !organizationBodyFits(command.body) : false) return { status: "invalid" };
	if (!original && mode !== "hide" && (!command.body || !organizationBodyFits(command.body)))
		return { status: "invalid" };
	const cachePath = command.cachePath?.slice(0, 400);
	const input = {
		articleId: command.articleId,
		organizationId: command.organizationId,
		...(mode === "hide" || !command.body ? {} : { body: command.body }),
		...(mode === "hide" || !command.steps ? {} : { steps: command.steps }),
		...(original ? { article: command.article } : {}),
		...(cachePath ? { cachePath } : {}),
	};
	try {
		const reply = await (
			mode === "add"
				? ready.mount.producer.addOrganizationArticle
				: mode === "edit"
					? ready.mount.producer.editOrganizationArticle
					: mode === "publish"
						? ready.mount.producer.publishOrganizationArticle
						: ready.mount.producer.hideOrganizationArticle
		)(ready.mount.db, ready.actor, {
			requestKey: command.requestKey,
			expectedRevision: command.expectedRevision,
			input,
		});
		if (reply.status !== "ok") {
			if (reply.error.code === "conflict") return { status: "conflict" };
			if (reply.error.code === "invalid_input" || reply.error.code === "invalid_subject") return { status: "invalid" };
			if (reply.error.code === "access_denied") return { status: "denied" };
			return lost;
		}
		if (reply.value.errorCode === "editorial_access_denied") return { status: "denied" };
		if (reply.value.errorCode === "review_required") return { status: "review" };
		if (reply.value.errorCode === "revision_conflict") return { status: "conflict" };
		if (reply.value.errorCode) return lost;
		try {
			refreshWiki(cachePath);
		} catch (refreshError) {
			logFailure({ component: "wiki", outcome: "revalidate-failed" }, refreshError);
		}
		return {
			status: "ok",
			revision: nextRevision(command.expectedRevision),
			state: reply.value.state,
			slug: reply.value.slug ?? null,
		};
	} catch (error) {
		if (!isTransient(error)) throw unexpected({ component: "wiki", outcome: "organization-write-failed" }, error);
		logFailure({ component: "wiki", outcome: "organization-write-failed" }, error);
		return lost;
	}
}

export async function saveWikiDraft(raw: unknown): Promise<OrgResult> {
	const command = orgCommand.safeParse(raw);
	if (!command.success) return { status: "invalid" };
	return orgWrite(command.data.expectedRevision === "0" ? "add" : "edit", command.data);
}

export async function publishWikiArticle(raw: unknown): Promise<OrgResult> {
	const command = orgCommand.safeParse(raw);
	if (!command.success) return { status: "invalid" };
	return orgWrite("publish", command.data);
}

export async function hideWikiSource(raw: unknown): Promise<OrgResult> {
	const command = orgCommand.safeParse(raw);
	if (!command.success || command.data.expectedRevision === "0") return { status: "invalid" };
	return orgWrite("hide", command.data);
}

export async function saveOriginalArticle(raw: unknown): Promise<OrgResult> {
	const command = orgCommand.safeParse(raw);
	if (!command.success || command.data.article === undefined) return { status: "invalid" };
	return orgWrite(command.data.expectedRevision === "0" ? "add" : "edit", command.data);
}

export async function publishOriginalArticle(raw: unknown): Promise<OrgResult> {
	const command = orgCommand.safeParse(raw);
	if (!command.success || command.data.article === undefined) return { status: "invalid" };
	return orgWrite("publish", command.data);
}

export type PromptResult = { status: "ok" } | { status: "denied" } | { status: "conflict" } | Lost;

const promptKey = z.object({
	requestKey: z.string(),
	organizationId: z.string(),
	organizationKind: z.enum(["sending_church", "sending_network"]),
	relationshipId: z.string(),
	revision: z.string(),
	consentRevision: z.string(),
});

export async function turnOnWikiSharing(raw: unknown): Promise<PromptResult> {
	const parsed = promptKey.safeParse(raw);
	if (!parsed.success) return { status: "denied" };
	const v = parsed.data;
	const who = await viewerOf();
	if (who.kind !== "viewer") return { status: "denied" };
	const plant = who.viewer.selected;
	if (plant.kind !== "plant") return { status: "denied" };
	const reply = await organizationCommand(who.mount, who.authority, plant, (tx, session, selected) =>
		who.mount.adapter["privacy.setSharing"](tx, session, selected, {
			requestKey: v.requestKey,
			expectedRevision: v.revision,
			input: {
				plant,
				organization: { kind: "organization", id: v.organizationId, organizationKind: v.organizationKind },
				relationshipId: v.relationshipId,
				expectedConsentRevision: v.consentRevision,
				category: "wiki",
				enabled: true,
			},
		}),
	);
	if (reply.status === "ok") {
		refreshPrompt();
		return { status: "ok" };
	}
	return reply.code === "stale_revision" ? { status: "conflict" } : { status: "denied" };
}

export async function dismissWikiSharingPrompt(organizationId: unknown): Promise<PromptResult> {
	const id = z.string().safeParse(organizationId);
	if (!id.success) return { status: "denied" };
	const ready = await actorMount();
	if (ready.status !== "ready") return ready;
	return transient(
		{ component: "wiki", outcome: "prompt-dismiss-failed" },
		async () => {
			const reply = await ready.mount.producer.dismissSharingPrompt(ready.mount.db, ready.actor, {
				organizationId: id.data,
			});
			if (reply.status !== "ok") return { status: "denied" } as const;
			refreshPrompt();
			return { status: "ok" } as const;
		},
		lost,
	);
}

function refreshPrompt() {
	try {
		revalidatePath("/wiki");
		revalidatePath("/settings/sharing");
	} catch (error) {
		logFailure({ component: "wiki", outcome: "revalidate-failed" }, error);
	}
}
