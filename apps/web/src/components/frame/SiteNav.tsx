"use client";

import Link from "next/link";
import { cn, observeIntersection } from "@everyfield/ui/foundations";
import { useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { shortcutMark } from "../save/leave.ts";
import { buttonClass } from "../ButtonLink";

type NavLink = { href: string; label: string; current: boolean; tag?: string };
type Plain = { href: string; label: string };
type Which = "inflow" | "pill";

type Props = {
	links: NavLink[];
	cta: NavLink;
	signin: Plain;
	start: Plain;
	logo: ReactNode;
	pillLogo: ReactNode;
	arrow: ReactNode;
	menuIcon: ReactNode;
};

export function SiteNav({ links, cta, signin, start, logo, pillLogo, arrow, menuIcon }: Props) {
	const pillOnRef = useRef(false);
	const [pillOn, setPillOn] = useState(false);
	const [focusInHeader, setFocusInHeader] = useState(false);
	const [open, setOpen] = useState<Which | null>(null);

	const watchHeader = useMemo(
		() =>
			observeIntersection<HTMLElement>((entry) => {
				const on = !entry.isIntersecting;
				if (on === pillOnRef.current) return;
				pillOnRef.current = on;
				setPillOn(on);
				setOpen(null);
			}),
		[],
	);

	const pillLive = pillOn && !focusInHeader;
	const toggle = (which: Which) => setOpen((o) => (o === which ? null : which));
	const shared = { links, cta, signin, start, arrow, menuIcon, onLinkClick: () => setOpen(null) };

	return (
		<>
			<header
				ref={watchHeader}
				className="relative z-50"
				inert={pillLive}
				aria-hidden={pillLive || undefined}
				onFocus={() => setFocusInHeader(true)}
				onBlur={(e) => setFocusInHeader(e.currentTarget.contains(e.relatedTarget) || !document.hasFocus())}
			>
				<NavBar {...shared} which="inflow" logo={logo} open={open === "inflow"} onToggle={() => toggle("inflow")} />
			</header>
			<header
				data-on={pillOn}
				inert={!pillLive}
				aria-hidden={!pillLive || undefined}
				className={cn(
					"fixed inset-x-0 top-3 z-60 mx-auto w-full max-w-mk rounded-nav bg-white shadow-mk-pill will-change-[transform,opacity]",
					"invisible opacity-0 [transform:translate3d(0,calc(-100%_-_16px),0)]",
					"[transition:transform_.36s_var(--ease-mk-out),opacity_.36s_var(--ease-mk-out),visibility_0s_linear_.36s]",
					"data-[on=true]:visible data-[on=true]:opacity-100 data-[on=true]:[transform:none]",
					"data-[on=true]:[transition:transform_.36s_var(--ease-mk-out),opacity_.36s_var(--ease-mk-out),visibility_0s_linear_0s]",
					"motion-reduce:[transition:none] motion-reduce:data-[on=true]:[transition:none]",
					"max-mk-sm:top-[calc(12px_+_env(safe-area-inset-top))] max-mk-sm:right-[max(var(--spacing-page),env(safe-area-inset-right))] max-mk-sm:left-[max(var(--spacing-page),env(safe-area-inset-left))] max-mk-sm:w-auto",
				)}
			>
				<NavBar {...shared} which="pill" logo={pillLogo} open={open === "pill"} onToggle={() => toggle("pill")} />
			</header>
		</>
	);
}

type BarProps = {
	which: Which;
	links: NavLink[];
	cta: NavLink;
	signin: Plain;
	start: Plain;
	logo: ReactNode;
	arrow: ReactNode;
	menuIcon: ReactNode;
	open: boolean;
	onToggle: () => void;
	onLinkClick: () => void;
};

const LINK =
	"whitespace-nowrap rounded-nav-item px-[11px] py-2 text-text-2 no-underline hover:bg-mk-line hover:text-ink " +
	"aria-[current=page]:font-semibold aria-[current=page]:text-ink max-mk-nav:px-2 max-mk-nav:py-3 max-mk-nav:type-lg";
const SIGNIN = {
	inflow: "max-mk-sm:hidden max-mk-xs:inline-flex",
	pill: "max-mk-sm:hidden",
};
const SIGNIN_IN_MENU = {
	inflow: "hidden max-mk-sm:inline-flex max-mk-xs:hidden",
	pill: "hidden max-mk-sm:inline-flex",
};
const TAG =
	"ml-1.5 inline-block rounded-nav-item bg-mk-ink-05 px-1.5 py-[3px] align-[1px] type-xs leading-none font-medium text-text-3";
const MENU = {
	inflow:
		"max-mk-nav:absolute max-mk-nav:inset-x-0 max-mk-nav:top-[70px] max-mk-nav:flex-col max-mk-nav:border-b max-mk-nav:border-mk-line " +
		"max-mk-nav:bg-mk-canvas max-mk-nav:px-page max-mk-nav:pt-3 max-mk-nav:pb-5 max-mk-nav:shadow-mk-menu max-mk-sm:top-16",
	pill:
		"max-mk-nav:absolute max-mk-nav:inset-x-0 max-mk-nav:top-[calc(100%_+_8px)] max-mk-nav:flex-col max-mk-nav:border " +
		"max-mk-nav:border-mk-line max-mk-nav:bg-white max-mk-nav:px-4 max-mk-nav:pt-3 max-mk-nav:pb-4 max-mk-nav:shadow-mk-menu",
};

const focusWhenNotPointed = (e: MouseEvent<HTMLButtonElement>) => {
	if (e.detail === 0) e.currentTarget.focus();
};

function NavBar({ which, links, cta, signin, start, logo, arrow, menuIcon, open, onToggle, onLinkClick }: BarProps) {
	const pill = which === "pill";
	const menuId = pill ? "pill-menu" : "site-menu";
	return (
		<div
			className={cn(
				"mx-auto flex max-w-mk items-center gap-7 px-page max-mk-sm:gap-3",
				pill ? "h-[60px] pr-2 max-mk-sm:h-14 max-mk-sm:pr-[7px]" : "h-[70px] max-mk-sm:h-16",
			)}
		>
			<Link href="/" aria-label="Everyfield home" className="flex flex-none items-center no-underline">
				{logo}
			</Link>
			<nav id={menuId} aria-label="Main" className={cn("flex gap-1 type-md", open ? MENU[which] : "max-mk-nav:hidden")}>
				{links.map((l) => (
					<Link
						key={l.href}
						href={l.href}
						aria-current={l.current ? "page" : undefined}
						aria-label={l.tag ? `${l.label}, ${l.tag}` : undefined}
						onClick={onLinkClick}
						className={LINK}
					>
						{l.label}
						{l.tag ? <span className={TAG}>{l.tag}</span> : null}
					</Link>
				))}
				<Link href={signin.href} onClick={onLinkClick} className={cn(LINK, SIGNIN_IN_MENU[which])}>
					{signin.label}
				</Link>
				<Link href={start.href} onClick={onLinkClick} className={cn(LINK, "hidden max-mk-nav:inline-flex")}>
					{start.label}
				</Link>
				{pill ? null : (
					<Link
						href={cta.href}
						aria-current={cta.current ? "page" : undefined}
						onClick={onLinkClick}
						className="mt-2 hidden h-12 items-center self-start whitespace-nowrap bg-ink px-5 type-lg font-semibold text-cream no-underline hover:bg-ink-2 active:translate-y-px max-mk-xs:inline-flex"
					>
						{cta.label}
					</Link>
				)}
			</nav>
			<div className="ml-auto flex items-center gap-2">
				<Link
					href={signin.href}
					className={cn(
						"inline-flex rounded-nav-item px-3 py-2 type-md whitespace-nowrap text-text-2 no-underline hover:text-ink",
						SIGNIN[which],
					)}
				>
					{signin.label}
				</Link>
				<Link
					href={start.href}
					className="inline-flex rounded-nav-item px-3 py-2 type-md font-semibold whitespace-nowrap text-ink no-underline hover:bg-mk-line max-mk-nav:hidden"
				>
					{start.label}
				</Link>
				<Link
					href={cta.href}
					aria-current={cta.current ? "page" : undefined}
					className={buttonClass("primary", pill ? "pill" : "nav", pill ? undefined : "max-mk-xs:hidden")}
				>
					{cta.label}
					{arrow}
				</Link>
				<button
					type="button"
					aria-label="Menu"
					aria-expanded={open}
					aria-controls={menuId}
					{...(open ? shortcutMark("Escape", { inFields: true }) : {})}
					onClick={(e) => {
						focusWhenNotPointed(e);
						onToggle();
					}}
					className={cn(
						"hidden place-items-center rounded-nav-item border-0 bg-cream text-ink hover:bg-mk-surface-3 max-mk-nav:grid",
						pill ? "size-11 max-mk-sm:size-[42px]" : "size-[42px]",
					)}
				>
					{menuIcon}
				</button>
			</div>
		</div>
	);
}
