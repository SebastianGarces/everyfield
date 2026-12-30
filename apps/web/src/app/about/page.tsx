import type { Metadata } from "next";
import { Display } from "@/components/Display";
import { Closing, FounderLetter, Marigolds, Principles, WhoUsesEveryfield } from "@/marketing/about/sections";
import { COPY } from "@/marketing/copy";
import { PAGES, pageMetadata } from "@/marketing/meta";
import { Site } from "@/marketing/Site";

export const metadata: Metadata = pageMetadata(PAGES.about);

export default function About() {
	const { hero, payment, contact } = COPY.shared.about_page;
	return (
		<Site path="/about">
			<section className="mx-auto max-w-mk px-page py-[clamp(40px,5.556vw,80px)] text-center">
				<Display as="h1" className="mb-[26px] font-display text-[clamp(46px,5vw,72px)] leading-[1.01]">
					{hero.headline}
				</Display>
				<p className="mx-auto max-w-[56ch] text-[clamp(18px,1.4vw,21px)] leading-[1.5] text-balance text-text-2">
					{hero.subhead}
				</p>
			</section>
			<div className="about-paper">
				<FounderLetter />
				<Principles />
				<WhoUsesEveryfield />
				<section className="about-reading text-center text-balance">
					<Display as="h2" size="h2" className="mb-[18px]">
						{payment.headline}
					</Display>
					<p>{payment.body}</p>
					<p className="mk-display font-title text-mk-h3">{payment.free}</p>
				</section>
				<section className="about-reading about-contact text-center text-balance">
					<Display as="h2" size="h2" className="mb-[18px]">
						{contact.headline}
					</Display>
					<p>
						{contact.intro}{" "}
						<span className="my-3 block max-mk-sm:text-wrap">
							{contact.prompt} <br className="mk-sm:hidden" />
							<a
								className="font-semibold text-ink underline underline-offset-4 wrap-anywhere min-[351px]:whitespace-nowrap"
								href={`mailto:${contact.email}`}
							>
								{contact.email}
							</a>
							.
						</span>{" "}
						{contact.ending}
					</p>
				</section>
				<Marigolds end />
			</div>
			<Closing />
		</Site>
	);
}
