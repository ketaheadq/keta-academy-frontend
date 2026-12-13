"use client";

import { ArrowUpRight, Calendar, Play, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { CmsVideo } from "@/lib/cms";
import { extractYouTubeVideoId } from "@/lib/utils";

interface VideoCardProps {
	video: CmsVideo;
}

export default function VideoCard({ video }: Readonly<VideoCardProps>) {
	const href = video.page?.slug
		? `/sayfalar/${video.page.slug}/${video.slug}`
		: `/videolar/${video.slug}`;
	const videoId = extractYouTubeVideoId(video.href);
	const thumbnailUrl = videoId
		? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
		: "/placeholder.svg";

	return (
		<Card className="group h-full gap-0 overflow-hidden py-0">
			<CardContent className="p-0">
				<div className="bg-ink relative aspect-video overflow-hidden">
					<Image
						src={thumbnailUrl}
						alt={video.title}
						width={1280}
						height={720}
						className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
						onError={(event) => {
							event.currentTarget.src = "/placeholder.svg";
						}}
					/>
					<span className="absolute inset-0 flex items-center justify-center">
						<span className="bg-lime text-ink flex size-14 items-center justify-center rounded-full shadow-xl transition-transform duration-300 group-hover:scale-110">
							<Play className="ml-0.5 size-5 fill-current" />
						</span>
					</span>
					<div className="absolute top-3 left-3">
						<Badge>
							<Calendar />
							{new Date(video.publishedAt).toLocaleDateString("tr-TR", {
								timeZone: "Europe/Istanbul",
							})}
						</Badge>
					</div>
					{video.isPopular && (
						<div className="absolute top-3 right-3">
							<Badge>
								<Star />
								Popüler
							</Badge>
						</div>
					)}
				</div>
				<div className="p-5">
					<h3 className="group-hover:text-electric line-clamp-2 text-xl leading-snug font-semibold tracking-[-0.035em] transition-colors">
						<Link href={href}>{video.title}</Link>
					</h3>
					{video.page && (
						<p className="text-muted-foreground mt-2 font-mono text-[0.62rem] uppercase">
							{video.page.title}
						</p>
					)}
					<Link
						href={href}
						className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}
					>
						Videoyu izle <ArrowUpRight className="transition-transform group-hover:rotate-45" />
					</Link>
				</div>
			</CardContent>
		</Card>
	);
}
