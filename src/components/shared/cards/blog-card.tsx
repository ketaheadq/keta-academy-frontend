"use client";

import { ArrowUpRight, Calendar, FileText } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import type { StrapiBlog } from "@/lib/strapi";

interface BlogCardProps {
	blog: StrapiBlog;
}

export default function BlogCard({ blog }: Readonly<BlogCardProps>) {
	const href = `/sayfalar/${blog.page?.slug}/${blog.slug}`;
	const getContentPreview = (): string => {
		if (!blog.content?.length) return "İçerik mevcut";
		for (const block of blog.content) {
			const text = block.children?.find((child) => "text" in child && child.text?.trim());
			if (text && "text" in text && text.text) return text.text;
		}
		return "İçerik mevcut";
	};

	return (
		<Card className="group h-full gap-0 overflow-hidden py-0">
			<CardContent className="p-0">
				<div className="relative aspect-[2/1] overflow-hidden">
					<Image
						src={blog.image ? blog.image.url : "/images/blog.jpg"}
						alt={blog.image ? blog.image.alternativeText || blog.title : "Blog"}
						fill
						sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
						className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
						onError={(event) => {
							event.currentTarget.src = "/placeholder.svg";
						}}
					/>
					<div className="absolute top-3 left-3">
						<Badge>
							<Calendar />
							{new Date(blog.publishedAt).toLocaleDateString("tr-TR")}
						</Badge>
					</div>
					{blog.category && (
						<div className="absolute top-3 right-3">
							<Badge variant="default">
								<FileText />
								{blog.category}
							</Badge>
						</div>
					)}
				</div>
				<div className="p-5">
					<CardTitle className="group-hover:text-electric text-xl leading-snug tracking-[-0.035em] transition-colors">
						<Link href={href}>{blog.title}</Link>
					</CardTitle>
					<p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
						{getContentPreview()}
					</p>
					<Link
						href={href}
						className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}
					>
						Yazıyı oku <ArrowUpRight className="transition-transform group-hover:rotate-45" />
					</Link>
				</div>
			</CardContent>
		</Card>
	);
}
