"use client";
import { counted, dayText, lost } from "@everyfield/contracts/common";
import type { Outcome } from "@everyfield/contracts/common";

import {
	Add01Icon,
	Archive02Icon,
	ArchiveArrowUpIcon,
	CrownIcon,
	Edit02Icon,
	LayoutGridIcon,
	MoreHorizontalIcon,
	UserAdd01Icon,
	UserGroupIcon,
	UserRemove01Icon,
	Delete02Icon,
	Undo02Icon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	ConfirmDialog,
	EmptyState,
	IconButton,
	IntentLink,
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuTrigger,
	PageHeader,
	Spinner,
	StatePanel,
	Tab,
	Tabs,
	TabsList,
	TabsPanel,
	toast,
} from "@everyfield/ui/controls";
import { Avatar, StatusBadge } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { localToday } from "../../components/clock.ts";
import { useAddress, writeAddress } from "../../components/location.ts";
import { createRead, useRead } from "../../components/read.tsx";
import { NoticeInDialog, SaveNotice, useSaveIntent } from "../../components/save/parts.tsx";
import {
	appointLeader,
	assignRole,
	changeTeam,
	createRole,
	editRole,
	endMembership,
	reactivateMembership,
	retireRole,
} from "./actions.ts";
import { reloadTeam, teamHistory } from "./fetch.ts";
import {
	LEADER_ICON,
	optional,
	PersonDialog,
	RoleDialog,
	roleForm,
	TeamDialog,
	type PersonForm,
	type RoleForm,
	type TeamForm,
} from "./dialogs.tsx";
import { trainingRate, progressFor } from "./training/progress.ts";
import { TrainingTab, trainings } from "./training/TrainingTab.tsx";
import {
	asPersonId,
	asRecordId,
	asRevision,
	playbookLabel,
	iconKey,
	newSetup,
	people,
	planTeamEdit,
	problemText,
	responsibilityPagination,
	type TeamPast,
	type Member,
	type Role,
	type SetupForm,
} from "./model.ts";
import { DocumentsCard } from "./DocumentsCard.tsx";
import { MeetingsCard, PlanTeamMeeting } from "./MeetingsCard.tsx";
import { ChartTree } from "./OrgChart.tsx";
import { Ring, percent, TeamBadge, TeamIcon } from "./parts.tsx";
import { SetupDialog } from "./Setup.tsx";
import { apply, type Change } from "./page-state.ts";
import { ResponsibilitiesPanel, pages } from "./responsibilities/Responsibilities.tsx";
import type { TeamView } from "./server.ts";
import type { ReadFailure } from "../../components/get-reads.ts";
import { HistoryList, PastAssignments, TrainingChanges } from "./History.tsx";

type Picked = NonNullable<PersonForm["person"]>;
const onlyOpenRole = (open: readonly { id: string }[]) => {
	const [only] = open;
	return only !== undefined && open.length === 1 ? only.id : null;
};
const earliest = (days: readonly string[]) => {
	const [first] = [...days].sort();
	if (first === undefined) throw new Error("A member serves in no role");
	return first;
};

const histories = createRead(({ teamId }: { teamId: string; revision: string }) => teamHistory(teamId), {
	failed: (): Outcome<TeamPast> | ReadFailure => lost,
});

const TABS = ["roles", "responsibilities", "training", "meetings", "chart", "people", "history"] as const;
const tabOf = (value: string | null) => TABS.find((tab) => tab === value) ?? "roles";

type Confirm =
	| { kind: "archive" }
	| { kind: "retire"; role: Role }
	| { kind: "leave"; personId: string; name: string; roles: string[] };
type PersonFlow = { kind: "leader" } | { kind: "member"; role: Role | null };

export function TeamScreen({ data: loaded }: { data: TeamView }) {
	const router = useRouter();
	const [local, setLocal] = useState<{ from: TeamView; value: TeamView } | null>(null);
	const data = local?.from === loaded ? local.value : loaded;
	const setData = (change: (d: TeamView) => TeamView) =>
		setLocal((last) => ({ from: loaded, value: change(last?.from === loaded ? last.value : loaded) }));
	const [, startTransition] = useTransition();
	const [view, project] = useOptimistic(data, apply);
	const teamLane = useSaveIntent<TeamForm>({ explain: problemText });
	const roleLane = useSaveIntent<RoleForm>({ explain: problemText });
	const peopleLane = useSaveIntent<PersonForm>({ explain: problemText });
	const templatesLane = useSaveIntent<SetupForm>({ explain: problemText });
	const [flow, setFlow] = useState<PersonFlow | null>(null);
	const [confirm, setConfirm] = useState<Confirm | null>(null);
	const { pathname, params } = useAddress();
	const tab = tabOf(params.get("tab"));
	const chooseTab = (next: string) =>
		writeAddress(next === "roles" ? pathname : `${pathname}?tab=${tabOf(next)}`, { replace: true });

	const t = view.team;
	const can = data.canChange && !t.archived;
	const roles = view.roles?.filter((r) => !r.retired) ?? null;
	const retired = view.roles?.filter((r) => r.retired).length ?? 0;
	const open = roles?.filter((r) => !r.occupantPersonId) ?? [];
	const crew = view.members ? people(view.members) : null;

	const stale = () =>
		reloadTeam(t.id).then(
			(r) => {
				if (r.status !== "ok") return;
				const fresh = r.value;
				if (fresh) setData(() => fresh);
				else router.push("/ministries");
			},
			() => {},
		);
	function save<F extends { problem?: string }, T>(
		lane: ReturnType<typeof useSaveIntent<F>>,
		spec: {
			what: string;
			done?: string;
			form?: F;
			change: Change;
			send: (key: string) => Promise<Outcome<T>>;
			confirm: (result: T) => Change;
			ok?: (result: T) => void;
		},
	) {
		if (lane.wait) return;
		startTransition(async () => {
			project(spec.change);
			await lane.save({
				what: spec.what,
				done: spec.done,
				form: spec.form,
				send: spec.send,
				ok: (result) => {
					startTransition(() => setData((d) => apply(d, spec.confirm(result))));
					spec.ok?.(result);
				},
				refused: (code) => {
					if (code === "conflict") void stale();
				},
			});
		});
	}

	const teamForm = (team: TeamView["team"]): TeamForm => ({
		mode: "edit",
		name: team.name,
		description: team.description ?? "",
		icon: iconKey(team),
		state: team.state,
		reason: "",
	});
	function saveTeam(form: TeamForm) {
		const patch = {
			name: form.name.trim(),
			description: optional(form.description),
			icon: form.icon,
			state: form.state,
			reason: form.reason,
		};
		const plan = planTeamEdit(teamForm(data.team), form);
		if (plan !== "send") {
			teamLane.close();
			if (plan === "close-and-say") toast({ tone: "info", message: "Nothing changed, so nothing was saved." });
			return;
		}
		save(teamLane, {
			what: "The ministry",
			form,
			change: {
				kind: "team",
				patch: { name: patch.name, description: patch.description, icon: patch.icon, state: patch.state },
			},
			send: (key) => changeTeam("edit", key, t.revision, t.id, patch),
			confirm: (r) => ({ kind: "team", patch: r.team }),
			ok: () => toast({ tone: "success", message: "The ministry is saved." }),
		});
	}
	function archive(to: boolean) {
		save(teamLane, {
			what: "The ministry",
			done: to ? "archived" : "restored",
			change: { kind: "team", patch: { archived: to } },
			send: (key) => changeTeam(to ? "archive" : "restore", key, t.revision, t.id),
			confirm: (r) => ({ kind: "team", patch: r.team }),
			ok: () => toast({ tone: "success", message: to ? `${t.name} is archived.` : `${t.name} is restored.` }),
		});
	}
	function appoint(form: PersonForm, person: Picked) {
		save(peopleLane, {
			what: "The leader",
			done: "appointed",
			form,
			change: {
				kind: "team",
				patch: { leaderPersonId: asPersonId(person.id), leaderName: person.name, leaderSource: "explicit" },
			},
			send: (key) => appointLeader(key, t.revision, t.id, person.id),
			confirm: (r) => ({ kind: "team", patch: { ...r.team, leaderName: person.name } }),
			ok: () => toast({ tone: "success", message: `${person.name} now leads ${t.name}.` }),
		});
	}

	const openRole = data.roles?.find((r) => r.id === roleLane.editing?.roleId);
	function saveRole(form: RoleForm) {
		const responsibility = form.responsibility === "none" ? null : form.responsibility;
		const facts = {
			name: form.name.trim(),
			description: optional(form.description),
			leadership: form.leadership,
			timeCommitment: optional(form.timeCommitment),
			desiredSkills: optional(form.desiredSkills),
			...(responsibility === "prayer" ? {} : { responsibilityKey: responsibility }),
		};
		const before = roles?.find((r) => r.id === form.roleId);
		const shown: Role = {
			id: asRecordId(form.roleId ?? `pending-${crypto.randomUUID()}`),
			teamId: t.id,
			revision: asRevision(form.revision || "0"),
			templateKey: before?.templateKey ?? null,
			retired: false,
			responsibilityKey: responsibility,
			occupantPersonId: before?.occupantPersonId ?? null,
			occupantName: before?.occupantName ?? null,
			...facts,
		};
		save(roleLane, {
			what: `The role ${facts.name}`,
			done: form.roleId ? "saved" : "added",
			form,
			change: { kind: "role", role: shown, today: localToday() },
			send: (key) => (form.roleId ? editRole(key, form.revision, form.roleId, facts) : createRole(key, t.id, facts)),
			confirm: (r) => ({ kind: "role", role: r.role, today: localToday() }),
		});
	}
	function retire(role: Role) {
		save(roleLane, {
			what: `The role ${role.name}`,
			done: "retired",
			change: { kind: "role", role: { ...role, retired: true }, today: localToday() },
			send: (key) => retireRole(key, role.revision, role.id),
			confirm: (r) => ({ kind: "role", role: r.role, today: localToday() }),
			ok: () => toast({ tone: "success", message: `${role.name} is retired. Its history stays.` }),
		});
	}
	function fill(form: PersonForm, person: Picked) {
		const role = roles?.find((r) => r.id === form.roleId);
		if (!role) return;
		save(peopleLane, {
			what: `${person.name} in ${role.name}`,
			done: "added",
			form,
			change: { kind: "fill", role, person, today: localToday(), derive: true },
			send: (key) => assignRole(key, role.revision, t.id, role.id, person.id),
			confirm: () => ({ kind: "fill", role, person, today: localToday(), derive: true }),
			ok: (result) => {
				toast(
					result.warning === "overload"
						? {
								tone: "info",
								message: `${person.name} now serves on ${result.teamCount} ministries. That is allowed; check they have the time.`,
							}
						: { tone: "success", message: `${person.name} is in ${role.name}.` },
				);
			},
		});
	}
	function leave(personId: string, name: string) {
		save(peopleLane, {
			what: `${name}'s place on ${t.name}`,
			done: "ended",
			change: { kind: "leave", personId, today: localToday() },
			send: (key) => endMembership(key, t.revision, t.id, personId),
			confirm: () => ({ kind: "leave", personId, today: localToday() }),
			ok: () => toast({ tone: "success", message: `${name} is no longer on ${t.name}. Their history stays.` }),
		});
	}
	function rejoin(m: Member) {
		const role = roles?.find((r) => r.id === m.roleId);
		if (!role) return;
		save(peopleLane, {
			what: `${m.name} in ${role.name}`,
			done: "added",
			change: { kind: "fill", role, person: { id: m.personId, name: m.name }, today: localToday(), derive: false },
			send: (key) => reactivateMembership(key, role.revision, role.id, m.personId),
			confirm: () => ({
				kind: "fill",
				role,
				person: { id: m.personId, name: m.name },
				today: localToday(),
				derive: false,
			}),
			ok: () => toast({ tone: "success", message: `${m.name} is back in ${role.name}.` }),
		});
	}

	function addedFromTemplates(added: { newRoles: number }) {
		toast({
			tone: "success",
			message: added.newRoles
				? `Added ${counted(added.newRoles, "role")} to ${t.name}.`
				: "Everything you chose was already here. Nothing was added.",
		});
		void stale();
	}
	const addRole = {
		admin: data.admin,
		disabled: roleLane.wait !== null || templatesLane.wait !== null,
		onBlank: () => roleLane.open(roleForm(null)),
		onTemplates: () => templatesLane.open(newSetup()),
	};

	const training = useRead(trainings, t.id).value;
	const { programs: allPrograms, remaining } =
		training?.status === "ok" ? training.value : { programs: [], remaining: [] };
	const programs = allPrograms.filter((p) => p.required);
	const personProgress = (personId: string) => progressFor(programs, personId, remaining);
	const responsibilities = useRead(pages, t.id, 1).value;
	const tasks = responsibilities?.status === "ok" ? responsibilities.value.items : undefined;
	const leaderNote =
		t.leaderSource === "role_derived"
			? "From a leadership role"
			: t.leaderSource === "explicit"
				? "Appointed"
				: t.leaderSource === "legacy"
					? "From an earlier record"
					: null;

	const admin = data.admin && can;
	const actions = can ? (
		<span className="flex flex-wrap items-center gap-2.5">
			{admin ? <PlanTeamMeeting team={{ id: t.id, name: t.name }} /> : null}
			{open.length ? (
				<Button
					variant="primary"
					icon={UserAdd01Icon}
					onClick={() => setFlow({ kind: "member", role: null })}
					disabled={peopleLane.wait !== null}
				>
					Add member
				</Button>
			) : (
				<AddRole {...addRole} variant="primary">
					Add role
				</AddRole>
			)}
			{admin ? (
				<Menu>
					<MenuTrigger asChild>
						<IconButton
							className="app-md:absolute app-md:top-0 app-md:right-0"
							size="sm"
							icon={MoreHorizontalIcon}
							label="More actions"
						/>
					</MenuTrigger>
					<MenuContent align="end">
						<MenuItem
							icon={LEADER_ICON}
							disabled={peopleLane.wait !== null}
							onSelect={() => setFlow({ kind: "leader" })}
						>
							{t.leaderPersonId ? "Change leader" : "Appoint leader"}
						</MenuItem>
						<MenuItem icon={Edit02Icon} onSelect={() => teamLane.open(teamForm(t))}>
							Edit details
						</MenuItem>
						<MenuSeparator />
						<MenuItem icon={Archive02Icon} danger onSelect={() => setConfirm({ kind: "archive" })}>
							Archive ministry
						</MenuItem>
					</MenuContent>
				</Menu>
			) : null}
		</span>
	) : null;

	return (
		<>
			<PageHeader
				className="relative mb-5 app-md:[&>div:nth-child(2)]:mb-3.5 [&>div:last-child:not(:first-child)]:flex-none max-app-md:[&>div:last-child]:flex-initial"
				breadcrumb={[{ label: "Ministries", href: "/ministries" }, { label: short(t.name) }]}
				title={
					<span className="relative flex items-center gap-3 app-sm:pl-20">
						<span aria-hidden="true" className="flex-none app-sm:absolute app-sm:left-0 app-sm:top-1">
							<TeamIcon team={t} size={64} />
						</span>
						<span className="min-w-0 wrap-anywhere">{t.name}</span>
						<TeamBadge team={t} size="md" />
					</span>
				}
				subtitle={
					<span className="flex flex-wrap items-center gap-x-1 gap-y-1.5 app-sm:ml-20">
						<span>
							{t.leaderName ?? "Leader needed"}
							{leaderNote ? " · " + leaderNote : ""}
						</span>
						{t.description ? <span>{t.description}</span> : null}
					</span>
				}
				actions={actions}
			/>
			{t.archived ? (
				<Card variant="callout" tone="ink" className="mb-5 flex-row flex-wrap items-center justify-between gap-3">
					<p className="text-md text-text-2">
						<b className="font-semibold text-ink">This ministry is archived.</b> It is out of lists, counts and the
						organization view. Its roles, people and history stay as they were.
					</p>
					{data.admin ? (
						<Button
							variant="secondary"
							size="sm"
							icon={ArchiveArrowUpIcon}
							onClick={() => archive(false)}
							disabled={teamLane.wait !== null}
						>
							Restore
						</Button>
					) : null}
				</Card>
			) : null}
			<SaveNotice {...teamLane.noticeProps} dialogOpen={teamLane.editing !== null} />
			<SaveNotice {...roleLane.noticeProps} dialogOpen={roleLane.editing !== null} />
			<SaveNotice {...peopleLane.noticeProps} dialogOpen={flow !== null} />
			<SaveNotice {...templatesLane.noticeProps} dialogOpen={templatesLane.editing !== null} />

			<Tabs value={tab} onValueChange={chooseTab} className="min-w-0">
				<TabsList aria-label="Ministry" className="mb-px [&_button]:leading-[1.45]">
					<Tab value="roles" count={roles?.length}>
						Roles
					</Tab>
					<Tab value="responsibilities" count={responsibilityPagination(1, tasks?.length).total}>
						Responsibilities
					</Tab>
					<Tab value="training">Training</Tab>
					<Tab value="meetings">Meetings</Tab>
					<Tab value="chart">Org chart</Tab>
					<Tab value="people" count={crew?.length}>
						People
					</Tab>
					<Tab value="history">History</Tab>
				</TabsList>
				<TabsPanel value="roles">
					<div className="grid grid-cols-[minmax(0,1.9fr)_minmax(280px,1fr)] items-start gap-5 max-app-lg:grid-cols-1">
						<div className="grid min-w-0 grid-cols-1 gap-5">
							<RolesCard
								personProgress={personProgress}
								roles={roles}
								retired={retired}
								can={can}
								busy={roleLane.wait !== null || peopleLane.wait !== null}
								addRole={addRole}
								onEdit={(r) => roleLane.open(roleForm(r))}
								onFill={(r) => setFlow({ kind: "member", role: r })}
								onRetire={(r) => setConfirm({ kind: "retire", role: r })}
								onLeave={(r) =>
									r.occupantPersonId &&
									setConfirm({
										kind: "leave",
										personId: r.occupantPersonId,
										name: r.occupantName ?? "This person",
										roles: roles?.filter((x) => x.occupantPersonId === r.occupantPersonId).map((x) => x.name) ?? [],
									})
								}
							/>
							<Card>
								<CardHeader>
									<CardHeading>
										<CardTitle>Training</CardTitle>
										<CardDescription>Required programs for this team</CardDescription>
									</CardHeading>
								</CardHeader>
								<div className="overflow-x-auto">
									<table className="w-full text-left text-sm">
										<thead>
											<tr>
												<th className="py-2">Member</th>
												{programs.map((p) => (
													<th key={p.id}>{p.name}</th>
												))}
												<th>Progress</th>
											</tr>
										</thead>
										<tbody>
											{crew?.map((person) => {
												const progress = personProgress(person.personId);
												return (
													<tr className="border-t border-line" key={person.personId}>
														<td className="flex items-center gap-3 py-3">
															<Avatar size="xs" name={person.name} decorative />
															{person.name}
														</td>
														{programs.map((p) => (
															<td key={p.id}>
																{p.countsKnown && p.assignedIds.includes(person.personId)
																	? p.completedIds?.includes(person.personId)
																		? "Done"
																		: "Not started"
																	: "N/A"}
															</td>
														))}
														<td>{progress ? progress.done + " of " + progress.total : "N/A"}</td>
													</tr>
												);
											})}
										</tbody>
									</table>
								</div>
							</Card>
						</div>
						<aside className="grid min-w-0 grid-cols-1 gap-5">
							<Health
								roles={roles ?? []}
								rate={trainingRate(programs, remaining)}
								meetings={data.meetings}
								now={data.now}
							/>
							<Card>
								<CardTitle size="sm">Responsibilities</CardTitle>
								{tasks?.map((task) => (
									<p key={task.id} className={cn("mt-3 text-sm wrap-anywhere", task.completedOn && "line-through")}>
										{task.text}
									</p>
								))}
							</Card>
							<DocumentsCard documents={data.documents} />
						</aside>
					</div>
				</TabsPanel>
				<TabsPanel value="responsibilities">
					<ResponsibilitiesPanel
						teamId={t.id}
						teamRevision={t.revision}
						archived={t.archived}
						canChange={can}
						canOffer={admin}
						onTeamRevision={(revision) =>
							setData((d) => apply(d, { kind: "team", patch: { revision: asRevision(revision) } }))
						}
					/>
				</TabsPanel>
				<TabsPanel value="people">
					<PeopleCard
						archived={t.archived}
						crew={crew}
						past={view.past}
						roles={roles ?? []}
						can={can}
						busy={peopleLane.wait !== null}
						onLeave={(p) =>
							setConfirm({ kind: "leave", personId: p.personId, name: p.name, roles: p.roles.map((r) => r.roleName) })
						}
						onRejoin={rejoin}
					/>
				</TabsPanel>
				<TabsPanel value="training">
					<TrainingTab
						teamId={t.id}
						teamName={t.name}
						people={(crew ?? []).map((person) => ({ id: person.personId, name: person.name }))}
						canChange={can}
						admin={data.admin}
					/>
				</TabsPanel>
				<TabsPanel value="history">
					<HistoryCard
						teamId={t.id}
						revision={[
							t.revision,
							...(data.roles ?? []).map((r) => `${r.id}.${r.revision}.${r.occupantPersonId ?? ""}`),
						].join(":")}
					/>
				</TabsPanel>
				<TabsPanel value="meetings">
					<MeetingsCard
						team={{ id: t.id, name: t.name }}
						meetings={data.meetings}
						now={data.now}
						canPlan={data.admin && !t.archived}
					/>
				</TabsPanel>
				<TabsPanel value="chart">
					<Card>
						<CardHeader>
							<CardHeading>
								<CardTitle size="sm">In the organization</CardTitle>
								<CardDescription>Not a reporting line</CardDescription>
							</CardHeading>
						</CardHeader>
						<div className="[&_a]:w-full">
							<ChartTree nodes={view.nodes.filter((n) => !n.archived || n.id === t.id)} focus={t.id} />
						</div>
						<IntentLink
							href="/ministries?view=chart"
							className="mt-4 self-start text-sm font-medium text-ink underline underline-offset-4 hover:no-underline"
						>
							See the whole organization
						</IntentLink>
					</Card>
				</TabsPanel>
			</Tabs>
			<NoticeInDialog {...teamLane.noticeProps}>
				{teamLane.editing ? (
					<TeamDialog
						form={teamLane.editing}
						latest={teamForm(data.team)}
						problem={teamLane.problem}
						wait={teamLane.wait}
						onClose={teamLane.close}
						onSubmit={saveTeam}
					/>
				) : null}
			</NoticeInDialog>
			<NoticeInDialog {...roleLane.noticeProps}>
				{roleLane.editing ? (
					<RoleDialog
						form={roleLane.editing}
						latest={openRole ? roleForm(openRole) : undefined}
						problem={roleLane.problem}
						wait={roleLane.wait}
						onClose={roleLane.close}
						onSubmit={saveRole}
					/>
				) : null}
			</NoticeInDialog>
			<NoticeInDialog {...peopleLane.noticeProps}>
				{flow || peopleLane.editing ? (
					<PersonFlowDialog
						flow={flow ?? (peopleLane.editing?.roleId === null ? { kind: "leader" } : { kind: "member", role: null })}
						form={
							peopleLane.editing ?? {
								person: null,
								roleId: flow?.kind === "member" ? (flow.role?.id ?? onlyOpenRole(open)) : null,
							}
						}
						open={open}
						teamName={t.name}
						exclude={
							flow?.kind === "member"
								? (crew?.map((p) => p.personId) ?? [])
								: t.leaderPersonId
									? [t.leaderPersonId]
									: []
						}
						problem={peopleLane.problem}
						wait={peopleLane.wait}
						onClose={() => {
							setFlow(null);
							peopleLane.close();
						}}
						onSubmit={(form, kind, person) => {
							setFlow(null);
							if (kind === "leader") appoint(form, person);
							else fill(form, person);
						}}
					/>
				) : null}
			</NoticeInDialog>
			{data.admin && can ? (
				<NoticeInDialog {...templatesLane.noticeProps}>
					<SetupDialog
						lane={templatesLane}
						into={{
							id: t.id,
							name: t.name,
							templateKey: t.templateKey,
							has: new Set((view.roles ?? []).flatMap((r) => (r.templateKey ? [r.templateKey] : []))),
						}}
						onDone={addedFromTemplates}
					/>
				</NoticeInDialog>
			) : null}
			<ConfirmDialog
				layout="consequences"
				open={confirm !== null}
				onOpenChange={(next) => !next && setConfirm(null)}
				tone="danger"
				{...confirmCopy(confirm, t.name)}
				onConfirm={() => {
					const c = confirm;
					setConfirm(null);
					if (c?.kind === "archive") archive(true);
					if (c?.kind === "retire") retire(c.role);
					if (c?.kind === "leave") leave(c.personId, c.name);
				}}
			/>
		</>
	);
}

const short = (name: string) => (name.length > 48 ? `${name.slice(0, 47)}…` : name);

function confirmCopy(
	c: Confirm | null,
	team: string,
): { title: string; description?: string; consequences?: string[]; confirmLabel: string } {
	switch (c?.kind) {
		case "archive":
			return {
				title: `Archive ${team}?`,
				consequences: [
					"It leaves the ministries list, staffing counts and the organization view.",
					"Its roles, people, meetings, training and history stay. You can restore it later.",
					"Follow-ups and duties people already have stay with them.",
				],
				confirmLabel: "Archive ministry",
			};
		case "retire":
			return {
				title: `Retire the role ${c.role.name}?`,
				consequences: [
					c.role.occupantName
						? `${c.role.occupantName} stops holding this role today. Their stage, commitments and training do not change.`
						: "No one holds this role now.",
					"The role leaves the ministry. Its past holders stay in the history.",
				],
				confirmLabel: "Retire role",
			};
		case "leave":
			return {
				title: `Remove ${c.name} from ${team}?`,
				consequences: [
					c.roles.length > 1
						? `This ends all of their roles here: ${c.roles.join(", ")}.`
						: `This ends their role${c.roles[0] ? ` as ${c.roles[0]}` : ""} today.`,
					"Their stage, commitments, training and seat do not change. Their time here stays in the history.",
				],
				confirmLabel: "Remove from ministry",
			};
		default:
			return { title: "", confirmLabel: "Confirm" };
	}
}

function PersonFlowDialog({
	flow,
	form,
	open,
	teamName,
	exclude,
	problem,
	wait,
	onClose,
	onSubmit,
}: {
	flow: PersonFlow;
	form: PersonForm;
	open: Role[];
	teamName: string;
	exclude: string[];
	problem?: string;
	wait: ReturnType<typeof useSaveIntent>["wait"];
	onClose: () => void;
	onSubmit: (form: PersonForm, kind: PersonFlow["kind"], person: Picked) => void;
}) {
	if (flow.kind === "leader")
		return (
			<PersonDialog
				icon={LEADER_ICON}
				title={`Appoint a leader for ${teamName}`}
				description="An appointed leader stays the leader even when leadership roles change hands."
				action="Appoint leader"
				form={{ ...form, roleId: null }}
				roles={null}
				exclude={exclude}
				problem={problem}
				wait={wait}
				note={
					<p className="text-sm text-text-2">
						A person without an account can lead a ministry. Leading gives no seat; ministry actions need a seat in this
						church.
					</p>
				}
				onClose={onClose}
				onSubmit={(f, person) => onSubmit(f, "leader", person)}
			/>
		);
	const fixed = flow.role;
	return (
		<PersonDialog
			title={fixed ? `Fill ${fixed.name}` : `Add a member to ${teamName}`}
			description={
				fixed?.desiredSkills
					? `Skills that help: ${fixed.desiredSkills}`
					: "Each role holds one person. Someone can serve on several ministries."
			}
			action={fixed ? "Fill role" : "Add member"}
			form={fixed ? { ...form, roleId: fixed.id } : form}
			roles={fixed ? null : open}
			exclude={exclude}
			problem={problem}
			wait={wait}
			onClose={onClose}
			onSubmit={(f, person) => onSubmit(fixed ? { ...f, roleId: fixed.id } : f, "member", person)}
		/>
	);
}

function AddRole({
	admin,
	disabled,
	onBlank,
	onTemplates,
	variant,
	size,
	children,
}: {
	admin: boolean;
	disabled: boolean;
	onBlank: () => void;
	onTemplates: () => void;
	variant: "primary" | "ghost";
	size?: "sm";
	children: ReactNode;
}) {
	if (!admin)
		return (
			<Button variant={variant} size={size} icon={Add01Icon} onClick={onBlank} disabled={disabled}>
				{children}
			</Button>
		);
	return (
		<Menu>
			<MenuTrigger asChild>
				<Button variant={variant} size={size} icon={Add01Icon} disabled={disabled}>
					{children}
				</Button>
			</MenuTrigger>
			<MenuContent align="end">
				<MenuItem icon={UserAdd01Icon} onSelect={onBlank}>
					New blank role
				</MenuItem>
				<MenuItem icon={LayoutGridIcon} onSelect={onTemplates}>
					Set up from templates
				</MenuItem>
			</MenuContent>
		</Menu>
	);
}

function Health({
	roles,
	rate,
	meetings,
	now,
}: {
	roles: Role[];
	rate: number | null;
	meetings: TeamView["meetings"];
	now: string;
}) {
	const filled = roles.filter((r) => r.occupantPersonId).length;
	const recent = meetings?.items.filter(
		(m) => m.status === "completed" && Date.parse(now) - Date.parse(m.startsAt) <= 28 * 86400000,
	).length;
	return (
		<Card className="[&_svg]:size-[72px]">
			<CardHeader>
				<CardHeading>
					<CardTitle size="sm">Team health</CardTitle>
					<CardDescription>{dayText(now.slice(0, 10))}</CardDescription>
				</CardHeading>
			</CardHeader>
			<div className="grid gap-4">
				<Ring
					detail={roles
						.filter((r) => !r.occupantPersonId)
						.map((r) => r.name + " is open")
						.join(", ")}
					label="Roles filled"
					value={filled + "/" + roles.length}
					colour="text-green-500"
					rate={roles.length ? filled / roles.length : null}
				/>
				<Ring detail="" label="Training done" value={percent(rate)} colour="text-blue-500" rate={rate} />
				<Ring
					detail=""
					label="Meetings in 4 weeks"
					value={String(recent ?? "N/A")}
					colour="text-green-500"
					rate={recent ? 1 : 0}
				/>
			</div>
		</Card>
	);
}

function RolesCard({
	personProgress,
	roles,
	retired,
	can,
	busy,
	addRole,
	onEdit,
	onFill,
	onRetire,
	onLeave,
}: {
	personProgress: (personId: string) => ReturnType<typeof progressFor>;
	roles: Role[] | null;
	retired: number;
	can: boolean;
	busy: boolean;
	addRole: Omit<Parameters<typeof AddRole>[0], "variant" | "size" | "children">;
	onEdit: (r: Role) => void;
	onFill: (r: Role) => void;
	onRetire: (r: Role) => void;
	onLeave: (r: Role) => void;
}) {
	const filled = roles?.filter((r) => r.occupantPersonId).length ?? 0;
	const add = can ? (
		<AddRole {...addRole} disabled={addRole.disabled || busy} variant="ghost" size="sm">
			Role
		</AddRole>
	) : null;
	return (
		<Card as="section" aria-labelledby="roles-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="roles-title">Roles</CardTitle>
					{roles?.length ? (
						<CardDescription>
							{filled} of {roles.length} filled · one person per role
						</CardDescription>
					) : null}
				</CardHeading>
				{add}
			</CardHeader>
			{roles === null ? (
				<StatePanel tone="error" title="Roles did not load" headingLevel="h3">
					This is a loading problem. Nothing was changed. Reload the page in a moment.
				</StatePanel>
			) : roles.length === 0 ? (
				<EmptyState icon={UserGroupIcon} title="No roles yet" headingLevel="h3" action={add}>
					{can
						? "Add the roles this ministry needs. Each role is one place for one person."
						: "When roles are added, they appear here."}
				</EmptyState>
			) : (
				<ul className="grid grid-cols-2 gap-2.5 max-app-sm:grid-cols-1">
					{roles.map((r, index) => (
						<li key={r.id}>
							<RoleSlot
								index={index}
								progress={r.occupantPersonId ? personProgress(r.occupantPersonId) : null}
								role={r}
								can={can}
								busy={busy}
								onEdit={onEdit}
								onFill={onFill}
								onRetire={onRetire}
								onLeave={onLeave}
							/>
						</li>
					))}
				</ul>
			)}
			{retired ? (
				<p className="mt-4 text-sm text-text-3">
					{counted(retired, "retired role")} not shown. Past holders are in the People tab.
				</p>
			) : null}
		</Card>
	);
}

const avatarTones = ["violet", "blue", "green", "amber", "teal", "magenta", "ink"] as const;
function RoleSlot({
	index,
	progress,
	role: r,
	can,
	busy,
	onEdit,
	onFill,
	onRetire,
	onLeave,
}: {
	index: number;
	progress: ReturnType<typeof progressFor>;
	role: Role;
	can: boolean;
	busy: boolean;
	onEdit: (r: Role) => void;
	onFill: (r: Role) => void;
	onRetire: (r: Role) => void;
	onLeave: (r: Role) => void;
}) {
	const trained = progress && progress.done === progress.total;
	const pending = r.id.startsWith("pending-");
	const detail = [r.occupantName ?? "Open", r.timeCommitment].filter(Boolean).join(" · ");
	return (
		<div
			aria-busy={pending || undefined}
			className={cn(
				"relative flex items-center gap-3 rounded-card bg-surface-raised shadow-[inset_0_0_0_1px_var(--ef-line)] p-3",
				!r.occupantPersonId && "border border-dashed border-line-2 bg-transparent shadow-none",
				pending && "opacity-60",
			)}
		>
			{r.occupantName ? (
				<Avatar
					tone={avatarTones[index % avatarTones.length]}
					className="leading-[1.45]"
					name={r.occupantName}
					size="sm"
					decorative
				/>
			) : (
				<Avatar
					name=""
					size="sm"
					decorative
					className="border border-dashed border-line-2 bg-transparent text-text-3 shadow-none"
				>
					<Icon icon={UserAdd01Icon} size={16} className="size-3.5 text-text-3" />
				</Avatar>
			)}
			<div className="min-w-0 flex-1">
				<p className="flex items-center gap-2 font-medium wrap-anywhere text-ink">
					{r.name}
					{r.leadership ? (
						<>
							<Icon icon={CrownIcon} size={16} className="size-3.5 flex-none text-amber-600" />
							<span className="sr-only">, leadership role</span>
						</>
					) : null}
				</p>
				<p className="truncate text-sm leading-[1.45] text-text-3">
					{detail}
					{!r.occupantPersonId && r.desiredSkills ? ` · ${r.desiredSkills}` : ""}
				</p>
				{r.responsibilityKey ? (
					<p className="text-sm text-text-3">Playbook: {playbookLabel(r.responsibilityKey)}</p>
				) : null}
			</div>
			{progress ? (
				<StatusBadge size="sm" status={trained ? "positive" : "measured"}>
					{trained ? "Trained" : progress.done + " of " + progress.total}
				</StatusBadge>
			) : null}
			{pending ? <Spinner size={16} /> : null}
			{can && !pending && !r.occupantPersonId ? (
				<Button
					className="relative z-10"
					variant="secondary"
					size="sm"
					onClick={() => onFill(r)}
					disabled={busy}
					aria-label={`Fill ${r.name}`}
				>
					Fill
				</Button>
			) : null}
			{can && !pending ? (
				<Menu>
					<MenuTrigger asChild>
						<button
							type="button"
							className="absolute inset-0 rounded-card hover:shadow-raised focus-visible:outline-2"
							aria-label={`More for ${r.name}`}
							disabled={busy}
						/>
					</MenuTrigger>
					<MenuContent align="end">
						<MenuItem icon={Edit02Icon} onSelect={() => onEdit(r)}>
							Edit role
						</MenuItem>
						{r.occupantPersonId ? (
							<MenuItem icon={UserRemove01Icon} onSelect={() => onLeave(r)}>
								Remove {r.occupantName ?? "person"} from ministry
							</MenuItem>
						) : null}
						<MenuSeparator />
						<MenuItem icon={Delete02Icon} danger onSelect={() => onRetire(r)}>
							Retire role
						</MenuItem>
					</MenuContent>
				</Menu>
			) : null}
		</div>
	);
}

function PeopleCard({
	archived,
	crew,
	past,
	roles,
	can,
	busy,
	onLeave,
	onRejoin,
}: {
	archived: boolean;
	crew: ReturnType<typeof people> | null;
	past: Member[] | null;
	roles: Role[];
	can: boolean;
	busy: boolean;
	onLeave: (p: ReturnType<typeof people>[number]) => void;
	onRejoin: (m: Member) => void;
}) {
	const here = new Set(crew?.map((p) => p.personId));
	const openIds = new Set(roles.filter((r) => !r.occupantPersonId).map((r) => r.id));
	return (
		<div className="flex flex-col gap-5">
			<Card as="section" aria-labelledby="people-title">
				<CardHeader>
					<CardHeading>
						<CardTitle id="people-title">Serving now</CardTitle>
						{crew?.length ? <CardDescription>{counted(crew.length, "person", "people")}</CardDescription> : null}
					</CardHeading>
				</CardHeader>
				{crew === null ? (
					<StatePanel tone="error" title="People did not load" headingLevel="h3">
						This is a loading problem. Nothing was changed. Reload the page in a moment.
					</StatePanel>
				) : crew.length === 0 ? (
					<EmptyState
						icon={UserGroupIcon}
						title={archived ? "No one serves while it is archived" : "No one serves here yet"}
						headingLevel="h3"
					>
						{archived
							? "Their roles are kept. Restore the ministry to see who serves in them again."
							: "Fill a role to add someone to this ministry."}
					</EmptyState>
				) : (
					<ul className="flex flex-col divide-y divide-line">
						{crew.map((p) => (
							<li key={p.personId} className="flex items-center gap-3 py-3">
								<Avatar name={p.name} size="sm" decorative />
								<div className="min-w-0 flex-1">
									<IntentLink
										href={`/people/${p.personId}`}
										className="font-medium text-ink underline-offset-4 hover:underline focus-visible:underline"
									>
										{p.name}
									</IntentLink>
									<p className="text-sm text-text-3">
										{p.roles.map((r) => r.roleName).join(", ")} · since{" "}
										{dayText(earliest(p.roles.map((r) => r.startedOn)))}
									</p>
								</div>
								{can ? (
									<Button
										variant="ghost"
										size="sm"
										icon={UserRemove01Icon}
										onClick={() => onLeave(p)}
										disabled={busy}
										aria-label={`Remove ${p.name} from ministry`}
									>
										<span className="max-app-sm:sr-only">Remove</span>
									</Button>
								) : null}
							</li>
						))}
					</ul>
				)}
			</Card>
			{past?.length ? (
				<Card as="section" aria-labelledby="past-title">
					<CardHeader>
						<CardHeading>
							<CardTitle id="past-title" size="sm">
								Served before
							</CardTitle>
							<CardDescription>Each time someone served stays here with its dates.</CardDescription>
						</CardHeading>
					</CardHeader>
					<ul className="flex flex-col divide-y divide-line">
						{past.map((m, i) => {
							const back = can && m.live && openIds.has(m.roleId) && !here.has(m.personId);
							return (
								<li key={`${m.personId}-${m.roleId}-${m.startedOn}-${i}`} className="flex items-center gap-3 py-3">
									<div className="min-w-0 flex-1">
										<p className="font-medium text-ink">
											{m.name}
											{m.live ? null : <span className="ml-2 text-sm font-normal text-text-3">Retired person</span>}
										</p>
										<p className="text-sm text-text-3">
											{m.roleName} · {dayText(m.startedOn)} to {m.endedOn ? dayText(m.endedOn) : "now"}
										</p>
									</div>
									{back ? (
										<Button
											variant="secondary"
											size="sm"
											icon={Undo02Icon}
											onClick={() => onRejoin(m)}
											disabled={busy}
											aria-label={`Bring ${m.name} back as ${m.roleName}`}
										>
											Bring back
										</Button>
									) : null}
								</li>
							);
						})}
					</ul>
				</Card>
			) : null}
		</div>
	);
}

function HistoryCard({ teamId, revision }: { teamId: string; revision: string }) {
	const history = useRead(histories, { teamId, revision });
	const past = history.value?.status === "ok" ? history.value.value.assignments : [];
	const changes = history.value?.status === "ok" ? history.value.value.changes : [];
	return (
		<div className="flex flex-col gap-5">
			{changes.length ? <TrainingChanges changes={changes} /> : null}
			{past.length ? <PastAssignments assignments={past} /> : null}
			<HistoryList state={history.value ?? null} />
		</div>
	);
}
