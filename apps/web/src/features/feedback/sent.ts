import type { OwnFeedback, SubmittedFeedback } from "@everyfield/contracts/feedback";

export type SentRow = OwnFeedback & { description?: string };

const listeners = new Set<(item: SentRow) => void>();

export function watchSent(listener: (item: SentRow) => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function feedbackSent({ id, submittedAt, category }: SubmittedFeedback, description: string) {
	for (const listener of listeners)
		listener({ id, submittedAt, category, status: "new", publicUrl: null, description });
}
