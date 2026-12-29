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

/**
 * Keeps only what a number box may hold: digits, and for decimals one "," or ".". Phones send
 * whatever their keyboard has, and a Turkish keyboard's decimal key is ",".
 */
export function sayiTemizle(value: string, ondalik: boolean): string {
	if (!ondalik) return value.replace(/\D/g, "");
	const temiz = value.replace(/[^\d.,]/g, "");
	const ayirac = temiz.search(/[.,]/);
	if (ayirac === -1) return temiz;
	return temiz.slice(0, ayirac + 1) + temiz.slice(ayirac + 1).replace(/[.,]/g, "");
}

/**
 * A labelled number box sized for thumbs. It is a text box with a numeric keyboard rather than
 * type="number": on Android, number inputs drop the Turkish decimal comma and some keyboards can't
 * type into them at all once React controls the value.
 */
export function SayiAlani({
	label,
	value,
	onChange,
	max,
	step = 1,
	placeholder = "0",
	invalid,
	className,
	srOnlyLabel,
}: Readonly<SayiAlaniProps>) {
	const id = useId();
	const ondalik = step !== 1;
	const kesirPayi = ondalik ? 3 : 0;
	const uzunluk = max === undefined ? 6 : String(Math.trunc(max)).length + kesirPayi;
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
				type="text"
				inputMode={ondalik ? "decimal" : "numeric"}
				pattern={ondalik ? "[0-9]*[.,]?[0-9]*" : "[0-9]*"}
				autoComplete="off"
				autoCorrect="off"
				spellCheck={false}
				enterKeyHint="next"
				maxLength={uzunluk}
				placeholder={placeholder}
				value={value}
				aria-invalid={invalid || undefined}
				onChange={(event) => onChange(sayiTemizle(event.target.value, ondalik))}
				className="h-11 px-3 text-center text-base tabular-nums md:text-base"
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
				<span
					key={typeof deger === "string" ? deger : undefined}
					className="number-pop inline-block"
				>
					{deger}
				</span>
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
