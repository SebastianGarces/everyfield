import { privateNoStore } from "./cache-control.ts";

export const MISSING_PAGE = "/missing";

export const seeOther = (path: string) =>
	new Response(null, { status: 303, headers: { ...privateNoStore, Location: path } });

export const missingPage = () => seeOther(MISSING_PAGE);
