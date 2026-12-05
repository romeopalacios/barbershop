-- Recovery for a newly configured project whose gallery table is empty.
begin;

lock table public.gallery_items in share row exclusive mode;

do $$
begin
  if exists (select 1 from public.gallery_items) then
    raise exception 'The gallery already contains entries';
  end if;

    insert into public.gallery_items (kind, caption, legacy_path) values
      ('video', 'In the Shop / Video', 'assets/the-don-shop.mp4'),
      ('image', 'In the Shop / 01', 'IMG_5989.jpeg'),
      ('image', 'Braids & Lineup / 02', 'IMG_5239.jpeg'),
      ('image', 'Textured Fade / 03', 'assets/gallery/10.png'),
      ('image', 'Natural Texture / 04', 'assets/gallery/19.jpg'),
      ('image', 'Clean Finish / 05', 'assets/gallery/03.jpg'),
      ('image', 'Creative Cut / 06', 'assets/gallery/04.jpg'),
      ('image', 'Fresh Fade / 07', 'assets/gallery/05.jpg'),
      ('image', 'Braids & Lineup / 08', 'assets/gallery/01.jpg'),
      ('image', 'Fresh High-Top / 09', 'IMG_9090.png'),
      ('image', 'Signature Style / 10', 'assets/gallery/11.jpg'),
      ('image', 'Beard Detail / 11', 'assets/gallery/12.jpg'),
      ('image', 'Community / 12', 'assets/gallery/13.jpg'),
      ('image', 'Client Moment / 13', 'assets/gallery/14.jpg'),
      ('image', 'Taper & Beard / 14', 'assets/gallery/15.jpg'),
      ('image', 'High-Top Detail / 15', 'assets/gallery/16.jpg'),
      ('image', 'Locs & Grooming / 16', 'assets/gallery/17.jpg'),
      ('image', 'Loc Detail / 17', 'assets/gallery/18.jpg'),
      ('image', 'Braids & Beard / 18', 'assets/gallery/20.jpg'),
      ('image', 'Signature Collection / 19', 'IMG_1527.jpg'),
      ('image', 'Detail Work / 20', 'assets/gallery/06.jpg');
end;
$$;

commit;
