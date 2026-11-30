"use client";

import { Check, FileText, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FacebookIcon, WhatsAppIcon } from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils";

interface BlogShareProps {
	/** Canonical address of the post. */
	url: string;
	title: string;
	/** Address of the post's Markdown copy. */
	markdownUrl: string;
	className?: string;
}

const buttonClass =
	"text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:ring-ring/40 flex size-10 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-[3px]";

/** Share row for a post: copy the link, send it on, or copy the text itself. */
export function BlogShare({ url, title, markdownUrl, className }: Readonly<BlogShareProps>) {
	const [copied, setCopied] = useState<"link" | "text" | null>(null);
	const shareText = encodeURIComponent(`${title} ${url}`);
	const whatsappShareUrl = `https://wa.me/?text=${shareText}`;
	// The device share sheet only exists in some browsers, and never on the server.
	const [canShare, setCanShare] = useState(false);
	useEffect(() => setCanShare(typeof navigator.share === "function"), []);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(null), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(url);
			setCopied("link");
			toast.success("Bağlantı kopyalandı");
		} catch {
			toast.error("Bağlantı kopyalanamadı");
		}
	};

	const copyText = async () => {
		try {
			const response = await fetch(markdownUrl);
			if (!response.ok) throw new Error(String(response.status));
			await navigator.clipboard.writeText(await response.text());
			setCopied("text");
			toast.success("Yazının metni kopyalandı", {
				description: "Notlarına ya da kullandığın yapay zekâ aracına yapıştırabilirsin.",
			});
		} catch {
			toast.error("Metin kopyalanamadı");
		}
	};

	const shareNative = async () => {
		try {
			await navigator.share({ title, url });
		} catch {
			// Closing the share sheet rejects the promise; there is nothing to report.
		}
	};

	return (
		<div
			className={cn("bg-card flex w-fit items-center gap-0.5 rounded-full border p-1", className)}
		>
			<button type="button" onClick={copyLink} className={buttonClass} title="Bağlantıyı kopyala">
				{copied === "link" ? (
					<Check className="text-electric size-[1.15rem]" aria-hidden="true" />
				) : (
					<Link2 className="size-[1.15rem]" aria-hidden="true" />
				)}
				<span className="sr-only">Bağlantıyı kopyala</span>
			</button>
			<a
				href={whatsappShareUrl}
				target="_blank"
				rel="noopener noreferrer"
				className={buttonClass}
				title="WhatsApp'ta paylaş"
			>
				<WhatsAppIcon className="size-[1.15rem]" />
				<span className="sr-only">WhatsApp'ta paylaş (yeni sekmede açılır)</span>
			</a>
			<a
				href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
				target="_blank"
				rel="noopener noreferrer"
				className={buttonClass}
				title="Facebook'ta paylaş"
			>
				<FacebookIcon className="size-[1.15rem]" />
				<span className="sr-only">Facebook'ta paylaş (yeni sekmede açılır)</span>
			</a>
			{canShare && (
				<button type="button" onClick={shareNative} className={buttonClass} title="Paylaş">
					<Share2 className="size-[1.15rem]" aria-hidden="true" />
					<span className="sr-only">Paylaş</span>
				</button>
			)}
			<span aria-hidden="true" className="bg-border mx-1 h-5 w-px" />
			<button
				type="button"
				onClick={copyText}
				className={buttonClass}
				title="Yazının metnini kopyala"
			>
				{copied === "text" ? (
					<Check className="text-electric size-[1.15rem]" aria-hidden="true" />
				) : (
					<FileText className="size-[1.15rem]" aria-hidden="true" />
				)}
				<span className="sr-only">Yazının metnini kopyala</span>
			</button>
		</div>
	);
}
