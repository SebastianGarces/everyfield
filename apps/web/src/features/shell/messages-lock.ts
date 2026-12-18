export function messagesLock(discovery: boolean) {
	if (!discovery) return null;
	return {
		kind: "discovery",
		title: "Messages opens when you start your church",
	} as const;
}
