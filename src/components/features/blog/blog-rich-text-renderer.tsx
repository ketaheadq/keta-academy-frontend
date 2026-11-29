"use client";

import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import { Code2, ExternalLink, Quote } from "lucide-react";
import type React from "react";
import type { JSX } from "react";
import { ImageModifierComponent } from "@/components/ui/blocks";
import {
	BoldModifierComponent,
	CodeModifierComponent,
	ItalicModifierComponent,
	StrikethroughModifierComponent,
	UnderlineModifierComponent,
} from "@/components/ui/modifiers";
import type { StrapiBlock } from "@/lib/strapi";

interface BlogRichTextRendererProps {
	content: StrapiBlock[];
	className?: string;
}

const MODIFIERS = {
	bold: BoldModifierComponent,
	italic: ItalicModifierComponent,
	underline: UnderlineModifierComponent,
	strikethrough: StrikethroughModifierComponent,
	code: CodeModifierComponent,
};

const ParagraphBlock = ({ children }: { children?: React.ReactNode }) => (
	<p className="text-foreground mb-6 text-[1.05rem] leading-[1.85]">{children}</p>
);

const HeadingBlock = ({
	children,
	level,
}: {
	children?: React.ReactNode;
	level: 1 | 2 | 3 | 4 | 5 | 6;
}) => {
	const headingStyles = {
		1: "text-4xl font-semibold text-foreground mb-8 mt-12 leading-[1.08] tracking-[-0.045em]",
		2: "text-3xl font-semibold text-foreground mb-5 mt-10 leading-[1.12] tracking-[-0.04em]",
		3: "text-2xl font-semibold text-foreground mb-4 mt-8 leading-tight tracking-[-0.03em]",
		4: "text-2xl font-semibold text-foreground mb-4 mt-6 leading-tight",
		5: "text-xl font-semibold text-muted-foreground mb-3 mt-5 leading-tight",
		6: "text-lg font-semibold text-muted-foreground mb-2 mt-4 leading-tight",
	};

	const Tag = `h${level}` as keyof JSX.IntrinsicElements;
	return <Tag className={headingStyles[level]}>{children}</Tag>;
};

const ListBlock = ({
	children,
	format,
}: {
	children?: React.ReactNode;
	format: "ordered" | "unordered";
}) => {
	const Tag = format === "ordered" ? "ol" : "ul";
	const listClass =
		format === "ordered"
			? "list-none counter-reset-item mb-8 space-y-3"
			: "list-none mb-8 space-y-3";
	return <Tag className={listClass}>{children}</Tag>;
};

const ListItemBlock = ({ children }: { children?: React.ReactNode }) => (
	<li className="text-foreground before:bg-accent relative pl-6 text-[1.05rem] leading-relaxed before:absolute before:top-[0.7em] before:left-0 before:size-1.5 before:content-['']">
		{children}
	</li>
);

const QuoteBlock = ({ children }: { children?: React.ReactNode }) => (
	<div className="border-primary bg-muted relative my-10 rounded-2xl border-l-4 p-8">
		<Quote className="text-primary absolute top-4 left-4 h-6 w-6 opacity-60" />
		<blockquote className="text-muted-foreground pl-8 text-xl leading-relaxed font-medium italic">
			{children}
		</blockquote>
	</div>
);

const CodeBlock = ({ children }: { children?: React.ReactNode }) => (
	<div className="relative my-8 overflow-hidden rounded-2xl shadow-xl">
		<div className="bg-foreground flex items-center gap-2 px-4 py-3">
			<Code2 className="text-primary h-4 w-4" />
			<span className="text-muted-foreground font-mono text-sm">Code</span>
			<div className="ml-auto flex gap-1">
				<div className="bg-destructive h-3 w-3 rounded-full" />
				<div className="bg-accent h-3 w-3 rounded-full" />
				<div className="bg-primary h-3 w-3 rounded-full" />
			</div>
		</div>
		<pre className="overflow-x-auto bg-[#171a15] p-6 text-[#c9f66f]">
			<code className="font-mono text-sm leading-relaxed">{children}</code>
		</pre>
	</div>
);

const LinkBlock = ({ children, url }: { children?: React.ReactNode; url: string }) => (
	<a
		href={url}
		className="accent-link text-primary inline-flex items-center gap-1 font-medium"
		target="_blank"
		rel="noopener noreferrer"
	>
		{children}
		<ExternalLink className="h-3 w-3 opacity-70" />
	</a>
);

const BLOCKS = {
	paragraph: ParagraphBlock,
	heading: HeadingBlock,
	list: ListBlock,
	"list-item": ListItemBlock,
	quote: QuoteBlock,
	code: CodeBlock,
	link: LinkBlock,
	image: ImageModifierComponent,
};

const BlogRichTextRenderer: React.FC<BlogRichTextRendererProps> = ({ content, className = "" }) => {
	return (
		<div className={`blog-content ${className}`}>
			<BlocksRenderer content={content} blocks={BLOCKS} modifiers={MODIFIERS} />
		</div>
	);
};

export default BlogRichTextRenderer;
