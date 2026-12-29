import { MarketingReport } from "@/components/admin/marketing-report";
import { documentMeta } from "@/server/admin/documents";
import { requireAdmin } from "@/server/admin/session";

/** Marketing: the product profile with the audience and competitor maps (marketing-mastermind). */
export default async function MarketingPage() {
	await requireAdmin();
	const meta = await documentMeta("marketing-overview");
	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-3xl font-semibold tracking-tight">Pazarlama</h1>
				<p className="text-muted-foreground text-sm">
					Ürün profili, sıradaki adımlar, hedef kitle ve rakip haritası. Rapor yenilendikçe yeni
					sürümünü buradan yükleyin.
				</p>
			</div>
			<MarketingReport meta={meta} />
		</div>
	);
}
