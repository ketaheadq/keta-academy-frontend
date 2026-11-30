import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 aria-invalid:border-destructive inline-flex w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-1 font-mono text-[0.62rem] font-medium tracking-[0.1em] whitespace-nowrap uppercase backdrop-blur-md transition-[color,background-color,border-color] focus-visible:ring-[3px] [&>svg]:pointer-events-none [&>svg]:size-3",
	{
		variants: {
			variant: {
				default:
					"bg-primary/90 text-primary-foreground [a&]:hover:bg-primary border-transparent shadow-[0_0_0_1px_rgb(255_255_255/0.08)_inset]",
				lime: "bg-lime/90 text-ink border-transparent",
				electric: "bg-electric/15 text-electric border-electric/30",
				secondary:
					"bg-secondary/70 text-secondary-foreground [a&]:hover:bg-secondary border-[var(--hairline)]",
				destructive:
					"bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 border-transparent",
				outline:
					"text-foreground bg-card/40 [a&]:hover:bg-accent [a&]:hover:text-accent-foreground border-[var(--hairline-strong)]",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

function Badge({
	className,
	variant,
	asChild = false,
	...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
	const Comp = asChild ? Slot : "span";

	return (
		<Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
	);
}

export { Badge, badgeVariants };
