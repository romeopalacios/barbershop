import { bucket, connectGallery, galleryConfigured, readGallery } from './gallery-data.js';

const status = document.querySelector('#gallery-status');
const login = document.querySelector('#gallery-login');
const manager = document.querySelector('#gallery-manager');
const upload = document.querySelector('#gallery-upload');
const signout = document.querySelector('#gallery-signout');
const order = document.querySelector('#gallery-order');
const orderHeading = document.querySelector('#gallery-order-heading');
const empty = document.querySelector('#gallery-empty');
const extensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm'
};

async function initialize() {
  if (!galleryConfigured) {
    status.textContent = 'Connect the Supabase project in gallery-config.js to use the manager.';
    return;
  }

  const client = await connectGallery();
  const storage = client.storage.from(bucket);
  let busy = false;

  async function perform(message, action) {
    if (busy) return;
    busy = true;
    login.querySelector('button').disabled = true;
    upload.querySelector('fieldset').disabled = true;
    signout.disabled = true;
    order.inert = true;
    order.setAttribute('aria-busy', 'true');
    status.textContent = message;
    try {
      status.textContent = await action();
    } catch (error) {
      status.textContent = error.message || 'Something went wrong. Try again.';
    } finally {
      busy = false;
      login.querySelector('button').disabled = false;
      upload.querySelector('fieldset').disabled = false;
      signout.disabled = false;
      order.inert = false;
      order.removeAttribute('aria-busy');
    }
  }

  async function refreshOrder() {
    const items = await readGallery(client);
    order.replaceChildren(...items.map((item, index) => {
      const row = document.createElement('li');
      const media = document.createElement(item.kind === 'video' ? 'video' : 'img');
      media.className = 'item-preview';
      if (item.kind === 'video') {
        media.controls = true;
        media.playsInline = true;
        media.preload = 'metadata';
        media.setAttribute('aria-label', item.caption);
      } else {
        media.alt = item.caption;
        media.loading = 'lazy';
      }
      media.src = item.legacy_path || storage.getPublicUrl(item.storage_path).data.publicUrl;

      const caption = document.createElement('p');
      caption.textContent = item.caption;
      const actions = document.createElement('div');
      actions.className = 'item-actions';

      for (const [label, direction, disabled] of [
        ['Move up', -1, index === 0],
        ['Move down', 1, index === items.length - 1],
        ['Remove', 0, false]
      ]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.setAttribute('aria-label', label + ' — ' + item.caption);
        button.disabled = disabled;
        button.addEventListener('click', () => {
          if (direction) {
            perform('Saving order…', async () => {
              const { error } = await client.rpc('move_gallery_item', { item_id: item.id, direction });
              if (error) throw error;
              await refreshOrder();
              const movedRow = order.children[index + direction];
              const selector = direction === -1 ? 'button:first-child' : 'button:nth-child(2)';
              requestAnimationFrame(() => {
                const moveButton = movedRow?.querySelector(selector);
                (moveButton?.disabled ? movedRow.querySelector('button:not(:disabled)') : moveButton)?.focus();
              });
              return 'Gallery order saved.';
            });
          } else if (window.confirm('Remove “' + item.caption + '” from the gallery?')) {
            perform('Removing media…', async () => {
              const { error } = await client.from('gallery_items').delete().eq('id', item.id).select('id').single();
              if (error) throw error;
              const cleanup = item.storage_path ? await storage.remove([item.storage_path]) : null;
              await refreshOrder();
              return cleanup?.error
                ? 'Removed from the gallery. Storage cleanup failed for ' + item.storage_path + '.'
                : 'Media removed.';
            });
          }
        });
        actions.append(button);
      }
      row.append(media, caption, actions);
      return row;
    }));
    empty.hidden = items.length > 0;
  }

  async function showSession(session) {
    login.hidden = Boolean(session);
    manager.hidden = true;
    signout.hidden = !session;
    upload.hidden = true;
    orderHeading.hidden = true;
    empty.hidden = true;
    order.replaceChildren();
    if (!session) return 'Sign in with your gallery manager account.';

    manager.hidden = false;
    const { data, error } = await client.from('gallery_admins')
      .select('user_id').eq('user_id', session.user.id).maybeSingle();
    if (error) throw error;
    if (!data) return 'This account does not have gallery manager access.';
    await refreshOrder();
    upload.hidden = false;
    orderHeading.hidden = false;
    return '';
  }

  login.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(login);
    perform('Signing in…', async () => {
      const { data, error } = await client.auth.signInWithPassword({
        email: fields.get('email'),
        password: fields.get('password')
      });
      if (error) throw error;
      login.reset();
      return showSession(data.session);
    });
  });

  signout.addEventListener('click', () => perform('Signing out…', async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
    return showSession(null);
  }));

  upload.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(upload);
    const file = fields.get('media');
    const caption = fields.get('caption').trim();
    perform('Uploading ' + file.name + '…', async () => {
      const extension = extensions[file.type];
      if (typeof extension !== 'string' || !file.size) throw new Error('Choose a supported photo or video.');
      if (file.size > 52428800) throw new Error('Choose a file up to 50 MB.');
      if (!caption) throw new Error('Enter a caption for this item.');
      const path = crypto.randomUUID() + '.' + extension;
      const { error: uploadError } = await storage.upload(path, file, { contentType: file.type });
      if (uploadError) throw uploadError;

      const { error: insertError } = await client.from('gallery_items').insert({
        storage_path: path,
        kind: file.type.startsWith('video/') ? 'video' : 'image',
        caption
      });
      if (insertError) {
        const { data, error } = await client.from('gallery_items').select('id')
          .eq('storage_path', path).maybeSingle();
        if (error) throw new Error('Could not verify the upload. Check the gallery and Storage for ' + path + '.');
        if (!data) {
          const { error: cleanupError } = await storage.remove([path]);
          if (cleanupError) throw new Error('Could not publish the upload. Storage cleanup failed for ' + path + '.');
          throw insertError;
        }
      }
      upload.reset();
      await refreshOrder();
      return 'Media published.';
    });
  });

  await perform('Checking sign-in…', async () => {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return showSession(data.session);
  });
}

initialize().catch(error => {
  status.textContent = error.message || 'Could not connect to Supabase.';
});
