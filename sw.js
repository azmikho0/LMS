/* ==========================================================================
   LMS KELAS - sw.js (service worker)
   Menyimpan berkas tampilan di HP agar aplikasi terbuka seketika.

   PENTING: naikkan angka VERSI setiap kali Anda mengubah berkas apa pun
   di folder ini selain js/config.js. Tanpa itu, HP mahasiswa tetap memakai
   tampilan yang lama.

   Data kelas tidak pernah disimpan di sini: permintaan ke Google dibiarkan lewat.
   ========================================================================== */
const VERSI = '4.0.0';

/* Alamat github.io dipakai bersama oleh semua aplikasi milik satu akun, sehingga
   nama simpanan memuat folder aplikasi ini dan simpanan aplikasi lain tidak disentuh. */
const AWALAN = 'lms-kelas:' + new URL(self.registration.scope).pathname + ':';
const SIMPANAN = AWALAN + VERSI;

/* Diambil saat pemasangan. Berkas dosen dan pustaka besar menyusul saat pertama dipakai. */
const INTI = ['./', './css/style.css', './js/tema.js', './js/inti.js', './js/mahasiswa.js', './js/kuis.js', './js/aplikasi.js',
  './vendor/bootstrap-reboot.min.css', './vendor/bootstrap-icons.min.css', './vendor/fonts/bootstrap-icons.woff2', './vendor/purify.min.js',
  './vendor/huruf/lora-latin-600-normal.woff2', './vendor/huruf/lora-latin-700-normal.woff2', './vendor/huruf/plus-jakarta-sans-latin-400-normal.woff2',
  './vendor/huruf/plus-jakarta-sans-latin-500-normal.woff2', './vendor/huruf/plus-jakarta-sans-latin-600-normal.woff2', './vendor/huruf/plus-jakarta-sans-latin-700-normal.woff2',
  './manifest.json', './ikon/ikon-192.png', './ikon/favicon-48.png', './ikon/apple-touch-icon.png'];
const SETELAN = new URL('./js/config.js', self.registration.scope).href, BERANDA = new URL('./', self.registration.scope).href;

/** Alamat server yang belum diisi tidak disimpan, agar perbaikannya langsung terbaca. */
async function simpanSetelan(simpanan, jawaban) {
  if (!jawaban || !jawaban.ok) return; const teks = await jawaban.clone().text(); if (!/GANTI|XXXX/.test(teks)) await simpanan.put(SETELAN, jawaban);
}

self.addEventListener('install', ev => ev.waitUntil((async () => {
  const s = await caches.open(SIMPANAN); await s.addAll(INTI.map(u => new Request(u, { cache: 'reload' })));
  await fetch(new Request(SETELAN, { cache: 'reload' })).then(j => simpanSetelan(s, j)).catch(() => {});
})()));

self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.indexOf(AWALAN) === 0 && k !== SIMPANAN) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', ev => { if (ev.data === 'perbarui') self.skipWaiting(); });

self.addEventListener('fetch', ev => {
  const r = ev.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.href.indexOf(self.registration.scope) !== 0) return;      /* termasuk semua permintaan ke Google */
  const alamat = u.origin + u.pathname;
  if (r.mode === 'navigate') { if (alamat === BERANDA || alamat === BERANDA + 'index.html') ev.respondWith(dariSimpanan(BERANDA, r)); return; }
  if (alamat === SETELAN) { ev.respondWith(setelan(ev)); return; }
  if (alamat === new URL('./sw.js', self.registration.scope).href) return;
  ev.respondWith(dariSimpanan(alamat, r));
});

async function dariSimpanan(alamat, r) {
  const s = await caches.open(SIMPANAN), ada = await s.match(alamat); if (ada) return ada;
  const j = await fetch(r); if (j.ok && j.status === 200 && j.type === 'basic') s.put(alamat, j.clone()).catch(() => {}); return j;
}
/** Setelan dibaca dari simpanan dan diperbarui di latar belakang untuk pembukaan berikutnya. */
async function setelan(ev) {
  const s = await caches.open(SIMPANAN), ada = await s.match(SETELAN), baru = fetch(new Request(SETELAN, { cache: 'no-cache' })).then(async j => { await simpanSetelan(s, j.clone()); return j; });
  if (!ada) return baru; ev.waitUntil(baru.catch(() => {})); return ada;
}
