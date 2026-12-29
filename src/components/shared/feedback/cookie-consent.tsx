"use client";

import { ChartColumn, ChevronDown, CirclePlay, Lock, Megaphone, X } from "lucide-react";
import { AnimatePresence, m, type Variants } from "motion/react";
import Link from "next/link";
import {
	type ComponentType,
	type CSSProperties,
	type ReactNode,
	useEffect,
	useEffectEvent,
	useId,
	useRef,
	useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
	CEREZ_SCRIPT,
	erkenCerezSecimi,
	onOpenCerezTercihleri,
	PAZARLAMA_CEREZLERI_VAR,
	saveCerezTercihi,
	useCerezTercihi,
} from "@/lib/consent";
import { EASE_IN, EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Kayit = { ad: string; amac: string; sure: string; taraf: string };

/** Everything this site keeps in the browser. Update it when a key is added or removed. */
const ZORUNLU: Kayit[] = [
	{
		ad: "auth-storage",
		amac: "Giriş yaptığında oturumunu açık tutar.",
		sure: "Çıkış yapana kadar",
		taraf: "KetaLearn",
	},
	{
		ad: "keta-theme",
		amac: "Açık ya da koyu tema seçimini hatırlar.",
		sure: "Sen değiştirene kadar",
		taraf: "KetaLearn",
	},
	{
		ad: "keta-cerez-tercihi, keta-hesap-onayi",
		amac: "Bu çerez seçimini ve hesap metinlerini onayladığını hatırlar.",
		sure: "12 ay",
		taraf: "KetaLearn",
	},
	{
		ad: "keta_deneme_raporlari",
		amac: "Bu cihazda açtığın deneme raporlarını listeler.",
		sure: "Sen silene kadar",
		taraf: "KetaLearn",
	},
	{
		ad: "keta-onboarding",
		amac: "Kayıtta seçtiğin sınıfı ve hedefi Google girişinden dönene kadar tutar.",
		sure: "Kayıt bitene kadar",
		taraf: "KetaLearn",
	},
	{
		ad: "keta-deneme-*, auth_redirect, keta-grade-prompt-dismissed",
		amac: "Yarım kalan denemeni, siteye nereden geldiğini ve girişten sonra döneceğin sayfayı tutar.",
		sure: "Sekme kapanınca",
		taraf: "KetaLearn",
	},
];

const ANALITIK: Kayit[] = [
	{
		ad: "_ga",
		amac: "Ziyaretçileri birbirinden ayırarak kaç kişinin geldiğini sayar.",
		sure: "2 yıl",
		taraf: "Google LLC (ABD)",
	},
	{
		ad: "_ga_<kimlik>",
		amac: "Sayfa görüntülemelerinin hangi ziyarete ait olduğunu tutar.",
		sure: "2 yıl",
		taraf: "Google LLC (ABD)",
	},
];

/** Set by the Meta Pixel (lib/meta-pixel.ts), only when marketing cookies are allowed. */
const PAZARLAMA: Kayit[] = [
	{
		ad: "_fbp",
		amac: "Reklamı gören ve siteye gelen tarayıcıyı tanıyarak reklamın sonucunu ölçer.",
		sure: "3 ay",
		taraf: "Meta Platforms (İrlanda/ABD)",
	},
	{
		ad: "_fbc",
		amac: "Siteye bir Instagram ya da Facebook reklamına tıklanarak gelindiğini tutar.",
		sure: "3 ay",
		taraf: "Meta Platforms (İrlanda/ABD)",
	},
];

/** Set by YouTube's player on lesson pages (lesson-video.tsx), not by this site. */
const VIDEO: Kayit[] = [
	{
		ad: "YouTube çerezleri (ör. YSC, VISITOR_INFO1_LIVE)",
		amac: "Ders videosunu oynatır, oynatıcı ayarlarını ve güvenliğini sağlar.",
		sure: "Oturum – 6 ay",
		taraf: "Google LLC (ABD)",
	},
];

const kart: Variants = {
	hidden: { opacity: 0, y: 20, scale: 0.97 },
	show: {
		opacity: 1,
		y: 0,
		scale: 1,
		transition: { duration: 0.6, ease: EASE_OUT, delayChildren: 0.1, staggerChildren: 0.06 },
	},
	exit: { opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.2, ease: EASE_IN } },
};

const parca: Variants = {
	hidden: { opacity: 0, y: 10 },
	show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

/** A round cookie with a bite out of its top right corner. */
const KURABIYE_YOLU =
	"M27 5 C14 3 4 13 4 25 C4 36 13 44 24 44 C35 44 44 35 43 23 C39 24 36 22 35 18 C30 18 26 12 27 5 Z";
/** Its chocolate chips: x, y, radius. */
const PARCALAR = [
	[17, 17, 2.8],
	[15, 30, 2.4],
	[25, 26, 3],
	[29, 36, 2.4],
] as const;

/** Goes in <head>: see `CEREZ_SCRIPT`. */
export function CerezScript() {
	return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: CEREZ_SCRIPT }} />;
}

/**
 * Cookie notice and preferences (KVKK cookie guide: analytics and marketing off until allowed).
 *
 * A small card in the bottom left corner that stays, page after page, until the visitor chooses.
 * It says first that refusing costs nothing: a parent read the longer text as something they had
 * to accept. Names, transfers abroad and the list of cookies are one tap away in "Tercihler".
 *
 * The notice is in the page's HTML, so it shows without waiting for the scripts. Its entrance is
 * plain CSS for the same reason.
 */
export function CookieConsent() {
	const tercih = useCerezTercihi();
	const [reopened, setReopened] = useState(false);
	const [showPrefs, setShowPrefs] = useState(false);
	const [analitik, setAnalitik] = useState(false);
	const [pazarlama, setPazarlama] = useState(false);
	const titleRef = useRef<HTMLHeadingElement>(null);
	const returnFocus = useRef<HTMLElement | null>(null);
	const titleId = useId();
	const panelId = useId();

	// Footer link: open straight into the preferences, with the current choice.
	useEffect(
		() =>
			onOpenCerezTercihleri(() => {
				returnFocus.current = document.activeElement as HTMLElement | null;
				setReopened(true);
				setShowPrefs(true);
			}),
		[],
	);

	useEffect(() => {
		if (!showPrefs) return;
		setAnalitik(tercih?.analitik ?? false);
		setPazarlama(tercih?.pazarlama ?? false);
	}, [showPrefs, tercih]);

	useEffect(() => {
		if (reopened) titleRef.current?.focus();
	}, [reopened]);

	// Not known yet: on the server and during hydration, where `cerez-ilk` hides it if needed.
	const bilinmiyor = tercih === undefined;
	const visible = !tercih || reopened;
	const canClose = Boolean(tercih);

	const close = () => {
		setReopened(false);
		setShowPrefs(false);
		returnFocus.current?.focus();
		returnFocus.current = null;
	};

	const save = (analitikIzni: boolean, pazarlamaIzni: boolean) => {
		close();
		saveCerezTercihi(analitikIzni, pazarlamaIzni);
	};

	// A button tapped before the scripts had loaded.
	const erken = useEffectEvent(() => {
		const secim = erkenCerezSecimi();
		if (secim === "tercihler") setShowPrefs(true);
		else if (secim) save(secim === "kabul", secim === "kabul");
	});
	useEffect(() => erken(), []);

	useEffect(() => {
		if (!visible || !canClose) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") close();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	return (
		<AnimatePresence>
			{visible && (
				<m.section
					key="cerez"
					aria-labelledby={titleId}
					variants={kart}
					initial={bilinmiyor ? false : "hidden"}
					animate="show"
					exit="exit"
					data-nosnippet
					style={{ "--card": 3 } as CSSProperties}
					className={cn(
						"group card-pen bg-card fixed bottom-3 left-3 z-[60] rounded-2xl border shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)] transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:bottom-5 sm:left-5",
						showPrefs ? "w-[min(27rem,calc(100vw-1.5rem))]" : "w-[min(19.5rem,calc(100vw-1.5rem))]",
						bilinmiyor && "cerez-ilk",
						!reopened && "motion-safe:animate-[cerez-in_0.6s_cubic-bezier(0.16,1,0.3,1)]",
					)}
				>
					<div className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-[inherit] p-4">
						<m.div variants={parca} className="flex items-start gap-3">
							<Kurabiye />
							<div className="min-w-0 flex-1">
								<h2
									id={titleId}
									ref={titleRef}
									tabIndex={-1}
									className="font-display text-[0.95rem] leading-snug font-bold tracking-[-0.02em] outline-none"
								>
									{showPrefs ? "Çerez tercihleri" : "Çerezlere izin verir misin?"}
								</h2>
								<p className="text-muted-foreground mt-1 text-[0.8rem] leading-snug">
									Siteyi kaç kişinin kullandığını
									{PAZARLAMA_CEREZLERI_VAR && " ve reklamlarımızın sonucunu"} görmemizi sağlar.
									İstemezsen reddet, site aynı çalışır.{" "}
									<Link
										href="/gizlilik-politikasi"
										className="accent-link text-primary inline-block"
									>
										Gizlilik
									</Link>
								</p>
							</div>
							{canClose && (
								<Button
									type="button"
									variant="ghost"
									size="icon"
									onClick={close}
									aria-label="Kapat"
									className="-mt-2 -mr-2 size-9"
								>
									<X />
								</Button>
							)}
						</m.div>

						<div
							id={panelId}
							inert={!showPrefs}
							className={cn(
								"grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
								showPrefs ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
							)}
						>
							<div className="min-h-0 overflow-hidden">
								{showPrefs && (
									<div className="mt-4 flex flex-col gap-2">
										<Kategori
											icon={Lock}
											baslik="Zorunlu"
											aciklama="Girişini, temanı ve deneme ilerlemeni hatırlar."
											ayrinti="Sitenin çalışması için gerekir, bu yüzden kapatılamaz. Yalnızca KetaLearn kullanır."
											kayitlar={ZORUNLU}
											kontrol={
												<span className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap">
													Her zaman açık
												</span>
											}
										/>
										<Kategori
											icon={ChartColumn}
											baslik="Analitik"
											aciklama="Kaç kişinin geldiğini ve sayfaların hızını ölçer."
											ayrinti="Hangi sayfaların ve denemelerin kullanıldığını sayar, sayfaların ne kadar hızlı açıldığını ölçer. Google Analytics 4, Google Tag Manager ve çerez kullanmayan Vercel Web Analytics ile Vercel Speed Insights kullanılır; veriler Google'ın ve Vercel'in yurt dışındaki sunucularına gider. Reklam için kullanılmaz."
											kayitlar={ANALITIK}
											kontrol={
												<Anahtar
													checked={analitik}
													onChange={setAnalitik}
													label="Analitik çerezler"
												/>
											}
										/>
										{PAZARLAMA_CEREZLERI_VAR && (
											<Kategori
												icon={Megaphone}
												baslik="Pazarlama"
												aciklama="Instagram ve Facebook reklamlarımızın sonucunu ölçer."
												ayrinti="Instagram ve Facebook reklamlarımızdan gelenlerin deneme çözüp çözmediğini, rapor için numara bırakıp bırakmadığını ya da öğretmene yazıp yazmadığını Meta Pixel ile ölçer; reklamlarımızı buna göre gösteririz. Ad, telefon ya da e-posta gönderilmez. Veriler Meta'nın yurt dışındaki sunucularına gider."
												kayitlar={PAZARLAMA}
												kontrol={
													<Anahtar
														checked={pazarlama}
														onChange={setPazarlama}
														label="Pazarlama çerezleri"
													/>
												}
											/>
										)}
										<Kategori
											icon={CirclePlay}
											baslik="Ders videoları"
											aciklama="Ders videolarını YouTube oynatır ve kendi çerezlerini kullanır."
											ayrinti="Bir ders sayfası açıldığında video YouTube oynatıcısıyla yüklenir ve YouTube (Google) kendi çerezlerini kullanır; veriler yurt dışındaki sunuculara gider. Video olmadan ders izlenemediği için ayrı bir seçeneği yok."
											kayitlar={VIDEO}
											kontrol={
												<span className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap">
													Ders açılınca
												</span>
											}
										/>
										<p className="text-muted-foreground px-1 text-xs leading-snug">
											Seçimini sayfanın altındaki “Çerez tercihleri” bağlantısından istediğin zaman
											değiştirebilirsin.
										</p>
									</div>
								)}
							</div>
						</div>

						<m.div variants={parca} className="mt-3 grid grid-cols-3 gap-2">
							<Button
								type="button"
								variant="outline"
								className="h-10 px-2 text-[0.8rem]"
								data-cerez-secim="reddet"
								onClick={() => save(false, false)}
							>
								Reddet
							</Button>
							{showPrefs ? (
								<Button
									type="button"
									variant="outline"
									className="h-10 px-2 text-[0.8rem]"
									onClick={() => save(analitik, pazarlama)}
								>
									Kaydet
								</Button>
							) : (
								<Button
									type="button"
									variant="outline"
									className="h-10 px-2 text-[0.8rem]"
									aria-expanded={false}
									aria-controls={panelId}
									data-cerez-secim="tercihler"
									onClick={() => setShowPrefs(true)}
								>
									Tercihler
								</Button>
							)}
							<Button
								type="button"
								variant="outline"
								className="h-10 px-2 text-[0.8rem]"
								data-cerez-secim="kabul"
								onClick={() => save(true, true)}
							>
								Kabul et
							</Button>
						</m.div>
					</div>
				</m.section>
			)}
		</AnimatePresence>
	);
}

/** A cookie drawn in pen like the home page's doodles; it wiggles when the card is pointed at. */
function Kurabiye() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 48 48"
			fill="none"
			strokeWidth="3.5"
			strokeLinecap="round"
			strokeLinejoin="round"
			className="wiggle size-10 shrink-0 overflow-visible text-[#fbbf24]"
		>
			<path
				d={KURABIYE_YOLU}
				className="pop-in fill-accent/20 origin-center [transform-box:fill-box]"
			/>
			<path
				d={KURABIYE_YOLU}
				pathLength="1"
				stroke="currentColor"
				className="pen-draw"
				style={{ "--pen-delay": "0.3s", "--pen-time": "0.8s" } as CSSProperties}
			/>
			{PARCALAR.map(([cx, cy, r], index) => (
				<circle
					key={cx}
					cx={cx}
					cy={cy}
					r={r}
					className="pop-in fill-primary origin-center [transform-box:fill-box]"
					style={{ "--sira": 14 + index * 2 } as CSSProperties}
				/>
			))}
		</svg>
	);
}

function Kategori({
	icon: Icon,
	baslik,
	aciklama,
	ayrinti,
	kayitlar,
	kontrol,
}: Readonly<{
	icon: ComponentType<{ className?: string }>;
	baslik: string;
	aciklama: string;
	/** The full account, with who gets the data and where it goes; opens with the list. */
	ayrinti: string;
	kayitlar: Kayit[];
	kontrol: ReactNode;
}>) {
	return (
		<div className="bg-background/60 rounded-xl border p-3">
			<div className="flex items-start gap-3">
				<Icon className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<div className="min-w-0 flex-1">
					<p className="text-sm font-semibold">{baslik}</p>
					<p className="text-muted-foreground mt-0.5 text-xs leading-snug">{aciklama}</p>
				</div>
				{kontrol}
			</div>
			<details className="group/ayrinti mt-2">
				<summary className="text-primary flex cursor-pointer list-none items-center gap-1 text-xs font-semibold [&::-webkit-details-marker]:hidden">
					<ChevronDown
						className="size-3.5 transition-transform duration-300 group-open/ayrinti:rotate-180"
						aria-hidden="true"
					/>
					Ayrıntılar
				</summary>
				<p className="text-muted-foreground mt-2 text-xs leading-relaxed">{ayrinti}</p>
				<ul className="mt-3 flex flex-col gap-2">
					{kayitlar.map((kayit) => (
						<li key={kayit.ad} className="bg-card rounded-xl border px-3 py-2.5 text-xs">
							<p className="font-mono font-medium break-all">{kayit.ad}</p>
							<p className="text-muted-foreground mt-1 leading-relaxed">{kayit.amac}</p>
							<p className="text-muted-foreground mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
								<span>Süre: {kayit.sure}</span>
								<span>Sağlayıcı: {kayit.taraf}</span>
							</p>
						</li>
					))}
				</ul>
			</details>
		</div>
	);
}

function Anahtar({
	checked,
	onChange,
	label,
}: Readonly<{ checked: boolean; onChange: (value: boolean) => void; label: string }>) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			aria-label={label}
			onClick={() => onChange(!checked)}
			className={cn(
				"focus-visible:ring-ring/40 relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-300 outline-none focus-visible:ring-[3px]",
				checked ? "bg-primary border-primary" : "bg-muted",
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"bg-background size-5 rounded-full shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
					checked ? "translate-x-6" : "translate-x-1",
				)}
			/>
		</button>
	);
}
