"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getAllCourseLessons, getUserLessonProgress } from "@/lib/cms";
import { calculateCourseProgressById } from "@/lib/progress-utils";
import { useJWT } from "@/stores/auth-store";

type ProgressSnapshot = { owner: string | null; byCourseId: Map<number, number> | null };
const NO_PROGRESS: ProgressSnapshot = { owner: null, byCourseId: null };
const CourseProgressContext = createContext<Map<number, number> | null>(null);

export function CourseProgressProvider({ children }: Readonly<{ children: React.ReactNode }>) {
	const jwt = useJWT();
	const [{ owner, byCourseId }, setSnapshot] = useState(NO_PROGRESS);

	useEffect(() => {
		if (!jwt) {
			setSnapshot(NO_PROGRESS);
			return;
		}

		let active = true;
		Promise.all([getAllCourseLessons(jwt), getUserLessonProgress(undefined, jwt)])
			.then(([lessons, progress]) => {
				if (active)
					setSnapshot({ owner: jwt, byCourseId: calculateCourseProgressById(lessons, progress) });
			})
			.catch((error) => console.error("Could not load course progress", error));
		return () => {
			active = false;
		};
	}, [jwt]);

	return (
		<CourseProgressContext.Provider value={owner === jwt ? byCourseId : null}>
			{children}
		</CourseProgressContext.Provider>
	);
}

export function useCourseProgress() {
	return useContext(CourseProgressContext);
}
