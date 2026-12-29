import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentForm, type FieldSpec } from "@/components/admin/document-form";
import { QuestionReport } from "@/components/admin/question-report";
import { adminType, COMPONENT_DEFS, FIELD_LABELS } from "@/server/admin/catalog";
import { loadForEdit, relationOptions } from "@/server/admin/data";
import { requireAdmin } from "@/server/admin/session";

const when = (iso: string) =>
	new Date(iso).toLocaleString("tr-TR", {
		timeZone: "Europe/Istanbul",
		dateStyle: "medium",
		timeStyle: "short",
	});

export default async function AdminEdit({
	params,
	searchParams,
}: Readonly<{
	params: Promise<{ type: string; id: string }>;
	searchParams: Promise<Record<string, string>>;
}>) {
	await requireAdmin();
	const { type: key, id: rawId } = await params;
	const type = adminType(key);
	if (!type) notFound();
	const isNew = rawId === "yeni";
	const id = isNew ? null : Number(rawId);
	if (!isNew && !Number.isInteger(id)) notFound();
	// Written by a student: shown, never edited.
	if (type.key === "soru-bildirimi") {
		if (!id) notFound();
		return <QuestionReport id={id} />;
	}
	const loaded = id ? await loadForEdit(type, id) : null;
	if (id && !loaded) notFound();
	// "yeni?course=12" pre-fills a relation (e.g. a new lesson link from a course page).
	const prefill = isNew ? await searchParams : {};
	const options = await relationOptions(type);
	const named = type.titleField ? loaded?.values[type.titleField] : null;
	let title = `${type.label} #${id}`;
	if (isNew) title = `Yeni kayıt: ${type.label}`;
	else if (typeof named === "string" && named) title = named;
	return (
		<div className="max-w-4xl space-y-6">
			<div className="space-y-1">
				<Link
					href={`/admin/${type.key}`}
					className="text-muted-foreground hover:text-foreground text-sm font-medium"
				>
					← {type.label}
				</Link>
				<h1 className="font-display text-3xl font-semibold tracking-tight break-words">{title}</h1>
				{loaded && (
					<p className="text-muted-foreground text-sm">
						#{id} · Oluşturuldu {when(loaded.createdAt)} · Güncellendi {when(loaded.updatedAt)}
						<span className="mt-0.5 block text-xs">documentId {loaded.documentId}</span>
					</p>
				)}
				{/* Opening it here never counts as the family's open (api/raporlar/[key]/pdf). */}
				{type.key === "rapor-talebi" && loaded?.values.raporAnahtari && (
					<a
						href={`/rapor/${encodeURIComponent(loaded.values.raporAnahtari)}?onizleme=1`}
						target="_blank"
						rel="noopener"
						className="text-primary inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
					>
						Raporu aç (PDF)
					</a>
				)}
			</div>
			<DocumentForm
				typeKey={type.key}
				id={id}
				fields={type.fields as unknown as FieldSpec[]}
				components={COMPONENT_DEFS as never}
				options={options}
				labels={FIELD_LABELS}
				initial={loaded?.values ?? prefill}
				published={type.draftAndPublish ? (loaded?.published ?? false) : null}
				related={loaded?.related ?? {}}
				singleType={type.singleType}
			/>
		</div>
	);
}
