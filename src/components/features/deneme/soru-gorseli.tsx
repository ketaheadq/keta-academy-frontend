import Image from "next/image";
import type { Media } from "@/lib/deneme";
import { cn } from "@/lib/utils";

/** The widest each kind is shown, in pixels. */
const WIDTH = { soru: 800, secenek: 224 };

/** A question's or an answer option's picture, sent in the size the screen needs. */
export function SoruGorseli({
	media,
	tur,
	className,
}: Readonly<{ media: Media; tur: keyof typeof WIDTH; className?: string }>) {
	if (!media?.url) return null;
	const width = media.width ?? 800;
	const shown = Math.min(width, WIDTH[tur]);
	return (
		<Image
			src={media.url}
			alt={media.alt}
			width={width}
			height={media.height ?? 450}
			sizes={`(max-width: ${shown}px) 100vw, ${shown}px`}
			// SVG figures are already sharp at any size; the optimiser would reject them.
			unoptimized={/\.svg(\?|$)/i.test(media.url)}
			className={cn(
				"h-auto max-w-full rounded-lg",
				tur === "secenek" && "max-h-28 w-auto max-w-[min(100%,14rem)] object-contain",
				className,
			)}
		/>
	);
}
