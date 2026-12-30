import { ArrowRight } from "lucide-react";
import Link from "next/link";

export type LinkRow = { href: string; title: string; note: string };

/** Links to other parts of the site, as a grid of rows: a title and one line about it. */
export function LinkRows({ rows }: Readonly<{ rows: LinkRow[] }>) {
	return (
		<ul className="grid gap-3 sm:grid-cols-2">
			{rows.map((row) => (
				<li key={row.href}>
					<Link
						href={row.href}
						className="bg-card hover:border-primary/60 group flex h-full items-center gap-4 rounded-2xl border p-4 transition-colors"
					>
						<span className="flex min-w-0 grow flex-col gap-0.5">
							<span className="font-semibold text-pretty">{row.title}</span>
							<span className="text-muted-foreground text-sm">{row.note}</span>
						</span>
						<ArrowRight
							className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				</li>
			))}
		</ul>
	);
}
