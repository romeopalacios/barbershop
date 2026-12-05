# The Don LA

## Gallery setup

1. Create or open a Supabase project. Run [the gallery migration](supabase/migrations/20261204000000_gallery.sql) once in the Supabase SQL Editor, or apply it with the Supabase CLI. It creates the public media bucket, gallery tables, and access policies. It seeds the site's existing photos and video in their current order.
2. In Supabase **Authentication → Users**, create a confirmed email/password user for each gallery manager. Copy each user's UUID, then run this in the SQL Editor with the corresponding UUID.

   ```sql
   insert into public.gallery_admins (user_id)
   values ('REPLACE_WITH_USER_UUID')
   on conflict do nothing;
   ```

3. Set the project URL and publishable key in [gallery-config.js](gallery-config.js). Both values are for browser use. Keep secret and service-role keys out of the repository.
4. Publish the static site and open `/gallery-admin.html` to sign in. For local testing, run `python3 -m http.server 8000` and open `http://localhost:8000/gallery-admin.html`.

Upload a JPG, PNG, WebP, MP4, or WebM up to 50 MB with a caption. Use **Move up** and **Move down** to change its position by one. Uploads, moves, and removals appear when visitors reload the gallery.

The original media files are served from the site. Removing one in the manager removes it from the gallery and leaves the source file in the repository. New uploads are served from the Supabase bucket. If the manager reports that Storage cleanup failed after a removal, delete the reported object in Supabase **Storage → barbershop-gallery**.

With the project settings blank, the site serves its original gallery. Once connected, the public gallery reads its list from Supabase.
