"use client";

import { useReducedMotion } from "@everyfield/ui/foundations";
import { ArrowLeft02Icon, ArrowRight02Icon, PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { useMemo, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { createAutoplay } from "../playback";

const interval = 6000;

export function Carousel({ intro, cards }: { intro: ReactNode; cards: ReactNode[] }) {
	const reduced = useReducedMotion();
	const [paused, setPaused] = useState(false);
	const [index, setIndex] = useState(0);
	const [running, setRunning] = useState(false);
	const start = useRef<{ x: number; y: number } | null>(null);
	const count = cards.length;
	const { move, hold, observe } = useMemo(() => {
		const timer = createAutoplay(interval, setRunning);
		function move(delta: number) {
			setIndex((i) => (i + delta + count) % count);
			timer.restart();
		}
		return { move, observe: timer.observe<HTMLDivElement>(() => move(1), 0), hold: timer.hold };
	}, [count]);
	return (
		<div className="tour-layout">
			<div>
				{intro}
				<div className="tour-controls">
					{!reduced && (
						<button
							type="button"
							aria-label={paused ? "Play carousel" : "Pause carousel"}
							onClick={() => {
								hold("paused", !paused);
								setPaused(!paused);
							}}
						>
							<Icon icon={paused ? PlayIcon : PauseIcon} size={20} className="fill-current" />
						</button>
					)}
					<button type="button" aria-label="Previous card" onClick={() => move(-1)}>
						<Icon icon={ArrowLeft02Icon} size={22} />
					</button>
					<button type="button" aria-label="Next card" onClick={() => move(1)}>
						<Icon icon={ArrowRight02Icon} size={22} />
					</button>
					<div className="tour-dots" style={{ "--interval": interval + "ms" } as CSSProperties}>
						{cards.map((_, i) => (
							<span
								key={i}
								aria-current={i === index ? "step" : undefined}
								aria-label={`Card ${i + 1} of ${count}`}
								data-playing={running && index === i}
							/>
						))}
					</div>
				</div>
			</div>
			<div
				ref={observe}
				className="tour-track"
				aria-live={paused || reduced ? "polite" : "off"}
				onTouchStart={(e) => {
					const touch = e.touches[0];
					start.current = e.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
				}}
				onTouchEnd={(e) => {
					const origin = start.current;
					start.current = null;
					const end = e.changedTouches[0];
					if (!origin || !end) return;
					const dx = end.clientX - origin.x;
					if (Math.abs(dx) > Math.max(32, Math.abs(end.clientY - origin.y))) move(dx < 0 ? 1 : -1);
				}}
			>
				{cards.map((card, i) => {
					const offset = (i - index + count) % count;
					return (
						<article
							key={i}
							data-position={offset}
							data-waiting={offset === 1 || offset === 2}
							aria-hidden={offset !== 0}
						>
							{card}
							{(offset === 1 || offset === 2) && (
								<button
									type="button"
									className="absolute inset-0 z-10"
									tabIndex={-1}
									aria-label="Advance carousel"
									onClick={() => move(1)}
								/>
							)}
							<span aria-hidden="true" className="tour-number">
								{i + 1}
							</span>
						</article>
					);
				})}
			</div>
		</div>
	);
}
