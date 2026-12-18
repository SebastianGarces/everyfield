export const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const P = (t: number, a: number, d: number) => clamp((t - a) / d);
export const out = (p: number) => 1 - Math.pow(1 - p, 3);
export const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export type Frame = readonly [x: number, y: number, s: number, o: number];
export const transformOf = (x: number, y: number, s: number) =>
	"translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)" + (s === 1 ? "" : " scale(" + s.toFixed(4) + ")");

export const rise = (t: number, at: number, R = 1): Frame => {
	const p = out(P(t, at, 420));
	return [0, (1 - p) * 8, 1, p * R];
};
