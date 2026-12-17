import { setTimeout as delay } from "node:timers/promises";

const limitSeconds = 15;

export async function runSteps(index, run) {
	const controller = new AbortController();
	const { signal } = controller;
	const { promise, resolve } = Promise.withResolvers();
	let current;
	function expire() {
		const message = `Stopped after ${limitSeconds}s on ${current ?? "the opening step"}`;
		index.problem(message);
		resolve(message);
		controller.abort();
	}
	let timer = setTimeout(expire, limitSeconds * 1000);
	function step(text) {
		signal.throwIfAborted();
		if (text === current) return;
		current = text;
		index.step(text);
		clearTimeout(timer);
		timer = setTimeout(expire, limitSeconds * 1000);
	}
	const wait = (ms) => delay(ms, undefined, { signal });
	try {
		return await Promise.race([promise, run({ step, wait }).then(() => null)]);
	} finally {
		clearTimeout(timer);
	}
}
