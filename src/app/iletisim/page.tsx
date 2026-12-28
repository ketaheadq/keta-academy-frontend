import {
	ArrowUpRight,
	BookOpen,
	Clock,
	Mail,
	MessageCircle,
	Phone,
	UserRound,
	Users,
} from "lucide-react";
import type { Metadata } from "next";
import ContactForm from "@/components/forms/contact-form";
import { PageHeader } from "@/components/shared/page-header";
import { BrandMark } from "@/components/ui/brand-mark";
import { getContactPage } from "@/lib/content";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "İletişim | KetaLearn",
	description:
		"Sorularınız, önerileriniz veya destek talepleriniz için bize ulaşın. En kısa sürede dönüş yapıyoruz.",
	alternates: { canonical: canonicalUrl("/iletisim") },
};

/** Shown when the contact record is missing or can't be read. */
const FALLBACK_CONTACT = {
	phone: "05451304287",
	email: "caglar_yildiz@outlook.com.tr",
};

const contactFaqs = [
	{
		question: "Özel ders nasıl alabilirim?",
		answer:
			"Öğretmenler sayfamızdan size uygun öğretmeni seçebilir, randevu alabilir ve online veya yüz yüze ders alabilirsiniz.",
	},
	{
		question: "Ders içerikleri ücretsiz mi?",
		answer:
			"Sitedeki ders videoları, quizler, denemeler ve yazılar ücretsizdir. Yalnızca birebir özel dersler ücretlidir.",
	},
	{
		question: "Teknik destek nasıl alabilirim?",
		answer: "Teknik sorunlarınız için telefon veya e-posta ile bizimle iletişime geçebilirsiniz.",
	},
	{
		question: "Öğretmen olmak istiyorum, nasıl başvurabilirim?",
		answer: "CV'nizi e-posta adresimize gönderebilir veya telefon ile iletişime geçebilirsiniz.",
	},
];

export default async function ContactPage() {
	const contactData =
		(await getContactPage().catch((error) => {
			console.error("Failed to fetch contact data:", error);
			return null;
		})) ?? FALLBACK_CONTACT;

	return (
		<>
			<PageHeader
				eyebrow="İletişim / KetaLearn"
				title={
					<>
						Bizimle <span className="text-electric">iletişime geçin.</span>
					</>
				}
				description="Sorularınız, önerileriniz veya destek talepleriniz için buradayız. Size en kısa sürede dönüş yapacağız."
			/>

			<div className="grid gap-6 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)] lg:items-start">
				<section
					aria-labelledby="contact-details-title"
					className="border-sidebar-border bg-sidebar text-sidebar-foreground rounded-2xl border p-6 sm:p-8 lg:sticky lg:top-24"
				>
					<div className="flex items-center justify-between gap-4">
						<p className="text-sidebar-foreground/60 font-mono text-[0.62rem] tracking-[0.18em] uppercase">
							Doğrudan ulaşın
						</p>
						<BrandMark className="size-9" />
					</div>
					<h2 id="contact-details-title" className="mt-8 text-3xl font-semibold tracking-[-0.05em]">
						İletişim Bilgileri
					</h2>
					<p className="text-sidebar-foreground/65 mt-3 text-sm leading-relaxed">
						Bize ulaşmak için aşağıdaki bilgileri kullanabilirsiniz
					</p>

					<div className="border-sidebar-border bg-sidebar-accent mt-6 rounded-xl border p-5">
						<h3 className="text-sidebar-foreground/60 flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.14em] uppercase">
							<UserRound className="text-primary size-4" aria-hidden="true" />
							Sitenin arkasında kim var?
						</h3>
						<p className="mt-4 text-lg font-semibold">Çağlar Hoca</p>
						<p className="text-sidebar-foreground/60 mt-1 text-xs leading-relaxed">
							KetaLearn'ü Çağlar Hoca yürütür; isteyen velilerle deneme raporunu da o değerlendirir.
						</p>
					</div>

					<ul className="border-sidebar-border mt-6 space-y-3 border-y py-5">
						<li className="flex items-center gap-3 text-sm">
							<Clock className="text-primary size-4 shrink-0" aria-hidden="true" />
							<span>24 saat içinde yanıt</span>
						</li>
						<li className="flex items-center gap-3 text-sm">
							<Users className="text-primary size-4 shrink-0" aria-hidden="true" />
							<span>Teknik destek</span>
						</li>
						<li className="flex items-center gap-3 text-sm">
							<BookOpen className="text-primary size-4 shrink-0" aria-hidden="true" />
							<span>Dersler ve denemeler hakkında bilgi</span>
						</li>
					</ul>

					<div className="mt-6 space-y-3">
						<a
							href={`tel:${contactData.phone}`}
							className="group border-sidebar-border bg-sidebar-accent hover:border-accent block rounded-xl border p-5 transition-colors"
						>
							<div className="flex items-center justify-between gap-3">
								<h3 className="text-sidebar-foreground/60 flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.14em] uppercase">
									<Phone className="text-primary size-4" aria-hidden="true" />
									Telefon
								</h3>
								<ArrowUpRight
									className="text-sidebar-foreground/45 group-hover:text-primary size-4 shrink-0 transition-colors"
									aria-hidden="true"
								/>
							</div>
							<span className="mt-4 block text-lg font-semibold break-all">
								{contactData.phone}
							</span>
							<span className="text-sidebar-foreground/60 mt-1 block text-xs leading-relaxed">
								Pazartesi - Cuma: 09:00 - 18:00
							</span>
						</a>

						<a
							href={`mailto:${contactData.email}`}
							className="group border-sidebar-border bg-sidebar-accent hover:border-accent block rounded-xl border p-5 transition-colors"
						>
							<div className="flex items-center justify-between gap-3">
								<h3 className="text-sidebar-foreground/60 flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.14em] uppercase">
									<Mail className="text-primary size-4" aria-hidden="true" />
									E-posta
								</h3>
								<ArrowUpRight
									className="text-sidebar-foreground/45 group-hover:text-primary size-4 shrink-0 transition-colors"
									aria-hidden="true"
								/>
							</div>
							<span className="mt-4 block text-lg font-semibold break-all">
								{contactData.email}
							</span>
							<span className="text-sidebar-foreground/60 mt-1 block text-xs leading-relaxed">
								24 saat içinde yanıt veriyoruz
							</span>
						</a>
					</div>
				</section>

				<div className="space-y-6">
					<ContactForm />

					<section
						aria-labelledby="contact-faq-title"
						className="bg-card border-border rounded-2xl border p-6 sm:p-8 lg:p-10"
					>
						<div className="border-border flex items-start justify-between gap-5 border-b pb-6">
							<div>
								<p className="eyebrow">Yanıtlar / 04</p>
								<h2
									id="contact-faq-title"
									className="mt-2 text-3xl font-semibold tracking-[-0.05em] sm:text-4xl"
								>
									Sıkça Sorulan Sorular
								</h2>
								<p className="text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base">
									En çok merak edilen sorular ve yanıtları
								</p>
							</div>
							<MessageCircle className="text-electric size-7 shrink-0" aria-hidden="true" />
						</div>

						<div className="mt-2 grid gap-x-8 gap-y-8 sm:grid-cols-2">
							{contactFaqs.map((faq, index) => (
								<article key={faq.question} className="border-border border-t pt-5">
									<span className="text-electric font-mono text-[0.62rem] tracking-[0.14em]">
										{String(index + 1).padStart(2, "0")}
									</span>
									<h3 className="mt-3 text-lg leading-snug font-semibold tracking-[-0.025em]">
										{faq.question}
									</h3>
									<p className="text-muted-foreground mt-3 text-sm leading-relaxed">{faq.answer}</p>
								</article>
							))}
						</div>
					</section>
				</div>
			</div>
		</>
	);
}
