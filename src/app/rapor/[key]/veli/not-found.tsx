import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Shown, with a 404 status, when the link's report key matches no report. */
export default function ReportNotFound() {
	return (
		<div className="mx-auto max-w-3xl">
			<div className="bg-card rounded-2xl border px-6 py-16 text-center">
				<p className="eyebrow">404 / Rapor</p>
				<h1 className="mt-4 text-3xl font-semibold tracking-[-0.045em]">Rapor bulunamadı</h1>
				<p className="text-muted-foreground mt-3">Linki rapordaki haliyle açtığından emin olun.</p>
				<Button asChild className="mt-6">
					<Link href="/deneme-sinavlari">Deneme sınavlarına git</Link>
				</Button>
			</div>
		</div>
	);
}
