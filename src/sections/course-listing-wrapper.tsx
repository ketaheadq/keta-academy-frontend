"use client";

import CourseCard from "@/components/shared/cards/course-card";
import type { CourseCardData } from "@/lib/course-card";
import DynamicListing from "./dynamic-listing";

interface ListCoursesProps {
	courses: CourseCardData[];
	title: React.ReactNode;
}

export default function ListCourses({ courses, title }: Readonly<ListCoursesProps>) {
	return (
		<DynamicListing
			items={courses}
			title={title}
			renderItem={(course) => <CourseCard key={course.id} course={course} />}
			maxItems={3}
			gridColumns={{ md: 2, lg: 3 }}
		/>
	);
}
