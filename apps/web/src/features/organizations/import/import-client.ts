import { lost } from "@everyfield/contracts/common";
import {
	pipelineImportPreview,
	pipelineImportRefusal,
	pipelineImportResult,
	type PipelineColumnChoice,
} from "@everyfield/contracts/organizations";
import { z } from "zod";
import { PIPELINE_PATH } from "../board/model";
import { importRequest, type Answer, type Review } from "./model";

const answerOf = <T>(value: z.ZodType<T>) =>
	z.discriminatedUnion("status", [
		z.object({ status: z.literal("ok"), value }),
		z.object({ status: z.literal("refused"), refusal: pipelineImportRefusal }),
	]);

async function send<T>(path: string, value: z.ZodType<T>, file: File, request: object): Promise<Answer<T>> {
	const form = new FormData();
	form.set("file", file);
	form.set("request", JSON.stringify(request));
	try {
		const res = await fetch(`${PIPELINE_PATH}/import/${path}`, { method: "POST", body: form, cache: "no-store" });
		const body = answerOf(value).safeParse(await res.json().catch(() => null));
		if (!body.success) return lost;
		return body.data.status === "refused" ? { ...body.data, code: body.data.refusal.code } : body.data;
	} catch {
		return lost;
	}
}
export const previewOf = (file: File, columns: PipelineColumnChoice[] | null) =>
	send("preview", pipelineImportPreview, file, { columns });
export const saveImport = (review: Review) => send("save", pipelineImportResult, review.file, importRequest(review));
