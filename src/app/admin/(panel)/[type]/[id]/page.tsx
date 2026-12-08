import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentForm, type FieldSpec } from "@/components/admin/document-form";
import { adminType, COMPONENT_DEFS, FIELD_LABELS } from "@/server/admin/catalog";
import { loadForEdit, relationOptions } from "@/server/admin/data";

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
	return (
		<div className="max-w-4xl space-y-4">
			<div>
				<Link href={`/admin/${type.key}`} className="text-muted-foreground text-sm hover:underline">
					← {type.label}
				</Link>
				<h1 className="text-2xl font-semibold">{isNew ? "Yeni kayıt" : `#${id}`}</h1>
				{loaded && (
					<p className="text-muted-foreground text-xs">
						documentId {loaded.documentId} · oluşturuldu{" "}
						{new Date(loaded.createdAt).toLocaleString("tr-TR")} · güncellendi{" "}
						{new Date(loaded.updatedAt).toLocaleString("tr-TR")}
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
