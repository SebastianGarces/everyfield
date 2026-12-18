import { createStore, type StoreApi } from "zustand/vanilla";
import { createRead, type Read } from "../../components/read.tsx";
import { ASSET_FLOW, EMPTY_FLOW, hasPicks, releaseAll } from "./brand/picks";
import { begin, discard, edit, emptyBook, finish, isDirty, rebase, same, type Book } from "./drafts";
import { refusalFor, type Outcome, type Refusal } from "./save";
import { thrownRead } from "../../components/read-failed.ts";
import type {
	BrandReply,
	BrandView,
	GetSectionRequest,
	DefaultRead,
	LeadRead,
	Locality,
	OrderRead,
	RegionRead,
	RegionSuggestion,
	SectionKey,
	SectionResult,
	SectionSeed,
	SettingsPort,
} from "./port";
import type { ReadFailure } from "../../components/get-reads.ts";
import { type Lost, lost } from "@everyfield/contracts/common";

export type SectionReply = Awaited<ReturnType<SettingsPort["getSection"]>> | Lost;
export type BrandRead = BrandReply<BrandView> | Lost;

export type SettingsReads = {
	section: Read<[GetSectionRequest], SectionReply | ReadFailure>;
	brand: Read<[], BrandRead | ReadFailure>;
	wiki: Read<[], OrderRead | ReadFailure>;
	wikiDefault: Read<[], DefaultRead | ReadFailure>;
	region: Read<[], RegionRead | ReadFailure>;
	lead: Read<[], LeadRead | ReadFailure>;
	regionMatches: Read<[Locality], RegionSuggestion[] | null>;
};

export type SettingsState = {
	port: SettingsPort;
	reads: SettingsReads;
	book: Book<SectionKey, Refusal>;
	servers: Partial<Record<SectionKey, unknown>>;
	flows: Record<string, unknown>;
	accountRevision: Revision | null;
	actions: {
		observe: (key: SectionKey, server: unknown) => void;
		edit: (key: SectionKey, value: unknown, server: unknown) => void;
		save: (
			key: SectionKey,
			server: unknown,
			work: (sent: unknown) => Promise<Outcome<unknown>>,
			whenLost: Refusal,
		) => Promise<void>;
		clear: () => void;
		discard: (key: SectionKey) => void;
		setFlow: (key: string, update: (prev: unknown) => unknown) => void;
		replaceSection: (request: GetSectionRequest, value: SectionResult) => void;
		sectionLoaded: (value: SectionResult) => void;
	};
};

export type SettingsStore = StoreApi<SettingsState>;

type AccountScoped = Extract<SectionResult, { section: "account" | "notifications" }>;
type Revision = AccountScoped["revision"];

const sharesAccountRevision = (value: SectionResult): value is AccountScoped =>
	value.section === "account" || value.section === "notifications";

const newer = (a: Revision | null, b: Revision) => (a !== null && BigInt(a) >= BigInt(b) ? a : b);

export function withAccountRevision(value: SectionResult, accountRevision: Revision | null): SectionResult {
	if (!sharesAccountRevision(value) || accountRevision === null) return value;
	return BigInt(accountRevision) > BigInt(value.revision) ? { ...value, revision: accountRevision } : value;
}

const settled = <T>(thenable: PromiseLike<T>) => new Promise<T>((resolve, reject) => thenable.then(resolve, reject));

export function selectDirtyKeys(state: Pick<SettingsState, "book" | "servers" | "flows">): SectionKey[] {
	const keys = (Object.keys(state.book.edits) as SectionKey[]).filter((key) =>
		isDirty(state.book, key, state.servers[key]),
	);
	return hasPicks(state.flows[ASSET_FLOW]) && !keys.includes("brand") ? [...keys, "brand"] : keys;
}

export function createSettingsStore({ port, seed }: { port: SettingsPort; seed: SectionSeed | null }): SettingsStore {
	const reads: SettingsReads = {
		section: createRead((request: GetSectionRequest): Promise<SectionReply | ReadFailure> => port.getSection(request), {
			failed: thrownRead,
			fresh: Infinity,
		}),
		brand: createRead((): Promise<BrandRead | ReadFailure> => port.brand.get(), {
			failed: thrownRead,
			fresh: Infinity,
		}),
		wiki: createRead((): Promise<OrderRead | ReadFailure> => port.wiki.read(), { failed: thrownRead, fresh: Infinity }),
		wikiDefault: createRead((): Promise<DefaultRead | ReadFailure> => port.wikiDefault.read(), {
			failed: thrownRead,
			fresh: Infinity,
		}),
		region: createRead((): Promise<RegionRead | ReadFailure> => port.region.read(), { failed: thrownRead }),
		lead: createRead((): Promise<LeadRead | ReadFailure> => port.lead.read(), { failed: thrownRead }),
		regionMatches: createRead((locality: Locality) => port.region.suggest(locality), {
			failed: () => null,
			keep: (found) => found !== null,
		}),
	};
	if (seed && "request" in seed) reads.section.seed(settled(seed.value), seed.request);
	if (seed && "brand" in seed) reads.brand.seed(settled(seed.brand));

	return createStore<SettingsState>()((set, get) => {
		const observe = (key: SectionKey, server: unknown) => {
			const { book, servers } = get();
			if (key in servers && same(servers[key], server)) return;
			set({
				book: key in servers ? rebase(book, key, servers[key], server) : book,
				servers: { ...servers, [key]: server },
			});
		};
		const sectionLoaded = (value: SectionResult) => {
			if (sharesAccountRevision(value)) set({ accountRevision: newer(get().accountRevision, value.revision) });
		};
		const remember = (key: SectionKey, server: unknown) => {
			if (!(key in get().servers)) set({ servers: { ...get().servers, [key]: server } });
		};
		return {
			port,
			reads,
			book: emptyBook<SectionKey, Refusal>(),
			servers: {},
			flows: {},
			accountRevision: null,
			actions: {
				observe,
				edit: (key, value, server) => {
					remember(key, server);
					set({ book: edit(get().book, key, value, server) });
				},
				save: async (key, server, work, whenLost) => {
					remember(key, server);
					const started = begin(get().book, key, server);
					if (!started) return;
					set({ book: started.book });
					const outcome = await work(started.sent).catch(() => lost);
					if (outcome.status === "ok") observe(key, outcome.value);
					const refusal = outcome.status === "ok" ? null : refusalFor(outcome, whenLost);
					set({ book: finish(get().book, key, refusal, get().servers[key]) });
				},
				clear: () => {
					let book = get().book;
					for (const key of Object.keys(book.edits) as SectionKey[]) book = discard(book, key);
					const flows = get().flows;
					releaseAll(flows[ASSET_FLOW]);
					set({ book, flows: ASSET_FLOW in flows ? { ...flows, [ASSET_FLOW]: EMPTY_FLOW } : flows });
				},
				discard: (key) => set({ book: discard(get().book, key) }),
				setFlow: (key, update) => set({ flows: { ...get().flows, [key]: update(get().flows[key]) } }),
				replaceSection: (request, value) => {
					reads.section.patch(() => ({ status: "ok", value }), request);
					sectionLoaded(value);
				},
				sectionLoaded,
			},
		};
	});
}
