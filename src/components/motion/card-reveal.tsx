"use client";

import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const STYLE = {
	/** Unrolls from top to bottom: cards led by a picture (posts, tutors). */
	curtain: "card-curtain",
	/** Flies in tilted, as if dealt onto a table: courses. */
	deal: "card-deal",
	/** The border softly lights up and fades: exam cards. Expects a `rounded-3xl` card. */
	glow: "card-glow",
	/** Only the parts marked `card-pop-part` jump in: calculators. */
	pop: "card-pop",
};

/**
 * One card's entrance in a grid (`.card-*` in globals.css). Only `deal` moves and fades the card
 * itself: browsers draw the text as a picture during that, and it can look blurred until it lands.
 *
 * It plays once, when the card appears; a card further down waits until it is scrolled to.
 * The glow plays again each time the card comes back on screen, from above or below; the others
 * hide what they bring in, so replaying them would take away content already seen.
 * The waiting is set from here, so without JavaScript every card is simply there.
 */
export function CardReveal({
	kind,
	index = 0,
	className,
	children,
}: Readonly<{
	kind: keyof typeof STYLE;
	/** Place in the grid: the cards of a row start one after another. */
	index?: number;
	className?: string;
	children: ReactNode;
}>) {
	const ref = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const card = ref.current;
		if (!card) return;
		const replays = kind === "glow";
		const below = card.getBoundingClientRect().top >= globalThis.innerHeight;
		if (!below && !replays) return;
		if (below) card.dataset.wait = "";
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) {
					// Fully off screen: ready to play again.
					if (replays) card.dataset.wait = "";
					return;
				}
				if (entry.intersectionRatio < 0.15) return;
				delete card.dataset.wait;
				if (!replays) observer.disconnect();
			},
			{ threshold: [0, 0.15] },
		);
		observer.observe(card);
		return () => {
			observer.disconnect();
			delete card.dataset.wait;
		};
	}, [kind]);

	return (
		<div
			ref={ref}
			className={cn("relative h-full *:h-full", STYLE[kind], className)}
			style={{ "--card": index % 3 } as CSSProperties}
		>
			{children}
		</div>
	);
}
