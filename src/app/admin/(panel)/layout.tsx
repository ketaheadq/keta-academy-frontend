import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { ADMIN_TYPES, GROUP_ORDER } from "@/server/admin/catalog";
import { requireAdmin } from "@/server/admin/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
	await requireAdmin();
	const groups = GROUP_ORDER.map((group) => ({
		group,
		types: ADMIN_TYPES.filter((t) => t.group === group),
	})).filter((g) => g.types.length);
	return (
		<div className="flex min-h-full flex-col md:flex-row">
			<aside className="bg-muted/30 border-b md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0">
				<div className="flex items-center justify-between px-4 py-4">
					<Link href="/admin" className="font-semibold">
						KetaLearn Yönetim
					</Link>
					<Link href="/" className="text-muted-foreground text-xs hover:underline" target="_blank">
						Siteyi aç ↗
					</Link>
				</div>
				<nav className="space-y-4 px-2 pb-4 text-sm max-md:flex max-md:gap-4 max-md:space-y-0 max-md:overflow-x-auto">
					{groups.map(({ group, types }) => (
						<div key={group} className="shrink-0">
							<p className="text-muted-foreground px-2 pb-1 text-xs font-semibold tracking-wider uppercase">
								{group}
							</p>
							<ul>
								{types.map((t) => (
									<li key={t.key}>
										<Link
											href={`/admin/${t.key}`}
											className="hover:bg-muted block rounded-md px-2 py-1 whitespace-nowrap"
										>
											{t.label}
										</Link>
									</li>
								))}
							</ul>
						</div>
					))}
					<div className="shrink-0">
						<p className="text-muted-foreground px-2 pb-1 text-xs font-semibold tracking-wider uppercase">
							Medya
						</p>
						<Link
							href="/admin/dosyalar"
							className="hover:bg-muted block rounded-md px-2 py-1 whitespace-nowrap"
						>
							Dosyalar
						</Link>
					</div>
					<form action={signOut} className="px-2">
						<button type="submit" className="text-muted-foreground text-xs hover:underline">
							Çıkış yap
						</button>
					</form>
				</nav>
			</aside>
			<main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
		</div>
	);
}
