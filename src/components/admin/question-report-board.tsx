import Link from "next/link";
import { cn } from "@/lib/utils";
import { questionReportBoard } from "@/server/admin/question-reports";
import { QuestionReportActions } from "./question-report-actions";
import { StatusPill, statusLabel } from "./status-pill";

const PAGE = 30;
const PATH = "/admin/soru-bildirimi";

const EMPTY: Record<string, string> = {
	Yeni: "Bekleyen bildirim yok.",
	Duzeltildi: "Henüz düzeltilen yok.",
	Hata_yok: "Henüz yok.",
};

const positive = (value: unknown) => {
	const n = Number(value);
	return Number.isInteger(n) && n > 0 && n <= 2_147_483_647 ? n : null;
};

/** Question reports in three columns by status; on narrow screens the columns are stacked. */
export async function QuestionReportBoard({
	search,
}: Readonly<{ search: Record<string, string | string[] | undefined> }>) {
	const deneme = positive(search.deneme);
	const limit = Math.min(positive(search.adet) ?? PAGE, 1000);
	const { exams, columns } = await questionReportBoard(deneme, limit);
	const total = columns.reduce((sum, column) => sum + column.total, 0);
	const more = new URLSearchParams({
		...(deneme ? { deneme: String(deneme) } : {}),
		adet: String(limit + PAGE),
	});
	const chip = (active: boolean) =>
		cn(
			"rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
			active
				? "border-primary bg-primary/10 text-primary"
				: "bg-card text-muted-foreground hover:text-foreground",
		);
	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-3xl font-semibold tracking-tight">
					Soru hatası bildirimleri
				</h1>
				<p className="text-muted-foreground text-sm">{total} bildirim</p>
			</div>

			{(exams.length > 1 || deneme) && (
				<nav aria-label="Denemeye göre süz" className="flex flex-wrap gap-2">
					<Link href={PATH} aria-current={deneme ? undefined : "true"} className={chip(!deneme)}>
						Bütün denemeler
					</Link>
					{exams.map((exam) => (
						<Link
							key={exam.id}
							href={`${PATH}?deneme=${exam.id}`}
							aria-current={exam.id === deneme ? "true" : undefined}
							className={chip(exam.id === deneme)}
						>
							{exam.baslik}
						</Link>
					))}
				</nav>
			)}

			<div className="grid items-start gap-6 xl:grid-cols-3 xl:gap-4">
				{columns.map(({ durum, total: count, reports }) => (
					<section
						key={durum}
						aria-label={statusLabel(durum)}
						className="bg-muted/40 min-w-0 space-y-3 rounded-2xl border p-2"
					>
						<h2 className="flex items-center gap-2 px-1 pt-1">
							<StatusPill status={durum} />
							<span className="text-muted-foreground text-sm font-semibold tabular-nums">
								{count}
							</span>
						</h2>
						{reports.length === 0 && (
							<p className="text-muted-foreground px-1 py-4 text-sm">{EMPTY[durum]}</p>
						)}
						<ul className="space-y-3">
							{reports.map((report) => (
								<li
									key={report.id}
									className="bg-card hover:border-primary/60 relative rounded-xl border p-3 transition-colors"
								>
									<Link
										href={`${PATH}/${report.id}`}
										// Stretched over the card, so a click anywhere in it opens the report.
										className="hover:text-primary font-semibold after:absolute after:inset-0"
									>
										{report.soruNo}. soru
									</Link>
									<p className="text-sm font-medium">{report.neden}</p>
									{report.aciklama && (
										<p className="mt-1 line-clamp-3 text-sm break-words">“{report.aciklama}”</p>
									)}
									<p className="text-muted-foreground mt-2 text-xs">
										{report.deneme ?? report.baslik}
										<br />
										{new Date(report.tarih).toLocaleString("tr-TR", {
											timeZone: "Europe/Istanbul",
											dateStyle: "medium",
											timeStyle: "short",
										})}
									</p>
									{/* Only the buttons rise above the card's link, not the space around them. */}
									<div className="mt-3 border-t pt-2 [&_button]:relative [&_button]:z-10">
										<QuestionReportActions
											id={report.id}
											status={durum}
											cardTitle={`${report.soruNo}. soru: ${report.neden}`}
										/>
									</div>
								</li>
							))}
						</ul>
						{count > reports.length && (
							<Link
								href={`${PATH}?${more}`}
								scroll={false}
								className="text-primary block px-1 py-2 text-sm font-semibold hover:underline"
							>
								Daha fazla göster ({count - reports.length})
							</Link>
						)}
					</section>
				))}
			</div>
		</div>
	);
}
