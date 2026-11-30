"use client";

import { ArrowRight, CalendarDays, ClipboardCheck, GraduationCap, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { hedefTitle } from "@/lib/onboarding";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

/** The student's saved grade and goal, read after hydration so server and client render alike. */
function useProfile() {
	const user = useAuthStore((state) => state.user);
	const [ready, setReady] = useState(false);
	useEffect(() => setReady(true), []);
	if (!ready || !user?.sinif) return null;
	return { sinif: user.sinif, hedef: user.hedef ?? null };
}

/** A camp that takes ön kayıt, slimmed down for the grade shortcuts. */
export type SinifKampi = { ad: string; href: string; siniflar: number[]; tarih: string };

/** Home, under the hero: shortcuts to the student's own grade, plus a camp open to it. */
export function ForYourGrade({ kamplar = [] }: Readonly<{ kamplar?: SinifKampi[] }>) {
	const profile = useProfile();
	if (!profile) return null;
	const kamp = kamplar.find((k) => k.siniflar.includes(profile.sinif));
	const exam =
		profile.hedef === "lgs" || profile.hedef === "yks" ? hedefTitle(profile.hedef) : null;
	return (
		<section aria-labelledby="for-your-grade" className="mb-12 sm:mb-16">
			<h2 id="for-your-grade" className="font-display text-2xl font-extrabold tracking-[-0.02em]">
				Senin için
			</h2>
			<div className={cn("mt-4 grid gap-3 sm:grid-cols-2", kamp && "lg:grid-cols-3")}>
				<Link
					href={`/kurslar?sinif=${profile.sinif}`}
					className="bg-card hover:border-primary/60 group flex items-center gap-4 rounded-2xl border p-5 transition-colors"
				>
					<span className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-xl">
						<Play className="size-5" aria-hidden="true" />
					</span>
					<span className="flex min-w-0 grow flex-col">
						<span className="font-semibold">{profile.sinif}. sınıf dersleri</span>
						<span className="text-muted-foreground text-sm">Sınıfının bütün konu anlatımları</span>
					</span>
					<ArrowRight
						className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-1"
						aria-hidden="true"
					/>
				</Link>
				<Link
					href="/deneme-sinavlari"
					className="bg-card hover:border-primary/60 group flex items-center gap-4 rounded-2xl border p-5 transition-colors"
				>
					<span className="bg-accent text-accent-foreground flex size-12 shrink-0 items-center justify-center rounded-xl">
						<ClipboardCheck className="size-5" aria-hidden="true" />
					</span>
					<span className="flex min-w-0 grow flex-col">
						<span className="font-semibold">
							{exam ? `${exam} denemeleri` : "Deneme sınavları"}
						</span>
						<span className="text-muted-foreground text-sm">Çöz, netini ve eksiklerini gör</span>
					</span>
					<ArrowRight
						className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-1"
						aria-hidden="true"
					/>
				</Link>
				{kamp && (
					<Link
						href={kamp.href}
						className="bg-card hover:border-primary/60 group flex items-center gap-4 rounded-2xl border p-5 transition-colors sm:col-span-2 lg:col-span-1"
					>
						<span className="bg-secondary text-primary flex size-12 shrink-0 items-center justify-center rounded-xl">
							<CalendarDays className="size-5" aria-hidden="true" />
						</span>
						<span className="flex min-w-0 grow flex-col">
							<span className="font-semibold">{kamp.ad}</span>
							<span className="text-muted-foreground text-sm">Kayıtlar açık · {kamp.tarih}</span>
						</span>
						<ArrowRight
							className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				)}
			</div>
		</section>
	);
}

/** Courses page without a grade filter: offer the student's own grade in one tap. */
export function GradeSuggestion({ activeGrade }: Readonly<{ activeGrade: number | null }>) {
	const profile = useProfile();
	if (!profile || activeGrade) return null;
	return (
		<p className="bg-secondary mb-8 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-5 py-4">
			<GraduationCap className="text-primary size-5 shrink-0" aria-hidden="true" />
			<span>{profile.sinif}. sınıftasın.</span>
			<Link
				href={`/kurslar?sinif=${profile.sinif}`}
				className="text-primary font-semibold hover:underline"
			>
				Sadece {profile.sinif}. sınıf derslerini göster
			</Link>
		</p>
	);
}

/** "Derslerim": the saved grade and goal, with a way to change them. */
export function ProfileSummary() {
	const user = useAuthStore((state) => state.user);
	const [ready, setReady] = useState(false);
	useEffect(() => setReady(true), []);
	if (!ready || !user) return null;
	return (
		<div className="bg-card mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-5 py-4">
			<GraduationCap className="text-primary size-5 shrink-0" aria-hidden="true" />
			<span className="font-semibold">
				{user.sinif ? `${user.sinif}. sınıf` : "Sınıf seçilmedi"}
				{user.hedef ? ` · ${hedefTitle(user.hedef)}` : ""}
			</span>
			<Link href="/hosgeldin" className="text-primary ml-auto font-semibold hover:underline">
				{user.sinif ? "Değiştir" : "Sınıfını seç"}
			</Link>
		</div>
	);
}
