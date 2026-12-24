"use client";

import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Filter = { name: string; label: string; options: { value: string; label: string }[] };
type Values = Record<string, string>;

/** The search box and filter menus above a list; every choice is kept in the page's address. */
export function ListFilters({
	path,
	q,
	filters,
	values,
	placeholder = "Ara…",
}: Readonly<{
	path: string;
	q: string;
	filters: Filter[];
	values: Values;
	placeholder?: string;
}>) {
	const router = useRouter();
	const [pending, startTransition] = useTransition();
	const [current, setCurrent] = useOptimistic(values);
	const searchBox = useRef<HTMLInputElement>(null);

	function show(next: Values, text = searchBox.current?.value.trim() ?? "") {
		const chosen = Object.fromEntries(Object.entries(next).filter(([, value]) => value));
		const query = new URLSearchParams({ ...(text ? { q: text } : {}), ...chosen }).toString();
		startTransition(() => {
			setCurrent(chosen);
			router.push(query ? `${path}?${query}` : path, { scroll: false });
		});
	}

	return (
		<form
			className="space-y-3"
			onSubmit={(event) => {
				event.preventDefault();
				show(current);
			}}
		>
			<div className="flex items-center gap-2">
				<input
					key={q}
					ref={searchBox}
					name="q"
					defaultValue={q}
					placeholder={placeholder}
					aria-label="Kayıtlarda ara"
					className="bg-card focus-visible:border-primary h-10 w-full max-w-sm rounded-full border px-4 text-sm outline-none"
				/>
				<Button type="submit" variant="outline">
					Ara
				</Button>
				{pending && (
					<Loader2 className="text-muted-foreground size-4 animate-spin" aria-label="Yükleniyor" />
				)}
			</div>
			{filters.length > 0 && (
				<div className="flex flex-wrap items-end gap-3">
					{filters.map((filter) => {
						const value = current[filter.name] ?? "";
						return (
							<label key={filter.name} className="flex max-w-full flex-col gap-1">
								<span className="text-muted-foreground px-1 text-xs font-semibold">
									{filter.label}
								</span>
								<select
									name={filter.name}
									value={value}
									onChange={(event) => show({ ...current, [filter.name]: event.target.value })}
									className={cn(
										"bg-card focus-visible:border-primary h-9 max-w-56 rounded-lg border px-2 text-sm outline-none",
										value && "border-primary text-primary font-semibold",
									)}
								>
									<option value="">Tümü</option>
									{filter.options.map((option) => (
										<option key={option.value} value={option.value}>
											{option.label}
										</option>
									))}
								</select>
							</label>
						);
					})}
					{(q || Object.keys(current).length > 0) && (
						<Button type="button" variant="ghost" size="sm" onClick={() => show({}, "")}>
							<X /> Temizle
						</Button>
					)}
				</div>
			)}
		</form>
	);
}
