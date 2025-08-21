// sw.js (Versi Final)

const CACHE_NAME = 'pengingat-cache-v3'; // Naikkan versi untuk memicu update
const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/icon.png',
  '/notification.mp3'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      );
    })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});

// TAMBAHKAN EVENT INI
// Ini akan menangani apa yang terjadi ketika pengguna mengklik notifikasi
self.addEventListener('notificationclick', event => {
  console.log('Notifikasi diklik.');
  event.notification.close(); // Tutup notifikasi setelah diklik
  // Buka atau fokus ke jendela aplikasi
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(clientList => {
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});

// =====================================================================
// == BAGIAN INI ADALAH FITUR YANG ANDA MINTA ==
// =====================================================================
self.addEventListener('notificationclick', event => {
  console.log('Notifikasi telah diklik oleh pengguna.');

  // Baris ini akan menutup notifikasi setelah diklik
  event.notification.close();

  // Bagian ini mencari tab/jendela aplikasi yang sudah terbuka
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(clientList => {
      // Loop melalui semua jendela yang terbuka untuk mencari yang cocok
      for (const client of clientList) {
        // Jika jendela aplikasi ditemukan, fokus ke jendela tersebut
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      // Jika tidak ada jendela aplikasi yang terbuka, buka jendela baru
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});