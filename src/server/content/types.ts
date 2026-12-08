/** Shape of the content model in `model.ts` (generated once from the Strapi schemas). */

export type FieldType =
	| "string"
	| "email"
	| "uid"
	| "enumeration"
	| "password"
	| "text"
	| "richtext"
	| "blocks"
	| "json"
	| "integer"
	| "biginteger"
	| "decimal"
	| "float"
	| "boolean"
	| "datetime"
	| "date"
	| "time"
	| "media"
	| "component"
	| "relation";

export interface FieldDef {
	readonly name: string;
	readonly type: FieldType;
	readonly column?: string;
	readonly required?: boolean;
	readonly unique?: boolean;
	/** Never sent to the public site (answer keys, phone numbers, tokens). */
	readonly private?: boolean;
	readonly multiple?: boolean;
	readonly repeatable?: boolean;
	readonly component?: string;
	readonly enum?: readonly string[];
	readonly default?: unknown;
	readonly min?: number;
	readonly max?: number;
	readonly maxLength?: number;
	readonly allowedTypes?: readonly string[];
	readonly relation?: "oneToOne" | "oneToMany" | "manyToOne" | "manyToMany";
	readonly target?: string;
	readonly mappedBy?: string;
	readonly inversedBy?: string;
	/** column: a foreign key on this table; join: a join table; inverse: stored on the other side. */
	readonly storage?: "column" | "join" | "inverse";
	readonly joinTable?: string;
}

export interface ContentType {
	readonly table: string;
	readonly kind: "collectionType" | "singleType";
	/** Drafts are rows with `published_at` null; the site only shows published rows. */
	readonly draftAndPublish: boolean;
	readonly displayName: string;
	readonly fields: readonly FieldDef[];
}

export interface ComponentDef {
	readonly displayName: string;
	readonly fields: readonly FieldDef[];
}
