import * as React from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
	({ className, ...props }, ref) => {
		return (
			<textarea
				className={cn(
					"border-input bg-card/70 ring-offset-background placeholder:text-muted-foreground focus-visible:border-electric focus-visible:ring-electric/20 focus-visible:bg-card flex min-h-[120px] w-full rounded-xl border px-4 py-3 text-sm backdrop-blur-md transition-[border-color,box-shadow,background-color] focus-visible:shadow-[0_0_30px_-8px_var(--glow-electric)] focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
					className,
				)}
				ref={ref}
				{...props}
			/>
		);
	},
);
Textarea.displayName = "Textarea";

export { Textarea };
