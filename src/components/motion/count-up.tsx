"use client";

import { useEffect, useState } from "react";

const DURATION_MS = 1100;

/** Counts from zero to `value`. Screen readers get the final number at once. */
export function CountUp({ value }: Readonly<{ value: number }>) {
	const [shown, setShown] = useState(0);

	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setShown(value);
			return;
		}
		let frame = 0;
		let start: number | null = null;
		const step = (now: number) => {
			start ??= now;
			const progress = Math.min(1, (now - start) / DURATION_MS);
			setShown(progress === 1 ? value : value * (1 - (1 - progress) ** 3));
			if (progress < 1) frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
		return () => cancelAnimationFrame(frame);
	}, [value]);

	const digits = Number.isInteger(value) ? 0 : 2;
	const text =
		shown === value
			? value.toLocaleString("tr-TR")
			: shown.toLocaleString("tr-TR", {
					minimumFractionDigits: digits,
					maximumFractionDigits: digits,
				});

	return (
		<>
			<span aria-hidden="true" className="tabular-nums">
				{text}
			</span>
			<span className="sr-only">{value.toLocaleString("tr-TR")}</span>
		</>
	);
}
