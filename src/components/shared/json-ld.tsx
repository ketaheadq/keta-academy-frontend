/**
 * Structured data for the page, as a JSON-LD script tag.
 *
 * `<` is escaped so text from the CMS can never close the script element early.
 */
export function JsonLd({ data }: Readonly<{ data: object }>) {
	return (
		<script
			type="application/ld+json"
			dangerouslySetInnerHTML={{
				__html: JSON.stringify(data).replace(/</g, String.raw`\u003c`),
			}}
		/>
	);
}
