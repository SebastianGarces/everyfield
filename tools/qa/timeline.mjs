export function timeline(name, now = () => performance.now()) {
	const start = now();
	const lines = [];
	function add(label) {
		const seconds = Math.floor((now() - start) / 1000);
		const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
		lines.push(`- ${time}  ${label}`);
	}
	return {
		step: add,
		problem: (description) => add("**Problem** — " + description),
		markdown: () => `# [${name}.mp4](${name}.mp4)\n\n${lines.join("\n")}\n`,
	};
}
