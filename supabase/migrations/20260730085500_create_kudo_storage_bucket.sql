-- Storage for Kudo attachments.
--
-- Private bucket: these are internal company photos of colleagues. A public
-- bucket would make every uploaded image world-readable to anyone who learns or
-- guesses a URL, with no session required. Reads are served as signed URLs
-- minted server-side instead.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'kudo-images',
  'kudo-images',
  false,
  5242880,                              -- 5 MB, matching the server-side check
  array['image/jpeg', 'image/png']      -- specs allow .jpg/.png only (ID-21..ID-24)
)
on conflict (id) do nothing;

-- Object paths are RANDOM and carry no uploader id: `<uuid>/<uuid>.<ext>`.
--
-- The obvious scheme — namespacing objects under `<auth.uid()>/` and checking
-- that prefix on insert — cannot be used here. The uid would sit in the object
-- path and therefore in every signed URL, so an anonymous Kudo's sender would be
-- recoverable from its own attachment, undoing the masking in public.kudos_feed.
--
-- Ownership is instead enforced through storage.objects.owner, which Supabase
-- Storage populates with auth.uid() on upload. That gives the same "only the
-- uploader may delete this" guarantee without putting identity in the path.
create policy "authenticated users may upload kudo images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'kudo-images');

create policy "a user may remove kudo images they uploaded"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'kudo-images'
    and owner = (select auth.uid())
  );

-- Reads are restricted to the UPLOADER, not merely to authenticated users.
--
-- The permissive version — `using (bucket_id = 'kudo-images')` — reopens the
-- anonymity hole by a side door. `storage.objects.owner` holds the uploader's
-- uid, and public.kudo_images maps a Kudo to its object path, so any signed-in
-- user could walk kudo → path → owner and unmask an anonymous sender. RLS
-- cannot hide a single column, so the row itself has to be withheld.
--
-- This is sufficient for the write path built here (upload, verify, clean up),
-- which is all this plan ships. When the read path arrives — the Live Board and
-- View Kudo screens, both out of scope — it must serve attachments as signed
-- URLs minted server-side with the service role, NOT by widening this policy.
create policy "a user may read kudo images they uploaded"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'kudo-images'
    and owner = (select auth.uid())
  );
