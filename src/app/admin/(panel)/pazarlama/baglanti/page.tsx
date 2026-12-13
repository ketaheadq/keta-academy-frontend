import { UtmBuilder } from "@/components/admin/utm-builder";
import { requireAdmin } from "@/server/admin/session";
import { db } from "@/server/db";
import { siteUrl } from "@/server/http";

const PAGES = [
	{ path: "/deneme-sinavlari", label: "Deneme sınavları (liste)" },
	{ path: "/", label: "Ana sayfa" },
	{ path: "/kurslar", label: "Kurslar" },
	{ path: "/yazili-sorulari", label: "Yazılı soruları" },
	{ path: "/ozel-ders", label: "Özel ders" },
];

/** Marketing: builds links whose visitors the funnel can tell apart by source and campaign. */
export default async function LinkBuilderPage() {
	await requireAdmin();
	const sql = db();
	const exams = await sql`select slug, baslik from denemeler
		where published_at is not null and slug is not null order by updated_at desc limit 200`;
	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-3xl font-semibold tracking-tight">Bağlantı oluşturucu</h1>
				<p className="text-muted-foreground max-w-3xl text-sm">
					Paylaştığınız her bağlantının sonuna küçük bir etiket ekler (UTM). Site bu etiketi
					ziyaretin ilk sayfasında okur; Dönüşüm hunisi de çözülen denemeleri ve rapor taleplerini
					kaynağa ve kampanyaya göre ayırır. Etiketsiz bağlantılar yalnızca "Instagram" ya da
					"Doğrudan" diye görünür, hangi paylaşımdan geldiği bilinmez.
				</p>
			</div>
			<UtmBuilder
				siteUrl={siteUrl()}
				pages={PAGES}
				exams={exams.map((exam) => ({
					path: `/deneme-sinavlari/${exam.slug}`,
					label: exam.baslik ?? exam.slug,
				}))}
			/>
		</div>
	);
}
