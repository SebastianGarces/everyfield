export function timeline(name, now = () => performance.now()) {
	const start = now();
	const marks = [];
	function add(label) {
		marks.push({ elapsed: now() - start, label });
	}
	return {
		step: add,
		problem: (description) => add("**Problem** — " + description),
		// Playwright rounds each frame to a whole number of video ticks. Align
		// the two clocks at both ends so that rounding doesn't accumulate.
		markdown(elapsedMs, videoSeconds) {
			const lines = marks.map(({ elapsed, label }) => {
				const seconds = Math.floor((elapsed * videoSeconds) / elapsedMs);
				const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
				return `- ${time}  ${label}`;
			});
			return `# [${name}.mp4](${name}.mp4)\n\n${lines.join("\n")}\n`;
		},
	};
}
