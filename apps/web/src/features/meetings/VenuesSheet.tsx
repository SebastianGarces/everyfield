"use client";

import { Add01Icon, ArrowLeft01Icon, Location01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	ConfirmDialog,
	EmptyState,
	Field,
	Input,
	SearchInput,
	Sheet,
	Skeleton,
	StatePanel,
	Switch,
	Textarea,
	toast,
} from "@everyfield/ui/controls";
import { KeyValue, KeyValueList, List, ListRow, Tag } from "@everyfield/ui/display";
import { createDebouncer } from "@everyfield/ui/foundations";
import { useId, useOptimistic, useState, useTransition } from "react";
import { Await, createRead, useRead } from "../../components/read.tsx";
import { changeVenue, createVenue } from "./actions.ts";
import { getVenue, listVenues } from "./fetch.ts";
import { problemText, type Outcome, type Venue } from "./model.ts";
import { SaveButton, SaveNotice, useSaveIntent } from "../../components/save/parts.tsx";
import { churchDay, dayText, lost } from "@everyfield/contracts/common";
import { useChurchZone } from "../../components/church-zone.ts";
import { loadProblem, failedIcon } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

type History = Extract<Awaited<ReturnType<typeof getVenue>>, { status: "ok" }>["value"];
type Screen =
	{ kind: "list" } | { kind: "new" } | { kind: "venue"; id: string; saved?: Venue } | { kind: "edit"; venue: Venue };

export function VenuesSheet({
	open,
	onOpenChange,
	canWrite,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	canWrite: boolean;
}) {
	const [screen, setScreen] = useState<Screen>({ kind: "list" });
	const close = (next: boolean) => {
		onOpenChange(next);
		if (!next) setScreen({ kind: "list" });
	};
	if (screen.kind === "new" || screen.kind === "edit")
		return (
			<VenueForm
				open={open}
				onOpenChange={close}
				venue={screen.kind === "edit" ? screen.venue : undefined}
				onDone={(id, saved) => {
					if (id) placeDetails.forget(id);
					setScreen(id ? { kind: "venue", id, saved } : { kind: "list" });
				}}
			/>
		);
	return (
		<Sheet
			open={open}
			onOpenChange={close}
			title="Places"
			description={
				screen.kind === "list"
					? "Where your meetings happen. A meeting keeps the place details it was saved with."
					: undefined
			}
			size="lg"
		>
			{!open ? null : screen.kind === "list" ? (
				<Places
					canWrite={canWrite}
					onOpen={(id) => {
						placeDetails.prefetch(id);
						setScreen({ kind: "venue", id });
					}}
					onAdd={() => setScreen({ kind: "new" })}
				/>
			) : (
				<Place
					key={screen.id + (screen.saved?.revision ?? "")}
					id={screen.id}
					saved={screen.saved}
					canWrite={canWrite}
					onBack={() => setScreen({ kind: "list" })}
					onEdit={(venue) => setScreen({ kind: "edit", venue })}
				/>
			)}
		</Sheet>
	);
}

const PLACES_SEARCH_PAUSE_MS = 300;

export const places = createRead(
	(archived: boolean, query: string) =>
		listVenues({ archived: archived ? "include" : "exclude", ...(query ? { search: query } : {}), limit: 100 }),
	{ failed: () => lost },
);

function Places({ canWrite, onOpen, onAdd }: { canWrite: boolean; onOpen: (id: string) => void; onAdd: () => void }) {
	const [search, setSearch] = useState("");
	const [archived, setArchived] = useState(false);
	const [query, setQuery] = useState("");
	const [{ run: afterPause, cancelOnDetach }] = useState(() => createDebouncer(PLACES_SEARCH_PAUSE_MS));
	const list = useRead(places, archived, query);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center gap-3">
				<div className="min-w-0 flex-1">
					<SearchInput
						aria-label="Search places"
						placeholder="Search name or address"
						value={search}
						maxLength={120}
						ref={cancelOnDetach}
						onChange={(e) => {
							const next = e.target.value;
							setSearch(next);
							afterPause(() => {
								places.prefetch(archived, next.trim());
								setQuery(next.trim());
							});
						}}
					/>
				</div>
				{canWrite ? (
					<Button variant="primary" size="sm" icon={Add01Icon} onClick={onAdd}>
						Add a place
					</Button>
				) : null}
			</div>
			<Switch
				label="Show archived places"
				checked={archived}
				onCheckedChange={(next) => {
					places.prefetch(next, query);
					setArchived(next);
				}}
			/>
			<Await
				state={list}
				fallback={
					<div aria-busy="true" className="flex flex-col gap-3">
						<span className="sr-only" role="status">
							Loading places
						</span>
						{[0, 1, 2].map((i) => (
							<Skeleton key={i} className="h-14 rounded-md" />
						))}
					</div>
				}
			>
				{(result) =>
					result.status !== "ok" ? (
						<StatePanel
							tone="error"
							title="Places did not load"
							icon={failedIcon(result)}
							headingLevel="h3"
							actions={
								<Button variant="secondary" size="sm" onClick={list.retry}>
									Try again
								</Button>
							}
						>
							{loadProblem(result, "Nothing was changed. Try again in a moment.")}
						</StatePanel>
					) : result.value.items.length === 0 ? (
						<EmptyState icon={Location01Icon} title={query ? "No places match" : "No places yet"} headingLevel="h3">
							{query
								? "Try another name or part of the address."
								: canWrite
									? "Add the homes, halls and schools where you meet. You can also add one while you plan a meeting."
									: "When an Owner or Admin adds a place, it appears here."}
						</EmptyState>
					) : (
						<List>
							{result.value.items.map((v) => (
								<ListRow
									key={v.id}
									title={v.name}
									subtitle={v.address}
									icon={Location01Icon}
									tone={v.active ? "teal" : "ink"}
									trailing={v.active ? null : <Tag>Archived</Tag>}
									onClick={() => onOpen(v.id)}
								/>
							))}
						</List>
					)
				}
			</Await>
		</div>
	);
}

const placeDetails = createRead((id: string) => getVenue(id), {
	failed: (): Outcome<History> | ReadFailure => lost,
});

function Place({
	id,
	saved,
	canWrite,
	onBack,
	onEdit,
}: {
	id: string;
	saved?: Venue;
	canWrite: boolean;
	onBack: () => void;
	onEdit: (venue: Venue) => void;
}) {
	const details = useRead(placeDetails, id);
	const fromSaved: Outcome<History> | null = saved
		? { status: "ok", value: { status: "available", venue: saved, history: [] } }
		: null;
	const got = details.value && (details.value.status === "ok" || !saved) ? details.value : fromSaved;
	const historyPending = saved !== undefined && details.value === undefined;
	const [, startTransition] = useTransition();
	const [active, setActive] = useOptimistic<boolean | null>(null);
	const [archiving, setArchiving] = useState(false);
	const archive = useSaveIntent({ explain: problemText });

	const back = (
		<Button variant="ghost" size="sm" icon={ArrowLeft01Icon} onClick={onBack} className="self-start">
			All places
		</Button>
	);
	if (got === null)
		return (
			<div aria-busy="true" className="flex flex-col gap-3">
				{back}
				<span className="sr-only" role="status">
					Loading the place
				</span>
				<Skeleton className="h-8 w-1/2" />
				<Skeleton className="h-40 rounded-md" />
			</div>
		);
	if (got.status !== "ok" || got.value.status !== "available")
		return (
			<div className="flex flex-col gap-3">
				{back}
				<StatePanel tone="error" title="This place did not load" icon={failedIcon(got)} headingLevel="h3">
					{got.status === "ok"
						? "It may have been removed."
						: loadProblem(got, "Nothing was changed. Try again in a moment.")}
				</StatePanel>
			</div>
		);
	const loaded = got.value;
	const venue = loaded.venue;
	const isActive = active ?? venue.active;

	function toggle(to: "archive" | "restore", reason?: string) {
		startTransition(async () => {
			setActive(to === "restore");
			const input = { venueId: venue.id, ...(reason ? { reason } : {}) };
			await archive.save({
				what: venue.name,
				done: to === "archive" ? "archived" : "restored",
				send: (key) => changeVenue(to, key, venue.revision, input),
				ok: (value) => {
					details.patch(() => ({ status: "ok", value: { ...loaded, venue: value.venue } }));
					toast({
						message: to === "archive" ? `${venue.name} is archived.` : `${venue.name} is restored.`,
						tone: "success",
					});
				},
				refused: (code) => code === "conflict" && details.reload(),
			});
		});
	}

	return (
		<div className="flex flex-col gap-5">
			{back}
			<div>
				<h3 className="flex flex-wrap items-center gap-2 font-title text-title-sm tracking-[-0.02em] text-ink">
					{venue.name}
					{isActive ? null : <Tag>Archived</Tag>}
				</h3>
				<p className="mt-1 text-md text-text-2">{venue.address}</p>
			</div>
			<KeyValueList>
				<KeyValue size="sm" k="Contact" value={venue.contactName ?? "Not recorded"} />
				<KeyValue size="sm" k="Phone" value={venue.phone ?? "Not recorded"} />
				<KeyValue size="sm" k="Email" value={venue.email ?? "Not recorded"} />
				<KeyValue size="sm" k="Cost" value={venue.costDescription ?? "Not recorded"} />
				<KeyValue
					size="sm"
					k="Capacity"
					value={venue.capacity === null ? "Not recorded" : `${venue.capacity} people`}
				/>
			</KeyValueList>
			{venue.notes ? <p className="text-md whitespace-pre-line text-text-2">{venue.notes}</p> : null}
			{canWrite ? (
				<div className="flex flex-wrap gap-2.5">
					<Button variant="secondary" size="sm" onClick={() => onEdit(venue)} disabled={!isActive}>
						Change details
					</Button>
					{isActive ? (
						<Button variant="ghost" size="sm" onClick={() => setArchiving(true)} disabled={archive.wait !== null}>
							Archive
						</Button>
					) : (
						<Button variant="secondary" size="sm" onClick={() => toggle("restore")} disabled={archive.wait !== null}>
							Restore
						</Button>
					)}
				</div>
			) : null}
			<SaveNotice {...archive.noticeProps} dialogOpen={false} />
			{canWrite ? (
				<ConfirmDialog
					layout="consequences"
					open={archiving}
					onOpenChange={setArchiving}
					title={`Archive ${venue.name}?`}
					consequences={[
						"It leaves the place list and cannot be chosen for a new meeting.",
						"Meetings that already use it keep its details.",
						"You can restore it later from Show archived places.",
					]}
					confirmLabel="Archive place"
					onConfirm={() => toggle("archive")}
				/>
			) : null}
			<section aria-labelledby="place-history">
				<h4 id="place-history" className="mb-2 text-sm font-semibold text-ink">
					History
				</h4>
				{historyPending ? (
					<p role="status" className="text-sm text-text-3">
						Loading history…
					</p>
				) : loaded.history.length === 0 ? (
					<p className="text-sm text-text-3">No changes yet.</p>
				) : (
					<PlaceHistory history={loaded.history} />
				)}
			</section>
		</div>
	);
}

export function PlaceHistory({ history }: { history: Extract<History, { status: "available" }>["history"] }) {
	const zone = useChurchZone();
	return (
		<ol className="flex flex-col">
			{history.map((h) => (
				<li key={h.id} className="border-t border-line py-2.5 text-sm first:border-t-0">
					<span className="font-medium text-ink">{HISTORY_LABEL[h.kind] ?? "Changed"}</span>
					<span className="text-text-3"> · {dayText(churchDay(h.occurredAt, zone))}</span>
					{h.after ? <span className="block text-text-2">{Object.keys(h.after).map(fieldName).join(", ")}</span> : null}
					{h.reason ? <span className="block text-text-2">Reason: {h.reason}</span> : null}
				</li>
			))}
		</ol>
	);
}

const HISTORY_LABEL: Record<string, string> = {
	create: "Added",
	edit: "Changed",
	correct: "Corrected",
	archive: "Archived",
	restore: "Restored",
	noop: "Saved with no change",
};
const FIELD_NAME: Record<string, string> = {
	name: "name",
	address: "address",
	contactName: "contact",
	phone: "phone",
	email: "email",
	costDescription: "cost",
	capacity: "capacity",
	notes: "notes",
	active: "archived state",
};
const fieldName = (k: string) => FIELD_NAME[k] ?? k;
type VenueDraft = Record<
	"name" | "address" | "contactName" | "phone" | "email" | "costDescription" | "capacity" | "notes" | "reason",
	string
>;
const text = (v: string | null) => v ?? "";

const draftOf = (venue: Venue | undefined): VenueDraft => ({
	name: text(venue?.name ?? null),
	address: text(venue?.address ?? null),
	contactName: text(venue?.contactName ?? null),
	phone: text(venue?.phone ?? null),
	email: text(venue?.email ?? null),
	costDescription: text(venue?.costDescription ?? null),
	capacity: venue?.capacity ? String(venue.capacity) : "",
	notes: text(venue?.notes ?? null),
	reason: "",
});

function VenueForm({
	open,
	onOpenChange,
	venue: opened,
	onDone,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	venue?: Venue;
	onDone: (id: string | null, saved?: Venue) => void;
}) {
	const form = useId();
	const [venue, setVenue] = useState(opened);
	const [draft, setDraft] = useState<VenueDraft>(() => draftOf(opened));
	const [touched, setTouched] = useState(false);
	const lane = useSaveIntent({ explain: problemText });
	const pending = lane.saving;
	const set = (k: keyof VenueDraft) => (e: { target: { value: string } }) =>
		setDraft((d) => ({ ...d, [k]: e.target.value }));
	const capacity = draft.capacity.trim() === "" ? null : Number(draft.capacity);
	const errors = {
		name: draft.name.trim() === "" ? "Enter a name, such as Reyes home." : null,
		address: draft.address.trim() === "" ? "Enter the address." : null,
		email:
			draft.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())
				? "Enter a full email address, such as host@example.com."
				: null,
		capacity:
			capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100_000)
				? "Enter a whole number of people, 1 or more."
				: null,
	};

	async function submit(event: React.FormEvent) {
		event.preventDefault();
		setTouched(true);
		if (lane.wait || Object.values(errors).some(Boolean)) return;
		const fields = {
			name: draft.name.trim(),
			address: draft.address.trim(),
			contactName: draft.contactName.trim() || null,
			phone: draft.phone.trim() || null,
			email: draft.email.trim() || null,
			costDescription: draft.costDescription.trim() || null,
			capacity,
			notes: draft.notes.trim() || null,
		};
		if (!venue) {
			return lane.save({
				what: fields.name,
				done: "added",
				send: (key) => createVenue(key, fields),
				ok: (value) => onDone(value.venue.id, value.venue),
			});
		}
		const patch = Object.fromEntries(
			Object.entries(fields).filter(([k, v]) => v !== (venue as Record<string, unknown>)[k]),
		);
		if (Object.keys(patch).length === 0) return onDone(venue.id);
		const reason = draft.reason.trim();
		const op = reason ? "correct" : "edit";
		const input = { venueId: venue.id, patch, ...(reason ? { reason } : {}) };
		await lane.save({
			what: `The changes to ${venue.name}`,
			send: (key) => changeVenue(op, key, venue.revision, input),
			ok: (value) => onDone(venue.id, value.venue),
			refused: (code) =>
				code === "conflict" &&
				getVenue(venue.id).then(
					(r) => {
						if (r.status !== "ok" || r.value.status !== "available") return;
						setVenue(r.value.venue);
						setDraft(draftOf(r.value.venue));
					},
					() => {},
				),
		});
	}

	const show = (k: keyof typeof errors) => (touched ? errors[k] : null);
	const fields = (
		<form id={form} onSubmit={submit} noValidate className="flex flex-col gap-4" aria-busy={pending || undefined}>
			<Field label="Name" error={show("name")}>
				<Input
					value={draft.name}
					onChange={set("name")}
					maxLength={120}
					autoComplete="off"
					readOnly={pending}
					autoFocus
				/>
			</Field>
			<Field label="Address" error={show("address")}>
				<Input value={draft.address} onChange={set("address")} maxLength={500} autoComplete="off" readOnly={pending} />
			</Field>
			<div className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
				<Field label="Contact" optional>
					<Input
						value={draft.contactName}
						onChange={set("contactName")}
						maxLength={120}
						autoComplete="off"
						readOnly={pending}
					/>
				</Field>
				<Field label="Phone" optional>
					<Input
						type="tel"
						value={draft.phone}
						onChange={set("phone")}
						maxLength={40}
						autoComplete="off"
						readOnly={pending}
					/>
				</Field>
				<Field label="Email" optional error={show("email")}>
					<Input
						type="email"
						value={draft.email}
						onChange={set("email")}
						maxLength={320}
						autoComplete="off"
						readOnly={pending}
					/>
				</Field>
				<Field label="Capacity" optional error={show("capacity")}>
					<Input
						inputMode="numeric"
						value={draft.capacity}
						onChange={set("capacity")}
						maxLength={6}
						autoComplete="off"
						readOnly={pending}
					/>
				</Field>
			</div>
			<Field label="Cost" optional hint="Such as Free, or $50 for the evening.">
				<Input
					value={draft.costDescription}
					onChange={set("costDescription")}
					maxLength={500}
					autoComplete="off"
					readOnly={pending}
				/>
			</Field>
			<Field label="Notes" optional>
				<Textarea value={draft.notes} onChange={set("notes")} maxLength={2000} rows={3} readOnly={pending} />
			</Field>
			{venue ? (
				<Field
					label="Reason for a correction"
					optional
					hint="Fill this in when you fix a mistake. The reason stays in the place's history."
				>
					<Input value={draft.reason} onChange={set("reason")} maxLength={2000} autoComplete="off" readOnly={pending} />
				</Field>
			) : null}
			<SaveNotice {...lane.noticeProps} dialogOpen={false} />
		</form>
	);
	return (
		<Sheet
			open={open}
			onOpenChange={onOpenChange}
			title={venue ? "Change a place" : "Add a place"}
			size="lg"
			footer={
				<div className="flex w-full flex-wrap justify-end gap-2.5">
					<Button variant="secondary" type="button" onClick={() => onDone(venue?.id ?? null)} disabled={pending}>
						Cancel
					</Button>
					<SaveButton form={form} wait={lane.wait} saving={pending}>
						{venue ? "Save changes" : "Add place"}
					</SaveButton>
				</div>
			}
		>
			{fields}
		</Sheet>
	);
}
