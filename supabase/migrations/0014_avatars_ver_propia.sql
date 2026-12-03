-- La subida necesita también permiso de lectura sobre la carpeta propia
create policy "avatars_ver_propia" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
