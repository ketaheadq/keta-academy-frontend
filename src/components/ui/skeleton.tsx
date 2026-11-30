import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="skeleton"
			aria-hidden="true"
			className={cn("skeleton-shimmer bg-foreground/[0.06] rounded-xl", className)}
			{...props}
		/>
	);
}

export { Skeleton };
