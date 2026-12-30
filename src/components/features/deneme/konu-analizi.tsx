import type { SonucOzeti } from "@/lib/deneme";
import { cn } from "@/lib/utils";

/** Colour of a success rate; the same limits as in the PDF report. */
function oranRengi(oran: number) {
	if (oran >= 75) return "bg-emerald-600";
	return oran >= 50 ? "bg-amber-500" : "bg-destructive";
}

/** Success per topic, the weakest first: where the student should start. */
export function KonuAnalizi({
	konular,
}: Readonly<{ konular: NonNullable<SonucOzeti["konuSonuclari"]> }>) {
	const named = konular.filter((konu) => konu.slug !== "diger");
	if (!named.length) return null;
	return (
		<section
			aria-labelledby="konu-analizi-baslik"
			className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6"
		>
			<h2 id="konu-analizi-baslik" className="text-foreground text-xl font-bold">
				Konu konu başarın
			</h2>
			<p className="text-muted-foreground mt-1 text-sm">
				En çok eksiğin olan konu en üstte: çalışmaya oradan başla.
			</p>
			<ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
				{named
					.slice()
					.sort((a, b) => a.oran - b.oran || b.toplam - a.toplam)
					.map((konu) => (
						<li key={konu.slug}>
							<div className="flex items-baseline justify-between gap-3 text-sm">
								<span className="text-foreground font-medium">{konu.ad}</span>
								<span className="text-muted-foreground shrink-0 tabular-nums">
									{konu.dogru}/{konu.toplam} doğru
								</span>
							</div>
							<div aria-hidden="true" className="bg-secondary mt-1.5 h-2 rounded-full">
								<div
									className={cn("h-full min-w-2 rounded-full", oranRengi(konu.oran))}
									style={{ width: `${konu.oran}%` }}
								/>
							</div>
						</li>
					))}
			</ul>
		</section>
	);
}
