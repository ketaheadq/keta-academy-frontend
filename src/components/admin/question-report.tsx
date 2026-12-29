import { ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SoruOnizleme } from "@/components/features/yazili/soru-onizleme";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import { Button } from "@/components/ui/button";
import { questionReport } from "@/server/admin/question-reports";
import { QuestionReportActions } from "./question-report-actions";
import { StatusPill } from "./status-pill";

const when = (iso: string) =>
	new Date(iso).toLocaleString("tr-TR", {
		timeZone: "Europe/Istanbul",
		dateStyle: "long",
		timeStyle: "short",
	});

/** A student's report about a question, read-only: what they said, then the question itself. */
export async function QuestionReport({ id }: Readonly<{ id: number | null }>) {
	const report = id ? await questionReport(id) : null;
	if (!report) notFound();
	const { deneme, soru, dogruSecenek } = report;
	return (
		<div className="max-w-4xl space-y-6">
			<div className="space-y-2">
				<Link
					href="/admin/soru-bildirimi"
					className="text-muted-foreground hover:text-foreground text-sm font-medium"
				>
					← Soru hatası bildirimleri
				</Link>
				<h1 className="font-display text-3xl font-semibold tracking-tight break-words">
					{report.soruNo}. soru
				</h1>
				<p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
					{deneme?.baslik ?? report.baslik}
					<StatusPill status={report.durum} />
				</p>
			</div>

			<section
				aria-labelledby="bildirim"
				className="bg-card space-y-4 rounded-2xl border p-5 sm:p-6"
			>
				<h2 id="bildirim" className="text-muted-foreground text-sm font-semibold">
					Öğrenci ne dedi? · {when(report.tarih)}
				</h2>
				<p className="text-xl font-semibold">{report.neden}</p>
				{report.aciklama ? (
					<blockquote className="border-primary border-l-4 pl-4 text-lg break-words whitespace-pre-wrap">
						{report.aciklama}
					</blockquote>
				) : (
					<p className="text-muted-foreground">Not yazmamış.</p>
				)}
				<div className="border-t pt-4">
					<QuestionReportActions id={report.id} status={report.durum} />
				</div>
			</section>

			{deneme && (
				<div className="flex flex-wrap items-center gap-2">
					<Button asChild size="sm" variant="outline">
						<Link href={`/admin/deneme/${deneme.id}`}>
							<Pencil /> Denemeyi düzenle
						</Link>
					</Button>
					{deneme.yayinda && (
						<Button asChild size="sm" variant="outline">
							<a href={`/deneme-sinavlari/${deneme.slug}`} target="_blank" rel="noopener">
								<ExternalLink /> Sitede aç
							</a>
						</Button>
					)}
					<p className="text-muted-foreground text-sm">
						Soruyu değiştirirsen aynı sayfada bir "Düzeltme notu" da ekle.
					</p>
				</div>
			)}

			{soru && dogruSecenek ? (
				<section aria-labelledby="soru" className="space-y-3">
					<h2 id="soru" className="text-lg font-semibold">
						Sorunun şu anki hâli
					</h2>
					<SoruOnizleme sorular={[soru]} cevaplar={[{ no: soru.no, dogru: dogruSecenek }]} />
					{report.cozum && report.cozum.length > 0 && (
						<div className="bg-card rounded-2xl border p-4 sm:p-6">
							<h3 className="text-muted-foreground mb-2 text-sm font-semibold">Çözüm</h3>
							<RichTextRenderer content={report.cozum} />
						</div>
					)}
				</section>
			) : (
				<p className="text-muted-foreground">Bu soru artık denemede yok.</p>
			)}

			{report.digerleri.length > 0 && (
				<section aria-labelledby="digerleri" className="space-y-3">
					<h2 id="digerleri" className="text-lg font-semibold">
						Aynı soru için diğer bildirimler ({report.digerleri.length})
					</h2>
					<ul className="bg-card divide-y rounded-2xl border">
						{report.digerleri.map((o) => (
							<li key={o.id} className="flex items-start justify-between gap-3 px-5 py-3">
								<div className="min-w-0">
									<Link
										href={`/admin/soru-bildirimi/${o.id}`}
										className="font-medium hover:underline"
									>
										{o.neden}
									</Link>
									{o.aciklama && <p className="text-sm break-words">{o.aciklama}</p>}
									<p className="text-muted-foreground text-xs">{when(o.tarih)}</p>
								</div>
								<StatusPill status={o.durum} />
							</li>
						))}
					</ul>
				</section>
			)}
		</div>
	);
}
