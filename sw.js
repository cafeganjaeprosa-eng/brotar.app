// Guarda o app no celular para abrir sem internet. Atualiza em segundo plano.
const V = 'diario-plantas-v202';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    caches.open(V).then(async c => {
      const hit = await c.match(r, { ignoreSearch: true });
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })
  );
});

// Notificações enviadas pelo servidor (ex.: 7 dias sem registrar tarefas).
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const on = d.chat && cs.find(c => c.visibilityState === 'visible' && c.focused);
    if (on) { on.postMessage({ chatNew: d.chat }); return; }
    return self.registration.showNotification(d.title || 'Brotar', {
      body: d.body || '', icon: 'icon-192.png', badge: 'badge-96.png',
      tag: d.tag || 'brotar-inatividade', renotify: !!d.chat, data: { url: d.url || './', chat: d.chat || '' }
    });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const n = e.notification.data || {};
  const u = new URL(n.url || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { if (n.chat) c.postMessage({ chatOpen: n.chat }); return c.focus(); } }
    return clients.openWindow(u);
  }));
});
