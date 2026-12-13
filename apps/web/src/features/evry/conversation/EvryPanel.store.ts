import { createStore, type StoreApi } from "zustand/vanilla";
import type * as api from "./api.ts";
import {
	ATTACH,
	FILE_REFUSED,
	looksLikePhoto,
	photoRefusal,
	refusal,
	type Attaches,
	type Picked,
} from "./attachments.ts";
import {
	answerText,
	cursor,
	DISCOVERY_STAYS,
	EMPTY,
	endNotice,
	merge,
	mergeLive,
	NOT_AVAILABLE,
	opened,
	shared,
	turnsOf,
	conversationEvent,
	liveText,
	projectedError,
	type Attachment,
	type Conversation,
	type ProjectedError,
	type ReadConversation,
	type Reference,
	type Send,
	type State,
} from "./model.ts";
import type { Standing } from "../review/model.ts";
import type { Attached } from "./PhotoAttach.tsx";
import { lost } from "@everyfield/contracts/common";
import type { z } from "zod";

export type Load = "idle" | "loading" | "ready" | "failed";
export type Stream = "idle" | "live" | "reconnecting" | "lost";
export type View = "chat" | "history";

export type EvryPort = Pick<
	typeof api,
	| "openLatest"
	| "readConversation"
	| "createConversation"
	| "submitTurn"
	| "retryTurn"
	| "cancelTurn"
	| "streamUrl"
	| "stageAttachment"
> & {
	scheduleLive: (publish: () => void) => void;
	stageAvatar: (file: File) => Promise<string | null>;
	putFile: (url: string, headers: Record<string, string>, file: File) => Promise<boolean>;
	heldDraft: () => string | null;
	holdDraft: (draft: string | null) => void;
	reloadPage: () => void;
};

export type EvryPanelState = {
	open: boolean;
	view: View;
	draft: string;
	startedIn: string;
	photo: Attached | null;
	files: Picked[];
	fileNotice: string | null;
	chat: State;
	load: Load;
	pipeline: boolean;
	churchName: string | null;
	stream: Stream;
	retrying: boolean;
	problem: string | null;
	churchChanged: boolean;
	churchNotice: string | null;
	churchRefused: string | null;
	announcement: string;
	standings: Readonly<Record<string, Standing>>;
	actions: {
		stands: (proposalId: string, standing: Standing) => void;
		show: (open: boolean) => void;
		toggle: () => void;
		setView: (view: View) => void;
		write: (draft: string) => void;
		send: (text: string, references: Reference[], context: string) => void;
		resend: (send: Send) => void;
		edit: (send: Send) => void;
		clearPhoto: () => void;
		addFiles: (files: readonly File[], attaches: Attaches) => void;
		removeFile: (key: string) => void;
		reload: () => void;
		reloadForChurch: (send?: Send) => void;
		leaveChurch: (proposalId: string) => void;
		leaveDiscovery: () => void;
		cancel: () => void;
		retry: (turnId: string) => void;
		reconnect: () => void;
		followStream: (listener: () => void) => () => void;
		select: (conversationId: string) => void;
		newChat: () => void;
	};
};

export type EvryPanelStore = StoreApi<EvryPanelState>;

const KINDS = ["user_message", "assistant_text", "tool_result", "status"] as const;

function message<S extends z.ZodType>(schema: S, data: string): z.output<S> | null {
	try {
		const parsed = schema.safeParse(JSON.parse(data));
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
}

const CHURCH = {
	retry: "Evry did not try again. Reload to use Evry for your new church.",
	stopped: "Evry stopped, and nothing was changed. Reload to use Evry for your new church.",
	opened: "That conversation is from your old church. Reload to use Evry for your new church.",
};

const LISTS_CODES = new Set(["seats.listInvitations", "associations.listCodes"]);

async function readAll(
	port: EvryPort,
	id: string,
	wanted: () => boolean,
	first?: ReadConversation,
): Promise<api.Reply<ReadConversation>> {
	let read = first;
	if (!read) {
		const r = await port.readConversation(id);
		if (r.status !== "ok") return r;
		read = r.value;
	}
	while (read.more) {
		if (!wanted()) return lost;
		const next = await port.readConversation(id, read.events.at(-1)?.sequence ?? 0);
		if (next.status !== "ok") return next;
		read.events.push(...next.value.events);
		Object.assign(read.reviews, next.value.reviews);
		Object.assign(read.invitationShares, next.value.invitationShares);
		Object.assign(read.signupCodes, next.value.signupCodes);
		read.more = next.value.more;
		read.run = next.value.run;
	}
	return { status: "ok", value: read };
}

export function createEvryPanelStore(init: { context: string; port: EvryPort }): EvryPanelStore {
	const { port } = init;
	let createKey: string | null = null;
	const retryKeys = new Map<string, string>();
	let shown = 0;
	let photoRun = 0;
	let said: string | null = null;
	let source: EventSource | null = null;
	let following: string | null = null;
	let readers = 0;
	let unwatch = () => {};

	const store = createStore<EvryPanelState>()((set, get, api) => {
		const watching = () => get().open && get().view === "chat";

		const announce = (chat: State): string | null => {
			if (chat.activeTurnId) {
				if (said === `start:${chat.activeTurnId}`) return null;
				said = `start:${chat.activeTurnId}`;
				return "Evry is answering.";
			}
			if (!said?.startsWith("start:")) return null;
			const last = turnsOf(chat.events, chat.live).at(-1);
			if (!last?.end) return null;
			const watched = said === `start:${last.id}`;
			said = `end:${last.id}`;
			if (!watched) return null;
			const notice = endNotice(last.end);
			return notice ? `${notice.title}. ${notice.text}` : `Evry answered: ${answerText(last)}`;
		};

		const watchAgain = () => {
			said = null;
			const chat = get().chat;
			if (!chat.activeTurnId) {
				const last = turnsOf(chat.events, chat.live).at(-1);
				said = last?.end ? `end:${last.id}` : null;
			}
			set({ announcement: announce(chat) ?? "" });
		};

		const update = (change: (chat: State) => State, extra: Partial<EvryPanelState> = {}) => {
			const chat = change(get().chat);
			const announcement = watching() ? announce(chat) : null;
			set({ ...extra, chat, ...(announcement === null ? {} : { announcement }) });
		};

		const dropPhoto = () => {
			photoRun++;
			const src = get().photo?.src;
			if (src) URL.revokeObjectURL(src);
			set({ photo: null });
		};

		const openState = (next: State) => {
			said = null;
			update(() => next, { problem: null });
		};

		const leave = (churchNotice: string | null) =>
			update((chat) => ({ ...chat, activeTurnId: null, stopping: false }), {
				churchChanged: true,
				churchNotice,
				problem: null,
				stream: "idle",
				announcement: "",
			});

		const leaveDiscovery = () =>
			update(
				(chat) =>
					chat.conversation
						? { ...chat, conversation: { ...chat.conversation, discovery: true }, activeTurnId: null, stopping: false }
						: chat,
				{ problem: null, stream: "idle", announcement: `${DISCOVERY_STAYS.title}. ${DISCOVERY_STAYS.text}` },
			);

		const stopped = (error: ProjectedError) => {
			if (error.outcome !== "refused") return set({ stream: "lost" });
			if (error.code === "church_changed") return leave(CHURCH.stopped);
			update((chat) => ({ ...chat, activeTurnId: null, stopping: false }), {
				stream: "idle",
				problem:
					error.code === "access_denied" || error.code === "not_found"
						? "Your access changed, so Evry stopped. Nothing was changed."
						: "Evry stopped. Nothing was changed.",
			});
		};

		const reading = (conversationId: string) => !get().churchChanged && get().chat.conversation?.id === conversationId;

		const settle = async (conversationId: string) => {
			const r = await port.readConversation(conversationId, cursor(get().chat));
			if (!reading(conversationId)) return;
			if (r.status === "refused") return stopped(r.error);
			if (r.status === "lost") return set({ stream: "lost" });
			update((chat) => shared(merge(chat, r.value.events), r.value));
			if (r.value.run) set({ stream: "lost" });
			else update((chat) => ({ ...chat, activeTurnId: null, stopping: false }));
		};

		const readShares = async (conversationId: string, sequence: number) => {
			const r = await port.readConversation(conversationId, sequence - 1);
			if (r.status === "ok" && reading(conversationId)) update((chat) => shared(chat, r.value));
		};

		const catchUp = async (conversationId: string) => {
			const r = await port.readConversation(conversationId, cursor(get().chat));
			if (r.status !== "ok" || !reading(conversationId)) return;
			update((chat) => shared(merge(chat, r.value.events), r.value));
			if (!r.value.run) update((chat) => ({ ...chat, activeTurnId: null, stopping: false }));
		};

		const fail = (send: Send, reply: api.Reply<unknown>, refused: "refused" | "unstarted" = "refused") => {
			if (reply.status === "refused" && reply.error.code === "church_changed") leave(null);
			if (reply.status === "refused" && reply.error.code === "discovery_read_only") leaveDiscovery();
			patchSend(
				send.key,
				reply.status === "refused" ? { state: refused, error: reply.error } : { state: "unconfirmed", error: null },
			);
		};

		const patchSend = (key: string, patch: Partial<Send>) =>
			update((chat) => {
				const saved = new Set(chat.events.map((e) => e.sequence));
				const sends = chat.sends
					.map((s) => (s.key === key ? { ...s, ...patch } : s))
					.filter((s) => s.sequence === null || !saved.has(s.sequence));
				return { ...chat, sends };
			});

		const ensureConversation = async (): Promise<Conversation | null> => {
			const known = get().chat.conversation;
			if (known) return known;
			const view = shown;
			const key = (createKey ??= crypto.randomUUID());
			const created = await port.createConversation(key);
			if (created.status !== "ok" || shown !== view) return null;
			if (createKey === key) createKey = null;
			const made = created.value;
			update((chat) => ({ ...chat, conversation: made }));
			return made;
		};

		const patchFile = (key: string, next: Partial<Picked>) =>
			set({ files: get().files.map((p) => (p.key === key ? { ...p, ...next } : p)) });

		const stageFile = async (file: File, onConversation: (id: string) => void = () => {}) => {
			const conversation = await ensureConversation();
			if (!conversation) return null;
			onConversation(conversation.id);
			const staged = await port.stageAttachment(conversation.id, file.name, file.size);
			if (staged.status !== "ok") {
				if (staged.status === "refused")
					set({ fileNotice: FILE_REFUSED[staged.error.code] ?? "That file could not be attached." });
				return null;
			}
			const put = await port.putFile(staged.value.upload.url, staged.value.upload.headers, file);
			return put ? { conversationId: conversation.id, attachment: staged.value.attachment } : null;
		};

		const upload = async (file: File, key: string) => {
			const staged = await stageFile(file, (conversationId) => patchFile(key, { conversationId }));
			patchFile(key, staged ? { state: "ready", attachment: staged.attachment } : { state: "failed" });
		};

		const attachPhoto = (file: File, church: boolean) => {
			dropPhoto();
			const run = photoRun;
			const shown = { src: URL.createObjectURL(file), name: file.name, size: file.size };
			set({ photo: { ...shown, status: "uploading" } });
			void (async () => {
				const [avatarId, staged] = await Promise.all([
					file.size <= ATTACH.avatarBytes ? port.stageAvatar(file) : null,
					church ? stageFile(file) : null,
				]);
				if (run !== photoRun) return;
				const ready = church ? staged !== null : avatarId !== null;
				set({
					photo: ready
						? {
								...shown,
								status: "ready",
								avatarId,
								attachment: staged?.attachment ?? null,
								conversationId: staged?.conversationId ?? null,
							}
						: { ...shown, status: "failed" },
				});
			})();
		};

		const readyFiles = (conversationId: string | null): Attachment[] => {
			const { files, photo } = get();
			const attached = files.filter((p) => p.state === "ready" && p.conversationId === conversationId);
			const picture = photo?.status === "ready" && photo.conversationId === conversationId ? [photo.attachment] : [];
			return [...attached.map((p) => p.attachment), ...picture].flatMap((a) => (a ? [a] : []));
		};

		const deliver = async (send: Send) => {
			const view = shown;
			const here = () => shown === view;
			patchSend(send.key, { state: "sending", error: null });
			let conversation: Conversation | null = get().chat.conversation;
			if (!conversation) {
				const key = (createKey ??= crypto.randomUUID());
				const created = await port.createConversation(key);
				if (!here())
					return void (
						created.status === "ok" &&
						port.submitTurn(created.value.id, send.key, send.text, send.references, send.attachments)
					);
				if (created.status !== "ok") return fail(send, created, "unstarted");
				if (createKey === key) createKey = null;
				const made = created.value;
				conversation = made;
				update((chat) => ({ ...chat, conversation: made }));
			}
			const r = await port.submitTurn(conversation.id, send.key, send.text, send.references, send.attachments);
			if (!here()) return;
			if (r.status !== "ok") return fail(send, r);
			patchSend(send.key, { sequence: r.value.sequence });
			const ended = get().chat.events.some((e) => e.kind === "status" && e.turnId === r.value.turnId);
			if (!ended) update((chat) => ({ ...chat, activeTurnId: r.value.turnId }));
		};

		const follow = () => {
			const { chat } = get();
			const id = chat.conversation?.id;
			const wanted = readers > 0 && id && chat.activeTurnId !== null && !get().churchChanged ? id : null;
			if (wanted === following) return;
			following = wanted;
			if (source) {
				source.close();
				source = null;
				set({ stream: "idle" });
			}
			if (!wanted) return;
			const next = new EventSource(port.streamUrl(wanted, cursor(chat)));
			source = next;
			const current = () => source === next;
			const onEvent = (e: MessageEvent<string>) => {
				const event = message(conversationEvent, e.data);
				if (!current() || !event) return;
				update((c) => merge(c, [event]));
				if (event.kind === "tool_result" && LISTS_CODES.has(event.body.operation))
					void readShares(wanted, event.sequence);
			};
			for (const kind of KINDS) next.addEventListener(kind, onEvent);
			// Show the first words immediately. Keep one deadline for the rest of each
			// burst so a continuous stream never postpones the next visible update.
			let pending: z.infer<typeof liveText>[] = [];
			const publish = () => {
				if (!current()) return;
				const batch = pending;
				pending = [];
				update((chat) => batch.reduce((c, part) => mergeLive(c, part.turnId, part.offset, part.text), chat));
			};
			next.addEventListener("live", (e) => {
				const live = message(liveText, (e as MessageEvent<string>).data);
				if (!current() || !live) return;
				pending.push(live);
				if (pending.length > 1) return;
				if (!get().chat.live[live.turnId]) publish();
				else port.scheduleLive(publish);
			});
			next.onopen = () => {
				if (current()) set({ stream: "live" });
			};
			next.addEventListener("idle", () => {
				next.close();
				if (current()) update((c) => ({ ...c, activeTurnId: null, stopping: false }), { stream: "idle" });
			});
			next.addEventListener("error", (e) => {
				if (!current()) return;
				const error = e instanceof MessageEvent ? message(projectedError, e.data) : null;
				if (error) {
					next.close();
					return stopped(error);
				}
				if (e instanceof MessageEvent || next.readyState === EventSource.CLOSED) {
					next.close();
					return void settle(wanted);
				}
				set({ stream: "reconnecting" });
			});
		};

		const reload = async () => {
			const mine = ++shown;
			set({ load: "loading" });
			const latest = await port.openLatest();
			if (latest.status === "ok")
				set({ pipeline: latest.value.pipeline === true, churchName: latest.value.churchName ?? null });
			const r =
				latest.status === "ok" && latest.value.conversation
					? await readAll(port, latest.value.conversation.id, () => mine === shown, latest.value)
					: latest;
			if (mine !== shown) return;
			if (r.status !== "ok") return set({ load: "failed" });
			openState(r.value.conversation ? opened(r.value) : EMPTY);
			set({ load: "ready" });
		};

		const show = (open: boolean) => {
			if (open === get().open) return;
			if (!open) dropPhoto();
			set({ open });
			if (open) {
				watchAgain();
				if (get().load === "idle") void reload();
			}
		};

		const held = port.heldDraft();

		return {
			open: held !== null,
			view: "chat",
			draft: held ?? "",
			startedIn: init.context,
			photo: null,
			files: [],
			fileNotice: null,
			chat: EMPTY,
			load: "idle",
			pipeline: false,
			churchName: null,
			stream: "idle",
			retrying: false,
			problem: null,
			churchChanged: false,
			churchNotice: null,
			churchRefused: null,
			announcement: "",
			standings: {},
			actions: {
				stands: (proposalId, standing) => {
					if (get().standings[proposalId] === standing) return;
					set((s) => ({
						standings: { ...s.standings, [proposalId]: standing },
						...((standing === "approved" || standing === "canceled") && { announcement: "" }),
					}));
				},
				show,
				toggle: () => show(!get().open),
				setView: (view) => {
					if (view === get().view) return;
					if (view === "history") dropPhoto();
					set({ view, ...(view === "history" && { chat: { ...get().chat, reviews: {} } }) });
					if (view === "chat") watchAgain();
				},
				write: (draft) => set({ draft }),
				send: (text, references, context) => {
					if (get().startedIn !== context) {
						set({ startedIn: context });
						if (get().chat.conversation) get().actions.newChat();
					}
					const s: Send = {
						key: crypto.randomUUID(),
						text,
						references,
						attachments: readyFiles(get().chat.conversation?.id ?? null),
						state: "sending",
						error: null,
						sequence: null,
					};
					update((chat) => ({ ...chat, sends: [...chat.sends, s] }), { draft: "", files: [], fileNotice: null });
					dropPhoto();
					void deliver(s);
				},
				resend: (s) => void deliver(s),
				edit: (s) =>
					update((chat) => ({ ...chat, sends: chat.sends.filter((x) => x.key !== s.key) }), { draft: s.text }),
				clearPhoto: dropPhoto,
				addFiles: (picked, attaches) => {
					const church = attaches === "church";
					const isPhoto = (f: File) => attaches !== "documents" && looksLikePhoto(f);
					const [photo, ...more] = picked.filter(isPhoto);
					const others = picked.filter((f) => !isPhoto(f));
					const held = get().files.length;
					let count = held + (get().photo ? 1 : 0);
					let fileNotice: string | null = more.length ? "Attach one photo at a time." : null;
					if (others.length && attaches === "photo") fileNotice = "Choose a JPG, PNG or WebP photo.";
					if (photo) {
						const problem = photoRefusal(photo, church, held);
						if (problem) fileNotice = problem;
						else {
							if (!get().photo) count++;
							attachPhoto(photo, church);
						}
					}
					const added: { file: File; key: string }[] = [];
					for (const file of attaches === "photo" ? [] : others) {
						const problem = refusal(file, count, attaches);
						if (problem) {
							fileNotice = problem;
							continue;
						}
						count++;
						added.push({ file, key: crypto.randomUUID() });
					}
					set({
						fileNotice,
						files: [
							...get().files,
							...added.map(({ file, key }) => ({
								key,
								name: file.name,
								size: file.size,
								conversationId: null,
								state: "uploading" as const,
								attachment: null,
							})),
						],
					});
					for (const { file, key } of added) void upload(file, key);
				},
				removeFile: (key) => set({ files: get().files.filter((p) => p.key !== key) }),
				reload: () => void reload(),
				reloadForChurch: (send) => {
					port.holdDraft(send?.text ?? get().draft);
					port.reloadPage();
				},
				leaveChurch: (proposalId) => {
					leave(null);
					set({ churchRefused: proposalId });
				},
				leaveDiscovery,
				cancel: () =>
					void (async () => {
						const conversation = get().chat.conversation;
						if (!conversation || !get().chat.activeTurnId) return;
						update((chat) => ({ ...chat, stopping: true }), { problem: null });
						const r = await port.cancelTurn(conversation.id);
						if (r.status !== "ok") {
							update((chat) => ({ ...chat, stopping: false }), {
								problem: "Evry could not stop. Check your connection and try again.",
							});
							return;
						}
						if (get().stream !== "live") await catchUp(conversation.id);
					})(),
				retry: (turnId) =>
					void (async () => {
						const conversation = get().chat.conversation;
						if (!conversation || get().retrying) return;
						const key = retryKeys.get(turnId) ?? crypto.randomUUID();
						retryKeys.set(turnId, key);
						set({ problem: null, retrying: true });
						const r = await port.retryTurn(conversation.id, key);
						set({ retrying: false });
						if (r.status === "lost") return set({ problem: "Not confirmed. Check your connection, then try again." });
						retryKeys.delete(turnId);
						if (r.status === "refused" && r.error.code === "church_changed") return leave(CHURCH.retry);
						if (r.status === "refused" && r.error.code === "discovery_read_only") return leaveDiscovery();
						if (r.status === "refused")
							return set({
								problem:
									r.error.code === "run_active"
										? "Evry is already answering in this conversation."
										: r.error.code === "model_paused"
											? "Evry is paused for now, so it did not try again. Nothing was changed. Try again later."
											: r.error.code === "evry_unavailable"
												? `${NOT_AVAILABLE}. Nothing was changed.`
												: "Evry could not try again. This answer can't be retried.",
							});
						if (get().chat.conversation?.id === conversation.id)
							update((chat) => ({ ...chat, activeTurnId: r.value.turnId }));
					})(),
				reconnect: () => {
					following = null;
					follow();
				},
				followStream: (listener) => {
					const off = api.subscribe(listener);
					readers++;
					if (get().load === "idle") {
						port.holdDraft(null);
						void reload();
					}
					if (readers === 1) {
						unwatch = api.subscribe(follow);
						follow();
					}
					return () => {
						off();
						readers--;
						if (readers > 0) return;
						unwatch();
						follow();
						if (!get().churchChanged) set({ chat: { ...get().chat, reviews: {} } });
					};
				},
				select: (conversationId) =>
					void (async () => {
						if (conversationId === get().chat.conversation?.id) return;
						const mine = ++shown;
						set({ load: "loading" });
						const r = await readAll(port, conversationId, () => mine === shown);
						if (mine !== shown) return;
						set({ load: "ready" });
						if (r.status === "refused" && r.error.code === "church_changed") return leave(CHURCH.opened);
						if (r.status !== "ok")
							return set({
								problem:
									r.status === "refused"
										? "You no longer have access to that conversation."
										: "That conversation could not open. Check your connection and try again.",
							});
						openState(opened(r.value));
					})(),
				newChat: () => {
					shown++;
					createKey = null;
					openState(EMPTY);
					set({ load: "ready" });
				},
			},
		};
	});

	return store;
}
