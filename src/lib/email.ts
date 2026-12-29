/** The longest address mail servers accept. */
const MAX_LENGTH = 254;

/**
 * Whether the text looks like an e-mail address: something@domain.tld, without spaces.
 * Checked in steps because the usual single pattern gets very slow on long, hostile input.
 */
export function isEmail(value: string): boolean {
	if (value.length > MAX_LENGTH || /\s/.test(value)) return false;
	const [name, domain, ...rest] = value.split("@");
	if (!name || !domain || rest.length) return false;
	const dot = domain.lastIndexOf(".");
	return dot > 0 && domain.length - dot > 2;
}

/**
 * Whether the address is a Gmail one. Its owner signs up with Google instead of a password: one
 * step, and nobody else can open an account on their address first.
 */
export function isGmail(value: string): boolean {
	return /@(gmail|googlemail)\.com$/i.test(value.trim());
}
