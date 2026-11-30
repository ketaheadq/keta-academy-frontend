"use client";

import { BookOpen, Eye, Play, Target, Video } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DetailLoadingSkeleton } from "@/components/shared/loading-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import ShareButton from "@/components/ui/share-button";
import { DURATION, EASE_OUT } from "@/lib/motion";
import type { StrapiVideo } from "@/lib/strapi";
import { extractYouTubeVideoId } from "@/lib/utils";

interface VideoPageProps {
	video: StrapiVideo;
}

export default function VideoPage({ video }: Readonly<VideoPageProps>) {
	const router = useRouter();
	const pathname = usePathname();
	// Read here, not in the page: a page that reads the query string is rendered on every
	// request, and this route is served from cache. Render inside a Suspense boundary.
	const currentVideoSlug = useSearchParams().get("video");

	// Memoize all videos to prevent re-creation on every render
	const allVideos = useMemo(() => {
		return [video, ...(video.related_datas || [])];
	}, [video]);

	const [currentVideo, setCurrentVideo] = useState<StrapiVideo | null>(null);

	useEffect(() => {
		const targetVideo = currentVideoSlug
			? allVideos.find((v) => v.slug === currentVideoSlug)
			: video; // Default to main video

		setCurrentVideo(targetVideo || video);
	}, [currentVideoSlug, video, allVideos]);

	function getYouTubeThumbnail(url: string): string {
		const videoId = extractYouTubeVideoId(url);
		return videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : "/placeholder.svg";
	}

	const getCurrentVideoUrl = () => {
		if (globalThis.window !== undefined) {
			return `${globalThis.window.location.origin}${pathname}?video=${currentVideo?.slug}`;
		}
		return "";
	};

	const handleVideoSelect = (selectedVideo: StrapiVideo) => {
		setCurrentVideo(selectedVideo);

		router.push(`${pathname}?video=${selectedVideo.slug}`, { scroll: false });
	};

	const handleNextVideo = () => {
		const currentIndex = allVideos.findIndex((v) => v.id === currentVideo?.id);
		if (currentIndex < allVideos.length - 1) {
			const nextVideo = allVideos[currentIndex + 1];
			setCurrentVideo(nextVideo);
			router.push(`${pathname}?video=${nextVideo.slug}`, { scroll: false });
		}
	};

	const handlePreviousVideo = () => {
		const currentIndex = allVideos.findIndex((v) => v.id === currentVideo?.id);
		if (currentIndex > 0) {
			const prevVideo = allVideos[currentIndex - 1];
			setCurrentVideo(prevVideo);
			router.push(`${pathname}?video=${prevVideo.slug}`, { scroll: false });
		}
	};

	if (!currentVideo) {
		return <DetailLoadingSkeleton showBreadcrumb={false} />;
	}

	const youtubeVideoId = extractYouTubeVideoId(currentVideo.href);

	return (
		<div>
			<div className="grid gap-6 lg:grid-cols-3">
				{/* Main Content - Video Player */}
				<div className="space-y-6 lg:col-span-2">
					<AnimatePresence mode="wait" initial={false}>
						<m.div
							key={currentVideo.id}
							initial={{ opacity: 0, x: 12 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -8 }}
							transition={{ duration: DURATION.base, ease: EASE_OUT }}
						>
							<Card className="overflow-hidden py-0">
								<CardContent className="p-0">
									<div className="bg-ink relative aspect-video overflow-hidden">
										{youtubeVideoId ? (
											<iframe
												key={currentVideo.id} // Force re-render when video changes
												width="100%"
												height="100%"
												src={`https://www.youtube.com/embed/${youtubeVideoId}`}
												title={currentVideo.title}
												allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
												allowFullScreen
												className="absolute inset-0 border-0"
											/>
										) : (
											<div className="absolute inset-0 flex items-center justify-center text-white">
												<div className="text-center">
													<p className="mb-2 text-lg">Video yüklenemedi</p>
													<p className="text-sm text-white/70">
														Video URL'si geçersiz: {currentVideo.href}
													</p>
												</div>
											</div>
										)}
									</div>
									<div className="p-5 sm:p-7">
										<div className="mb-4 flex items-center justify-between">
											<div className="flex-1">
												<h1 className="text-foreground mb-3 text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">
													{currentVideo.title}
												</h1>
												{currentVideo.isPopular && (
													<Badge variant="secondary" className="mb-2">
														Popüler
													</Badge>
												)}
											</div>
										</div>

										<div className="flex items-center justify-between">
											<div className="flex items-center space-x-4">
												<Button
													variant="outline"
													onClick={handlePreviousVideo}
													disabled={allVideos.findIndex((v) => v.id === currentVideo?.id) === 0}
												>
													Önceki
												</Button>
												<Button
													variant="outline"
													onClick={handleNextVideo}
													disabled={
														allVideos.findIndex((v) => v.id === currentVideo?.id) ===
														allVideos.length - 1
													}
												>
													Sonraki
												</Button>
											</div>

											<div className="flex items-center space-x-2">
												<ShareButton
													url={getCurrentVideoUrl()}
													title={currentVideo.title}
													description="Bu harika videoyu izle!"
												/>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>
						</m.div>
					</AnimatePresence>

					{/* Video Information */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center space-x-2">
								<BookOpen className="h-5 w-5" />
								<span>Bu Video Hakkında</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid gap-6 md:grid-cols-2">
								<div>
									<h3 className="text-foreground mb-2 font-semibold">Video Açıklaması</h3>
									<p className="text-muted-foreground mb-4">{currentVideo.title}</p>

									<div className="space-y-2">
										<div className="flex items-center space-x-2">
											<Eye className="text-muted-foreground h-4 w-4" />
											<span className="text-muted-foreground text-sm">
												Yayınlanma: {new Date(currentVideo.publishedAt).toLocaleDateString("tr-TR")}
											</span>
										</div>
										{currentVideo.isPopular && (
											<div className="flex items-center space-x-2">
												<Video className="text-electric h-4 w-4" />
												<span className="text-electric text-sm">Popüler İçerik</span>
											</div>
										)}
										{currentVideo.page && (
											<div className="flex items-center space-x-2">
												<Target className="text-muted-foreground h-4 w-4" />
												<span className="text-muted-foreground text-sm">
													Sayfa: {currentVideo.page.title}
												</span>
											</div>
										)}
										{video.related_datas && video.related_datas.length > 0 && (
											<div className="flex items-center space-x-2">
												<BookOpen className="text-muted-foreground h-4 w-4" />
												<span className="text-muted-foreground text-sm">
													{video.related_datas.length} İlgili Video
												</span>
											</div>
										)}
									</div>
								</div>

								<div>
									<div className="bg-secondary flex h-48 w-full items-center justify-center rounded-lg">
										<Image
											src={getYouTubeThumbnail(currentVideo.href)}
											alt={currentVideo.title}
											width={320}
											height={180}
											className="h-48 w-full rounded-lg object-cover"
											onError={(e) => {
												e.currentTarget.src = "/placeholder.svg";
											}}
										/>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Sidebar - Related Videos */}
				<div className="lg:col-span-1">
					<Card className="sticky top-[116px] overflow-hidden">
						<CardHeader>
							<CardTitle className="flex items-center justify-between">
								<span>Videolar</span>
								<Badge variant="secondary">{allVideos.length} Video</Badge>
							</CardTitle>
							<CardDescription>
								{video.related_datas && video.related_datas.length > 0
									? "Ana video ve ilgili videolar"
									: "Bu video"}
							</CardDescription>
						</CardHeader>
						<CardContent className="p-0">
							<ScrollArea className="h-96">
								<div className="space-y-3 p-4">
									{allVideos.map((videoItem, index) => (
										<div key={videoItem.documentId}>
											<button
												type="button"
												className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
													currentVideo?.id === videoItem.id
														? "border-primary bg-card shadow-[inset_3px_0_0_var(--color-accent)]"
														: "hover:border-border hover:bg-secondary border-transparent"
												}`}
												onClick={() => handleVideoSelect(videoItem)}
											>
												<div className="flex items-start space-x-3">
													{/* Video Thumbnail */}
													<div className="shrink-0">
														<div className="bg-secondary relative h-12 w-16 overflow-hidden rounded">
															<Image
																src={getYouTubeThumbnail(videoItem.href)}
																alt={videoItem.title}
																fill
																sizes="64px"
																className="object-cover"
																onError={(e) => {
																	e.currentTarget.src = "/placeholder.svg";
																}}
															/>
															<div className="absolute inset-0 flex items-center justify-center">
																<Play className="h-4 w-4 text-white drop-shadow-lg" />
															</div>
														</div>
													</div>

													{/* Video Info */}
													<div className="min-w-0 flex-1">
														<div className="mb-1 flex items-start justify-between">
															<p className="text-foreground line-clamp-2 text-sm leading-tight font-medium">
																{videoItem.title}
															</p>
															{videoItem.isPopular && (
																<Badge variant="outline" className="ml-2 shrink-0 text-xs">
																	Popüler
																</Badge>
															)}
														</div>
														<p className="text-muted-foreground mb-1 text-xs">
															{index === 0 ? "Ana Video" : `İlgili Video ${index}`}
														</p>
														<p className="text-muted-foreground text-xs">
															{new Date(videoItem.publishedAt).toLocaleDateString("tr-TR")}
														</p>
													</div>
												</div>
											</button>
											{index < allVideos.length - 1 && <Separator className="my-3" />}
										</div>
									))}
								</div>
							</ScrollArea>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
