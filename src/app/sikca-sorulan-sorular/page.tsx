"use client";

import { ChevronDown, MessageCircle } from "lucide-react";
import { useState } from "react";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { PageHeader } from "@/components/shared/page-header";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";

const faqs = [
	{
		id: "item-1",
		question: "KetaLearn nedir?",
		answer:
			"KetaLearn, 5–12. sınıf öğrencileri için YouTube'daki konu anlatımı videolarını sınıf ve konu sırasıyla bir araya getiren, ücretsiz konu quizleri ve deneme sınavları sunan bir eğitim sitesidir. Sitede listelenen bağımsız öğretmenlerden isteyen veliler birebir özel ders de alabilir.",
	},
	{
		id: "item-2",
		question: "Deneme sınavları nasıl çalışır?",
		answer:
			"Denemeyi kayıt olmadan başlatırsınız, süre siz başlayınca işler. Bitirince doğru, yanlış ve boş sayınızı hemen görürsünüz. İsterseniz hangi konularda eksik olduğunuzu gösteren PDF raporunu da ücretsiz alabilirsiniz.",
	},
	{
		id: "item-3",
		question: "Ders videolarına nasıl ulaşabilirim?",
		answer:
			"Üst menüdeki Dersler sayfasından sınıfınızı ve dersinizi seçin. Seçtiğiniz dersin konu anlatımı videoları sırayla listelenir; videoları izlemek için üyelik gerekmez. Videolar bize ait değildir: yayınlandıkları YouTube kanalından gösterilir, hakları kanal sahiplerine aittir.",
	},
	{
		id: "item-4",
		question: "Özel ders nasıl alabilirim?",
		answer:
			"Özel Ders sayfasından bir öğretmen seçip WhatsApp'tan yazabilir ya da arayabilirsiniz. Öğretmenler ilk dersi ücretsiz verir. Ücreti, ders saatlerini ve ödemeyi öğretmenle doğrudan kararlaştırırsınız; KetaLearn özel ders vermez, öğretmenleri listeler. Deneme raporunuz varsa öğretmeninize gönderin; dersi eksik konulara göre planlayabilir.",
	},
	{
		id: "item-5",
		question: "KetaLearn ücretsiz mi?",
		answer:
			"Evet. Ders videoları, quizler, deneme sınavları, analiz raporu, blog yazıları ve üyelik ücretsizdir; sitede hiçbir şey için ödeme alınmaz. Özel Ders sayfasında listelenen bağımsız öğretmenler ise birebir dersi kendi ücretleriyle verir: saat ücretini her öğretmen kendisi belirler ve profilinde yazar, ödemeyi öğretmenle doğrudan kararlaştırırsınız. KetaLearn bu derslerden ne sizden ne de öğretmenden ücret ya da komisyon alır.",
	},
	{
		id: "item-6",
		question: "İlerlememi nasıl takip edebilirim?",
		answer:
			"Ücretsiz üye olduğunuzda izlediğiniz dersler, quiz sonuçlarınız ve denemeleriniz Derslerim sayfasında saklanır.",
	},
];

export default function FAQPage() {
	const [openId, setOpenId] = useState<string | null>("item-1");

	const toggle = (id: string) => {
		setOpenId(openId === id ? null : id);
	};

	return (
		<>
			<BreadcrumbNav
				breadcrumbs={[{ label: "Sıkça Sorulan Sorular", href: "/sikca-sorulan-sorular" }]}
			/>

			<div className="mx-auto max-w-5xl">
				<PageHeader
					eyebrow="Yardım merkezi / 06 soru"
					title={
						<>
							Sıkça sorulan <span className="text-electric">sorular.</span>
						</>
					}
					description="KetaLearn hakkında merak ettiğiniz her şey burada. Eğer aradığınız cevabı bulamazsanız bizimle iletişime geçmekten çekinmeyin."
				/>

				<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
					<section
						aria-label="Sıkça sorulan sorular listesi"
						className="bg-card border-border overflow-hidden rounded-2xl border"
					>
						<RevealGroup className="divide-border divide-y" amount={0.05}>
							{faqs.map((faq, index) => {
								const isOpen = openId === faq.id;
								const triggerId = `${faq.id}-trigger`;
								const panelId = `${faq.id}-panel`;

								return (
									<RevealItem
										key={faq.id}
										className={`border-l-2 border-l-transparent transition-[background-color,border-color] duration-300 ${
											isOpen ? "border-l-accent bg-accent/10" : "bg-card hover:bg-secondary/50"
										}`}
									>
										<h2 className="m-0">
											<Button
												id={triggerId}
												variant="ghost"
												type="button"
												aria-expanded={isOpen}
												aria-controls={panelId}
												onClick={() => toggle(faq.id)}
												className="group flex h-auto w-full items-center gap-4 rounded-none px-4 py-5 text-left whitespace-normal hover:bg-transparent focus-visible:ring-inset sm:gap-5 sm:px-6 sm:py-6"
											>
												<span
													aria-hidden="true"
													className={`flex size-9 shrink-0 items-center justify-center rounded-lg border font-mono text-[0.65rem] tracking-[0.08em] transition-colors sm:size-10 ${
														isOpen
															? "border-accent bg-accent text-accent-foreground"
															: "border-border bg-muted text-muted-foreground group-hover:border-primary/40 group-hover:text-foreground"
													}`}
												>
													{String(index + 1).padStart(2, "0")}
												</span>
												<span className="text-foreground min-w-0 flex-1 text-base leading-snug font-semibold tracking-[-0.02em] sm:text-lg">
													{faq.question}
												</span>
												<ChevronDown
													className={`size-5 shrink-0 transition-transform duration-300 ${
														isOpen ? "text-electric rotate-180" : "text-muted-foreground"
													}`}
													aria-hidden="true"
												/>
											</Button>
										</h2>
										{/* grid-rows 0fr→1fr animates to the real height (max-h-96 clipped long answers on narrow screens) */}
										<div
											id={panelId}
											aria-hidden={!isOpen}
											className={`grid transition-all duration-300 ease-in-out ${
												isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
											}`}
										>
											<div className="overflow-hidden">
												<p className="text-muted-foreground pr-4 pb-6 pl-[4.25rem] text-sm leading-7 sm:pr-6 sm:pb-8 sm:pl-[5.25rem] sm:text-base">
													{faq.answer}
												</p>
											</div>
										</div>
									</RevealItem>
								);
							})}
						</RevealGroup>
					</section>

					{/* Contact CTA */}
					<Reveal
						as="aside"
						className="border-sidebar-border bg-sidebar text-sidebar-foreground rounded-2xl border p-6 lg:sticky lg:top-24"
					>
						<BrandMark className="size-10" />
						<p className="text-primary mt-8 font-mono text-[0.62rem] tracking-[0.16em] uppercase">
							Hâlâ sorunuz mu var?
						</p>
						<h2 className="mt-3 text-2xl leading-tight font-semibold tracking-[-0.045em]">
							Size daha fazla yardımcı olabiliriz
						</h2>
						<p className="text-sidebar-foreground/65 mt-4 text-sm leading-relaxed">
							Aklınıza takılan her şeyi bize sorabilirsiniz.
						</p>
						<div className="mt-6 flex flex-col gap-3">
							<Button asChild variant="glow" className="w-full">
								<a href="mailto:keta.hq@outlook.com">
									<MessageCircle className="size-4" aria-hidden="true" />
									Bize Ulaşın
								</a>
							</Button>
							<Button
								asChild
								variant="outline"
								className="border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:border-accent hover:bg-accent hover:text-accent-foreground w-full"
							>
								<a href="/iletisim">İletişim Formu</a>
							</Button>
						</div>
					</Reveal>
				</div>
			</div>
		</>
	);
}
