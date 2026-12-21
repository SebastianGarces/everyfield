export function timeline(now = () => performance.now()) {
	const start = now();
	const marks = [];
	function add(kind, text) {
		marks.push({ elapsed: now() - start, kind, text });
	}
	return {
		step: (text) => add("step", text),
		problem: (text) => add("problem", text),
		finish(elapsedMs, videoSeconds) {
			return marks.map(({ elapsed, kind, text }) => ({
				at_s: Number(((elapsed * videoSeconds) / elapsedMs).toFixed(2)),
				kind,
				text,
			}));
		},
	};
}

export function section(clip, marks) {
	const lines = marks.map(({ at_s, kind, text }) => {
		const time = [Math.floor(at_s / 60), Math.floor(at_s % 60)].map((n) => String(n).padStart(2, "0")).join(":");
		return `- ${time}  ${kind === "problem" ? "**Problem** — " : ""}${text}`;
	});
	return `
## ${clip.id} · ${clip.title}

[${clip.file}](${clip.file}) · ${clip.seat} · ${clip.scenario} · ${clip.check_id} · ${clip.viewport} · ${clip.duration_s} s · ${clip.recorded_at}${clip.screenshot ? ` · [Final screenshot](${clip.screenshot})` : ""}

${clip.description}

${lines.join("\n")}
${clip.issues.length ? "" : "\nNo problems observed.\n"}`;
}
