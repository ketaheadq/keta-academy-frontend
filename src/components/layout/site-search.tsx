import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Site search. It opens the courses page, where the results can then be narrowed by
 * grade and subject. A plain form, so it works before any JavaScript has loaded.
 */
export function SiteSearch({
	id,
	className,
	size = "default",
	placeholder = "Ders veya konu ara…",
}: Readonly<{ id: string; className?: string; size?: "default" | "lg"; placeholder?: string }>) {
	return (
		<search className={className}>
			<form action="/kurslar">
				<label htmlFor={id} className="sr-only">
					Ders veya konu ara
				</label>
				<div className="relative">
					<Search
						className={cn(
							"text-muted-foreground pointer-events-none absolute top-1/2 z-10 -translate-y-1/2",
							size === "lg" ? "left-5 size-5" : "left-4 size-4",
						)}
						aria-hidden="true"
					/>
					<input
						id={id}
						name="q"
						type="search"
						placeholder={placeholder}
						className={cn(
							"focus-visible:border-primary focus-visible:ring-primary/20 w-full border outline-none focus-visible:ring-[3px]",
							size === "lg"
								? "bg-card h-14 rounded-2xl pr-5 pl-13 text-base shadow-[var(--shadow-float)]"
								: "bg-background h-11 rounded-xl pr-4 pl-11 text-[0.95rem]",
						)}
					/>
				</div>
			</form>
		</search>
	);
}
