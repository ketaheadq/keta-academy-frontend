import { ExternalLink, FileDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CmsAttachment } from "@/lib/cms";
import { normalizeTurkish } from "@/lib/utils";

const EXTENSION = /\.([a-z0-9]{1,5})$/i;

/** The file's name as a visitor reads it: "Köklü İfadeler 3.pdf" is shown as "Köklü İfadeler 3". */
function readableName(name: string) {
	return name.replace(EXTENSION, "").replaceAll("_", " ").trim();
}

function extensionOf({ ext, name, url }: CmsAttachment) {
	const path = url.split(/[?#]/)[0];
	return (EXTENSION.exec(ext || name) ?? EXTENSION.exec(path))?.[1]?.toLowerCase() ?? "";
}

/** The name the file is saved under: plain ASCII, so every phone and the media host accept it. */
function downloadName(name: string) {
	const slug = normalizeTurkish(readableName(name))
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
	return `ketalearn-${slug || "ders-notu"}`;
}

/**
 * The address that saves the file instead of opening it. Browsers ignore the `download` attribute
 * for another site's files, so Cloudinary is asked to send the file as an attachment.
 */
function downloadUrl(attachment: CmsAttachment) {
	if (!attachment.url.startsWith("https://res.cloudinary.com/")) return attachment.url;
	return attachment.url.replace(
		"/upload/",
		`/upload/fl_attachment:${downloadName(attachment.name)}/`,
	);
}

/** `kilobytes` as stored with the file: "353 KB", "1,1 MB". */
function formatSize(kilobytes: number) {
	if (kilobytes < 1000) return `${Math.max(1, Math.round(kilobytes))} KB`;
	return `${(kilobytes / 1024).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`;
}

/**
 * The files of a lesson: a PDF is offered as its lecture note, anything else as a plain file.
 * The card sits inside .blog-content, whose unlayered rules underline and recolour every link and
 * space every <p> and <li>: hence the plain <div>s and the `!` on the buttons.
 */
export default function LessonAttachments({
	attachments,
}: Readonly<{ attachments?: CmsAttachment[] | null }>) {
	const files = attachments?.filter((attachment) => attachment.url) ?? [];
	if (files.length === 0) return null;

	return (
		<section className="mt-6 space-y-3" aria-label="Ders dosyaları">
			{files.map((file) => {
				const extension = extensionOf(file);
				const suffix = extension ? `.${extension}` : "";
				const isPdf = extension === "pdf";
				const title = readableName(file.name || "") || "Ders notu";
				const details = [
					isPdf ? "KetaLearn ders notu" : "Ek dosya",
					extension.toUpperCase(),
					file.size ? formatSize(file.size) : null,
				]
					.filter(Boolean)
					.join(" · ");
				return (
					<div
						key={file.url}
						className="border-border bg-secondary/50 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center"
					>
						<div className="flex min-w-0 flex-1 items-center gap-3">
							<span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
								<FileText className="size-5" aria-hidden="true" />
							</span>
							<div className="min-w-0">
								<div className="text-foreground leading-snug font-semibold wrap-break-word">
									{title}
								</div>
								<div className="text-muted-foreground mt-0.5 text-sm">{details}</div>
							</div>
						</div>
						<div className="flex shrink-0 gap-2">
							{isPdf && (
								<Button asChild variant="outline" className="flex-1 no-underline! sm:flex-none">
									<a
										href={file.url}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={`${title}: yeni sekmede aç`}
									>
										<ExternalLink className="size-4" aria-hidden="true" /> Aç
									</a>
								</Button>
							)}
							<Button
								asChild
								className="text-primary-foreground! flex-1 no-underline! sm:flex-none"
							>
								<a
									href={downloadUrl(file)}
									download={`${downloadName(file.name || "")}${suffix}`}
									aria-label={`${title}: indir`}
								>
									<FileDown className="size-4" aria-hidden="true" /> İndir
								</a>
							</Button>
						</div>
					</div>
				);
			})}
		</section>
	);
}
