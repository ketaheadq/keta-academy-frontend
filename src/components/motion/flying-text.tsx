import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * A heading whose words fly up into place one after another.
 *
 * CSS only (`.fly-word` in globals.css), so the words are in the server HTML and stay readable
 * without JavaScript, with reduced motion, and where scroll timelines are missing.
 *
 * "load" plays once when the page opens; "scroll" follows the heading into view.
 */
export function FlyingText({
	text,
	trigger = "scroll",
	underline,
}: Readonly<{
	text: string;
	trigger?: "load" | "scroll";
	/** The one word that gets a pen line under it once the heading has landed. */
	underline?: string;
}>) {
	return text.split(" ").map((word, index) => (
		// The words of a heading never reorder, and the same word can appear twice.
		// biome-ignore lint/suspicious/noArrayIndexKey: position is the word's identity
		<span key={`${index}-${word}`}>
			{index > 0 && " "}
			<span
				className={cn(
					"fly-word relative",
					trigger === "load" ? "fly-word-load" : "fly-word-scroll",
				)}
				style={{ "--word": index } as CSSProperties}
			>
				{word}
				{word === underline && <PenLine />}
			</span>
		</span>
	));
}

function PenLine() {
	return (
		<svg
			viewBox="0 0 100 10"
			preserveAspectRatio="none"
			aria-hidden="true"
			className="absolute inset-x-0 -bottom-[0.14em] -z-10 h-[0.2em] w-full overflow-visible"
		>
			<path
				d="M2 6 C24 2 58 2 98 5"
				pathLength={1}
				fill="none"
				stroke="#fbbf24"
				strokeWidth="5"
				strokeLinecap="round"
				className="pen-draw"
				style={{ "--pen-delay": "0.9s", "--pen-time": "0.5s" } as CSSProperties}
			/>
		</svg>
	);
}
