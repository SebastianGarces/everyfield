import "server-only";
import { organizationSeat } from "@/server/request-context";
import { loadPipelineExport } from "../pipeline-mount";
import { privateNoStore } from "../../../server/platform/cache-control.ts";

export async function exportRoute() {
	const seat = await organizationSeat();
	if (!seat) return new Response(null, { status: 403, headers: privateNoStore });
	const reply = await loadPipelineExport(seat.authority);
	if (reply.status !== "ok")
		return new Response(null, { status: reply.status === "lost" ? 503 : 403, headers: privateNoStore });
	const { text, filename, mediaType, people } = reply.value;
	return new Response(text, {
		headers: {
			...privateNoStore,
			"Content-Type": mediaType,
			"Content-Disposition": `attachment; filename="${filename}"`,
			"X-Export-People": String(people),
		},
	});
}
