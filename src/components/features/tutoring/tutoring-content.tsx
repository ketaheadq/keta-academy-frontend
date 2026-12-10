"use client";

import { ArrowRight, Search, Users } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	EMPTY_RATING,
	type StrapiTutoringProfile,
	type TutorRatingSummary,
	tutorPath,
} from "@/lib/strapi";
import { RatingStars } from "./rating-stars";
import { TutorContactButtons } from "./tutor-contact-buttons";

function TutorCard({
	tutor,
	rating,
	phone,
}: Readonly<{ tutor: StrapiTutoringProfile; rating: TutorRatingSummary; phone?: string | null }>) {
	const href = tutorPath(tutor);
	const subjects = tutor.subjects ?? [];

	return (
		<article className="interactive-card glass group relative flex h-full flex-col overflow-hidden rounded-3xl transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1">
			<div className="flex items-start gap-4 p-5 pb-4 sm:p-6 sm:pb-5">
				<div className="relative size-16 shrink-0 sm:size-20">
					<Image
						src={tutor.profilePicture?.url || "/placeholder.svg"}
						alt=""
						fill
						sizes="(min-width: 640px) 80px, 64px"
						className="border-card rounded-2xl border-4 object-cover"
						onError={(event) => {
							event.currentTarget.src = "/placeholder.svg";
						}}
					/>
				</div>
				<div className="min-w-0 flex-1">
					<h3 className="group-hover:text-electric text-xl font-semibold tracking-[-0.035em] transition-colors">
						<Link href={href} className="after:absolute after:inset-0">
							{tutor.name}
						</Link>
					</h3>
					<p className="text-muted-foreground mt-1 text-sm font-medium">{tutor.title}</p>
					<div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
						{rating.count > 0 ? (
							<>
								<RatingStars value={rating.average} />
								<span className="font-semibold">{rating.average.toLocaleString("tr-TR")}</span>
								<span className="text-muted-foreground">({rating.count})</span>
							</>
						) : (
							<span className="text-muted-foreground">Henüz değerlendirme yok</span>
						)}
					</div>
				</div>
			</div>

			{subjects.length > 0 && (
				<div className="flex flex-wrap gap-1.5 px-5 pb-4 sm:px-6">
					{subjects.slice(0, 3).map((subject) => (
						<Badge key={subject.slug} variant="secondary">
							{subject.title}
						</Badge>
					))}
					{subjects.length > 3 && <Badge variant="outline">+{subjects.length - 3} ders</Badge>}
				</div>
			)}

			<div
				className={`grid gap-2 px-5 pb-5 sm:px-6 ${rating.satisfaction !== null ? "grid-cols-3" : "grid-cols-2"}`}
			>
				{rating.satisfaction !== null && (
					<div className="bg-muted rounded-xl px-2 py-3 text-center">
						<div className="text-lg font-semibold">%{rating.satisfaction}</div>
						<div className="text-muted-foreground mt-1 font-mono text-[0.55rem] uppercase">
							Memnuniyet
						</div>
					</div>
				)}
				<div className="bg-muted rounded-xl px-2 py-3 text-center">
					<div className="text-lg font-semibold">{tutor.studentCount}</div>
					<div className="text-muted-foreground mt-1 font-mono text-[0.55rem] uppercase">
						Öğrenci
					</div>
				</div>
				<div className="bg-muted rounded-xl px-2 py-3 text-center">
					<div className="text-lg font-semibold">{tutor.exprienceYears}</div>
					<div className="text-muted-foreground mt-1 font-mono text-[0.55rem] uppercase">
						Yıl deneyim
					</div>
				</div>
			</div>

			<div className="mt-auto px-5 pb-5 sm:px-6 sm:pb-6">
				<div className="border-border mb-4 flex items-end justify-between gap-3 border-t pt-4">
					<div className="text-2xl font-semibold tracking-[-0.04em]">
						₺{tutor.price}
						<span className="text-muted-foreground ml-1 text-xs font-normal">/ saat</span>
					</div>
					<span
						className="text-muted-foreground flex items-center gap-1 text-xs font-semibold"
						aria-hidden="true"
					>
						Profili gör{" "}
						<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
					</span>
				</div>
				<TutorContactButtons tutorName={tutor.name} phone={phone} compact />
			</div>
		</article>
	);
}

export default function TutoringContent({
	data,
	ratings,
	fallbackPhone,
}: Readonly<{
	data: StrapiTutoringProfile[];
	ratings: Record<string, TutorRatingSummary>;
	fallbackPhone?: string | null;
}>) {
	const tutors = data;
	const ratingOf = (tutor: StrapiTutoringProfile) => ratings[tutor.documentId] ?? EMPTY_RATING;
	const [selectedSubject, setSelectedSubject] = useState("all");
	const [searchQuery, setSearchQuery] = useState("");
	const [sortBy, setSortBy] = useState("rating");

	const subjects = [
		{ id: "all", name: "Tüm dersler", count: tutors.length },
		...tutors.reduce<{ id: string; name: string; count: number }[]>((acc, tutor) => {
			tutor.subjects.forEach((subject) => {
				const existing = acc.find((item) => item.id === subject.slug);
				if (existing) existing.count++;
				else acc.push({ id: subject.slug, name: subject.title, count: 1 });
			});
			return acc;
		}, []),
	];

	const filteredTutors = tutors
		.filter((tutor) => {
			const matchesSubject =
				selectedSubject === "all" ||
				tutor.subjects.some((subject) => subject.slug === selectedSubject);
			const query = searchQuery.toLocaleLowerCase("tr-TR");
			const matchesSearch =
				tutor.name.toLocaleLowerCase("tr-TR").includes(query) ||
				tutor.title.toLocaleLowerCase("tr-TR").includes(query) ||
				(tutor.experties ?? "").toLocaleLowerCase("tr-TR").includes(query);
			return matchesSubject && matchesSearch;
		})
		.sort((a, b) => {
			switch (sortBy) {
				case "rating":
					return ratingOf(b).average - ratingOf(a).average || ratingOf(b).count - ratingOf(a).count;
				case "price":
					return a.price - b.price;
				case "experience":
					return b.exprienceYears - a.exprienceYears;
				default:
					return 0;
			}
		});

	return (
		<div id="ogretmenler" className="scroll-mt-28">
			<h2 className="sr-only">Öğretmenler</h2>
			<div className="bg-card mb-5 rounded-2xl border p-4 sm:p-5">
				<div className="flex flex-col gap-5">
					<fieldset className="flex flex-wrap gap-2">
						<legend className="sr-only">Ders alanına göre filtrele</legend>
						{subjects.map((subject) => (
							<button
								key={subject.id}
								type="button"
								aria-pressed={selectedSubject === subject.id}
								onClick={() => setSelectedSubject(subject.id)}
								className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors ${
									selectedSubject === subject.id
										? "border-primary bg-primary text-primary-foreground"
										: "bg-secondary text-muted-foreground hover:border-border hover:text-foreground border-transparent"
								}`}
							>
								{subject.name}{" "}
								<span className="font-mono text-[0.6rem] opacity-60">{subject.count}</span>
							</button>
						))}
					</fieldset>
					<div className="grid gap-3 sm:grid-cols-[1fr_220px]">
						<div className="relative min-w-0">
							<Search
								className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2"
								aria-hidden="true"
							/>
							<Input
								aria-label="Öğretmen ara"
								placeholder="Öğretmen ara..."
								value={searchQuery}
								onChange={(event) => setSearchQuery(event.target.value)}
								className="pl-10"
							/>
						</div>
						<select
							aria-label="Öğretmen sıralama"
							value={sortBy}
							onChange={(event) => setSortBy(event.target.value)}
							className="border-input bg-card focus:ring-ring/50 h-11 min-w-0 rounded-lg border px-3 text-sm focus:ring-[3px] focus:outline-none"
						>
							<option value="rating">Puana göre</option>
							<option value="price">Fiyata göre</option>
							<option value="experience">Deneyime göre</option>
						</select>
					</div>
				</div>
			</div>

			<div className="mb-5 flex items-center justify-between">
				<p className="text-muted-foreground font-mono text-[0.62rem] tracking-[0.12em] uppercase">
					{filteredTutors.length} eğitmen
				</p>
				<span className="text-muted-foreground font-mono text-[0.58rem] tracking-[0.12em] uppercase">
					Keta / Özel ders
				</span>
			</div>

			<AnimatePresence mode="wait" initial={false}>
				<m.div
					key={`${selectedSubject}|${sortBy}`}
					variants={{
						hidden: {},
						shown: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } },
					}}
					initial="hidden"
					animate="shown"
					exit={{ opacity: 0, transition: { duration: 0.1 } }}
					className="grid gap-5 lg:grid-cols-2"
				>
					{filteredTutors.map((tutor) => (
						<m.div
							key={tutor.id}
							variants={{ hidden: { opacity: 0, y: 12 }, shown: { opacity: 1, y: 0 } }}
						>
							<TutorCard
								tutor={tutor}
								rating={ratingOf(tutor)}
								phone={tutor.phone || fallbackPhone}
							/>
						</m.div>
					))}
				</m.div>
			</AnimatePresence>

			{filteredTutors.length === 0 && (
				<div className="bg-card rounded-2xl border px-6 py-14 text-center">
					<span className="bg-muted mx-auto flex size-14 items-center justify-center rounded-2xl">
						<Users className="text-muted-foreground size-6" />
					</span>
					<h3 className="mt-5 text-2xl font-semibold tracking-[-0.04em]">Eğitmen bulunamadı</h3>
					<p className="text-muted-foreground mx-auto mt-2 max-w-md">
						Arama ölçütlerini değiştir veya tüm eğitmenleri görüntüle.
					</p>
					<Button
						className="mt-6"
						onClick={() => {
							setSelectedSubject("all");
							setSearchQuery("");
						}}
					>
						Filtreleri temizle
					</Button>
				</div>
			)}
		</div>
	);
}
