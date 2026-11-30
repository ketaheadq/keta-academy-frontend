import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll reveals driven entirely by CSS (`animation-timeline: view()`, see
 * globals.css `.reveal`).
 *
 * Content is fully visible in the server HTML and stays visible where scroll
 * timelines are unsupported, motion is reduced, or JS never loads. Nothing
 * here hydrates, so a reveal can never hide the LCP element or flash content
 * out and back in when React takes over. Elements already on screen at load
 * sit at the end of their range, so they render settled instead of animating.
 */

export type RevealVariant = "up" | "fade" | "scale";

type RevealProps = {
	children: React.ReactNode;
	className?: string;
	/** "up" for sections and cards, "fade" for text or images that would drift. */
	variant?: RevealVariant;
	/** Seconds in the old time-based API; now shifts the scroll range a little later. */
	delay?: number;
	/** Kept for API compatibility: how much of the element must enter before it settles. */
	amount?: number;
	/** Keeps semantic markup intact — a section should not become a div just to animate. */
	as?: "div" | "section" | "article" | "li" | "aside" | "figure";
	id?: string;
	/** Section headings are labelled by id, and that relationship has to survive the wrapper. */
	labelledBy?: string;
};

export function Reveal({
	children,
	className,
	variant = "up",
	delay = 0,
	as: Tag = "div",
	id,
	labelledBy,
}: Readonly<RevealProps>) {
	const style = delay
		? ({ "--reveal-shift": `${Math.min(delay * 40, 20)}%` } as CSSProperties)
		: undefined;
	return (
		<Tag
			id={id}
			aria-labelledby={labelledBy}
			className={cn("reveal", `reveal-${variant}`, className)}
			style={style}
		>
			{children}
		</Tag>
	);
}

/**
 * Staggers its `RevealItem` children: each successive item settles a little
 * further into the scroll, so a row of cards arrives left to right.
 */
export function RevealGroup({
	children,
	className,
}: Readonly<{
	children: React.ReactNode;
	className?: string;
	/** Kept for API compatibility; stagger is set in CSS. */
	gap?: number;
	amount?: number;
}>) {
	return <div className={cn("reveal-group", className)}>{children}</div>;
}

/** One staggered cell. Must be a direct child of `RevealGroup` to inherit timing. */
export function RevealItem({
	children,
	className,
	variant = "up",
}: Readonly<{ children: React.ReactNode; className?: string; variant?: RevealVariant }>) {
	return <div className={cn("reveal", `reveal-${variant}`, className)}>{children}</div>;
}
