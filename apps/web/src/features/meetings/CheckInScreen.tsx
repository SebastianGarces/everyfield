"use client";

import { localChurchClock } from "@everyfield/contracts/common";

import { ArrowLeft01Icon, CheckListIcon, Tick02Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Count,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	Input,
	IntentLink,
	iconButtonVariants,
	SearchInput,
	SegmentedControl,
	toast,
	Toaster,
	InlineAlert,
} from "@everyfield/ui/controls";
import { Avatar, StatusBadge } from "@everyfield/ui/display";
import { cn, Icon, prefersReducedMotion } from "@everyfield/ui/foundations";
import { useRef, useState } from "react";
import { addWalkIn, setPresence, settleAttendance } from "./actions.ts";
import { reloadCheckIn } from "./fetch.ts";
import {
	DialogNotice,
	NoticeInDialog,
	RowNotices,
	SaveNotice,
	useSaveIntent,
	type RowSave,
} from "../../components/save/parts.tsx";
import { attendanceAfter, settledText, SettleDialog, usePresence, warmSeats, type SettleInput } from "./Attendance.tsx";
import { PersonPicker, type PickedPerson } from "./dialogs.tsx";
import { problemText, RSVP_LABEL, type Guest } from "./model.ts";
import { attendeeOf, isPending, PENDING, withAttendees, type GuestRow, type PendingGuest } from "./page-state.ts";
import { TabStack } from "./parts.tsx";
import type { CheckInData } from "./server.ts";

export function CheckInScreen({ data, admin }: { data: CheckInData; admin: boolean }) {
	return (
		<>
			<Toaster />
			<CheckIn loaded={data} admin={admin} />
		</>
	);
}

function CheckIn({ loaded, admin }: { loaded: CheckInData; admin: boolean }) {
	const [local, setLocal] = useState<{ from: CheckInData; value: CheckInData } | null>(null);
	const data = local?.from === loaded ? local.value : loaded;
	const setData = (change: (d: CheckInData) => CheckInData) =>
		setLocal((last) => ({ from: loaded, value: change(last?.from === loaded ? last.value : loaded) }));
	const [arrived, setArrived] = useState<string | null>(null);
	const [{ search, segment }, setRoster] = useState<{ search: string; segment: "here" | "expected" }>({
		search: "",
		segment: "expected",
	});
	const door = useSaveIntent<DoorForm>({ explain: problemText });
	const [draft, setDraft] = useState<PendingGuest | null>(null);
	const m = data.meeting;
	const { attendance } = data;
	const final = data.attendance?.finalized != null;
	const finalizer = admin || data.attendance?.viewerCanMarkAttendance === true;
	const stale = () =>
		reloadCheckIn(m.id).then(
			(r) => {
				const fresh = r.status === "ok" && r.value.status === "found" ? r.value : null;
				if (!fresh) return false;
				setData(() => fresh);
				return true;
			},
			() => false,
		);
	const presence = usePresence({
		meetingId: m.id,
		onSaved: (a) => setData((d) => withAttendees(d, a.attendees, a.attendanceRevision)),
		onStale: stale,
	});

	const guests: GuestRow[] = [...presence.shown(data.guests), ...(door.wait !== null && draft ? [draft] : [])];
	const before = new Map(data.guests.map((g) => [g.person.personId, g.presence]));
	const stateOf = (g: GuestRow) => (isPending(g) ? undefined : presence.stateOf(g.person.personId));
	const listed = (g: GuestRow) => {
		const st = stateOf(g);
		return (st === "unknown" || st === "checking") && !isPending(g)
			? (before.get(g.person.personId) ?? g.presence)
			: g.presence;
	};
	const here = guests.filter((g) => listed(g) === "attended");
	const q = search.trim().toLowerCase();
	const rows = (segment === "here" ? here : guests)
		.filter((g) => !q || g.person.displayName.toLowerCase().includes(q))
		.sort((a, b) => rank(a) - rank(b) || a.person.displayName.localeCompare(b.person.displayName));

	function submitWalkIn(input: WalkInInput) {
		const p = input.person;
		const pending: PendingGuest = {
			id: `${PENDING}${crypto.randomUUID()}`,
			revision: null,
			person: { personId: p?.id ?? null, displayName: p?.name ?? input.name, state: "live" },
			inviter: null,
			rsvp: "pending",
			rsvpSource: null,
			rsvpBy: null,
			rsvpAt: null,
			presence: "attended",
			hasCard: false,
			walkIn: true,
		};
		const done = (guestId: string) => {
			setDraft(null);
			setArrived(guestId);
			toast({ message: `${pending.person.displayName} is checked in.`, tone: "success" });
		};
		const save = {
			what: pending.person.displayName,
			done: "checked in",
			form: { kind: "walkIn", input } as const,
			refused: () => setDraft(null),
		};
		setDraft(pending);
		if (p)
			return void door.save({
				...save,
				send: (key) => setPresence(key, m.id, p.id, "attended"),
				ok: (value) => {
					const [a] = value.attendees;
					if (!a) throw new Error("Marking a guest present answered no attendee");
					const g: Guest = {
						id: a.guestId,
						revision: a.revision,
						person: a.person,
						inviter: null,
						rsvp: a.rsvp,
						rsvpSource: null,
						rsvpBy: null,
						rsvpAt: null,
						presence: a.presence,
						hasCard: a.hasCard,
						walkIn: true,
					};
					setData((d) => withAttendees({ ...d, guests: [...d.guests, g] }, value.attendees, value.attendanceRevision));
					done(g.id);
				},
			});
		const body = {
			meetingId: m.id,
			displayName: input.name.trim(),
			email: input.email.trim() || null,
			phone: input.phone.trim() || null,
			country: "US",
		};
		void door.save({
			...save,
			send: (key) => addWalkIn(key, body),
			ok: ({ guest: g, attendanceRevision }) => {
				setData((d) => withAttendees({ ...d, guests: [...d.guests, g] }, [attendeeOf(g)], attendanceRevision));
				done(g.id);
			},
		});
	}

	function finish() {
		if (door.wait !== null || presence.busy) return;
		warmSeats();
		door.open({ kind: "settle", input: null });
	}
	function submitSettle(input: SettleInput, attendance: NonNullable<CheckInData["attendance"]>) {
		void door.save({
			what: "Attendance",
			done: "finalized",
			form: { kind: "settle", input },
			send: (key) =>
				settleAttendance("finalize", key, attendance.attendanceRevision, {
					meetingId: m.id,
					attendeeIds: input.attendeeIds,
					followUpAssigneeIds: input.followUpAssigneeIds,
					evaluationAssigneeIds: input.evaluationAssigneeIds,
				}),
			ok: ({ result }) => {
				setData((d) =>
					withAttendees(
						{ ...d, attendance: d.attendance && attendanceAfter(d.attendance, result) },
						result.attendees,
						result.attendanceRevision,
					),
				);
				toast({ message: settledText(result, m.displayTitle, "finalize"), tone: "success" });
			},
			refused: (code) => code === "conflict" && settleConflict(),
		});
	}
	function settleConflict() {
		void stale().then((shown) =>
			door.open({ kind: "settle", input: null, problem: shown ? "conflict" : "conflict_unloaded" }),
		);
	}
	const doorBusy = door.wait !== null;

	return (
		<div className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col bg-frame">
			<header className="sticky top-0 z-10 flex flex-col gap-3 bg-frame px-4 pt-3 pb-3">
				<div className="flex items-center justify-between gap-3">
					<IntentLink
						href={`/meetings/${m.id}`}
						aria-label={`Back to ${m.displayTitle}`}
						className={iconButtonVariants({ size: "sm" })}
					>
						<Icon icon={ArrowLeft01Icon} size={16} />
					</IntentLink>
					<div className="min-w-0 text-center">
						<h1 className="font-semibold text-ink">Check-in</h1>
						<p className="truncate text-xs text-text-3">
							{m.displayTitle} · {localChurchClock(m.localDate, m.localTime, m.zone)}
						</p>
					</div>
					<StatusBadge status="positive" size="sm">
						<span className="tabular-nums">
							<Count value={here.length} /> of <Count value={guests.length} />
						</span>
						<span className="sr-only"> checked in</span>
					</StatusBadge>
				</div>
				{final ? (
					<p role="status" className="rounded-md bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
						Attendance is final. To change it, use Correct attendance on{" "}
						<IntentLink href={`/meetings/${m.id}`} className="font-medium underline underline-offset-4">
							the meeting page
						</IntentLink>
						.
					</p>
				) : null}
				<SearchInput
					aria-label="Find a name"
					placeholder="Find a name"
					value={search}
					onChange={(e) => {
						setRoster({ search: e.target.value, segment });
						setArrived(null);
					}}
				/>
				<SegmentedControl
					label="Guests"
					value={segment}
					onValueChange={(segment: "expected" | "here") => setRoster({ search, segment })}
					options={[
						{ value: "expected", label: "Expected", count: guests.length },
						{ value: "here", label: "Here", count: here.length },
					]}
				/>
			</header>

			<main className="flex flex-1 flex-col px-4 pb-4">
				<SaveNotice {...door.noticeProps} dialogOpen={door.editing !== null} className="mb-3" />
				<RowNotices lanes={presence.lanes} className="mb-3" />
				<h2 className="sr-only">Guests</h2>
				{rows.length === 0 ? (
					<p className="px-1 py-8 text-center text-md text-text-3" aria-live="polite">
						{segment === "here" && here.length === 0
							? "Nobody is here yet. Tap a name when they arrive."
							: q
								? "No one on the list matches. Add them as a walk-in."
								: "The guest list is empty. Add people as they arrive."}
					</p>
				) : (
					<>
						<ul className="flex flex-col gap-2.5">
							{rows.map((g) => (
								<li key={g.id} className="bg-surface-raised shadow-card">
									<Row
										guest={g}
										highlight={g.id === arrived}
										disabled={final || isPending(g) || g.person.state !== "live"}
										state={isPending(g) ? (door.saving ? "saving" : "unknown") : stateOf(g)}
										onToggle={() =>
											!isPending(g) && presence.set(g.person, g.presence === "attended" ? "absent" : "attended")
										}
									/>
								</li>
							))}
						</ul>
						{final ? null : (
							<p className="px-1 pt-3 text-sm text-text-2" aria-live="polite">
								{here.length === 0
									? "Nobody is here yet. Tap a name when they arrive."
									: here.length < guests.length
										? "Tap a name to check them in. Tap again to undo."
										: `Everyone on the list is here.${finalizer ? " Finish check-in when you are ready." : ""}`}
							</p>
						)}
					</>
				)}
			</main>

			{final ? null : (
				<footer className="sticky bottom-0 flex flex-col gap-2 bg-frame px-4 pt-2 pb-[max(16px,env(safe-area-inset-bottom))]">
					{finalizer ? null : (
						<p className="text-center text-sm text-text-2">
							An Owner, an Admin or the ministry&rsquo;s leader finalizes attendance.
						</p>
					)}
					<div className={finalizer ? "grid grid-cols-2 gap-2" : "grid grid-cols-1 gap-2"}>
						<Button
							variant="primary"
							icon={UserAdd01Icon}
							className="h-12"
							disabled={doorBusy}
							onClick={() => !doorBusy && door.open({ kind: "walkIn", input: null })}
						>
							Add a walk-in
						</Button>
						{finalizer ? (
							<Button
								variant="secondary"
								icon={CheckListIcon}
								className="h-12"
								loading={door.saving && !draft}
								disabled={doorBusy || presence.busy}
								onClick={finish}
								onPointerEnter={warmSeats}
								onFocus={warmSeats}
								onTouchStart={warmSeats}
							>
								Finish check-in
							</Button>
						) : null}
					</div>
				</footer>
			)}

			<NoticeInDialog {...door.noticeProps}>
				{door.editing?.kind === "walkIn" ? (
					<WalkInDialog
						initial={door.editing.input}
						problem={door.problem}
						exclude={guests.flatMap((g) => (g.person.personId ? [g.person.personId] : []))}
						allowNew={admin}
						onClose={door.close}
						onSubmit={submitWalkIn}
					/>
				) : door.editing?.kind === "settle" && attendance ? (
					<SettleDialog
						open
						mode="finalize"
						meeting={m}
						guests={data.guests}
						attendance={attendance}
						onSeats={warmSeats}
						initial={door.editing.input}
						problem={door.problem}
						onClose={door.close}
						onSubmit={(input) => submitSettle(input, attendance)}
						onConflict={() => {
							door.close();
							settleConflict();
						}}
					/>
				) : null}
			</NoticeInDialog>
		</div>
	);
}

const initialsTones = ["teal", "violet", "blue", "amber", "magenta"] as const;

const rank = (g: GuestRow) => (g.rsvp === "confirmed" ? 0 : g.rsvp === "pending" ? 1 : 2);

const ARRIVAL_HOLD_MS = 3000;
const ARRIVAL_FADE_MS = 150;

function showArrival(row: HTMLElement | null) {
	if (!row) return undefined;
	const calm = prefersReducedMotion();
	row.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
	const held = { backgroundColor: "var(--ef-surface-2)" };
	const arrival = row.animate(
		[
			held,
			{ ...held, offset: ARRIVAL_HOLD_MS / (ARRIVAL_HOLD_MS + ARRIVAL_FADE_MS), easing: calm ? "step-end" : "ease" },
			{},
		],
		{ duration: ARRIVAL_HOLD_MS + ARRIVAL_FADE_MS },
	);
	return () => arrival.cancel();
}

function Row({
	guest: g,
	disabled,
	state,
	highlight,
	onToggle,
}: {
	guest: GuestRow;
	disabled: boolean;
	state: RowSave | undefined;
	highlight: boolean;
	onToggle: () => void;
}) {
	const here = g.presence === "attended";
	const saving = state !== undefined;
	const detail = [
		state === "unknown" ? "Not confirmed" : saving ? "Saving…" : null,
		g.person.state !== "live" ? (g.person.state === "merged" ? "Merged" : "Retired") : null,
		g.rsvp !== "pending" ? `RSVP ${RSVP_LABEL[g.rsvp]}` : null,
		g.inviter ? `invited by ${g.inviter.displayName}` : null,
	]
		.filter(Boolean)
		.join(" · ");
	return (
		<button
			type="button"
			ref={highlight ? showArrival : undefined}
			data-guest={g.id}
			aria-label={g.person.displayName}
			aria-describedby={detail ? `guest-detail-${g.id}` : undefined}
			aria-pressed={here}
			aria-busy={state === "saving" || state === "checking" || undefined}
			aria-disabled={disabled || saving || undefined}
			onClick={() => !saving && !disabled && onToggle()}
			className={cn(
				here && "bg-green-50",
				"flex min-h-14 w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors duration-150 rounded-card hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus aria-disabled:hover:bg-transparent motion-reduce:transition-none",
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"order-last grid size-8 flex-none place-items-center rounded-full transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
					here
						? "bg-green-500 text-ink-fixed shadow-[inset_0_0_0_1px_var(--ef-green-700)]"
						: "bg-surface-raised shadow-[inset_0_0_0_1.5px_var(--ef-text-3)]",
				)}
			>
				{here ? <Icon icon={Tick02Icon} size={16} /> : null}
			</span>
			<Avatar
				tone={initialsTones[g.person.displayName.charCodeAt(0) % initialsTones.length]}
				name={g.person.displayName}
				size="sm"
				decorative
			/>
			<span className="min-w-0 flex-1">
				<span className="block truncate font-medium text-ink">{g.person.displayName}</span>
				{detail ? (
					<span id={`guest-detail-${g.id}`} className="block truncate text-sm text-text-3">
						{detail}
					</span>
				) : null}
			</span>
		</button>
	);
}

type WalkInInput = { person: PickedPerson | null; name: string; email: string; phone: string };
type DoorForm = ({ kind: "walkIn"; input: WalkInInput | null } | { kind: "settle"; input: SettleInput | null }) & {
	problem?: string;
};

function WalkInDialog({
	initial,
	problem,
	exclude,
	allowNew,
	onClose,
	onSubmit,
}: {
	initial: WalkInInput | null;
	problem: string | undefined;
	exclude: string[];
	allowNew: boolean;
	onClose: () => void;
	onSubmit: (input: WalkInInput) => void;
}) {
	const initialMode = initial && !initial.person ? "new" : "existing";
	const [mode, setMode] = useState<"existing" | "new">(initialMode);
	const [input, setInput] = useState<WalkInInput>(initial ?? { person: null, name: "", email: "", phone: "" });
	const [touched, setTouched] = useState(false);
	const body = useRef<HTMLDivElement>(null);
	const nameMissing = input.name.trim() === "";
	const emailBad = input.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim());
	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent size="sm">
				<form
					noValidate
					className="contents"
					onSubmit={(e) => {
						e.preventDefault();
						setTouched(true);
						const focus = (name: string) =>
							body.current?.querySelector<HTMLElement>(`[data-field="${name}"] input`)?.focus();
						if (mode === "existing")
							return input.person ? onSubmit({ ...input, name: input.person.name }) : focus("person");
						if (nameMissing) return focus("name");
						if (emailBad) return focus("email");
						onSubmit({ ...input, person: null });
					}}
				>
					<DialogHeader icon={UserAdd01Icon} tone="green" title="Add a walk-in" />
					<DialogBody ref={body} className="flex flex-col gap-4">
						<DialogNotice />
						{allowNew ? (
							<SegmentedControl
								label="Who"
								value={mode}
								onValueChange={setMode}
								className="w-full [&>*]:flex-1 [&>*]:justify-center"
								options={[
									{ value: "existing", label: "In People" },
									{ value: "new", label: "Someone new" },
								]}
							/>
						) : null}
						<TabStack
							active={mode}
							className="gap-4"
							panels={{
								existing: (
									<div data-field="person" className="contents">
										<Field label="Person" error={touched && !input.person ? "Choose who came." : null}>
											<PersonPicker
												label="Person"
												value={input.person}
												onChange={(person) => setInput((i) => ({ ...i, person }))}
												exclude={exclude}
												autoFocus={initialMode === "existing"}
											/>
										</Field>
									</div>
								),
								...(allowNew && {
									new: (
										<>
											<div data-field="name" className="contents">
												<Field label="Name" error={touched && nameMissing ? "Enter the name people call them." : null}>
													<Input
														value={input.name}
														maxLength={255}
														autoComplete="off"
														onChange={(e) => setInput((i) => ({ ...i, name: e.target.value }))}
														autoFocus={initialMode === "new"}
													/>
												</Field>
											</div>
											<div data-field="email" className="contents">
												<Field
													label="Email"
													optional
													error={touched && emailBad ? "Enter a full email address." : null}
												>
													<Input
														type="email"
														inputMode="email"
														value={input.email}
														maxLength={320}
														autoComplete="off"
														onChange={(e) => setInput((i) => ({ ...i, email: e.target.value }))}
													/>
												</Field>
											</div>
											<Field label="Phone" optional hint="Country: United States (US).">
												<Input
													type="tel"
													value={input.phone}
													maxLength={40}
													autoComplete="off"
													onChange={(e) => setInput((i) => ({ ...i, phone: e.target.value }))}
												/>
											</Field>
											<p className="text-sm text-text-2">
												They join People as a prospect from this meeting. If they are already in People, choose In
												People.
											</p>
										</>
									),
								}),
							}}
						/>
						<InlineAlert>{problem}</InlineAlert>
					</DialogBody>
					<DialogFooter>
						<Button variant="outline" type="button" onClick={onClose}>
							Cancel
						</Button>
						<Button variant="primary" type="submit">
							Check in
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
