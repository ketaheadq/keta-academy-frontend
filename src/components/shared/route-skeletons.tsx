import type { ReactNode } from "react";
import {
	BreadcrumbSkeleton,
	CardGridSkeleton,
	CatalogResultsSkeleton,
	FormCardSkeleton,
	LessonSkeleton,
	PageHeaderSkeleton,
	ParentReportSkeleton,
	PillsSkeleton,
	SignInSkeleton,
	TextLines,
	times,
} from "@/components/shared/loading-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Only the first screen of each page is drawn: a wait never shows more than that. */

function Home() {
	return (
		<div className="pt-6 sm:pt-14">
			<div className="mx-auto flex max-w-5xl flex-col items-center">
				<Skeleton className="h-10 w-11/12 max-w-3xl sm:h-16" />
				<Skeleton className="mt-3 h-10 w-3/5 max-w-lg sm:h-16" />
				<Skeleton className="mt-6 h-5 w-full max-w-2xl rounded-md" />
				<Skeleton className="mt-6 h-12 w-56" />
				<Skeleton className="mt-16 h-14 w-full max-w-2xl" />
				<PillsSkeleton count={8} className="mt-6 justify-center max-sm:hidden" />
			</div>
			<div className="mt-12 grid gap-5 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3">
				{times(3).map((item) => (
					<Skeleton key={item} className="h-56 rounded-3xl" />
				))}
			</div>
		</div>
	);
}

function Catalog() {
	return (
		<>
			<div className="mb-8 flex flex-col gap-3 sm:mb-10">
				<Skeleton className="h-10 w-48 sm:h-12" />
				<Skeleton className="h-6 w-full max-w-md rounded-md" />
			</div>
			<div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
				<div className="flex flex-col gap-7 lg:w-64 lg:shrink-0">
					<Skeleton className="h-12 w-full" />
					<div className="grid grid-cols-4 gap-2">
						{times(8).map((item) => (
							<Skeleton key={item} className="h-11" />
						))}
					</div>
					<div className="flex flex-wrap gap-2 lg:flex-col">
						{times(6).map((item) => (
							<Skeleton key={item} className="h-10 w-28 lg:w-full" />
						))}
					</div>
				</div>
				<CatalogResultsSkeleton />
			</div>
		</>
	);
}

function Course() {
	return (
		<>
			<Skeleton className="mb-5 h-5 w-28 rounded-md" />
			<div className="border-border mb-6 border-b pb-6">
				<Skeleton className="h-4 w-40 rounded-md" />
				<Skeleton className="mt-3 h-10 w-3/4 max-w-xl" />
			</div>
			<LessonSkeleton />
		</>
	);
}

function Exams() {
	return (
		<>
			<BreadcrumbSkeleton />
			<PageHeaderSkeleton action />
			<div className="bg-card mb-8 space-y-4 rounded-2xl border p-3 sm:p-4">
				{times(3).map((item) => (
					<PillsSkeleton key={item} count={4 + item} />
				))}
			</div>
			<CardGridSkeleton kind="text" />
		</>
	);
}

function Exam() {
	return (
		<>
			<BreadcrumbSkeleton />
			<div className="border-border mb-6 border-b pb-6">
				<div className="flex gap-2">
					<Skeleton className="h-6 w-14 rounded-full" />
					<Skeleton className="h-6 w-20 rounded-full" />
				</div>
				<Skeleton className="mt-4 h-10 w-4/5 max-w-2xl" />
				<TextLines lines={2} className="mt-4 max-w-3xl" />
			</div>
			<div className="grid gap-6 lg:grid-cols-3">
				<div className="bg-card rounded-2xl border p-5 sm:p-6 lg:col-span-2">
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
						{times(3).map((item) => (
							<Skeleton key={item} className="h-24 max-sm:last:hidden" />
						))}
					</div>
					<PillsSkeleton count={6} className="mt-6" />
					<Skeleton className="mt-6 h-12 w-full sm:w-64" />
				</div>
				<div className="bg-card rounded-2xl border p-5">
					<Skeleton className="h-5 w-40 rounded-md" />
					<div className="mt-4 grid grid-cols-2 gap-3">
						<Skeleton className="aspect-[1/1.41] rounded-lg" />
						<Skeleton className="aspect-[1/1.41] rounded-lg" />
					</div>
				</div>
			</div>
		</>
	);
}

/** A breadcrumb, a title and cards: the shape most listings share. */
function Listing({ kind }: Readonly<{ kind: "cover" | "text" }>) {
	return (
		<>
			<BreadcrumbSkeleton />
			<PageHeaderSkeleton />
			<CardGridSkeleton kind={kind} />
		</>
	);
}

function SchoolExamGrades() {
	return (
		<>
			<BreadcrumbSkeleton />
			<PageHeaderSkeleton />
			{times(3).map((item) => (
				<div key={item} className="mt-12">
					<Skeleton className="mb-5 h-7 w-64" />
					<PillsSkeleton count={5} />
				</div>
			))}
		</>
	);
}

function Calculator() {
	return (
		<>
			<BreadcrumbSkeleton />
			<PageHeaderSkeleton />
			<div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
				<div className="bg-card space-y-4 rounded-3xl border p-5 sm:p-6">
					{times(6).map((item) => (
						<div key={item} className="grid grid-cols-[1fr_4.5rem_4.5rem_4rem] gap-3">
							<Skeleton className="h-5 w-3/4 self-center rounded-md" />
							<Skeleton className="h-11" />
							<Skeleton className="h-11" />
							<Skeleton className="h-11" />
						</div>
					))}
				</div>
				<div className="bg-card rounded-3xl border p-5 sm:p-6">
					<Skeleton className="h-5 w-32 rounded-md" />
					<Skeleton className="mt-4 h-16 w-44" />
					<TextLines className="mt-6" />
				</div>
			</div>
		</>
	);
}

function Tutors() {
	return (
		<>
			<PageHeaderSkeleton action />
			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				{times(4).map((item) => (
					<Skeleton key={item} className="h-28 rounded-2xl" />
				))}
			</div>
			<Skeleton className="mt-6 h-28 rounded-2xl" />
			<div className="bg-card mt-10 mb-5 space-y-5 rounded-2xl border p-5">
				<PillsSkeleton />
				<Skeleton className="h-11 w-full" />
			</div>
			<CardGridSkeleton kind="text" count={2} className="lg:grid-cols-2" />
		</>
	);
}

function Tutor() {
	return (
		<>
			<BreadcrumbSkeleton />
			<div className="mx-auto max-w-6xl">
				<div className="bg-card rounded-2xl border p-6 sm:p-8 lg:p-10">
					<div className="flex flex-col gap-7 pt-16 sm:flex-row sm:items-center sm:gap-8">
						<Skeleton className="size-28 shrink-0 rounded-2xl sm:size-40" />
						<div className="w-full space-y-4">
							<Skeleton className="h-12 w-3/5" />
							<Skeleton className="h-6 w-2/5 rounded-md" />
						</div>
					</div>
					<PillsSkeleton count={4} className="mt-8" />
				</div>
				<div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
					<div className="bg-card rounded-2xl border p-6 sm:p-8">
						<Skeleton className="h-8 w-40" />
						<TextLines lines={6} className="mt-8" />
					</div>
					<Skeleton className="hidden h-80 rounded-2xl lg:block" />
				</div>
			</div>
		</>
	);
}

function ContentMap() {
	return (
		<>
			<BreadcrumbSkeleton />
			<PageHeaderSkeleton />
			<div className="grid gap-5 md:grid-cols-2">
				{times(4).map((item) => (
					<div key={item} className="bg-card rounded-2xl border p-6 sm:p-7">
						<Skeleton className="h-8 w-48" />
						<TextLines lines={4} className="mt-8" />
					</div>
				))}
			</div>
		</>
	);
}

function Article() {
	return (
		<>
			<BreadcrumbSkeleton />
			<div className="mx-auto max-w-6xl pt-2 sm:pt-6">
				<Skeleton className="h-4 w-40 rounded-md" />
				<Skeleton className="mt-5 h-10 w-11/12 max-w-4xl sm:h-14" />
				<Skeleton className="mt-3 h-10 w-3/5 max-w-2xl sm:h-14" />
				<TextLines lines={2} className="mt-6 max-w-3xl" />
				<div className="mt-8 flex gap-5 border-t pt-5">
					<Skeleton className="h-5 w-28 rounded-md" />
					<Skeleton className="h-5 w-24 rounded-md" />
				</div>
				<Skeleton className="mt-8 aspect-[16/10] w-full rounded-3xl sm:mt-10 sm:aspect-[2/1] sm:rounded-[2rem]" />
			</div>
		</>
	);
}

function Contact() {
	return (
		<>
			<PageHeaderSkeleton />
			<div className="grid gap-6 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)] lg:items-start">
				<div className="bg-card rounded-2xl border p-6 sm:p-8">
					<Skeleton className="h-8 w-56" />
					<TextLines lines={2} className="mt-4" />
					{times(3).map((item) => (
						<Skeleton key={item} className="mt-6 h-28" />
					))}
				</div>
				<FormCardSkeleton fields={4} />
			</div>
		</>
	);
}

function Questions() {
	return (
		<>
			<BreadcrumbSkeleton />
			<div className="mx-auto max-w-5xl">
				<PageHeaderSkeleton />
				<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
					<div className="bg-card divide-border divide-y rounded-2xl border">
						{times(6).map((item) => (
							<div key={item} className="flex items-center gap-5 px-4 py-6 sm:px-6">
								<Skeleton className="size-10 shrink-0 rounded-lg" />
								<Skeleton className="h-5 w-3/5 rounded-md" />
							</div>
						))}
					</div>
					<Skeleton className="h-72 rounded-2xl" />
				</div>
			</div>
		</>
	);
}

function Legal() {
	return (
		<div className="mx-auto max-w-3xl">
			<Skeleton className="mb-6 h-10 w-44" />
			<PageHeaderSkeleton />
			<div className="bg-card rounded-2xl border p-6 sm:p-10 lg:p-12">
				<TextLines lines={12} />
			</div>
		</div>
	);
}

function SignIn() {
	return (
		<div className="py-2 sm:py-4 lg:py-6">
			<SignInSkeleton />
		</div>
	);
}

function SignUp() {
	return (
		<div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
			<div className="lg:pt-6">
				<Skeleton className="h-12 w-4/5" />
				<Skeleton className="mt-3 h-12 w-3/5" />
				<TextLines lines={2} className="mt-5 max-w-md" />
			</div>
			<Steps />
		</div>
	);
}

/** The card of step-by-step questions on the sign-up and welcome pages. */
function Steps() {
	return (
		<div className="bg-card rounded-3xl border p-6 sm:p-8">
			<Skeleton className="h-3 w-full" />
			<Skeleton className="mt-8 h-7 w-3/5" />
			<div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
				{times(8).map((item) => (
					<Skeleton key={item} className="h-16" />
				))}
			</div>
			<Skeleton className="mt-8 ml-auto h-10 w-28" />
		</div>
	);
}

function Welcome() {
	return (
		<div className="mx-auto max-w-xl">
			<Steps />
		</div>
	);
}

/**
 * Every public page's address with its skeleton. A new route goes here; one that is missing just
 * keeps the old page on screen while it loads. The admin panel has loading.tsx files instead.
 */
const ROUTES: [RegExp, () => ReactNode][] = [
	[/^\/$/, () => <Home />],
	[/^\/dersler$/, () => <Catalog />],
	[/^\/dersler\/[^/]+$/, () => <Course />],
	[/^\/konular\/[^/]+$/, () => <Listing kind="cover" />],
	[/^\/derslerim$/, () => <Listing kind="cover" />],
	[/^\/deneme-sinavlari$/, () => <Exams />],
	[/^\/deneme-sinavlari\/[^/]+$/, () => <Exam />],
	[/^\/yazili-sorulari$/, () => <SchoolExamGrades />],
	[/^\/yazili-sorulari\/.+$/, () => <Listing kind="text" />],
	[/^\/hesaplama$/, () => <Listing kind="text" />],
	[/^\/hesaplama\/[^/]+$/, () => <Calculator />],
	[/^\/ozel-ders$/, () => <Tutors />],
	[/^\/ozel-ders\/[^/]+$/, () => <Tutor />],
	[/^\/sayfalar$/, () => <ContentMap />],
	[/^\/sayfalar\/[^/]+$/, () => <Listing kind="cover" />],
	[/^\/sayfalar\/[^/]+\/[^/]+$/, () => <Article />],
	[/^\/iletisim$/, () => <Contact />],
	[/^\/sikca-sorulan-sorular$/, () => <Questions />],
	[/^\/(gizlilik-politikasi|hizmet-sartlari)$/, () => <Legal />],
	[/^\/giris$/, () => <SignIn />],
	[/^\/kayit-ol$/, () => <SignUp />],
	[/^\/hosgeldin$/, () => <Welcome />],
	[/^\/rapor\/[^/]+\/veli$/, () => <ParentReportSkeleton />],
];

/** The skeleton of a public page, or null for a file, the admin panel and unknown addresses. */
export function routeSkeleton(pathname: string): ReactNode {
	// Files, such as a post's Markdown copy, are not pages.
	if (/\.\w+$/.test(pathname)) return null;
	return ROUTES.find(([route]) => route.test(pathname))?.[1]() ?? null;
}
