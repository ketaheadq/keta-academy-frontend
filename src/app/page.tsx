import type { Metadata } from "next";
import { SavedReportsSection } from "@/components/features/deneme/saved-reports";
import Courses from "@/components/features/home/courses";
import {
	HomeDenemeler,
	HomeRehberler,
	HomeVeliler,
	HomeYazililar,
} from "@/components/features/home/home-sections";
import { HomeSlider } from "@/components/features/home/home-slider";
import { ForYourGrade } from "@/components/onboarding/grade-shortcuts";
import { toBlogSummary } from "@/lib/blog";
import { getFeaturedBlogs } from "@/lib/content";
import { readOr } from "@/lib/content-cache";
import { getDenemeler } from "@/lib/deneme-server";
import { getHomeSlides } from "@/lib/home";
import { lgsOnce } from "@/lib/lgs";
import { canonicalUrl } from "@/lib/seo";
import { siradakiYazili } from "@/lib/yazili";
import { getYaziliCatalog } from "@/lib/yazili-server";

export const metadata: Metadata = {
	title: "KetaLearn | Ücretsiz 5–12. Sınıf Dersleri ve Deneme Sınavları",
	description: "Ücretsiz ders videolarını izle, deneme sınavı çöz, ilerlemeni takip et.",
	alternates: { canonical: canonicalUrl("/") },
};

export default async function Home() {
	const [slides, denemeler, guides, yazililar] = await Promise.all([
		getHomeSlides(),
		readOr(getDenemeler(), []),
		readOr(getFeaturedBlogs(), []),
		readOr(getYaziliCatalog(), []),
	]);
	const siradaki = siradakiYazili();
	const matematikYazililari = yazililar.filter(
		(y) => y.dersSlug === "matematik" && y.donem === siradaki.donem && y.yazili === siradaki.yazili,
	);
	return (
		<>
			<HomeSlider slides={slides} />
			<ForYourGrade />
			<SavedReportsSection />
			<HomeDenemeler denemeler={lgsOnce(denemeler)} />
			<HomeYazililar yazililar={matematikYazililari} />
			{/* No Suspense here: the page is prerendered, and a boundary would leave the course list
			    out of the HTML text, in a hidden block that only a script reveals. */}
			<Courses preview />
			<HomeRehberler posts={guides.map((blog) => toBlogSummary(blog))} />
			<HomeVeliler />
		</>
	);
}
