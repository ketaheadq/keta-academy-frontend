"use client";

import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const STYLE = {
	/** Unrolls from top to bottom: cards led by a picture (posts, courses, tutors). */
	curtain: "card-curtain",
	/** A pen line runs around the card: exam cards. Expects a `rounded-3xl` card. */
	pen: "card-pen",
	/** Only the parts marked `card-pop-part` jump in: calculators. */
	pop: "card-pop",
};

/**
 * One card's entrance in a grid (`.card-*` in globals.css). None of them fades or scales the
 * card itself: browsers draw the text as a scaled picture during that, and it looks blurred.
 *
 * It plays once, when the card appears; a card further down waits until it is scrolled to.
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
		if (!card || card.getBoundingClientRect().top < globalThis.innerHeight) return;
		card.dataset.wait = "";
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				delete card.dataset.wait;
				observer.disconnect();
			},
			{ threshold: 0.15 },
		);
		observer.observe(card);
		return () => {
			observer.disconnect();
			delete card.dataset.wait;
		};
	}, []);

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
