"use client";
import { useState, type ReactNode } from "react";
import { Display } from "@/components/Display";
import { Icon } from "@/components/Icon";
import { Mark } from "@/components/Logo";
import { EvryBot } from "@/components/kit/EvryBot";
import type { Copy } from "../copy";
import { ICONS } from "../icons";

export function Meeting({ copy }: { copy: Copy["shared"]["home"] }) {
	return (
		<div className="meeting mk-gsurf g-sky">
			<div className="relative ml-auto max-w-[440px] rounded-xl bg-ink p-5 type-lg text-cream">
				<aside>{copy.ask}</aside>
				{copy.request}
			</div>
			<div className="my-5 flex items-center gap-6">
				<EvryBot size="lg" />
				<aside>{copy.prepare}</aside>
			</div>
			<Proposal copy={copy} />
		</div>
	);
}
export function Proposal({ copy }: { copy: Copy["shared"]["home"] }) {
	const [added, setAdded] = useState(false);
	return (
		<div className="proposal">
			<div className="flex items-center gap-3 font-semibold">
				<Mark className="size-10 rounded-lg bg-green p-2" /> Meetings{" "}
				<span className="ml-auto rounded-full bg-amber-100 px-3 py-1 text-amber-700">
					{added ? "Scheduled" : "Draft"}
				</span>
			</div>
			<h3 className="my-5 font-title type-title-md">Vision Meeting #12</h3>
			<dl className="grid grid-cols-[auto_1fr] gap-2 text-right [&_dt]:text-left [&_dt]:text-text-2">
				<dt>When</dt>
				<dd>Sunday, 4:00 PM</dd>
				<dt>Host home</dt>
				<dd>Jen and Sam Park</dd>
				<dt>Invite list</dt>
				<dd>9 guests from meeting #11</dd>
			</dl>
			<div aria-live="polite">
				{added && (
					<p className="mt-4">
						{copy.added} {copy.review}
					</p>
				)}
			</div>
			<div className="mt-5 flex justify-end border-t border-line pt-4">
				<div className="relative">
					<button
						type="button"
						className="rounded-xl bg-green px-6 py-3 font-semibold text-ink hover:bg-green-400"
						onClick={() => setAdded(!added)}
					>
						{added ? "Reset demo" : "Approve"}
					</button>
					<aside>
						{copy.approve}
						<small className="mt-1 block">{copy.note}</small>
					</aside>
				</div>
			</div>
		</div>
	);
}

const churches = [
	[
		"Harvest Point Church",
		"Hyde Park",
		"1 · Core group",
		"Mar 14, 2027",
		"34 of 50 adults have committed to the core group.",
	],
	[
		"Eastside Commons",
		"East Austin",
		"2 · Launch team",
		"Apr 18, 2027",
		"12 adults have committed to the launch team.",
	],
] as const;
export function Churches() {
	const [selected, select] = useState(0);
	const [name, , phase, date, note] = churches[selected] ?? churches[0];
	return (
		<div className="rounded-[28px] bg-white p-5 shadow-mk-card mk-sm:p-7">
			<div className="mk-label mb-4 type-sm">Grace Church · Austin, TX</div>
			{churches.map(([title, area], i) => (
				<button
					type="button"
					key={title}
					aria-pressed={selected === i}
					className="flex w-full items-center gap-2 rounded-xl px-3 py-4 text-left type-lg hover:bg-surface-2 aria-pressed:bg-green-100"
					onClick={() => select(i)}
				>
					<Icon icon={ICONS.network} />
					{title}
					<span className="ml-auto type-sm">{area}</span>
					<Icon icon={ICONS.arrow} className={selected === i ? "rotate-90" : ""} />
				</button>
			))}
			<div aria-live="polite" className="mt-4 border-t border-line px-2 pt-5">
				<Display as="h3" size="h3">
					{name}
				</Display>
				<div className="my-6 flex gap-8">
					<div>
						<p className="text-text-2">Phase</p>
						{phase}
					</div>
					<div>
						<p className="text-text-2">Launch Sunday</p>
						{date}
					</div>
				</div>
				<div className="mk-label mb-2 type-sm">Shared by the planter</div>
				{note}
			</div>
		</div>
	);
}

export function Overview({ views }: { views: ReactNode[] }) {
	const [index, set] = useState(0);
	return (
		<div className="relative" id="intelligence">
			<div className="absolute top-3 left-[68px] z-10 flex rounded-full bg-white p-1 shadow-mk-card max-mk-sm:static max-mk-sm:mb-3 max-mk-sm:justify-center">
				{["Overview", "People", "Meetings", "Tasks"].map((name, i) => (
					<button
						key={name}
						type="button"
						className="rounded-full px-3 py-2 type-sm font-medium hover:bg-surface-2 aria-pressed:bg-ink aria-pressed:text-cream max-mk-xs:px-2"
						aria-pressed={i === index}
						onClick={() => set(i)}
					>
						{name}
					</button>
				))}
			</div>
			{views[index]}
		</div>
	);
}
