/* Service Worker (InjectManifest) for Vite PWA */
/* eslint-disable no-undef */

import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

// Ensure the latest SW takes control asap
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Precaching generated assets
precacheAndRoute(self.__WB_MANIFEST || []);

// Helper: 1x1 transparent PNG response for tile fallback
const __EMPTY_TILE_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO3XK7UAAAAASUVORK5CYII=';
function emptyTileResponse() {
  try {
    const bytes = atob(__EMPTY_TILE_BASE64);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return new Response(arr, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch (_) {
    return new Response('', { headers: { 'Content-Type': 'image/png' } });
  }
}

// Google Fonts stylesheets
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({
    cacheName: 'google-fonts-stylesheets',
  })
);

// Google Fonts webfonts
registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'google-fonts-webfonts',
  })
);

// Minimal: show local notification when page posts a message { type: 'notify' }
self.addEventListener('message', (event) => {
  const data = event?.data || {};
  if (data && data.type === 'notify') {
    const title = data.title || 'Notification';
    const body = data.body || '';
    const options = {
      body,
      data: data.data || {},
      icon: '/images/icons/icon-192.png',
      badge: '/images/icons/icon-192.png',
    };
    event.waitUntil(self.registration.showNotification(title, options));
  }
});

// Story API base
const STORY_API_ORIGIN = 'https://story-api.dicoding.dev';

// JSON/data from Story API (NetworkFirst)
registerRoute(
  ({ request, url }) => url.origin === STORY_API_ORIGIN && request.destination !== 'image',
  new NetworkFirst({
    cacheName: 'story-api-json',
  })
);

// Images from Story API (StaleWhileRevalidate)
registerRoute(
  ({ request, url }) => url.origin === STORY_API_ORIGIN && request.destination === 'image',
  new StaleWhileRevalidate({
    cacheName: 'story-api-images',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

// OSM tiles
registerRoute(
  ({ url }) => /^(?:[abc]\.)?tile\.openstreetmap\.org$/i.test(url.host),
  new CacheFirst({
    cacheName: 'osm-tiles',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      { handlerDidError: () => emptyTileResponse() },
    ],
  })
);

// Stamen tiles
registerRoute(
  ({ url }) => url.host === 'stamen-tiles.a.ssl.fastly.net',
  new CacheFirst({
    cacheName: 'stamen-tiles',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      { handlerDidError: () => emptyTileResponse() },
    ],
  })
);

// MapTiler tiles
registerRoute(
  ({ url }) => url.host === 'api.maptiler.com',
  new CacheFirst({
    cacheName: 'maptiler-tiles',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      { handlerDidError: () => emptyTileResponse() },
    ],
  })
);
