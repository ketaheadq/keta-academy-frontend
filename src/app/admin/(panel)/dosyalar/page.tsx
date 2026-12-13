import Link from "next/link";
import { FileLibrary } from "@/components/admin/file-library";
import { Button } from "@/components/ui/button";
import { listFiles } from "@/server/admin/files";
import { requireAdmin } from "@/server/admin/session";

/** Every uploaded file (admin panel and question-writer API), newest first, with where it is used. */
export default async function FilesPage({
	searchParams,
}: Readonly<{
	searchParams: Promise<{ q?: string; sayfa?: string }>;
}>) {
	await requireAdmin();
	const { q, sayfa } = await searchParams;
	const page = Math.max(1, Number(sayfa) || 1);
	const list = await listFiles({ q, page });
	const link = (p: number) =>
		`/admin/dosyalar?${new URLSearchParams({ ...(q ? { q } : {}), sayfa: String(p) })}`;
	return (
		<div className="space-y-4">
			<div>
				<h1 className="text-2xl font-semibold">Dosyalar</h1>
				<p className="text-muted-foreground text-sm">
					Panelden ve soru yazarı API'sinden yüklenen dosyalar. Bir içeriğe eklemek için adresini
					kopyalayıp o alandaki "Adresle ekle"ye yapıştırın.
				</p>
			</div>
			<form className="flex gap-2">
				<input
					name="q"
					defaultValue={q}
					placeholder="Ada ya da açıklamaya göre ara…"
					className="bg-background w-full max-w-sm rounded-lg border px-3 py-2 text-sm"
				/>
				<Button type="submit" variant="outline">
					Ara
				</Button>
			</form>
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
