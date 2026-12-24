/*
  sw.js - a service worker: a small script the browser runs in the background,
  which can answer the app's requests itself.

  This one only handles Pokemon pictures. The first time a picture loads, it
  keeps a copy on the phone. After that, the copy is used, so pictures appear
  at once, even with a weak signal. Everything else (the app's own files, the
  data, events) goes to the network as normal, so the app is never out of date.

  To throw the saved pictures away, for example if PokeMiners replaces them,
  change the name below. The old copies are deleted the next time the app opens.
*/
const KEEP = 'pictures-1';
const PICTURES = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/';

// Use a new version of this file straight away, rather than after every tab closes.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name !== KEEP) await caches.delete(name);  // an older set of pictures
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(PICTURES)) return;
  event.respondWith((async () => {
    const cache = await caches.open(KEEP);
    const saved = await cache.match(event.request.url);
    if (saved) return saved;
    // Asked for in "cors" mode, GitHub's answer can be read and saved. A
    // picture's own request can't be read, so it couldn't be kept properly.
    const response = await fetch(event.request.url, { mode: 'cors', credentials: 'omit' });
    if (response.ok) await cache.put(event.request.url, response.clone());
    return response;
  })());
});
