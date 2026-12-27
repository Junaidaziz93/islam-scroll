'use strict';
/* Serves the user's pictures, which are kept in this browser, and starts the interface without waiting for the internet.
   Quran, hadith, duas and the lists of Shorts are never kept here: they always come fresh. */
const V = 'app-__VERSION__', SHELL = __SHELL__, BASE = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(f => new Request(BASE + f, { cache: 'reload' })))).then(() => self.skipWaiting())));
/* A browser looks for a new version when the site is opened. Pages that still show the old one are then opened again, once. */
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('app-') && k !== V); await Promise.all(old.map(k => caches.delete(k))); await self.clients.claim();
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => 0);
})()));
self.addEventListener('message', e => { if (e.data === 'claim') self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (/^\/(photos|thumbs)\/[\w.]+$/.test(u.pathname)) return e.respondWith(caches.open('photos').then(c => c.match(u.pathname)).then(r => r || new Response('', { status: 404 })));
  if (!u.href.startsWith(BASE)) return;
  const f = u.pathname.slice(new URL(BASE).pathname.length) || 'index.html';
  if (f.startsWith('videos/') || f === 'sw.js') return;
  e.respondWith(caches.open(V).then(async c => {
    const kept = await c.match(BASE + f); if (kept) return kept;
    const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(BASE + f, r.clone()); return r;
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const open = (e.notification.data || {}).open || '';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async l => {
    if (!l.length) return self.clients.openWindow(BASE + (open ? '?open=' + open : ''));
    await l[0].focus(); if (open) l[0].postMessage({ open });
  }));
});
