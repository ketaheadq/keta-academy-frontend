"use client";

import { Check } from "lucide-react";
import type { Hedef } from "@/lib/auth";
import { GRADES, HEDEFLER } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const option =
	"has-[:focus-visible]:ring-primary/30 relative flex cursor-pointer items-center justify-center rounded-xl border bg-card transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-[3px] hover:border-primary/60";

/** Step: which grade the student is in. Radio inputs, styled as a grid of tiles. */
export function GradeStep({
	value,
	onChange,
}: Readonly<{ value: number | null; onChange: (grade: number) => void }>) {
	return (
		<fieldset>
			<legend className="font-display text-xl font-bold tracking-[-0.02em]">
				Kaçıncı sınıftasın?
			</legend>
			<p className="text-muted-foreground mt-1 text-sm">Sana bu sınıfın derslerini göstereceğiz.</p>
			<div className="mt-5 grid grid-cols-4 gap-2.5">
				{GRADES.map((grade) => (
					<label key={grade} className={cn(option, "h-16 flex-col")}>
						<input
							type="radio"
							name="sinif"
							value={grade}
							checked={value === grade}
							onChange={() => onChange(grade)}
							className="sr-only"
						/>
						<span className="font-display text-2xl leading-none font-extrabold">{grade}</span>
						<span className="text-xs font-semibold opacity-80">sınıf</span>
					</label>
				))}
			</div>
		</fieldset>
	);
}

/** Step: what the student is preparing for. */
export function GoalStep({
	value,
	onChange,
}: Readonly<{ value: Hedef | null; onChange: (goal: Hedef) => void }>) {
	return (
		<fieldset>
			<legend className="font-display text-xl font-bold tracking-[-0.02em]">
				Neye hazırlanıyorsun?
			</legend>
			<p className="text-muted-foreground mt-1 text-sm">Sonra profilinden değiştirebilirsin.</p>
			<div className="mt-5 grid gap-2.5">
				{HEDEFLER.map((goal) => (
					<label key={goal.value} className={cn(option, "justify-between gap-3 px-4 py-3.5")}>
						<input
							type="radio"
							name="hedef"
							value={goal.value}
							checked={value === goal.value}
							onChange={() => onChange(goal.value)}
							className="sr-only"
						/>
						<span className="flex flex-col text-left">
							<span className="font-semibold">{goal.title}</span>
							<span className="text-sm opacity-75">{goal.description}</span>
						</span>
						<span
							aria-hidden="true"
							className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current/30"
						>
							{value === goal.value ? <Check className="size-4" /> : null}
						</span>
					</label>
				))}
			</div>
		</fieldset>
	);
}

/** "Adım 2 / 3" with a bar, announced politely when the step changes. */
export function StepProgress({ step, total }: Readonly<{ step: number; total: number }>) {
	return (
		<div>
			<p
				className="text-muted-foreground text-xs font-semibold tracking-[0.08em] uppercase"
				aria-live="polite"
			>
				Adım {step} / {total}
			</p>
			<div className="mt-2 flex gap-1.5" aria-hidden="true">
				{Array.from({ length: total }, (_, index) => (
					<span
						// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length progress segments.
						key={index}
						className={cn(
							"h-1.5 flex-1 rounded-full",
							index < step ? "bg-electric" : "bg-secondary",
						)}
					/>
				))}
			</div>
		</div>
	);
}
