import assert from "node:assert/strict";
import { sameAsMissing } from "./app.mjs";

const NOT_AVAILABLE = "This page is not available";

function control(s, spec) {
	const [kind, ...rest] = spec.split(":");
	const name = rest.join(":");
	if (!name) return s.main().getByText(spec).filter({ visible: true });
	return s.main().getByRole(kind, { name, exact: true }).filter({ visible: true });
}

export function opens(role, screen, path, heading, { has = [], lacks = [] } = {}) {
	const parts = [`heading "${heading}"`, ...has.map((h) => `shows ${h}`), ...lacks.map((l) => `no ${l}`)];
	return {
		role,
		screen,
		action: `open ${path}`,
		expect: parts.join(", "),
		async run({ as }) {
			const s = await (await as(role)).go(path);
			assert.equal(await s.heading(), heading);
			for (const spec of has) await control(s, spec).first().waitFor({ timeout: 10_000 });
			for (const spec of lacks) assert.equal(await control(s, spec).count(), 0, `${spec} is offered`);
		},
	};
}

export function refused(role, screen, path) {
	const asMissing = /[0-9a-f]{8}-[0-9a-f]{4}-/.test(path);
	return {
		role,
		screen,
		action: `paste ${path}`,
		expect: `refused: heading "${NOT_AVAILABLE}"${asMissing ? ", same page as a made-up id" : ""}`,
		async run({ as }) {
			const s = await as(role);
			if (asMissing) await sameAsMissing(s, path);
			else await s.go(path);
			assert.equal(await s.heading(), NOT_AVAILABLE);
		},
	};
}

export function evryEntry(role, path, offered) {
	return {
		role,
		screen: "Evry",
		action: `look for Ask Evry on ${path}`,
		expect: offered ? "Ask Evry offered" : "no Ask Evry",
		async run({ as }) {
			const s = await (await as(role)).go(path);
			const button = s.page.getByRole("button", { name: "Ask Evry" }).filter({ visible: true });
			if (offered) {
				await button.first().waitFor({ timeout: 10_000 });
				await button.first().click();
				await s.page
					.getByRole("textbox", { name: /Ask Evry|Message Evry/i })
					.first()
					.waitFor({ timeout: 10_000 });
				await s.page.keyboard.press("Escape");
			} else assert.equal(await button.count(), 0, "Ask Evry is offered");
		},
	};
}

export function act(role, screen, action, expect, run) {
	return { role, screen, action, expect, run };
}

import { EVRY_CORE_ROWS } from "./evry-core.mjs";
import { EVRY_ORG_ROWS } from "./evry-org.mjs";
import { EVRY_REST_ROWS } from "./evry-rest.mjs";
import { MEMBER_ROWS } from "./member.mjs";
import { DIRECTOR_ROWS, DISCOVERY_ROWS } from "./others.mjs";
import { OWNER_ROWS } from "./owner.mjs";
import { COUNT_ROWS, PRIVATE_ROWS, SEARCH_ROWS } from "./privacy.mjs";
import { FILE_ROWS } from "./files.mjs";

export const ROWS = [
	...OWNER_ROWS,
	...MEMBER_ROWS,
	...DISCOVERY_ROWS,
	...DIRECTOR_ROWS,
	...SEARCH_ROWS,
	...COUNT_ROWS,
	...PRIVATE_ROWS,
	opens("owner", "Overview", "/overview", "Overview", { has: ["region:Key numbers", "button:Add person"] }),
	opens("member", "Overview", "/overview", "Overview", {
		has: ["heading:What you can do here"],
		lacks: ["button:Add person", "link:Import people"],
	}),
	opens("member", "People", "/people", "People", {
		has: ["searchbox:Search people"],
		lacks: ["button:Add person", "link:Import CSV"],
	}),
	opens("member", "Meetings", "/meetings", "Meetings", { lacks: ["button:Plan a meeting"] }),
	opens("member", "Ministries", "/ministries", "Ministries", {
		lacks: ["button:New ministry", "button:Set up from templates"],
	}),
	opens("member", "Messages", "/communication", "Messages", { lacks: ["button:New message", "radio:Your address"] }),

	opens("discovery", "Discovery home", "/my-discovery", "Welcome, Jo", {
		has: ["heading:Foundations", "heading:Starter steps", "heading:Your documents", "button:Ask Evry"],
	}),
	opens("discovery", "Documents", "/documents", "Documents", {
		has: ["link:Questions for my sending church", "link:Notes on my calling"],
	}),
	opens("discovery", "Tasks", "/tasks", "Tasks", { has: ["heading:Starter steps"], lacks: ["button:New task"] }),
	opens("discovery", "Wiki", "/wiki", "Wiki", { has: ["searchbox:Search the wiki"] }),
	opens("discovery", "People", "/people", "People", {
		has: ["heading:People opens when you start your church"],
		lacks: ["table:People", "searchbox:Search people"],
	}),
	...Object.entries({
		"/meetings": "Meetings",
		"/tasks/follow-ups": "Tasks",
		"/ministries": "Ministries",
		"/launch": "Launch",
	}).map(([path, heading]) => opens("discovery", "church screens", path, heading)),
	refused("discovery", "Network oversight", "/network"),
	refused("discovery", "Pipeline", "/organization/pipeline"),

	opens("sending", "Oversight", "/network", "Grace Church (QA)", { has: ["region:Your church plants"] }),
	opens("sending", "Intelligence", "/network/intelligence", "Grace Church (QA) Intelligence"),
	opens("sending", "Wiki", "/wiki", "Wiki", { has: ["Designated Giving Policies (Grace Church (QA))"] }),
	refused("sending", "Sending churches", "/network/sending-churches"),
	refused("sending", "Residency", "/my-residency"),
	opens("graceOwner", "Pipeline", "/organization/pipeline", "Pipeline"),
	opens("graceOwner", "Programs", "/organization/pipeline/programs", "Pipeline", {
		has: ["link:Church planting residency"],
	}),
	opens("graceAdmin", "Pipeline", "/organization/pipeline", "Pipeline"),
	opens("graceDirector", "Programs", "/organization/pipeline/programs", "Pipeline", {
		has: ["link:Church planting residency"],
	}),

	opens("network", "Oversight", "/network", "Harvest Network (QA)", {
		has: ["region:Church plants", "navigation:Network views"],
	}),
	opens("network", "Network Intelligence", "/network/intelligence", "Network Intelligence"),
	opens("network", "Sending churches", "/network/sending-churches", "Sending churches"),
	refused("network", "Residency", "/my-residency"),

	opens("resident", "My residency", "/my-residency", "My residency", {
		has: ["heading:Church planting residency", "link:Change what you share"],
	}),
	refused("resident", "Oversight", "/network"),
	refused("resident", "Pipeline", "/organization/pipeline"),
	refused("resident", "Intelligence", "/network/intelligence"),
	opens("endedResident", "My residency", "/my-residency", "My residency", {
		has: ["heading:You’re no longer linked to a residency", "link:Back to Discovery"],
		lacks: ["heading:Church planting residency"],
	}),
	refused("endedResident", "Pipeline", "/organization/pipeline"),

	refused("owner", "Oversight", "/network"),
	refused("owner", "Pipeline", "/organization/pipeline"),
	refused("owner", "Residency", "/my-residency"),

	...["owner", "member", "discovery", "sending", "network", "resident"].map((role) =>
		evryEntry(
			role,
			{
				owner: "/overview",
				member: "/people",
				discovery: "/my-discovery",
				sending: "/network",
				network: "/network",
				resident: "/my-residency",
			}[role],
			true,
		),
	),
	evryEntry("owner", "/me/check-in", false),
	evryEntry("visitor", "/privacy", false),
	...EVRY_CORE_ROWS,
	...EVRY_REST_ROWS,
	...EVRY_ORG_ROWS,
	...FILE_ROWS,
];
