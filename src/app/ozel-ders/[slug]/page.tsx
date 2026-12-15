import { Award, BookOpen, Clock, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { RatingStars } from "@/components/features/tutoring/rating-stars";
import { TutorContactButtons } from "@/components/features/tutoring/tutor-contact-buttons";
import { TutorReviews } from "@/components/features/tutoring/tutor-reviews";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import { JsonLd } from "@/components/shared/json-ld";
import { MetaViewContent } from "@/components/shared/meta-pixel";
import { BrandMark } from "@/components/ui/brand-mark";
import { EMPTY_RATING, tutorPath } from "@/lib/cms";
import { getContactPage, getTutoringProfile, getTutorRatingSummaries } from "@/lib/content";
import { tutorGraph } from "@/lib/structured-data";

const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

type PageProps = Readonly<{ params: Promise<{ slug: string }> }>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { slug } = await params;
	const tutor = await getTutoringProfile(decodeURIComponent(slug));
	if (!tutor) return { title: "Öğretmen bulunamadı | KetaLearn" };

	const title = tutor.SEO?.metaTitle || `${tutor.name} – ${tutor.title} | KetaLearn`;
	const description =
		tutor.SEO?.metaDescription ||
		`${tutor.name} ile birebir ${tutor.subjects?.map((s) => s.title).join(", ") || "özel ders"}. Ücretsiz deneme dersi için WhatsApp'tan yazın.`;
	const url = `${FRONTEND_URL}${tutorPath(tutor)}`;
	const image = tutor.SEO?.metaImage?.url || tutor.profilePicture?.url;
	return {
		title,
		description: description.slice(0, 160),
		keywords: tutor.SEO?.keywords,
		alternates: { canonical: url },
		openGraph: {
			title,
			description: description.slice(0, 160),
			url,
			type: "profile",
			siteName: "KetaLearn",
			locale: "tr_TR",
			...(image && { images: [{ url: image, alt: tutor.name }] }),
		},
	};
}

export default async function TutorPage({ params }: PageProps) {
	const { slug } = await params;
	const [tutor, summaries, contactPage] = await Promise.all([
		getTutoringProfile(decodeURIComponent(slug)),
		getTutorRatingSummaries(),
		getContactPage().catch(() => null),
	]);
	if (!tutor) notFound();

	const rating = summaries[tutor.documentId] ?? EMPTY_RATING;
	// Tutor's own number first, then the site's contact number.
	const phone = tutor.phone || contactPage?.phone;
	const expertise = (tutor.experties ?? "")
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);

	const stats = [
		...(rating.satisfaction !== null
			? [{ icon: Award, value: `%${rating.satisfaction}`, label: "Memnuniyet" }]
			: []),
		{ icon: Users, value: tutor.studentCount, label: "Öğrenci" },
		{ icon: Clock, value: tutor.exprienceYears, label: "Yıl deneyim" },
	];

	return (
		<>
			<MetaViewContent name={tutor.name} category="ozel_ders" />
			<JsonLd data={tutorGraph(tutor, rating)} />
			<BreadcrumbNav
				breadcrumbs={[
					{ label: "Özel Ders", href: "/ozel-ders" },
					{ label: tutor.name, href: tutorPath(tutor) },
				]}
			/>

			<div className="mx-auto max-w-6xl">
				<section
					aria-labelledby="tutor-name"
					className="border-sidebar-border bg-sidebar text-sidebar-foreground overflow-hidden rounded-2xl border"
				>
					<div className="p-6 sm:p-8 lg:p-10">
						<div className="border-sidebar-border flex items-center justify-between gap-4 border-b pb-5">
							<p className="text-sidebar-foreground/60 font-mono text-[0.62rem] tracking-[0.18em] uppercase">
								Özel ders / Eğitmen profili
							</p>
							<BrandMark className="size-9" />
						</div>

						<div className="mt-8 flex flex-col gap-7 sm:flex-row sm:items-center sm:gap-8">
							<div className="relative size-28 shrink-0 sm:size-40">
								<span
									aria-hidden="true"
									className="bg-electric absolute inset-0 translate-x-2 translate-y-2 rounded-2xl"
								/>
								<Image
									src={tutor.profilePicture?.url || "/placeholder.svg"}
									alt={tutor.name}
									fill
									sizes="(min-width: 640px) 160px, 112px"
									className="border-sidebar relative rounded-2xl border-2 object-cover"
									priority
								/>
							</div>
							<div className="min-w-0">
								<h1
									id="tutor-name"
									className="text-4xl leading-[0.98] font-semibold tracking-[-0.055em] text-balance break-words sm:text-5xl lg:text-6xl"
								>
									{tutor.name}
								</h1>
								<p className="text-sidebar-foreground/70 mt-3 text-lg font-medium sm:text-xl">
									{tutor.title}
								</p>
								<div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
									{rating.count > 0 ? (
										<>
											<RatingStars value={rating.average} />
											<span className="font-semibold">
												{rating.average.toLocaleString("tr-TR")}
											</span>
											<a
												href="#reviews-title"
												className="text-sidebar-foreground/70 decoration-primary hover:text-primary underline underline-offset-4"
											>
												{rating.count} değerlendirme
											</a>
										</>
									) : (
										<span className="text-sidebar-foreground/60">Henüz değerlendirme yok</span>
									)}
								</div>
							</div>
						</div>

						{tutor.subjects?.length > 0 && (
							<div className="mt-8 flex flex-wrap gap-2">
								{tutor.subjects.map((subject) => (
									<span
										key={subject.slug}
										className="border-sidebar-border bg-sidebar-accent text-sidebar-foreground rounded-full border px-3 py-1.5 text-sm font-medium"
									>
										{subject.title}
									</span>
								))}
							</div>
						)}
					</div>

					<dl
						className={`border-sidebar-border grid border-t ${stats.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
					>
						{stats.map((stat, index) => (
							<div
								key={stat.label}
								className={`flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-6 ${
									index < stats.length - 1 ? "border-sidebar-border border-r" : ""
								}`}
							>
								<stat.icon className="text-primary size-5 shrink-0" aria-hidden="true" />
								<div className="min-w-0">
									<dt className="text-sidebar-foreground/55 font-mono text-[0.56rem] tracking-[0.12em] uppercase sm:text-[0.6rem]">
										{stat.label}
									</dt>
									<dd className="mt-1 text-xl font-semibold tracking-[-0.04em] break-words sm:text-2xl">
										{stat.value}
									</dd>
								</div>
							</div>
						))}
					</dl>
				</section>

				<div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
					{/* Left: profile, about, reviews */}
					<div className="min-w-0 space-y-6">
						{(!!tutor.content?.length || expertise.length > 0) && (
							<section
								aria-labelledby="about-title"
								className="bg-card border-border rounded-2xl border p-6 sm:p-8"
							>
								<div className="border-border mb-6 flex items-center gap-4 border-b pb-6">
									<span className="bg-electric/10 text-electric flex size-11 items-center justify-center rounded-xl">
										<BookOpen className="size-5" aria-hidden="true" />
									</span>
									<div>
										<p className="eyebrow">01 / Eğitmen</p>
										<h2 id="about-title" className="mt-1 text-2xl font-semibold tracking-[-0.04em]">
											Hakkında
										</h2>
									</div>
								</div>
								{expertise.length > 0 && (
									<div className="mb-6 flex flex-wrap gap-2">
										{expertise.map((item) => (
											<span
												key={item}
												className="bg-muted text-muted-foreground border-border rounded-full border px-3 py-1.5 text-sm"
											>
												{item}
											</span>
										))}
									</div>
								)}
								{tutor.content?.length ? (
									<div className="[&_a]:text-electric wrap-break-word [&_h2]:tracking-[-0.035em] [&_h3]:tracking-[-0.025em]">
										<RichTextRenderer content={tutor.content} />
									</div>
								) : null}
							</section>
						)}

						<div className="[&_section]:p-6 sm:[&_section]:p-8">
							<TutorReviews tutorDocumentId={tutor.documentId} tutorName={tutor.name} />
						</div>
					</div>

					{/* Right: price + contact (desktop) */}
					<aside className="hidden min-w-0 lg:block">
						<section
							aria-label="Ders ücreti ve iletişim"
							className="bg-card border-border sticky top-24 rounded-2xl border p-6"
						>
							<div className="flex items-center justify-between gap-4">
								<p className="eyebrow">Ders ücreti</p>
								<BrandMark className="size-8" />
							</div>
							<div className="mt-6 text-4xl font-semibold tracking-[-0.05em]">
								₺{tutor.price}
								<span className="text-muted-foreground text-base font-normal tracking-normal">
									/saat
								</span>
							</div>
							<span className="bg-accent text-accent-foreground mt-6 inline-flex rounded-full px-3 py-1.5 font-mono text-[0.6rem] tracking-[0.12em] uppercase">
								Ücretsiz deneme dersi
							</span>
							<p className="text-muted-foreground mt-4 text-sm leading-relaxed">
								Ücretsiz deneme dersi ve seviye tespiti için {tutor.name} ile doğrudan iletişime
								geçin.
							</p>
							<TutorContactButtons tutorName={tutor.name} phone={phone} className="mt-6" />
							{!phone && (
								<p className="text-muted-foreground mt-4 text-sm">
									İletişim bilgisi yakında eklenecek.
								</p>
							)}
						</section>
					</aside>
				</div>
			</div>

			{/* Mobile: price + contact sticky at the bottom while the page is in view (stops above the footer) */}
			{phone && (
				<div className="bg-card border-border sticky bottom-0 z-40 border-t px-4 py-3 lg:hidden">
					<div className="mx-auto grid max-w-6xl grid-cols-[auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
						<div className="text-foreground shrink-0 text-lg font-semibold tracking-[-0.04em]">
							₺{tutor.price}
							<span className="text-muted-foreground hidden text-xs font-normal tracking-normal min-[400px]:inline">
								/saat
							</span>
						</div>
						<TutorContactButtons
							tutorName={tutor.name}
							phone={phone}
							compact
							className="min-w-0 [&_a]:px-3 sm:[&_a]:px-4"
						/>
					</div>
				</div>
			)}
		</>
	);
}
