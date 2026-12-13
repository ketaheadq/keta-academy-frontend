-- The AI visibility log on /admin/marketing/ai-gorunurluk.
-- Safe to run more than once, and optional: the first save on that page creates the table
-- itself if it is missing.
create table if not exists ai_gorunurluk (
  ay text not null,
  arac text not null,
  soru integer not null,
  sonuc text,
  ilk_kaynak text,
  updated_at timestamptz not null default now(),
  primary key (ay, arac, soru)
);
