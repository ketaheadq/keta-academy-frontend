"use client";

import VideoCard from "@/components/shared/cards/video-card";
import type { CmsVideo } from "@/lib/cms";
import DynamicListing from "./dynamic-listing";

interface VideoListingProps {
	videos: CmsVideo[];
	title: React.ReactNode;
}

export default function VideoListing({ videos, title }: Readonly<VideoListingProps>) {
	return (
		<DynamicListing
			items={videos}
			title={title}
			renderItem={(video) => <VideoCard key={video.id} video={video} />}
			maxItems={3}
			gridColumns={{ md: 2, lg: 3 }}
		/>
	);
}
