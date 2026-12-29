import type { ReactNode } from "react";
import {
	LoadingRegion,
	PillsSkeleton,
	TextLines,
	times,
} from "@/components/shared/loading-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Placeholders for the panel's loading.tsx files; the menu beside them stays in place. */
function AdminLoading({ children }: Readonly<{ children: ReactNode }>) {
	return (
		<LoadingRegion label="Yükleniyor" className="space-y-6">
			{children}
		</LoadingRegion>
	);
}

function TitleSkeleton({ action = false }: Readonly<{ action?: boolean }>) {
	return (
		<div className="flex flex-wrap items-end justify-between gap-3">
			<div className="space-y-2">
				<Skeleton className="h-9 w-56" />
				<Skeleton className="h-4 w-72 max-w-full rounded-md" />
			</div>
			{action && <Skeleton className="h-10 w-32" />}
		</div>
	);
}

function TilesSkeleton({ count, className }: Readonly<{ count: number; className: string }>) {
	return (
		<div className={`grid gap-4 md:gap-5 ${className}`}>
			{times(count).map((item) => (
				<div key={item} className="bg-card space-y-3 rounded-2xl border p-5">
					<Skeleton className="h-4 w-28 rounded-md" />
					<Skeleton className="h-8 w-16" />
					<Skeleton className="h-4 w-40 max-w-full rounded-md" />
				</div>
			))}
		</div>
	);
}

function RowsSkeleton({ count }: Readonly<{ count: number }>) {
	return (
		<div className="bg-card overflow-hidden rounded-2xl border">
			<div className="bg-muted/60 px-5 py-3">
				<Skeleton className="h-4 w-24 rounded-md" />
			</div>
			<div className="divide-y">
				{times(count).map((item) => (
					<div key={item} className="flex items-center gap-6 px-5 py-4">
						<Skeleton className="h-4 flex-1 rounded-md" />
						<Skeleton className="h-5 w-20 rounded-full" />
						<Skeleton className="h-4 w-32 rounded-md max-sm:hidden" />
					</div>
				))}
			</div>
		</div>
	);
}

function SearchSkeleton() {
	return (
		<div className="flex gap-2">
			<Skeleton className="h-10 w-full max-w-sm rounded-full" />
			<Skeleton className="h-10 w-16" />
		</div>
	);
}

export function AdminOverviewSkeleton() {
	return (
		<AdminLoading>
			<TitleSkeleton action />
			<TilesSkeleton count={2} className="lg:grid-cols-2" />
			<TilesSkeleton count={4} className="sm:grid-cols-2 xl:grid-cols-4" />
			<div className="grid gap-4 md:gap-5 xl:grid-cols-2">
				<RowsSkeleton count={6} />
				<RowsSkeleton count={6} />
			</div>
		</AdminLoading>
	);
}

export function AdminListSkeleton() {
	return (
		<AdminLoading>
			<TitleSkeleton action />
			<SearchSkeleton />
			<RowsSkeleton count={12} />
		</AdminLoading>
	);
}

export function AdminFormSkeleton() {
	return (
		<AdminLoading>
			<div className="max-w-4xl space-y-6">
				<TitleSkeleton />
				<div className="flex gap-3 border-b pb-3">
					<Skeleton className="h-10 w-28" />
					<Skeleton className="h-10 w-28" />
				</div>
				<div className="bg-card space-y-6 rounded-2xl border p-5 md:p-7">
					{times(6).map((item) => (
						<div key={item} className="space-y-2">
							<Skeleton className="h-4 w-28 rounded-md" />
							<Skeleton className="h-11 w-full" />
						</div>
					))}
				</div>
			</div>
		</AdminLoading>
	);
}

export function AdminFilesSkeleton() {
	return (
		<AdminLoading>
			<TitleSkeleton />
			<SearchSkeleton />
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
				{times(12).map((item) => (
					<div key={item} className="bg-card overflow-hidden rounded-xl border">
						<Skeleton className="aspect-video rounded-none" />
						<TextLines lines={2} className="p-3" />
					</div>
				))}
			</div>
		</AdminLoading>
	);
}

/** Figures by period: the funnel and the AI visibility pages. */
export function AdminReportSkeleton() {
	return (
		<AdminLoading>
			<TitleSkeleton />
			<PillsSkeleton count={4} />
			<TilesSkeleton count={4} className="sm:grid-cols-2 xl:grid-cols-4" />
			<RowsSkeleton count={8} />
		</AdminLoading>
	);
}

export function AdminDocumentSkeleton() {
	return (
		<AdminLoading>
			<TitleSkeleton />
			<Skeleton className="h-[70vh] w-full rounded-2xl" />
		</AdminLoading>
	);
}
