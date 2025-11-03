'use strict';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = { body: event.data && event.data.text ? event.data.text() : '' }; }
  const title = data.title || 'Notification';
  const body = data.body || '';
  const options = {
    body,
    data: data.data || {},
    icon: '/images/icons/icon-192.png',
    badge: '/images/icons/icon-192.png',
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification && event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      let client = allClients.find((c) => 'focus' in c);
      if (client) {
        client.focus();
        if (url) client.navigate(url);
      } else if (self.clients.openWindow) {
        await self.clients.openWindow(url || '/');
      }
    })()
  );
});
