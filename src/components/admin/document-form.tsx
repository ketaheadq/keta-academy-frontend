"use client";

import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteDocument, saveDocument } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { blocksToMarkdown, markdownToBlocks } from "@/lib/blocks-markdown";

// biome-ignore lint/suspicious/noExplicitAny: form values are loosely typed JSON
type Any = any;

export type FieldSpec = {
	name: string;
	type: string;
	required?: boolean;
	private?: boolean;
	multiple?: boolean;
	repeatable?: boolean;
	component?: string;
	enum?: readonly string[];
	default?: unknown;
	relation?: string;
	target?: string;
	storage?: string;
};
export type ComponentSpec = { displayName: string; fields: readonly FieldSpec[] };
type Option = { value: string; label: string };

type Ctx = {
	components: Record<string, ComponentSpec>;
	options: Record<string, Option[]>;
	labels: Record<string, string>;
};

const inputClass =
	"bg-background focus-visible:border-primary w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

const labelOf = (ctx: Ctx, name: string) =>
	ctx.labels[name] ?? name.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");

function emptyValue(field: FieldSpec): unknown {
	if (field.default !== undefined) return field.default;
	switch (field.type) {
		case "boolean":
			return false;
		case "component":
			return field.repeatable ? [] : null;
		case "media":
			return field.multiple ? [] : null;
		case "relation":
			return field.relation === "manyToMany" || field.relation === "oneToMany" ? [] : "";
		default:
			return field.type === "blocks" ? [] : "";
	}
}

function emptyComponent(uid: string, ctx: Ctx) {
	const spec = ctx.components[uid];
	return Object.fromEntries((spec?.fields ?? []).map((f) => [f.name, emptyValue(f)]));
}

// ─── Field editors ───────────────────────────────────────────────────────────

function BlocksEditor({ value, onChange }: { value: Any; onChange: (v: Any) => void }) {
	const [mode, setMode] = useState<"md" | "json">("md");
	const [markdown, setMarkdown] = useState(() => blocksToMarkdown(value));
	const [json, setJson] = useState(() => JSON.stringify(value ?? [], null, 2));
	const [jsonError, setJsonError] = useState<string | null>(null);
	return (
		<div className="space-y-1">
			<div className="text-muted-foreground flex gap-3 text-xs">
				<button
					type="button"
					className={mode === "md" ? "text-primary font-semibold" : ""}
					onClick={() => setMode("md")}
				>
					Metin (Markdown)
				</button>
				<button
					type="button"
					className={mode === "json" ? "text-primary font-semibold" : ""}
					onClick={() => {
						setJson(JSON.stringify(value ?? [], null, 2));
						setMode("json");
					}}
				>
					JSON (gelişmiş)
				</button>
			</div>
			{mode === "md" ? (
				<textarea
					className={`${inputClass} min-h-32 font-mono`}
					value={markdown}
					onChange={(e) => {
						setMarkdown(e.target.value);
						onChange(markdownToBlocks(e.target.value, value));
					}}
					placeholder="Paragraflar boş satırla ayrılır. # Başlık, - madde, **kalın**, *italik*, [bağlantı](https://…), ![açıklama](görsel adresi)"
				/>
			) : (
				<>
					<textarea
						className={`${inputClass} min-h-40 font-mono text-xs`}
						value={json}
						onChange={(e) => {
							setJson(e.target.value);
							try {
								const parsed = JSON.parse(e.target.value);
								setJsonError(null);
								onChange(parsed);
								setMarkdown(blocksToMarkdown(parsed));
							} catch {
								setJsonError("Geçersiz JSON");
							}
						}}
					/>
					{jsonError && <p className="text-destructive text-xs">{jsonError}</p>}
				</>
			)}
		</div>
	);
}

function JsonEditor({ value, onChange }: { value: Any; onChange: (v: Any) => void }) {
	const [text, setText] = useState(() => (value == null ? "" : JSON.stringify(value, null, 2)));
	const [error, setError] = useState<string | null>(null);
	return (
		<div>
			<textarea
				className={`${inputClass} min-h-28 font-mono text-xs`}
				value={text}
				onChange={(e) => {
					setText(e.target.value);
					if (!e.target.value.trim()) {
						setError(null);
						onChange(null);
						return;
					}
					try {
						onChange(JSON.parse(e.target.value));
						setError(null);
					} catch {
						setError("Geçersiz JSON");
					}
				}}
			/>
			{error && <p className="text-destructive text-xs">{error}</p>}
		</div>
	);
}

async function upload(file: File) {
	const form = new FormData();
	form.set("file", file);
	const response = await fetch("/api/admin/upload", { method: "POST", body: form });
	const body = await response.json().catch(() => ({}));
	if (!response.ok) throw new Error(body?.error?.message ?? "Yükleme başarısız");
	return body.data;
}

function OneMedia({
	value,
	onChange,
	onRemove,
}: {
	value: Any;
	onChange: (v: Any) => void;
	onRemove: () => void;
}) {
	const isImage =
		value?.url &&
		(/^image\//.test(value.mime ?? "") || /\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(value.url));
	return (
		<div className="bg-muted/30 flex gap-3 rounded-lg border p-2">
			{isImage ? (
				// biome-ignore lint/performance/noImgElement: admin preview of any URL
				<img src={value.url} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
			) : null}
			<div className="grid min-w-0 flex-1 gap-1">
				<input
					className={inputClass}
					value={value?.url ?? ""}
					placeholder="Adres (URL)"
					onChange={(e) => onChange({ ...value, url: e.target.value })}
				/>
				<input
					className={inputClass}
					value={value?.alternativeText ?? ""}
					placeholder="Açıklama (alt metin)"
					onChange={(e) => onChange({ ...value, alternativeText: e.target.value })}
				/>
			</div>
			<button
				type="button"
				onClick={onRemove}
				className="text-muted-foreground hover:text-destructive self-start"
				aria-label="Kaldır"
			>
				<Trash2 className="h-4 w-4" />
			</button>
		</div>
	);
}

function MediaEditor({
	field,
	value,
	onChange,
}: {
	field: FieldSpec;
	value: Any;
	onChange: (v: Any) => void;
}) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const list: Any[] = field.multiple ? (value ?? []) : value ? [value] : [];
	const set = (next: Any[]) => onChange(field.multiple ? next : (next[0] ?? null));
	return (
		<div className="space-y-2">
			{list.map((item, i) => (
				<OneMedia
					// biome-ignore lint/suspicious/noArrayIndexKey: media items have no stable id while edited
					key={i}
					value={item}
					onChange={(v) => set(list.map((x, j) => (j === i ? v : x)))}
					onRemove={() => set(list.filter((_, j) => j !== i))}
				/>
			))}
			{(field.multiple || list.length === 0) && (
				<div className="flex flex-wrap items-center gap-2">
					<label className="hover:bg-muted inline-flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-1.5 text-sm">
						<Upload className="h-4 w-4" /> {busy ? "Yükleniyor…" : "Dosya yükle"}
						<input
							type="file"
							className="hidden"
							disabled={busy}
							onChange={async (e) => {
								const file = e.target.files?.[0];
								if (!file) return;
								setBusy(true);
								setError(null);
								try {
									set([...list, await upload(file)]);
								} catch (err) {
									setError((err as Error).message);
								} finally {
									setBusy(false);
									e.target.value = "";
								}
							}}
						/>
					</label>
					<button
						type="button"
						className="text-muted-foreground text-sm underline"
						onClick={() => set([...list, { url: "" }])}
					>
						Adresle ekle
					</button>
					{error && <span className="text-destructive text-xs">{error}</span>}
				</div>
			)}
		</div>
	);
}

function MultiRelation({
	options,
	value,
	onChange,
}: {
	options: Option[];
	value: string[];
	onChange: (v: string[]) => void;
}) {
	const [filter, setFilter] = useState("");
	const selected = new Set(value ?? []);
	const shown = options.filter(
		(o) =>
			selected.has(o.value) ||
			o.label.toLocaleLowerCase("tr").includes(filter.toLocaleLowerCase("tr")),
	);
	return (
		<div className="rounded-lg border">
			<input
				className="w-full border-b bg-transparent px-3 py-2 text-sm outline-none"
				placeholder={`Ara… (${selected.size} seçili)`}
				value={filter}
				onChange={(e) => setFilter(e.target.value)}
			/>
			<div className="max-h-48 overflow-y-auto p-1">
				{shown.slice(0, 300).map((o) => (
					<label
						key={o.value}
						className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm"
					>
						<input
							type="checkbox"
							checked={selected.has(o.value)}
							onChange={(e) =>
								onChange(
									e.target.checked
										? [...(value ?? []), o.value]
										: (value ?? []).filter((v) => v !== o.value),
								)
							}
						/>
						{o.label}
					</label>
				))}
			</div>
		</div>
	);
}

const toLocalInput = (iso: unknown) => {
	if (!iso) return "";
	const d = new Date(String(iso));
	if (Number.isNaN(d.getTime())) return "";
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function ComponentEditor({
	field,
	value,
	onChange,
	ctx,
}: {
	field: FieldSpec;
	value: Any;
	onChange: (v: Any) => void;
	ctx: Ctx;
}) {
	const uid = field.component as string;
	const spec = ctx.components[uid];
	const [open, setOpen] = useState<Record<number, boolean>>({});
	if (!spec) return <JsonEditor value={value} onChange={onChange} />;
	if (!field.repeatable) {
		if (!value)
			return (
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => onChange(emptyComponent(uid, ctx))}
				>
					<Plus className="h-4 w-4" /> {spec.displayName} ekle
				</Button>
			);
		return (
			<div className="space-y-3 rounded-lg border p-3">
				<Fields fields={spec.fields} values={value} onChange={onChange} ctx={ctx} inComponent />
				<button
					type="button"
					className="text-destructive text-xs underline"
					onClick={() => onChange(null)}
				>
					Kaldır
				</button>
			</div>
		);
	}
	const items: Any[] = value ?? [];
	const summary = (item: Any) => {
		const first = spec.fields.find((f) => ["string", "text", "blocks"].includes(f.type));
		const raw = first ? item?.[first.name] : "";
		const text = Array.isArray(raw) ? blocksToMarkdown(raw) : String(raw ?? "");
		return text.slice(0, 90) || "(boş)";
	};
	return (
		<div className="space-y-2">
			{items.map((item, i) => {
				const isOpen = open[i] ?? items.length <= 3;
				return (
					<div key={item?.id ?? `new-${i}`} className="rounded-lg border">
						<div className="bg-muted/40 flex items-center gap-2 px-3 py-2">
							<button
								type="button"
								onClick={() => setOpen({ ...open, [i]: !isOpen })}
								className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
							>
								{isOpen ? (
									<ChevronDown className="h-4 w-4 shrink-0" />
								) : (
									<ChevronRight className="h-4 w-4 shrink-0" />
								)}
								<span className="font-medium">{i + 1}.</span>
								<span className="text-muted-foreground truncate">{summary(item)}</span>
							</button>
							<button
								type="button"
								aria-label="Yukarı"
								disabled={i === 0}
								onClick={() =>
									onChange(
										items.map((x, j) => (j === i - 1 ? items[i] : j === i ? items[i - 1] : x)),
									)
								}
							>
								<ArrowUp className="h-4 w-4" />
							</button>
							<button
								type="button"
								aria-label="Aşağı"
								disabled={i === items.length - 1}
								onClick={() =>
									onChange(
										items.map((x, j) => (j === i + 1 ? items[i] : j === i ? items[i + 1] : x)),
									)
								}
							>
								<ArrowDown className="h-4 w-4" />
							</button>
							<button
								type="button"
								aria-label="Sil"
								className="hover:text-destructive"
								onClick={() =>
									confirm("Bu öğe silinsin mi?") && onChange(items.filter((_, j) => j !== i))
								}
							>
								<Trash2 className="h-4 w-4" />
							</button>
						</div>
						{isOpen && (
							<div className="space-y-3 p-3">
								<Fields
									fields={spec.fields}
									values={item}
									onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))}
									ctx={ctx}
									inComponent
								/>
							</div>
						)}
					</div>
				);
			})}
			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={() => {
					onChange([...items, emptyComponent(uid, ctx)]);
					setOpen({ ...open, [items.length]: true });
				}}
			>
				<Plus className="h-4 w-4" /> {spec.displayName} ekle
			</Button>
		</div>
	);
}

function FieldEditor({
	field,
	value,
	onChange,
	ctx,
	inComponent,
}: {
	field: FieldSpec;
	value: Any;
	onChange: (v: Any) => void;
	ctx: Ctx;
	inComponent?: boolean;
}) {
	switch (field.type) {
		case "boolean":
			return (
				<label className="flex items-center gap-2 text-sm">
					<input
						type="checkbox"
						checked={Boolean(value)}
						onChange={(e) => onChange(e.target.checked)}
					/>{" "}
					Evet
				</label>
			);
		case "enumeration":
			return (
				<select
					className={inputClass}
					value={value ?? ""}
					onChange={(e) => onChange(e.target.value || null)}
				>
					<option value="">—</option>
					{(field.enum ?? []).map((v) => (
						<option key={v} value={v}>
							{v}
						</option>
					))}
				</select>
			);
		case "integer":
		case "biginteger":
		case "decimal":
		case "float":
			return (
				<input
					type="number"
					step={field.type === "integer" || field.type === "biginteger" ? 1 : "any"}
					className={inputClass}
					value={value ?? ""}
					onChange={(e) => onChange(e.target.value)}
				/>
			);
		case "datetime":
			return (
				<input
					type="datetime-local"
					className={inputClass}
					value={toLocalInput(value)}
					onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : "")}
				/>
			);
		case "date":
			return (
				<input
					type="date"
					className={inputClass}
					value={value ?? ""}
					onChange={(e) => onChange(e.target.value)}
				/>
			);
		case "text":
		case "richtext":
			return (
				<textarea
					className={`${inputClass} min-h-24`}
					value={value ?? ""}
					onChange={(e) => onChange(e.target.value)}
				/>
			);
		case "password":
			return (
				<input
					type="password"
					autoComplete="new-password"
					className={inputClass}
					value={value ?? ""}
					placeholder="Değiştirmek için yazın"
					onChange={(e) => onChange(e.target.value)}
				/>
			);
		case "blocks":
			return <BlocksEditor value={value} onChange={onChange} />;
		case "json":
			return <JsonEditor value={value} onChange={onChange} />;
		case "media":
			return <MediaEditor field={field} value={value} onChange={onChange} />;
		case "component":
			return <ComponentEditor field={field} value={value} onChange={onChange} ctx={ctx} />;
		case "relation": {
			const options = ctx.options[`${inComponent ? "doc" : "id"}:${field.target}`] ?? [];
			const many = field.relation === "manyToMany" || field.relation === "oneToMany";
			if (many && !inComponent)
				return <MultiRelation options={options} value={value ?? []} onChange={onChange} />;
			return (
				<select
					className={inputClass}
					value={value ?? ""}
					onChange={(e) => onChange(e.target.value || null)}
				>
					<option value="">—</option>
					{options.map((o) => (
						<option key={o.value} value={o.value}>
							{o.label}
						</option>
					))}
				</select>
			);
		}
		default:
			return (
				<input
					className={inputClass}
					value={value ?? ""}
					onChange={(e) => onChange(e.target.value)}
				/>
			);
	}
}

function Fields({
	fields,
	values,
	onChange,
	ctx,
	inComponent,
}: {
	fields: readonly FieldSpec[];
	values: Any;
	onChange: (v: Any) => void;
	ctx: Ctx;
	inComponent?: boolean;
}) {
	return (
		<>
			{fields
				.filter((f) => !(f.type === "relation" && f.storage === "inverse" && !inComponent))
				.map((field) => (
					<div key={field.name} className="space-y-1">
						<span className="text-sm font-medium">
							{labelOf(ctx, field.name)}
							{field.required && <span className="text-destructive"> *</span>}
							{field.private && (
								<span className="text-muted-foreground ml-2 text-xs">(sitede gösterilmez)</span>
							)}
						</span>
						<FieldEditor
							field={field}
							value={values?.[field.name]}
							onChange={(v) => onChange({ ...values, [field.name]: v })}
							ctx={ctx}
							inComponent={inComponent}
						/>
					</div>
				))}
		</>
	);
}

// ─── The form ────────────────────────────────────────────────────────────────

export function DocumentForm(props: {
	typeKey: string;
	id: number | null;
	fields: FieldSpec[];
	components: Record<string, ComponentSpec>;
	options: Record<string, Option[]>;
	labels: Record<string, string>;
	initial: Record<string, unknown>;
	published: boolean | null;
	related: Record<string, { id: number; title: string; key: string }[]>;
	singleType: boolean;
}) {
	const router = useRouter();
	const ctx = useMemo<Ctx>(
		() => ({ components: props.components, options: props.options, labels: props.labels }),
		[props.components, props.options, props.labels],
	);
	const [values, setValues] = useState<Record<string, unknown>>(() => {
		const start: Record<string, unknown> = { ...props.initial };
		for (const f of props.fields)
			if (!(f.name in start) && !(f.type === "relation" && f.storage === "inverse"))
				start[f.name] = emptyValue(f);
		return start;
	});
	const [published, setPublished] = useState(props.published);
	const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
	const [pending, startTransition] = useTransition();

	const save = () =>
		startTransition(async () => {
			setMessage(null);
			const result = await saveDocument(props.typeKey, props.id, JSON.stringify(values), published);
			if (!result.ok) {
				setMessage({ ok: false, text: result.error });
				return;
			}
			setMessage({ ok: true, text: "Kaydedildi." });
			if (!props.id) router.push(`/admin/${props.typeKey}/${result.id}`);
			else router.refresh();
		});

	return (
		<form
			className="space-y-5"
			onSubmit={(e) => {
				e.preventDefault();
				save();
			}}
		>
			<div className="bg-background/95 sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-3 border-b px-1 py-3 backdrop-blur">
				<Button type="submit" disabled={pending}>
					{pending ? "Kaydediliyor…" : "Kaydet"}
				</Button>
				{published !== null && (
					<label className="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={published}
							onChange={(e) => setPublished(e.target.checked)}
						/>
						Yayında {published ? "" : "(taslak: sitede görünmez)"}
					</label>
				)}
				{message && (
					<span className={message.ok ? "text-sm text-green-600" : "text-destructive text-sm"}>
						{message.text}
					</span>
				)}
				{props.id && !props.singleType && (
					<button
						type="button"
						className="text-destructive ml-auto text-sm underline"
						onClick={() =>
							confirm("Bu kayıt kalıcı olarak silinsin mi? Bu işlem geri alınamaz.") &&
							startTransition(() => deleteDocument(props.typeKey, props.id as number))
						}
					>
						Sil
					</button>
				)}
			</div>
			<Fields fields={props.fields} values={values} onChange={setValues} ctx={ctx} />
			{Object.entries(props.related).map(([name, list]) => (
				<div key={name} className="space-y-1">
					<span className="text-sm font-medium">{labelOf(ctx, name)}</span>
					{list.length ? (
						<ul className="divide-y rounded-lg border text-sm">
							{list.map((item) => (
								<li key={item.id} className="px-3 py-1.5">
									{item.key ? (
										<Link className="hover:underline" href={`/admin/${item.key}/${item.id}`}>
											{item.title}
										</Link>
									) : (
										item.title
									)}
								</li>
							))}
						</ul>
					) : (
						<p className="text-muted-foreground text-sm">Bağlı kayıt yok.</p>
					)}
				</div>
			))}
		</form>
	);
}
