"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { VideoCover } from "./video-cover";

interface YouTubePlayer {
	destroy: () => void;
}

type YouTubeWindow = Window & {
	YT?: {
		Player?: new (
			iframe: HTMLIFrameElement,
			options: { events: { onStateChange: (event: { data: number }) => void } },
		) => YouTubePlayer;
		PlayerState: { ENDED: number };
	};
	onYouTubeIframeAPIReady?: () => void;
};

/**
 * The lesson's YouTube video. The player (about 1 MB of script) is loaded only when the visitor
 * presses play: until then the page shows a cover of our own with a play button.
 */
export default function LessonVideo({
	videoId,
	title,
	label,
	color,
	onEnded,
}: Readonly<{
	videoId: string;
	title: string;
	/** Small line over the title on the cover, such as the course. */
	label?: string;
	/** The cover's background: the subject's colour. */
	color?: string;
	onEnded: () => void;
}>) {
	const container = useRef<HTMLDivElement>(null);
	const onEndedRef = useRef(onEnded);
	const [started, setStarted] = useState(false);

	useEffect(() => {
		onEndedRef.current = onEnded;
	}, [onEnded]);

	useEffect(() => {
		const host = container.current;
		if (!host || !started) return;

		const browser = window as YouTubeWindow;
		// The visitor has just pressed play, so the video starts by itself.
		const params = new URLSearchParams({
			enablejsapi: "1",
			origin: browser.location.origin,
			autoplay: "1",
		});
		const iframe = document.createElement("iframe");
		iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params}`;
		iframe.title = title;
		iframe.allow =
			"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
		iframe.allowFullscreen = true;
		iframe.className = "absolute inset-0 h-full w-full border-0";

		let active = true;
		let player: YouTubePlayer | undefined;
		const previousReady = browser.onYouTubeIframeAPIReady;
		const attachPlayer = () => {
			const api = browser.YT;
			if (!active || player || !api?.Player) return;
			player = new api.Player(iframe, {
				events: {
					onStateChange: ({ data }) => {
						if (active && data === api.PlayerState.ENDED) onEndedRef.current();
					},
				},
			});
		};
		const handleReady = () => {
			previousReady?.();
			attachPlayer();
		};
		browser.onYouTubeIframeAPIReady = handleReady;
		host.appendChild(iframe);
		attachPlayer();

		return () => {
			active = false;
			if (browser.onYouTubeIframeAPIReady === handleReady) {
				browser.onYouTubeIframeAPIReady = previousReady;
			}
			player?.destroy();
			iframe.remove();
		};
	}, [started, title, videoId]);

	return (
		<>
			{started && <Script src="https://www.youtube.com/iframe_api" strategy="afterInteractive" />}
			<div ref={container} className="relative aspect-video overflow-hidden rounded-t-lg bg-black">
				{!started && (
					<button
						type="button"
						onClick={() => setStarted(true)}
						aria-label={`Videoyu oynat: ${title}`}
						className="group absolute inset-0"
					>
						<VideoCover title={title} label={label} color={color} />
					</button>
				)}
			</div>
		</>
	);
}
