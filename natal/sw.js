/* Service worker do Calendário do Advento 100zinho: só cuida das notificações push. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data && e.data.text() }; }
  const titulo = d.titulo || 'Calendário do Advento 100zinho';
  e.waitUntil(self.registration.showNotification(titulo, {
    body: d.texto || 'Sua caixa de hoje está liberada! 🎁',
    tag: 'advento-100zinho',
    renotify: true,
    data: { url: d.url || '/natal/' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/natal/';
  e.waitUntil((async () => {
    const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abas) { if (c.url.includes('/natal')) { await c.focus(); return; } }
    await self.clients.openWindow(url);
  })());
});
