"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trackProgramContact, trackProgramOnKayit, whatsappUrl } from "@/lib/contact";
import { getTrafficSource } from "@/lib/deneme-tracking";
import {
	bugun,
	kayitDurumu,
	ON_KAYIT_ONAY_SURUMU,
	type OnKayitSonucu,
	onKayitYap,
	type Program,
	ProgramApiError,
	programSiniflari,
	programWhatsappMessage,
} from "@/lib/programlar";
import { getSavedReports } from "@/lib/saved-reports";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Ön kayıt for one program: no account and no payment. The team phones the parent afterwards,
 * so the phone number is always the parent's, also when the student fills in the form.
 */
export function OnKayitForm({
	program,
	telefon,
	tarih: sunucuTarihi,
}: Readonly<{ program: Program; telefon: string | null; tarih: string }>) {
	const siniflar = programSiniflari(program);
	const jwt = useAuthStore((state) => state.jwt);
	const uyeSinifi = useAuthStore((state) => state.user?.sinif ?? null);

	const [ogrenciAdSoyad, setOgrenciAdSoyad] = useState("");
	const [sinif, setSinif] = useState<number | null>(siniflar.length === 1 ? siniflar[0] : null);
	const [veliAdSoyad, setVeliAdSoyad] = useState("");
	const [veliTelefonu, setVeliTelefonu] = useState("");
	const [mesaj, setMesaj] = useState("");
	const [kvkkOnayi, setKvkkOnayi] = useState(false);
	const [aramaOnayi, setAramaOnayi] = useState(false);
	const [website, setWebsite] = useState("");
	const [sending, setSending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sonuc, setSonuc] = useState<OnKayitSonucu | null>(null);
	// The page is cached for a few minutes; the visitor's own date decides whether it is open.
	const [tarih, setTarih] = useState(sunucuTarihi);

	useEffect(() => setTarih(bugun()), []);

	// A member's own grade, when the program is open to it and nothing is picked yet.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only the member's grade matters
	useEffect(() => {
		if (uyeSinifi && siniflar.includes(uyeSinifi)) setSinif((secili) => secili ?? uyeSinifi);
	}, [uyeSinifi]);

	const whatsapp = whatsappUrl(telefon, programWhatsappMessage(program));
	const soruSor = whatsapp && (
		<a
			href={whatsapp}
			target="_blank"
			rel="noopener noreferrer"
			onClick={() => trackProgramContact(program.ad)}
			className={cn(buttonVariants({ variant: "outline" }), "w-full")}
		>
			<WhatsAppIcon className="size-5" />
			Soru sor
		</a>
	);

	const durum = kayitDurumu(program, tarih);
	if (durum !== "acik") {
		return (
			<div className="bg-card space-y-4 rounded-2xl border p-6 sm:p-7">
				<p className="font-display text-xl font-bold">
					{durum === "bitti" ? "Bu kamp sona erdi." : "Bu kampın kayıt süresi doldu."}
				</p>
				<p className="text-muted-foreground text-sm leading-relaxed">
					Açık olan diğer programlara bakabilir ya da bir sonraki kamp için bize yazabilirsiniz.
				</p>
				<Link href="/programlar" className={cn(buttonVariants(), "w-full")}>
					Açık programları gör
				</Link>
				{soruSor}
			</div>
		);
	}

	if (sonuc) {
		return (
			<output className="bg-accent/15 border-primary/20 block rounded-2xl border p-6 sm:p-7">
				<CheckCircle2 className="text-primary mb-3 size-8" aria-hidden="true" />
				<p className="font-display text-xl font-bold">Ön kaydınız alındı.</p>
				<p className="text-foreground mt-2 leading-relaxed">
					Bir iş günü içinde {sonuc.telefon} numarasını arayıp grubu, gün ve saatleri ve ödemeyi
					birlikte netleştireceğiz.
				</p>
				{sonuc.denemeEklendi ? (
					<p className="text-muted-foreground mt-3 text-sm leading-relaxed">
						Deneme sonucunuz ön kaydınıza eklendi; size en uygun grubu ona göre önereceğiz.
					</p>
				) : (
					<>
						<p className="text-muted-foreground mt-3 text-sm leading-relaxed">
							Beklerken ücretsiz denemeyi çözerseniz, rapora bakarak size en uygun grubu öneririz.
						</p>
						<Link
							href="/deneme-sinavlari"
							className={cn(buttonVariants({ variant: "glow" }), "mt-4 w-full")}
						>
							Ücretsiz denemeyi çöz
						</Link>
					</>
				)}
			</output>
		);
	}

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (sinif === null) {
			setError("Öğrencinin sınıfını seçin.");
			return;
		}
		setSending(true);
		setError(null);
		try {
			const yanit = await onKayitYap(
				program.slug,
				{
					ogrenciAdSoyad,
					sinif,
					veliAdSoyad,
					telefon: veliTelefonu,
					mesaj,
					kvkkOnayi,
					aramaOnayi,
					onaySurumu: ON_KAYIT_ONAY_SURUMU,
					raporAnahtari: getSavedReports()[0]?.raporKey,
					kaynak: getTrafficSource().kaynak,
					website,
				},
				jwt,
			);
			trackProgramOnKayit(program.ad);
			setSonuc(yanit);
		} catch (e) {
			setError(
				e instanceof ProgramApiError ? e.message : "Bağlantı sorunu, lütfen tekrar deneyin.",
			);
		} finally {
			setSending(false);
		}
	};

	return (
		<form onSubmit={submit} className="bg-card space-y-4 rounded-2xl border p-6 sm:p-7">
			<div>
				<label htmlFor="on-kayit-ogrenci" className="mb-2 block text-sm font-semibold">
					Öğrencinin adı soyadı
				</label>
				<Input
					id="on-kayit-ogrenci"
					placeholder="Ad soyad"
					required
					maxLength={100}
					autoComplete="off"
					value={ogrenciAdSoyad}
					onChange={(e) => setOgrenciAdSoyad(e.target.value)}
				/>
			</div>

			{siniflar.length > 1 ? (
				<fieldset>
					<legend className="mb-2 block text-sm font-semibold">Öğrencinin sınıfı</legend>
					<div className="flex flex-wrap gap-2">
						{siniflar.map((n) => (
							<label
								key={n}
								className={cn(
									"has-[:focus-visible]:ring-ring cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2",
									sinif === n
										? "bg-primary text-primary-foreground border-primary"
										: "bg-background hover:border-primary/60",
								)}
							>
								<input
									type="radio"
									name="sinif"
									value={n}
									required
									checked={sinif === n}
									onChange={() => setSinif(n)}
									className="sr-only"
								/>
								{n}. sınıf
							</label>
						))}
					</div>
				</fieldset>
			) : (
				<p className="text-sm">
					<span className="font-semibold">Sınıf:</span> {siniflar[0]}. sınıf
				</p>
			)}

			<div>
				<label htmlFor="on-kayit-veli" className="mb-2 block text-sm font-semibold">
					Velinin adı soyadı
				</label>
				<Input
					id="on-kayit-veli"
					placeholder="Ad soyad"
					required
					maxLength={100}
					autoComplete="name"
					value={veliAdSoyad}
					onChange={(e) => setVeliAdSoyad(e.target.value)}
				/>
			</div>
			<div>
				<label htmlFor="on-kayit-telefon" className="mb-2 block text-sm font-semibold">
					Velinin cep telefonu
				</label>
				<Input
					id="on-kayit-telefon"
					placeholder="05xx xxx xx xx"
					type="tel"
					inputMode="tel"
					autoComplete="tel"
					required
					aria-describedby="on-kayit-telefon-aciklama"
					value={veliTelefonu}
					onChange={(e) => setVeliTelefonu(e.target.value)}
				/>
				<p id="on-kayit-telefon-aciklama" className="text-muted-foreground mt-1.5 text-xs">
					Ön kaydı tamamlamak için bu numarayı arayacağız. Öğrenciysen formu velinle birlikte
					doldur.
				</p>
			</div>
			<div>
				<label htmlFor="on-kayit-mesaj" className="mb-2 block text-sm font-semibold">
					Eklemek istedikleriniz{" "}
					<span className="text-muted-foreground font-normal">(isteğe bağlı)</span>
				</label>
				<Textarea
					id="on-kayit-mesaj"
					placeholder="Uygun gün ve saatler, sormak istedikleriniz"
					rows={3}
					maxLength={500}
					aria-describedby="on-kayit-mesaj-aciklama"
					value={mesaj}
					onChange={(e) => setMesaj(e.target.value)}
				/>
				<p id="on-kayit-mesaj-aciklama" className="text-muted-foreground mt-1.5 text-xs">
					Sağlık durumu gibi özel bilgileri buraya yazmayın.
				</p>
			</div>

			{/* Honeypot: hidden from people, filled in by form bots. */}
			<div aria-hidden="true" className="absolute -left-[9999px] size-0 overflow-hidden">
				<label htmlFor="on-kayit-website">Web siteniz</label>
				<input
					id="on-kayit-website"
					name="website"
					type="text"
					tabIndex={-1}
					autoComplete="off"
					value={website}
					onChange={(e) => setWebsite(e.target.value)}
				/>
			</div>

			<label className="flex items-start gap-2 text-sm">
				<input
					type="checkbox"
					required
					checked={kvkkOnayi}
					onChange={(e) => setKvkkOnayi(e.target.checked)}
					className="accent-primary mt-1 size-4 shrink-0"
				/>
				<span>
					Ön kayıt için paylaştığım bilgilerin işlenmesine ilişkin{" "}
					<Link href="/gizlilik-politikasi" target="_blank" className="text-primary underline">
						KVKK aydınlatma metnini
					</Link>{" "}
					okudum ve anladım.
				</span>
			</label>
			<label className="flex items-start gap-2 text-sm">
				<input
					type="checkbox"
					required
					checked={aramaOnayi}
					onChange={(e) => setAramaOnayi(e.target.checked)}
					className="accent-primary mt-1 size-4 shrink-0"
				/>
				<span>
					Ön kaydımı tamamlamak için bu numaradan aranmayı kabul ediyorum. Numara yalnızca bu ön
					kayıt için aranır.
				</span>
			</label>

			{error && (
				<p role="alert" className="text-destructive text-sm">
					{error}
				</p>
			)}
			<Button type="submit" size="lg" disabled={sending} className="w-full">
				{sending ? "Gönderiliyor..." : "Ön kaydı gönder"}
			</Button>
			<p className="text-muted-foreground text-center text-xs">
				Ön kayıt ücretsizdir; şimdi ödeme alınmaz.
			</p>
			{soruSor}
		</form>
	);
}
