"use client";

import { type CSSProperties, useEffect, useRef } from "react";

const RING =
	"M112 14 C40 10 6 50 10 88 C14 140 80 160 128 156 C190 152 226 122 220 78 C214 32 160 12 92 20";

const pen = (delay: number, time: number) =>
	({ "--pen-delay": `${delay}s`, "--pen-time": `${time}s` }) as CSSProperties;

/**
 * The 404 page's drawing: a pencil writes the number and circles it, and the zero has a face
 * whose eyes follow the pointer. Pointing at it (or tapping) makes the digits jump and smile.
 */
export function NotFoundDrawing() {
	const drawing = useRef<SVGSVGElement>(null);

	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const look = (event: PointerEvent) => {
			const element = drawing.current;
			if (!element) return;
			const box = element.getBoundingClientRect();
			const x = event.clientX - (box.left + box.width / 2);
			const y = event.clientY - (box.top + box.height / 2);
			const distance = Math.max(1, Math.hypot(x, y));
			const reach = Math.min(1, distance / 120) * 3.2;
			element.style.setProperty("--look-x", `${(x / distance) * reach}px`);
			element.style.setProperty("--look-y", `${(y / distance) * reach}px`);
		};
		window.addEventListener("pointermove", look, { passive: true });
		window.addEventListener("pointerdown", look, { passive: true });
		return () => {
			window.removeEventListener("pointermove", look);
			window.removeEventListener("pointerdown", look);
		};
	}, []);

	return (
		<svg
			ref={drawing}
			viewBox="0 0 230 170"
			role="img"
			aria-label="404"
			className="nf w-60 overflow-visible sm:w-80"
			fill="none"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			{/* Catches the pointer over the gaps between the strokes too. */}
			<rect x="10" y="14" width="210" height="142" rx="70" fill="transparent" />
			<g className="stroke-primary" strokeWidth="11">
				<g className="nf-digit" style={{ "--sira": 0 } as CSSProperties}>
					<path
						className="pen-draw"
						pathLength={1}
						style={pen(0.1, 0.4)}
						d="M66 46 L44 98 L88 96 M78 70 L75 126"
					/>
				</g>
				<g className="nf-digit" style={{ "--sira": 1 } as CSSProperties}>
					<path
						className="pen-draw"
						pathLength={1}
						style={pen(0.45, 0.4)}
						d="M118 46 C94 48 92 124 116 126 C142 126 143 48 118 46"
					/>
					<g className="nf-face" strokeWidth="3">
						<g className="nf-eyes">
							<circle className="nf-eye fill-primary" cx="111.5" cy="79" r="3" stroke="none" />
							<circle className="nf-eye fill-primary" cx="124" cy="79" r="3" stroke="none" />
						</g>
						<path className="nf-sad" d="M112.5 98 C115 94.5 120.5 94.5 123 98" />
						<path className="nf-happy" d="M111.5 93 C114 99.5 121.5 99.5 124 93" />
					</g>
				</g>
				<g className="nf-digit" style={{ "--sira": 2 } as CSSProperties}>
					<path
						className="pen-draw"
						pathLength={1}
						style={pen(0.8, 0.4)}
						d="M168 46 L148 98 L190 96 M180 70 L177 126"
					/>
				</g>
			</g>
			<path
				className="pen-draw"
				pathLength={1}
				style={pen(1.3, 1.3)}
				stroke="#fbbf24"
				strokeWidth="5"
				d={RING}
			/>
			{/* The pencil that draws the ring; its tip is at 0,0. */}
			<g className="nf-pencil" style={{ offsetPath: `path("${RING}")` }}>
				<g className="nf-pencil-body" strokeWidth="1.5" stroke="#0f172a">
					<path d="M0 0 L4 -13 L12 -8 Z" fill="#fde9c0" />
					<path d="M0 0 L1.5 -5 L4.6 -3 Z" fill="#0f172a" />
					<path d="M4 -13 L24 -45 L32 -40 L12 -8 Z" fill="#fbbf24" />
					<path d="M24 -45 L27 -50 L35 -45 L32 -40 Z" fill="#fb7185" />
				</g>
			</g>
		</svg>
	);
}
