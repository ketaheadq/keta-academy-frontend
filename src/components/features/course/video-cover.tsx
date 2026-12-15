import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The cover a video shows before it plays, drawn by us: the subject's colour, the title and a
 * play mark. Never YouTube's own thumbnail: it belongs to the channel and often shows the
 * teacher's face. Leave `title` out where it is already written beside the cover.
 * Decorative: the button or link around it carries the accessible name.
 */
export function VideoCover({
	title,
	label,
	color = "#0F172A",
	className,
}: Readonly<{ title?: string; label?: string | null; color?: string; className?: string }>) {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"absolute inset-0 flex flex-col justify-between p-5 text-left text-white sm:p-8",
				className,
			)}
			style={{
				backgroundColor: color,
				backgroundImage: "linear-gradient(135deg, rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.5))",
			}}
		>
			<span className="block">
				{label && (
					<span className="mb-2 block text-xs font-semibold tracking-[0.08em] text-white/85 uppercase sm:text-sm">
						{label}
					</span>
				)}
				{title && (
					<span className="font-display line-clamp-3 text-xl leading-tight font-bold text-balance sm:text-3xl">
						{title}
					</span>
				)}
			</span>
			<span className="text-ink flex size-14 items-center justify-center rounded-full bg-white shadow-lg transition-transform group-hover:scale-105 sm:size-16">
				<Play className="size-6 translate-x-0.5 sm:size-7" fill="currentColor" />
			</span>
		</span>
	);
}
