import { absoluteUrl } from "@/lib/blog";
import { BRAND, REVIEW_POLICY } from "@/lib/brand";
import { tutorPath } from "@/lib/cms";
import { getTutoringProfiles, getTutorRatingSummaries } from "@/lib/content";

/**
 * /brand.json: who KetaLearn is, how it looks, what may be said about it and which tutors teach
 * here, for AI assistants, agents and design tools. The facts are in lib/brand.ts.
 */
export const revalidate = 300;

/** The tutors with their proven ratings; null (not an empty list) when they can't be read. */
async function creators() {
	try {
		const [tutors, ratings] = await Promise.all([getTutoringProfiles(), getTutorRatingSummaries()]);
		return tutors.map((tutor) => {
			const rating = ratings[tutor.documentId];
			return {
				name: tutor.name,
				title: tutor.title,
				subjects: (tutor.subjects ?? []).map((subject) => subject.title),
				url: absoluteUrl(tutorPath(tutor)),
				verifiedReviews: { count: rating?.count ?? 0, average: rating?.average ?? null },
			};
		});
	} catch (error) {
		console.warn(`brand.json without tutors: ${error instanceof Error ? error.message : error}`);
		return null;
	}
}

export async function GET() {
	const { colors, fonts, logos, voice, facts, limits, profiles, ...about } = BRAND;
	return Response.json(
		{
			...about,
			url: absoluteUrl("/"),
			contact: absoluteUrl("/iletisim"),
			profiles,
			claims: { facts, limits },
			identity: {
				logos: logos.map(({ use, path }) => ({ use, url: absoluteUrl(path) })),
				colors,
				fonts,
				voice,
			},
			creators: await creators(),
			reviewPolicy: REVIEW_POLICY,
			sources: {
				llms: absoluteUrl("/llms.txt"),
				fullText: absoluteUrl("/llms-full.txt"),
				sitemap: absoluteUrl("/sitemap.xml"),
				feed: absoluteUrl("/feed.xml"),
			},
		},
		{
			headers: {
				"Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
				"Access-Control-Allow-Origin": "*",
			},
		},
	);
}
