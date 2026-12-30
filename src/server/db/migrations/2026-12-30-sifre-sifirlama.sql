-- Password reset: what a code is for, so a code sent for one thing cannot do the other
-- ('dogrulama': verify or move the address, 'sifre': set a new password).
-- Run it before deploying. Safe to run more than once.
alter table eposta_kodlari add column if not exists amac text not null default 'dogrulama';
