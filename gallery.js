import { bucket, connectGallery, galleryConfigured, readGallery } from './gallery-data.js';

async function showGallery() {
  const gallery = document.querySelector('.gallery');
  const originalItems = new Map(Array.from(gallery.children, figure => [
    figure.querySelector('img, source').getAttribute('src'), figure
  ]));
  gallery.replaceChildren();
  const client = await connectGallery({
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const items = await readGallery(client);
  const figures = items.flatMap(item => {
    if (item.legacy_path) {
      const original = originalItems.get(item.legacy_path);
      if (!original) return [];
      original.classList.remove('reveal', 'delay-1');
      return [original];
    }

    const figure = document.createElement('figure');
    figure.className = 'gallery-item';
    const caption = document.createElement('figcaption');
    caption.textContent = item.caption;

    const media = document.createElement(item.kind === 'video' ? 'video' : 'img');
    if (item.kind === 'video') {
      figure.classList.add('gallery-video');
      media.controls = true;
      media.playsInline = true;
      media.preload = 'metadata';
      media.setAttribute('aria-label', item.caption);
    } else {
      media.alt = item.caption;
      media.loading = 'lazy';
      media.decoding = 'async';
    }
    media.src = client.storage.from(bucket).getPublicUrl(item.storage_path).data.publicUrl;
    figure.append(media, caption);
    return [figure];
  });

  if (figures.length) {
    gallery.replaceChildren(...figures);
  } else {
    const message = document.createElement('p');
    message.textContent = 'No gallery media yet.';
    gallery.replaceChildren(message);
  }
}

if (galleryConfigured) {
  showGallery().catch(error => {
    console.warn('Could not load gallery from Supabase', error);
    const message = document.createElement('p');
    message.textContent = 'The gallery is temporarily unavailable.';
    document.querySelector('.gallery').replaceChildren(message);
  });
}
