import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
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
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h1 className="text-2xl font-semibold">{type.label}</h1>
				<Button asChild>
					<Link href={`/admin/${type.key}/yeni`}>Yeni ekle</Link>
				</Button>
			</div>
			<form className="flex gap-2">
				<input
					name="q"
					defaultValue={q}
					placeholder="Ara…"
					className="bg-background w-full max-w-sm rounded-lg border px-3 py-2 text-sm"
				/>
				<Button type="submit" variant="outline">
					Ara
				</Button>
			</form>
			<p className="text-muted-foreground text-sm">{list.total} kayıt</p>
			<div className="overflow-x-auto rounded-xl border">
				<table className="w-full text-sm">
					<thead className="bg-muted/40 text-left">
						<tr>
							<th className="px-3 py-2 font-medium">Kayıt</th>
							{type.draftAndPublish && <th className="px-3 py-2 font-medium">Durum</th>}
							<th className="px-3 py-2 font-medium">Güncellendi</th>
						</tr>
					</thead>
					<tbody className="divide-y">
						{list.rows.map((row) => (
							<tr key={row.id} className="hover:bg-muted/30">
								<td className="px-3 py-2">
									<Link
										href={`/admin/${type.key}/${row.id}`}
										className="font-medium hover:underline"
									>
										{row.title}
									</Link>
								</td>
								{type.draftAndPublish && (
									<td className="px-3 py-2">
										<span className={row.published ? "text-green-600" : "text-muted-foreground"}>
											{row.published ? "Yayında" : "Taslak"}
										</span>
									</td>
								)}
								<td className="text-muted-foreground px-3 py-2 whitespace-nowrap">
									{new Date(row.updatedAt).toLocaleString("tr-TR")}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			{list.pages > 1 && (
				<div className="flex items-center gap-3 text-sm">
					{page > 1 && <Link href={link(page - 1)}>← Önceki</Link>}
					<span>
						{page} / {list.pages}
					</span>
					{page < list.pages && <Link href={link(page + 1)}>Sonraki →</Link>}
				</div>
			)}
		</div>
	);
}
