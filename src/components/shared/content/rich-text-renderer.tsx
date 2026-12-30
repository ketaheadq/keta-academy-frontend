"use client";

import Image from "next/image";
import type React from "react";
import { Fragment } from "react";
import type {
	CmsBlock,
	CmsImageNode,
	CmsInlineNode,
	CmsListItemNode,
	CmsTextNode,
} from "@/lib/cms";
import { omit } from "@/lib/utils";

interface RichTextRendererProps {
	content: CmsBlock[];
	className?: string;
}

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
	// The page around the text has the one <h1>; a "Heading 1" in the text keeps its look as an <h2>.
	const Tag = `h${level === 1 ? 2 : level}` as const;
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

function BlockImage({ image }: Readonly<{ image: CmsImageNode["image"] }>) {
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
}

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

const MODIFIERS: Record<string, React.ComponentType<{ children?: React.ReactNode }>> = {
	bold: Bold,
	italic: Italic,
	underline: Underline,
	strikethrough: Strikethrough,
	code: InlineCode,
};

/** A short, stable fingerprint of a value's content (djb2 over its JSON). */
function fingerprint(value: unknown) {
	let hash = 5381;
	for (const char of JSON.stringify(value) ?? "")
		hash = ((hash * 33) ^ (char.codePointAt(0) ?? 0)) >>> 0;
	return hash.toString(36);
}

/**
 * Items with a key made from their own content. Stored rich text has no ids, and a position is
 * not a stable key; equal items are told apart by a running number.
 */
function keyed<T>(items: readonly T[]): { key: string; item: T }[] {
	const seen = new Map<string, number>();
	return items.map((item) => {
		const print = fingerprint(item);
		const count = (seen.get(print) ?? 0) + 1;
		seen.set(print, count);
		return { key: `${print}-${count}`, item };
	});
}

/** A text node: line breaks become <br>, then each mark that is set wraps the result. */
function TextRun({ node }: Readonly<{ node: CmsTextNode }>) {
	const lines = keyed(node.text.split(/\r?\n|\r/g));
	let run: React.ReactNode = lines.map(({ key, item: line }) => (
		<Fragment key={key}>
			{key !== lines[0].key && <br />}
			{line}
		</Fragment>
	));
	for (const [name, on] of Object.entries(omit(node, "type", "text"))) {
		const Mark = MODIFIERS[name];
		if (on && Mark) run = <Mark>{run}</Mark>;
	}
	return run;
}

type AnyNode = CmsBlock | CmsInlineNode | CmsListItemNode;

/** One node of the blocks tree, with its children; an unknown type renders nothing. */
function BlockNode({ node }: Readonly<{ node: AnyNode }>) {
	if (node.type === "text") return <TextRun node={node} />;
	if (node.type === "image") return <BlockImage image={node.image} />;
	const [only] = node.children;
	// An empty paragraph is how the editor stores a blank line.
	if (
		node.type === "paragraph" &&
		node.children.length === 1 &&
		only.type === "text" &&
		only.text === ""
	)
		return <br />;
	const children = keyed(node.children as AnyNode[]).map(({ key, item }) => (
		<BlockNode key={key} node={item} />
	));
	switch (node.type) {
		case "paragraph":
			return <Paragraph>{children}</Paragraph>;
		case "heading":
			return <Heading level={node.level}>{children}</Heading>;
		case "list":
			return <List format={node.format}>{children}</List>;
		case "list-item":
			return <ListItem>{children}</ListItem>;
		case "quote":
			return <Quote>{children}</Quote>;
		case "code":
			return <CodeBlock>{children}</CodeBlock>;
		case "link":
			return <Link url={node.url}>{children}</Link>;
		default:
			return null;
	}
}

const RichTextRenderer: React.FC<RichTextRendererProps> = ({ content, className = "" }) => {
	return (
		<div className={`prose prose-lg max-w-none ${className}`}>
			{keyed(content).map(({ key, item }) => (
				<BlockNode key={key} node={item} />
			))}
		</div>
	);
};

export default RichTextRenderer;
