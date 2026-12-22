"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { accountName } from "@everyfield/contracts/identity";
import {
	Button,
	ConfirmDialog,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTrigger,
	Field,
	Input,
} from "@everyfield/ui/controls";
import { useState } from "react";
import type { DeletionStatus, FlowPort, SectionResult, SettingsViewer } from "../port";
import { useWrite } from "../save";
import { SaveError } from "../SaveError";
import { useFlows } from "../store";

type PlantSection = Extract<SectionResult, { section: "plant" }>;
type AccountSection = Extract<SectionResult, { section: "account" }>;
type OrganizationSection = Extract<SectionResult, { section: "organization" }>;
type AvailableOrganization = Extract<OrganizationSection["values"], { status: "available" }>;

export const OUT_OF_REACH =
	"Some copies are out of our reach. Emails already accepted for delivery still arrive. File links given out before the request work until they expire a short time later. Other services we use delete their copies on their own schedule. Copies someone downloaded or posted elsewhere stay where they are.";

const WORKSPACE_CONSEQUENCES = [
	"Everyone with a seat loses access at once, and every open session ends.",
	"People, meetings, tasks, documents and files are hidden right away. Connected organizations stop seeing what you shared.",
	"You can cancel for 30 days. After that, the church's data is deleted. Backup copies expire within 7 days after the deletion finishes.",
	"Some copies are out of our reach. Emails already accepted for delivery still arrive. File links given out before the request work until they expire a short time later. Other services we use delete their copies on their own schedule. Copies someone downloaded or posted elsewhere stay where they are.",
	"Each person's own login stays. Their other churches and organizations are not touched.",
];

export function WorkspaceDeletionDialog({
	section,
	request,
	onRequested,
}: {
	section: PlantSection;
	request: NonNullable<FlowPort["requestWorkspaceDeletion"]>;
	onRequested: (status: DeletionStatus) => void;
}) {
	const [open, setOpen] = useState(false);
	const [typed, setTyped] = useState("");
	const write = useWrite("workspace-deletion");
	const name = section.values.profile.name;
	const matches = typed.trim().toLowerCase() === name.trim().toLowerCase();

	const change = (next: boolean) => {
		if (write.pending) return;
		setOpen(next);
		if (!next) {
			setTyped("");
			write.setRefusal(null);
		}
	};

	const confirm = async () => {
		if (!matches) return;
		const input = { plant: section.plant, confirmed: true as const };
		const result = await write.run(input, (requestKey) =>
			request({ requestKey, expectedRevision: section.revision, input }),
		);
		if (result.status === "ok") onRequested(result.value);
	};

	return (
		<Dialog open={open} onOpenChange={change}>
			<DialogTrigger asChild>
				<Button variant="danger" size="sm" icon={Delete02Icon}>
					Delete church plant account
				</Button>
			</DialogTrigger>
			<DialogContent size="sm" role="alertdialog">
				<DialogHeader
					icon={Delete02Icon}
					tone="magenta"
					title={`Delete ${name}'s account?`}
					description="This permanently deletes your church plant account and everything in it."
				/>
				<DialogBody className="flex flex-col gap-4">
					<ul className="flex flex-col gap-2 rounded-md bg-surface px-5 py-4 text-text-2">
						{WORKSPACE_CONSEQUENCES.map((c) => (
							<li key={c} className="flex gap-2.5">
								<span aria-hidden="true" className="mt-[9px] size-1.5 flex-none rounded-full bg-text-3" />
								{c}
							</li>
						))}
					</ul>
					<Field label={`Type ${name} to confirm`}>
						<Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
					</Field>
					{write.refusal ? <SaveError message={write.refusal.message} reference={write.refusal.reference} /> : null}
				</DialogBody>
				<DialogFooter>
					<Button variant="secondary" onClick={() => change(false)} disabled={write.pending}>
						Keep the account
					</Button>
					<Button variant="danger" onClick={confirm} loading={write.pending} disabled={!matches}>
						Delete account
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

const ORGANIZATION_GOES = [
	"The organization's profile.",
	"Every seat and open invitation. Everyone with a seat loses access at once, and every open session ends.",
	"Its connections to church plants. Connected church plants stop seeing the organization right away.",
	"Its programs, pipeline, goals and the records it keeps about its people.",
];

const ORGANIZATION_STAYS = [
	"Each connected church plant and its own data: people, meetings, tasks, documents and files.",
	"Each person's own login, and their other churches and organizations.",
];

export function OrganizationDeletionDialog({
	values,
	request,
	onRequested,
}: {
	values: AvailableOrganization;
	request: NonNullable<FlowPort["requestOrganizationDeletion"]>;
	onRequested: (status: DeletionStatus) => void;
}) {
	const [open, setOpen] = useState(false);
	const [typed, setTyped] = useState("");
	const write = useWrite("organization-deletion");
	const name = values.profile.name;
	const matches = typed.trim().toLowerCase() === name.trim().toLowerCase();

	const change = (next: boolean) => {
		if (write.pending) return;
		setOpen(next);
		if (!next) {
			setTyped("");
			write.setRefusal(null);
		}
	};

	const confirm = async () => {
		if (!matches) return;
		const input = { organization: values.organization, confirmed: true as const };
		const result = await write.run(input, (requestKey) =>
			request({ requestKey, expectedRevision: values.revision, input }),
		);
		if (result.status === "ok") onRequested(result.value);
	};

	return (
		<Dialog open={open} onOpenChange={change}>
			<DialogTrigger asChild>
				<Button variant="danger" size="sm" icon={Delete02Icon}>
					Delete organization
				</Button>
			</DialogTrigger>
			<DialogContent size="sm" role="alertdialog">
				<DialogHeader
					icon={Delete02Icon}
					tone="magenta"
					title={`Delete ${name}?`}
					description="You have 30 days to cancel. After that, the organization's data is deleted. Backup copies expire within 7 days after the deletion finishes."
				/>
				<DialogBody className="flex flex-col gap-4">
					<Consequences title="What goes" items={ORGANIZATION_GOES} />
					<Consequences title="What stays" items={ORGANIZATION_STAYS} />
					<p className="text-sm text-text-3">{OUT_OF_REACH}</p>
					<Field label={`Type ${name} to confirm`}>
						<Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
					</Field>
					{write.refusal ? <SaveError message={write.refusal.message} reference={write.refusal.reference} /> : null}
				</DialogBody>
				<DialogFooter>
					<Button variant="secondary" onClick={() => change(false)} disabled={write.pending}>
						Keep the organization
					</Button>
					<Button variant="danger" onClick={confirm} loading={write.pending} disabled={!matches}>
						Delete organization
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function Consequences({ title, items }: { title: string; items: readonly string[] }) {
	return (
		<section className="flex flex-col gap-2 rounded-md bg-surface px-5 py-4 text-text-2">
			<h3 className="font-medium text-ink">{title}</h3>
			<ul className="flex flex-col gap-2">
				{items.map((c) => (
					<li key={c} className="flex gap-2.5">
						<span aria-hidden="true" className="mt-[9px] size-1.5 flex-none rounded-full bg-text-3" />
						{c}
					</li>
				))}
			</ul>
		</section>
	);
}

export function AccountDeletionDialog({
	section,
	viewer,
	onRequested,
}: {
	section: AccountSection;
	viewer: SettingsViewer;
	onRequested: (status: DeletionStatus | null) => void;
}) {
	const port = useFlows();
	const [open, setOpen] = useState(false);
	const write = useWrite("account-deletion");
	const stays =
		viewer.context === "account"
			? null
			: accountName(viewer.context === "plant" ? "plant" : viewer.organization.organizationKind);
	return (
		<ConfirmDialog
			layout="consequences"
			open={open}
			onOpenChange={setOpen}
			trigger={
				<Button variant="danger" size="sm" icon={Delete02Icon}>
					Delete your account
				</Button>
			}
			tone="danger"
			title="Delete your account?"
			description={`This deletes the login for ${section.email}.${stays ? ` Your ${stays} stays.` : ""}`}
			consequences={[
				"You are signed out on every device at once.",
				"Records you added for your church, such as people, notes and documents, stay with the church. Your name on them is removed.",
				"Your photo, your private weekly check-ins and documents only you own are deleted after 30 days.",
				"For 30 days you can cancel on the account deletion page with your email and password. Backup copies expire within 7 days after the deletion finishes.",
				OUT_OF_REACH,
			]}
			cancelLabel="Keep my account"
			confirmLabel="Delete my account"
			onConfirm={async () => {
				const input = { confirmed: true as const };
				const result = await write.run(input, (requestKey) =>
					port.requestAccountDeletion({ requestKey, expectedRevision: section.revision, input }),
				);
				if (result.status === "ok") return onRequested(result.value);
				if (result.status === "lost" || UNCERTAIN.has(result.code)) return onRequested(null);
				return { refused: `${result.message} Reference ${result.reference}.` };
			}}
		/>
	);
}

const UNCERTAIN = new Set(["unknown", "access_denied"]);
