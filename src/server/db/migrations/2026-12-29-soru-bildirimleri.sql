-- "Bu soruda hata var" reports from the exam page, and the dated correction notes an exam shows.
-- Run it before deploying. Safe to run more than once.
create table if not exists soru_bildirimleri (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  baslik text,
  deneme_id integer references denemeler(id) on delete set null deferrable initially deferred,
  soru_no integer,
  neden text,
  aciklama text,
  durum text default 'Yeni',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists soru_bildirimleri_deneme_id_idx on soru_bildirimleri (deneme_id);
alter table denemeler add column if not exists duzeltmeler jsonb;
