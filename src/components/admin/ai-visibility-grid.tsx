"use client";

import { Check, Copy } from "lucide-react";
import { useState, useTransition } from "react";
import { saveAiVisibility } from "@/app/admin/actions";
import {
	AI_QUESTIONS,
	AI_RESULTS,
	AI_TOOLS,
	type AiEntry,
	type AiResult,
} from "@/lib/ai-visibility";
import { cn } from "@/lib/utils";

type Cell = { sonuc: AiResult | null; ilkKaynak: string };

const cellKey = (arac: string, soru: number) => `${arac}:${soru}`;

/** The mark's colour says the same as its letter and its title; it is never the only cue. */
const RESULT_STYLE: Record<AiResult, string> = {
	K: "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
	A: "border-accent/60 bg-accent/15 text-amber-800 dark:text-accent",
	"-": "border-foreground/30 bg-muted text-foreground",
};

function CopyButton({ text }: Readonly<{ text: string }>) {
	const [copied, setCopied] = useState(false);
	return (
		<button
			type="button"
			onClick={async () => {
				await navigator.clipboard.writeText(text);
				setCopied(true);
				setTimeout(() => setCopied(false), 1500);
			}}
			className="text-muted-foreground hover:border-primary hover:text-foreground flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors"
		>
			{copied ? <Check className="size-4" /> : <Copy className="size-4" />}
			{copied ? "Kopyalandı" : "Soruyu kopyala"}
		</button>
	);
}

/**
 * One month of the AI visibility log: for each fixed question and each assistant, whether the
 * site was cited (K), named (A) or absent (—), and which source came first. Every change is
 * saved at once.
 */
export function AiVisibilityGrid({ ay, entries }: Readonly<{ ay: string; entries: AiEntry[] }>) {
	const [cells, setCells] = useState<Record<string, Cell>>(() =>
		Object.fromEntries(
			entries.map((entry) => [
				cellKey(entry.arac, entry.soru),
				{ sonuc: entry.sonuc, ilkKaynak: entry.ilkKaynak ?? "" },
			]),
		),
	);
	const [error, setError] = useState<string | null>(null);
	const [, startTransition] = useTransition();

	const save = (arac: string, soru: number, cell: Cell) => {
		setCells((all) => ({ ...all, [cellKey(arac, soru)]: cell }));
		startTransition(async () => {
			try {
				await saveAiVisibility({ ay, arac, soru, sonuc: cell.sonuc, ilkKaynak: cell.ilkKaynak });
				setError(null);
			} catch {
				setError("Kaydedilemedi. Bağlantınızı kontrol edip yeniden deneyin.");
			}
		});
	};

	return (
		<div className="space-y-4">
			{error && (
				<p className="border-destructive/40 bg-destructive/10 text-destructive rounded-xl border px-4 py-3 text-sm font-medium">
					{error}
				</p>
			)}
			{AI_QUESTIONS.map((question) => (
				<section key={question.no} className="bg-card rounded-2xl border p-5">
					<div className="flex flex-wrap items-start justify-between gap-3">
						<p className="max-w-3xl font-medium">
							<span className="text-muted-foreground mr-2 tabular-nums">{question.no}.</span>
							{question.text}
							<span className="bg-muted text-muted-foreground ml-2 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap">
								{question.type}
							</span>
						</p>
						<CopyButton text={question.text} />
					</div>
					<div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
						{AI_TOOLS.map((tool) => {
							const cell = cells[cellKey(tool.key, question.no)] ?? {
								sonuc: null,
								ilkKaynak: "",
							};
							return (
								<fieldset key={tool.key} className="min-w-0 space-y-2">
									<legend className="text-sm font-semibold">{tool.label}</legend>
									<div className="flex gap-1.5">
										{AI_RESULTS.map((result) => {
											const active = cell.sonuc === result.value;
											return (
												<button
													key={result.value}
													type="button"
													aria-pressed={active}
													aria-label={`${tool.label}: ${result.label}`}
													title={result.label}
													onClick={() =>
														save(tool.key, question.no, {
															...cell,
															sonuc: active ? null : result.value,
														})
													}
													className={cn(
														"h-9 flex-1 rounded-lg border text-sm font-bold transition-colors",
														active
															? RESULT_STYLE[result.value]
															: "bg-background text-muted-foreground hover:border-primary hover:text-foreground",
													)}
												>
													{result.value === "-" ? "—" : result.value}
												</button>
											);
										})}
									</div>
									<input
										defaultValue={cell.ilkKaynak}
										placeholder="İlk sıradaki kaynak"
										aria-label={`${tool.label}: ilk sıradaki kaynak`}
										onBlur={(e) => {
											const value = e.target.value.trim();
											if (value !== cell.ilkKaynak)
												save(tool.key, question.no, { ...cell, ilkKaynak: value });
										}}
										className="bg-background border-input placeholder:text-muted-foreground/70 focus-visible:border-primary w-full rounded-lg border px-3 py-1.5 text-sm outline-none"
									/>
								</fieldset>
							);
						})}
					</div>
				</section>
			))}
		</div>
	);
}
