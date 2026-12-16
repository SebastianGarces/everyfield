import { cn, Lockup, LogoMark } from "@everyfield/ui/foundations";
import Link from "next/link";
import type { ReactNode } from "react";

const GRAIN =
	"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export function AuthFrame({ children }: { children: ReactNode }) {
	return (
		<div className="group/auth grid min-h-dvh grid-cols-2 has-[[data-seat-create]]:block max-app-md:grid-cols-1 max-app-md:grid-rows-[auto_1fr]">
			<aside
				aria-label="Everyfield"
				className="group-has-[[data-seat-create]]/auth:hidden relative m-4 mr-0 flex flex-col overflow-hidden rounded-media bg-ink-fixed px-[52px] dark:group-not-has-[[data-sign-in]]/auth:shadow-[inset_0_0_0_1px_var(--ef-line)] py-11 text-cream max-app-md:m-3 max-app-md:px-6 max-app-md:py-6"
			>
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-overlay"
					style={{ backgroundImage: GRAIN }}
				/>
				<Link
					href="/"
					className="relative z-10 flex w-fit items-center gap-3 rounded-sm text-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
				>
					<Lockup className="h-[30px] w-auto max-app-sm:h-6" />
					<span className="sr-only">Everyfield home</span>
				</Link>
				<div className="relative z-10 mt-[110px] max-app-md:mt-8 max-app-md:max-w-[70%] max-app-sm:mt-6">
					<p className="font-display text-[44px] leading-[1.08] tracking-[-0.02em] text-balance max-app-md:text-[30px] max-app-sm:text-[26px]">
						Gather your people.
						<br />
						Plant your church.
					</p>
					<p className="mt-4 max-w-[420px] text-cream/72 max-app-sm:hidden">
						Your people, meetings and ministries in one place.
					</p>
				</div>
				<LogoMark className="pointer-events-none absolute -right-[110px] -bottom-[90px] w-[460px] app-md:group-has-[[data-sign-in]]/auth:-right-[90px] app-md:group-has-[[data-sign-in]]/auth:w-[400px] text-green-500 opacity-95 max-app-md:-right-16 max-app-md:-bottom-16 max-app-md:w-[220px] max-app-sm:w-[170px]" />
			</aside>
			<main
				id="main"
				className="grid place-items-center p-10 has-[[data-seat-create]]:min-h-dvh has-[[data-seat-create]]:p-0 max-app-md:content-start max-app-md:px-5 max-app-md:pt-8 max-app-md:pb-12"
			>
				<div className="w-full max-w-[400px] has-[[data-seat-create]]:min-h-[656px] has-[[data-seat-create]]:max-w-[306px] has-[[data-seat-create]]:px-[18px] has-[[data-seat-create]]:pt-[58px] has-[[data-seat-create]]:pb-[18px]">
					{children}
				</div>
			</main>
		</div>
	);
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
	return (
		<header>
			<h1 className="text-[34px] leading-[1.1] in-[[data-sign-in]]:text-text sm:in-[[data-sign-in]]:leading-[1.45] text-balance text-ink max-app-sm:text-[30px]">
				{title}
			</h1>
			{children ? <p className="mt-2 text-text-2 text-pretty">{children}</p> : null}
		</header>
	);
}

export function AuthFooter({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
	return (
		<p className={compact ? "mt-3 text-center text-xs text-text-3" : "mt-6 text-center text-sm text-text-2"}>
			{children}
		</p>
	);
}

export function AuthLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
	return (
		<Link href={href} className={cn("rounded-md font-semibold text-ink underline-offset-4 hover:underline", className)}>
			{children}
		</Link>
	);
}
