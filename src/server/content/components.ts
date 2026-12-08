import { COMPONENTS } from "./model";
import type { ComponentDef, FieldDef } from "./types";

const DEFS = COMPONENTS as unknown as Record<string, ComponentDef>;

/**
 * Component items need a stable numeric id: quiz answers are keyed by question and option id.
 * Items that come without one (new questions from the admin panel or the content API) get one.
 */
export function withComponentIds(value: unknown, fields: readonly FieldDef[]): unknown {
	if (Array.isArray(value)) return value.map((v) => withComponentIds(v, fields));
	if (!value || typeof value !== "object") return value;
	const item = { ...(value as Record<string, unknown>) };
	if (typeof item.id !== "number") item.id = Math.floor(Math.random() * 2_000_000_000) + 1;
	for (const field of fields) {
		if (field.type === "component" && field.component) {
			item[field.name] = withComponentIds(item[field.name], DEFS[field.component]?.fields ?? []);
		}
	}
	return item;
}

export const componentFields = (uid: string | undefined) => (uid ? (DEFS[uid]?.fields ?? []) : []);
