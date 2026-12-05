"use client";

import { useEffect } from "react";

/** Typing "/" anywhere except in a text field moves focus to the search field `targetId`. */
export function SearchHotkey({ targetId }: Readonly<{ targetId: string }>) {
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
			const active = document.activeElement as HTMLElement | null;
			if (active?.closest("input, textarea, select, [contenteditable='true']")) return;
			const input = document.getElementById(targetId);
			// Hidden on narrow screens: leave the key alone there.
			if (!(input instanceof HTMLInputElement) || input.getClientRects().length === 0) return;
			event.preventDefault();
			input.focus();
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [targetId]);
	return null;
}
