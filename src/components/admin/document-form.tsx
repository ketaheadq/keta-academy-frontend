"use client";

import {
	ArrowDown,
	ArrowUp,
	Check,
	ChevronDown,
	ChevronRight,
	Plus,
	Save,
	Trash2,
	Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { deleteDocument, saveDocument } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { blocksToMarkdown, markdownToBlocks } from "@/lib/blocks-markdown";
import { cn } from "@/lib/utils";

/** Form values are whatever the stored JSON holds, so they are typed as parsed JSON is. */
type Any = ReturnType<typeof JSON.parse>;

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
	"bg-background border-input placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/20 w-full rounded-xl border px-3.5 py-2.5 text-[0.95rem] transition-colors outline-none focus-visible:ring-2";

const iconButton =
	"text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30";

const CARD = "bg-card rounded-2xl border p-5 md:p-7";

/** Fields short enough to sit two to a row on wide screens. */
const COMPACT = new Set([
	"boolean",
	"enumeration",
	"integer",
	"biginteger",
	"decimal",
	"float",
	"datetime",
	"date",
	"password",
	"email",
]);

function isCompact(field: FieldSpec, inComponent?: boolean) {
	if (field.type !== "relation") return COMPACT.has(field.type);
	const many = field.relation === "manyToMany" || field.relation === "oneToMany";
	return !many || Boolean(inComponent);
}

function Switch({
	checked,
	onChange,
	children,
}: Readonly<{
	checked: boolean;
	onChange: (v: boolean) => void;
	children: React.ReactNode;
}>) {
	return (
		<label className="flex w-fit cursor-pointer items-center gap-3 text-[0.95rem]">
			<input
				type="checkbox"
				role="switch"
				aria-checked={checked}
				className="peer sr-only"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
			/>
			<span className="bg-input peer-checked:bg-primary peer-focus-visible:ring-primary/30 relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-4 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
			<span>{children}</span>
		</label>
	);
}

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

function BlocksEditor({ value, onChange }: Readonly<{ value: Any; onChange: (v: Any) => void }>) {
	const [mode, setMode] = useState<"md" | "json">("md");
	const [markdown, setMarkdown] = useState(() => blocksToMarkdown(value));
	const [json, setJson] = useState(() => JSON.stringify(value ?? [], null, 2));
	const [jsonError, setJsonError] = useState<string | null>(null);
	return (
		<div className="space-y-2">
			<div className="bg-muted inline-flex rounded-lg p-0.5 text-xs font-medium">
				<button
					type="button"
					className={cn(
						"rounded-md px-3 py-1.5",
						mode === "md" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
					)}
					onClick={() => setMode("md")}
				>
					Metin (Markdown)
				</button>
				<button
					type="button"
					className={cn(
						"rounded-md px-3 py-1.5",
						mode === "json" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
					)}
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
					className={`${inputClass} min-h-40 leading-relaxed`}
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
						className={`${inputClass} min-h-48 font-mono text-sm`}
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
					{jsonError && <p className="text-destructive text-sm">{jsonError}</p>}
				</>
			)}
		</div>
	);
}

function JsonEditor({ value, onChange }: Readonly<{ value: Any; onChange: (v: Any) => void }>) {
	const [text, setText] = useState(() => (value == null ? "" : JSON.stringify(value, null, 2)));
	const [error, setError] = useState<string | null>(null);
	return (
		<div>
			<textarea
				className={`${inputClass} min-h-28 font-mono text-sm`}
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
			{error && <p className="text-destructive mt-1 text-sm">{error}</p>}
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
}: Readonly<{
	value: Any;
	onChange: (v: Any) => void;
	onRemove: () => void;
}>) {
	const isImage =
		value?.url &&
		((value.mime ?? "").startsWith("image/") ||
			/\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(value.url));
	return (
		<div className="bg-muted/40 flex gap-3 rounded-xl border p-3">
			{isImage ? (
				// biome-ignore lint/performance/noImgElement: admin preview of any URL
				<img
					src={value.url}
					alt=""
					className="bg-background h-[5.75rem] w-32 shrink-0 rounded-lg border object-cover"
				/>
			) : null}
			<div className="grid min-w-0 flex-1 gap-2">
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
				className={cn(iconButton, "hover:text-destructive")}
				aria-label="Kaldır"
			>
				<Trash2 className="size-4" />
			</button>
		</div>
	);
}

/** A media field as a list, whether it holds one file or several. */
function mediaList(field: FieldSpec, value: Any): Any[] {
	if (field.multiple) return value ?? [];
	return value ? [value] : [];
}

/**
 * A key for a list item that has no id of its own while it is edited. Editing replaces the
 * item's object, so the editor passes the key on from the old object to the new one.
 */
const itemKeys = new WeakMap<object, string>();
let nextItemKey = 0;
function itemKey(item: Any, inheritFrom?: Any): string {
	if (item === null || typeof item !== "object") return String(item);
	let key = itemKeys.get(item);
	if (!key) {
		const inherited =
			inheritFrom !== null && typeof inheritFrom === "object" ? itemKeys.get(inheritFrom) : null;
		nextItemKey += 1;
		key = inherited ?? `item-${nextItemKey}`;
		itemKeys.set(item, key);
	}
	return key;
}

function MediaEditor({
	field,
	value,
	onChange,
}: Readonly<{
	field: FieldSpec;
	value: Any;
	onChange: (v: Any) => void;
}>) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const list = mediaList(field, value);
	const set = (next: Any[]) => onChange(field.multiple ? next : (next[0] ?? null));
	return (
		<div className="space-y-2">
			{list.map((item, i) => (
				<OneMedia
					key={itemKey(item)}
					value={item}
					onChange={(v) => {
						itemKey(v, item);
						set(list.map((x, j) => (j === i ? v : x)));
					}}
					onRemove={() => set(list.filter((_, j) => j !== i))}
				/>
			))}
			{(field.multiple || list.length === 0) && (
				<div className="flex flex-wrap items-center gap-2">
					<label className="bg-background border-input hover:border-primary/60 inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors">
						<Upload className="size-4" /> {busy ? "Yükleniyor…" : "Dosya yükle"}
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
						className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-4"
						onClick={() => set([...list, { url: "" }])}
					>
						Adresle ekle
					</button>
					{error && <span className="text-destructive text-sm">{error}</span>}
				</div>
			)}
		</div>
	);
}

function MultiRelation({
	options,
	value,
	onChange,
}: Readonly<{
	options: Option[];
	value: string[];
	onChange: (v: string[]) => void;
}>) {
	const [filter, setFilter] = useState("");
	const selected = new Set(value ?? []);
	const shown = options.filter(
		(o) =>
			selected.has(o.value) ||
			o.label.toLocaleLowerCase("tr").includes(filter.toLocaleLowerCase("tr")),
	);
	return (
		<div className="bg-background border-input overflow-hidden rounded-xl border">
			<input
				className="placeholder:text-muted-foreground w-full border-b bg-transparent px-3.5 py-2.5 text-[0.95rem] outline-none"
				placeholder={`Ara… (${selected.size} seçili)`}
				value={filter}
				onChange={(e) => setFilter(e.target.value)}
			/>
			<div className="max-h-56 overflow-y-auto p-1.5">
				{shown.slice(0, 300).map((o) => (
					<label
						key={o.value}
						className="hover:bg-muted flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.9rem] has-checked:font-medium"
					>
						<input
							type="checkbox"
							className="accent-primary size-4 shrink-0"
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
				{shown.length === 0 && (
					<p className="text-muted-foreground px-2.5 py-3 text-sm">Eşleşen kayıt yok.</p>
				)}
			</div>
		</div>
	);
}

const toLocalInput = (iso: unknown) => {
	if ((typeof iso !== "string" && typeof iso !== "number") || !iso) return "";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

/** A copy of the list with the items at two positions exchanged. */
function swapped<T>(items: T[], a: number, b: number): T[] {
	const next = [...items];
	[next[a], next[b]] = [next[b], next[a]];
	return next;
}

function ComponentEditor({
	field,
	value,
	onChange,
	ctx,
}: Readonly<{
	field: FieldSpec;
	value: Any;
	onChange: (v: Any) => void;
	ctx: Ctx;
}>) {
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
					<Plus className="size-4" /> {spec.displayName} ekle
				</Button>
			);
		return (
			<div className="bg-muted/30 space-y-4 rounded-xl border p-4">
				<Fields fields={spec.fields} values={value} onChange={onChange} ctx={ctx} inComponent />
				<button
					type="button"
					className="text-destructive flex items-center gap-1.5 text-sm font-medium hover:underline"
					onClick={() => onChange(null)}
				>
					<Trash2 className="size-4" /> {spec.displayName} kaldır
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
		<div className="space-y-3">
			{items.map((item, i) => {
				const isOpen = open[i] ?? items.length <= 3;
				return (
					<div key={item?.id ?? `new-${i}`} className="overflow-hidden rounded-xl border">
						<div className="bg-muted/60 flex items-center gap-1 px-2 py-1.5">
							<button
								type="button"
								onClick={() => setOpen({ ...open, [i]: !isOpen })}
								className="hover:bg-muted flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[0.9rem]"
							>
								{isOpen ? (
									<ChevronDown className="size-4 shrink-0" />
								) : (
									<ChevronRight className="size-4 shrink-0" />
								)}
								<span className="font-semibold tabular-nums">{i + 1}.</span>
								<span className="text-muted-foreground truncate">{summary(item)}</span>
							</button>
							<button
								type="button"
								aria-label="Yukarı"
								title="Yukarı taşı"
								className={iconButton}
								disabled={i === 0}
								onClick={() => onChange(swapped(items, i, i - 1))}
							>
								<ArrowUp className="size-4" />
							</button>
							<button
								type="button"
								aria-label="Aşağı"
								title="Aşağı taşı"
								className={iconButton}
								disabled={i === items.length - 1}
								onClick={() => onChange(swapped(items, i, i + 1))}
							>
								<ArrowDown className="size-4" />
							</button>
							<button
								type="button"
								aria-label="Sil"
								title="Sil"
								className={cn(iconButton, "hover:text-destructive")}
								onClick={() =>
									confirm("Bu öğe silinsin mi?") && onChange(items.filter((_, j) => j !== i))
								}
							>
								<Trash2 className="size-4" />
							</button>
						</div>
						{isOpen && (
							<div className="border-t p-4">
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
				<Plus className="size-4" /> {spec.displayName} ekle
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
}: Readonly<{
	field: FieldSpec;
	value: Any;
	onChange: (v: Any) => void;
	ctx: Ctx;
	inComponent?: boolean;
}>) {
	switch (field.type) {
		case "boolean":
			return (
				<div className="flex min-h-[2.875rem] items-center">
					<Switch checked={Boolean(value)} onChange={onChange}>
						{value ? "Evet" : "Hayır"}
					</Switch>
				</div>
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
							{v.replace(/_/g, " ")}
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
					className={`${inputClass} min-h-28 leading-relaxed`}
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
}: Readonly<{
	fields: readonly FieldSpec[];
	values: Any;
	onChange: (v: Any) => void;
	ctx: Ctx;
	inComponent?: boolean;
}>) {
	return (
		<div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
			{fields
				.filter((f) => !(f.type === "relation" && f.storage === "inverse" && !inComponent))
				.map((field) => (
					<div
						key={field.name}
						className={cn("min-w-0 space-y-1.5", !isCompact(field, inComponent) && "md:col-span-2")}
					>
						<span className="block text-sm font-semibold first-letter:uppercase">
							{labelOf(ctx, field.name)}
							{field.required && <span className="text-destructive"> *</span>}
							{field.private && (
								<span className="text-muted-foreground ml-2 text-xs font-normal">
									(sitede gösterilmez)
								</span>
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
		</div>
	);
}

// ─── The form ────────────────────────────────────────────────────────────────

/** Every field's value as JSON text, to tell later which fields were edited. */
const snapshot = (values: Record<string, unknown>) =>
	Object.fromEntries(Object.entries(values).map(([name, value]) => [name, JSON.stringify(value)]));

export function DocumentForm(
	props: Readonly<{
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
	}>,
) {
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
	// Each field as it was loaded or last saved. Only fields that differ are sent, so saving a
	// form that has been open for a while cannot write old values over what changed meanwhile
	// (a report's open count, a report that finished preparing).
	const baseline = useRef<Record<string, string> | null>(null);
	if (baseline.current === null) baseline.current = snapshot(values);
	const [published, setPublished] = useState(props.published);
	const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
	const [dirty, setDirty] = useState(false);
	const [pending, startTransition] = useTransition();

	const save = () =>
		startTransition(async () => {
			setMessage(null);
			const before = baseline.current ?? {};
			const changed = props.id
				? Object.fromEntries(
						Object.entries(values).filter(
							([name, value]) => JSON.stringify(value) !== before[name],
						),
					)
				: values;
			const result = await saveDocument(
				props.typeKey,
				props.id,
				JSON.stringify(changed),
				published,
			);
			if (!result.ok) {
				setMessage({ ok: false, text: result.error });
				return;
			}
			baseline.current = snapshot(values);
			setMessage({ ok: true, text: "Kaydedildi." });
			setDirty(false);
			if (!props.id) router.push(`/admin/${props.typeKey}/${result.id}`);
			else router.refresh();
		});

	return (
		<form
			className="space-y-6"
			onSubmit={(e) => {
				e.preventDefault();
				save();
			}}
		>
			<div className="bg-background/90 sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-b px-4 py-3 backdrop-blur md:-mx-10 md:px-10">
				<Button type="submit" disabled={pending}>
					<Save /> {pending ? "Kaydediliyor…" : "Kaydet"}
				</Button>
				{published !== null && (
					<Switch
						checked={published}
						onChange={(v) => {
							setPublished(v);
							setDirty(true);
						}}
					>
						{published ? (
							<span className="font-semibold">Yayında</span>
						) : (
							<>
								<span className="font-semibold">Taslak</span>
								<span className="text-muted-foreground"> · sitede görünmez</span>
							</>
						)}
					</Switch>
				)}
				{dirty && !pending ? (
					<span className="text-muted-foreground flex items-center gap-2 text-sm">
						<span className="bg-accent size-2 rounded-full" /> Kaydedilmemiş değişiklik var
					</span>
				) : (
					message && (
						<span
							className={cn(
								"flex items-center gap-1.5 text-sm font-medium",
								message.ok ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
							)}
						>
							{message.ok && <Check className="size-4" />}
							{message.text}
						</span>
					)
				)}
				{props.id && !props.singleType && (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={pending}
						className="text-destructive hover:bg-destructive/10 hover:text-destructive ml-auto"
						onClick={() =>
							confirm("Bu kayıt kalıcı olarak silinsin mi? Bu işlem geri alınamaz.") &&
							startTransition(() => deleteDocument(props.typeKey, props.id as number))
						}
					>
						<Trash2 /> Sil
					</Button>
				)}
			</div>
			{dirty && message && !message.ok && (
				<p className="border-destructive/40 bg-destructive/10 text-destructive rounded-xl border px-4 py-3 text-sm font-medium">
					{message.text}
				</p>
			)}
			<div className={CARD}>
				<Fields
					fields={props.fields}
					values={values}
					onChange={(v) => {
						setValues(v);
						setDirty(true);
					}}
					ctx={ctx}
				/>
			</div>
			{Object.keys(props.related).length > 0 && (
				<div className={cn(CARD, "space-y-5")}>
					<h2 className="font-display text-lg font-semibold">Bağlı kayıtlar</h2>
					{Object.entries(props.related).map(([name, list]) => (
						<div key={name} className="space-y-1.5">
							<span className="block text-sm font-semibold first-letter:uppercase">
								{labelOf(ctx, name)}
								<span className="text-muted-foreground ml-2 font-normal tabular-nums">
									{list.length}
								</span>
							</span>
							{list.length ? (
								<ul className="bg-background divide-y overflow-hidden rounded-xl border text-[0.9rem]">
									{list.map((item) => (
										<li key={item.id}>
											{item.key ? (
												<Link
													className="hover:bg-muted hover:text-primary block px-3.5 py-2.5 transition-colors"
													href={`/admin/${item.key}/${item.id}`}
												>
													{item.title}
												</Link>
											) : (
												<span className="block px-3.5 py-2.5">{item.title}</span>
											)}
										</li>
									))}
								</ul>
							) : (
								<p className="text-muted-foreground text-sm">Bağlı kayıt yok.</p>
							)}
						</div>
					))}
				</div>
			)}
		</form>
	);
}
