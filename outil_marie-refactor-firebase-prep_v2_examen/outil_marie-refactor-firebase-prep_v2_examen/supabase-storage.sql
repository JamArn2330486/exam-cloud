-- Activer Third-Party Auth pour exam-cloud-e3a67 avant d'executer ce script.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 2097152,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- PostgreSQL applique aussi USING comme WITH CHECK pour les insertions et mises a jour.
drop policy if exists profile_photo_owner on storage.objects;
create policy profile_photo_owner on storage.objects
for all to anon, authenticated
using (
    bucket_id = 'profile-photos'
    and (select auth.jwt()->>'iss') = 'https://securetoken.google.com/exam-cloud-e3a67'
    and (select auth.jwt()->>'aud') = 'exam-cloud-e3a67'
    and (storage.foldername(name))[1] = (select auth.jwt()->>'sub')
);

commit;
