import { privateNoStore } from "./cache-control.ts";

export const seeOther = (path: string) =>
	new Response(null, { status: 303, headers: { ...privateNoStore, Location: path } });

export const missingPage = () => seeOther("/missing");
