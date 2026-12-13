-- Private documents for the admin panel (the marketing report on /admin/marketing).
-- Safe to run more than once, and optional: the first upload on /admin/marketing creates the
-- table itself if it is missing.
create table if not exists yonetim_belgeleri (
  key text primary key,
  dosya_adi text,
  icerik text not null,
  boyut integer not null,
  updated_at timestamptz not null default now()
);
