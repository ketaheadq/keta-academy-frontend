import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeleteRowButton } from "@/components/admin/delete-row-button";
import { ListFilters } from "@/components/admin/list-filters";
import { ReportRequestCheck } from "@/components/admin/report-request-check";
import { PENDING_STATUS, StatusPill } from "@/components/admin/status-pill";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminType } from "@/server/admin/catalog";
import { listDocuments } from "@/server/admin/data";
import { listFilters } from "@/server/admin/filters";
import { requireAdmin } from "@/server/admin/session";
import { contentType } from "@/server/content/repo";
import { db } from "@/server/db";

export default async function AdminList({
	params,
	searchParams,
}: Readonly<{
	params: Promise<{ type: string }>;
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
	await requireAdmin();
	const type = adminType((await params).type);
	if (!type) notFound();
	if (type.singleType) {
		const sql = db();
		const [row] = await sql`select id from ${sql(contentType(type.uid).table)} order by id limit 1`;
		redirect(`/admin/${type.key}/${row?.id ?? "yeni"}`);
	}
	const search = await searchParams;
	const q = typeof search.q === "string" ? search.q : "";
	const page = Math.max(1, Math.trunc(Number(search.sayfa)) || 1);
	const pendingStatus = PENDING_STATUS[type.key];
	const { filters, values, condition } = await listFilters(type, search);
	const onlyPending = Boolean(pendingStatus) && values.durum === pendingStatus;
	const list = await listDocuments(type, { q, page, condition, pendingFirst: pendingStatus });
	const filtered = Object.keys(values).length > 0;
	const { durum: _durum, ...withoutStatus } = values;
	const query = (extra: Record<string, string>) =>
		`/admin/${type.key}?${new URLSearchParams({ ...(q ? { q } : {}), ...extra })}`;
	const link = (p: number) => query({ ...values, sayfa: String(p) });
	const hasStatus = type.fields.some((f) => f.name === "durum");
	const withCheck = type.key === "rapor-talebi";
	const withDelete = type.key === "soru-bildirimi";
	let emptyText = "Henüz kayıt yok.";
	if (filtered) emptyText = "Bu filtrelere uyan kayıt yok.";
	else if (q) emptyText = "Aramayla eşleşen kayıt yok.";
	const filter = (active: boolean) =>
		cn(
			"rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
			active
				? "border-primary bg-primary/10 text-primary"
				: "bg-card text-muted-foreground hover:text-foreground",
		);
	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="font-display text-3xl font-semibold tracking-tight">{type.label}</h1>
					<p className="text-muted-foreground text-sm">
						{list.total} kayıt{q ? ` · "${q}" araması` : ""}
					</p>
				</div>
				{type.key !== "soru-bildirimi" && (
					<Button asChild>
						<Link href={`/admin/${type.key}/yeni`}>
							<Plus /> Yeni ekle
						</Link>
					</Button>
				)}
			</div>
			<ListFilters
				key={type.key}
				path={`/admin/${type.key}`}
				q={q}
				filters={filters}
				values={values}
			/>
			{pendingStatus && (
				<div className="flex flex-wrap items-center gap-2">
					<Link href={query(withoutStatus)} className={filter(!values.durum)}>
						Tümü
					</Link>
					<Link
						href={query({ ...withoutStatus, durum: pendingStatus })}
						className={filter(onlyPending)}
					>
						Yalnızca bekleyenler
					</Link>
					{withCheck && (
						<p className="text-muted-foreground text-sm">
							Kutuyu işaretleyince talep "Arandı" olur; deneme amaçlı kayıtlar için "Test". İkisi de
							bekleyen sayısından düşer.
						</p>
					)}
				</div>
			)}
			<div className="bg-card overflow-x-auto rounded-2xl border">
				<table className="w-full text-[0.9rem]">
					<thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wider uppercase">
						<tr>
							{withCheck && (
								<th className="w-0 py-3 pl-5 font-semibold">
									<span className="sr-only">Arandı</span>
								</th>
							)}
							<th className="px-5 py-3 font-semibold">Kayıt</th>
							{hasStatus && <th className="px-5 py-3 font-semibold">Durum</th>}
							{type.draftAndPublish && <th className="px-5 py-3 font-semibold">Durum</th>}
							<th className="px-5 py-3 font-semibold">Güncellendi</th>
							{withDelete && (
								<th className="w-0 py-3 pr-3 font-semibold">
									<span className="sr-only">Sil</span>
								</th>
							)}
						</tr>
					</thead>
					<tbody className="divide-y">
						{list.rows.map((row) => (
							<tr key={row.id} className="hover:bg-muted/50 relative transition-colors">
								{withCheck && (
									<td className="relative z-10 py-3 pl-5">
										<ReportRequestCheck id={row.id} status={row.status ?? null} />
									</td>
								)}
								<td className="px-5 py-3">
									<Link
										href={`/admin/${type.key}/${row.id}`}
										// Stretched over the row, so a click anywhere in it opens the record.
										className="hover:text-primary font-medium after:absolute after:inset-0 hover:underline"
									>
										{row.title}
									</Link>
									{row.detail && (
										<span className="text-muted-foreground block text-sm">{row.detail}</span>
									)}
								</td>
								{hasStatus && (
									<td className="px-5 py-3">
										<StatusPill status={row.status ?? null} />
									</td>
								)}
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
								{withDelete && (
									<td className="relative z-10 pr-3">
										<DeleteRowButton typeKey={type.key} id={row.id} title={row.title} />
									</td>
								)}
							</tr>
						))}
					</tbody>
				</table>
				{list.rows.length === 0 && (
					<p className="text-muted-foreground px-5 py-10 text-center text-sm">{emptyText}</p>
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
