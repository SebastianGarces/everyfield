"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { QA_STOP_HEADER } from "./qa-stop";

const READS = new Set(["GET", "HEAD", "OPTIONS"]);
let lastWriteRefused = false;

function watchWrites(changed: () => void): () => void {
	const sent = window.fetch;
	window.fetch = async (...args: Parameters<typeof fetch>) => {
		const response = await sent(...args);
		const [input, init] = args;
		const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
		const refused = response.headers.has(QA_STOP_HEADER);
		if (refused || !READS.has(method)) {
			if (lastWriteRefused !== refused) {
				lastWriteRefused = refused;
				changed();
			}
		}
		return response;
	};
	return () => {
		window.fetch = sent;
	};
}

const refusedNow = () => lastWriteRefused;
const notOnServer = () => false;

export function QaStopWatch({ stopped, children }: { stopped: boolean; children: ReactNode }) {
	const refused = useSyncExternalStore(watchWrites, refusedNow, notOnServer);
	return stopped || refused ? children : null;
}
