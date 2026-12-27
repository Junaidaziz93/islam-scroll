/* The Islam Scroll web app used to live at this address and kept itself in visitors' browsers.
   This removes that saved copy so they see the current site. Visitors' own saved photos are left alone. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('app-')) await caches.delete(k);
  await self.clients.claim();
  const open = await self.clients.matchAll({ type: 'window' });
  await self.registration.unregister();
  for (const c of open) c.navigate(c.url).catch(() => 0);
})()));
