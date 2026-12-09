"use client";

import {
	ORGANIZATION_CODE_DEFAULT_DAYS,
	ORGANIZATION_CODE_DEFAULT_USES,
	ORGANIZATION_CODE_MAX_DAYS,
	ORGANIZATION_CODE_MAX_USES,
	ORGANIZATION_CODE_MIN_USES,
	type OrganizationCode,
} from "@everyfield/contracts/identity";
import { Card, CardDescription, CardTitle, InlineAlert } from "@everyfield/ui/controls";
import { useState } from "react";
import { CodeForm, CodeRow, NewCode } from "../../components/CodeRow.tsx";
import { createSignupCode, revokeSignupCode } from "./actions";

const REFUSED = "Nothing changed. Reload the page and try again.";
const OFFLINE = "We could not confirm that. Check your connection, then reload the page.";

type Saved = { status: "ok"; value: OrganizationCode } | { status: "refused"; code: string };

export function SignupCodes({
	initial,
	zone,
	origin,
	revision,
}: {
	initial: OrganizationCode[];
	zone: string;
	origin: string;
	revision: string;
}) {
	const [items, setItems] = useState(initial);
	const [made, setMade] = useState<string | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const fresh = items.find((i) => i.codeId === made && i.state === "open") ?? null;

	async function create(input: { maxUses: number; days: number }): Promise<string | null> {
		try {
			const reply: Saved = await createSignupCode({
				requestKey: crypto.randomUUID(),
				expectedRevision: revision,
				input,
			});
			if (reply.status !== "ok") return `The code was not created. ${REFUSED}`;
			setItems((now) => [reply.value, ...now]);
			setMade(reply.value.codeId);
			return null;
		} catch {
			return OFFLINE;
		}
	}

	async function revoke(code: OrganizationCode) {
		setProblem(null);
		try {
			const reply: Saved = await revokeSignupCode({
				requestKey: crypto.randomUUID(),
				expectedRevision: revision,
				input: { codeId: code.codeId },
			});
			if (reply.status === "ok") setItems((now) => now.map((i) => (i.codeId === code.codeId ? reply.value : i)));
			else setProblem(`The code was not revoked. ${REFUSED}`);
		} catch {
			setProblem(OFFLINE);
		}
	}

	return (
		<Card as="section" aria-labelledby="signup-codes-title">
			<CardTitle id="signup-codes-title" size="sm">
				Sign-up codes
			</CardTitle>
			<CardDescription>
				Share one code with the planters you invite, for example at an assessment weekend. Each new account confirms its
				email, and its church plant or Discovery account is connected with you at once, with no approval step.
			</CardDescription>
			<CodeForm
				uses={{
					min: ORGANIZATION_CODE_MIN_USES,
					max: ORGANIZATION_CODE_MAX_USES,
					initial: ORGANIZATION_CODE_DEFAULT_USES,
					hint: `Accounts it creates, ${ORGANIZATION_CODE_MIN_USES} to ${ORGANIZATION_CODE_MAX_USES}`,
				}}
				days={{
					min: 1,
					max: ORGANIZATION_CODE_MAX_DAYS,
					initial: ORGANIZATION_CODE_DEFAULT_DAYS,
					hint: `Days from now, 1 to ${ORGANIZATION_CODE_MAX_DAYS}`,
				}}
				fieldClassName="w-[200px] max-app-sm:w-full"
				submitLabel="Create code"
				create={create}
			/>
			{fresh ? <NewCode code={fresh} zone={zone} origin={origin} noun="Code" label="New sign-up code" /> : null}
			<div className="mt-6 border-t border-line pt-4">
				<div className="flex items-baseline justify-between gap-3">
					<h3 className="font-semibold text-ink">Your codes</h3>
					<span className="text-sm text-text-3">{items.length}</span>
				</div>
				<p className="text-sm text-text-3">Times are in your organization&rsquo;s time zone.</p>
				<InlineAlert className="mt-3">{problem}</InlineAlert>
				{items.length === 0 ? (
					<p className="mt-2 text-sm text-text-3">No sign-up codes yet.</p>
				) : (
					<ul className="mt-2 flex flex-col">
						{items.map((code) => (
							<CodeRow
								key={code.codeId}
								code={code}
								zone={zone}
								origin={origin}
								usedLabel="Used up"
								shareClosed
								noun="code"
								revokeNote="Connections already made with it stay."
								usesLabel={`People who joined with ${code.code}`}
								onRevoke={() => revoke(code)}
							/>
						))}
					</ul>
				)}
			</div>
		</Card>
	);
}
