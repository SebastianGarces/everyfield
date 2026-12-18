import type { OwnFeedback, SubmittedFeedback } from "@everyfield/contracts/feedback";

type SentRow = OwnFeedback & { description: string };
const listeners = new Set<(item: SentRow) => void>();

export function sentFeedback() {
	let recent: SentRow[] = [];
	return {
		snapshot: () => recent,
		subscribe(changed: () => void) {
			const receive = (item: SentRow) => {
				recent = [item, ...recent.filter((row) => row.id !== item.id)];
				changed();
			};
			listeners.add(receive);
			return () => {
				listeners.delete(receive);
			};
		},
	};
}

export function feedbackSent({ id, submittedAt, category }: SubmittedFeedback, description: string) {
	for (const listener of listeners)
		listener({ id, submittedAt, category, status: "new", publicUrl: null, description });
}
