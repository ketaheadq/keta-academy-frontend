import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentForm, type FieldSpec } from "@/components/admin/document-form";
import { adminType, COMPONENT_DEFS, FIELD_LABELS } from "@/server/admin/catalog";
import { loadForEdit, relationOptions } from "@/server/admin/data";

const when = (iso: string) =>
	new Date(iso).toLocaleString("tr-TR", {
		timeZone: "Europe/Istanbul",
		dateStyle: "medium",
		timeStyle: "short",
	});

export default async function AdminEdit({
	params,
	searchParams,
}: {
	params: Promise<{ type: string; id: string }>;
	searchParams: Promise<Record<string, string>>;
}) {
	const { type: key, id: rawId } = await params;
	const type = adminType(key);
	if (!type) notFound();
	const isNew = rawId === "yeni";
	const id = isNew ? null : Number(rawId);
	if (!isNew && !Number.isInteger(id)) notFound();
	const loaded = id ? await loadForEdit(type, id) : null;
	if (id && !loaded) notFound();
	// "yeni?course=12" pre-fills a relation (e.g. a new lesson link from a course page).
	const prefill = isNew ? await searchParams : {};
	const options = await relationOptions(type);
	const named = type.titleField ? loaded?.values[type.titleField] : null;
	const title = isNew
		? `Yeni kayıt: ${type.label}`
		: named
			? String(named)
			: `${type.label} #${id}`;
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
