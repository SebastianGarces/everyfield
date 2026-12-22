"use client";

import { Alert02Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { AlertDialog, Dialog as DialogPrimitive } from "radix-ui";
import {
	createContext,
	use,
	useState,
	type ComponentProps,
	type ComponentPropsWithRef,
	type ReactNode,
	type Ref,
} from "react";
import { Drawer } from "vaul";
import { cn, useMediaQuery, type IconSvgElement } from "../foundations";
import { InlineAlert } from "./Alert";
import { Button, IconButton } from "./Button";
import { CardIcon, type Tone } from "./Card";
import { usePortalContainer, useReturnFocus } from "./overlay-portal";

export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const PHONE = "(width < 640px)";
const DialogLayoutContext = createContext<"drawer" | "modal" | "dialog">("dialog");

export function usePhone() {
	return useMediaQuery(PHONE);
}

type DialogProps = ComponentProps<typeof DialogPrimitive.Root> & { drawer?: boolean; dismissible?: boolean };

export function Dialog({ drawer = false, dismissible, ...props }: DialogProps) {
	const phone = usePhone();
	if (!drawer || !phone) return <DialogPrimitive.Root {...props} />;
	return (
		<DialogLayoutContext value="drawer">
			<Drawer.Root autoFocus dismissible={dismissible} {...props} />
		</DialogLayoutContext>
	);
}

const DRAWER =
	"fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-40px)] flex-col rounded-t-card bg-surface-raised text-md text-ink shadow-pop outline-none wrap-anywhere";

function DrawerContent({
	className,
	children,
	onOpenAutoFocus,
	onCloseAutoFocus,
	...props
}: ComponentPropsWithRef<typeof Drawer.Content>) {
	const container = usePortalContainer();
	const focus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus });
	return (
		<Drawer.Portal container={container}>
			<Drawer.Overlay className="fixed inset-0 z-50 bg-ink-fixed/28" />
			<Drawer.Content aria-modal="true" {...props} {...focus} className={cn(DRAWER, className)}>
				<span aria-hidden="true" className="ef-grip mx-auto mt-2 h-1 w-9 flex-none rounded-pill" />
				{children}
			</Drawer.Content>
		</Drawer.Portal>
	);
}

const SCRIM = "ef-scrim fixed inset-0 z-50 bg-ink-fixed/28 backdrop-blur-[2px]";
const MODAL_SCRIM = "ef-scrim fixed inset-0 z-50 bg-ink-fixed/32 backdrop-blur-[3px]";
const PANEL =
	"ef-dialog fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-card bg-surface-raised text-md text-ink shadow-pop outline-none wrap-anywhere";
const MODAL = "bg-surface shadow-modal";
const WIDTH = {
	sm: "max-w-[620px]",
	settings: "h-[min(720px,calc(100dvh-24px))] max-w-[1040px] overflow-hidden",
	md: "max-w-[560px]",
	lg: "max-w-[720px]",
} as const;

type DialogContentProps = ComponentPropsWithRef<typeof DialogPrimitive.Content> & {
	size?: keyof typeof WIDTH;
};

export function DialogContent({ size, ...props }: DialogContentProps) {
	return use(DialogLayoutContext) === "drawer" ? (
		<DrawerContent {...props} />
	) : (
		<CenteredContent size={size} {...props} />
	);
}

function CenteredContent({
	size = "md",
	className,
	children,
	onOpenAutoFocus,
	onCloseAutoFocus,
	...props
}: DialogContentProps) {
	const container = usePortalContainer();
	const focus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus });
	const modal = size === "settings" || size === "sm";
	const content = (
		<DialogPrimitive.Content
			aria-modal="true"
			className={cn(PANEL, WIDTH[size], modal && MODAL, className)}
			{...props}
			{...focus}
		>
			<DialogLayoutContext value={modal ? "modal" : "dialog"}>{children}</DialogLayoutContext>
		</DialogPrimitive.Content>
	);
	if (size === "settings") {
		return (
			<DialogPrimitive.Portal container={container}>
				<DialogPrimitive.Overlay className={MODAL_SCRIM}>{content}</DialogPrimitive.Overlay>
			</DialogPrimitive.Portal>
		);
	}
	return (
		<DialogPrimitive.Portal container={container}>
			<DialogPrimitive.Overlay className={modal ? MODAL_SCRIM : SCRIM} />
			{content}
		</DialogPrimitive.Portal>
	);
}

type DialogHeaderProps = {
	title: ReactNode;
	description?: ReactNode;
	icon?: IconSvgElement;
	tone?: Tone;
	closable?: boolean;
	actions?: ReactNode;
};

const HEAD = "flex flex-none items-start gap-4 px-7 pb-4 max-app-sm:px-5";
const headPadding = {
	drawer: "pt-3",
	dialog: "pt-[26px] max-app-sm:pt-5",
	modal: "gap-3 px-[30px] pt-[26px]",
};

const MODAL_TITLE = "font-display text-[26px] leading-[1.45] tracking-[-0.02em] text-ink text-balance";
const DIALOG_TITLE = "font-title text-title-md leading-[1.2] tracking-[-0.02em] text-ink text-balance";

export function DialogTitle({ className, ...props }: ComponentPropsWithRef<typeof DialogPrimitive.Title>) {
	return (
		<DialogPrimitive.Title
			className={cn(use(DialogLayoutContext) === "modal" ? MODAL_TITLE : DIALOG_TITLE, className)}
			{...props}
		/>
	);
}

export function DialogHeader({ title, description, icon, tone = "ink", closable = true, actions }: DialogHeaderProps) {
	const layout = use(DialogLayoutContext);
	return (
		<div className={cn(HEAD, headPadding[layout])}>
			{icon ? <CardIcon icon={icon} tone={tone} /> : null}
			<div className="min-w-0 flex-1">
				<DialogTitle>{title}</DialogTitle>
				{description ? (
					<DialogPrimitive.Description
						className={layout === "modal" ? "mt-2 text-md text-text-2" : "mt-1 text-md text-text-3"}
					>
						{description}
					</DialogPrimitive.Description>
				) : null}
			</div>
			{actions}
			{closable ? (
				<DialogPrimitive.Close asChild>
					<IconButton icon={Cancel01Icon} label="Close" size="sm" />
				</DialogPrimitive.Close>
			) : null}
		</div>
	);
}

export function DialogBody({ className, ...props }: ComponentPropsWithRef<"div">) {
	return (
		<div
			className={cn(
				"min-h-0 flex-1 overflow-y-auto text-text-2 max-app-sm:px-5",
				use(DialogLayoutContext) === "modal" ? "px-[30px] pb-[22px]" : "px-7",
				className,
			)}
			{...props}
		/>
	);
}

const footerPadding = {
	drawer: "px-7 pt-6 pb-[max(20px,env(safe-area-inset-bottom))]",
	dialog: "px-7 pt-6 pb-[26px] max-app-sm:pb-5",
	modal: "rounded-b-card border-t border-line bg-surface py-3.5 pr-5 pl-8",
};

export function DialogFooter({ className, ...props }: ComponentPropsWithRef<"div">) {
	return (
		<div
			className={cn(
				"flex flex-none flex-wrap items-center justify-end gap-2.5 max-app-sm:px-5 max-app-sm:*:flex-1",
				footerPadding[use(DialogLayoutContext)],
				className,
			)}
			{...props}
		/>
	);
}

export type ConfirmRefusal = { refused: string };
type ConfirmResult = ConfirmRefusal | void;

const UNFINISHED = "The action did not finish. Try again.";

export async function settleConfirm(onConfirm: () => ConfirmResult | Promise<ConfirmResult>) {
	try {
		const result = await onConfirm();
		return result ? result.refused || UNFINISHED : null;
	} catch {
		return UNFINISHED;
	}
}

type ConfirmDialogProps = {
	layout?: "plain" | "consequences" | "review";
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	trigger?: ReactNode;
	title: ReactNode;
	description?: ReactNode;
	consequences?: ReactNode[];
	review?: ReactNode;
	confirmIcon?: IconSvgElement;
	confirmLabel: string;
	cancelLabel?: string;
	tone?: "default" | "danger";
	onConfirm: () => ConfirmResult | Promise<ConfirmResult>;
};

export function ConfirmDialog({
	layout = "plain",
	open,
	onOpenChange,
	trigger,
	title,
	description,
	consequences,
	review,
	confirmIcon,
	confirmLabel,
	cancelLabel = "Cancel",
	tone = "default",
	onConfirm,
}: ConfirmDialogProps) {
	const container = usePortalContainer();
	const focus = useReturnFocus();
	const [inner, setInner] = useState(false);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const isOpen = open ?? inner;
	const setOpen = (next: boolean) => {
		if (pending) return;
		if (!next) setError(null);
		setInner(next);
		onOpenChange?.(next);
	};

	const confirm = async () => {
		setPending(true);
		setError(null);
		const problem = await settleConfirm(onConfirm);
		setPending(false);
		if (problem) return setError(problem);
		setInner(false);
		onOpenChange?.(false);
	};

	const phone = usePhone();
	const P = phone ? DRAWER_PARTS : ALERT_PARTS;
	const body = (
		<>
			<div className={cn(HEAD, headPadding[phone ? "drawer" : "modal"], !phone && layout === "plain" && "pb-[22px]")}>
				{layout !== "review" && tone === "danger" ? <CardIcon icon={Alert02Icon} tone="magenta" /> : null}
				<div className="min-w-0 flex-1">
					<P.Title className={phone ? DIALOG_TITLE : MODAL_TITLE}>{title}</P.Title>
					{description ? (
						<P.Description className={cn("text-md text-text-2", phone ? "mt-1" : "mt-2")}>{description}</P.Description>
					) : null}
				</div>
				{layout === "review" && !pending ? (
					<P.Cancel asChild>
						<IconButton icon={Cancel01Icon} label="Close" size="sm" />
					</P.Cancel>
				) : null}
			</div>
			{review || consequences?.length ? (
				<DialogBody className={layout === "review" ? "pt-1.5" : undefined}>
					{review}
					{consequences?.length ? (
						<ul className="flex flex-col gap-2 rounded-md bg-surface px-5 py-4 text-text-2">
							{consequences.map((c, i) => (
								<li key={i} className="flex gap-2.5">
									<span aria-hidden="true" className="mt-[9px] size-1.5 flex-none rounded-full bg-text-3" />
									{c}
								</li>
							))}
						</ul>
					) : null}
				</DialogBody>
			) : null}
			<InlineAlert className={phone ? "px-5 pt-4" : "px-[30px] pb-[22px]"}>{error}</InlineAlert>
			<DialogFooter>
				<P.Cancel asChild>
					<Button variant={phone ? "secondary" : "ghost"} disabled={pending}>
						{cancelLabel}
					</Button>
				</P.Cancel>
				<Button
					icon={confirmIcon}
					variant={tone === "danger" ? "danger" : "primary"}
					loading={pending}
					onClick={confirm}
				>
					{confirmLabel}
				</Button>
			</DialogFooter>
		</>
	);

	if (phone)
		return (
			<Dialog drawer dismissible={!pending} open={isOpen} onOpenChange={setOpen}>
				{trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
				<DialogContent role="alertdialog">{body}</DialogContent>
			</Dialog>
		);
	return (
		<AlertDialog.Root open={isOpen} onOpenChange={setOpen}>
			{trigger ? <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger> : null}
			<AlertDialog.Portal container={container}>
				<AlertDialog.Overlay className={MODAL_SCRIM} />
				<AlertDialog.Content aria-modal="true" className={cn(PANEL, WIDTH.sm, MODAL)} {...focus}>
					<DialogLayoutContext value="modal">{body}</DialogLayoutContext>
				</AlertDialog.Content>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	);
}

const ALERT_PARTS = { Title: AlertDialog.Title, Description: AlertDialog.Description, Cancel: AlertDialog.Cancel };
const DRAWER_PARTS = {
	Title: DialogPrimitive.Title,
	Description: DialogPrimitive.Description,
	Cancel: DialogPrimitive.Close,
};

type SheetProps = {
	layout?: "standard" | "companion";
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	trigger?: ReactNode;
	title: ReactNode;
	leading?: ReactNode;
	context?: ReactNode;
	description?: ReactNode;
	modal?: boolean;
	actions?: ReactNode;
	footer?: ReactNode;
	children: ReactNode;
	size?: keyof typeof SHEET_WIDTH;
	onOpenAutoFocus?: (event: Event) => void;
	onCloseAutoFocus?: (event: Event) => void;
	onEscapeKeyDown?: (event: KeyboardEvent) => void;
	bodyRef?: Ref<HTMLDivElement>;
};

const SHEET_WIDTH = { md: "w-[420px]", lg: "w-[480px]", xl: "w-[560px]" } as const;
const SHEET_SIDE =
	"ef-sheet fixed top-3 right-3 bottom-3 z-50 flex max-w-[calc(100vw-24px)] flex-col rounded-card bg-surface-raised text-md text-ink shadow-pop outline-none wrap-anywhere";

export function Sheet({
	layout = "standard",
	open,
	onOpenChange,
	trigger,
	title,
	leading,
	context,
	description,
	modal = true,
	actions,
	footer,
	children,
	size = "md",
	onOpenAutoFocus,
	onCloseAutoFocus,
	onEscapeKeyDown,
	bodyRef,
}: SheetProps) {
	const container = usePortalContainer();
	const focus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus });
	const phone = usePhone();
	const content = {
		"aria-modal": modal ? ("true" as const) : undefined,
		onEscapeKeyDown,
		onInteractOutside: modal ? undefined : (e: Event) => e.preventDefault(),
	};
	const companion = layout === "companion";
	const parts = (
		<>
			<div
				className={cn(
					"flex flex-none gap-3 border-b border-line",
					companion ? "items-center pt-[18px] pr-[18px] pb-3.5 pl-5" : "items-start px-6 pt-5 pb-4 max-app-sm:pt-4",
				)}
			>
				{leading}
				<div className="min-w-0 flex-1">
					<DialogPrimitive.Title
						className={cn(
							"font-title tracking-[-0.02em] text-ink",
							companion ? "text-[19px] leading-[1.45]" : "text-title-sm leading-[1.2]",
						)}
					>
						{title}
					</DialogPrimitive.Title>
					{description ? (
						<DialogPrimitive.Description
							className={companion ? "text-xs leading-[1.45] text-text-3" : "mt-1 text-sm text-text-3"}
						>
							{description}
						</DialogPrimitive.Description>
					) : null}
				</div>
				{actions}
				<DialogPrimitive.Close asChild>
					<IconButton
						icon={Cancel01Icon}
						label="Close"
						size="sm"
						className={companion ? "rounded-none px-1.5 py-px" : undefined}
					/>
				</DialogPrimitive.Close>
			</div>
			{context}
			<div
				ref={bodyRef}
				className={cn("min-h-0 flex-1 overflow-y-auto text-text-2", companion ? "px-[18px] py-3.5" : "px-6 py-5")}
			>
				{children}
			</div>
			{footer ? (
				<div
					className={cn(
						"flex flex-none flex-wrap items-center gap-2.5 border-t border-line bg-surface py-3.5 max-app-sm:pb-[max(14px,env(safe-area-inset-bottom))] max-app-sm:rounded-none rounded-b-card",
						companion ? "rounded-none px-3.5" : "px-6",
					)}
				>
					{footer}
				</div>
			) : null}
		</>
	);
	if (phone)
		return (
			<Dialog drawer open={open} onOpenChange={onOpenChange} modal={modal}>
				{trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
				<DialogContent {...content} onOpenAutoFocus={onOpenAutoFocus} onCloseAutoFocus={onCloseAutoFocus}>
					{parts}
				</DialogContent>
			</Dialog>
		);
	return (
		<DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={modal}>
			{trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
			<DialogPrimitive.Portal container={container}>
				{modal ? (
					<DialogPrimitive.Overlay className={cn(SCRIM, "backdrop-blur-none")} />
				) : companion ? (
					<div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 bg-ink-fixed/12" />
				) : null}
				<DialogPrimitive.Content
					{...content}
					{...focus}
					className={cn(
						SHEET_SIDE,
						SHEET_WIDTH[size],
						companion &&
							"top-5 right-5 bottom-5 max-w-[calc(100vw-40px)] overflow-hidden rounded-none bg-surface shadow-modal",
					)}
				>
					{parts}
				</DialogPrimitive.Content>
			</DialogPrimitive.Portal>
		</DialogPrimitive.Root>
	);
}
