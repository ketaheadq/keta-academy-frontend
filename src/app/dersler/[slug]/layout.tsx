import type { ReactNode } from "react";
import { CourseShell } from "@/components/features/course/course-view";
import { decodeSlug } from "@/lib/utils";
import { parseSinifSegment } from "@/lib/yazili";

/**
 * `/dersler/9-sinif…` is a grade's catalog and has no frame of its own; every other address here
 * is a course, whose player stays on screen while its lessons change under it.
 */
export default async function Layout({
	params,
	children,
}: Readonly<{ params: Promise<{ slug: string }>; children: ReactNode }>) {
	const slug = decodeSlug((await params).slug);
	if (parseSinifSegment(slug)) return children;
	return <CourseShell slug={slug}>{children}</CourseShell>;
}
