import {
	ArrowRight,
	CheckCircle2,
	type LucideIcon,
	Mail,
	Minus,
	PhoneCall,
	Plus,
	TrendingDown,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pendingCounts } from "@/server/admin/data";
import { db } from "@/server/db";

const TIME_ZONE = "Europe/Istanbul";
const relative = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });

function ago(value: Date | string) {
	const date = new Date(value);
	const seconds = (Date.now() - date.getTime()) / 1000;
	if (seconds < 60) return "az önce";
	if (seconds < 3600) return relative.format(-Math.floor(seconds / 60), "minute");
	if (seconds < 86400) return relative.format(-Math.floor(seconds / 3600), "hour");
	if (seconds < 30 * 86400) return relative.format(-Math.floor(seconds / 86400), "day");
	return date.toLocaleDateString("tr-TR", { timeZone: TIME_ZONE, day: "numeric", month: "short" });
}

const netOf = (value: unknown) =>
	value == null
		? null
		: `${Number(value).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} net`;

type Tone = "attention" | "positive" | "neutral";

const STATUS: Record<string, [label: string, tone: Tone]> = {
	Aranacak: ["Aranacak", "attention"],
	Arandi: ["Arandı", "neutral"],
	Ulasilamadi: ["Ulaşılamadı", "neutral"],
	Gorusme_yapildi: ["Görüşme yapıldı", "positive"],
	Paket_aldi: ["Paket aldı", "positive"],
	Uygun_degil: ["Uygun değil", "neutral"],
	Yeni: ["Yeni", "attention"],
	Yanitlandi: ["Yanıtlandı", "positive"],
	Kapatildi: ["Kapatıldı", "neutral"],
};

const TONE: Record<Tone, string> = {
	attention: "border-accent/50 bg-accent/15 text-amber-800 dark:text-accent",
	positive: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
	neutral: "bg-muted text-muted-foreground",
};

function StatusPill({ status }: Readonly<{ status: string | null }>) {
	const [label, tone] = STATUS[status ?? ""] ?? [status ?? "—", "neutral"];
	return (
		<span
			className={cn(
				"rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
				TONE[tone],
			)}
		>
			{label}
		</span>
	);
}

function SectionTitle({ children }: Readonly<{ children: React.ReactNode }>) {
	return <h2 className="font-display text-lg font-semibold">{children}</h2>;
}

/** Something the teacher has to act on: amber while anything waits, calm when nothing does. */
function TodoCard({
	href,
	icon: Icon,
	count,
	label,
	hint,
}: Readonly<{ href: string; icon: LucideIcon; count: number; label: string; hint: string }>) {
	const waiting = count > 0;
	return (
		<Link
			href={href}
			className={cn(
				"group flex items-center gap-4 rounded-2xl border p-5 transition-colors",
				waiting
					? "border-accent/60 bg-accent/10 hover:bg-accent/15"
					: "bg-card hover:border-primary/60",
			)}
		>
			<span
				className={cn(
					"flex size-12 shrink-0 items-center justify-center rounded-xl",
					waiting ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground",
				)}
			>
				{waiting ? <Icon className="size-5" /> : <CheckCircle2 className="size-5" />}
			</span>
			<span className="min-w-0 flex-1">
				<span className="flex items-baseline gap-2">
					<span className="text-3xl leading-none font-semibold tabular-nums">{count}</span>
					<span className="font-medium">{label}</span>
				</span>
				<span className="text-muted-foreground mt-1 block text-sm">
					{waiting ? hint : "Bekleyen yok, hepsi tamam."}
				</span>
			</span>
			<ArrowRight className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-1" />
		</Link>
	);
}

function Trend({ now, before }: Readonly<{ now: number; before: number }>) {
	const diff = now - before;
	const Icon = diff > 0 ? TrendingUp : diff < 0 ? TrendingDown : Minus;
	return (
		<span
			className={cn(
				"flex items-center gap-1.5 text-sm",
				diff > 0
					? "text-emerald-700 dark:text-emerald-400"
					: diff < 0
						? "text-destructive"
						: "text-muted-foreground",
			)}
		>
			<Icon className="size-4" aria-hidden="true" />
			{diff === 0
				? "Önceki haftayla aynı"
				: `Önceki haftaya göre ${diff > 0 ? "+" : "−"}${Math.abs(diff)}`}
		</span>
	);
}

function WeekCard({
	href,
	label,
	now,
	before,
	total,
}: Readonly<{ href: string; label: string; now: number; before: number; total: number }>) {
	return (
		<Link
			href={href}
			className="bg-card hover:border-primary/60 flex flex-col gap-2 rounded-2xl border p-5 transition-colors"
		>
			<span className="text-muted-foreground text-sm font-medium">{label}</span>
			<span className="text-3xl leading-none font-semibold tabular-nums">{now}</span>
			<Trend now={now} before={before} />
			<span className="text-muted-foreground border-t pt-2 text-sm">
				Toplam <span className="text-foreground font-semibold tabular-nums">{total}</span>
			</span>
		</Link>
	);
}

type Row = { id: number; title: string; detail: string; status?: string | null; at: Date };

function RecentList({
	title,
	href,
	typeKey,
	rows,
}: Readonly<{ title: string; href: string; typeKey: string; rows: Row[] }>) {
	return (
		<section className="bg-card overflow-hidden rounded-2xl border">
			<div className="flex items-center justify-between gap-3 border-b px-5 py-4">
				<SectionTitle>{title}</SectionTitle>
				<Link href={href} className="text-primary text-sm font-semibold hover:underline">
					Tümü →
				</Link>
			</div>
			{rows.length ? (
				<ul className="divide-y">
					{rows.map((row) => (
						<li key={row.id}>
							<Link
								href={`/admin/${typeKey}/${row.id}`}
								className="hover:bg-muted/60 flex items-center gap-3 px-5 py-3 transition-colors"
							>
								<span className="min-w-0 flex-1">
									<span className="block truncate font-medium">{row.title}</span>
									<span className="text-muted-foreground block truncate text-sm">{row.detail}</span>
								</span>
								<span className="flex shrink-0 flex-col items-end gap-1">
									{row.status !== undefined && <StatusPill status={row.status} />}
									<span className="text-muted-foreground text-xs whitespace-nowrap">
										{ago(row.at)}
									</span>
								</span>
							</Link>
						</li>
					))}
				</ul>
			) : (
				<p className="text-muted-foreground px-5 py-8 text-center text-sm">Henüz kayıt yok.</p>
			)}
		</section>
	);
}

const CONTENT = [
	{ key: "course", label: "Kurslar", create: "Yeni kurs" },
	{ key: "lesson", label: "Dersler", create: "Yeni ders" },
	{ key: "deneme", label: "Deneme sınavları", create: "Yeni deneme" },
	{ key: "quiz", label: "Quizler", create: "Yeni quiz" },
	{ key: "blog", label: "Blog yazıları", create: "Yeni yazı" },
] as const;

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

export default async function AdminHome() {
	const sql = db();
	const [pending, weeks, content, [{ dosya }], requests, messages, results, members] =
		await Promise.all([
			pendingCounts(),
			sql`select 'uye' as key, (select count(*)::int from users) as toplam,
					count(*) filter (where created_at > now() - interval '7 days')::int as simdi,
					count(*) filter (where created_at <= now() - interval '7 days')::int as onceki
				from users where created_at > now() - interval '14 days'
				union all select 'sonuc', (select count(*)::int from sinav_sonuclari),
					count(*) filter (where created_at > now() - interval '7 days')::int,
					count(*) filter (where created_at <= now() - interval '7 days')::int
				from sinav_sonuclari where created_at > now() - interval '14 days'
				union all select 'talep', (select count(*)::int from rapor_talepleri),
					count(*) filter (where created_at > now() - interval '7 days')::int,
					count(*) filter (where created_at <= now() - interval '7 days')::int
				from rapor_talepleri where created_at > now() - interval '14 days'
				union all select 'mesaj', (select count(*)::int from iletisim_mesajlari),
					count(*) filter (where created_at > now() - interval '7 days')::int,
					count(*) filter (where created_at <= now() - interval '7 days')::int
				from iletisim_mesajlari where created_at > now() - interval '14 days'`,
			sql`select 'course' as key, count(published_at)::int as yayinda, (count(*) - count(published_at))::int as taslak from courses
				union all select 'lesson', count(published_at)::int, (count(*) - count(published_at))::int from lessons
				union all select 'deneme', count(published_at)::int, (count(*) - count(published_at))::int from denemeler
				union all select 'quiz', count(published_at)::int, (count(*) - count(published_at))::int from quizzes
				union all select 'blog', count(published_at)::int, (count(*) - count(published_at))::int from blogs`,
			sql`select count(*)::int as dosya from files`,
			sql`select id, ad_soyad, telefon, durum, deneme_baslik, net, created_at from rapor_talepleri
				order by (durum = 'Aranacak') desc, created_at desc limit 6`,
			sql`select id, ad_soyad, konu, durum, created_at from iletisim_mesajlari
				order by (durum = 'Yeni') desc, created_at desc limit 6`,
			sql`select id, deneme_baslik, dogru, yanlis, bos, net, created_at from sinav_sonuclari
				order by created_at desc limit 6`,
			sql`select id, username, email, provider, created_at from users order by created_at desc limit 6`,
		]);
	const week = (key: string) => {
		const row = weeks.find((w) => w.key === key);
		return { now: row?.simdi ?? 0, before: row?.onceki ?? 0, total: row?.toplam ?? 0 };
	};
	const today = new Date().toLocaleDateString("tr-TR", {
		timeZone: TIME_ZONE,
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
	});
	return (
		<div className="space-y-10">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<p className="text-muted-foreground text-sm font-medium first-letter:uppercase">
						{today}
					</p>
					<h1 className="font-display text-3xl font-semibold tracking-tight">Genel bakış</h1>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button asChild size="sm">
						<Link href="/admin/lesson/yeni">
							<Plus /> Yeni ders
						</Link>
					</Button>
					<Button asChild size="sm" variant="outline">
						<Link href="/admin/deneme/yeni">
							<Plus /> Yeni deneme
						</Link>
					</Button>
					<Button asChild size="sm" variant="outline">
						<Link href="/admin/blog/yeni">
							<Plus /> Yeni blog yazısı
						</Link>
					</Button>
				</div>
			</header>

			<section className="space-y-4">
				<SectionTitle>Bekleyen işler</SectionTitle>
				<div className="grid gap-4 lg:grid-cols-2">
					<TodoCard
						href="/admin/rapor-talebi"
						icon={PhoneCall}
						count={pending.aranacak}
						label="aranacak rapor talebi"
						hint="Veliler raporu konuşmak için aranmayı bekliyor."
					/>
					<TodoCard
						href="/admin/iletisim-mesaji"
						icon={Mail}
						count={pending.yeniMesaj}
						label="yeni iletişim mesajı"
						hint="Henüz yanıtlanmamış mesajlar var."
					/>
				</div>
			</section>

			<section className="space-y-4">
				<SectionTitle>Son 7 gün</SectionTitle>
				<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
					<WeekCard href="/admin/user" label="Yeni üye" {...week("uye")} />
					<WeekCard href="/admin/sinav-sonucu" label="Çözülen deneme" {...week("sonuc")} />
					<WeekCard href="/admin/rapor-talebi" label="Rapor talebi" {...week("talep")} />
					<WeekCard href="/admin/iletisim-mesaji" label="İletişim mesajı" {...week("mesaj")} />
				</div>
			</section>

			<div className="grid gap-6 xl:grid-cols-2">
				<RecentList
					title="Rapor talepleri"
					href="/admin/rapor-talebi"
					typeKey="rapor-talebi"
					rows={requests.map((r) => ({
						id: r.id,
						title: r.ad_soyad ?? `#${r.id}`,
						detail: join(r.deneme_baslik, netOf(r.net), r.telefon),
						status: r.durum,
						at: r.created_at,
					}))}
				/>
				<RecentList
					title="İletişim mesajları"
					href="/admin/iletisim-mesaji"
					typeKey="iletisim-mesaji"
					rows={messages.map((m) => ({
						id: m.id,
						title: m.konu ?? `#${m.id}`,
						detail: m.ad_soyad ?? "",
						status: m.durum,
						at: m.created_at,
					}))}
				/>
				<RecentList
					title="Son çözülen denemeler"
					href="/admin/sinav-sonucu"
					typeKey="sinav-sonucu"
					rows={results.map((r) => ({
						id: r.id,
						title: r.deneme_baslik ?? `#${r.id}`,
						detail: join(
							netOf(r.net),
							`${r.dogru ?? 0} doğru`,
							`${r.yanlis ?? 0} yanlış`,
							`${r.bos ?? 0} boş`,
						),
						at: r.created_at,
					}))}
				/>
				<RecentList
					title="Yeni üyeler"
					href="/admin/user"
					typeKey="user"
					rows={members.map((u) => ({
						id: u.id,
						title: u.username ?? u.email ?? `#${u.id}`,
						detail: join(u.email, u.provider === "google" ? "Google ile" : null),
						at: u.created_at,
					}))}
				/>
			</div>

			<section className="space-y-4">
				<SectionTitle>İçerik</SectionTitle>
				<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{CONTENT.map((item) => {
						const row = content.find((c) => c.key === item.key);
						return (
							<div key={item.key} className="bg-card flex flex-col gap-3 rounded-2xl border p-5">
								<Link href={`/admin/${item.key}`} className="group flex flex-col gap-2">
									<span className="text-muted-foreground text-sm font-medium group-hover:underline">
										{item.label}
									</span>
									<span className="flex items-baseline gap-2">
										<span className="text-3xl leading-none font-semibold tabular-nums">
											{row?.yayinda ?? 0}
										</span>
										<span className="text-sm">yayında</span>
										{row?.taslak ? (
											<span className="text-muted-foreground text-sm">· {row.taslak} taslak</span>
										) : null}
									</span>
								</Link>
								<Link
									href={`/admin/${item.key}/yeni`}
									className="text-primary flex items-center gap-1 border-t pt-3 text-sm font-semibold hover:underline"
								>
									<Plus className="size-4" aria-hidden="true" /> {item.create}
								</Link>
							</div>
						);
					})}
					<div className="bg-card flex flex-col gap-3 rounded-2xl border p-5">
						<Link href="/admin/dosyalar" className="group flex flex-col gap-2">
							<span className="text-muted-foreground text-sm font-medium group-hover:underline">
								Dosyalar
							</span>
							<span className="flex items-baseline gap-2">
								<span className="text-3xl leading-none font-semibold tabular-nums">{dosya}</span>
								<span className="text-sm">yüklü dosya</span>
							</span>
						</Link>
						<Link
							href="/admin/dosyalar"
							className="text-primary flex items-center gap-1 border-t pt-3 text-sm font-semibold hover:underline"
						>
							<Plus className="size-4" aria-hidden="true" /> Dosya yükle
						</Link>
					</div>
				</div>
			</section>
		</div>
	);
}
