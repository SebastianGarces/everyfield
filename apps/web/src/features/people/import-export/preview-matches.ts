import { createRead, useRead } from "../../../components/read.tsx";
import { loadPeopleView, reloadPerson } from "../fetch.ts";
import { STAGE_LABEL, type StageValue } from "../model.ts";
import { listText } from "@everyfield/contracts/people";
import type { ValidRow } from "./model.ts";

function details({ stage, email, phone }: { stage: StageValue; email?: string | null; phone?: string | null }) {
	return { stage: STAGE_LABEL[stage], email: email?.trim().toLowerCase(), phone: phone?.replace(/\D/g, "") };
}

export function previewMatches() {
	const directory = createRead(
		() =>
			loadPeopleView("").then((view) =>
				view?.data.kind === "list"
					? new Map<string, ReturnType<typeof details>>(view.data.page.items.map((p) => [p.id, details(p)]))
					: null,
			),
		{ fresh: Infinity, failed: () => null },
	);
	const person = createRead(
		(id: string) => reloadPerson(id).then((result) => (result.status === "ok" ? details(result.value.person) : null)),
		{ fresh: Infinity, limit: Infinity, failed: () => null, keep: (value) => value !== null },
	);
	return { directory, person };
}

export function usePreviewMatch(matches: ReturnType<typeof previewMatches>, id: string) {
	const directory = useRead(matches.directory);
	const found = directory.value?.get(id);
	const fallback = useRead(directory.status === "ready" && !found ? matches.person : null, id);
	return found ?? fallback.value;
}

export function matchReason(
	{ email, phone }: Pick<ValidRow["values"], "email" | "phone">,
	match: ReturnType<typeof details> | null | undefined,
) {
	if (!email || !phone) return email ? "email" : "phone";
	const signals: string[] = [];
	if (email.trim().toLowerCase() === match?.email) signals.push("email");
	const digits = phone.replace(/\D/g, "");
	if (digits.length >= 7 && digits === match?.phone) signals.push("phone");
	return signals.length ? listText(signals) : undefined;
}
