-- Members' points (weekly goal, invitations) and the surprise question at the end of a blog post.
-- Run it before deploying. Safe to run more than once.
create table if not exists puanlar (
  id serial primary key,
  kullanici_id integer not null references users(id) on delete cascade deferrable initially deferred,
  tur text not null,
  kaynak text not null,
  puan integer not null,
  olay text,
  created_at timestamptz not null default now(),
  unique (kullanici_id, tur, kaynak)
);
alter table puanlar enable row level security;
alter table users add column if not exists davet_kodu text unique;
alter table users add column if not exists davet_eden_id integer references users(id) on delete set null deferrable initially deferred;
create index if not exists users_davet_eden_id_idx on users (davet_eden_id);
alter table blogs add column if not exists surpriz_soru jsonb;
