import type { CSSProperties, ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Placeholders in the shape of what they stand for, so nothing moves when the content comes.
 *
 * Cards carry the same `--card` index as CardReveal: the shimmer runs across a row in the order the
 * real cards enter it.
 */

export const times = (count: number) => Array.from({ length: count }, (_, index) => index);

const place = (index: number) => ({ "--card": index % 3 }) as CSSProperties;

/** Announces the wait. It comes in after a moment, so a quick answer never flashes a skeleton. */
export function LoadingRegion({
	label,
	className,
	children,
}: Readonly<{ label: string; className?: string; children: ReactNode }>) {
	return (
		<output aria-label={label} aria-busy="true" className={cn("skeleton-in block", className)}>
			<span className="sr-only">{label}</span>
			{children}
		</output>
	);
}

export function TextLines({
	lines = 3,
	className,
}: Readonly<{ lines?: number; className?: string }>) {
	return (
		<div className={cn("space-y-3", className)}>
			{times(lines).map((item) => (
				<Skeleton
					key={item}
					className={cn("h-4 rounded-md", item === lines - 1 ? "w-3/4" : "w-full")}
				/>
			))}
		</div>
	);
}

/** Stands for BreadcrumbNav. */
export function BreadcrumbSkeleton() {
	return (
		<div className="border-border bg-muted/35 mb-7 flex min-h-12 items-center gap-3 border-y px-3 py-2">
			<Skeleton className="h-3 w-20 rounded-md" />
			<Skeleton className="size-2 rounded-full" />
			<Skeleton className="h-3 w-36 rounded-md" />
		</div>
	);
}

/** Stands for PageHeader. */
export function PageHeaderSkeleton({ action = false }: Readonly<{ action?: boolean }>) {
	return (
		<div
			className={cn(
				"mb-8 flex flex-col gap-5 sm:mb-10",
				action && "lg:flex-row lg:items-end lg:justify-between",
			)}
		>
			<div className="w-full max-w-3xl">
				<Skeleton className="h-9 w-4/5 max-w-md sm:h-11" />
				<Skeleton className="mt-3 h-5 w-full max-w-2xl rounded-md" />
				<Skeleton className="mt-2 h-5 w-3/5 max-w-md rounded-md" />
			</div>
			{action && <Skeleton className="h-12 w-44 shrink-0" />}
		</div>
	);
}

/** A row of filter chips or tags. */
export function PillsSkeleton({
	count = 5,
	className,
}: Readonly<{ count?: number; className?: string }>) {
	return (
		<div className={cn("flex flex-wrap gap-2", className)}>
			{times(count).map((item) => (
				<Skeleton key={item} className={cn("h-9 rounded-lg", item % 2 ? "w-24" : "w-20")} />
			))}
		</div>
	);
}

/** A card led by a picture: courses and blog posts. */
function CoverCardSkeleton({ index }: Readonly<{ index: number }>) {
	return (
		<div
			style={place(index)}
			className="bg-card overflow-hidden rounded-[1.375rem] border shadow-[var(--shadow-float)]"
		>
			<Skeleton className="aspect-[16/9] w-full rounded-none" />
			<div className="flex flex-col gap-3 p-5">
				<Skeleton className="h-6 w-4/5 rounded-md" />
				<TextLines lines={2} />
				<Skeleton className="h-4 w-2/5 rounded-md" />
				<Skeleton className="h-10 w-full" />
			</div>
		</div>
	);
}

/** A card of text alone: exams, school exams and calculators. */
function TextCardSkeleton({ index }: Readonly<{ index: number }>) {
	return (
		<div style={place(index)} className="bg-card rounded-3xl border p-5 sm:p-6">
			<div className="mb-5 flex items-start justify-between gap-3">
				<Skeleton className="h-6 w-24 rounded-full" />
				<Skeleton className="size-9 rounded-full" />
			</div>
			<Skeleton className="h-6 w-4/5 rounded-md" />
			<TextLines lines={2} className="mt-4" />
			<Skeleton className="mt-6 h-4 w-1/2 rounded-md" />
		</div>
	);
}

export function CardGridSkeleton({
	count = 6,
	kind = "cover",
	className,
}: Readonly<{ count?: number; kind?: "cover" | "text"; className?: string }>) {
	const CardSkeleton = kind === "cover" ? CoverCardSkeleton : TextCardSkeleton;
	return (
		<div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
			{times(count).map((item) => (
				<CardSkeleton key={item} index={item} />
			))}
		</div>
	);
}

/** The course catalog's results: subjects, each with its courses. */
export function CatalogResultsSkeleton() {
	return (
		<div className="flex min-w-0 grow flex-col gap-12">
			{times(3).map((section) => (
				<div key={section} className="flex flex-col gap-5">
					<Skeleton className="h-7 w-48" />
					<CardGridSkeleton count={3} className="lg:grid-cols-2 xl:grid-cols-3" />
				</div>
			))}
		</div>
	);
}

/** A video with its text, and the list of lessons beside it. */
export function LessonSkeleton() {
	return (
		<div className="grid gap-6 lg:grid-cols-3">
			<div className="bg-card min-w-0 overflow-hidden rounded-3xl border lg:col-span-2">
				<Skeleton className="aspect-video w-full rounded-none" />
				<div className="p-4 sm:p-7">
					<TextLines lines={3} />
					<div className="mt-6 flex justify-between gap-3">
						<Skeleton className="h-10 w-28" />
						<Skeleton className="h-10 w-32" />
					</div>
				</div>
			</div>
			<div className="bg-card h-fit rounded-3xl border p-6">
				<Skeleton className="h-6 w-36 rounded-md" />
				<div className="mt-5 space-y-5">
					{times(7).map((item) => (
						<div key={item} className="flex items-center gap-3">
							<Skeleton className="size-6 shrink-0 rounded-full" />
							<div className="flex-1 space-y-2">
								<Skeleton className="h-4 w-full rounded-md" />
								<Skeleton className="h-3 w-1/3 rounded-md" />
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}

export function LessonLoadingSkeleton() {
	return (
		<LoadingRegion label="Ders yükleniyor">
			<LessonSkeleton />
		</LoadingRegion>
	);
}

/** Labelled fields and a button, in a card. */
export function FormCardSkeleton({
	fields = 3,
	className,
}: Readonly<{ fields?: number; className?: string }>) {
	return (
		<div className={cn("bg-card space-y-5 rounded-2xl border p-6 sm:p-8", className)}>
			{times(fields).map((item) => (
				<div key={item} className="space-y-2">
					<Skeleton className="h-4 w-28 rounded-md" />
					<Skeleton className="h-11 w-full" />
				</div>
			))}
			<Skeleton className="h-12 w-full" />
		</div>
	);
}

/** The sign-in page: what an account brings, and the form. */
export function SignInSkeleton() {
	return (
		<div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 xl:gap-16">
			<div className="bg-card hidden rounded-[2rem] border p-10 lg:block">
				<Skeleton className="h-11 w-40" />
				<Skeleton className="mt-14 h-14 w-4/5" />
				<Skeleton className="mt-3 h-14 w-3/5" />
				<TextLines lines={2} className="mt-6 max-w-md" />
				<div className="mt-12 space-y-6">
					{times(3).map((item) => (
						<div key={item} className="flex items-center gap-4">
							<Skeleton className="size-9 shrink-0 rounded-full" />
							<Skeleton className="h-4 w-3/5 rounded-md" />
						</div>
					))}
				</div>
			</div>
			<div className="lg:hidden">
				<Skeleton className="h-10 w-40" />
				<Skeleton className="mt-12 h-11 w-4/5" />
				<TextLines lines={2} className="mt-5 max-w-md" />
			</div>
			<FormCardSkeleton fields={4} className="mx-auto w-full max-w-md lg:max-w-none" />
		</div>
	);
}

/** The form that sends an exam report to a parent. */
export function ParentReportSkeleton() {
	return (
		<div className="mx-auto max-w-3xl">
			<PageHeaderSkeleton />
			<FormCardSkeleton />
		</div>
	);
}

export function ReviewListSkeleton({ count = 3 }: Readonly<{ count?: number }>) {
	return (
		<LoadingRegion label="Değerlendirmeler yükleniyor" className="space-y-3">
			{times(count).map((item) => (
				<div key={item} style={place(item)} className="space-y-3 rounded-xl border p-4">
					<div className="flex items-center gap-3">
						<Skeleton className="h-5 w-28 rounded-md" />
						<Skeleton className="h-4 w-20 rounded-md" />
					</div>
					<TextLines lines={2} />
				</div>
			))}
		</LoadingRegion>
	);
}

export function ReportListSkeleton({ count = 3 }: Readonly<{ count?: number }>) {
	return (
		<LoadingRegion label="Raporlar yükleniyor" className="space-y-3">
			{times(count).map((item) => (
				<div
					key={item}
					style={place(item)}
					className="bg-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
				>
					<div className="flex-1 space-y-2">
						<Skeleton className="h-5 w-2/3 rounded-md" />
						<Skeleton className="h-4 w-1/2 rounded-md" />
					</div>
					<Skeleton className="h-9 w-32 shrink-0" />
				</div>
			))}
		</LoadingRegion>
	);
}
