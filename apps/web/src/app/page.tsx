import { Launch, Evry, SendingSection, Founder, Closing } from "@/marketing/home/sections";
import type { Metadata } from "next";
import { COPY } from "@/marketing/copy";
import { JourneySection } from "@/marketing/home/Journey";
import { PAGES, pageMetadata } from "@/marketing/meta";
import { PhasesRail } from "@/marketing/rail/PhasesRail";
import { Site } from "@/marketing/Site";

export const metadata: Metadata = pageMetadata(PAGES.home);

export default function Home() {
	const J = COPY.journey,
		S = COPY.shared;
	return (
		<Site path="/">
			<Launch />
			<PhasesRail
				id="features"
				headline={S.ops82.features_headline}
				items={J.features.items}
				icons={J.features.icons}
			/>
			<JourneySection />
			<Evry />
			<SendingSection />
			<Founder />
			<Closing />
		</Site>
	);
}
