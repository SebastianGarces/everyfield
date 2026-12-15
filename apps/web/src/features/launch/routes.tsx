import { documentsReader } from "@everyfield/domain/documents";
import { phaseLabel } from "@everyfield/contracts/wiki";
import { counted } from "@everyfield/contracts/common";
import { Card, CardTitle } from "@everyfield/ui/controls";
import { Icon, cn } from "@everyfield/ui/foundations";
import { CheckListIcon, File02Icon, BookOpen01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import type { PlantSeat } from "@/server/request-context";
import { readDb } from "../../server/platform/tx.ts";
import { createWikiProducer } from "@everyfield/domain/wiki";
import { createSignals } from "@everyfield/domain/intelligence";
import { SIGNAL_DEFINITIONS } from "@everyfield/contracts/intelligence";
import { requireSeat } from "@/server/sign-in";
import { Skeleton, StatePanel } from "@everyfield/ui/controls";
import type { Metadata } from "next";
import { LaunchScreen } from "./LaunchScreen.tsx";
import { administers, loadOffers, loadPlan } from "./server.ts";

export const launchMetadata: Metadata = { title: "Launch plan", robots: { index: false, follow: false } };

export async function LaunchPage() {
	const viewer = await requireSeat("/launch");
	if (!viewer)
		return (
			<StatePanel tone="lock" title="The Launch plan belongs to a church">
				Choose a church plant seat to see its Launch plan.
			</StatePanel>
		);
	const admin = administers(viewer);
	const [loaded, offers] = await Promise.all([loadPlan(viewer), loadOffers(viewer)]);
	if (loaded.status !== "ok")
		return (
			<StatePanel tone="error" title="The Launch plan could not load">
				This is a loading problem. Your Launch plan is safe. Reload the page in a moment.
			</StatePanel>
		);
	return (
		<LaunchScreen
			plan={loaded.value}
			offers={offers}

			signals={admin ? <Signals viewer={viewer} /> : null}
			resources={<Resources viewer={viewer} />}
			viewer={{ accountId: viewer.accountId, admin }}
		/>
	);
}

export function LaunchLoading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-5">
			<span className="sr-only" role="status">
				Loading the Launch plan
			</span>
			<Skeleton className="h-14 w-72" />
			<div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)] gap-5 max-app-md:grid-cols-1">
				<Skeleton className="h-72" />
				<Skeleton className="h-72" />
			</div>
			<Skeleton className="h-96" />
		</div>
	);
}

const signalsReader = createSignals();
const wiki = createWikiProducer();
async function Signals({ viewer }: { viewer: PlantSeat }) {
	const result = await readDb("signals", (db) => signalsReader.readAttestations(db, viewer.authority, {}));
	if (result.status !== "ok") return null;
	const signals = SIGNAL_DEFINITIONS.flatMap((def) => {
		if (def.key !== "financial_base_established" && def.key !== "systems_tested") return [];
		const entry = result.value.signals.find((s) => s.key === def.key);
		if (!entry) return [];
		const answer =
			entry.state === "retracted"
				? "Retracted"
				: entry.state !== "answered"
					? "Not answered"
					: entry.value === "yes"
						? "Yes"
						: "Not yet";
		return [{ ...def, answer }];
	});
	if (!signals.length) return null;
	return (
		<Card className="min-h-[188px]">
			<CardTitle>Launch attestations</CardTitle>
			<div className="mt-6 grid gap-2">
				{signals.map((s) => (
					<Link
						prefetch={false}
						key={s.key}
						href={"/intelligence/attestations#att-" + s.group}
						className="rounded-md bg-surface-2 px-3 py-2 text-sm hover:underline"
					>
						<b className="font-semibold">{s.label}</b> · {s.answer}
					</Link>
				))}
			</div>
		</Card>
	);
}

async function Resources({ viewer }: { viewer: PlantSeat }) {
	const { authority } = viewer;

	const [docs, nav] = await Promise.all([
		readDb("documents", (db) => documentsReader["templates.list"](db, authority, {})),
		readDb("wiki", (db) => wiki.navigation(db, authority, { source: { kind: "current" } })),
	]);
	const templates = docs.status === "ok" ? docs.value.templates : [];
	const articles =
		nav.status === "ok" ? nav.value.groups.flatMap((g) => g.articles).filter((a) => !a.hidden && a.phase === 4) : [];
	const links = ["launch-sunday-checklists", "launch-team-commitment"].flatMap((id) => {
		const t = templates.find((t) => t.id === id);
		return t
			? [
					{
						href: "/documents?template=" + id,
						label: t.name,
						detail: t.formats.join(" · ").toUpperCase(),
						icon: id === "launch-team-commitment" ? File02Icon : CheckListIcon,
					},
				]
			: [];
	});
	if (articles.length)
		links.push({
			href: "/wiki",
			label: phaseLabel(4),
			detail: "Wiki · " + counted(articles.length, "article"),
			icon: BookOpen01Icon,
		});
	if (!links.length) return null;
	return (
		<Card>
			<CardTitle>For launch</CardTitle>
			<div className="mt-2 grid">
				{links.map((l) => (
					<Link
						prefetch={false}
						key={l.href}
						href={l.href}
						className="flex items-center gap-3 border-t border-line py-[19px] first:border-0 hover:underline"
					>
						<span
							className={cn(
								"grid size-9 place-items-center rounded-md",
								l.icon === File02Icon
									? "bg-blue-100 text-blue-600"
									: l.icon === CheckListIcon
										? "bg-magenta-100 text-magenta-600"
										: "bg-surface-2",
							)}
						>
							<Icon icon={l.icon} size={18} />
						</span>
						<span className="flex-1 text-sm font-medium">
							{l.label}
							<span className="block text-xs text-text-3">{l.detail}</span>
						</span>
						<Icon icon={ArrowRight01Icon} size={16} />
					</Link>
				))}
			</div>
		</Card>
	);
}
