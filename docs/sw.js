/* SparkChat service worker (v1.7.0): يجعل الصفحة PWA قابلة للتثبيت
   على الشاشة الرئيسية، ويستقبل إشعارات دفع الويب إن وصلت فيعرضها
   ويرن بها حتى والصفحة مغلقة (آيفون: بعد تثبيت PWA وإذن المستخدم).
   لا يخزّن بيانات حساب ولا يعترض طلبات الخادم. */
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {
    d = { body: e.data ? e.data.text() : '' };
  }
  var title = d.title || 'SparkChat';
  var body = d.body || 'لديك مكالمة أو رسالة جديدة في SparkChat';
  e.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || 'sparkchat',
    renotify: true,
    requireInteraction: !!d.call,
    vibrate: d.call ? [250, 120, 250, 120, 250] : [140, 60, 140],
    data: { url: d.url || './app.html' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './app.html';
  e.waitUntil(self.clients.matchAll({
    type: 'window', includeUncontrolled: true
  }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf('app.html') >= 0) return list[i].focus();
    }
    return self.clients.openWindow(url);
  }));
});
