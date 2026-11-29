import { cn } from "@/lib/utils";

export function BrandMark({ className }: Readonly<{ className?: string }>) {
	return (
		<svg
			viewBox="0 0 40 40"
			fill="none"
			aria-hidden="true"
			className={cn("size-9 shrink-0", className)}
		>
			<rect width="40" height="40" rx="11" fill="#c9f66f" />
			<path d="M10 9H16V18L24 9H31L22 19L32 31H25L16 22V31H10V9Z" fill="#171a15" />
			<circle cx="31" cy="9" r="2.5" fill="#171a15" />
		</svg>
	);
}
