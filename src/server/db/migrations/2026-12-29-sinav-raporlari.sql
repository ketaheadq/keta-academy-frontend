-- The topic report of each exam result, prepared when the exam ends and opened without a form.
-- Run it before deploying. Safe to run more than once.
create table if not exists sinav_raporlari (
  sonuc_id integer primary key references sinav_sonuclari(id) on delete cascade,
  veri jsonb,
  yorum jsonb,
  yapay_zeka text,
  hata text,
  acilma_sayisi integer not null default 0,
  ilk_acilma timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists sinav_raporlari_created_at_idx on sinav_raporlari (created_at);
alter table sinav_raporlari enable row level security;
