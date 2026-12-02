import type { EvryActor } from "../context/actor.ts";
import { CALENDAR_READS } from "../adapters/calendar/reads/index.ts";
import { COMMUNICATION_READS } from "../adapters/communication/reads/index.ts";
import { FOLLOWUP_READS } from "../adapters/followups/reads/index.ts";
import { ASSESSMENT_INTELLIGENCE_READS, PHASE_READS, SIGNAL_READS } from "../adapters/intelligence/reads/index.ts";
import { MEETINGS_READS } from "../adapters/meetings/reads/index.ts";
import { WORKFLOW_READS } from "../adapters/meetings/reads/workflows.ts";
import { DOCUMENTS_READS } from "../adapters/documents/reads/index.ts";
import { NOTIFICATION_READS } from "../adapters/notifications/reads/index.ts";
import { ORGANIZATION_READS } from "../adapters/people-organization/reads/index.ts";
import { PEOPLE_READS } from "../adapters/people/reads/index.ts";
import { TASK_READS } from "../adapters/tasks/reads/index.ts";
import { UP_NEXT_READS } from "../adapters/tasks/reads/upnext.ts";
import { ASSESSMENT_READS } from "../adapters/people-assessments/reads/index.ts";
import { TEAMS_READS } from "../adapters/teams/reads/index.ts";
import { ONBOARDING_READS } from "../adapters/onboarding/reads/index.ts";
import { DASHBOARD_READS } from "../adapters/dashboard/reads/index.ts";
import { FEEDBACK_READS } from "../adapters/feedback/reads/index.ts";
import { PIPELINE_READS } from "../adapters/pipeline/reads/index.ts";
import { OVERSIGHT_READS } from "../adapters/oversight/reads/index.ts";
import { WIKI_READS } from "../adapters/wiki/reads/index.ts";
import { LAUNCH_READS } from "../adapters/launch/reads/index.ts";
import { allowedWrites, everyOperation, type Offered } from "../proposals/store.ts";
import {
	CONNECTION_READS,
	GEOGRAPHY_READS,
	SEAT_READS,
	SETTINGS_READS,
	SHARING_READS,
} from "../adapters/settings/index.ts";
import { worded, type ReadAdapter } from "./types.ts";

export const READ_DOMAINS = {
	people: PEOPLE_READS,
	peopleOrganization: ORGANIZATION_READS,
	peopleAssessments: ASSESSMENT_READS,
	communication: COMMUNICATION_READS,
	tasks: [...TASK_READS, ...UP_NEXT_READS],
	followups: FOLLOWUP_READS,
	notifications: NOTIFICATION_READS,
	teams: TEAMS_READS,
	phases: PHASE_READS,
	signals: SIGNAL_READS,
	meetings: MEETINGS_READS,
	workflows: WORKFLOW_READS,
	seats: SEAT_READS,
	sharing: SHARING_READS,
	onboarding: ONBOARDING_READS,
	dashboard: DASHBOARD_READS,
	feedback: FEEDBACK_READS,
	pipeline: PIPELINE_READS,
	intelligence: ASSESSMENT_INTELLIGENCE_READS,
	oversight: OVERSIGHT_READS,
	calendar: CALENDAR_READS,
	wiki: WIKI_READS,
	documents: DOCUMENTS_READS,
	launch: LAUNCH_READS,
	connections: CONNECTION_READS,
	settings: SETTINGS_READS,
	geography: GEOGRAPHY_READS,
} as const satisfies Record<string, readonly Pick<ReadAdapter<unknown>, "operation" | "description" | "allowed">[]>;

export const SELECT_RETURNED_ROWS = "evry.selectReturnedRows";
export const COMPOSE_READS = "evry.composeReads";
export const READ_DRAFT = "evry.readDraft";
export const UPDATE_DRAFT = "evry.updateDraft";
export const READ_REVIEW = "evry.readReview";

export const MEMBER_PHASES =
	"Your Member seat does not include the church's phase journey. Ask an Owner or Admin if you need it.";
export const MEMBER_INTELLIGENCE =
	"Your Member seat does not include the church's Plant Intelligence. Only an Owner or Admin can read it or ask for a refresh.";

export function readCatalog(actor: EvryActor, offered: Offered = everyOperation) {
	const domains = Object.entries(READ_DOMAINS)
		.map(([domain, adapters]) => ({
			domain,
			operations: (adapters as readonly ReadAdapter<unknown>[])
				.filter((a) => offered(a.operation) && a.allowed(actor))
				.map((a) => worded(actor, a))
				.map((a) => ({ operation: a.operation, description: a.description })),
		}))
		.filter((d) => d.operations.length > 0);
	return {
		context: actor.contextKind,
		domains,
		selection: domains.length > 0 ? [SELECT_RETURNED_ROWS] : [],
		reviewedWrites: allowedWrites(actor, offered).map((w) => ({
			operation: w.operation,
			description: (actor.role === "member" && w.memberDescription) || w.description,
		})),
		withheld: actor.owner.kind === "plant" && actor.role === "member" ? [MEMBER_PHASES, MEMBER_INTELLIGENCE] : [],
	};
}
export type Catalog = ReturnType<typeof readCatalog>;
