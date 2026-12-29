import { type AdminNavGroup, AdminSidebar } from "@/components/admin/admin-sidebar";
import { ADMIN_TYPES, GROUP_ORDER, menuOrder } from "@/server/admin/catalog";
import { pendingCounts } from "@/server/admin/data";
import { requireAdmin } from "@/server/admin/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	await requireAdmin();
	const pending = await pendingCounts();
	const badges: Record<string, number> = {
		"rapor-talebi": pending.aranacak,
		"iletisim-mesaji": pending.yeniMesaj,
		"soru-bildirimi": pending.yeniBildirim,
	};
	const groups: AdminNavGroup[] = GROUP_ORDER.map((group) => ({
		group,
		items: ADMIN_TYPES.filter((t) => t.group === group)
			.sort((a, b) => menuOrder(a.key) - menuOrder(b.key))
			.map((t) => ({ href: `/admin/${t.key}`, label: t.label, badge: badges[t.key] })),
	})).filter((g) => g.items.length);
	groups.splice(1, 0, {
		group: "Pazarlama",
		items: [
			{ href: "/admin/pazarlama/huni", label: "Dönüşüm hunisi" },
			{ href: "/admin/pazarlama/baglanti", label: "Bağlantı oluşturucu" },
			{ href: "/admin/pazarlama/ai-gorunurluk", label: "AI görünürlüğü" },
			{ href: "/admin/pazarlama", label: "Profil ve haritalar" },
		],
	});
	groups.push({ group: "Medya", items: [{ href: "/admin/dosyalar", label: "Dosyalar" }] });
	return (
		<div className="flex min-h-full flex-col md:flex-row">
			<AdminSidebar groups={groups} />
			<main className="min-w-0 flex-1">
				<div className="skeleton-host mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 xl:px-12 xl:py-10">
					{children}
				</div>
			</main>
		</div>
	);
}
