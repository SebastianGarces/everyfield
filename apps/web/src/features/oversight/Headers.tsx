import { PageHeader } from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import type { ComponentProps } from "react";
import { HOME_HEADING, type OrganizationKind } from "./model.ts";

type OversightHeaderProps = Pick<ComponentProps<typeof PageHeader>, "title" | "subtitle" | "actions" | "className"> & {
	kind: OrganizationKind;
};

export function OversightHeader({ kind, ...props }: OversightHeaderProps) {
	return (
		<PageHeader
			{...props}
			size="xl"
			titleBadge={kind === "sending_network" ? <StatusBadge status="measured">Network view</StatusBadge> : null}
		/>
	);
}

export function DirectoryHeading({ kind }: { kind: OrganizationKind }) {
	return (
		<h2 id="plants-title" className="font-title text-title-sm tracking-[-0.02em] text-ink">
			{HOME_HEADING[kind]}
		</h2>
	);
}
