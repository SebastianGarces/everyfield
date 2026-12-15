"use client";
import { churchTime } from "@everyfield/contracts/common";
import { useChurchZone } from "../../components/church-zone.ts";

import { Card, CardDescription, CardHeader, CardHeading, CardTitle } from "@everyfield/ui/controls";
import { useRead } from "../../components/read.tsx";
import { OwnEmail, ownSuppression } from "./OwnEmail.tsx";

export function Address() {
	const zone = useChurchZone();
	const read = useRead(ownSuppression);
	const report = read.value?.status === "ok" ? read.value.value : null;

	return (
		<Card as="section" className="flex flex-col gap-4">
			<CardHeader>
				<CardHeading>
					<CardTitle>Your address</CardTitle>
					<CardDescription>Only the verified email on this account can be restored.</CardDescription>
				</CardHeading>
			</CardHeader>
			<OwnEmail checking="Checking this address." unavailable="We couldn't load your church's address." />
			{report ? (
				<section aria-labelledby="restores-title" className="flex flex-col gap-3">
					<h3 id="restores-title" className="text-sm font-medium text-ink-2">
						Past restores
					</h3>
					{report.restores.length === 0 ? (
						<p className="text-sm text-text-2">This address has not been restored before.</p>
					) : (
						<ol className="flex flex-col gap-3">
							{report.restores.map((restore) => (
								<li key={restore.at} className="flex flex-col gap-0.5 rounded-card bg-surface px-4 py-3">
									<p className="text-sm text-text-2">
										<time dateTime={restore.at}>{churchTime(restore.at, zone)}</time> · Restored by{" "}
										{restore.actorName ?? "a person with no name on record"}
									</p>
									<p className="text-md text-ink">{restore.reason}</p>
								</li>
							))}
						</ol>
					)}
				</section>
			) : null}
		</Card>
	);
}
