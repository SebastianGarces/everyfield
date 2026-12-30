import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { ButtonLink } from "@/components/ButtonLink";
import { Display } from "@/components/Display";
import { Icon } from "@/components/Icon";
import { COPY } from "@/marketing/copy";
import sebastian from "@/marketing/photo/files/sebastian.png";
import { PHOTOS } from "@/marketing/photo/photos";
import { accessFor, SITE_URL } from "@/site";

const { story, principles, audiences, closing } = COPY.shared.about_page;

export function Marigolds({ end = false }: { end?: boolean }) {
	return (
		<Image
			src={PHOTOS.marigolds.src}
			quality={70}
			alt=""
			sizes="(max-width: 1064px) 94vw, 1000px"
			className={
				end
					? "h-[clamp(64px,8vw,124px)] w-full object-cover object-[center_80%]"
					: "h-[clamp(96px,14vw,210px)] w-full object-cover object-[center_40%]"
			}
		/>
	);
}

function Sprigs() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 80 80"
			className="pointer-events-none absolute top-[0.19em] left-0 size-[2.9em] fill-current"
		>
			<path
				d="M33 72Q61 71 69 35M16 57Q6 46 10 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.6"
				strokeLinecap="round"
			/>
			<path d="M43 71Q55 78 61 70Q51 67 43 71M55 63Q69 66 73 54Q60 55 55 63M57 61Q59 48 50 48Q49 55 57 61M65 48Q78 44 74 33Q66 38 65 48M68 38Q60 31 69 23Q74 31 68 38M10 32Q3 21 14 14Q15 25 10 32M11 48Q2 44 5 34Q11 39 11 48" />
		</svg>
	);
}

export function FounderLetter() {
	return (
		<section>
			<Marigolds />
			<div className="about-reading">
				<Display as="h2" size="h2" className="mb-[var(--about-gap)] text-center">
					{story.headline}
				</Display>
				{story.paragraphs.map((paragraph, index) => (
					<p key={paragraph} className={index === 0 ? "about-initial" : undefined}>
						{paragraph}
						{index === 0 && <Sprigs />}
					</p>
				))}
				<div className="mt-8 flex items-center gap-4">
					<Image
						src={sebastian}
						quality={70}
						alt=""
						sizes="86px"
						className="size-[clamp(72px,6vw,86px)] shrink-0 rounded-full"
					/>
					<div className="mk-display font-title text-mk-h3">
						{story.name}{" "}
						<span className="font-sans text-[16px] leading-normal text-text-2 max-[801px]:mt-1 max-[801px]:block">
							{story.role}
						</span>
					</div>
				</div>
			</div>
		</section>
	);
}

export function Principles() {
	return (
		<section className="about-principles">
			<Display as="h2" size="h2" className="max-[801px]:text-center">
				{principles.headline}
			</Display>
			<ol role="list" className="grid gap-8">
				{principles.items.map(({ title, body }) => (
					<li key={title}>
						<Display as="h3" size="h3" className="mb-2">
							{title}
						</Display>
						<p>{body}</p>
					</li>
				))}
			</ol>
		</section>
	);
}

export function WhoUsesEveryfield() {
	return (
		<section className="about-audiences">
			<Display as="h2" size="h2" className="mb-[var(--about-gap)] text-center">
				{audiences.headline}
			</Display>
			<div className="grid gap-[var(--about-gap)] min-[801px]:grid-cols-[7fr_5fr]">
				{audiences.items.map(({ title, paragraphs }) => (
					<div
						key={title}
						className="min-[801px]:row-span-2 min-[801px]:grid min-[801px]:grid-rows-subgrid min-[801px]:gap-y-0"
					>
						<Display as="h3" size="h3" className="mb-4 max-[801px]:mb-2">
							{title}
						</Display>
						<div>
							{paragraphs.map((p) => (
								<p key={p}>{p}</p>
							))}
						</div>
					</div>
				))}
			</div>
		</section>
	);
}

export function Closing() {
	return (
		<section className="about-closing mx-auto max-w-mk px-page">
			<div className="rounded-t-[26px] bg-ink p-[clamp(28px,5vw,72px)] text-cream">
				<Display as="h2" size="h2">
					{closing.headline}
				</Display>
				<p className="my-7 max-w-[54ch] text-[clamp(17px,1.5vw,22px)]">
					{closing.intro}{" "}
					<a href={`${SITE_URL}/`} className="underline underline-offset-4">
						{closing.site}
					</a>{" "}
					{closing.ending}
				</p>
				<ButtonLink
					href={accessFor("planter")}
					className="rounded-[12px] bg-green text-ink hover:text-cream max-mk-sm:px-3.5 max-mk-sm:text-[14px]"
					icon={<Icon icon={ArrowRight02Icon} size={17} />}
				>
					{COPY.shared.nav_cta}
				</ButtonLink>
			</div>
		</section>
	);
}
