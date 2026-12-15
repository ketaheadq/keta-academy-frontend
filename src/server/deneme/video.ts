/**
 * Video solutions of an exam or a lesson quiz: the teacher pastes a link on a question (admin
 * panel or the soru-yazari API). A link on the first question alone stands for the whole exam.
 */

/** The link when it is a usable https address, else null. */
export function videoLink(value: unknown): string | null {
	if (typeof value !== "string") return null;
	try {
		const url = new URL(value.trim());
		return url.protocol === "https:" && url.hostname.includes(".") ? url.href : null;
	} catch {
		return null;
	}
}

export type VideoSolutions = {
	/** One video for the whole exam. */
	deneme: string | null;
	sorular: { no: number; url: string }[];
};

export function videoSolutions(sorular: { videoCozum?: unknown }[]): VideoSolutions {
	const links = sorular.flatMap((soru, index) => {
		const url = videoLink(soru.videoCozum);
		return url ? [{ no: index + 1, url }] : [];
	});
	if (links.length === 1 && links[0].no === 1 && sorular.length > 1)
		return { deneme: links[0].url, sorular: [] };
	return { deneme: null, sorular: links };
}
