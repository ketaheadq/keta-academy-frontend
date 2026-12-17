"use client";

import { type ReactNode, useId } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** "12,5" or "12.5" → 12.5; empty or invalid → NaN. */
export function sayiOku(value: string): number {
	const trimmed = value.trim().replace(",", ".");
	return trimmed === "" ? Number.NaN : Number(trimmed);
}

/** Empty counts as zero, for answer counts. */
export function adetOku(value: string): number {
	const parsed = sayiOku(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

interface SayiAlaniProps {
	label: string;
	value: string;
	onChange: (value: string) => void;
	min?: number;
	max?: number;
	step?: number | "any";
	placeholder?: string;
	invalid?: boolean;
	className?: string;
	srOnlyLabel?: boolean;
}

/** A labelled number box sized for thumbs: numeric keyboard on phones, no spinners. */
export function SayiAlani({
	label,
	value,
	onChange,
	min = 0,
	max,
	step = 1,
	placeholder = "0",
	invalid,
	className,
	srOnlyLabel,
}: Readonly<SayiAlaniProps>) {
	const id = useId();
	return (
		<div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
			<label
				htmlFor={id}
				className={cn("text-muted-foreground text-xs font-semibold", srOnlyLabel && "sr-only")}
			>
				{label}
			</label>
			<Input
				id={id}
				type="number"
				inputMode={step === 1 ? "numeric" : "decimal"}
				min={min}
				max={max}
				step={step}
				placeholder={placeholder}
				value={value}
				aria-invalid={invalid || undefined}
				onChange={(event) => onChange(event.target.value)}
				onFocus={(event) => event.currentTarget.select()}
				className="h-11 [appearance:textfield] px-3 text-center text-base tabular-nums md:text-base [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
			/>
		</div>
	);
}

/** The result panel: the always-dark console with one big number and its explanation. */
export function SonucPaneli({
	etiket,
	deger,
	altBilgi,
	children,
}: Readonly<{ etiket: string; deger: ReactNode; altBilgi?: ReactNode; children?: ReactNode }>) {
	return (
		<section
			aria-live="polite"
			className="console text-bone relative isolate overflow-hidden rounded-3xl p-6 sm:p-8"
		>
			<p className="text-bone/70 text-sm font-semibold">{etiket}</p>
			<p className="font-display mt-1 text-5xl font-extrabold tracking-[-0.04em] tabular-nums sm:text-6xl">
				{deger}
			</p>
			{altBilgi && <p className="text-bone/80 mt-2 text-sm leading-relaxed">{altBilgi}</p>}
			{children && <div className="mt-5">{children}</div>}
		</section>
	);
}

export function KartKutusu({
	children,
	className,
}: Readonly<{ children: ReactNode; className?: string }>) {
	return (
		<div
			className={cn(
				"bg-card rounded-3xl border p-4 shadow-[var(--shadow-float)] sm:p-6",
				className,
			)}
		>
			{children}
		</div>
	);
}
