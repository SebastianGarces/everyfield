export function lengthLimitText(length: number, max: number, cut: boolean): string {
	if (length >= max) return cut ? `Pasted text was cut to ${max} characters.` : `${max} characters is the limit.`;
	return length >= Math.ceil(max * 0.9) ? `${length} / ${max}` : "";
}
