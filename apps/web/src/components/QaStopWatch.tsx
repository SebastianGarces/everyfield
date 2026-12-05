"use client";

import { Alert } from "@everyfield/ui/controls";
import { useSyncExternalStore } from "react";
import { QA_STOP_HEADER, type QaRefusal } from "./qa-stop";

const READS = new Set(["GET", "HEAD", "OPTIONS"]);
let lastWrite: QaRefusal | null = null;

const refusalOf = async (response: Response): Promise<QaRefusal | null> => {
	const kind = response.headers.get(QA_STOP_HEADER);
	if (kind !== "STOP-P0" && kind !== "drive-silent") return null;
	return { kind, message: await response.clone().text() };
};

function watchWrites(changed: () => void): () => void {
	const sent = window.fetch;
	window.fetch = async (...args) => {
		const response = await sent(...args);
		const [input, init] = args;
		const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
		if (response.headers.has(QA_STOP_HEADER) || !READS.has(method)) {
			const next = await refusalOf(response);
			if (next?.message !== lastWrite?.message) {
				lastWrite = next;
				changed();
			}
		}
		return response;
	};
	return () => {
		window.fetch = sent;
	};
}

const lastWriteNow = () => lastWrite;
const notOnServer = () => null;

export function QaStopWatch({
	refusal,
	titles,
}: {
	refusal: QaRefusal | null;
	titles: Readonly<Record<QaRefusal["kind"], string>>;
}) {
	const shown = useSyncExternalStore(watchWrites, lastWriteNow, notOnServer) ?? refusal;
	if (!shown) return null;
	return (
		<Alert role="alert" tone="error" title={titles[shown.kind]} className="rounded-none px-4">
			{shown.message}
		</Alert>
	);
}
