import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
	"focus-visible:ring-ring/40 aria-invalid:ring-destructive/20 aria-invalid:border-destructive sheen relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full text-sm font-semibold tracking-[-0.01em] whitespace-nowrap transition-[background-color,color,border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"bg-primary text-primary-foreground shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_10px_30px_-12px_var(--glow-electric)] hover:shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_14px_40px_-10px_var(--glow-lime),0_0_0_1px_var(--glow-lime)]",
				glow: "bg-lime text-ink shadow-[0_1px_0_rgb(255_255_255/0.6)_inset,0_10px_36px_-8px_rgb(201_246_111/0.6),0_0_0_1px_rgb(201_246_111/0.5)] hover:shadow-[0_1px_0_rgb(255_255_255/0.6)_inset,0_16px_48px_-6px_rgb(201_246_111/0.75),0_0_0_1px_rgb(201_246_111/0.8)]",
				destructive:
					"bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/20",
				outline:
					"glass text-foreground hover:border-electric/60 hover:text-foreground hover:shadow-[0_12px_36px_-14px_var(--glow-electric)]",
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
