"use client";

import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import Image from "next/image";
import type React from "react";
import type { StrapiBlock } from "@/lib/strapi";

interface RichTextRendererProps {
	content: StrapiBlock[];
	className?: string;
}

type BlocksProp = NonNullable<React.ComponentProps<typeof BlocksRenderer>["blocks"]>;
type ModifiersProp = NonNullable<React.ComponentProps<typeof BlocksRenderer>["modifiers"]>;

const HEADING_CLASSES = {
	1: "text-3xl font-bold text-foreground mb-6 mt-8",
	2: "text-2xl font-semibold text-foreground mb-4 mt-6",
	3: "text-xl font-semibold text-foreground mb-3 mt-5",
	4: "text-lg font-semibold text-foreground mb-2 mt-4",
	5: "text-base font-semibold text-foreground mb-2 mt-3",
	6: "text-sm font-semibold text-foreground mb-2 mt-2",
} as const;

function Paragraph({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <p className="text-muted-foreground mb-4 leading-relaxed">{children}</p>;
}

function Heading({
	children,
	level,
}: Readonly<{ children?: React.ReactNode; level: 1 | 2 | 3 | 4 | 5 | 6 }>) {
	const Tag = `h${level}` as const;
	return <Tag className={HEADING_CLASSES[level] ?? HEADING_CLASSES[2]}>{children}</Tag>;
}

function List({
	children,
	format,
}: Readonly<{ children?: React.ReactNode; format: "ordered" | "unordered" }>) {
	if (format === "ordered") {
		return <ol className="mb-4 list-inside list-decimal space-y-2">{children}</ol>;
	}
	return <ul className="mb-4 list-inside list-disc space-y-2">{children}</ul>;
}

function ListItem({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <li className="text-muted-foreground">{children}</li>;
}

function Quote({ children }: Readonly<{ children?: React.ReactNode }>) {
	return (
		<blockquote className="border-primary bg-primary/10 text-muted-foreground mb-4 border-l-4 py-2 pl-4 italic">
			{children}
		</blockquote>
	);
}

function CodeBlock({ children }: Readonly<{ children?: React.ReactNode }>) {
	return (
		<pre className="bg-foreground text-background mb-4 overflow-x-auto rounded-lg p-4">
			<code>{children}</code>
		</pre>
	);
}

function Link({ children, url }: Readonly<{ children?: React.ReactNode; url: string }>) {
	return (
		<a
			href={url}
			className="accent-link text-primary inline-block"
			target="_blank"
			rel="noopener noreferrer"
		>
			{children}
		</a>
	);
}

const BlockImage: BlocksProp["image"] = ({ image }) => {
	if (!image?.url) return null;

	return (
		<div className="my-6">
			<Image
				src={image.url}
				alt={image.alternativeText || ""}
				width={image.width || 800}
				height={image.height || 600}
				className="h-auto w-full rounded-lg shadow-md"
				style={{
					maxWidth: "100%",
					height: "auto",
				}}
			/>
			{image.caption && (
				<p className="text-muted-foreground mt-2 text-center text-sm italic">{image.caption}</p>
			)}
		</div>
	);
};

function Bold({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <strong>{children}</strong>;
}

function Italic({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <em>{children}</em>;
}

function Underline({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <u>{children}</u>;
}

function Strikethrough({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <s>{children}</s>;
}

function InlineCode({ children }: Readonly<{ children?: React.ReactNode }>) {
	return <code className="bg-secondary rounded px-1 py-0.5 font-mono text-sm">{children}</code>;
}

const BLOCKS: BlocksProp = {
	paragraph: Paragraph,
	heading: Heading,
	list: List,
	"list-item": ListItem,
	quote: Quote,
	code: CodeBlock,
	link: Link,
	image: BlockImage,
};

const MODIFIERS: ModifiersProp = {
	bold: Bold,
	italic: Italic,
	underline: Underline,
	strikethrough: Strikethrough,
	code: InlineCode,
};

const RichTextRenderer: React.FC<RichTextRendererProps> = ({ content, className = "" }) => {
	return (
		<div className={`prose prose-lg max-w-none ${className}`}>
			<BlocksRenderer content={content} blocks={BLOCKS} modifiers={MODIFIERS} />
		</div>
	);
};

export default RichTextRenderer;
