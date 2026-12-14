"use client";

import { PhoneReminders } from "./PhoneReminders";
import { Button, SegmentedControl, Skeleton, Spinner, Switch } from "@everyfield/ui/controls";
import { LoadableView } from "@everyfield/ui/display";
import { useState } from "react";
import { OwnEmail } from "../../communication/OwnEmail.tsx";
import { preferenceRows } from "../model";
import type { NotificationChoice, NotificationPatch, SectionResult } from "../port";
import { newRequestKey } from "../port";
import { OFFLINE_REFERENCE, refusalOf, type Refusal } from "../save";
import { AutoSaveFooter, SectionBody } from "../SectionParts";
import { SaveError } from "../SaveError";
import { useSection, useSettings } from "../store";

type Notifications = Extract<SectionResult, { section: "notifications" }>;

export function NotificationsSection() {
	const { viewer } = useSettings();
	const { state, replace, reload } = useSection({ section: "notifications" });
	return (
		<>
			<LoadableView
				state={state}
				empty={{ title: "" }}
				loadingLabel="Loading notification choices"
				skeleton={
					<SectionBody>
						<div className="flex flex-col gap-4 pt-4">
							{[0, 1, 2, 3, 4].map((i) => (
								<Skeleton key={i} shape="line" height={36} />
							))}
						</div>
					</SectionBody>
				}
			>
				{(section) => <Preferences section={section} replace={replace} reload={reload} />}
			</LoadableView>
			<AutoSaveFooter standalone={viewer.context !== "plant"} />
		</>
	);
}

const pairKey = (c: { category: string; channel: string }) => `${c.category}:${c.channel}`;

function Preferences({
	section,
	replace,
	reload,
}: {
	section: Notifications;
	replace: (value: SectionResult) => void;
	reload: () => void;
}) {
	const { port, viewer } = useSettings();
	const [pending, setPending] = useState<{ key: string; enabled?: boolean; cadence?: string } | null>(null);
	const [refusal, setRefusal] = useState<{ key: string; refusal: Refusal } | null>(null);
	const values = section.values;
	const rows = preferenceRows(values.choices);
	const due = rows.find((row) => row.category === "task_due")?.inApp;

	const save = async (key: string, patch: NotificationPatch, optimistic: { enabled?: boolean; cadence?: string }) => {
		if (pending) return;
		setPending({ key, ...optimistic });
		setRefusal(null);
		try {
			const reply = await port.saveSection({
				requestKey: newRequestKey("notifications"),
				expectedRevision: section.revision,
				input: { section: "notifications", patch },
			});
			if (reply.status === "ok") replace(reply.value.current);
			else setRefusal({ key, refusal: refusalOf(reply.error) });
		} catch {
			setRefusal({
				key,
				refusal: { message: "Your change was not saved. Try again.", reference: OFFLINE_REFERENCE, code: "temporary" },
			});
		} finally {
			setPending(null);
		}
	};

	const toggle = (choice: NotificationChoice) => (enabled: boolean) =>
		save(pairKey(choice), { kind: "channel", choice: { ...choice, enabled } as NotificationChoice }, { enabled });

	const shown = (choice: NotificationChoice) =>
		pending?.key === pairKey(choice) && pending.enabled !== undefined ? pending.enabled : choice.enabled;

	const cell = (choice: NotificationChoice | undefined, label: string, channel: string) =>
		choice ? (
			<span className="relative inline-flex">
				<Switch
					checked={shown(choice)}
					onCheckedChange={toggle(choice)}
					disabled={pending !== null && pending.key !== pairKey(choice)}
					aria-label={`${label}, ${channel}`}
					aria-busy={pending?.key === pairKey(choice) || undefined}
				/>
				<span className="absolute top-1/2 left-full ml-1 -translate-y-1/2">
					{pending?.key === pairKey(choice) ? (
						<>
							<Spinner size={14} className="text-text-3" />
							<span className="sr-only" role="status">
								Saving
							</span>
						</>
					) : null}
				</span>
			</span>
		) : (
			<span className="text-text-3">
				<span aria-hidden="true">–</span>
				<span className="sr-only">Not sent by {channel}</span>
			</span>
		);

	const cadence = (kind: "planter_cadence" | "oversight_cadence", value: "daily" | "weekly", label: string) => (
		<div className="mt-2">
			<SegmentedControl
				size="sm"
				label={`${label} frequency`}
				value={pending?.key === kind && pending.cadence ? (pending.cadence as "daily" | "weekly") : value}
				onValueChange={(next) => save(kind, { kind, cadence: next }, { cadence: next })}
				options={[
					{ value: "daily", label: "Daily" },
					{ value: "weekly", label: "Weekly" },
				]}
			/>
		</div>
	);

	return (
		<div className="min-h-0 flex-1 overflow-y-auto app-md:flex app-md:flex-col">
			<SectionBody className="overflow-visible pb-0 app-md:min-h-48 app-md:overflow-y-auto">
				<div aria-live="polite" className="empty:sr-only">
					{refusal ? (
						<SaveError
							message={refusal.refusal.message}
							reference={refusal.refusal.reference}
							action={
								refusal.refusal.code === "conflict" || refusal.refusal.code === "unknown" ? (
									<Button
										size="sm"
										variant="secondary"
										onClick={() => {
											setRefusal(null);
											reload();
										}}
									>
										Load latest
									</Button>
								) : undefined
							}
						/>
					) : null}
				</div>
				{rows.length === 0 ? (
					<p className="py-6 text-text-2">Nothing here sends you notifications yet.</p>
				) : (
					<table className="w-full border-collapse">
						<caption className="sr-only">Notifications by category and channel</caption>
						<thead>
							<tr className="text-sm leading-[1.45] text-text-3">
								<th scope="col" className="px-2 pb-2.5 text-left font-medium max-app-sm:px-1">
									What
								</th>
								<th
									scope="col"
									className="w-[110px] px-2 pb-2.5 text-center font-medium max-app-sm:w-20 max-app-sm:px-0"
								>
									In Everyfield
								</th>
								<th
									scope="col"
									className="w-[110px] px-2 pb-2.5 text-center font-medium max-app-sm:w-20 max-app-sm:px-0"
								>
									Email
								</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => (
								<tr key={row.category}>
									<th
										scope="row"
										className="border-t border-line px-2 py-3 text-left font-normal max-app-sm:px-1 max-app-sm:py-1.5"
									>
										<span className="block font-medium text-ink">{row.label}</span>
										<span className="block text-sm leading-[1.45] text-text-3">{row.description}</span>
										{row.category === "planter_digest" && values.planterCadence
											? cadence("planter_cadence", values.planterCadence, row.label)
											: null}
										{row.category === "oversight_digest" && values.oversightCadence
											? cadence("oversight_cadence", values.oversightCadence, row.label)
											: null}
									</th>
									<td className="border-t border-line px-2 py-3 text-center max-app-sm:py-2">
										{cell(row.inApp, row.label, "in Everyfield")}
									</td>
									<td className="border-t border-line px-2 py-3 text-center max-app-sm:py-2">
										{cell(row.email, row.label, "email")}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
				{viewer.context === "plant" && viewer.role === "owner" && due ? (
					<PhoneReminders account={viewer.accountId} due={shown(due)} />
				) : null}
			</SectionBody>
			<div className="shrink-0 px-8 pt-6 pb-4 empty:hidden max-app-sm:px-5">
				<OwnEmail settings />
			</div>
		</div>
	);
}
