const CACHE = 'excellence-v69';
const SHELL = ['/', '/index.html', '/style.css', '/i18n.js', '/offline.js', '/games.js', '/courses.js', '/app.js', '/manifest.json', '/img/logo.jpg', '/img/hero.jpg', '/img/book-maths.jpg', '/img/book-physique.jpg', '/img/book-bac.jpg', '/img/icon.svg', '/img/icon-192.png', '/img/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return;
  const isSameOrigin = url.origin === location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const isImg = isSameOrigin && url.pathname.startsWith('/img/');
  if (isImg || isFont) {
    e.respondWith(
      caches.match(e.request).then(cached => {
        const net = fetch(e.request).then(res => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(e.request, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }
  if (!isSameOrigin) return;
  e.respondWith(
    Promise.race([
      fetch(e.request).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('net_timeout')), 3500)),
    ]).catch(() => caches.match(e.request).then(r => r || caches.match('/index.html')))
  );
});

self.addEventListener('sync', e => {
  if (e.tag === 'ce-outbox-sync') {
    e.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
        for (const c of list) c.postMessage({ type: 'RUN_OFFLINE_SYNC' });
      })
    );
  }
});

// Background Push & Incoming Call Wake Notification handling
function showCallNotif(data) {
  const isCall = data && (data.type === 'incoming_call' || data.call_id);
  const opts = {
    body: data.body || (isCall ? 'Appel vocal entrant — Appuyez pour répondre' : 'Nouvelle notification'),
    icon: '/img/icon-192.png',
    badge: '/img/icon-192.png',
    tag: isCall ? 'ce-incoming-call' : (data.tag || undefined),
    renotify: !!isCall,
    requireInteraction: !!isCall,
    vibrate: isCall ? [500, 250, 500, 250, 700, 250, 500] : [120, 60, 120],
    data: { link: data.link || '#/', call_id: data.call_id || '' },
  };
  if (isCall) {
    opts.actions = [
      { action: 'answer', title: '📞 Répondre' },
      { action: 'decline', title: '✕ Refuser' },
    ];
  }
  return self.registration.showNotification(data.title || "Centre l'Excellence", opts);
}

self.addEventListener('push', e => {
  let data = { title: "Centre l'Excellence", body: 'Nouvelle notification' };
  if (e.data) {
    try { data = e.data.json(); } catch { try { data.body = e.data.text(); } catch {} }
  }
  const isCall = data && (data.type === 'incoming_call' || data.call_id);
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      let visibleClient = null;
      for (const c of list) {
        if (isCall) c.postMessage({ type: 'POLL_CALL_NOW', call_id: data.call_id || '' });
        if (c.visibilityState === 'visible') visibleClient = c;
      }
      // If app is open & visible and this is an incoming call, let the in-app ringing screen handle it (no msg banner!)
      if (isCall && visibleClient) return;
      return showCallNotif(data);
    })
  );
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'INCOMING_CALL_NOTIF') {
    e.waitUntil(showCallNotif({ type: 'incoming_call', title: d.title, body: d.body, call_id: d.call_id, link: d.link || '#/' }));
  } else if (d.type === 'CLEAR_CALL_NOTIF') {
    e.waitUntil(self.registration.getNotifications({ tag: 'ce-incoming-call' }).then(ns => ns.forEach(n => n.close())));
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || {};
  const link = data.link || '#/';
  const action = e.action || '';
  const qs = data.call_id ? `?call_id=${encodeURIComponent(data.call_id)}&call_action=${encodeURIComponent(action || 'open')}` : '';
  const targetUrl = new URL('/' + qs + (link.startsWith('#') ? link : ''), self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) {
          client.focus();
          if (data.call_id && action === 'decline') {
            client.postMessage({ type: 'CALL_ACTION', action: 'decline', call_id: data.call_id });
          } else if (data.call_id && action === 'answer') {
            client.postMessage({ type: 'CALL_ACTION', action: 'answer', call_id: data.call_id });
          } else if (data.call_id) {
            client.postMessage({ type: 'POLL_CALL_NOW', call_id: data.call_id });
          } else {
            client.postMessage({ type: 'NAVIGATE', link });
          }
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
