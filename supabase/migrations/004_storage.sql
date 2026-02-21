insert into storage.buckets (id, name, public)
values
  ('store-images', 'store-images', true),
  ('offer-images', 'offer-images', true),
  ('avatars',      'avatars',      true)
on conflict (id) do nothing;

create policy "public_read_store_images"
  on storage.objects for select using (bucket_id = 'store-images');

create policy "public_read_offer_images"
  on storage.objects for select using (bucket_id = 'offer-images');

create policy "public_read_avatars"
  on storage.objects for select using (bucket_id = 'avatars');

create policy "auth_upload_avatars"
  on storage.objects for insert with check (
    bucket_id = 'avatars' and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "auth_upload_store_images"
  on storage.objects for insert with check (
    bucket_id in ('store-images', 'offer-images') and auth.uid() is not null
  );
