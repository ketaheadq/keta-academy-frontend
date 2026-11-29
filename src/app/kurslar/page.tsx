import type { Metadata } from "next";
import { Suspense } from "react";
import Courses from "@/components/features/home/courses";
import { CardGridSkeleton, FilterBarSkeleton } from "@/components/shared/loading-skeletons";
import { PageHeader } from "@/components/shared/page-header";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "Dersler | KetaLearn",
	alternates: { canonical: canonicalUrl("/kurslar") },
};

export default function CoursesPage() {
	return (
		<>
			<PageHeader
				eyebrow="Ders arşivi / KetaLearn"
				title={
					<>
						Öğrenmek istediğin her şey, <span className="text-electric">tek yerde.</span>
					</>
				}
				description="Ücretsiz konu anlatımları, kendi hızında ilerleyebileceğin dersler ve öğrendiklerini pekiştiren quizler."
			/>
			<Suspense
				fallback={
					<output aria-label="Kurslar yükleniyor" aria-busy="true">
						<span className="sr-only">Kurslar yükleniyor</span>
						<FilterBarSkeleton />
						<CardGridSkeleton />
					</output>
				}
			>
				<Courses />
			</Suspense>
		</>
	);
}
