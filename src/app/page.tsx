import type { Metadata } from "next";
import { SavedReportsSection } from "@/components/features/deneme/saved-reports";
import Courses from "@/components/features/home/courses";
import {
	HomeDenemeler,
	HomeRehberler,
	HomeVeliler,
} from "@/components/features/home/home-sections";
import { HomeSlider } from "@/components/features/home/home-slider";
import { ForYourGrade } from "@/components/onboarding/grade-shortcuts";
import { toBlogSummary } from "@/lib/blog";
import { getFeaturedBlogs } from "@/lib/content";
import { getDenemeler } from "@/lib/deneme-server";
import { getHomeSlides } from "@/lib/home";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "KetaLearn | Ücretsiz 5–12. Sınıf Dersleri ve Deneme Sınavları",
	description: "Ücretsiz ders videolarını izle, deneme sınavı çöz, ilerlemeni takip et.",
	alternates: { canonical: canonicalUrl("/") },
};

export default async function Home() {
	const [slides, denemeler, guides] = await Promise.all([
		getHomeSlides(),
		getDenemeler(),
		getFeaturedBlogs().catch(() => []),
	]);
	return (
		<>
			<HomeSlider slides={slides} />
			<ForYourGrade />
			<SavedReportsSection />
			<HomeDenemeler denemeler={denemeler} />
			{/* No Suspense here: the page is prerendered, and a boundary would leave the course list
			    out of the HTML text, in a hidden block that only a script reveals. */}
			<Courses preview />
			<HomeRehberler posts={guides.map((blog) => toBlogSummary(blog))} />
			<HomeVeliler />
		</>
	);
}
