// Service worker: shows the weigh-in reminder and opens the app straight to the weigh-in.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Rep Crew', {
    body: d.body || 'Step on the scale before breakfast, then log it.',
    icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || (d.url || '').replace(/\W/g, '') || 'rc', data: {url: d.url || './?weighin=1'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || './?weighin=1', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
