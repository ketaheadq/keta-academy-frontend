import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchHotkey } from "./search-hotkey";

type SearchSize = "default" | "lg" | "nav";

const inputClass: Record<SearchSize, string> = {
	default: "bg-background h-11 rounded-xl pr-4 pl-11 text-[0.95rem]",
	lg: "bg-card h-14 rounded-2xl pr-5 pl-13 text-base shadow-[var(--shadow-float)] sm:h-16 sm:pr-28 sm:text-[1.05rem]",
	// Between lg and xl the desktop menu needs the room: the field shrinks to its icon and
	// opens over the menu while it has focus. The padding goes too, or it would be wider than
	// the 40px circle and cover the line beside it.
	nav: "bg-secondary/70 hover:bg-secondary focus-visible:bg-card h-10 rounded-full border-transparent pr-10 pl-10 text-[0.95rem] lg:max-xl:pr-3 lg:max-xl:not-focus:cursor-pointer lg:max-xl:not-focus:px-0 lg:max-xl:not-focus:text-transparent lg:max-xl:not-focus:placeholder:text-transparent lg:max-xl:not-focus:[&::-webkit-search-cancel-button]:hidden",
};

const iconClass: Record<SearchSize, string> = {
	default: "left-4 size-4",
	lg: "left-5 size-5",
	nav: "left-3 size-4",
};

/**
 * Site search. It opens the courses page, where the results can then be narrowed by
 * grade and subject. A plain form, so it works before any JavaScript has loaded.
 *
 * `hotkey` lets "/" focus this field from anywhere on the page, the way most sites do.
 */
export function SiteSearch({
	id,
	className,
	size = "default",
	placeholder = "Ders veya konu ara…",
	hotkey = false,
}: Readonly<{
	id: string;
	className?: string;
	size?: SearchSize;
	placeholder?: string;
	hotkey?: boolean;
}>) {
	const isNav = size === "nav";
	return (
		<search className={cn(isNav && "relative h-10", className)}>
			<form
				action="/kurslar"
				className={cn(
					isNav &&
						"absolute inset-y-0 right-0 w-full transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:max-xl:focus-within:w-72",
				)}
			>
				<label htmlFor={id} className="sr-only">
					Ders veya konu ara
				</label>
				<div className="relative">
					<Search
						className={cn(
							"text-muted-foreground pointer-events-none absolute top-1/2 z-10 -translate-y-1/2",
							iconClass[size],
						)}
						aria-hidden="true"
					/>
					<input
						id={id}
						name="q"
						type="search"
						placeholder={placeholder}
						autoComplete="off"
						className={cn(
							"peer focus-visible:border-primary focus-visible:ring-primary/20 w-full border transition-[background-color,border-color,box-shadow] outline-none focus-visible:ring-[3px]",
							inputClass[size],
						)}
					/>
					{size === "lg" && (
						<button
							type="submit"
							className="bg-primary text-primary-foreground hover:bg-primary/90 absolute top-1/2 right-2 hidden h-12 -translate-y-1/2 items-center gap-1.5 rounded-xl px-5 text-[0.95rem] font-semibold transition-colors sm:inline-flex"
						>
							Ara
							<ArrowRight className="size-4" aria-hidden="true" />
						</button>
					)}
					{hotkey && (
						<span
							aria-hidden="true"
							className="text-muted-foreground bg-card pointer-events-none absolute top-1/2 right-2.5 hidden h-6 min-w-6 -translate-y-1/2 items-center justify-center rounded-md border px-1.5 font-sans text-xs font-semibold peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden md:flex lg:max-xl:hidden"
						>
							/
						</span>
					)}
				</div>
			</form>
			{hotkey && <SearchHotkey targetId={id} />}
		</search>
	);
}
