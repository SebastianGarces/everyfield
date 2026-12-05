export const countWord = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

export const counted = (n: number, one: string, many = `${one}s`) =>
	`${n.toLocaleString("en-US")} ${countWord(n, one, many)}`;

export function namesText(names: readonly string[], total = names.length, shown = 3) {
	const head = names.slice(0, shown).map((n) => `“${n}”`);
	const rest = total - head.length;
	if (rest > 0) return `${head.join(", ")} and ${rest} more`;
	return head.length < 2 ? head.join("") : `${head.slice(0, -1).join(", ")} and ${head.at(-1)}`;
}
