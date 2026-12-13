-- Private documents for the admin panel (the marketing report on /admin/marketing).
-- Safe to run more than once. Until it is run, /admin/marketing shows a notice instead of the report.
create table if not exists yonetim_belgeleri (
  key text primary key,
  dosya_adi text,
  icerik text not null,
  boyut integer not null,
  updated_at timestamptz not null default now()
);
