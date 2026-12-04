import "server-only";
import { organizationSeat } from "@/server/request-context";
import { loadPipelineExport } from "../pipeline-mount";
import { PIPELINE_PATH } from "../board/model";
import { privateNoStore } from "../../../server/platform/cache-control.ts";
import { seeOther } from "../../../server/platform/refusal-page.ts";

const EXPORT_DENIED = `${PIPELINE_PATH}/export/denied`;

export async function exportRoute() {
	const seat = await organizationSeat();
	if (!seat) return seeOther(EXPORT_DENIED);
	const reply = await loadPipelineExport(seat.authority);
	if (reply.status === "lost") return new Response(null, { status: 503, headers: privateNoStore });
	if (reply.status !== "ok") return seeOther(EXPORT_DENIED);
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
