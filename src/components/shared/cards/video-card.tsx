"use client";

import { ArrowUpRight, Calendar, Star } from "lucide-react";
import Link from "next/link";
import { VideoCover } from "@/components/features/course/video-cover";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { CmsVideo } from "@/lib/cms";

interface VideoCardProps {
	video: CmsVideo;
}

export default function VideoCard({ video }: Readonly<VideoCardProps>) {
	const href = video.page?.slug
		? `/sayfalar/${video.page.slug}/${video.slug}`
		: `/videolar/${video.slug}`;

	return (
		<Card className="group h-full gap-0 overflow-hidden py-0">
			<CardContent className="p-0">
				<div className="bg-ink relative aspect-video overflow-hidden">
					<VideoCover title={video.title} className="pt-14 sm:p-5 sm:pt-14" />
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
