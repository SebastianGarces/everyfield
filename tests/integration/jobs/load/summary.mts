import type { LoadResult } from "./harness.mts";

const TERMINAL = new Set(["succeeded", "failed", "cancelled", "superseded"]);

export type Row = {
	church: string;
	kind: string;
	queued: number;
	succeeded: number;
	failed: number;
	other: number;
	open: number;
	lagMax: number | null;
	lagP50: number | null;
	last: number | null;
};

const percentile = (values: number[], p: number) => {
	if (!values.length) return null;
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))]!;
};

export function summarize(result: LoadResult) {
	const touched = new Set(result.interruptions.map((i) => i.job));
	const end = result.ticks.length;
	const later = result.jobs.filter((j) => j.eligible >= end && j.state === "ready").length;
	const groups = new Map<string, LoadResult["jobs"]>();
	for (const job of result.jobs.filter((j) => !(j.eligible >= end && j.state === "ready"))) {
		const key = `${job.church}\t${job.kind}`;
		groups.set(key, [...(groups.get(key) ?? []), job]);
	}
	const rows: Row[] = [...groups.entries()]
		.map(([key, jobs]) => {
			const [church, kind] = key.split("\t") as [string, string];
			const clean = jobs.filter(
				(j) =>
					j.state === "succeeded" && j.finished !== null && !touched.has(j.id) && j.code === null && j.attempts <= 1,
			);
			const lags = clean.map((j) => j.finished! - j.eligible);
			return {
				church,
				kind,
				queued: jobs.length,
				succeeded: jobs.filter((j) => j.state === "succeeded").length,
				failed: jobs.filter((j) => j.state === "failed").length,
				other: jobs.filter((j) => TERMINAL.has(j.state) && j.state !== "succeeded" && j.state !== "failed").length,
				open: jobs.filter((j) => !TERMINAL.has(j.state)).length,
				lagMax: lags.length ? Math.max(...lags) : null,
				lagP50: percentile(lags, 0.5),
				last: clean.length ? Math.max(...clean.map((j) => j.finished!)) : null,
			};
		})
		.sort((a, b) => a.kind.localeCompare(b.kind) || a.church.localeCompare(b.church));
	const saturation = Object.fromEntries(
		Object.entries(result.limits).map(([kind, limit]) => [
			kind,
			result.ticks.filter((t) => (t.claims[kind] ?? 0) >= limit).map((t) => t.tick),
		]),
	);
	const failures = result.jobs
		.filter((j) => j.state !== "succeeded" && !(j.eligible >= end && j.state === "ready"))
		.map((j) => ({ church: j.church, kind: j.kind, state: j.state, code: j.code }));
	const recovered = result.interruptions.map((i) => {
		const job = result.jobs.find((j) => j.id === (i.retriedAs ?? i.job));
		return { ...i, state: job?.state ?? "missing", attempts: job?.attempts ?? 0, finished: job?.finished ?? null };
	});
	return {
		shape: result.shape,
		ticksRun: result.ticks.length,
		later,
		rows,
		saturation,
		failures,
		recovered,
		effects: result.effects,
		stale: result.stale,
		operator: result.operator,
	};
}
export type Summary = ReturnType<typeof summarize>;

export function table(s: Summary) {
	const pad = (v: unknown, n: number) => String(v ?? "-").padEnd(n);
	const lines = [
		`ticks run: ${s.ticksRun}, one simulated minute each; ${s.later} jobs not yet due (meeting reminders days ahead) left out`,
		"",
		[
			pad("kind", 21),
			pad("church", 7),
			pad("queued", 7),
			pad("ok", 5),
			pad("failed", 7),
			pad("ended", 6),
			pad("open", 5),
			pad("lag p50", 8),
			pad("lag max", 8),
			"last tick",
		].join(""),
		...s.rows.map((r) =>
			[
				pad(r.kind, 21),
				pad(r.church, 7),
				pad(r.queued, 7),
				pad(r.succeeded, 5),
				pad(r.failed, 7),
				pad(r.other, 6),
				pad(r.open, 5),
				pad(r.lagP50, 8),
				pad(r.lagMax, 8),
				r.last ?? "-",
			].join(""),
		),
		"",
		"saturated ticks (claims reached the per-tick limit):",
		...Object.entries(s.saturation).map(([k, t]) => `  ${pad(k, 21)}${t.length ? t.join(",") : "none"}`),
		"",
		"interrupted and recovered:",
		...s.recovered.map(
			(r) =>
				`  ${pad(r.kind, 21)}${pad(r.church, 7)}${pad(r.state, 10)}attempts ${r.attempts}, finished tick ${r.finished ?? "-"} (${r.how})`,
		),
		"",
		"ended other than succeeded, or still open:",
		...s.failures.map((f) => `  ${pad(f.kind, 21)}${pad(f.church, 7)}${pad(f.state, 10)}${f.code ?? ""}`),
		"",
		"effects (expected / actual):",
		...Object.entries(s.effects).map(([k, e]) => `  ${pad(k, 32)}${e.expected} / ${e.actual}`),
		"",
		`stale worker could not publish: ${JSON.stringify(s.stale)}`,
	];
	return lines.join("\n");
}
