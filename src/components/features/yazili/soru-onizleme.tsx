import { SoruGorseli } from "@/components/features/deneme/soru-gorseli";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import type { DenemeDetail, SonucOzeti } from "@/lib/deneme";
import { cn } from "@/lib/utils";

type Cevap = NonNullable<SonucOzeti["cevaplar"]>[number];
/** Without `verilen` (the panel) only the right answer is marked. */
type GosterilenCevap = Omit<Cevap, "verilen"> & Partial<Pick<Cevap, "verilen">>;

export const cevapDurumu = ({ verilen, dogru }: Cevap) => {
	if (!verilen) return "bos";
	return verilen === dogru ? "dogru" : "yanlis";
};

export const CEVAP_DURUMU = {
	dogru: {
		label: "Doğru",
		className: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
	},
	yanlis: {
		label: "Yanlış",
		className: "border-destructive/40 bg-destructive/10 text-destructive",
	},
	bos: { label: "Boş", className: "bg-secondary text-muted-foreground" },
};

/**
 * Exam questions as plain readable HTML. Without `cevaplar` they show no answers: what the yazılı page
 * shows so a parent sees the level and a search engine sees real questions, not only a button.
 * With `cevaplar` (a finished exam) each question also shows the given and the right answer, and with
 * `cozumler` its solution.
 */
export function SoruOnizleme({
	sorular,
	cevaplar,
	cozumler,
}: Readonly<{
	sorular: DenemeDetail["sorular"];
	cevaplar?: GosterilenCevap[];
	cozumler?: NonNullable<SonucOzeti["cozumler"]>;
}>) {
	const cevapOf = new Map(cevaplar?.map((cevap) => [cevap.no, cevap]));
	const cozumOf = new Map(cozumler?.map(({ no, cozum }) => [no, cozum]));
	return (
		<ol className="space-y-4">
			{sorular.map((soru) => {
				const cevap = cevapOf.get(soru.no);
				const cozum = cozumOf.get(soru.no);
				const durum =
					cevap?.verilen === undefined
						? null
						: CEVAP_DURUMU[cevapDurumu({ ...cevap, verilen: cevap.verilen })];
				return (
					<li
						key={soru.no}
						id={cevap && `cevap-${soru.no}`}
						className="bg-card scroll-mt-28 rounded-2xl border p-4 shadow-sm sm:p-6"
					>
						<h3 className="text-muted-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
							{soru.no}. soru
							{durum && (
								<span className={cn("rounded-full border px-2.5 py-0.5 text-xs", durum.className)}>
									{durum.label}
								</span>
							)}
						</h3>
						<div className="text-foreground">
							<RichTextRenderer content={soru.metin} />
						</div>
						<SoruGorseli media={soru.gorsel} tur="soru" className="mt-3" />
						<ul className="mt-4 grid gap-2 sm:grid-cols-2">
							{soru.secenekler.map((secenek) => {
								const dogru = cevap?.dogru === secenek.harf;
								const verilen = cevap?.verilen === secenek.harf;
								let not = "";
								if (dogru) not = verilen ? "Senin cevabın, doğru" : "Doğru cevap";
								else if (verilen) not = "Senin cevabın";
								return (
									<li
										key={secenek.harf}
										className={cn(
											"flex items-start gap-3 rounded-xl border p-3",
											dogru && "border-emerald-600/60 bg-emerald-500/10",
											verilen && !dogru && "border-destructive/60 bg-destructive/10",
										)}
									>
										<span className="bg-secondary text-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">
											{secenek.harf}
										</span>
										<span className="min-w-0 pt-0.5">
											{secenek.metin}
											<SoruGorseli media={secenek.gorsel} tur="secenek" className="mt-2" />
											{not && (
												<span
													className={cn(
														"mt-0.5 block text-xs font-semibold",
														dogru ? CEVAP_DURUMU.dogru.className : "text-destructive",
														"border-0 bg-transparent",
													)}
												>
													{not}
												</span>
											)}
										</span>
									</li>
								);
							})}
						</ul>
						{cozum && (
							<div className="bg-secondary/60 text-foreground mt-4 rounded-xl p-4">
								<h4 className="mb-1 text-sm font-semibold">Çözüm</h4>
								<RichTextRenderer content={cozum} />
							</div>
						)}
					</li>
				);
			})}
		</ol>
	);
}
