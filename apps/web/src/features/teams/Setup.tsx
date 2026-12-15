"use client";
import { counted, lost } from "@everyfield/contracts/common";
import type { Outcome } from "@everyfield/contracts/common";

import { ArrowLeft01Icon, CrownIcon, LayoutGridIcon } from "@hugeicons/core-free-icons";
import {
	Button,
	Checkbox,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	InlineAlert,
	Spinner,
	StatePanel,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { Icon } from "@everyfield/ui/foundations";
import { useId, useState } from "react";
import { createRead, useRead } from "../../components/read.tsx";
import { DialogNotice, SaveButton, type SaveIntent } from "../../components/save/parts.tsx";
import { importTemplates } from "./actions.ts";
import { templateCatalog } from "./fetch.ts";
import { type Catalog, type SetupForm } from "./model.ts";
import { loadProblem, failedIcon } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

type SetupInto = {
	id: string;
	name: string;
	templateKey: string | null;
	has: ReadonlySet<string>;
};

const NONE: ReadonlySet<string> = new Set();

const catalogs = createRead(() => templateCatalog(), {
	failed: (): Outcome<Catalog> | ReadFailure => lost,
	fresh: Infinity,
});

type SetupProps = {
	lane: SaveIntent<SetupForm>;
	present?: ReadonlySet<string>;
	into?: SetupInto;
	onDone: (added: { newTeams: number; newRoles: number }) => void;
};

export function SetupDialog(props: SetupProps) {
	const { lane } = props;
	const [opened, setOpened] = useState(lane.editing);
	if (lane.editing && lane.editing !== opened) setOpened(lane.editing);
	return (
		<Dialog open={lane.editing !== null} onOpenChange={(next) => !next && lane.close()}>
			<DialogContent size="md">
				{opened ? <SetupBody key={opened.opening} {...props} form={opened} /> : null}
			</DialogContent>
		</Dialog>
	);
}

function SetupBody({ lane, present = NONE, into, onDone, form }: SetupProps & { form: SetupForm }) {
	const catalogRead = useRead(catalogs);
	const catalog = catalogRead.value ?? null;
	const [f, setF] = useState<SetupForm>(form);

	const all = catalog?.status === "ok" ? catalog.value.teams : [];
	const teams = into
		? [...all.filter((t) => t.key === into.templateKey), ...all.filter((t) => t.key !== into.templateKey)].filter(
				(t) => t.roles.length > 0,
			)
		: all;
	const has = into?.has;
	const fresh = (t: (typeof teams)[number]) => t.roles.filter((r) => !has?.has(r.key)).map((r) => r.key);
	const chosen: Record<string, string[]> =
		f.chosen ??
		Object.fromEntries(
			into ? teams.filter((t) => t.key === into.templateKey && fresh(t).length).map((t) => [t.key, fresh(t)]) : [],
		);
	const picked = teams.flatMap((t) => {
		const roles = chosen[t.key];
		if (!roles || (into && roles.length === 0)) return [];
		const selection = {
			teamKey: t.key,
			roleKeys: t.roles.filter((r) => roles.includes(r.key)).map((r) => r.key),
			...(into ? { destinationTeamId: into.id } : {}),
		};
		return [{ team: t, selection }];
	});
	const selections = picked.map((p) => p.selection);
	const newTeams = into ? 0 : selections.filter((s) => !present.has(s.teamKey)).length;
	const roleCount = selections.reduce((n, s) => n + s.roleKeys.length, 0);
	const nothing = newTeams === 0 && roleCount === 0;

	const toggleTeam = (team: (typeof teams)[number], on: boolean) =>
		setF((x) => {
			const next = { ...chosen };
			if (on) next[team.key] = fresh(team);
			else delete next[team.key];
			return { ...x, chosen: next };
		});
	const toggleRole = (team: string, role: string, on: boolean) =>
		setF((x) => {
			const now = chosen[team] ?? [];
			return { ...x, chosen: { ...chosen, [team]: on ? [...now, role] : now.filter((r) => r !== role) } };
		});

	async function confirm() {
		if (catalog?.status !== "ok" || nothing) return;
		const version = catalog.value.version;
		const kept = f;
		await lane.save({
			what: into ? "The roles" : "The ministries",
			done: "added",
			form: { ...kept, chosen },
			send: (key) => importTemplates(key, version, selections),
			ok: onDone,
			refused: (code) => code === "stale_template_version" && catalogRead.retry(),
		});
	}

	return (
		<>
			<DialogHeader
				icon={LayoutGridIcon}
				title={
					f.step === "review" ? "Review what will be added" : into ? "Set up roles from templates" : "Set up ministries"
				}
				description={
					f.step === "choose"
						? into
							? `Choose the roles to add to ${into.name}. You can edit or retire them later.`
							: "Choose the ministries and roles you want. You can add more later, or create your own instead."
						: into
							? `Only these roles are added to ${into.name}. No ministry is created and nothing else changes.`
							: "Only these rows are created. Nothing else changes."
				}
			/>
			<DialogBody className="flex flex-col gap-4 pb-1">
				<DialogNotice />
				<InlineAlert>{lane.problem}</InlineAlert>
				{!into && f.step === "choose" && catalog?.status === "ok" ? (
					<p className="text-sm text-text-2">
						Responsibilities are listed here to read. Setup does not add them. Choose them afterwards on the
						Responsibilities tab of each ministry.
					</p>
				) : null}
				{catalog === null ? (
					<p role="status" className="flex items-center gap-2 py-6 text-sm text-text-3">
						<Spinner size={16} /> Loading the templates…
					</p>
				) : catalog.status !== "ok" ? (
					<StatePanel tone="error" title="The templates did not load" icon={failedIcon(catalog)} headingLevel="h3">
						{loadProblem(catalog, "Nothing was changed. Close this and try again in a moment.")}
					</StatePanel>
				) : f.step === "choose" ? (
					<ul className="flex flex-col divide-y divide-line">
						{teams.map((t) => {
							const roles = chosen[t.key];
							const on = roles !== undefined;
							const here = !into && present.has(t.key);
							const left = fresh(t).length;
							return (
								<li key={t.key} className="py-1">
									<div className="flex items-center justify-between gap-3">
										<Checkbox
											checked={on}
											disabled={!!into && left === 0}
											onCheckedChange={(v) => toggleTeam(t, v === true)}
											label={into && t.key === into.templateKey ? `${t.name} (this ministry's template)` : t.name}
											description={
												into
													? left === 0
														? "This ministry has all of its roles."
														: `${counted(left, "role")} to add`
													: t.roles.length === 0
														? "No starter role. Add your own roles later."
														: counted(t.roles.length, "starter role")
											}
										/>
										{here ? (
											<StatusBadge status="measured" size="sm">
												Already set up
											</StatusBadge>
										) : null}
									</div>
									{roles !== undefined && t.roles.length ? (
										<fieldset className="mb-2 ml-8 flex flex-col">
											<legend className="sr-only">Roles for {t.name}</legend>
											{t.roles.map((r) => {
												const have = !!has?.has(r.key);
												return (
													<div key={r.key} className="flex items-center justify-between gap-3">
														<Checkbox
															checked={have || roles.includes(r.key)}
															disabled={have}
															onCheckedChange={(v) => toggleRole(t.key, r.key, v === true)}
															label={
																<span className="flex items-center gap-1.5">
																	{r.name}
																	{r.leadership ? (
																		<>
																			<Icon icon={CrownIcon} size={16} className="text-amber-600" />
																			<span className="sr-only">, leadership role</span>
																		</>
																	) : null}
																</span>
															}
														/>
														{have ? (
															<StatusBadge status="measured" size="sm">
																Already here
															</StatusBadge>
														) : null}
													</div>
												);
											})}
										</fieldset>
									) : null}
									{into ? null : <TemplateResponsibilities team={t} />}
								</li>
							);
						})}
					</ul>
				) : (
					<ul className="flex flex-col gap-3">
						{picked.map(({ team: t, selection: s }) => {
							const here = !into && present.has(s.teamKey);
							return (
								<li key={s.teamKey} className="rounded-card bg-surface-2 px-4 py-3">
									<p className="font-medium text-ink">
										{into
											? `Adds ${counted(s.roleKeys.length, "role")} to ${into.name}`
											: here
												? `Adds to your ${t.name} ministry`
												: `New ministry: ${t.name}`}
									</p>
									<p className="mt-0.5 text-sm text-text-2">
										{s.roleKeys.length === 0
											? "No roles."
											: `Roles: ${t.roles
													.filter((r) => s.roleKeys.includes(r.key))
													.map((r) => r.name)
													.join(", ")}${here ? ". A role it already has is skipped." : ""}`}
									</p>
								</li>
							);
						})}
					</ul>
				)}
			</DialogBody>
			<DialogFooter>
				{f.step === "review" ? (
					<Button
						variant="secondary"
						icon={ArrowLeft01Icon}
						onClick={() => setF((x) => ({ ...x, chosen, step: "choose" }))}
					>
						Back
					</Button>
				) : (
					<Button variant="secondary" onClick={lane.close}>
						Cancel
					</Button>
				)}
				{f.step === "choose" ? (
					<Button variant="primary" disabled={nothing} onClick={() => setF((x) => ({ ...x, chosen, step: "review" }))}>
						Review
					</Button>
				) : (
					<form
						className="contents"
						onSubmit={(e) => {
							e.preventDefault();
							void confirm();
						}}
					>
						<SaveButton wait={lane.wait} saving={lane.saving}>
							{newTeams > 0
								? `Add ${counted(newTeams, "ministry", "ministries")}`
								: `Add ${counted(roleCount, "role")}`}
						</SaveButton>
					</form>
				)}
			</DialogFooter>
		</>
	);
}

function TemplateResponsibilities({ team }: { team: Catalog["teams"][number] }) {
	const titleId = useId();
	if (team.responsibilities.length === 0)
		return (
			<p className="mb-3 ml-8 text-sm text-text-3">
				The Playbook lists no responsibilities for {team.name}. Add your own later.
			</p>
		);
	return (
		<div className="mb-3 ml-8 text-sm">
			<p id={titleId} className="text-text-3">
				<span className="sr-only">{team.name} </span>Responsibilities
			</p>
			<ul aria-labelledby={titleId} className="list-disc pl-4 text-text-2 sm:columns-2 sm:gap-6">
				{team.responsibilities.map((line) => (
					<li key={line} className="break-inside-avoid wrap-anywhere">
						{line}
					</li>
				))}
			</ul>
		</div>
	);
}
