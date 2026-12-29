-- E-mail verification: the codes sent to members, when an address was verified, and the moment
-- from which a member's sessions count (earlier ones are closed).
-- Run it before deploying. Safe to run more than once.
alter table users add column if not exists eposta_dogrulandi_at timestamptz;
alter table users add column if not exists oturum_baslangici timestamptz;
-- Google has already shown who owns a Google account's address.
update users set eposta_dogrulandi_at = created_at
  where eposta_dogrulandi_at is null and provider = 'google';
create table if not exists eposta_kodlari (
  id serial primary key,
  kullanici_id integer not null references users(id) on delete cascade deferrable initially deferred,
  eposta text not null,
  kod_ozeti text not null,
  ip_ozeti text,
  deneme integer not null default 0,
  gecerlilik timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists eposta_kodlari_kullanici_id_idx on eposta_kodlari (kullanici_id);
create index if not exists eposta_kodlari_created_at_idx on eposta_kodlari (created_at);
alter table eposta_kodlari enable row level security;
