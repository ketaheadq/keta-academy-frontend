import Link from "next/link";
import { AiVisibilityGrid } from "@/components/admin/ai-visibility-grid";
import {
	AI_QUESTIONS,
	AI_RESULTS,
	AI_TOOLS,
	AI_TYPE_NOTES,
	type AiEntry,
	type AiQuestionType,
	isMonth,
} from "@/lib/ai-visibility";
import { cn } from "@/lib/utils";
import { aiEntries, aiExamsByMonth, currentMonth } from "@/server/admin/ai-visibility";
import { requireAdmin } from "@/server/admin/session";

const monthLabel = (ay: string) =>
	new Date(`${ay}-15T12:00:00Z`).toLocaleDateString("tr-TR", {
		timeZone: "UTC",
		month: "long",
		year: "numeric",
	});

const CARD = "bg-card rounded-2xl border p-5 md:p-6";
const TH = "px-4 py-2.5 font-semibold";
const TD = "px-4 py-2.5 tabular-nums";
const TYPES: AiQuestionType[] = ["Belirli", "Niş", "Genel"];

/** How many of a month's entries carry a result, and how many of those name the site. */
function tally(entries: AiEntry[]) {
	const checked = entries.filter((entry) => entry.sonuc !== null);
	return {
		checked: checked.length,
		cited: checked.filter((entry) => entry.sonuc === "K").length,
		named: checked.filter((entry) => entry.sonuc === "A").length,
	};
}

function Tile({
	label,
	value,
	detail,
}: Readonly<{ label: string; value: string; detail: string }>) {
	return (
		<div className={cn(CARD, "flex flex-col gap-1")}>
			<span className="text-muted-foreground text-sm font-medium">{label}</span>
			<span className="text-3xl leading-tight font-semibold tabular-nums">{value}</span>
			<span className="text-muted-foreground text-sm">{detail}</span>
		</div>
	);
}

/** Marketing: the monthly log of whether AI assistants name KetaLearn for ten fixed questions. */
export default async function AiVisibilityPage({
	searchParams,
}: Readonly<{
	searchParams: Promise<{ ay?: string }>;
}>) {
	await requireAdmin();
	const { ay: requested } = await searchParams;
	const thisMonth = currentMonth();
	const ay = requested && isMonth(requested) ? requested : thisMonth;
	const [entries, exams] = await Promise.all([aiEntries(), aiExamsByMonth()]);
	const months = [...new Set([thisMonth, ay, ...entries.map((entry) => entry.ay)])]
		// Newest first; "YYYY-MM" sorts by date as text.
		.sort((a, b) => b.localeCompare(a));
	const ofMonth = (month: string) => entries.filter((entry) => entry.ay === month);
	const current = ofMonth(ay);
	const now = tally(current);
	const cells = AI_QUESTIONS.length * AI_TOOLS.length;
	const typeOf = new Map(AI_QUESTIONS.map((question) => [question.no, question.type]));
	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-3xl font-semibold tracking-tight">AI görünürlüğü</h1>
				<p className="text-muted-foreground max-w-3xl text-sm">
					ChatGPT, Perplexity, Gemini ve Copilot'a ayda bir aynı on soruyu sorup KetaLearn'ün
					cevapta geçip geçmediğini buraya işaretleyin. Sorular bilerek sabit: ayları
					karşılaştırabilmek için değiştirilmez.
				</p>
			</div>

			<details className={CARD}>
				<summary className="cursor-pointer font-semibold">Nasıl yapılır?</summary>
				<ol className="text-muted-foreground mt-3 list-decimal space-y-1 pl-5 text-sm">
					<li>Ayın ilk haftası, gizli pencerede ve oturum açmadan sorun.</li>
					<li>Soruyu "Soruyu kopyala" ile alın, olduğu gibi yapıştırın.</li>
					<li>ChatGPT'de arama açık değilse sorunun sonuna "web'de ara" yazın.</li>
					<li>
						Cevaba göre işaretleyin:{" "}
						{AI_RESULTS.map((result, index) => (
							<span key={result.value}>
								{index > 0 && " · "}
								<strong className="text-foreground">
									{result.value === "-" ? "—" : result.value}
								</strong>{" "}
								{result.label}
							</span>
						))}
						.
					</li>
					<li>Rakibi görmek için cevapta ilk sırada verilen kaynağı yazın.</li>
				</ol>
				<ul className="text-muted-foreground mt-3 space-y-1 text-sm">
					{TYPES.map((type) => (
						<li key={type}>
							<strong className="text-foreground">{type} sorular:</strong> {AI_TYPE_NOTES[type]}
						</li>
					))}
				</ul>
			</details>

			<nav aria-label="Ay" className="flex flex-wrap gap-2">
				{months.map((month) => (
					<Link
						key={month}
						href={`/admin/pazarlama/ai-gorunurluk?ay=${month}`}
						aria-current={month === ay ? "page" : undefined}
						className={cn(
							"rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
							month === ay
								? "border-primary bg-primary/10 text-primary"
								: "bg-card text-muted-foreground hover:text-foreground",
						)}
					>
						{monthLabel(month)}
						{month === thisMonth && " (bu ay)"}
					</Link>
				))}
			</nav>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<Tile
					label="Kontrol edilen"
					value={`${now.checked} / ${cells}`}
					detail={`${monthLabel(ay)} için işaretlenen soru`}
				/>
				<Tile
					label="Kaynak gösterildi (K)"
					value={String(now.cited)}
					detail="Cevapta KetaLearn bağlantısı var"
				/>
				<Tile label="Adı geçti (A)" value={String(now.named)} detail="Adı var, bağlantı yok" />
				<Tile
					label="AI'dan gelen deneme"
					value={String(exams.get(ay) ?? 0)}
					detail="Bu ay AI asistanından gelip deneme çözenler"
				/>
			</div>

			{/* Remounted per month so each month starts from its own saved cells. */}
			<AiVisibilityGrid key={ay} ay={ay} entries={current} />

			<section className={CARD}>
				<h2 className="font-display text-lg font-semibold">Aylara göre</h2>
				<p className="text-muted-foreground mb-4 text-sm">
					Her hücre: KetaLearn'ün geçtiği soru (K + A) / o ay kontrol edilen soru.
				</p>
				{entries.some((entry) => entry.sonuc !== null) ? (
					<div className="overflow-x-auto rounded-xl border">
						<table className="w-full text-[0.9rem]">
							<thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wider uppercase">
								<tr>
									<th className={TH}>Ay</th>
									{AI_TOOLS.map((tool) => (
										<th key={tool.key} className={cn(TH, "text-right")}>
											{tool.label}
										</th>
									))}
									{TYPES.map((type) => (
										<th key={type} className={cn(TH, "text-right")}>
											{type}
										</th>
									))}
									<th className={cn(TH, "text-right")}>Kaynak (K)</th>
									<th className={cn(TH, "text-right")}>AI'dan deneme</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{months
									.filter((month) => ofMonth(month).some((entry) => entry.sonuc !== null))
									.map((month) => {
										const rows = ofMonth(month);
										const share = (part: AiEntry[]) => {
											const t = tally(part);
											return t.checked ? `${t.cited + t.named} / ${t.checked}` : "—";
										};
										return (
											<tr key={month} className="hover:bg-muted/50">
												<td className="px-4 py-2.5 font-medium whitespace-nowrap">
													<Link
														href={`/admin/pazarlama/ai-gorunurluk?ay=${month}`}
														className="hover:text-primary hover:underline"
													>
														{monthLabel(month)}
													</Link>
												</td>
												{AI_TOOLS.map((tool) => (
													<td key={tool.key} className={cn(TD, "text-right")}>
														{share(rows.filter((entry) => entry.arac === tool.key))}
													</td>
												))}
												{TYPES.map((type) => (
													<td key={type} className={cn(TD, "text-right")}>
														{share(rows.filter((entry) => typeOf.get(entry.soru) === type))}
													</td>
												))}
												<td className={cn(TD, "text-right font-semibold")}>{tally(rows).cited}</td>
												<td className={cn(TD, "text-right")}>{exams.get(month) ?? 0}</td>
											</tr>
										);
									})}
							</tbody>
						</table>
					</div>
				) : (
					<p className="text-muted-foreground text-sm">
						Henüz işaretlenen soru yok. İlk ayı doldurunca karşılaştırma burada başlar.
					</p>
				)}
			</section>
		</div>
	);
}
