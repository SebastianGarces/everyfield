import type { ReminderSource, TaskReminders } from "@everyfield/domain/tasks";
import "server-only";
import type { createNotificationService } from "@everyfield/domain/jobs";
import { churchTime, dateText } from "@everyfield/contracts/common";

export function dueText(due: ReminderSource["due"]): string {
	if (due.kind === "undated") return "";
	return due.kind === "timed" ? churchTime(due.at, due.zone) : dateText(due.date);
}

export function taskReminders(notifications: ReturnType<typeof createNotificationService>): TaskReminders {
	return (tx, sources) => {
		const asOf = new Date().toISOString();
		return notifications.syncTaskReminders(
			tx,
			sources.map((s) => {
				const when = dueText(s.due);
				return {
					base: {
						owner: { kind: "plant" as const, id: s.plantId },
						source: { kind: "task" as const, id: s.taskId, revision: s.revision },
						operation: null,
					},
					titles: {
						due: `Task due: ${s.title}`.slice(0, 500),
						overdue: `Task overdue: ${s.title}`.slice(0, 500),
					},
					texts: {
						due: `Due ${when}. "${s.title}" is assigned to you.`.slice(0, 10_000),
						overdue: `Overdue since ${when}. "${s.title}" is assigned to you.`.slice(0, 10_000),
					},
					recipients: s.assigneeIds,
					due: s.due,
					open: s.open && s.assigneeIds.length > 0,
					created: s.created,
					asOf,
				};
			}),
		);
	};
}
