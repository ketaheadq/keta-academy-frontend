"use client";

import { ArrowUpRight, Award, Calendar, FileText, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { CmsAdmissionScore } from "@/lib/cms";

interface AdmissionScoreCardProps {
	admissionScore: CmsAdmissionScore;
	showRelatedData?: boolean;
}

export default function AdmissionScoreCard({
	admissionScore,
	showRelatedData = false,
}: Readonly<AdmissionScoreCardProps>) {
	const content = admissionScore.content[0]?.children[0];
	const preview = content && "text" in content ? content.text : "Taban puanları ve detaylar mevcut";
	const pathname = usePathname();
	const href = `${pathname}/${admissionScore.slug}`;

	return (
		<Card className="group h-full gap-0 overflow-hidden py-0">
			<CardContent className="p-0">
				<div className="console relative p-5">
					<div className="flex items-start justify-between gap-4">
						<span className="bg-lime text-ink flex size-11 items-center justify-center rounded-xl">
							<Award className="size-5" />
						</span>
						{admissionScore.isPopular && (
							<Badge>
								<Star />
								Popüler
							</Badge>
						)}
					</div>
					<p className="mt-6 font-mono text-[0.58rem] tracking-[0.15em] text-white/60 uppercase">
						Taban puanı arşivi
					</p>
					<h3 className="mt-2 text-xl leading-snug font-semibold tracking-[-0.035em]">
						<Link href={href}>{admissionScore.title}</Link>
					</h3>
				</div>
				<div className="p-5">
					<p className="text-muted-foreground line-clamp-2 min-h-10 text-sm leading-relaxed">
						{preview}
					</p>
					<div className="text-muted-foreground mt-4 flex flex-wrap gap-4 font-mono text-[0.62rem]">
						<span className="flex items-center gap-1.5">
							<Calendar className="size-3.5" />
							{new Date(admissionScore.publishedAt).toLocaleDateString("tr-TR", {
								timeZone: "Europe/Istanbul",
							})}
						</span>
						<span className="flex items-center gap-1.5">
							<FileText className="size-3.5" />
							{admissionScore.content?.length || 0} bölüm
						</span>
						{showRelatedData && admissionScore.related_datas?.length ? (
							<span>{admissionScore.related_datas.length} ilgili veri</span>
						) : null}
					</div>
					<Link
						href={href}
						className="border-border mt-5 flex items-center justify-between border-t pt-4 text-sm font-semibold"
					>
						Detayları gör{" "}
						<ArrowUpRight className="text-electric size-4 transition-transform group-hover:rotate-45" />
					</Link>
				</div>
			</CardContent>
		</Card>
	);
}
