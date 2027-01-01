import Image from "next/image";
import Link from "next/link";
import { Display } from "@/components/Display";
import { Icon } from "@/components/Icon";
import { ButtonLink } from "@/components/ButtonLink";
import { ACCESS_PATH, accessFor } from "@/site";
import { COPY } from "../copy";
import { ICONS } from "../icons";
import { VisionZoom } from "../visuals/VisionZoom";
import { MondayOverview, People, Meetings, ComingUp, NeedsYou } from "../visuals/MondayOverview";
import { AppFrame } from "../visuals/dash";
import { MONDAY } from "./demo";
import { Churches, Meeting, Overview } from "./Demos";
import signature from "../photo/files/signature.png";

const { home, ops82 } = COPY.shared;
const { hero, vision, cta } = COPY.journey;
const arrow = <Icon icon={ICONS.arrow} />;
const body = "mt-5 text-mk-lead-sm leading-[1.55] text-pretty text-text-2";

export function Launch() {
	return (
		<div className="mx-auto max-w-mk px-page">
			<section className="launch">
				<div>
					<p className="mk-label mb-6">{ops82.hero_eyebrow}</p>
					<Display as="h1" size="hero">
						{hero.headline}
					</Display>
					<p className={body}>{hero.subhead}</p>
					<div className="mt-8 flex flex-wrap gap-3">
						<ButtonLink href={ACCESS_PATH} icon={arrow}>
							{hero.cta_primary}
						</ButtonLink>
						<ButtonLink href="#vision" variant="secondary">
							{hero.cta_secondary}
						</ButtonLink>
					</div>
				</div>
				<VisionZoom />
			</section>
			<section id="vision" className="relative text-center">
				<div className="mx-auto max-w-[660px] py-16 max-mk-sm:py-12">
					<Display as="h2" size="h2">
						{vision.headline}
					</Display>
					<p className={body}>{vision.body}</p>
				</div>
				<span className="relative z-1 inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 font-semibold shadow-mk-card">
					<Icon icon={ICONS.calendar} />
					{vision.bridge}
				</span>
				<div id="proof" className="mk-gsurf g-sky mt-10 text-left">
					<Overview
						views={[
							<MondayOverview key="overview" demo={MONDAY} />,
							...[
								["People", <People key="people" />],
								[
									"Meetings",
									<div key="meetings" className="grid gap-4 mk-sm:grid-cols-2">
										<Meetings />
										<ComingUp rows={MONDAY.coming} />
									</div>,
								],
								["Tasks", <NeedsYou key="tasks" rows={MONDAY.needs} />],
							].map(([title, content], i) => <AppFrame key={i} title={title} sub={MONDAY.sub} body={content} />),
						]}
					/>
				</div>
			</section>
		</div>
	);
}

export function Evry() {
	const e = ops82.evry;
	return (
		<section id="evry" className="mx-auto max-w-mk px-page py-28 max-mk-sm:py-16">
			<div className="mx-auto max-w-[660px] text-center">
				<Display as="h2" size="h2" className="mx-auto max-w-[520px]">
					{e.headline}
				</Display>
				<p className={body}>{e.subhead}</p>
			</div>
			<Meeting copy={home} />
			<p className="flex justify-center gap-3 rounded-2xl bg-cream p-4 text-center type-lg text-text-2">
				<Icon icon={ICONS.heart} />
				{COPY.journey.evry.limits}
			</p>
		</section>
	);
}
export function SendingSection() {
	const s = ops82.sending;
	return (
		<section id="sending" className="bg-cream">
			<div className="mx-auto grid max-w-mk items-center gap-10 px-page py-28 max-mk-sm:py-16 mk-cx:grid-cols-2">
				<div className="max-w-[560px]">
					<Display as="h2" size="h2">
						{s.title}
					</Display>
					<p className={body}>
						{s.body} {home.sending}
					</p>
					<Link href="/oversight" className="mt-5 inline-flex items-center gap-2 font-semibold hover:underline">
						{s.link}
						{arrow}
					</Link>
				</div>
				<Churches />
			</div>
		</section>
	);
}
export function Founder() {
	return (
		<section id="about" className="mx-auto max-w-mk px-page py-28 max-mk-sm:py-16">
			<p className="mk-label mb-5">{home.about}</p>
			<Display as="h2" size="h2" className="max-w-[640px]">
				{home.title}
			</Display>
			<p className={body + " max-w-[920px] text-ink"}>{home.body}</p>
			<Image className="my-6 w-[200px]" src={signature} alt="Sebastian's signature" />
			<div className="flex flex-wrap items-center gap-4 type-lg max-mk-sm:type-md">
				<Link className="text-green-700 underline underline-offset-4" href="/about">
					{home.story}
				</Link>
				<a className="text-text-2 hover:underline" href={"mailto:" + home.email}>
					{home.email}
				</a>
			</div>
		</section>
	);
}
export function Closing() {
	return (
		<section className="mx-auto max-w-mk px-page">
			<div className="rounded-t-[28px] bg-ink p-[clamp(22px,5vw,72px)] text-cream">
				<Display as="h2" size="hero" className="max-w-[940px]">
					{cta.headline}
				</Display>
				<p className="mt-6 max-w-[760px] text-mk-lead text-mk-on-ink-2">{cta.body}</p>
				<div className="mt-7 flex flex-wrap gap-3">
					<ButtonLink
						href={ACCESS_PATH}
						icon={arrow}
						className="bg-green text-ink hover:bg-cream focus-visible:outline-cream"
					>
						{cta.cta_primary}
					</ButtonLink>
					<ButtonLink
						href={accessFor("network")}
						className="shadow-[inset_0_0_0_1px_var(--color-mk-cream-70)] hover:bg-cream hover:text-ink focus-visible:outline-cream"
					>
						{cta.cta_secondary}
					</ButtonLink>
				</div>
			</div>
		</section>
	);
}
