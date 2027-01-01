"use client";

import { cn } from "@everyfield/ui/foundations";
import { useTransform } from "motion/react";
import { createContext, useContext, type ReactNode } from "react";
import type { Frame } from "./curves";
import { m } from "./m";
import { MText, usePanelClock, useTo } from "./scene";

export type Registry = Readonly<Record<string, (t: number, n: number) => unknown>>;
const FxContext = createContext<Registry>({});
export function FxProvider({ fx, children }: { fx: Registry; children: ReactNode }) {
	return <FxContext value={fx}>{children}</FxContext>;
}
function useFx<R>(id: string, n = 0): (t: number) => R {
	const f = useContext(FxContext)[id];
	if (!f) throw new Error(`no frame function "${id}" in this panel's registry`);
	return (t) => f(t, n) as R;
}
const useT = () => usePanelClock().t;

type Leaf = { fx: string; n?: number; className?: string; children?: ReactNode };

export function Move({ fx, n, as = "div", className, children }: Leaf & { as?: "div" | "span" }) {
	const s = useTo(useT(), useFx<Frame>(fx, n));
	const C = as === "span" ? m.span : m.div;
	return (
		<C className={cn("will-change-[transform,opacity]", className)} style={s}>
			{children}
		</C>
	);
}

export function Tf({
	fx,
	n,
	as = "span",
	className,
	children,
	layer = true,
}: Leaf & { as?: "div" | "span" | "i"; layer?: boolean }) {
	const transform = useTransform(useT(), useFx<string>(fx, n));
	const C = as === "div" ? m.div : as === "i" ? m.i : m.span;
	return (
		<C className={cn(layer && "will-change-transform", className)} style={{ transform }}>
			{children}
		</C>
	);
}

export function Count({
	fx,
	n,
	max,
	unit = "",
	className,
}: {
	fx: string;
	n?: number;
	max: number;
	unit?: string;
	className?: string;
}) {
	const value = useFx<number>(fx, n);
	const text = useTransform(useT(), (v) => String(Math.round(value(v))) + unit);
	return (
		<span className={cn("inline-grid whitespace-nowrap tabular-nums", className)}>
			<span aria-hidden="true" className="invisible col-start-1 row-start-1">
				{"0".repeat(String(max).length) + unit}
			</span>
			<MText value={text} data-n="" className="col-start-1 row-start-1" />
		</span>
	);
}
