import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface Doodle {
	id: string;
	d: string;
	/** Position; the ones without "hidden" also show on phones. */
	className: string;
	color: string;
}

const BLUE = "text-primary";
const AMBER = "text-[#fbbf24]";

const DOODLES: Doodle[] = [
	{
		id: "root",
		d: "M4 27 L11 24 L19 42 L29 8 L46 8",
		className: "left-[5%] top-[11%] hidden size-20 xl:left-[9%] xl:block",
		color: BLUE,
	},
	{
		id: "star",
		d: "M24 5 L29 19 L44 19 L32 28 L37 43 L24 34 L11 43 L16 28 L4 19 L19 19 Z",
		className:
			"left-[1%] top-[36%] size-7 sm:hidden xl:top-[42%] xl:left-[14%] xl:block xl:size-10",
		color: AMBER,
	},
	{
		id: "triangle",
		d: "M24 6 L43 40 L5 40 Z",
		className: "left-[2%] top-[58%] hidden size-12 xl:block",
		color: AMBER,
	},
	{
		id: "pi",
		d: "M6 16 C14 10 34 13 42 10 M18 14 C18 26 16 36 10 40 M30 13 C29 26 28 40 38 38",
		className: "right-[5%] top-[9%] hidden size-20 xl:right-[9%] xl:block",
		color: AMBER,
	},
	{
		id: "spiral",
		d: "M24 24 C28 20 32 28 24 31 C14 34 10 20 22 14 C36 8 46 26 36 38",
		className:
			"right-[1%] top-[36%] size-8 sm:hidden xl:top-[42%] xl:right-[14%] xl:block xl:size-11",
		color: BLUE,
	},
	{
		id: "plus",
		d: "M24 8 L24 40 M8 24 L40 24",
		className: "right-[3%] top-[60%] hidden size-10 xl:block",
		color: BLUE,
	},
];

/** School doodles around the home headline: drawn in pen one after another, then drifting gently. */
export function Doodles() {
	return (
		<div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
			{DOODLES.map((doodle, index) => (
				<svg
					aria-hidden="true"
					key={doodle.id}
					viewBox="0 0 48 48"
					fill="none"
					stroke="currentColor"
					strokeWidth="3.5"
					strokeLinecap="round"
					strokeLinejoin="round"
					className={cn(
						"doodle absolute overflow-visible opacity-60",
						doodle.color,
						doodle.className,
					)}
					style={
						{
							"--pen-delay": `${0.5 + index * 0.18}s`,
							"--pen-time": "0.8s",
							"--drift": `${5 + (index % 3)}s`,
						} as CSSProperties
					}
				>
					<path d={doodle.d} pathLength={1} className="pen-draw" />
				</svg>
			))}
		</div>
	);
}
