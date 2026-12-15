"use client";

import { BadgeCheck, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ReviewListSkeleton } from "@/components/shared/loading-skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
	deleteTutorReview,
	EMPTY_RATING,
	getMyTutorReview,
	getTutorReviews,
	ReviewApiError,
	saveTutorReview,
	type TutorRatingSummary,
	type TutorReview,
} from "@/lib/cms";
import { cn } from "@/lib/utils";
import { useIsAuthenticated, useJWT } from "@/stores/auth-store";
import { RatingStars } from "./rating-stars";

const RATING_LABELS = ["", "Çok kötü", "Kötü", "Orta", "İyi", "Mükemmel"];
const GENERIC_ERROR = "Bir sorun oluştu, lütfen tekrar deneyin.";

function StarInput({
	value,
	onChange,
}: Readonly<{ value: number; onChange: (v: number) => void }>) {
	const [hover, setHover] = useState(0);
	const shown = hover || value;
	return (
		<div className="flex items-center gap-3">
			<fieldset className="flex gap-1" onMouseLeave={() => setHover(0)}>
				<legend className="sr-only">Puanınız</legend>
				{[1, 2, 3, 4, 5].map((n) => (
					<button
						key={n}
						type="button"
						aria-label={`${n} yıldız`}
						aria-pressed={value === n}
						onClick={() => onChange(n)}
						onMouseEnter={() => setHover(n)}
						className="focus-visible:ring-primary rounded p-0.5 focus-visible:ring-2 focus-visible:outline-none"
					>
						<Star
							className={cn(
								"h-8 w-8 transition-colors",
								n <= shown ? "fill-amber-400 text-amber-400" : "text-amber-300",
							)}
						/>
					</button>
				))}
			</fieldset>
			<span className="text-muted-foreground text-sm">{RATING_LABELS[shown]}</span>
		</div>
	);
}

export function TutorReviews({
	tutorDocumentId,
	tutorName,
}: Readonly<{ tutorDocumentId: string; tutorName: string }>) {
	const jwt = useJWT();
	const isAuthenticated = useIsAuthenticated();
	const router = useRouter();
	const [reviews, setReviews] = useState<TutorReview[]>([]);
	const [summary, setSummary] = useState<TutorRatingSummary>(EMPTY_RATING);
	const [rating, setRating] = useState(0);
	const [comment, setComment] = useState("");
	const [hasReview, setHasReview] = useState(false);
	const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
	const [isLoading, setIsLoading] = useState(true);
	// null until the server has said whether a paid lesson is on record for this member.
	const [hasLessonRecord, setHasLessonRecord] = useState<boolean | null>(null);
	const [code, setCode] = useState("");
	const [errorText, setErrorText] = useState("");

	const loadReviews = useCallback(async () => {
		setIsLoading(true);
		try {
			const response = await getTutorReviews(tutorDocumentId);
			setReviews(response.data);
			setSummary(response.meta);
		} catch (error) {
			console.error("Could not load reviews", error);
		} finally {
			setIsLoading(false);
		}
	}, [tutorDocumentId]);

	useEffect(() => {
		void loadReviews();
	}, [loadReviews]);

	useEffect(() => {
		if (!jwt) return;
		getMyTutorReview(tutorDocumentId, jwt)
			.then(({ review, hasLessonRecord: onRecord }) => {
				setHasLessonRecord(onRecord);
				setHasReview(Boolean(review));
				if (review) {
					setRating(review.rating);
					setComment(review.comment);
				}
			})
			.catch((error) => console.error("Could not load your review", error));
	}, [jwt, tutorDocumentId]);

	const needsCode = hasLessonRecord === false;

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!jwt || !rating) return;
		setStatus("saving");
		try {
			await saveTutorReview(tutorDocumentId, { rating, comment, ...(needsCode && { code }) }, jwt);
			setHasReview(true);
			setHasLessonRecord(true);
			setStatus("saved");
			await loadReviews();
			router.refresh(); // re-render the server-side rating in the profile header
		} catch (error) {
			// 422: the lesson code is missing, wrong or used; the server says which.
			const refused = error instanceof ReviewApiError && error.status === 422;
			setErrorText(refused ? error.message : GENERIC_ERROR);
			if (refused) setHasLessonRecord(false);
			setStatus("error");
		}
	};

	const remove = async () => {
		if (!jwt) return;
		setStatus("saving");
		try {
			await deleteTutorReview(tutorDocumentId, jwt);
			setHasReview(false);
			setRating(0);
			setComment("");
			setStatus("idle");
			await loadReviews();
			router.refresh(); // re-render the server-side rating in the profile header
		} catch {
			setErrorText(GENERIC_ERROR);
			setStatus("error");
		}
	};

	let submitLabel = hasReview ? "Güncelle" : "Gönder";
	if (status === "saving") submitLabel = "Kaydediliyor...";

	return (
		<section
			aria-labelledby="reviews-title"
			className="bg-card scroll-mt-28 rounded-2xl border p-5 sm:p-7"
		>
			<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
				<div>
					<h2
						id="reviews-title"
						className="text-foreground scroll-mt-28 text-2xl font-semibold tracking-[-0.04em]"
					>
						Öğrenci Değerlendirmeleri
					</h2>
					{isLoading && (
						<div className="mt-3 space-y-2">
							<Skeleton className="h-7 w-32" />
							<Skeleton className="h-4 w-48" />
						</div>
					)}
					{!isLoading && summary.count > 0 && (
						<div className="mt-2 flex flex-wrap items-center gap-2">
							<span className="text-foreground text-2xl font-bold">
								{summary.average.toLocaleString("tr-TR")}
							</span>
							<RatingStars value={summary.average} starClassName="h-5 w-5" />
							<span className="text-muted-foreground text-sm">({summary.count} değerlendirme)</span>
						</div>
					)}
					{!isLoading && summary.count === 0 && (
						<p className="text-muted-foreground mt-1 text-sm">Henüz değerlendirme yok.</p>
					)}
					<p className="text-muted-foreground mt-2 max-w-prose text-sm">
						Yalnızca bu öğretmenden ücretli ders aldığı kayıtlarımızla doğrulanan üyelerin
						değerlendirmeleri yayımlanır; olumlu ya da olumsuz ayrımı yapılmaz.
					</p>
				</div>
				{!isLoading && summary.satisfaction !== null && (
					<div className="bg-accent/20 rounded-xl px-4 py-3 text-center">
						<div className="text-primary text-xl font-bold">%{summary.satisfaction}</div>
						<div className="text-muted-foreground text-xs">Memnuniyet</div>
					</div>
				)}
			</div>

			{/* Form */}
			{isAuthenticated && jwt ? (
				<form onSubmit={submit} className="bg-muted/50 mb-8 rounded-2xl border p-4 sm:p-5">
					<h3 className="text-foreground mb-3 font-semibold">
						{hasReview
							? "Değerlendirmenizi güncelleyin"
							: `${tutorName} hakkında ne düşünüyorsunuz?`}
					</h3>
					<StarInput
						value={rating}
						onChange={(value) => {
							setRating(value);
							setStatus("idle");
						}}
					/>
					<label htmlFor="review-comment" className="sr-only">
						Yorumunuz
					</label>
					<Textarea
						id="review-comment"
						value={comment}
						onChange={(e) => {
							setComment(e.target.value);
							setStatus("idle");
						}}
						maxLength={1000}
						rows={3}
						placeholder="Deneyiminizi diğer öğrenci ve velilerle paylaşın (isteğe bağlı)"
						className="bg-card mt-3"
					/>
					{needsCode && (
						<div className="mt-3">
							<label htmlFor="review-code" className="text-foreground text-sm font-medium">
								Değerlendirme kodu
							</label>
							<Input
								id="review-code"
								value={code}
								onChange={(e) => {
									setCode(e.target.value);
									setStatus("idle");
								}}
								maxLength={20}
								autoComplete="off"
								autoCapitalize="characters"
								spellCheck={false}
								placeholder="XXXX-XXXX-XXXX"
								aria-describedby="review-code-help"
								className="bg-card mt-1.5 max-w-60 font-mono uppercase placeholder:normal-case"
							/>
							<p id="review-code-help" className="text-muted-foreground mt-1.5 text-sm">
								Ücretli dersinizden sonra size verilen tek kullanımlık kod.
								{hasReview && " Kodu girene kadar değerlendirmeniz sitede görünmez."}
							</p>
						</div>
					)}
					<div className="mt-3 flex flex-wrap items-center gap-3">
						<Button
							type="submit"
							disabled={!rating || (needsCode && !code.trim()) || status === "saving"}
						>
							{submitLabel}
						</Button>
						{hasReview && (
							<Button type="button" variant="ghost" onClick={remove} disabled={status === "saving"}>
								Değerlendirmemi sil
							</Button>
						)}
						{status === "saved" && (
							<output className="text-primary text-sm font-medium">
								Teşekkürler, değerlendirmeniz kaydedildi.
							</output>
						)}
						{status === "error" && (
							<span role="alert" className="text-destructive text-sm">
								{errorText}
							</span>
						)}
					</div>
				</form>
			) : (
				<div className="bg-accent/10 mb-8 rounded-xl border p-4 text-sm">
					Değerlendirme yapmak için{" "}
					<Link href="/giris" className="text-primary font-medium underline">
						giriş yapın
					</Link>{" "}
					veya{" "}
					<Link href="/kayit-ol" className="text-primary font-medium underline">
						üye olun
					</Link>
					.
				</div>
			)}

			{/* List */}
			{isLoading && <ReviewListSkeleton />}
			{!isLoading && reviews.length > 0 && (
				<ul className="space-y-3">
					{reviews.map((review) => (
						<li key={`${review.author}-${review.updatedAt}`} className="rounded-xl border p-4">
							<div className="mb-1 flex flex-wrap items-center gap-2">
								<RatingStars value={review.rating} />
								<span className="text-foreground text-sm font-medium">{review.author}</span>
								<span className="text-muted-foreground text-xs">
									{new Date(review.updatedAt).toLocaleDateString("tr-TR")}
								</span>
								{review.verified && (
									<span className="text-primary inline-flex items-center gap-1 text-xs font-medium">
										<BadgeCheck className="size-3.5" aria-hidden="true" /> Ders kaydı doğrulandı
									</span>
								)}
							</div>
							{review.comment && (
								<p className="text-muted-foreground text-sm whitespace-pre-line">
									{review.comment}
								</p>
							)}
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
