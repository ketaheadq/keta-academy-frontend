"use client";

import { Check, Copy, FileText, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeFile } from "@/app/admin/actions";

type LibraryFile = {
	id: number;
	name: string | null;
	alternativeText: string | null;
	width: number | null;
	height: number | null;
	mime: string | null;
	size: number | null;
	url: string;
	provider: string | null;
	createdAt: string;
	usages: { key: string; label: string; id: number; title: string }[];
};

const isImage = (f: LibraryFile) =>
	(f.mime ?? "").startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(f.url);

async function uploadFile(file: File) {
	const form = new FormData();
	form.set("file", file);
	const response = await fetch("/api/admin/upload", { method: "POST", body: form });
	const body = await response.json().catch(() => ({}));
	if (!response.ok) throw new Error(`${file.name}: ${body?.error?.message ?? "yüklenemedi"}`);
}

function absolute(url: string) {
	return url.startsWith("/") ? `${window.location.origin}${url}` : url;
}

function FileCard({ file }: Readonly<{ file: LibraryFile }>) {
	const router = useRouter();
	const [copied, setCopied] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [pending, startTransition] = useTransition();
	return (
		<li className="bg-card flex flex-col overflow-hidden rounded-xl border">
			<a
				href={file.url}
				target="_blank"
				rel="noreferrer"
				className="bg-muted/40 flex aspect-video items-center justify-center"
			>
				{isImage(file) ? (
					// biome-ignore lint/performance/noImgElement: admin preview of an uploaded file
					<img
						src={file.url}
						alt={file.alternativeText ?? ""}
						className="h-full w-full object-contain"
						loading="lazy"
					/>
				) : (
					<FileText className="text-muted-foreground h-10 w-10" />
				)}
			</a>
			<div className="flex flex-1 flex-col gap-1 p-3 text-xs">
				<p className="truncate text-sm font-medium" title={file.name ?? ""}>
					{file.name ?? `#${file.id}`}
				</p>
				<p className="text-muted-foreground">
					{[
						file.width && file.height ? `${file.width}×${file.height}` : null,
						file.size != null ? `${Math.round(file.size)} KB` : null,
						file.provider,
					]
						.filter(Boolean)
						.join(" · ")}
				</p>
				<p className="text-muted-foreground">{new Date(file.createdAt).toLocaleString("tr-TR")}</p>
				{file.usages.length ? (
					<div className="mt-1">
						<p className="font-medium">Kullanıldığı yerler</p>
						<ul className="list-disc pl-4">
							{file.usages.slice(0, 4).map((u) => (
								<li key={`${u.key}-${u.id}`}>
									<Link className="hover:underline" href={`/admin/${u.key}/${u.id}`}>
										{u.label}: {u.title}
									</Link>
								</li>
							))}
							{file.usages.length > 4 && <li>ve {file.usages.length - 4} yer daha</li>}
						</ul>
					</div>
				) : (
					<p className="text-muted-foreground mt-1">Hiçbir içerikte kullanılmıyor.</p>
				)}
				{error && <p className="text-destructive">{error}</p>}
				<div className="mt-auto flex items-center gap-3 pt-2">
					<button
						type="button"
						className="inline-flex items-center gap-1 hover:underline"
						onClick={async () => {
							await navigator.clipboard.writeText(absolute(file.url));
							setCopied(true);
							setTimeout(() => setCopied(false), 1500);
						}}
					>
						{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
						{copied ? "Kopyalandı" : "Adresi kopyala"}
					</button>
					<button
						type="button"
						disabled={pending || file.usages.length > 0}
						title={file.usages.length ? "Kullanılan dosya silinemez" : "Dosyayı sil"}
						className="text-destructive ml-auto inline-flex items-center gap-1 hover:underline disabled:no-underline disabled:opacity-40"
						onClick={() => {
							if (
								!confirm(
									`"${file.name ?? file.id}" kalıcı olarak silinsin mi? Cloudinary'den de silinir, geri alınamaz.`,
								)
							)
								return;
							setError(null);
							startTransition(async () => {
								const result = await removeFile(file.id);
								if (!result.ok) setError(result.error ?? "Silinemedi");
								else router.refresh();
							});
						}}
					>
						<Trash2 className="h-3.5 w-3.5" /> {pending ? "Siliniyor…" : "Sil"}
					</button>
				</div>
			</div>
		</li>
	);
}

export function FileLibrary({ files, total }: Readonly<{ files: LibraryFile[]; total: number }>) {
	const router = useRouter();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	return (
		<div className="space-y-3">
			<div className="flex flex-wrap items-center gap-3">
				<label className="hover:bg-muted inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium">
					<Upload className="h-4 w-4" /> {busy ? "Yükleniyor…" : "Dosya yükle"}
					<input
						type="file"
						multiple
						className="hidden"
						disabled={busy}
						onChange={async (e) => {
							const chosen = [...(e.target.files ?? [])];
							if (!chosen.length) return;
							setBusy(true);
							setError(null);
							try {
								// One after another, so the first failure stops the rest.
								await chosen.reduce(
									(done, file) => done.then(() => uploadFile(file)),
									Promise.resolve(),
								);
								router.refresh();
							} catch (err) {
								setError((err as Error).message);
							} finally {
								setBusy(false);
								e.target.value = "";
							}
						}}
					/>
				</label>
				<span className="text-muted-foreground text-sm">{total} dosya</span>
				{error && <span className="text-destructive text-sm">{error}</span>}
			</div>
			{files.length ? (
				<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
					{files.map((file) => (
						<FileCard key={file.id} file={file} />
					))}
				</ul>
			) : (
				<p className="text-muted-foreground text-sm">Dosya yok.</p>
			)}
		</div>
	);
}
