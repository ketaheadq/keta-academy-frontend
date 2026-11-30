import Image from "next/image";
import { BrandMark } from "@/components/ui/brand-mark";
import { cn } from "@/lib/utils";

interface BlogCoverProps {
	image: { url: string; alt: string } | null;
	title: string;
	sizes: string;
	/** Set on the one cover that is the page's largest image. */
	priority?: boolean;
	className?: string;
}

/**
 * A post's cover, filling its (positioned) parent. A post without an image gets the brand's
 * dark panel with the title's first letter, so a row of cards never shows the same stock photo.
 */
export function BlogCover({ image, title, sizes, priority, className }: Readonly<BlogCoverProps>) {
	if (image) {
		return (
			<Image
				src={image.url}
				alt={image.alt}
				fill
				sizes={sizes}
				priority={priority}
				className={cn("object-cover", className)}
			/>
		);
	}

	return (
		<div
			aria-hidden="true"
			className={cn("console absolute inset-0 flex items-end justify-between p-5", className)}
		>
			<span className="font-display text-7xl leading-none font-extrabold text-white/15">
				{title.trim().charAt(0).toLocaleUpperCase("tr-TR")}
			</span>
			<BrandMark className="size-8 opacity-90" />
		</div>
	);
}
