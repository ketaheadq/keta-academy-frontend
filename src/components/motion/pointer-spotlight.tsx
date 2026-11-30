"use client";

import { useEffect } from "react";

const SELECTOR = ".interactive-card, .spotlight";

/**
 * One delegated listener drives the cursor-following light on every card.
 *
 * It writes `--mx` / `--my` (pointer position relative to the hovered card) so
 * the CSS radial gradient in `.interactive-card::after` can follow the cursor.
 * Coarse pointers and reduced-motion users skip it entirely; cards still get
 * their static hover glow from CSS.
 */
export function PointerSpotlight() {
	useEffect(() => {
		if (
			window.matchMedia("(pointer: coarse)").matches ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		) {
			return;
		}

		let frame = 0;
		let lastEvent: PointerEvent | null = null;

		const paint = () => {
			frame = 0;
			const event = lastEvent;
			if (!event) return;
			const target = (event.target as Element | null)?.closest<HTMLElement>(SELECTOR);
			if (!target) return;
			const rect = target.getBoundingClientRect();
			target.style.setProperty("--mx", `${event.clientX - rect.left}px`);
			target.style.setProperty("--my", `${event.clientY - rect.top}px`);
		};

		const onMove = (event: PointerEvent) => {
			lastEvent = event;
			if (!frame) frame = requestAnimationFrame(paint);
		};

		document.addEventListener("pointermove", onMove, { passive: true });
		return () => {
			document.removeEventListener("pointermove", onMove);
			if (frame) cancelAnimationFrame(frame);
		};
	}, []);

	return null;
}
