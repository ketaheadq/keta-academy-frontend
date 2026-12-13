"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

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
 * presses play: until then the page shows the video's cover image with a play button.
 */
export default function LessonVideo({
	videoId,
	title,
	onEnded,
}: Readonly<{ videoId: string; title: string; onEnded: () => void }>) {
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
						className="group absolute inset-0 flex items-center justify-center"
					>
						<Image
							src={`https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`}
							alt=""
							fill
							priority
							sizes="(min-width: 1024px) 66vw, 100vw"
							className="object-cover"
						/>
						<span className="bg-primary text-primary-foreground relative flex size-16 items-center justify-center rounded-full shadow-lg transition-transform group-hover:scale-105">
							<Play className="size-7 translate-x-0.5" fill="currentColor" aria-hidden="true" />
						</span>
					</button>
				)}
			</div>
		</>
	);
}
