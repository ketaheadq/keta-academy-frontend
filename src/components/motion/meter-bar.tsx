import { cn } from "@/lib/utils";

/**
 * A horizontal meter that grows to its value as it scrolls into view.
 *
 * The growth is a CSS animation (`.meter-fill` in globals.css), not a JS one: the
 * bar is rendered at its real value on the server, so it is never stuck empty,
 * not before hydration, not without JavaScript, and not for people with reduced
 * motion, who simply see the bar at its value.
 */
export function MeterBar({
	value,
	className,
	ariaLabel,
}: Readonly<{
	/** 0-100. */
	value: number;
	className?: string;
	ariaLabel?: string;
}>) {
	const clamped = Math.max(0, Math.min(100, value));
	// Without a label the percentage is already printed next to the bar, so the bar
	// itself is decoration and must not be announced twice.
	const semantics = ariaLabel
		? {
				role: "meter" as const,
				"aria-label": ariaLabel,
				"aria-valuenow": clamped,
				"aria-valuemin": 0,
				"aria-valuemax": 100,
			}
		: { "aria-hidden": true as const };

	return (
		<div
			className="h-2 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,currentColor_12%,transparent)]"
			{...semantics}
		>
			<div
				className={cn("meter-fill h-full rounded-full", className)}
				style={{ width: `${clamped}%` }}
			/>
		</div>
	);
}
