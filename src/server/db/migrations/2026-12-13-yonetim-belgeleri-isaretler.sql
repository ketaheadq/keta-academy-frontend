-- The ticks set on the checklists of a private admin document (the marketing report), keyed by
-- each item's text. Safe to run more than once, and optional: the first tick on
-- /admin/pazarlama adds the column itself if it is missing.
alter table yonetim_belgeleri add column if not exists isaretler jsonb not null default '{}'::jsonb;
