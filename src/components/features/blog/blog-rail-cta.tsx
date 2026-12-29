"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { turnToDust } from "@/components/motion/dust";

/** How far the rail's column has to be scrolled past the top before the card goes. */
const READING_FROM = 200;

/**
 * The call to action under the contents rail. Visitors come to read, so once they are into the
 * text it turns to dust and stays away until the post is opened again. It waits while it is
 * pointed at or focused, and leaves without the animation when motion is reduced.
 */
export function BlogRailCta() {
	const ref = useRef<HTMLAnchorElement>(null);
	const [gone, setGone] = useState(false);

	useEffect(() => {
		const card = ref.current;
		const column = card?.closest("aside");
		if (gone || !card || !column) return;

		let stop: (() => void) | undefined;
		const onScroll = () => {
			if (column.getBoundingClientRect().top > -READING_FROM) return;
			const box = card.getBoundingClientRect();
			// Narrow screens never show the card.
			if (!box.width || card.matches(":hover, :focus-visible")) return;
			window.removeEventListener("scroll", onScroll);

			const onScreen = box.top < window.innerHeight && box.bottom > 0;
			if (!onScreen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
				setGone(true);
				return;
			}
			stop = turnToDust(card, {
				background: "#0f172a",
				glint: "rgb(143 168 255 / 0.45)",
				onDone: () => setGone(true),
			});
		};
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", onScroll);
			stop?.();
		};
	}, [gone]);

	if (gone) return null;

	return (
		<Link
			ref={ref}
			href="/deneme-sinavlari"
			className="console holo-edge group relative hidden rounded-3xl p-6 lg:block"
		>
			<p className="text-xs font-semibold tracking-[0.08em] text-[#8FA8FF] uppercase">Sıra sende</p>
			<p className="font-display mt-2 text-xl leading-tight font-bold tracking-[-0.03em]">
				Bir deneme çöz, eksiğini gör.
			</p>
			<p className="mt-2 text-sm text-white/65">Ücretsiz, kayıt gerekmez.</p>
			<span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#FBBF24]">
				Denemeye başla
				<ArrowRight
					className="size-4 transition-transform duration-300 group-hover:translate-x-1"
					aria-hidden="true"
				/>
			</span>
		</Link>
	);
}
