-- Separate marketing consent on report requests (Ticari İleti Yönetmeliği / İYS).
-- Additive and safe to run more than once. Run before deploying the code that writes these columns.
alter table rapor_talepleri add column if not exists pazarlama_izni boolean default false;
alter table rapor_talepleri add column if not exists onay_surumu text;
