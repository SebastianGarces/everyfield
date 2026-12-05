import { registerHooks, createRequire } from "node:module";
import { AsyncLocalStorage, AsyncResource } from "node:async_hooks";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { captureResult, repeatedShapes, statementShape, statementStep } from "./kinds.cjs";

const root = resolve(fileURLToPath(new URL("../../../", import.meta.url)));
const require = createRequire(root + "/packages/domain/package.json");
const ts = require("typescript");
const frames = new AsyncLocalStorage();
const proc = randomUUID().slice(0, 8);
let issued = 0;
const output = process.env.EVF_WRITE_COUNTS;
const emit = (row) => {
	if (output) appendFileSync(output, JSON.stringify(row) + "\n");
};
const read =
	/^(?:get|read|list|describe|registrationEligible|addressHash|jobVisibility|append|current|registrationIntent|checkAggregateAccess)/;
const factories = {
	createOrganizationAdapter: "organizations",
	settingsApi: "settings",
	createAccountCredentials: "settings",
	createOnboardingProducer: "onboarding",
	createInvitationService: "invitations",
	createSeatService: "seats",
	createIdentityService: "identity",
	createMailService: "mail",
	createNotificationService: "notifications",
	createNotificationProducer: "notifications",
	createLifecycleCleanup: "lifecycle.purge",
	referenceService: "reference",
	messageTemplateInstaller: "reference",
	attemptBudget: "identity.budget",
	createTaskWriter: "tasks",
	createTemplateReader: "tasks",
	createPhaseWriter: "phases",
	createLaunchWriter: "launch",
	createLaunchReader: "launch",
	createPrivateCare: "privateCare",
	createSignals: "signals",
	createFacts: "facts",
	createAssessments: "assessments",
	createAssessmentJob: "assessments.job",
	createRelease: "assessments.release",
	createFollowUpWriter: "followups",
	createAttendanceWriter: "meetings",
	createWikiProducer: "wiki",
};
const standalone = {
	"/packages/domain/src/early-access/index.ts": ["receiveAccessRequest"],
	"/packages/domain/src/people/core.ts": ["withPeopleWrite"],
	"/packages/domain/src/people/duplicates.ts": ["dismissDuplicatePair", "restoreDuplicatePair"],
	"/packages/domain/src/flags/values.ts": ["readFlags", "setFlag"],
	"/packages/domain/src/meetings/core.ts": ["withMeetingsWrite"],
	"/packages/domain/src/meetings/tokens.ts": ["answerRsvpToken"],
	"/packages/domain/src/onboarding/core.ts": ["withOnboardingWrite"],
	"/packages/domain/src/settings/core.ts": ["withSettingsWrite"],
	"/packages/domain/src/tasks/core.ts": ["withTaskWrite"],
	"/packages/domain/src/followups/core.ts": ["withFollowUpWrite"],
	"/packages/domain/src/settings/avatar.ts": ["uploadAvatar"],
	"/packages/domain/src/branding/files.ts": ["uploadBrandAsset", "readBrandAsset"],
	"/packages/domain/src/people/fields/index.ts": ["uploadPersonPhoto"],
	"/packages/domain/src/people/csv/index.ts": [
		"executeBulkImport",
		"signPeopleImport",
		"retryStoredImport",
		"deleteExpiredImportFiles",
	],
	"/packages/domain/src/people/commitments/index.ts": [
		"getCommitmentDownload",
		"signCommitmentDocument",
		"saveCommitmentDocument",
	],
	"/packages/domain/src/settings/deletion.ts": ["issueRestrictedDeletionSession"],
	"/packages/domain/src/oversight/intelligence.ts": [
		"requestIntelligenceRefresh",
		"submitIntelligenceFeedback",
		"claimIntelligenceRefresh",
		"runIntelligenceRefresh",
		"scheduleIntelligenceRefresh",
	],
	"/packages/domain/src/oversight/reference.ts": [
		"writeNetworkReference",
		"validateNetworkReference",
		"activateNetworkReference",
	],
	"/packages/domain/src/jobs/queue.ts": [
		"enqueueJob",
		"enqueueJobs",
		"claimDue",
		"finishClaim",
		"recoverLease",
		"checkpoint",
		"scanPage",
	],
	"/packages/domain/src/jobs/mail.ts": ["claimUnknownMail"],
	"/packages/domain/src/jobs/webhook.ts": ["applyMailCallback", "applyStoredCallback"],
	"/packages/domain/src/jobs/notifications.ts": ["sendDiscoveryAssociationReceipt", "sendOnboardingRelationships"],
};

function outcomeVariant(input) {
	if (input?.target?.kind === "person") return ":person";
	if (input?.outcome === "no_longer_needed") return ":no_longer_needed";
	if (!input?.completeTask) return ":task";
	return input.outcome === "contacted" ? ":contacted_complete" : ":complete";
}

export async function measure(name, body, options = {}) {
	const frame = { name, count: 0, writes: 0, rollbacks: 0, kinds: {}, steps: [], shapes: new Map() };
	const parent = frames.getStore()?.at(-1);
	if (parent && parent.first === undefined) parent.first = name;
	return frames.run([...(frames.getStore() ?? []), frame], async () => {
		const started = performance.now();
		let status = "threw";
		try {
			const result = await body();
			status = result?.status ?? "returned";
			return result;
		} finally {
			const { first, last, steps, shapes, ...measured } = frame;
			const counts = measured.writes > 0 ? { ...measured, steps } : measured;
			const label = options.byFirst && first ? frame.name + ":" + first : frame.name;
			const repeats = repeatedShapes(shapes);
			emit({
				kind: "sample",
				...counts,
				...(Object.keys(repeats).length ? { repeats } : {}),
				name: label,
				status,
				ms: Math.round(performance.now() - started),
			});
		}
	});
}
function decorate(prefix, value) {
	if (typeof value === "function")
		return function (...args) {
			return measure(prefix, () => Reflect.apply(value, this, args));
		};
	for (const key of Object.keys(value)) {
		if (typeof value[key] !== "function" || key === "addressHash" || key === "queued") continue;
		const name = prefix + "." + key,
			fn = value[key];
		emit({ kind: "declaration", name, write: !read.test(key.split(".").at(-1)) });
		value[key] = function (...args) {
			const variant =
				prefix === "settings" && key === "saveSection"
					? ":" + args[2]?.input?.section
					: prefix === "identity" && key === "handle"
						? ":" + new URL(args[0].url).pathname.replace(/^\/api\/auth\//, "")
						: prefix === "followups" && key === "recordOutcome"
							? outcomeVariant(args[2]?.input)
							: "";
			return measure(name + variant, () => Reflect.apply(fn, this, args));
		};
	}
	return value;
}
// The QA outbox table is written only off production (D-3570), so its statements belong to no production budget.
const devOutbox = /\bdev_outbox\b/;
export function observeDatabase(db) {
	const connect = db.$client.connect;
	db.$client.connect = function (callback) {
		return Reflect.apply(connect, this, typeof callback === "function" ? [AsyncResource.bind(callback)] : []);
	};
	db.$client.on("connect", (client) => {
		const query = client.query;
		client.query = function (...args) {
			const text = typeof args[0] === "string" ? args[0] : (args[0]?.text ?? "");
			if (devOutbox.test(text)) return Reflect.apply(query, this, args);
			const values = (typeof args[0] === "string" ? undefined : args[0]?.values) ?? args[1];
			const id = proc + ":" + issued++;
			const store = frames.getStore() ?? [];
			const shape = statementShape(text);
			for (const frame of store) {
				const step = statementStep(text, values, frame.last);
				frame.count++;
				if (step.kind !== "transaction") frame.shapes.set(shape, (frame.shapes.get(shape) ?? 0) + 1);
				frame.kinds[step.kind] = (frame.kinds[step.kind] ?? 0) + 1;
				if (step.kind === "write") frame.writes++;
				if (/^\s*ROLLBACK|^BEGIN \/\* evf:retry \*\//i.test(text)) frame.rollbacks++;
				frame.steps.push({ id, ...step });
				frame.last = undefined;
			}
			return captureResult(
				args,
				(a) => Reflect.apply(query, this, a),
				(seen) => {
					for (const frame of store) frame.last = seen;
				},
			);
		};
	});
	return db;
}
function measureWrapper(name, body) {
	const outer = frames.getStore()?.at(-1);
	return outer ? measure(name + ":" + outer.name, body) : measure(name, body, { byFirst: true });
}
globalThis.__evfWriteCounts = { measure, measureWrapper, decorate, observeDatabase };

export function instrument(path, source, listed) {
	const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true),
		edits = [];
	const names = (listed ?? standalone)[path.slice(root.length)] ?? [],
		declared = new Set();
	const localAliases = path.endsWith("/jobs/notifications.ts") ? { enqueueMany: "notifications.enqueueMany" } : {};
	function walk(n) {
		if (ts.isReturnStatement(n) && n.expression) {
			let ancestor = n.parent;
			while (
				ancestor &&
				!ts.isFunctionDeclaration(ancestor) &&
				!ts.isArrowFunction(ancestor) &&
				!ts.isMethodDeclaration(ancestor) &&
				!ts.isFunctionExpression(ancestor)
			)
				ancestor = ancestor.parent;
			const name = ancestor?.name?.getText(ast),
				prefix = factories[name];
			if (prefix)
				edits.push(
					[n.expression.getStart(ast), ` (globalThis.__evfWriteCounts.decorate(${JSON.stringify(prefix)},`],
					[n.expression.end, "))"],
				);
		}
		if (
			ts.isFunctionDeclaration(n) &&
			n.name &&
			n.body &&
			(names.includes(n.name.getText(ast)) || localAliases[n.name.getText(ast)])
		) {
			const name =
				localAliases[n.name.getText(ast)] ??
				path
					.slice(root.length + 1)
					.replace(/^packages\/domain\/src\/|^apps\/web\/src\/server\//, "")
					.replace(/\.ts$/, "") +
					"." +
					n.name.getText(ast);
			edits.push(
				[
					n.body.getStart(ast) + 1,
					`return await globalThis.__evfWriteCounts.measureWrapper(${JSON.stringify(name)},async()=>{`,
				],
				[n.body.end - 1, "});"],
			);
			emit({ kind: "declaration", name, write: true });
			declared.add(n.name.getText(ast));
		}
		ts.forEachChild(n, walk);
	}
	walk(ast);
	for (const [offset, text] of edits.sort((a, b) => b[0] - a[0]))
		source = source.slice(0, offset) + text + source.slice(offset);
	const objects = {
		"/packages/domain/src/people/people.ts": { peopleWriter: "people", accountPersonProducer: "accountPerson" },
		"/packages/domain/src/people/fields/index.ts": { personFields: "people" },
		"/packages/domain/src/people/assessments/index.ts": { assessments: "people" },
		"/packages/domain/src/people/interviews/index.ts": { interviews: "people" },
		"/packages/domain/src/people/commitments/index.ts": { commitments: "people" },
		"/packages/domain/src/people/merge/index.ts": { peopleMerge: "people" },
		"/packages/domain/src/people/unmerge/index.ts": { peopleUnmerge: "people" },
		"/packages/domain/src/people/corrections/index.ts": { recordCorrections: "people" },
		"/packages/domain/src/meetings/meetings.ts": { meetingsWriter: "meetings" },
		"/packages/domain/src/meetings/guests.ts": { guestsWriter: "meetings" },
		"/packages/domain/src/meetings/venues.ts": { venuesWriter: "venues" },
		"/packages/domain/src/meetings/analytics.ts": { attendanceReader: "meetings" },
		"/packages/domain/src/teams/commands.ts": { teamsWriter: "teams" },
		"/packages/domain/src/communication/writer.ts": { communicationWriter: "communication" },
		"/packages/domain/src/teams/responsibilities/reads.ts": { responsibilityReader: "teams" },
		"/packages/domain/src/documents/reads.ts": { documentsReader: "documents" },
		"/packages/domain/src/documents/writes.ts": { documentsWriter: "documents" },
		"/packages/domain/src/branding/reads.ts": { brandReader: "brand" },
		"/packages/domain/src/branding/writes.ts": { brandWriter: "brand" },
		"/packages/domain/src/teams/responsibilities/writes.ts": { responsibilityWriter: "teams" },
		"/packages/domain/src/teams/training/commands.ts": { trainingWriter: "teams" },
		"/packages/domain/src/teams/training/reads.ts": { trainingReader: "teams" },
		"/packages/domain/src/meetings/roster.ts": { rosterWriter: "meetings" },
		"/packages/domain/src/phases/reads.ts": { phaseReader: "phases" },
		"/packages/domain/src/dashboard/index.ts": { dashboardWriter: "dashboard" },
		"/packages/domain/src/organizations/pipeline.ts": { pipelineWriter: "pipeline" },
		"/packages/domain/src/organizations/data.ts": { pipelineDataWriter: "pipeline" },
		"/packages/domain/src/organizations/import.ts": { pipelineImportWriter: "pipeline" },
		"/packages/domain/src/organizations/reviews.ts": { reviewWriter: "pipeline" },
		"/packages/domain/src/organizations/programs.ts": { programWriter: "programs" },
		"/packages/domain/src/organizations/residency.ts": { residentWriter: "residency" },
		"/packages/domain/src/feedback/index.ts": { feedbackWriter: "feedback" },
	};
	for (const [name, prefix] of Object.entries(objects[path.slice(root.length)] ?? {}))
		source += `\nglobalThis.__evfWriteCounts.decorate(${JSON.stringify(prefix)},${name});`;
	const missing = names.filter((name) => !declared.has(name));
	if (missing.length)
		throw Error(
			`Statement counter lists ${missing.join(", ")} for ${path.slice(root.length + 1)}, which declares no such function`,
		);
	return source;
}

registerHooks({
	load(url, context, next) {
		const loaded = next(url, context);
		if (!output || !url.startsWith("file:") || url.includes("/node_modules/")) return loaded;
		const path = fileURLToPath(url);
		if (!path.startsWith(root + "/")) return loaded;
		let source = typeof loaded.source === "string" ? loaded.source : loaded.source?.toString();
		if (!source) return loaded;
		if (path === root + "/packages/db/src/client.ts") {
			const pattern = /return drizzle\(\{\s*client:\s*pool,\s*schema\s*\}\);?/;
			if (!pattern.test(source)) throw Error("Statement counter must observe createDatabase's real pool");
			source = source.replace(
				pattern,
				"return globalThis.__evfWriteCounts.observeDatabase(drizzle({client:pool,schema}));",
			);
		} else if (
			path.includes("/packages/reference/src/") ||
			path.includes("/packages/domain/src/") ||
			path.includes("/apps/web/src/server/jobs/") ||
			path === root + "/tests/integration/settings/settings-api.mts"
		) {
			source = instrument(path, source);
		}
		return { ...loaded, source };
	},
});
