"use client";

import { createContext, useContext } from "react";

/** The lesson the course player has open: its id, and whether it has a video. */
export const OpenLessonContext = createContext<{ lessonId: string; hasVideo: boolean } | null>(
	null,
);

/**
 * Whose video the open lesson is. The lesson's page brings its channel; while another lesson is
 * open and its page has not arrived yet, the line names no channel.
 */
export function VideoCredit({
	lessonId,
	channel,
}: Readonly<{ lessonId?: string; channel: { name: string; url: string } | null }>) {
	const open = useContext(OpenLessonContext);
	if (!open?.hasVideo) return null;
	return (
		<p className="text-muted-foreground mt-2 text-sm">
			{channel && open.lessonId === lessonId ? (
				<>
					Video:{" "}
					<a
						href={channel.url}
						target="_blank"
						rel="noopener noreferrer"
						className="text-foreground font-semibold underline underline-offset-4"
					>
						{channel.name}
					</a>{" "}
					(YouTube). Hakları kanal sahibine aittir.
				</>
			) : (
				"Video, yayınlandığı YouTube kanalından gösterilir; hakları kanal sahibine aittir."
			)}
		</p>
	);
}
