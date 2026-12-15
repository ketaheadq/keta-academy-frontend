-- Lesson records: the purchase behind each tutor review. A review is shown and counted only
-- when it points at a record that has a receipt number and is not cancelled.
-- Additive and safe to run more than once. Run before deploying the code that reads it: from
-- then on, reviews without a record stop showing (they are kept, and can be linked in /admin).
create table if not exists ders_kayitlari (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  ogretmen_id integer references tutoring_profiles(id) on delete set null deferrable initially deferred,
  ders_tarihi date,
  belge_no text,
  iptal boolean default false,
  kod text unique,
  kullanici_id integer references users(id) on delete set null deferrable initially deferred,
  kod_kullanim timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ders_kayitlari_ogretmen_id_idx on ders_kayitlari (ogretmen_id);
create index if not exists ders_kayitlari_kullanici_id_idx on ders_kayitlari (kullanici_id);
alter table tutor_reviews add column if not exists ders_kaydi_id integer unique
  references ders_kayitlari(id) on delete set null deferrable initially deferred;
