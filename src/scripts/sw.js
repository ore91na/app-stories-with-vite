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
  new CacheFirst({ cacheName: 'osm-tiles' })
);

// Stamen tiles
registerRoute(
  ({ url }) => url.host === 'stamen-tiles.a.ssl.fastly.net',
  new CacheFirst({ cacheName: 'stamen-tiles' })
);

// MapTiler tiles
registerRoute(
  ({ url }) => url.host === 'api.maptiler.com',
  new CacheFirst({ cacheName: 'maptiler-tiles' })
);
