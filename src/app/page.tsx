import type { Metadata } from "next";
import { SavedReportsSection } from "@/components/features/deneme/saved-reports";
import Courses from "@/components/features/home/courses";
import { HomeDenemeler, HomeKamplar, HomeVeliler } from "@/components/features/home/home-sections";
import { HomeSlider } from "@/components/features/home/home-slider";
import { ForYourGrade } from "@/components/onboarding/grade-shortcuts";
import { getDenemeler } from "@/lib/deneme";
import { getHomeSlides } from "@/lib/home";
import {
	acikKamplar,
	getProgramlar,
	kampTarihMetni,
	programPath,
	programSiniflari,
} from "@/lib/programlar";
import { canonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
	title: "KetaLearn | Ücretsiz dersler ve deneme sınavları",
	description: "Ücretsiz ders videolarını izle, deneme sınavı çöz, ilerlemeni takip et.",
	alternates: { canonical: canonicalUrl("/") },
};

export default async function Home() {
	const [slides, denemeler, programlar] = await Promise.all([
		getHomeSlides(),
		getDenemeler(),
		getProgramlar(),
	]);
	const kamplar = acikKamplar(programlar);
	return (
		<>
			<HomeSlider slides={slides} />
			<ForYourGrade
				kamplar={kamplar.map((kamp) => ({
					ad: kamp.ad,
					href: programPath(kamp),
					siniflar: programSiniflari(kamp),
					tarih: kampTarihMetni(kamp),
				}))}
			/>
			<SavedReportsSection />
			<HomeDenemeler denemeler={denemeler} />
			<HomeKamplar kamplar={kamplar} />
			{/* No Suspense here: the page is prerendered, and a boundary would leave the course list
			    out of the HTML text, in a hidden block that only a script reveals. */}
			<Courses preview />
			<HomeVeliler />
		</>
	);
}
