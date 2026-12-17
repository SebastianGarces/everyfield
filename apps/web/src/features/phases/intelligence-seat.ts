export const noPlant = {
	title: "Plant Intelligence belongs to a church plant",
	children: "Your account has no current seat in a church plant, so there is no journey to show here.",
};

export function intelligenceSeat<T extends { role: "owner" | "admin" | "member" }>(
	viewer: T | null,
	page: "assessment" | "journey" | "trends",
) {
	if (!viewer) return { blocked: noPlant };
	if (viewer.role !== "member") return { viewer };
	return {
		blocked:
			page === "journey"
				? {
						title: "The journey is for Owners and Admins",
						children:
							"Your Member seat does not include the church's phase journey. Ask an Owner or Admin if you need it.",
					}
				: {
						title: "Plant Intelligence is for Owners and Admins",
						children:
							"Your Member seat does not include the church's Plant Intelligence. Ask an Owner or Admin if you need it.",
					},
	};
}
