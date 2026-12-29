"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { sourceName, utmValue } from "@/lib/traffic-source";
import { cn } from "@/lib/utils";

type Destination = { path: string; label: string };

const SOURCES = [
	"instagram",
	"whatsapp",
	"youtube",
	"tiktok",
	"facebook",
	"google",
	"telegram",
	"eposta",
];

/** Values Google Analytics also recognises, so its channel report agrees with the funnel. */
const MEDIUMS = [
	{ value: "social", label: "Paylaşım (ücretsiz)" },
	{ value: "paid_social", label: "Sosyal medya reklamı" },
	{ value: "cpc", label: "Arama reklamı (Google Ads)" },
	{ value: "email", label: "E-posta" },
	{ value: "referral", label: "Başka site / iş birliği" },
	{ value: "qr", label: "QR kod / basılı" },
];

const FORMATS = ["hikaye", "reels", "gonderi", "profil-linki", "grup-mesaji"];

const INPUT =
	"bg-background border-input placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/20 w-full rounded-xl border px-3.5 py-2.5 text-[0.95rem] transition-colors outline-none focus-visible:ring-2";

const CUSTOM = "__custom";

function Field({
	label,
	hint,
	children,
}: Readonly<{ label: string; hint?: string; children: React.ReactNode }>) {
	return (
		<div className="space-y-1.5">
			<span className="block text-sm font-semibold">{label}</span>
			{children}
			{hint && <p className="text-muted-foreground text-sm">{hint}</p>}
		</div>
	);
}

function Chips({
	options,
	value,
	onPick,
}: Readonly<{ options: string[]; value: string; onPick: (value: string) => void }>) {
	return (
		<div className="flex flex-wrap gap-1.5">
			{options.map((option) => (
				<button
					key={option}
					type="button"
					onClick={() => onPick(option)}
					aria-pressed={value === option}
					className={cn(
						"rounded-full border px-3 py-1 text-sm font-medium transition-colors",
						value === option
							? "border-primary bg-primary/10 text-primary"
							: "bg-card text-muted-foreground hover:text-foreground",
					)}
				>
					{option}
				</button>
			))}
		</div>
	);
}

/** The tagged link for a target, or what is still missing. Empty utm values are left out. */
function buildLink(siteUrl: string, target: string, utm: Record<string, string>) {
	if (!target) return { link: "", problem: "Hedef sayfayı yazın." };
	if (!utm.utm_source) return { link: "", problem: "Kaynağı seçin ya da yazın." };
	if (!utm.utm_campaign) return { link: "", problem: "Kampanyaya bir ad verin." };
	try {
		// "site.com/sayfa" typed without https:// would otherwise become a path on this site.
		const bareDomain = /^[\w-]+(\.[\w-]+)+(\/|$)/.test(target) && !target.startsWith("/");
		const url = new URL(bareDomain ? `https://${target}` : target, `${siteUrl}/`);
		for (const [name, value] of Object.entries(utm)) if (value) url.searchParams.set(name, value);
		return { link: url.toString(), problem: "" };
	} catch {
		return { link: "", problem: "Hedef adres geçerli değil." };
	}
}

/**
 * Builds a link that says where its visitors come from: the site reads the utm_* values on the
 * first page of a visit, and the funnel groups exams and report requests by them.
 */
export function UtmBuilder({
	siteUrl,
	pages,
	exams,
}: Readonly<{ siteUrl: string; pages: Destination[]; exams: Destination[] }>) {
	const [path, setPath] = useState(pages[0]?.path ?? "/");
	const [custom, setCustom] = useState("");
	const [source, setSource] = useState("instagram");
	const [medium, setMedium] = useState("social");
	const [campaign, setCampaign] = useState("");
	const [content, setContent] = useState("");
	const [copied, setCopied] = useState(false);

	const target = path === CUSTOM ? custom.trim() : path;
	const utmSource = utmValue(source);
	const utmCampaign = utmValue(campaign);
	const utmContent = utmValue(content);

	const { link, problem } = buildLink(siteUrl, target, {
		utm_source: utmSource,
		utm_medium: medium,
		utm_campaign: utmCampaign,
		utm_content: utmContent,
	});

	const copy = async () => {
		await navigator.clipboard.writeText(link);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
			<div className="bg-card space-y-6 rounded-2xl border p-5 md:p-7">
				<Field
					label="1. Hedef sayfa"
					hint="Ziyaretçi bağlantıya tıklayınca açılacak sayfa. Deneme tanıtıyorsanız doğrudan o denemeyi seçin."
				>
					<select className={INPUT} value={path} onChange={(e) => setPath(e.target.value)}>
						<optgroup label="Sayfalar">
							{pages.map((page) => (
								<option key={page.path} value={page.path}>
									{page.label}
								</option>
							))}
						</optgroup>
						{exams.length > 0 && (
							<optgroup label="Deneme sınavları">
								{exams.map((exam) => (
									<option key={exam.path} value={exam.path}>
										{exam.label}
									</option>
								))}
							</optgroup>
						)}
						<option value={CUSTOM}>Başka bir adres…</option>
					</select>
					{path === CUSTOM && (
						<input
							className={INPUT}
							value={custom}
							onChange={(e) => setCustom(e.target.value)}
							placeholder="/sayfalar/… ya da tam adres"
							aria-label="Hedef adres"
						/>
					)}
				</Field>

				<Field label="2. Kaynak" hint="Bağlantıyı nerede paylaşacaksınız? (utm_source)">
					<Chips options={SOURCES} value={source} onPick={setSource} />
					<input
						className={INPUT}
						value={source}
						onChange={(e) => setSource(e.target.value)}
						placeholder="instagram"
						aria-label="Kaynak"
					/>
				</Field>

				<Field label="3. Tür" hint="Ücretsiz paylaşım mı, reklam mı? (utm_medium)">
					<select className={INPUT} value={medium} onChange={(e) => setMedium(e.target.value)}>
						{MEDIUMS.map((item) => (
							<option key={item.value} value={item.value}>
								{item.label}
							</option>
						))}
					</select>
				</Field>

				<Field
					label="4. Kampanya adı"
					hint="Bu paylaşım dalgasına verdiğiniz ad; hunide bu adla görünür. Aynı kampanyanın bütün bağlantılarında aynı adı kullanın. (utm_campaign)"
				>
					<input
						className={INPUT}
						value={campaign}
						onChange={(e) => setCampaign(e.target.value)}
						placeholder="LGS Kasım denemesi"
						aria-label="Kampanya adı"
					/>
					{campaign && utmCampaign !== campaign && (
						<p className="text-muted-foreground text-sm">
							Bağlantıda şöyle yazılır: <code>{utmCampaign || "—"}</code>
						</p>
					)}
				</Field>

				<Field
					label="5. Biçim (isteğe bağlı)"
					hint="Aynı kampanyadaki iki paylaşımı ayırmak için: hikâye mi, reels mi? (utm_content)"
				>
					<Chips
						options={FORMATS}
						value={content}
						onPick={(value) => setContent(content === value ? "" : value)}
					/>
					<input
						className={INPUT}
						value={content}
						onChange={(e) => setContent(e.target.value)}
						placeholder="hikaye"
						aria-label="Biçim"
					/>
				</Field>
			</div>

			<div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
				<div className="bg-card space-y-4 rounded-2xl border p-5">
					<h2 className="font-display text-lg font-semibold">Bağlantınız</h2>
					{link ? (
						<>
							<p className="bg-background rounded-xl border px-3.5 py-3 text-sm break-all select-all">
								{link}
							</p>
							<div className="flex flex-wrap gap-2">
								<Button type="button" size="sm" onClick={copy}>
									{copied ? <Check /> : <Copy />} {copied ? "Kopyalandı" : "Kopyala"}
								</Button>
								<Button asChild size="sm" variant="outline">
									<a href={link} target="_blank" rel="noreferrer">
										<ExternalLink /> Dene
									</a>
								</Button>
							</div>
							<dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t pt-4 text-sm">
								<dt className="text-muted-foreground">Hunide kaynak</dt>
								<dd className="font-semibold">{sourceName(utmSource)}</dd>
								<dt className="text-muted-foreground">Hunide kampanya</dt>
								<dd className="font-semibold break-all">{utmCampaign}</dd>
							</dl>
						</>
					) : (
						<p className="text-muted-foreground text-sm">{problem}</p>
					)}
				</div>
				<p className="text-muted-foreground text-sm">
					"Dene" ile açtığınız ziyaret de sayılır. Deneme çözüp numara bırakırsanız, talebi "Test"
					olarak işaretleyin.
				</p>
			</div>
		</div>
	);
}
