// 게임을 꺼놔도 알림을 받는다. 화면 파일은 저장하지 않는다
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => { let m = {}; try { m = e.data.json(); } catch { /* 빈 알림 */ } e.waitUntil(self.registration.showNotification(m.title || '육각형 쟁탈전', { body: m.body || '', tag: m.tag || 'hex', renotify: true, icon: 'icon-192.png', badge: 'badge.png', lang: 'ko' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./'))); });
