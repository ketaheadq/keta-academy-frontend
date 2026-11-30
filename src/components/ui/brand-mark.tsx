import { cn } from "@/lib/utils";

/** The KetaLearn "K" tile: blue with an amber dot. Decorative; pair it with the site name. */
export function BrandMark({ className }: Readonly<{ className?: string }>) {
	return (
		<svg
			viewBox="0 0 40 40"
			fill="none"
			aria-hidden="true"
			className={cn("size-9 shrink-0", className)}
		>
			<rect width="40" height="40" rx="11" fill="#2952E3" />
			<path d="M11 9H17V18L25 9H32L23 19L33 31H26L17 22V31H11V9Z" fill="#FFFFFF" />
			<circle cx="31.5" cy="8.5" r="3.5" fill="#F5A524" stroke="#2952E3" strokeWidth="1.5" />
		</svg>
	);
}
