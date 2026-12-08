import Link from "next/link";
import { db } from "@/server/db";

export default async function AdminHome() {
	const sql = db();
	const [counts] = await sql`select
		(select count(*)::int from rapor_talepleri where durum = 'Aranacak') as aranacak,
		(select count(*)::int from iletisim_mesajlari where durum = 'Yeni') as yeni_mesaj,
		(select count(*)::int from users) as uye,
		(select count(*)::int from users where created_at > now() - interval '7 days') as yeni_uye,
		(select count(*)::int from sinav_sonuclari where created_at > now() - interval '7 days') as deneme_7g,
		(select count(*)::int from courses where published_at is not null) as kurs,
		(select count(*)::int from lessons where published_at is not null) as ders,
		(select count(*)::int from denemeler where published_at is not null) as deneme,
		(select count(*)::int from files) as dosya`;
	const cards = [
		{ label: "Aranacak rapor talebi", value: counts.aranacak, href: "/admin/rapor-talebi" },
		{ label: "Yeni iletişim mesajı", value: counts.yeni_mesaj, href: "/admin/iletisim-mesaji" },
		{ label: "Üye (son 7 gün)", value: `${counts.uye} (+${counts.yeni_uye})`, href: "/admin/user" },
		{ label: "Çözülen deneme (7 gün)", value: counts.deneme_7g, href: "/admin/sinav-sonucu" },
		{ label: "Yayındaki kurs", value: counts.kurs, href: "/admin/course" },
		{ label: "Yayındaki ders", value: counts.ders, href: "/admin/lesson" },
		{ label: "Yayındaki deneme", value: counts.deneme, href: "/admin/deneme" },
		{ label: "Yüklenen dosya", value: counts.dosya, href: "/admin/dosyalar" },
	];
	return (
		<div className="space-y-6">
			<h1 className="text-2xl font-semibold">Genel bakış</h1>
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{cards.map((c) => (
					<Link
						key={c.label}
						href={c.href}
						className="bg-card hover:border-primary rounded-xl border p-4 transition-colors"
					>
						<p className="text-2xl font-semibold">{c.value}</p>
						<p className="text-muted-foreground text-sm">{c.label}</p>
					</Link>
				))}
			</div>
		</div>
	);
}
