"use client";

import { Button as ActionButton, InlineAlert } from "@everyfield/ui/controls";
import { posToDOMRect } from "@tiptap/core";
import { Popover as RadixPopover } from "radix-ui";
import * as React from "react";
import { BUTTON_ICON } from "../styles.ts";

import { useTiptapEditor } from "../use-tiptap-editor.ts";

import { CornerDownLeftIcon, ExternalLinkIcon, LinkIcon, TrashIcon } from "../icons.tsx";

import type { UseLinkPopoverConfig } from "./use-link-popover.ts";
import { useLinkPopover } from "./use-link-popover.ts";

import type { ButtonProps } from "../primitives/button.tsx";
import { Button, ButtonGroup } from "../primitives/button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover.tsx";
import { Separator } from "../primitives/separator.tsx";
import { Input, InputGroup } from "../primitives/input.tsx";

interface LinkMainProps {
	labelled?: boolean;
	url: string;
	error?: string | null;
	setUrl: (url: string) => void;
	setLink: () => void | boolean;
	removeLink: () => void;
	openLink: () => void;
	isActive: boolean;
}

export interface LinkPopoverProps extends Omit<ButtonProps, "type">, UseLinkPopoverConfig {
	labelled?: boolean;
	onOpenChange?: (isOpen: boolean) => void;
}

const LinkButton = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, children, ...props }, ref) => {
	return (
		<Button
			type="button"
			className={className}
			role="button"
			tabIndex={-1}
			aria-label="Link"
			tooltip="Link"
			ref={ref}
			{...props}
		>
			{children || <LinkIcon className={BUTTON_ICON} />}
		</Button>
	);
});

LinkButton.displayName = "LinkButton";

const LinkMain: React.FC<LinkMainProps> = ({
	labelled,
	url,
	error,
	setUrl,
	setLink,
	removeLink,
	openLink,
	isActive,
}) => {
	const handleKeyDown = (event: React.KeyboardEvent) => {
		if (event.key === "Enter") {
			event.preventDefault();
			setLink();
		}
	};

	return (
		<div className="flex flex-col gap-1.5">
			<div className={labelled ? "flex flex-wrap items-center gap-x-1 gap-y-1.5" : "flex flex-wrap items-center gap-1"}>
				<InputGroup
					className={
						labelled
							? "basis-full gap-1 px-2 bg-surface rounded-sm ring-1 ring-line-2 focus-within:ring-2 focus-within:ring-focus"
							: undefined
					}
				>
					{labelled ? <LinkIcon className="size-4 shrink-0 text-text-3" /> : null}
					<Input
						className={labelled ? "h-[38px] bg-transparent shadow-none" : undefined}
						aria-label="Link"
						type="url"
						placeholder="Paste a link..."
						value={url}
						onChange={(e) => setUrl(e.target.value)}
						onKeyDown={handleKeyDown}
						autoFocus
						autoComplete="off"
						autoCorrect="off"
						autoCapitalize="off"
					/>
				</InputGroup>

				{labelled ? (
					<>
						<Button type="button" onClick={openLink} title="Open in new window" disabled={!url && !isActive}>
							<ExternalLinkIcon className={BUTTON_ICON} />
						</Button>
						<div className="flex flex-1 justify-end gap-2">
							<ActionButton variant="ghost" size="sm" onClick={removeLink} disabled={!url && !isActive}>
								Remove link
							</ActionButton>
							<ActionButton variant="primary" size="sm" onClick={setLink} disabled={!url && !isActive}>
								Apply link
							</ActionButton>
						</div>
					</>
				) : (
					<>
						<ButtonGroup orientation="horizontal">
							<Button type="button" onClick={setLink} title="Apply link" disabled={!url && !isActive}>
								<CornerDownLeftIcon className={BUTTON_ICON} />
							</Button>
						</ButtonGroup>
						<Separator />
						<ButtonGroup orientation="horizontal">
							<Button type="button" onClick={openLink} title="Open in new window" disabled={!url && !isActive}>
								<ExternalLinkIcon className={BUTTON_ICON} />
							</Button>
							<Button type="button" onClick={removeLink} title="Remove link" disabled={!url && !isActive}>
								<TrashIcon className={BUTTON_ICON} />
							</Button>
						</ButtonGroup>
					</>
				)}
			</div>
			<InlineAlert className="px-1 pb-1">{error}</InlineAlert>
		</div>
	);
};

export const LinkPopover = React.forwardRef<HTMLButtonElement, LinkPopoverProps>(
	({ labelled, editor: providedEditor, onOpenChange, onClick, children, ...buttonProps }, ref) => {
		const { editor } = useTiptapEditor(providedEditor);
		const anchor = React.useMemo(
			() =>
				editor && {
					current: {
						getBoundingClientRect: () => {
							const { from, to } = editor.state.selection;
							return posToDOMRect(editor.view, from, to);
						},
					},
				},
			[editor],
		);
		const [isOpen, setIsOpen] = React.useState(false);

		const { isVisible, canSet, isActive, url, error, setUrl, setLink, removeLink, openLink, label, Icon } =
			useLinkPopover({ editor });

		const handleOnOpenChange = React.useCallback(
			(nextIsOpen: boolean) => {
				if (nextIsOpen && labelled) editor?.commands.scrollIntoView();
				setIsOpen(nextIsOpen);
				onOpenChange?.(nextIsOpen);
			},
			[editor, labelled, onOpenChange],
		);

		const handleSetLink = React.useCallback(() => {
			if (setLink()) setIsOpen(false);
		}, [setLink]);

		if (!isVisible) {
			return null;
		}

		return (
			<Popover open={isOpen} onOpenChange={handleOnOpenChange}>
				{labelled && anchor ? <RadixPopover.Anchor virtualRef={anchor} /> : null}
				<PopoverTrigger asChild>
					<LinkButton
						disabled={!canSet}
						data-active-state={isActive ? "on" : "off"}
						data-disabled={!canSet || undefined}
						aria-label={label}
						aria-pressed={isActive}
						onClick={onClick}
						{...buttonProps}
						ref={ref}
					>
						{children ?? <Icon className={BUTTON_ICON} />}
					</LinkButton>
				</PopoverTrigger>

				<PopoverContent
					align={labelled ? "start" : "center"}
					sideOffset={labelled ? 8 : 4}
					collisionPadding={labelled ? 12 : 0}
					className={labelled ? "w-[360px] p-2.5" : undefined}
				>
					<LinkMain
						labelled={labelled}
						url={url}
						error={error}
						setUrl={setUrl}
						setLink={handleSetLink}
						removeLink={removeLink}
						openLink={openLink}
						isActive={isActive}
					/>
				</PopoverContent>
			</Popover>
		);
	},
);

LinkPopover.displayName = "LinkPopover";
