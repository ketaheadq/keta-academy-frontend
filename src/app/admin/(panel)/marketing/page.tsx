import { MarketingReport } from "@/components/admin/marketing-report";
import { documentMeta } from "@/server/admin/documents";

/** Marketing: the product profile with the audience and competitor maps (marketing-mastermind). */
export default async function MarketingPage() {
	const meta = await documentMeta("marketing-overview");
	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-3xl font-semibold tracking-tight">Marketing</h1>
				<p className="text-muted-foreground text-sm">
					Ürün profili, sıradaki adımlar, hedef kitle ve rakip haritası. Rapor yenilendikçe yeni
					sürümünü buradan yükleyin.
				</p>
			</div>
			{meta === "no-table" ? (
				<p className="border-accent/50 bg-accent/10 rounded-xl border px-4 py-3 text-sm">
					Veritabanında <code>yonetim_belgeleri</code> tablosu yok. Önce{" "}
					<code>src/server/db/migrations/2026-12-13-yonetim-belgeleri.sql</code> dosyasını
					Supabase'de çalıştırın.
				</p>
			) : (
				<MarketingReport meta={meta} />
			)}
		</div>
	);
}
