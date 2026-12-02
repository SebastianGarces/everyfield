"use client";

import { checkTeamGoal, type Plan } from "@everyfield/contracts/launch";
import {
	Button,
	Card,
	CardActions,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	Input,
	toast,
} from "@everyfield/ui/controls";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setTeamGoal } from "./actions.ts";
import { GOAL_MESSAGE, refusalMessage, requestKeys, sent } from "./model.ts";

type Draft = { value: string; error: string | null };

export function TeamGoalCard({
	plan,
	admin,
	keys,
	onPlan,
}: {
	plan: Plan;
	admin: boolean;
	keys: ReturnType<typeof requestKeys>;
	onPlan: (plan: Plan) => void;
}) {
	const [draft, setDraft] = useState<Draft | null>(null);
	const [saving, startSaving] = useTransition();
	const { count, goal } = plan.launchTeam;

	async function save(next: number | null, d: Draft | null) {
		const intent = ["teamGoal", plan.revision, next] as const;
		const r = await sent(() => setTeamGoal(keys.keyFor(intent), plan.revision, next));
		if (r.status !== "lost") keys.settle(intent);
		if (r.status === "ok") {
			setDraft(null);
			onPlan(r.value.plan);
			return;
		}
		if (d) return setDraft({ ...d, error: refusalMessage(r) });
		toast({ message: refusalMessage(r), tone: "error" });
	}
	function submit(d: Draft) {
		const checked = checkTeamGoal(d.value);
		if (!checked.ok) return setDraft({ ...d, error: GOAL_MESSAGE });
		startSaving(() => save(checked.goal, d));
	}

	return (
		<Card className="mt-5" aria-labelledby="launch-team">
			<CardHeader className="flex-wrap gap-y-3">
				<CardHeading className="min-w-[240px]">
					<CardTitle id="launch-team">Launch team</CardTitle>
					<CardDescription>People in the Launch team stage, against the goal your church sets.</CardDescription>
				</CardHeading>
				{admin ? (
					<CardActions>
						{goal !== null ? (
							<Button variant="ghost" size="sm" disabled={saving} onClick={() => startSaving(() => save(null, null))}>
								Clear goal
							</Button>
						) : null}
						<Button variant="secondary" size="sm" onClick={() => setDraft({ value: "", error: null })}>
							{goal === null ? "Set goal" : "Change goal"}
						</Button>
					</CardActions>
				) : null}
			</CardHeader>
			<div className="flex flex-wrap items-end gap-x-8 gap-y-3">
				<div className="flex min-w-[140px] flex-col gap-2">
					<span className="text-sm text-text-3">
						{goal === null ? "In Launch team" : "In Launch team, of your goal"}
					</span>
					<span className="num text-[28px] leading-none text-ink">
						{goal === null
							? count.toLocaleString("en-US")
							: `${count.toLocaleString("en-US")} of ${goal.toLocaleString("en-US")}`}
					</span>
					{goal !== null ? (
						<span aria-hidden="true" className="mt-2 block h-2 overflow-hidden rounded-pill bg-surface-2">
							<span
								className="block h-full rounded-pill bg-green-500"
								style={{ width: `${Math.min(100, Math.round((count / goal) * 100))}%` }}
							/>
						</span>
					) : null}
				</div>
				<p className="min-w-[220px] flex-1 text-sm text-text-2">
					{goal === null
						? admin
							? "No launch-team goal is recorded. Set one to see how many more people you're looking for."
							: "No launch-team goal is recorded. An Owner or Admin can set one."
						: count >= goal
							? "Your launch team has reached the goal."
							: `${(goal - count).toLocaleString("en-US")} more to reach the goal.`}{" "}
					<Link href="/people?stage=launch_team" className="font-medium text-ink underline underline-offset-[3px]">
						See them in People
					</Link>
				</p>
			</div>
			{draft ? (
				<Dialog open onOpenChange={(next) => (next ? null : setDraft(null))}>
					<DialogContent size="sm">
						<DialogHeader
							title={goal === null ? "Set launch-team goal" : "Change launch-team goal"}
							description={
								goal === null
									? "How many people do you want on your launch team?"
									: `The goal is ${goal.toLocaleString("en-US")} now.`
							}
						/>
						<form
							className="contents"
							onSubmit={(event) => {
								event.preventDefault();
								submit(draft);
							}}
						>
							<DialogBody>
								<Field label="Launch-team goal" hint="A whole number from 1 to 10,000." error={draft.error}>
									<Input
										inputMode="numeric"
										autoComplete="off"
										value={draft.value}
										onChange={(e) => setDraft({ value: e.target.value, error: null })}
									/>
								</Field>
							</DialogBody>
							<DialogFooter>
								<Button type="button" variant="secondary" onClick={() => setDraft(null)}>
									Cancel
								</Button>
								<Button type="submit" variant="primary" disabled={saving}>
									{saving ? "Saving" : "Save goal"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>
			) : null}
		</Card>
	);
}
