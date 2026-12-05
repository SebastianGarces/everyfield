import type { WorkspaceDeletionNotice } from "@everyfield/domain/settings";

export function deadline(at: string, timeZone: string) {
	const text = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeStyle: "short", timeZone }).format(
		new Date(at),
	);
	return `${text} (${timeZone})`;
}

export function workspaceDeletionContent(
	notice: WorkspaceDeletionNotice,
	recipient: WorkspaceDeletionNotice["recipients"][number],
	origin: string,
) {
	const church = notice.plant.name,
		owner = notice.requester.name;
	if (notice.kind === "cancelled")
		return {
			subject: `${church} is no longer being deleted`,
			text: `${owner} cancelled the deletion of ${church}'s account on Everyfield. The church is back.\n\nSign in to Everyfield again to use it.`,
			settingsLink: false as const,
		};
	const until = deadline(notice.cancelUntil, recipient.timeZone ?? notice.plant.timeZone);
	const keep =
		recipient.accountId === notice.requester.accountId
			? `To keep the account, go to ${new URL("/workspace-deletion", origin).href}, sign in with your email and password, and choose "Keep the church plant account".`
			: `To keep the account, contact ${owner}, the church's Owner.`;
	return {
		subject: `${church} is scheduled for deletion`,
		text: `${owner} asked to delete ${church}'s account on Everyfield.\n\nChurch access is paused for everyone until ${until}. Only ${owner}, the Owner who asked, can cancel the deletion before then.\n\n${keep}`,
		settingsLink: false as const,
	};
}
