"use client";

import { ArrowRight, BookOpen, LibraryBig } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MyDenemeResults } from "@/components/features/deneme/my-results";
import { Puanlarim } from "@/components/features/puan/puan-karti";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { CardReveal } from "@/components/motion/card-reveal";
import { ProfileSummary } from "@/components/onboarding/grade-shortcuts";
import CourseCard from "@/components/shared/cards/course-card";
import { CardGridSkeleton, LoadingRegion } from "@/components/shared/loading-skeletons";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCoursesByDocumentIds, getMyCourses } from "@/lib/cms";
import { type CourseCardData, toCourseCardData } from "@/lib/course-card";
import { useIsAuthenticated, useJWT } from "@/stores/auth-store";

export default function DerslerimPage() {
	const isAuthenticated = useIsAuthenticated();
	const jwt = useJWT();
	const [continueCourses, setContinueCourses] = useState<CourseCardData[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!isAuthenticated || !jwt) return;
		let active = true;
		setIsLoading(true);
		setError(null);
		getMyCourses(jwt)
			.then((mine) => getCoursesByDocumentIds(mine.map((course) => course.documentId)))
			.then((courses) => {
				if (active) setContinueCourses(courses.map(toCourseCardData));
			})
			.catch(() => {
				if (active) setError("Veriler yüklenirken bir hata oluştu");
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});
		return () => {
			active = false;
		};
	}, [isAuthenticated, jwt]);

	if (!isAuthenticated) {
		return (
			<>
				<BreadcrumbNav breadcrumbs={[{ label: "Derslerim", href: "/derslerim" }]} />
				<PageHeader
					eyebrow="Kişisel öğrenme alanı"
					title={
						<>
							Kaldığın yer, <span className="text-electric">seni bekliyor.</span>
						</>
					}
					description="Derslerini ve deneme sonuçlarını görmek için KetaLearn hesabına giriş yap."
					actions={
						<Button asChild size="lg">
							<Link href="/giris?redirect=/derslerim">Giriş yap</Link>
						</Button>
					}
				/>
			</>
		);
	}

	return (
		<>
			<BreadcrumbNav breadcrumbs={[{ label: "Derslerim", href: "/derslerim" }]} />
			<PageHeader
				eyebrow="Kişisel öğrenme alanı"
				title={
					<>
						Derslerin, <span className="text-electric">kaldığın yerde.</span>
					</>
				}
				description="Başladığın dersler, ilerleme durumun ve çözdüğün denemeler burada."
				actions={
					<Button asChild variant="outline">
						<Link href="/kurslar">Yeni ders keşfet</Link>
					</Button>
				}
			/>
			<ProfileSummary />
			<Puanlarim />

			{isLoading && (
				<LoadingRegion label="Dersleriniz yükleniyor">
					{/* The section's heading, then its cards. */}
					<Skeleton className="mb-6 h-7 w-56" />
					<CardGridSkeleton count={3} className="sm:grid-cols-1 md:grid-cols-2" />
				</LoadingRegion>
			)}

			{error && (
				<div className="border-destructive/30 bg-destructive/5 rounded-2xl border p-5">
					<p className="text-destructive">{error}</p>
				</div>
			)}

			{!isLoading &&
				!error &&
				(continueCourses.length > 0 ? (
					<section aria-labelledby="devam-eden-dersler">
						<div className="mb-6 flex items-center gap-3">
							<LibraryBig className="text-electric size-5" aria-hidden="true" />
							<h2
								id="devam-eden-dersler"
								className="after-skeleton text-xl font-semibold tracking-[-0.03em]"
							>
								Devam ettiğin dersler
							</h2>
						</div>
						<div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
							{continueCourses.map((course, index) => (
								<CardReveal key={course.id} kind="curtain" index={index}>
									<CourseCard course={course} />
								</CardReveal>
							))}
						</div>
					</section>
				) : (
					<div className="after-skeleton bg-card flex flex-col items-center rounded-2xl border px-6 py-14 text-center">
						<span className="bg-accent text-ink flex size-14 items-center justify-center rounded-2xl">
							<BookOpen className="size-6" aria-hidden="true" />
						</span>
						<h2 className="mt-5 text-2xl font-semibold tracking-[-0.04em]">
							İlk adımı atmaya hazırsın.
						</h2>
						<p className="text-muted-foreground mt-2 max-w-md">
							Henüz ders başlatmadın. İlgilendiğin konuyu seç, ilk dersini aç.
						</p>
						<Button asChild className="mt-6">
							<Link href="/kurslar">
								Dersleri keşfet <ArrowRight className="size-4" />
							</Link>
						</Button>
					</div>
				))}

			{jwt && <MyDenemeResults jwt={jwt} />}
		</>
	);
}
