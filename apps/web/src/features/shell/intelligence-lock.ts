export function intelligenceLock(viewer: { discovery: boolean }) {
	return viewer.discovery
		? {
				title: "Plant Intelligence opens when you start your church",
				what: "This is where your church sees how it is growing, phase by phase.",
			}
		: null;
}
