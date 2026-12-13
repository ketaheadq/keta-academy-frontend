"""
One-off generator: reads the Strapi schemas (content types, components, the user extension)
and writes
  - src/server/db/schema.sql      the new, plain Postgres schema
  - src/server/content/model.ts   the content model the data layer, admin panel and the
                                  export tool are driven by

Usage: py scripts/strapi-export/generate-model.py ../keta-academy-strapi

The output files are committed; once Strapi is gone they are edited by hand.
"""
import json
import re
import sys
from pathlib import Path

STRAPI = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]

# Not content: caches of generated files and per-user data with their own handwritten tables.
SKIP = {"quiz-pdf", "deneme-pdf"}


def snake(name: str) -> str:
    s = re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", name)
    return s.replace("-", "_").lower()


def load(path: Path):
    return json.loads(path.read_text(encoding="utf8"))  # NOSONAR a schema folder the developer names


types = {}
for f in sorted(STRAPI.glob("src/api/*/content-types/*/schema.json")):
    name = f.parent.name
    if name in SKIP:
        continue
    types[f"api::{name}.{name}"] = load(f)
user = load(STRAPI / "src/extensions/users-permissions/content-types/user/schema.json")

components = {}
for f in sorted(STRAPI.glob("src/components/*/*.json")):
    components[f"{f.parent.name}.{f.stem}"] = load(f)

USER_UID = "plugin::users-permissions.user"
tables = {uid: s["collectionName"] for uid, s in types.items()}
tables[USER_UID] = "users"

SCALAR = {
    "string": "text", "email": "text", "uid": "text", "enumeration": "text", "password": "text",
    "text": "text", "richtext": "text", "blocks": "jsonb", "json": "jsonb",
    "integer": "integer", "biginteger": "bigint", "decimal": "double precision", "float": "double precision",
    "boolean": "boolean", "datetime": "timestamptz", "date": "date", "time": "time",
    "media": "jsonb", "component": "jsonb",
}


def field_def(name, a, uid):
    t = a["type"]
    d = {"name": name, "type": t}
    for key in ("required", "unique", "private", "multiple", "repeatable", "component", "enum",
                "default", "min", "max", "maxLength", "allowedTypes"):
        if key in a:
            d[key] = a[key]
    if t == "relation":
        rel = a["relation"]
        target = a["target"]
        d["relation"] = rel
        d["target"] = target
        if "mappedBy" in a:
            d["mappedBy"] = a["mappedBy"]
            d["storage"] = "inverse"
        elif rel in ("manyToOne", "oneToOne"):
            d["storage"] = "column"
            d["column"] = f"{snake(name)}_id"
        else:  # manyToMany or unidirectional oneToMany
            d["storage"] = "join"
            d["joinTable"] = f"{tables[uid]}_{snake(name)}"
        if "inversedBy" in a:
            d["inversedBy"] = a["inversedBy"]
    else:
        d["column"] = snake(name)
    return d


model = {}
ddl = ["-- Generated from the Strapi schemas by scripts/strapi-export/generate-model.py; edit by hand from now on.",
       "create extension if not exists pgcrypto;", ""]
joins = []
fks = []


def relation_ddl(table, f, cols):
    """A relation field: a foreign-key column on this table, or a join table of its own."""
    if f["storage"] == "column":
        cols.append(f'  {f["column"]} integer')
        fks.append(f'alter table {table} add foreign key ({f["column"]}) references {tables[f["target"]]}(id) on delete set null;')
        fks.append(f'create index on {table} ({f["column"]});')
    elif f["storage"] == "join":
        jt = f["joinTable"]
        tgt = tables[f["target"]]
        a_col, b_col = "source_id", "target_id"
        joins.append(f"create table {jt} (\n  {a_col} integer not null references {table}(id) on delete cascade,\n"
                     f"  {b_col} integer not null references {tgt}(id) on delete cascade,\n"
                     f"  position double precision not null default 0,\n  primary key ({a_col}, {b_col})\n);")
        joins.append(f"create index on {jt} ({b_col});")


def sql_default(v):
    if v is True:
        return "true"
    if v is False:
        return "false"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def column_ddl(f):
    sql = SCALAR[f["type"]]
    line = f'  "{f["column"]}" {sql}' if f["column"] in ("order", "position", "user") else f'  {f["column"]} {sql}'
    if f.get("unique"):
        line += " unique"
    if "default" in f and f["type"] in ("boolean", "integer", "string", "enumeration", "float", "decimal"):
        line += " default " + sql_default(f["default"])
    return line


def table_for(uid, schema, fields, extra_cols=()):
    table = tables[uid]
    dp = schema.get("options", {}).get("draftAndPublish", False)
    cols = ["  id serial primary key",
            "  document_id text not null unique default replace(gen_random_uuid()::text, '-', '')"]
    cols += list(extra_cols)
    for f in fields:
        if f["type"] == "relation":
            relation_ddl(table, f, cols)
        else:
            cols.append(column_ddl(f))
    cols.append("  created_at timestamptz not null default now()")
    cols.append("  updated_at timestamptz not null default now()")
    if dp:
        cols.append("  published_at timestamptz")
    ddl.append(f"create table {table} (\n" + ",\n".join(cols) + "\n);")
    for f in fields:
        if f.get("column") == "slug" and not f.get("unique"):
            ddl.append(f"create index on {table} (slug);")
    ddl.append("")
    return dp


user_fields = [field_def(n, a, USER_UID) for n, a in user["attributes"].items() if n != "role"]
for f in user_fields:
    if f["name"] == "email":
        f["unique"] = True
table_for(USER_UID, user, user_fields)
model[USER_UID] = {"table": "users", "kind": "collectionType", "draftAndPublish": False,
                   "displayName": "Üye", "fields": user_fields}

for uid, s in types.items():
    fields = [field_def(n, a, uid) for n, a in s["attributes"].items()]
    dp = table_for(uid, s, fields)
    model[uid] = {"table": tables[uid], "kind": s["kind"], "draftAndPublish": dp,
                  "displayName": s["info"].get("displayName", uid), "fields": fields}

comp_model = {}
for cuid, c in components.items():
    comp_model[cuid] = {"displayName": c["info"].get("displayName", cuid),
                        "fields": [field_def(n, a, None) if a["type"] != "relation" else
                                   {"name": n, "type": "relation", "relation": a["relation"], "target": a["target"]}
                                   for n, a in c["attributes"].items()]}

# Generated files (PDF caches) and members' own records.
ddl.append("""create table quiz_pdfs (
  quiz_document_id text primary key,
  content_hash text not null,
  pdf bytea not null,
  updated_at timestamptz not null default now()
);

create table deneme_pdfs (
  deneme_document_id text primary key,
  content_hash text not null,
  pdf bytea not null,
  updated_at timestamptz not null default now()
);
""")

out_sql = ROOT / "src/server/db/schema.sql"
out_sql.parent.mkdir(parents=True, exist_ok=True)
out_sql.write_text("\n".join(ddl + joins + [""] + fks) + "\n", encoding="utf8")

out_ts = ROOT / "src/server/content/model.ts"
out_ts.parent.mkdir(parents=True, exist_ok=True)
out_ts.write_text(
    "// Generated from the Strapi schemas by scripts/strapi-export/generate-model.py; edit by hand from now on.\n"
    "import type { ComponentDef, ContentType } from \"./types\";\n\n"
    f"export const CONTENT_TYPES = {json.dumps(model, ensure_ascii=False, indent='\t')} as const satisfies Record<string, ContentType>;\n\n"
    f"export const COMPONENTS = {json.dumps(comp_model, ensure_ascii=False, indent='\t')} as const satisfies Record<string, ComponentDef>;\n",
    encoding="utf8")
print(f"{len(model)} types, {len(comp_model)} components -> {out_sql.relative_to(ROOT)}, {out_ts.relative_to(ROOT)}")
