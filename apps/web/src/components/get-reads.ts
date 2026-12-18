import type { ReadFailure, ReadRefusal, ReadsHandler } from "../server/platform/reads.ts";
import { lost, type Lost } from "@everyfield/contracts/common";

export type { ReadFailure, ReadRefusal } from "../server/platform/reads.ts";

type Wire<H> = H extends ReadsHandler<infer W, string> ? W : never;
type SignedOut<H> = H extends ReadsHandler<unknown, infer C> ? C : never;
type Entry = { input: unknown; result: unknown };
type Args<E extends Entry> = undefined extends E["input"] ? [input?: E["input"]] : [input: E["input"]];

export type ReadResult<R, C extends string> = R | ReadRefusal<C> | ReadFailure | Lost;

const refusedByRead = <C extends string>(r: unknown): r is ReadRefusal<C> =>
	typeof r === "object" && r !== null && "route" in r && r.route === true && "status" in r && r.status === "refused";

export async function refusalAs<T, C extends string, F>(
	read: Promise<T | ReadRefusal<C>>,
	reply: (refusal: ReadRefusal<C>) => F,
): Promise<Exclude<T, ReadRefusal<C>> | F> {
	const r = await read;
	return refusedByRead<C>(r) ? reply(r) : (r as Exclude<T, ReadRefusal<C>>);
}

export function readsFrom<H extends ReadsHandler<Record<string, Entry>, string>>(
	path: string,
	signedOut?: SignedOut<H>,
) {
	return async function get<K extends keyof Wire<H> & string>(
		what: K,
		...[input]: Args<Wire<H>[K]>
	): Promise<Wire<H>[K]["result"] | ReadRefusal<SignedOut<H>> | ReadFailure | Lost> {
		const params = new URLSearchParams({ what });
		if (input !== undefined) params.set("in", JSON.stringify(input));
		try {
			const r = await fetch(`${path}?${params}`, { cache: "no-store" });
			if (signedOut !== undefined && r.redirected && new URL(r.url).pathname === "/signin")
				return { status: "refused", code: signedOut, route: true };
			if (r.ok) return await r.json();
			return r.status === 500 ? { status: "failed" } : lost;
		} catch {
			return lost;
		}
	};
}
