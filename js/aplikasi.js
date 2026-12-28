/* ==========================================================================
   LMS KELAS - aplikasi.js
   Pemindai QR, pemasangan ke layar utama, pembaruan versi, dan titik mulai.
   ========================================================================== */
'use strict';

/* --- Pemindai QR di dalam aplikasi ---
   Diperlukan terutama di iPhone: kamera bawaan membuka Safari, sedangkan aplikasi yang
   dipasang di layar utama memiliki simpanan masuk sendiri yang terpisah dari Safari. */
let hentiPindai = null;
AKSI.pindai = async e => {
  const j = e.dataset.jenis, ket = t => { const k = $('#pindai-ket'); if (k) k.textContent = t; }; let arus = null, jalan = true, tunda = 0; hentiPindai = () => { jalan = false; clearTimeout(tunda); if (arus) arus.getTracks().forEach(t => t.stop()); arus = null; };
  lembar({ judul: j === 'k' ? 'Pindai QR poin' : 'Pindai QR presensi', isi: '<div class="pindai"><video id="pindai-video" playsinline muted aria-label="Gambar dari kamera"></video><span class="bidik" aria-hidden="true"></span></div><p id="pindai-ket" class="tengah redup" style="margin-top:12px;font-size:15px" role="status">Menyalakan kamera</p>', kaki: '<button class="tombol garis" data-a="' + (j === 'k' ? 'klaimPoin' : 'isiPresensi') + '">Ketik kode saja</button>', tutup: () => hentiPindai && hentiPindai() });
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return ket('Peramban ini tidak dapat memakai kamera. Ketik kodenya saja.');
  try { arus = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }); }
  catch (x) { return ket(x.name === 'NotAllowedError' ? 'Izin kamera belum diberikan. Izinkan kamera untuk situs ini di setelan peramban, atau ketik kodenya saja.' : 'Kamera tidak dapat dibuka. Ketik kodenya saja.'); }
  const v = $('#pindai-video'); if (!jalan || !v) { arus.getTracks().forEach(t => t.stop()); return; } v.srcObject = arus; try { await v.play(); } catch (x) { /* sebagian peramban memulainya sendiri */ }
  let baca; try { if (window.BarcodeDetector && (await BarcodeDetector.getSupportedFormats()).indexOf('qr_code') > -1) { const d = new BarcodeDetector({ formats: ['qr_code'] }); baca = async () => { const h = await d.detect(v); return h[0] ? h[0].rawValue : ''; }; } } catch (x) { baca = null; }
  if (!baca) {
    try { await muatPustaka('./vendor/jsqr.min.js'); } catch (x) { return ket(pesanGalat(x)); } const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    baca = async () => { const s = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); g.drawImage(v, 0, 0, c.width, c.height); const p = g.getImageData(0, 0, c.width, c.height), h = jsQR(p.data, c.width, c.height, { inversionAttempts: 'dontInvert' }); return h ? h.data : ''; };
  }
  ket('Arahkan kamera ke QR di layar kelas');
  const putar = async () => {
    if (!jalan) return; let t = ''; try { if (v.videoWidth) t = await baca(); } catch (x) { /* bingkai belum siap */ } if (!jalan) return;
    const m = String(t).match(/(?:^|#)([pk]=[A-Z0-9]{4,12})$/i); if (m) { hentiPindai(); if (navigator.vibrate) navigator.vibrate(40); return kirimKlaim(m[1]); } if (t) ket('QR itu bukan dari LMS Kelas'); tunda = setTimeout(putar, 140);
  }; putar();
};
document.addEventListener('visibilitychange', () => { if (document.hidden && hentiPindai && $('#pindai-video')) { hentiPindai(); tutupLembar(); } });

/* --- Memasang ke layar utama --- */
const terpasang = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const apel = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let ajakan = null;
const bisaDipasang = () => !terpasang() && (!!ajakan || apel);
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); ajakan = ev; if (['beranda', 'lainnya'].indexOf(S.layar) > -1) segarkan(); });
window.addEventListener('appinstalled', () => { ajakan = null; Titip.tulis('pasang', 1); segarkan(); pesan('LMS Kelas terpasang di layar utama.'); });
AKSI.pasangAplikasi = async () => {
  if (ajakan) { const a = ajakan; a.prompt(); const h = await a.userChoice; if (h.outcome === 'accepted') { ajakan = null; segarkan(); } return; }
  lembar({ judul: 'Pasang di iPhone', isi: '<ol class="tumpuk-rapat" style="list-style:decimal;padding-left:1.3em"><li>Buka halaman ini di <b>Safari</b>.</li><li>Tekan tombol <b>Bagikan</b> ' + ikon('box-arrow-up') + ' di bilah bawah.</li><li>Gulir, lalu pilih <b>Tambah ke Layar Utama</b>.</li><li>Buka LMS Kelas dari ikon barunya, lalu masuk sekali lagi.</li></ol><div class="catatan" style="margin-top:14px">' + ikon('info-circle') + '<span>Setelah dipasang, isi presensi dan klaim poin dengan tombol <b>Pindai QR</b> di dalam aplikasi, bukan dengan kamera bawaan.</span></div>', kaki: '<button class="tombol" data-a="tutupLembar">Mengerti</button>' });
};

/* --- Menyimpan berkas tampilan dan memperbarui versi --- */
if ('serviceWorker' in navigator && window.top === window) {
  let muat = false, ditawari = null;
  const tawarkan = sw => { if (!sw || !navigator.serviceWorker.controller || document.body.classList.contains('mode-kuis') || (ditawari && ditawari.isConnected)) return; ditawari = pesan('Versi baru LMS Kelas sudah siap.', { label: 'Perbarui', lama: 45000, aksi: () => { muat = true; sw.postMessage('perbarui'); } }); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (muat) location.reload(); });
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(r => {
    let cek = Date.now(); if (r.waiting) setTimeout(() => tawarkan(r.waiting), 3000);
    r.addEventListener('updatefound', () => { const b = r.installing; if (b) b.addEventListener('statechange', () => { if (b.state === 'installed') tawarkan(b); }); });
    document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - cek < 1800000) return; cek = Date.now(); r.update().then(() => tawarkan(r.waiting)).catch(() => {}); });
  }).catch(e => console.error('Service worker: ' + e.message)));
}

mulai();
