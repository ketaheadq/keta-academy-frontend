import Link from "next/link";
import { cn } from "@/lib/utils";
import { type Counts, funnel, type Group, PERIODS, type Period } from "@/server/admin/funnel";

const PERIOD_LABELS: Record<Period, string> = {
	"7": "Son 7 gün",
	"30": "Son 30 gün",
	"90": "Son 90 gün",
	tum: "Tüm zamanlar",
};

const number = (value: number) => value.toLocaleString("tr-TR");

function percent(part: number, whole: number) {
	if (!whole) return "—";
	const ratio = part / whole;
	return ratio.toLocaleString("tr-TR", {
		style: "percent",
		maximumFractionDigits: ratio > 0 && ratio < 0.1 ? 1 : 0,
	});
}

const CARD = "bg-card rounded-2xl border p-5 md:p-6";

function SectionTitle({ title, note }: Readonly<{ title: string; note?: string }>) {
	return (
		<div className="mb-4">
			<h2 className="font-display text-lg font-semibold">{title}</h2>
			{note && <p className="text-muted-foreground text-sm">{note}</p>}
		</div>
	);
}

/** What a mark shows on hover and on keyboard focus; the same figures are printed beside it. */
function Tip({ children, className }: Readonly<{ children: React.ReactNode; className?: string }>) {
	return (
		<span
			role="tooltip"
			className={cn(
				"bg-popover text-popover-foreground pointer-events-none absolute z-10 hidden w-max max-w-64 rounded-lg border px-3 py-2 text-sm shadow-lg group-hover:block group-focus-visible:block",
				className,
			)}
		>
			{children}
		</span>
	);
}

const STEPS: { key: keyof Counts; label: string; detail: string }[] = [
	{ key: "deneme", label: "Deneme çözüldü", detail: "Sonuna kadar çözülüp puanı gösterilen" },
	{ key: "talep", label: "Rapor istendi", detail: "Telefon bırakıp konu raporunu isteyen" },
	{ key: "aranabilir", label: "Aranabilir", detail: "Numara velinin ve arama izni var" },
	{ key: "arandi", label: "Arandı", detail: "Ulaşılan ya da ulaşılamayan" },
	{ key: "gorusme", label: "Görüşme yapıldı", detail: "Veliyle konuşulan" },
	{ key: "paket", label: "Paket aldı", detail: "Ücretli programa geçen" },
];

/** The funnel as ranked bars on one baseline: a name, a bar and its count per step. */
function FunnelBars({ total }: Readonly<{ total: Counts }>) {
	const top = total.deneme;
	return (
		<ol>
			{STEPS.map((step, index) => {
				const value = total[step.key];
				const before = index ? total[STEPS[index - 1].key] : value;
				return (
					<li
						key={step.key}
						// biome-ignore lint/a11y/noNoninteractiveTabindex: focus shows the same details as hover
						tabIndex={0}
						className="group hover:bg-muted/50 focus-visible:bg-muted/50 relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-lg px-2 py-2.5 outline-none md:grid-cols-[13rem_1fr_9.5rem]"
					>
						<span>
							<span className="block font-medium">{step.label}</span>
							<span className="text-muted-foreground block text-xs">{step.detail}</span>
						</span>
						<span className="order-3 col-span-2 flex items-center gap-2 md:order-none md:col-span-1">
							<span
								className="bg-primary h-5 shrink-0 rounded-r-[4px] group-hover:brightness-110"
								style={{
									width: top ? `calc((100% - 4rem) * ${value / top})` : 0,
									minWidth: value ? 2 : 0,
								}}
							/>
							<span className="font-semibold tabular-nums">{number(value)}</span>
						</span>
						<span className="text-muted-foreground text-right text-sm whitespace-nowrap">
							{index ? `önceki adımın ${percent(value, before)}` : "başlangıç"}
						</span>
						<Tip className="top-full left-2 -mt-1 md:left-[13.5rem]">
							<strong className="block text-base tabular-nums">{number(value)}</strong>
							{step.label}
							{index > 0 && (
								<span className="text-muted-foreground block">
									Önceki adımın {percent(value, before)} · çözülen denemelerin {percent(value, top)}
								</span>
							)}
						</Tip>
					</li>
				);
			})}
		</ol>
	);
}

function Tile({
	label,
	value,
	detail,
}: Readonly<{ label: string; value: string; detail: string }>) {
	return (
		<div className={cn(CARD, "flex flex-col gap-1")}>
			<span className="text-muted-foreground text-sm font-medium">{label}</span>
			<span className="text-3xl leading-tight font-semibold tabular-nums">{value}</span>
			<span className="text-muted-foreground text-sm">{detail}</span>
		</div>
	);
}

/** A round number at or above `value`, for the top gridline. */
function niceMax(value: number) {
	if (value <= 5) return 5;
	const power = 10 ** Math.floor(Math.log10(value));
	return [1, 2, 5, 10].map((step) => step * power).find((limit) => limit >= value) as number;
}

const weekLabel = (start: string) =>
	new Date(`${start}T12:00:00Z`).toLocaleDateString("tr-TR", {
		timeZone: "UTC",
		day: "numeric",
		month: "short",
	});

/** One measure per week as thin columns; the latest and the highest week carry their number. */
function WeeklyColumns({
	title,
	unit,
	weeks,
}: Readonly<{ title: string; unit: string; weeks: { start: string; value: number }[] }>) {
	const peak = Math.max(...weeks.map((week) => week.value));
	const top = niceMax(peak);
	const labelled = new Set([weeks.length - 1, weeks.findIndex((week) => week.value === peak)]);
	return (
		<div>
			<h3 className="font-medium">{title}</h3>
			{/* The top padding is room for the numbers that sit on the tallest columns. */}
			<div className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 pt-5">
				<div className="text-muted-foreground flex h-32 flex-col justify-between text-right text-xs leading-none tabular-nums">
					<span className="-translate-y-1/2">{number(top)}</span>
					<span className="translate-y-1/2">0</span>
				</div>
				<div className="flex h-32 items-end border-t border-b">
					{weeks.map((week, index) => (
						<div
							key={week.start}
							// biome-ignore lint/a11y/noNoninteractiveTabindex: focus shows the same details as hover
							tabIndex={0}
							className="group relative flex h-full min-w-0 flex-1 basis-0 flex-col items-center justify-end outline-none"
						>
							{labelled.has(index) && week.value > 0 && (
								<span className="mb-0.5 text-xs font-semibold tabular-nums">
									{number(week.value)}
								</span>
							)}
							<span
								className="bg-primary w-3/5 max-w-6 shrink-0 rounded-t-[4px] group-hover:brightness-110 group-focus-visible:brightness-110"
								style={{ height: `${(week.value / top) * 100}%`, minHeight: week.value ? 2 : 0 }}
							/>
							<Tip
								className={cn("bottom-full mb-1", index > weeks.length / 2 ? "right-0" : "left-0")}
							>
								<strong className="block text-base tabular-nums">
									{number(week.value)} {unit}
								</strong>
								<span className="text-muted-foreground">{weekLabel(week.start)} haftası</span>
							</Tip>
						</div>
					))}
				</div>
				<span />
				<div className="text-muted-foreground flex h-5 pt-1.5 text-xs">
					{weeks.map((week, index) => (
						<span key={week.start} className="relative min-w-0 flex-1 basis-0">
							{index % 2 === (weeks.length - 1) % 2 && (
								<span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
									{weekLabel(week.start)}
								</span>
							)}
						</span>
					))}
				</div>
			</div>
		</div>
	);
}

const TH = "px-4 py-2.5 font-semibold";
const TD = "px-4 py-2.5 tabular-nums";

function GroupTable({
	nameHeader,
	rows,
	calls,
	empty,
}: Readonly<{ nameHeader: string; rows: Group[]; calls?: boolean; empty: string }>) {
	if (!rows.length) return <p className="text-muted-foreground text-sm">{empty}</p>;
	return (
		<div className="overflow-x-auto rounded-xl border">
			<table className="w-full text-[0.9rem]">
				<thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wider uppercase">
					<tr>
						<th className={TH}>{nameHeader}</th>
						<th className={cn(TH, "text-right")}>Deneme</th>
						<th className={cn(TH, "text-right")}>Rapor talebi</th>
						<th className={cn(TH, "text-right")}>Rapor oranı</th>
						{calls && (
							<>
								<th className={cn(TH, "text-right")}>Aranabilir</th>
								<th className={cn(TH, "text-right")}>Görüşme</th>
								<th className={cn(TH, "text-right")}>Paket</th>
							</>
						)}
					</tr>
				</thead>
				<tbody className="divide-y">
					{rows.map((row) => (
						<tr key={row.name} className="hover:bg-muted/50">
							<td className="px-4 py-2.5 font-medium">{row.name}</td>
							<td className={cn(TD, "text-right")}>{number(row.deneme)}</td>
							<td className={cn(TD, "text-right")}>{number(row.talep)}</td>
							<td className={cn(TD, "text-right font-semibold")}>
								{percent(row.talep, row.deneme)}
							</td>
							{calls && (
								<>
									<td className={cn(TD, "text-right")}>{number(row.aranabilir)}</td>
									<td className={cn(TD, "text-right")}>{number(row.gorusme)}</td>
									<td className={cn(TD, "text-right")}>{number(row.paket)}</td>
								</>
							)}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

/** Marketing funnel: from a solved exam to a bought package, by period, source, campaign and exam. */
export default async function FunnelPage({
	searchParams,
}: {
	searchParams: Promise<{ donem?: string }>;
}) {
	const { donem } = await searchParams;
	const period: Period = donem && donem in PERIODS ? (donem as Period) : "30";
	const data = await funnel(period);
	const { total } = data;
	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-display text-3xl font-semibold tracking-tight">Dönüşüm hunisi</h1>
				<p className="text-muted-foreground max-w-3xl text-sm">
					Çözülen denemeden pakete: sitenin kendi kayıtlarından, çerez iznine bağlı olmadan. Her
					satır, o dönemde çözülen denemelerin sonradan nereye vardığını gösterir. "Test" olarak
					işaretlenen talepler ve onların deneme sonuçları sayılmaz.
				</p>
			</div>
			<nav aria-label="Dönem" className="flex flex-wrap gap-2">
				{(Object.keys(PERIODS) as Period[]).map((key) => (
					<Link
						key={key}
						href={`/admin/marketing/huni?donem=${key}`}
						aria-current={key === period ? "page" : undefined}
						className={cn(
							"rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
							key === period
								? "border-primary bg-primary/10 text-primary"
								: "bg-card text-muted-foreground hover:text-foreground",
						)}
					>
						{PERIOD_LABELS[key]}
					</Link>
				))}
			</nav>

			{total.deneme === 0 ? (
				<p className={cn(CARD, "text-muted-foreground py-12 text-center")}>
					Bu dönemde çözülen deneme yok.
				</p>
			) : (
				<>
					<section className={CARD}>
						<SectionTitle
							title="Huni"
							note={`${PERIOD_LABELS[period]} içinde çözülen ${number(total.deneme)} deneme.`}
						/>
						<FunnelBars total={total} />
					</section>

					<div className="grid gap-4 sm:grid-cols-3">
						<Tile
							label="Deneme → rapor talebi"
							value={percent(total.talep, total.deneme)}
							detail={`${number(total.talep)} talep / ${number(total.deneme)} deneme`}
						/>
						<Tile
							label="Raporunu açanlar"
							value={percent(total.acildi, total.talep)}
							detail={`${number(total.acildi)} / ${number(total.talep)} talep raporu en az bir kez açtı`}
						/>
						<Tile
							label="Pazarlama izni verenler"
							value={percent(total.izin, total.talep)}
							detail={`${number(total.izin)} / ${number(total.talep)} talep, dersler için aranmaya izin verdi`}
						/>
					</div>

					<section className={CARD}>
						<SectionTitle
							title="Kaynağa göre"
							note="Ziyaretçinin siteye ilk geldiği yer: bağlantıdaki utm_source, yoksa geldiği site."
						/>
						<GroupTable nameHeader="Kaynak" rows={data.sources} calls empty="Kayıt yok." />
					</section>

					<section className={CARD}>
						<SectionTitle
							title="Kampanyaya göre"
							note="Bağlantısında utm_campaign olan ziyaretler."
						/>
						<GroupTable
							nameHeader="Kampanya"
							rows={data.campaigns}
							calls
							empty="Bu dönemde utm_campaign taşıyan bağlantıdan gelen yok. Paylaştığınız bağlantılara ?utm_source=instagram&utm_campaign=kampanya-adi ekleyince burada görünür."
						/>
					</section>

					<section className={CARD}>
						<SectionTitle
							title="Denemeye göre"
							note="Hangi deneme çözülüyor, hangisi rapor talebine dönüyor."
						/>
						<GroupTable nameHeader="Deneme" rows={data.exams} empty="Kayıt yok." />
					</section>
				</>
			)}

			<section className={CARD}>
				<SectionTitle
					title="Haftalık gidiş"
					note="Son 12 hafta, seçili dönemden bağımsız. Haftalar pazartesi başlar."
				/>
				<div className="grid gap-8 lg:grid-cols-2">
					<WeeklyColumns
						title="Çözülen deneme"
						unit="deneme"
						weeks={data.weeks.map((week) => ({ start: week.start, value: week.deneme }))}
					/>
					<WeeklyColumns
						title="Rapor talebi"
						unit="rapor talebi"
						weeks={data.weeks.map((week) => ({ start: week.start, value: week.talep }))}
					/>
				</div>
				<details className="mt-6">
					<summary className="text-primary cursor-pointer text-sm font-semibold">
						Tablo olarak göster
					</summary>
					<div className="mt-3 overflow-x-auto rounded-xl border">
						<table className="w-full text-[0.9rem]">
							<thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wider uppercase">
								<tr>
									<th className={TH}>Hafta başı</th>
									<th className={cn(TH, "text-right")}>Deneme</th>
									<th className={cn(TH, "text-right")}>Rapor talebi</th>
									<th className={cn(TH, "text-right")}>Rapor oranı</th>
								</tr>
							</thead>
							<tbody className="divide-y">
								{data.weeks.map((week) => (
									<tr key={week.start}>
										<td className="px-4 py-2.5">{weekLabel(week.start)}</td>
										<td className={cn(TD, "text-right")}>{number(week.deneme)}</td>
										<td className={cn(TD, "text-right")}>{number(week.talep)}</td>
										<td className={cn(TD, "text-right")}>{percent(week.talep, week.deneme)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</details>
			</section>
		</div>
	);
}
