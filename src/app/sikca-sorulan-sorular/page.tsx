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
			"KetaLearn, üniversite sınavlarına (YKS, TYT, AYT) hazırlanan öğrencilere kapsamlı bir eğitim platformu sunar. Binlerce ücretsiz ders videosu, güncel taban puanları, blog yazıları ve interaktif içeriklerle öğrencilerin başarıya ulaşmasını hedefliyoruz.",
	},
	{
		id: "item-2",
		question: "Koçluk sistemi nasıl çalışır?",
		answer:
			"KetaLearn bünyesinde yer alan uzman rehberler ve eğitim koçları ile öğrencilerimizi birebir buluşturuyoruz. Kişiye özel çalışma programları, hedef belirleme ve motivasyon desteği ile sınav sürecini en verimli şekilde yönetmenizi sağlıyoruz.",
	},
	{
		id: "item-3",
		question: "Eğitim videolarına nasıl ulaşabilirim?",
		answer:
			"Platformumuzda yer alan 'Konular' sekmesinden istediğiniz dersi seçebilir, binlerce ücretsiz videoyu izleyerek eksiklerinizi tamamlayabilirsiniz. Ayrıca 'Videolar' sayfamızdan en güncel içeriklerimize kolayca erişebilirsiniz.",
	},
	{
		id: "item-4",
		question: "Hocalarla nasıl iletişim kurabilirim?",
		answer:
			"Platformumuz üzerinden dilediğiniz branşta uzman hocalarımızla online görüşmeler planlayabilir, sorularınızı soraiblir ve konu anlatımı desteği alabilirsiniz. Canlı yayınlar ve interaktif soru-cevap seansları ile hocalarımız her zaman yanınızda.",
	},
	{
		id: "item-5",
		question: "KetaLearn tamamen ücretsiz mi?",
		answer:
			"Platformumuzdaki ders videoları, taban puanları ve blog içerikleri tamamen ücretsizdir. Özel koçluk ve birebir canlı görüşmeler gibi bazı premium servislerimiz ek hizmet olarak sunulmaktadır.",
	},
	{
		id: "item-6",
		question: "Sistemdeki ilerlememi nasıl takip edebilirim?",
		answer:
			"Üye girişi yaptıktan sonra izlediğiniz videoları ve çözdüğünüz quizleri profiliniz üzerinden takip edebilirsiniz. 'Kaldığım Yerden Devam Et' özelliği sayesinde öğrenme süreciniz asla bölünmez.",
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
						<p className="text-accent mt-8 font-mono text-[0.62rem] tracking-[0.16em] uppercase">
							Hala sorunuz mu var?
						</p>
						<h2 className="mt-3 text-2xl leading-tight font-semibold tracking-[-0.045em]">
							Size daha fazla yardımcı olabiliriz
						</h2>
						<p className="text-sidebar-foreground/65 mt-4 text-sm leading-relaxed">
							Hocalarımızla görüşmek veya koçluk sistemi hakkında daha fazla bilgi almak için
							tıklayın.
						</p>
						<div className="mt-6 flex flex-col gap-3">
							<Button
								asChild
								className="bg-accent text-accent-foreground hover:bg-accent/90 w-full shadow-[0_3px_0_var(--color-sidebar-border)]"
							>
								<a href="mailto:info@ketalearn.cloud">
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
