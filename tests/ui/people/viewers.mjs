const blocked = "People is not part of your seat";
const discovery = "People opens when you start your church";
export const viewers = [
	["ML", "Member leading a team", "read"],
	["MB", "Member without team leadership", "read"],
	["OD", "organization director", blocked],
	["OM", "organization staff member", blocked],
	["RD", "residency director", blocked],
	["DS", "Discovery planter", discovery],
	["RS", "linked resident", discovery],
	["XT", "another plant's Owner", "Person not found"],
	["SO", "signed-out visitor", "signin"],
	["TR", "feedback triager", blocked],
];
