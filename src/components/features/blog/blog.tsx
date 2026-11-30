"use client";

import { ArrowUpRight, Calendar, Clock, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import BlogRichTextRenderer from "@/components/features/blog/blog-rich-text-renderer";
import ShareComponent from "@/components/ui/share-component";
import type { StrapiBlock, StrapiBlog } from "@/lib/strapi";

interface BlogPageProps {
	blog: StrapiBlog;
}

export default function BlogPage({ blog }: Readonly<BlogPageProps>) {
	const formatDate = (dateString: string) =>
		new Date(dateString).toLocaleDateString("tr-TR", {
			year: "numeric",
			month: "long",
			day: "numeric",
		});
	const getReadingTime = (content: StrapiBlock[]) => {
		let wordCount = 0;
		content.forEach((block) => {
			block.children?.forEach((child) => {
				if ("text" in child && child.text) wordCount += child.text.split(" ").length;
			});
		});
		return Math.max(1, Math.ceil(wordCount / 200));
	};

	return (
		<div>
			<article>
				<header className="mx-auto mb-8 max-w-5xl">
					<div className="flex flex-wrap items-center gap-2">
						{blog.category && (
							<span className="bg-accent rounded-md px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.08em] text-[#171a15] uppercase">
								{blog.category}
							</span>
						)}
						<span className="eyebrow">KetaLearn / Yazı</span>
					</div>
					<h1 className="mt-5 max-w-4xl text-4xl leading-[1.02] font-semibold tracking-[-0.055em] text-balance sm:text-5xl lg:text-6xl">
						{blog.title}
					</h1>
					<div className="border-border mt-7 flex flex-col gap-5 border-y py-4 sm:flex-row sm:items-center sm:justify-between">
						<div className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
							<span className="flex items-center gap-2">
								<Calendar className="text-electric size-4" />
								{formatDate(blog.publishedAt)}
							</span>
							<span className="flex items-center gap-2">
								<Clock className="text-electric size-4" />
								{getReadingTime(blog.content)} dk okuma
							</span>
							<span className="flex items-center gap-2">
								<User className="text-electric size-4" />
								KetaLearn
							</span>
						</div>
						<ShareComponent />
					</div>
				</header>

				{blog.image && (
					<div className="bg-secondary relative mx-auto mb-10 aspect-[16/8] max-w-5xl overflow-hidden rounded-2xl border">
						<Image
							src={blog.image.url}
							alt={blog.image.alternativeText || blog.title}
							fill
							sizes="(min-width: 1280px) 1120px, 100vw"
							className="object-cover"
							onError={(event) => {
								event.currentTarget.src = "/placeholder.svg";
							}}
							priority
						/>
					</div>
				)}

				<div className="bg-card mx-auto max-w-3xl rounded-2xl border px-5 py-8 sm:px-10 sm:py-12">
					<BlogRichTextRenderer content={blog.content} />
				</div>
			</article>

			<footer className="console holo-edge relative mx-auto mt-10 flex max-w-3xl flex-col gap-6 rounded-[2rem] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
				<div>
					<p className="font-mono text-[0.6rem] tracking-[0.15em] text-[#c9f66f] uppercase">
						Öğrenmeye devam
					</p>
					<h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em]">
						Bir sonraki adımı keşfet.
					</h2>
					<Link
						href="/kurslar"
						className="mt-3 inline-flex items-center gap-2 text-sm text-white/60 hover:text-[#c9f66f]"
					>
						Ders arşivine göz at <ArrowUpRight className="size-4" />
					</Link>
				</div>
				<ShareComponent className="[&_button]:text-white [&_button]:hover:bg-white/10" />
			</footer>
		</div>
	);
}
