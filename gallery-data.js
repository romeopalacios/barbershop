import { galleryConfig } from './gallery-config.js';

export const galleryConfigured = Boolean(galleryConfig.url && galleryConfig.publishableKey);
export const bucket = 'barbershop-gallery';

export async function connectGallery(options) {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  return createClient(galleryConfig.url, galleryConfig.publishableKey, options);
}

export async function readGallery(client) {
  const items = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from('gallery_items')
      .select('id, kind, caption, legacy_path, storage_path')
      .order('position').order('id').range(offset, offset + pageSize - 1);
    if (error) throw error;
    items.push(...data);
    if (data.length < pageSize) return items;
  }
}
