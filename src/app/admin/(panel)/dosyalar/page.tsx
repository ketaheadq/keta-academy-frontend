import Link from "next/link";
import { FileLibrary } from "@/components/admin/file-library";
import { ListFilters } from "@/components/admin/list-filters";
import { FILE_FILTERS, listFiles } from "@/server/admin/files";
import { requireAdmin } from "@/server/admin/session";

/** Every uploaded file (admin panel and question-writer API), newest first, with where it is used. */
export default async function FilesPage({
	searchParams,
}: Readonly<{
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
	await requireAdmin();
	const search = await searchParams;
	const q = typeof search.q === "string" ? search.q : "";
	const page = Math.max(1, Math.trunc(Number(search.sayfa)) || 1);
	const filters: Record<string, string> = {};
	for (const { name, options } of FILE_FILTERS) {
		const chosen = options.find((option) => option.value === search[name]);
		if (chosen) filters[name] = chosen.value;
	}
	const list = await listFiles({ q, page, filters });
	const link = (p: number) =>
		`/admin/dosyalar?${new URLSearchParams({ ...(q ? { q } : {}), ...filters, sayfa: String(p) })}`;
	return (
		<div className="space-y-4">
			<div>
				<h1 className="text-2xl font-semibold">Dosyalar</h1>
				<p className="text-muted-foreground text-sm">
					Panelden ve soru yazarı API'sinden yüklenen dosyalar. Bir içeriğe eklemek için adresini
					kopyalayıp o alandaki "Adresle ekle"ye yapıştırın.
				</p>
			</div>
			<ListFilters
				path="/admin/dosyalar"
				q={q}
				placeholder="Ada ya da açıklamaya göre ara…"
				filters={FILE_FILTERS}
				values={filters}
			/>
			<FileLibrary files={list.files} total={list.total} />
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
