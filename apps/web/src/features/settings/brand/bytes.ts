import { brandError } from "@everyfield/contracts/branding";
import { z } from "zod";
import type { BrandReply } from "../port";

const refusal = z
	.object({
		code: z.enum(["invalid_file", "access_denied", "unavailable"]).catch("unavailable"),
		correlationId: z.uuid().optional(),
	})
	.catch({ code: "unavailable" });

export async function uploadBytes(uploadId: string, file: Blob): Promise<BrandReply<null>> {
	const response = await fetch(`/api/brand/assets/${uploadId}`, {
		method: "PUT",
		headers: { "Content-Type": file.type || "application/octet-stream" },
		body: file,
	});
	if (response.ok) return { status: "ok", value: null };
	const { code, correlationId } = refusal.parse(await response.json().catch(() => null));
	return {
		status: "refused",
		error: brandError.parse({
			code,
			details: {},
			correlationId: correlationId ?? crypto.randomUUID(),
			retry: "never",
		}),
	};
}
