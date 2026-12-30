-- The database schema for src/server/content/model.ts. Edited by hand.
create extension if not exists pgcrypto;

create table users (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  username text unique,
  email text unique,
  provider text,
  password text,
  reset_password_token text,
  confirmation_token text,
  confirmed boolean default false,
  blocked boolean default false,
  sinif integer,
  hedef text,
  onay_surumu text,
  onay_tarihi timestamptz,
  davet_kodu text unique,
  davet_eden_id integer references users(id) on delete set null deferrable initially deferred,
  -- When the member showed the address is theirs (a code sent to it, or Google); null until then.
  eposta_dogrulandi_at timestamptz,
  -- Sessions opened before this moment are refused (see closeSessions in server/members.ts).
  oturum_baslangici timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table admission_scores (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text,
  slug text,
  content jsonb,
  table_data text,
  page_id integer,
  is_popular boolean default false,
  university_id integer,
  department_id integer,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on admission_scores (slug);

create table anasayfa_slaytlari (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  baslik text,
  alt_metin text,
  gorsel jsonb,
  buton_yazisi text,
  link text,
  sira integer default 0,
  aktif boolean default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table blogs (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text,
  slug text,
  content jsonb,
  page_id integer,
  is_popular boolean default false,
  seo jsonb,
  image jsonb,
  category text,
  surpriz_soru jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on blogs (slug);

create table contact_pages (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  phone text,
  email text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table courses (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text unique,
  description text,
  thumbnail jsonb,
  duration integer,
  subject_id integer,
  slug text,
  icon jsonb,
  is_popular boolean default false,
  image jsonb,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on courses (slug);

create table course_lessons (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  course_id integer,
  lesson_id integer,
  "order" integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table denemeler (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  baslik text,
  slug text unique,
  aciklama text,
  sinav_turu text default 'Okul',
  sinif_id integer,
  ders_id integer,
  sure_dakika integer default 40,
  one_cikan boolean default false,
  sorular jsonb,
  duzeltmeler jsonb,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table soru_bildirimleri (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  baslik text,
  deneme_id integer,
  soru_no integer,
  neden text,
  aciklama text,
  durum text default 'Yeni',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table departments (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  titile text,
  content jsonb,
  image jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table grades (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text unique,
  slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table iletisim_mesajlari (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  kategori text default 'genel',
  ad_soyad text,
  eposta text,
  telefon text,
  konu text,
  mesaj text,
  durum text default 'Yeni',
  kvkk_onayi boolean default false,
  kaynak text,
  bildirim_hatasi text,
  kullanici_id integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table konular (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  ad text unique,
  slug text unique,
  ders_id integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lessons (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text unique,
  description text,
  video_url text,
  content jsonb,
  attachments jsonb,
  quiz_id integer,
  slug text,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on lessons (slug);

create table lesson_progresses (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  learner_id integer,
  lesson_id integer,
  completed_at timestamptz,
  is_completed boolean default false,
  user_plus_lesson_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table pages (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  slug text,
  title text,
  page_category_id integer,
  page_type text,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on pages (slug);

create table page_categories (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text,
  slug text,
  icon jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on page_categories (slug);

create table privacy_policies (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  text jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table quizzes (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text,
  description text,
  questions jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table quiz_progresses (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  learner_id integer,
  quiz_id integer,
  result jsonb,
  completed_at timestamptz,
  score integer,
  quiz_status text,
  user_plus_quiz_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table rapor_talepleri (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  ad_soyad text,
  telefon text,
  yakinlik text,
  durum text default 'Aranacak',
  rapor_linki text,
  deneme_baslik text,
  net double precision,
  zayif_konular text,
  kaynak text,
  rapor_izni boolean default false,
  arama_izni boolean default false,
  pazarlama_izni boolean default false,
  onay_surumu text,
  arama_notlari jsonb,
  yapay_zeka_yorumu jsonb,
  hoca_notu text,
  yapay_zeka text,
  yapay_zeka_hatasi text,
  bildirim_hatasi text,
  rapor_acilma_sayisi integer default 0,
  ilk_acilma timestamptz,
  sinav_sonucu_id integer,
  rapor_verisi jsonb,
  rapor_anahtari text unique,
  kullanici_id integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table settings (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  site_name text,
  logo jsonb,
  favicon jsonb,
  default_seodescription text,
  analytics_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table sinav_sonuclari (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  deneme_id integer,
  deneme_baslik text,
  cevaplar jsonb,
  dogru integer,
  yanlis integer,
  bos integer,
  net double precision,
  konu_oranlari jsonb,
  kaynak text,
  utm jsonb,
  oturum_id text,
  sure_saniye integer,
  sonuc_anahtari text unique,
  kullanici_id integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table subjects (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text unique,
  slug text unique,
  description text,
  icon jsonb,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table term_and_conditions (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  text jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table tutor_reviews (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  tutor_document_id text,
  rating integer,
  comment text,
  author_id integer,
  user_plus_tutor_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table tutoring_profiles (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  name text unique,
  slug text unique,
  title text,
  phone text,
  content jsonb,
  experties text,
  price integer,
  success_rate integer,
  profile_picture jsonb,
  student_count integer,
  exprience_years integer,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table universities (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text,
  description text,
  content jsonb,
  slug text,
  ranking integer,
  seo_title text,
  seo_description text,
  image jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on universities (slug);

create table user_course_progresses (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  learner_id integer,
  course_id integer,
  completed_at timestamptz,
  course_status text default 'not_started',
  user_plus_course_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table videos (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text,
  slug text,
  href text,
  page_id integer,
  is_popular boolean default false,
  seo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index on videos (slug);

create table quiz_pdfs (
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

create table admission_scores_related_datas (
  source_id integer not null references admission_scores(id) on delete cascade deferrable initially deferred,
  target_id integer not null references admission_scores(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on admission_scores_related_datas (target_id);
create table blogs_related_datas (
  source_id integer not null references blogs(id) on delete cascade deferrable initially deferred,
  target_id integer not null references blogs(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on blogs_related_datas (target_id);
create table courses_grades (
  source_id integer not null references courses(id) on delete cascade deferrable initially deferred,
  target_id integer not null references grades(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on courses_grades (target_id);
create table denemeler_konular (
  source_id integer not null references denemeler(id) on delete cascade deferrable initially deferred,
  target_id integer not null references konular(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on denemeler_konular (target_id);
create table konular_siniflar (
  source_id integer not null references konular(id) on delete cascade deferrable initially deferred,
  target_id integer not null references grades(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on konular_siniflar (target_id);
create table konular_ders_videolari (
  source_id integer not null references konular(id) on delete cascade deferrable initially deferred,
  target_id integer not null references lessons(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on konular_ders_videolari (target_id);
create table tutoring_profiles_subjects (
  source_id integer not null references tutoring_profiles(id) on delete cascade deferrable initially deferred,
  target_id integer not null references subjects(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on tutoring_profiles_subjects (target_id);
create table videos_related_datas (
  source_id integer not null references videos(id) on delete cascade deferrable initially deferred,
  target_id integer not null references videos(id) on delete cascade deferrable initially deferred,
  position double precision not null default 0,
  primary key (source_id, target_id)
);
create index on videos_related_datas (target_id);

alter table admission_scores add foreign key (page_id) references pages(id) on delete set null deferrable initially deferred;
create index on admission_scores (page_id);
alter table admission_scores add foreign key (university_id) references universities(id) on delete set null deferrable initially deferred;
create index on admission_scores (university_id);
alter table admission_scores add foreign key (department_id) references departments(id) on delete set null deferrable initially deferred;
create index on admission_scores (department_id);
alter table blogs add foreign key (page_id) references pages(id) on delete set null deferrable initially deferred;
create index on blogs (page_id);
alter table courses add foreign key (subject_id) references subjects(id) on delete set null deferrable initially deferred;
create index on courses (subject_id);
alter table course_lessons add foreign key (course_id) references courses(id) on delete cascade deferrable initially deferred;
create index on course_lessons (course_id);
alter table course_lessons add foreign key (lesson_id) references lessons(id) on delete cascade deferrable initially deferred;
create index on course_lessons (lesson_id);
alter table denemeler add foreign key (sinif_id) references grades(id) on delete set null deferrable initially deferred;
create index on denemeler (sinif_id);
alter table denemeler add foreign key (ders_id) references subjects(id) on delete set null deferrable initially deferred;
create index on denemeler (ders_id);
alter table soru_bildirimleri add foreign key (deneme_id) references denemeler(id) on delete set null deferrable initially deferred;
create index on soru_bildirimleri (deneme_id);
alter table iletisim_mesajlari add foreign key (kullanici_id) references users(id) on delete set null deferrable initially deferred;
create index on iletisim_mesajlari (kullanici_id);
alter table konular add foreign key (ders_id) references subjects(id) on delete set null deferrable initially deferred;
create index on konular (ders_id);
alter table lessons add foreign key (quiz_id) references quizzes(id) on delete set null deferrable initially deferred;
create index on lessons (quiz_id);
alter table lesson_progresses add foreign key (learner_id) references users(id) on delete cascade deferrable initially deferred;
create index on lesson_progresses (learner_id);
alter table lesson_progresses add foreign key (lesson_id) references lessons(id) on delete set null deferrable initially deferred;
create index on lesson_progresses (lesson_id);
alter table pages add foreign key (page_category_id) references page_categories(id) on delete set null deferrable initially deferred;
create index on pages (page_category_id);
alter table quiz_progresses add foreign key (learner_id) references users(id) on delete cascade deferrable initially deferred;
create index on quiz_progresses (learner_id);
alter table quiz_progresses add foreign key (quiz_id) references quizzes(id) on delete set null deferrable initially deferred;
create index on quiz_progresses (quiz_id);
alter table rapor_talepleri add foreign key (sinav_sonucu_id) references sinav_sonuclari(id) on delete set null deferrable initially deferred;
create index on rapor_talepleri (sinav_sonucu_id);
alter table rapor_talepleri add foreign key (kullanici_id) references users(id) on delete set null deferrable initially deferred;
create index on rapor_talepleri (kullanici_id);
alter table sinav_sonuclari add foreign key (deneme_id) references denemeler(id) on delete set null deferrable initially deferred;
create index on sinav_sonuclari (deneme_id);
alter table sinav_sonuclari add foreign key (kullanici_id) references users(id) on delete set null deferrable initially deferred;
create index on sinav_sonuclari (kullanici_id);
alter table tutor_reviews add foreign key (author_id) references users(id) on delete cascade deferrable initially deferred;
create index on tutor_reviews (author_id);
alter table user_course_progresses add foreign key (learner_id) references users(id) on delete cascade deferrable initially deferred;
create index on user_course_progresses (learner_id);
alter table user_course_progresses add foreign key (course_id) references courses(id) on delete set null deferrable initially deferred;
create index on user_course_progresses (course_id);
alter table videos add foreign key (page_id) references pages(id) on delete set null deferrable initially deferred;
create index on videos (page_id);

-- Uploaded files (admin panel, question-writer API). Content stores a copy of the file's JSON;
-- this table is the library, and lets the question-writer API refer to images by id.
create table if not exists files (
  id serial primary key,
  document_id text not null unique default replace(gen_random_uuid()::text, '-', ''),
  name text,
  alternative_text text,
  caption text,
  width integer,
  height integer,
  formats jsonb,
  hash text,
  ext text,
  mime text,
  size double precision,
  url text not null,
  preview_url text,
  provider text,
  provider_metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Private documents shown only inside the admin panel (the marketing report on /admin/pazarlama).
-- Kept in the database, never in the repository or under public/.
create table if not exists yonetim_belgeleri (
  key text primary key,
  dosya_adi text,
  icerik text not null,
  boyut integer not null,
  updated_at timestamptz not null default now(),
  isaretler jsonb not null default '{}'::jsonb
);

-- The AI visibility log on /admin/pazarlama/ai-gorunurluk: whether an AI assistant named the
-- site for one of the fixed questions, per month. K = cited with a link, A = named, - = absent.
create table if not exists ai_gorunurluk (
  ay text not null,
  arac text not null,
  soru integer not null,
  sonuc text,
  ilk_kaynak text,
  updated_at timestamptz not null default now(),
  primary key (ay, arac, soru)
);

-- The topic report of each exam result, prepared when the exam ends and opened without a form.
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

-- Members' points: one row per thing that earned them (`tur` and `kaynak`), so nothing pays twice.
-- `olay` is the sitting that earned the row; a repeated request gets the same answer.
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
create index if not exists users_davet_eden_id_idx on users (davet_eden_id);

-- Codes e-mailed to a member to verify an address: the account's own, or the one it is moving to
-- (`eposta`). Only a keyed hash of the code is kept, and of the sender's IP address (to limit how
-- many one place can ask for). Rows live a day (api/cron/temizlik).
create table if not exists eposta_kodlari (
  id serial primary key,
  kullanici_id integer not null references users(id) on delete cascade deferrable initially deferred,
  eposta text not null,
  kod_ozeti text not null,
  ip_ozeti text,
  -- 'dogrulama': verify or move the address, 'sifre': set a new password
  amac text not null default 'dogrulama',
  deneme integer not null default 0,
  gecerlilik timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists eposta_kodlari_kullanici_id_idx on eposta_kodlari (kullanici_id);
create index if not exists eposta_kodlari_created_at_idx on eposta_kodlari (created_at);

-- Keep this last, so that it covers every table above.
-- Closes Supabase's automatic web API (the anon and authenticated roles) to every table. Nothing
-- of ours uses it: the site logs in as postgres, which owns the tables, so row level security
-- does not apply to it and no policies are needed. The backup's login has bypassrls.
do $$
declare
  t record;
begin
  -- Give up rather than hold up the live site while waiting for a busy table; then run it again.
  perform set_config('lock_timeout', '5s', true);
  for t in select tablename from pg_tables where schemaname = 'public' order by tablename loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
  -- A plain Postgres (Docker, CI) does not have Supabase's roles.
  if exists (select from pg_roles where rolname = 'anon')
    and exists (select from pg_roles where rolname = 'authenticated') then
    revoke all on all tables in schema public from anon, authenticated;
    revoke all on all sequences in schema public from anon, authenticated;
    -- Tables added later start closed too.
    alter default privileges in schema public revoke all on tables from anon, authenticated;
    alter default privileges in schema public revoke all on sequences from anon, authenticated;
  end if;
end
$$;
