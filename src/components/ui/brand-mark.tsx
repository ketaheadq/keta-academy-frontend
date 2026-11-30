import { useId } from "react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: Readonly<{ className?: string }>) {
	const id = useId();
	const fill = `${id}-fill`;
	const shine = `${id}-shine`;
	return (
		<svg
			viewBox="0 0 40 40"
			fill="none"
			aria-hidden="true"
			className={cn("size-9 shrink-0 drop-shadow-[0_6px_16px_rgb(201_246_111/0.45)]", className)}
		>
			<defs>
				<linearGradient id={fill} x1="4" y1="2" x2="36" y2="40" gradientUnits="userSpaceOnUse">
					<stop stopColor="#dfff9c" />
					<stop offset="0.55" stopColor="#c9f66f" />
					<stop offset="1" stopColor="#a6d84d" />
				</linearGradient>
				<linearGradient id={shine} x1="0" y1="0" x2="0" y2="20" gradientUnits="userSpaceOnUse">
					<stop stopColor="#ffffff" stopOpacity="0.55" />
					<stop offset="1" stopColor="#ffffff" stopOpacity="0" />
				</linearGradient>
			</defs>
			<rect width="40" height="40" rx="12" fill={`url(#${fill})`} />
			<rect x="1" y="1" width="38" height="19" rx="11" fill={`url(#${shine})`} />
			<path d="M10 9H16V18L24 9H31L22 19L32 31H25L16 22V31H10V9Z" fill="#171a15" />
			<circle cx="31.5" cy="8.5" r="3" fill="#6558f5" stroke="#171a15" strokeWidth="1.5" />
		</svg>
	);
}
