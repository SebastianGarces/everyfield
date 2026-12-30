import "server-only";
import { z } from "zod";
import raw from "../../../../design/marketing-copy.json";
import { LIVE_PAGES } from "@/site";
import { ICONS, type IconName } from "./icons";

const text = z.string().min(1);
const step = z.object({ title: text, body: text });
const cta = z.object({
	headline: text,
	body: text,
	cta_primary: text,
	cta_secondary: text,
	note: text.optional(),
	discovery: z.object({ lead: text, link: text }),
});
const hero = z.object({
	headline: text,
	subhead: text,
	cta_primary: text,
	cta_secondary: text.optional(),
	note: text.optional(),
});
const headBody = z.object({ headline: text, body: text });

const railItem = z.object({ label: text, title: text, short: text });
const icon = z.enum(Object.keys(ICONS) as [IconName, ...IconName[]]);
const iconCard = z.tuple([icon, text, text]);
const faqItem = z.object({ id: text, q: text, a: text, link: text.optional() });

const journey = z.object({
	id: z.literal("journey"),
	sections: z.object({
		hero,
		problem: headBody,
		vision: headBody.extend({ bridge: text }),
		features: z.object({ items: z.array(railItem).length(6), icons: z.array(icon).length(6) }),
		evry: z.object({ limits: text }),
		cta,
	}),
});

const fieldCopy = z.object({
	label: text,
	optional: z.literal(true).optional(),
	help: text.optional(),
	error: text.optional(),
	placeholder: text.optional(),
	prompt: text.optional(),
});
const outcome = z.object({ title: text, body: text, link: text.optional() });
const accessPage = z.object({
	hero: z.object({ eyebrow: text, headline: text, subhead: text, note: text.optional() }),
	contact_email: z.email(),
	form: z.object({
		progress: text.refine((s) => s.includes("{step}") && s.includes("{total}"), "progress needs {step} and {total}"),
		back: text,
		continue: text,
		submit: text,
		submitting: text,
		who: z.object({
			title: text,
			error: text,
			options: z.object({ planter: text, church: text, network: text }),
		}),
		steps: z.object({ contact: text, plant: text, phase: text, church: text, network: text, more: text }),
	}),
	fields: z.record(z.string(), fieldCopy),
	organization: z.object({
		church: z.object({ label: text, error: text }),
		network: z.object({ label: text, error: text }),
	}),
	phases: z.array(text).length(7),
	errors: z.object({ too_long: text.refine((s) => s.includes("{max}"), "too_long needs {max}") }),
	optional_label: text,
	privacy_note: z
		.object({ text, link: text })
		.refine((n) => n.text.includes(n.link), "privacy_note.link must appear in privacy_note.text"),
	outcomes: z.object({
		received: outcome,
		invalid: outcome,
		rate_limited_email: outcome,
		rate_limited_ip: outcome,
		unavailable: outcome,
		offline: outcome,
	}),
});
const eyebrowHead = z.object({ eyebrow: text, headline: text });
const discoveryPage = z.object({
	hero: z.object({ eyebrow: text, headline: text, subhead: text, cta_primary: text, note: text }),
	tour: z.object({
		label: text,
		tabs: z.tuple([
			z.object({ id: z.literal("wiki"), label: text, line: text }),
			z.object({ id: z.literal("documents"), label: text, line: text }),
			z.object({ id: z.literal("templates"), label: text, line: text }),
			z.object({ id: z.literal("tasks"), label: text, line: text }),
			z.object({ id: z.literal("evry"), label: text, line: text }),
			z.object({ id: z.literal("ready"), label: text, line: text }),
		]),
	}),
	free: eyebrowHead,
	privacy: eyebrowHead.extend({ body: text }),
	how: z.object({ headline: text, steps: z.array(text).length(3) }),
	ready: headBody.extend({
		carry: text,
		seat: z.object({ headline: text, items: z.tuple([text, text]) }),
	}),
	senders: eyebrowHead.extend({ body: text, link: text }),
	faq: z.object({ headline: text, items: z.array(faqItem).min(1) }),
	cta: z.object({ headline: text, cta_primary: text, note: text }),
});
const legalPage = z.object({
	title: text,
	updated: text.optional(),
	intro: z.array(text).optional(),
	sections: z.array(z.object({ heading: text, body: z.array(z.union([text, z.array(text).min(1)])).min(1) })),
	links: z.object({ privacy: text.optional() }).optional(),
});

const schema = z.object({
	shared: z.object({
		nav: z.array(z.object({ label: text, href: z.enum(LIVE_PAGES), tag: text.optional() })),
		nav_cta: text,
		nav_signin: text,
		footer: z.object({
			headline: text,
			headline_home_oversight: text,
			cta: text,
			columns: z.array(z.object({ title: text, links: z.array(text) })),
			fineprint: text,
		}),
		week: z.object({ title: text, steps: z.array(step).length(4) }),
		about_page: z.object({
			hero: z.object({ headline: text, subhead: text }),
			story: z.object({ headline: text, paragraphs: z.array(text).length(5), name: text, role: text }),
			principles: z.object({ headline: text, items: z.array(step).length(4) }),
			audiences: z.object({
				headline: text,
				items: z.array(z.object({ title: text, paragraphs: z.array(text).min(1) })).length(2),
			}),
			payment: headBody.extend({ free: text }),
			contact: z.object({ headline: text, intro: text, prompt: text, email: z.email(), ending: text }),
			closing: z.object({ headline: text, intro: text, site: text, ending: text }),
		}),
		oversight_page: z.object({
			hero,
			problem: headBody,
			gets: z.object({
				headline: text,
				lead: text,
				groups: z.array(z.object({ label: text, items: z.array(iconCard).length(4) })).length(2),
			}),
			plants: z.object({ headline: text, items: z.array(railItem).length(6), icons: z.array(icon).length(6) }),
			leaders: z.object({
				headline: text,
				lead: text,
				icons: z.array(icon).length(4),
				steps: z.array(step).length(4),
			}),
			paths: z.object({
				lead: text,
				tail: text,
				line: text,
				states: z.array(z.object({ phrase: text, title: text, body: text })).length(3),
			}),
			trust: z.object({ headline: text, items: z.array(step).length(4) }),
			faq: z.object({ headline: text, items: z.array(faqItem).min(1) }),
			cta,
		}),
		discovery_page: discoveryPage,
		access_page: accessPage,
		privacy_page: legalPage,
		terms_page: legalPage,
		ops82: z.object({
			hero_eyebrow: text,
			features_headline: text,
			journey: z.object({
				says: z.array(text).length(6),
				icons: z.array(icon).length(6),
				steps: z.array(step).length(2),
				see_first: text.refine((s) => /^[^.]+\. \S/.test(s), "see_first needs a first sentence"),
			}),
			evry: z.object({ headline: text, subhead: text, cards: z.array(iconCard).length(3) }),
			sending: z.object({ title: text, body: text, link: text, points: z.array(iconCard).length(4) }),
		}),
	}),
	directions: z.tuple([journey], z.unknown()),
});

const parsed = schema.parse(raw);

export const COPY = {
	shared: parsed.shared,
	journey: parsed.directions[0].sections,
};
export type Copy = typeof COPY;

export type LegalCopy = z.infer<typeof legalPage>;
