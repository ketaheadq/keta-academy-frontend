import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminType } from "@/server/admin/catalog";
import { listDocuments } from "@/server/admin/data";
import { contentType } from "@/server/content/repo";
import { db } from "@/server/db";

export default async function AdminList({
	params,
	searchParams,
}: {
	params: Promise<{ type: string }>;
	searchParams: Promise<{ q?: string; sayfa?: string }>;
}) {
	const type = adminType((await params).type);
	if (!type) notFound();
	if (type.singleType) {
		const sql = db();
		const [row] = await sql`select id from ${sql(contentType(type.uid).table)} order by id limit 1`;
		redirect(`/admin/${type.key}/${row?.id ?? "yeni"}`);
	}
	const { q, sayfa } = await searchParams;
	const page = Math.max(1, Number(sayfa) || 1);
	const list = await listDocuments(type, { q, page });
	const link = (p: number) =>
		`/admin/${type.key}?${new URLSearchParams({ ...(q ? { q } : {}), sayfa: String(p) })}`;
	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="font-display text-3xl font-semibold tracking-tight">{type.label}</h1>
					<p className="text-muted-foreground text-sm">
						{list.total} kayıt{q ? ` · "${q}" araması` : ""}
					</p>
				</div>
				<Button asChild>
					<Link href={`/admin/${type.key}/yeni`}>
						<Plus /> Yeni ekle
					</Link>
				</Button>
			</div>
			<form className="flex gap-2">
				<input
					name="q"
					defaultValue={q}
					placeholder="Ara…"
					aria-label="Kayıtlarda ara"
					className="bg-card focus-visible:border-primary h-10 w-full max-w-sm rounded-full border px-4 text-sm outline-none"
				/>
				<Button type="submit" variant="outline">
					Ara
				</Button>
			</form>
			<div className="bg-card overflow-x-auto rounded-2xl border">
				<table className="w-full text-[0.9rem]">
					<thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wider uppercase">
						<tr>
							<th className="px-5 py-3 font-semibold">Kayıt</th>
							{type.draftAndPublish && <th className="px-5 py-3 font-semibold">Durum</th>}
							<th className="px-5 py-3 font-semibold">Güncellendi</th>
						</tr>
					</thead>
					<tbody className="divide-y">
						{list.rows.map((row) => (
							<tr key={row.id} className="hover:bg-muted/50 transition-colors">
								<td className="px-5 py-3">
									<Link
										href={`/admin/${type.key}/${row.id}`}
										className="hover:text-primary font-medium hover:underline"
									>
										{row.title}
									</Link>
								</td>
								{type.draftAndPublish && (
									<td className="px-5 py-3">
										<span
											className={cn(
												"rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
												row.published
													? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
													: "bg-muted text-muted-foreground",
											)}
										>
											{row.published ? "Yayında" : "Taslak"}
										</span>
									</td>
								)}
								<td className="text-muted-foreground px-5 py-3 whitespace-nowrap">
									{new Date(row.updatedAt).toLocaleString("tr-TR", {
										timeZone: "Europe/Istanbul",
										dateStyle: "medium",
										timeStyle: "short",
									})}
								</td>
							</tr>
						))}
					</tbody>
				</table>
				{list.rows.length === 0 && (
					<p className="text-muted-foreground px-5 py-10 text-center text-sm">
						{q ? "Aramayla eşleşen kayıt yok." : "Henüz kayıt yok."}
					</p>
				)}
			</div>
			{list.pages > 1 && (
				<div className="flex items-center gap-3 text-sm">
					{page > 1 && (
						<Button asChild variant="outline" size="sm">
							<Link href={link(page - 1)}>← Önceki</Link>
						</Button>
					)}
					<span className="text-muted-foreground tabular-nums">
						Sayfa {page} / {list.pages}
					</span>
					{page < list.pages && (
						<Button asChild variant="outline" size="sm">
							<Link href={link(page + 1)}>Sonraki →</Link>
						</Button>
					)}
				</div>
			)}
		</div>
	);
}
