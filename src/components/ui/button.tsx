import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
	"focus-visible:ring-ring/40 aria-invalid:ring-destructive/20 aria-invalid:border-destructive sheen relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full text-sm font-semibold tracking-[-0.01em] whitespace-nowrap transition-[background-color,color,border-color,translate,scale,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] active:translate-y-0 active:scale-95 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_10px_24px_-14px_var(--glow-electric)]",
				/** The free exam, the one thing the home page asks for. Amber, so no other button there may be. */
				cta: "bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_12px_30px_-14px_var(--glow-lime)]",
				/** A main action. Same blue as default, a little more lift. */
				glow: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_12px_30px_-14px_rgb(41_82_227/0.55)]",
				destructive:
					"bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/20",
				outline: "bg-card text-foreground hover:border-primary/60 hover:text-foreground border",
				secondary:
					"bg-secondary/80 text-secondary-foreground hover:bg-accent hover:text-accent-foreground backdrop-blur",
				ghost: "hover:bg-foreground/[0.06] hover:text-foreground",
				link: "text-primary hover:text-electric overflow-visible rounded-none underline-offset-4 hover:translate-y-0 hover:underline",
			},
			size: {
				default: "h-10 px-5 py-2 has-[>svg]:px-4",
				sm: "h-9 gap-1.5 px-4 has-[>svg]:px-3",
				lg: "h-12 px-7 text-[0.95rem] has-[>svg]:px-6",
				icon: "size-10",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Button({
	className,
	variant,
	size,
	asChild = false,
	...props
}: React.ComponentProps<"button"> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
	}) {
	const Comp = asChild ? Slot : "button";

	return (
		<Comp
			data-slot="button"
			className={cn(buttonVariants({ variant, size, className }))}
			{...props}
		/>
	);
}

export { Button, buttonVariants };
