/* ==========================================================================
   LMS KELAS - inti.js
   Inti aplikasi: waktu, simpanan, sambungan ke server, pesan, perpindahan layar.

   Urutan berkas: config.js, inti.js, mahasiswa.js, kuis.js, aplikasi.js.
   Berkas dosen-*.js hanya dimuat setelah dosen masuk.

   Kebiasaan penulisan:
   - Semua teks dari data dilewatkan esc() atau bersih() sebelum ditampilkan.
   - Berpindah layar hanya lewat buka(); tidak ada pemuatan ulang halaman.
   - Yang tersembunyi di layar bukan pengaman; hak akses diperiksa di server.
   ========================================================================== */
'use strict';
const VERSI_KLIEN = '4.0.0';
const GAS_URL = String((window.APP_CONFIG || {}).GAS_URL || '').trim();
const setelanLengkap = () => !/GANTI|XXXX/.test(GAS_URL) && /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+|macros)\/s\/[\w-]{20,}\/exec$/.test(GAS_URL);
/* Keterangan umum untuk layar masuk. Langsung tampil dari simpanan, lalu disegarkan dari server. */
const A = { siap: null, versi: '', mk: [], atur: { nama_dosen: 'M. Azmi Khoirurrijal, S.H., M.Kn.', instansi: 'Institut Agama Islam Sunan Giri Trenggalek', alamat_instansi: 'Trenggalek, Jawa Timur' } };
const H = 'https://';
const S = { token: '', did: '', peran: '', paket: null, layar: '', param: {}, riwayat: [], selisih: 0, rtt: 1e9, materi: {}, klaim: '', cek: 0, sentuh: Date.now(), hasil: {}, ingat: {}, menutup: false };
const $ = (s, e) => (e || document).querySelector(s);
const $$ = (s, e) => Array.from((e || document).querySelectorAll(s));
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bersih = h => (window.DOMPurify ? DOMPurify.sanitize(String(h || ''), { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form', 'input', 'iframe'], FORBID_ATTR: ['style'] }) : esc(h));
const ikon = (n, k) => '<i class="bi bi-' + n + (k ? ' ' + k : '') + '" aria-hidden="true"></i>';
const jeda = ms => new Promise(r => setTimeout(r, ms));
const acak = n => { const b = new Uint8Array(n), h = 'abcdefghijkmnpqrstuvwxyz23456789'; crypto.getRandomValues(b); return Array.from(b, x => h[x % h.length]).join(''); };
const kini = () => Date.now() + S.selisih;

/* --- Waktu dan angka: selalu WIB dan penulisan Indonesia --- */
const HARI_NAMA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const WIB = 7 * 3600000, HR = 86400000, MNT = 60000;
const w = ms => new Date(Number(ms) + WIB), dua = n => String(n).padStart(2, '0'), hariKe = ms => Math.floor((Number(ms) + WIB) / HR);
const jam = ms => (ms ? dua(w(ms).getUTCHours()) + '.' + dua(w(ms).getUTCMinutes()) : '-');
const tgl = (ms, o) => { if (!ms) return '-'; const d = w(ms); o = o || {}; return (o.hari ? HARI_NAMA[d.getUTCDay()] + ', ' : '') + d.getUTCDate() + ' ' + (o.pendek ? BULAN[d.getUTCMonth()].slice(0, 3) : BULAN[d.getUTCMonth()]) + (o.tanpaTahun ? '' : ' ' + d.getUTCFullYear()); };
const kapan = ms => { if (!ms) return '-'; const b = hariKe(ms) - hariKe(kini()); return (b === 0 ? 'Hari ini' : b === 1 ? 'Besok' : b === -1 ? 'Kemarin' : tgl(ms, { hari: b > 0 && b < 7, pendek: true, tanpaTahun: true })) + ', ' + jam(ms); };
/** Bentuk yang dipakai di tengah kalimat: "hari ini", bukan "Hari ini". */
const kapanT = ms => kapan(ms).replace(/^(Hari ini|Besok|Kemarin)/, x => x.toLowerCase());
const sisa = ms => { const d = ms - kini(); if (d <= 0) return 'Lewat'; if (d < 3600000) return Math.max(1, Math.round(d / MNT)) + ' menit'; if (d < HR && hariKe(ms) === hariKe(kini())) return Math.round(d / 3600000) + ' jam'; const h = hariKe(ms) - hariKe(kini()); return h === 1 ? 'Besok' : h + ' hari lagi'; };
const lama = dtk => (dtk < 60 ? Math.round(dtk) + ' detik' : dtk < 3600 ? Math.round(dtk / 60) + ' menit' : dtk < 86400 ? Math.round(dtk / 3600) + ' jam' : Math.round(dtk / 86400) + ' hari');
const angka = (x, d) => (x === null || x === undefined || x === '' ? '-' : (Math.round(Math.round(x * 1000) / Math.pow(10, 3 - (d === undefined ? 2 : d))) / Math.pow(10, d === undefined ? 2 : d)).toFixed(d === undefined ? 2 : d).replace('.', ','));
const ringkasAngka = x => (x === null || x === undefined ? '-' : String(Math.round(x * 100) / 100).replace('.', ','));
const ukuran = b => (b > 1048576 ? angka(b / 1048576, 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const inisial = n => String(n || '?').replace(/[.,].*$/, '').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const urutNama = (a, b) => (a.nama < b.nama ? -1 : 1);
const NAMA_KOMP = { tugas: 'Tugas', kuis: 'Kuis', uts: 'UTS', uas: 'UAS', presensi: 'Presensi', poin: 'Poin Keaktifan' };
const NAMA_KUIS = { latihan: 'Latihan', kuis: 'Kuis', UTS: 'UTS', UAS: 'UAS' };

/* --- Simpanan di HP --- */
const Titip = {
  baca(k) { try { const v = localStorage.getItem('lms_' + k); return v ? JSON.parse(v) : null; } catch (e) { return S.ingat[k] || null; } },
  tulis(k, v) { S.ingat[k] = v; try { localStorage.setItem('lms_' + k, JSON.stringify(v)); } catch (e) { /* penuh atau dilarang; data tetap di memori */ } },
  hapus(k) { delete S.ingat[k]; try { localStorage.removeItem('lms_' + k); } catch (e) { /* abaikan */ } }
};
/** Alamat halaman ini tanpa kode QR, untuk tautan yang dibagikan. */
const alamatIni = () => location.origin + location.pathname.replace(/index\.html$/, '');
/** Kode QR datang lewat bagian # pada alamat, yang tidak pernah dikirim ke server GitHub. */
const POLA_KLAIM = /^[pk]=[A-Z0-9]{4,12}$/i;
function bacaKlaim() { const k = location.hash.slice(1); if (!POLA_KLAIM.test(k)) return false; S.klaim = k; try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* abaikan */ } return true; }

/* --- Satu pintu ke server: mengulang sendiri bila server sibuk atau koneksi putus --- */
let berjalan = 0, ronde = 0;
const putus = t => Object.assign(new Error(t), { kode: 'JARINGAN' });
/**
 * Satu permintaan. Jenis isinya text/plain agar peramban tidak mengirim permintaan
 * pendahuluan (OPTIONS) yang tidak dilayani Apps Script. Token berada di badan
 * permintaan, bukan di alamat. Saat halaman ditutup, permintaan kecil tetap diteruskan.
 */
async function sekaliPanggil(aksi, data, batas) {
  const t0 = Date.now(), henti = new AbortController(), tunggu = setTimeout(() => henti.abort(), batas || 75000), badan = JSON.stringify({ aksi: aksi, token: S.token, data: data }); let teks, r;
  try { teks = await (await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: badan, credentials: 'omit', redirect: 'follow', cache: 'no-store', keepalive: S.menutup && badan.length < 28000, signal: henti.signal })).text(); }
  catch (e) { throw putus(henti.signal.aborted ? 'Server belum menjawab.' : 'Koneksi terputus.'); } finally { clearTimeout(tunggu); }
  try { r = JSON.parse(teks); } catch (e) { throw putus('Jawaban server tidak lengkap.'); }
  const rtt = Date.now() - t0; if (r.waktu_server && rtt < S.rtt * 1.5) { S.rtt = Math.min(rtt, S.rtt); S.selisih = r.waktu_server + Math.min(rtt / 2, 1500) - Date.now(); }
  if (!r.ok) throw Object.assign(new Error(r.pesan || 'Terjadi kendala.'), { kode: r.kode, data: r.data }); if (r.nq && S.peran === 'dosen') kirimAntrian(); return r.data;
}
/** Permintaan baca yang sama dan masih berjalan dipakai bersama, sehingga ketukan ganda tidak membebani server. */
const BACA = ['awal', 'cekBaru', 'isiMateri', 'bukaBerkas', 'lihatPresensi', 'lihatQR', 'kesehatan', 'catatanAktivitas', 'berandaDosen', 'segarKelas', 'temanKelas', 'hasilKuis', 'notifBuka', 'antrianNotif', 'kontakBuka', 'kontakRiwayat', 'waPerangkat'], bersama = {};
function panggil(aksi, data, o) {
  if (BACA.indexOf(aksi) < 0) { ronde++; return ulangPanggil(aksi, data, o || {}); } const k = ronde + aksi + JSON.stringify(data || {}); if (bersama[k]) return bersama[k];
  const p = bersama[k] = ulangPanggil(aksi, data, o || {}), usai = () => { delete bersama[k]; }; p.then(usai, usai); return p;
}
/** Mengulang sendiri bila server sibuk atau koneksi putus. Permintaan ulang membawa nomor yang sama, sehingga tidak tercatat dua kali. */
async function ulangPanggil(aksi, data, o) {
  data = Object.assign({ id_permintaan: acak(16) }, data);
  const maks = o.coba || 5; if (!o.diam) { berjalan++; $('#garis-sinkron').classList.add('jalan'); }
  try {
    for (let n = 1; ; n++) {
      try { if (!o.diam && navigator.onLine === false) throw Object.assign(putus('Tidak ada internet.'), { luring: true }); return await sekaliPanggil(aksi, data, o.batas); }
      catch (e) {
        if (e.kode === 'SESI_HABIS' && !o.diamSesi) { keluarPaksa(e.message); throw e; }
        if (e.kode === 'WAJIB_GANTI') { S.wajibGanti = true; buka('gantiPin', {}, { akar: true }); throw e; }
        if (['SIBUK', 'JARINGAN'].indexOf(e.kode) < 0 || n >= maks || e.luring) throw e;
        if (o.ulang) o.ulang(n, e); await jeda(Math.min(12000, 900 * Math.pow(2, n - 1)) * (0.6 + Math.random() * 0.8));
      }
    }
  } finally { if (!o.diam && --berjalan <= 0) { berjalan = 0; $('#garis-sinkron').classList.remove('jalan'); } }
}
/** Pesan WhatsApp dan email yang baru diantrekan segera dikirim di latar belakang; layar tidak menunggu. */
let tAntrian = 0;
function kirimAntrian() { if (tAntrian) return; tAntrian = setTimeout(() => { panggil('prosesAntrian', {}, { diam: true, coba: 1, diamSesi: true, batas: 200000 }).catch(() => {}).then(() => { tAntrian = 0; }); }, 1200); }
window.addEventListener('pagehide', () => { S.menutup = true; }, true); window.addEventListener('pageshow', () => { S.menutup = false; });
const pesanGalat = e => (e.kode !== 'JARINGAN' ? e.message || 'Terjadi kendala.' : navigator.onLine === false ? 'HP Anda sedang tidak tersambung ke internet.' : 'Server belum dapat dihubungi. Periksa internet Anda, lalu coba lagi.');
/** Menjalankan pekerjaan dari sebuah tombol: tombol terkunci, galat ditampilkan, tombol pulih. */
async function kerja(tb, fn) {
  if (tb && tb.classList.contains('sibuk')) return;
  if (tb) { tb.classList.add('sibuk'); tb.setAttribute('aria-busy', 'true'); }
  try { return await fn(); } catch (e) { if (['SESI_HABIS', 'WAJIB_GANTI'].indexOf(e.kode) < 0) pesan(pesanGalat(e), { galat: true }); if (!e.kode) console.error(e); return undefined; }
  finally { if (tb) { tb.classList.remove('sibuk'); tb.removeAttribute('aria-busy'); } }
}
const pustaka = {};
function muatPustaka(alamat, css) { if (!pustaka[alamat]) pustaka[alamat] = new Promise((ok, gagal) => { const e = document.createElement(css ? 'link' : 'script'); if (css) { e.rel = 'stylesheet'; e.href = alamat; } else { e.src = alamat; e.async = false; } e.onload = ok; e.onerror = () => { delete pustaka[alamat]; gagal(new Error('Komponen pendukung gagal dimuat. Periksa koneksi internet.')); }; document.head.appendChild(e); }); return pustaka[alamat]; }

/* --- Pesan singkat, lembar, dan pertanyaan --- */
function pesan(teks, o) {
  o = o || {}; const e = document.createElement('div'); e.className = 'pesan' + (o.galat ? ' galat' : ''); e.innerHTML = '<span class="isi-sisa">' + esc(teks) + '</span>' + (o.label ? '<button type="button">' + esc(o.label) + '</button>' : '');
  const w0 = $('#pesan'); $$('.pesan', w0).forEach(x => { if (!$('button', x) || w0.children.length > 1) x.remove(); }); w0.appendChild(e); letakPesan(); const t = setTimeout(() => e.remove(), o.lama || (o.galat ? 6500 : 3800)); if (o.label) $('button', e).onclick = () => { clearTimeout(t); e.remove(); o.aksi(); }; return e;
}
/** Tawaran "Urungkan" tidak berlaku lagi setelah layarnya ditinggalkan. */
function letakPesan() { const w = $('#pesan').classList, l = !$('#lembar').hidden; w.toggle('atas', l || document.body.classList.contains('mode-kuis') || !!$('.bilah-aksi')); w.toggle('paling-atas', l); }
function bersihPesan() { $$('#pesan .pesan').forEach(x => { if ($('button', x)) x.remove(); }); }
let lembarKini = null;
function lembar(o) {
  tutupLembar(true); const e = $('#lembar'); lembarKini = { o: o, fokus: document.activeElement };
  e.innerHTML = '<div class="lembar-isi' + (o.luas ? ' luas' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="lembar-kepala"><h2>' + esc(o.judul) + '</h2>' + (o.kunci ? '' : '<button class="tombol-ikon" data-a="tutupLembar" aria-label="Tutup">' + ikon('x-lg') + '</button>') + '</div><div class="lembar-badan">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="lembar-kaki">' + o.kaki + '</div>' : '') + '</div>';
  e.hidden = false; letakPesan(); document.body.style.overflow = 'hidden'; if (!history.state) dorong(); if (o.siap) o.siap($('.lembar-isi', e)); const f = $('[data-fokus]', e) || $('.lembar-kepala button', e) || $('.lembar-kaki button', e); if (f) f.focus({ preventScroll: true }); return e;
}
function tutupLembar(diam) { const e = $('#lembar'); if (e.hidden) return; e.hidden = true; e.innerHTML = ''; document.body.style.overflow = ''; const l = lembarKini; lembarKini = null; if (l && l.o.tutup) l.o.tutup(); if (!diam && l && l.fokus && l.fokus.focus) try { l.fokus.focus({ preventScroll: true }); } catch (x) { /* abaikan */ } }
function tanya(o) {
  return new Promise(ok => { let jawab = false; lembar({ judul: o.judul, isi: '<p>' + (o.html || esc(o.isi)) + '</p>' + (o.ketik ? '<label class="isian" style="margin-top:14px"><span>Ketik <b>' + esc(o.ketik) + '</b> untuk memastikan</span><input data-fokus autocomplete="off" autocapitalize="off"></label>' : ''), kaki: '<button class="tombol polos" data-a="tutupLembar">' + esc(o.tidak || 'Batal') + '</button><button class="tombol ' + (o.bahaya ? 'bahaya' : '') + '" id="tanya-ya"' + (o.ketik ? ' disabled' : '') + '>' + esc(o.ya || 'Ya') + '</button>', tutup: () => ok(jawab) });
    const i = $('#lembar input'), y = $('#tanya-ya'); if (o.ketik && i) i.oninput = () => { y.disabled = i.value.trim().toLowerCase() !== o.ketik.toLowerCase(); }; y.onclick = () => { jawab = o.ketik ? i.value.trim() : true; tutupLembar(); }; });
}
const kosong = (ik, b, t, tb) => '<div class="kosong">' + ikon(ik) + '<b>' + esc(b) + '</b>' + (t ? '<p>' + esc(t) + '</p>' : '') + (tb ? '<div style="margin-top:14px">' + tb + '</div>' : '') + '</div>';
const rangka = n => ('<div class="kartu">' + '<i class="rangka" style="height:18px;width:60%"></i><i class="rangka" style="height:14px"></i><i class="rangka" style="height:14px;width:80%"></i></div>').repeat(n || 2);
const lencana = (t, j, ik) => '<span class="lencana ' + (j || '') + '">' + (ik ? ikon(ik) : '') + esc(t) + '</span>';
const gayaMk = k => 'style="--mk:' + esc(k.warna || '#146B4B') + '"';
const naskahSingkat = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/* --- Pratinjau berkas dalam jendela, dengan tombol Tutup dan Unduh --- */
const keBlob = (b64, mime) => { const s = atob(b64), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i); return new Blob([b], { type: mime }); };
function unduh(blob, nama) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nama; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
function pratinjau(o) {
  const apel = /iP(hone|ad|od)/.test(navigator.userAgent); let u = '', isi;
  if (o.blob) u = URL.createObjectURL(o.blob);
  if (o.html) isi = '<iframe class="bingkai-pratinjau" title="' + esc(o.nama) + '" sandbox="" srcdoc="' + esc(o.html) + '"></iframe>';
  else if (o.driveId) isi = '<iframe class="bingkai-pratinjau" title="' + esc(o.nama) + '" src="' + H + 'drive.google.com/file/d/' + esc(o.driveId) + '/preview" allow="autoplay"></iframe>';
  else if (o.blob && /^image/.test(o.blob.type)) isi = '<div class="tengah"><img src="' + u + '" alt="' + esc(o.nama) + '" style="max-width:100%;border-radius:12px"></div>';
  else if (o.blob && o.blob.type === 'application/pdf' && !apel) isi = '<iframe class="bingkai-pratinjau" title="' + esc(o.nama) + '" src="' + u + '"></iframe>';
  else isi = kosong('file-earmark-text', o.nama, 'Jenis berkas ini tidak dapat ditampilkan di sini. Tekan Unduh untuk membukanya.');
  const unduhAlamat = o.driveId ? H + 'drive.google.com/uc?export=download&id=' + encodeURIComponent(o.driveId) : '';
  lembar({ judul: o.nama, luas: true, isi: isi, kaki: '<button class="tombol polos" data-a="tutupLembar">Tutup</button>' + (o.tambahan || '') + (unduhAlamat ? '<a class="tombol" href="' + unduhAlamat + '" target="_blank" rel="noopener">' + ikon('download') + 'Unduh</a>' : '<button class="tombol" id="pr-unduh">' + ikon('download') + 'Unduh</button>'), tutup: () => { if (u) URL.revokeObjectURL(u); } });
  const t = $('#pr-unduh'); if (t) t.onclick = () => unduh(o.unduhan || o.blob, o.nama); if (o.siap) o.siap();
}
const tautanWa = (teks, nomor) => H + 'wa.me/' + (nomor ? String(nomor).replace(/^0/, '62') : '') + '?text=' + encodeURIComponent(teks);

/* --- Perpindahan layar: seluruhnya di HP, tanpa memanggil server --- */
const LAYAR = {}, AKSI = {}, FORM = {}, UBAH = {};
const NAV = [['beranda', 'house-door', 'Beranda'], ['kelas', 'mortarboard', 'Kelas'], ['tugasKuis', 'clipboard-check', 'Tugas & Kuis'], ['poin', 'star', 'Poin'], ['lainnya', 'three-dots', 'Lainnya']];
let bersihkan = [];
function saatPergi(fn) { bersihkan.push(fn); }
/** Satu-satunya cara berpindah layar. o.akar mengosongkan riwayat, o.ganti mengganti layar tanpa menambah riwayat. */
function buka(nama, param, o) {
  o = o || {}; if (!LAYAR[nama]) nama = 'beranda'; if (S.layar && !o.akar && !o.ganti && !o.mundur) { S.riwayat.push({ l: S.layar, p: S.param, g: window.scrollY }); dorong(); }
  if (o.akar) S.riwayat = []; tutupLembar(true); bersihPesan(); S.layar = nama; S.param = param || {}; gambar(o.gulir || 0, true);
}
/** Tab dan keping yang terpilih digeser agar terlihat pada layar sempit. */
function tampakPilihan(w) { $$('.tab, .keping', w).forEach(b => { if (b.scrollWidth <= b.clientWidth) return; const p = $('[aria-selected=true], [aria-pressed=true]', b); if (p) { const x = p.getBoundingClientRect(), y = b.getBoundingClientRect(); b.scrollLeft += x.left - y.left - (y.width - x.width) / 2; } }); }
/** Menambah satu langkah pada tombol kembali HP, tanpa mengubah alamat halaman. */
function dorong() { try { history.pushState({ n: S.riwayat.length }, ''); } catch (e) { /* abaikan */ } }
function kembali() { const r = S.riwayat.pop(); if (r) buka(r.l, r.p, { mundur: true, gulir: r.g }); else buka('beranda', {}, { akar: true }); }
function gambar(gulir, baru) {
  bersihkan.splice(0).forEach(f => { try { f(); } catch (e) { /* abaikan */ } });
  const L = LAYAR[S.layar], isi = $('#isi'); $('#muat').hidden = true; $('#app').hidden = false;
  document.body.classList.toggle('tanpa-nav', !!L.gerbang); document.body.classList.toggle('mode-kuis', !!L.kuis);
  isi.className = (L.lebar ? 'lebar ' : '') + (baru ? 'masuk-layar' : ''); let h; try { h = L.isi(S.param); } catch (e) { console.error(e); h = kosong('exclamation-triangle', 'Layar ini gagal ditampilkan', 'Kembali ke Beranda lalu coba lagi.', '<button class="tombol" data-a="buka" data-l="beranda">Ke Beranda</button>'); }
  isi.innerHTML = h; kepala(L); navigasi(L); if (L.siap) L.siap(S.param, isi); window.scrollTo(0, gulir || 0); letakPesan(); tampakPilihan(isi); if (baru) isi.focus({ preventScroll: true });
  document.title = (typeof L.judul === 'function' ? L.judul(S.param) : L.judul || 'LMS Kelas') + ' - LMS Kelas';
}
/** Menggambar ulang layar yang sama setelah data baru datang, tanpa mengganggu orang yang sedang mengetik. */
function segarkan() { const a = document.activeElement, L = LAYAR[S.layar]; if (!L || L.kuis || L.diam || L.gerbang || (a && $('#isi').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { if (L && !L.gerbang) navigasi(L); return; } gambar(window.scrollY, false); }
function kepala(L) {
  const e = $('#atas'); e.hidden = !!(L.gerbang || L.kuis); if (e.hidden) return; const akar = NAV.some(n => n[0] === S.layar), P = S.paket || {}, j = typeof L.judul === 'function' ? L.judul(S.param) : L.judul, sub = L.sub ? L.sub(S.param) : (S.layar === 'beranda' ? (P.atur || A.atur || {}).nama_dosen : ''), baru = (P.pengumuman || []).filter(p => !p.dibaca && S.peran !== 'dosen').length;
  e.innerHTML = (akar ? '' : '<button class="tombol-ikon" data-a="kembali" aria-label="Kembali">' + ikon('arrow-left') + '</button>') + '<div class="judul"><b>' + esc(S.layar === 'beranda' ? 'LMS Kelas' : j) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' + (L.kananAtas ? L.kananAtas(S.param) : '') + (akar ? '<button class="tombol-ikon" data-a="buka" data-l="pengumuman" aria-label="Pengumuman' + (baru ? ', ' + baru + ' belum dibaca' : '') + '">' + ikon('bell') + (baru ? '<span class="titik-baru"></span>' : '') + '</button><button data-a="buka" data-l="profil" aria-label="Profil saya"><span class="inisial">' + esc(inisial((P.saya || {}).nama)) + '</span></button>' : '');
}
function navigasi(L) {
  if (L.gerbang || L.kuis) return; const aktif = L.induk || S.layar, n = S.peran === 'dosen' && window.Dosen ? Dosen.lencanaNav() : lencanaNav();
  $('#nav-bawah').innerHTML = NAV.map(x => '<button data-a="buka" data-akar="1" data-l="' + x[0] + '"' + (aktif === x[0] ? ' aria-current="page"' : '') + '>' + ikon(x[1] + (aktif === x[0] && x[0] !== 'lainnya' ? '-fill' : '').replace('clipboard-check-fill', 'clipboard-check')) + '<span>' + x[2] + '</span>' + (n[x[0]] ? '<span class="jumlah">' + n[x[0]] + '</span>' : '') + '</button>').join('');
  $('#nav-samping').innerHTML = NAV.map(x => '<button data-a="buka" data-akar="1" data-l="' + x[0] + '"' + (aktif === x[0] ? ' aria-current="page"' : '') + '>' + ikon(x[1]) + '<span>' + x[2] + '</span>' + (n[x[0]] ? '<span class="jumlah">' + n[x[0]] + '</span>' : '') + '</button>').join('');
  const k = (S.paket || {}).kelas || []; $('#samping-mk').innerHTML = k.length ? '<p>Mata kuliah</p>' + k.map(x => '<button data-a="buka" data-l="mk" data-id="' + esc(x.id) + '" ' + gayaMk(x) + '><span class="titik"></span><span class="potong">' + esc(x.singkatan) + '</span></button>').join('') : ''; $$('[data-nama-dosen]').forEach(e => { e.textContent = ((S.paket || {}).atur || A.atur || {}).nama_dosen || ''; });
}
const ambilParam = d => { const p = {}; Object.keys(d).forEach(k => { if (['a', 'l', 'akar'].indexOf(k) < 0) p[k] = d[k]; }); return p; };
AKSI.buka = e => buka(e.dataset.l, ambilParam(e.dataset), { akar: !!e.dataset.akar });
AKSI.ganti = e => { Object.assign(S.param, ambilParam(e.dataset)); gambar(e.dataset.gulir ? window.scrollY : 0, false); };
AKSI.kembali = () => { if (history.state && history.state.n > 0 && S.riwayat.length) history.back(); else kembali(); }; AKSI.tutupLembar = () => tutupLembar(); AKSI.lompat = () => $('#isi').focus();

document.addEventListener('click', ev => {
  const e = ev.target.closest('[data-a]'); if (!e) { if (ev.target.id === 'lembar' && lembarKini && !lembarKini.o.kunci) tutupLembar(); return; }
  if (e.tagName === 'A') { if (e.getAttribute('href') !== '#isi') return; ev.preventDefault(); } const f = AKSI[e.dataset.a]; if (f) f(e, ev);
});
document.addEventListener('submit', ev => { const f = ev.target.closest('form'); ev.preventDefault(); if (!f || !FORM[f.dataset.f]) return; const d = {}; Array.from(f.elements).forEach(x => { if (!x.name) return; if (x.type === 'checkbox') d[x.name] = x.checked; else if (x.type === 'radio') { if (x.checked) d[x.name] = x.value; } else d[x.name] = x.value.trim(); }); FORM[f.dataset.f](d, f, f.querySelector('[type=submit]')); });
document.addEventListener('input', ev => { const e = ev.target; if (e.closest('.pin')) gambarPin(e.closest('.pin')); if (e.dataset && e.dataset.u && UBAH[e.dataset.u]) UBAH[e.dataset.u](e, ev); });
document.addEventListener('change', ev => { const e = ev.target; if (e.dataset && e.dataset.c && UBAH[e.dataset.c]) UBAH[e.dataset.c](e, ev); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && lembarKini && !lembarKini.o.kunci) tutupLembar(); if (ev.key === 'Tab' && lembarKini) { const f = $$('button:not([disabled]),a[href],input,select,textarea,iframe', $('#lembar')); if (!f.length) return; if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); } } });
/** Tombol kembali pada HP: menutup lembar lebih dahulu, lalu mundur satu layar, lalu ke Beranda. */
window.addEventListener('popstate', ev => {
  if (POLA_KLAIM.test(location.hash.slice(1))) return;
  if (document.body.classList.contains('mode-kuis')) return dorong();
  if (lembarKini) { const k = lembarKini.o.kunci; if (!k) tutupLembar(); if (k || S.riwayat.length) dorong(); return; }
  if (!$('#penuh').hidden && AKSI.tutupPenuh) { AKSI.tutupPenuh(); return dorong(); }
  if (S.riwayat.length) return kembali();
  if (S.paket && S.layar !== 'beranda' && !LAYAR[S.layar].gerbang) return buka('beranda', {}, { akar: true });
  if (ev.state && ev.state.n !== undefined) history.back();
});

/* --- Isian bersama --- */
const pinKotak = (nama, label, o) => '<div class="isian" data-isian="' + nama + '"><span id="l-' + nama + '">' + esc(label) + '</span><div class="pin"><input name="' + nama + '" type="' + (o && o.terlihat ? 'text' : 'password') + '" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="' + ((o && o.auto) || 'off') + '" aria-labelledby="l-' + nama + '" data-terlihat="' + (o && o.terlihat ? 1 : '') + '">' + '<i></i>'.repeat(6) + '</div></div>';
function gambarPin(p) { const i = $('input', p); i.value = i.value.replace(/\D/g, '').slice(0, 6); $$('i', p).forEach((k, n) => { k.textContent = n < i.value.length ? (i.dataset.terlihat ? i.value[n] : '\u2022') : ''; k.className = n === Math.min(i.value.length, 5) ? 'aktif' : ''; }); }
const isian = (nama, label, o) => { o = o || {}; const a = ' name="' + nama + '"' + (o.wajib ? ' required' : '') + (o.maks ? ' maxlength="' + o.maks + '"' : '') + (o.contoh ? ' placeholder="' + esc(o.contoh) + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.auto ? ' autocomplete="' + o.auto + '"' : '') + (o.atr ? ' ' + o.atr : ''); return '<label class="isian" data-isian="' + nama + '"><span>' + esc(label) + '</span>' + (o.pilih ? '<select' + a + '>' + o.pilih.map(x => { const v = Array.isArray(x) ? x : [x, x]; return '<option value="' + esc(v[0]) + '"' + (String(o.nilai) === String(v[0]) ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join('') + '</select>' : o.panjang ? '<textarea' + a + ' rows="' + (o.baris || 4) + '">' + esc(o.nilai) + '</textarea>' : '<input type="' + (o.jenis || 'text') + '" value="' + esc(o.nilai) + '"' + a + '>') + (o.ket ? '<small>' + esc(o.ket) + '</small>' : '') + '</label>'; };
const centang = (nama, label, nyala, atr) => '<label class="centang" data-isian="' + nama + '"><input type="checkbox" name="' + nama + '"' + (nyala ? ' checked' : '') + (atr ? ' ' + atr : '') + '><span>' + label + '</span></label>';
function tandaiIsian(f, galat) { $$('.galat', f).forEach(x => x.remove()); $$('.salah', f).forEach(x => x.classList.remove('salah')); let awal = null; Object.keys(galat || {}).forEach(k => { const e = $('[data-isian="' + k + '"]', f); if (!e) return; e.classList.add('salah'); e.insertAdjacentHTML('beforeend', '<small class="galat" role="alert">' + ikon('exclamation-circle') + ' ' + esc(galat[k]) + '</small>'); if (!awal) awal = e; }); if (awal) { awal.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = $('input,select,textarea', awal); if (i) i.focus({ preventScroll: true }); } }

/* --- Tema --- */
function tema(t) { document.documentElement.dataset.theme = t; const m = $('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#12241B' : '#146B4B'; }
AKSI.tema = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; tema(t); Titip.tulis('tema', t); segarkan(); };

/* --- Data masuk --- */
function pakaiPaket(p, dariSimpanan) {
  S.paket = p; S.peran = p.saya.peran; if (!dariSimpanan) { S.cek = Date.now(); clearTimeout(pakaiPaket.t); pakaiPaket.t = setTimeout(() => Titip.tulis('data', S.paket), 400); }
}
const kelas = id => ((S.paket || {}).kelas || []).find(k => k.id === id);
const cariDi = (jenis, id) => { for (const k of (S.paket || {}).kelas || []) { const x = (k[jenis] || []).find(y => y.id === id); if (x) return { k: k, x: x }; } return null; };
async function cekBaru(paksa) {
  if (!S.token || !S.paket || document.hidden || LAYAR[S.layar].kuis || LAYAR[S.layar].gerbang || (!paksa && Date.now() - S.cek < 25000)) return; S.cek = Date.now();
  try { const r = await panggil('cekBaru', { versi: S.paket.versi }, { diam: !paksa, coba: 2 }); if (r.paket) { pakaiPaket(r.paket); segarkan(); setelahData(); } } catch (e) { if (paksa) pesan(pesanGalat(e), { galat: true }); }
}
/* Pemeriksaan berkala menyesuaikan pemakaian: dua menit saat dipakai, sepuluh menit saat dibiarkan, berhenti saat layar tertutup. */
['pointerdown', 'keydown'].forEach(n => document.addEventListener(n, () => { S.sentuh = Date.now(); }, { passive: true }));
setInterval(() => { if (Date.now() - S.cek > (Date.now() - S.sentuh > 300000 ? 600000 : 120000)) cekBaru(); }, 30000);
document.addEventListener('visibilitychange', () => { S.menutup = document.hidden; if (!document.hidden) cekBaru(); });

/* --- Keadaan sambungan --- */
function tandaSambungan() { $('#luring').hidden = navigator.onLine !== false; }
window.addEventListener('online', () => { tandaSambungan(); cekBaru(); }); window.addEventListener('offline', tandaSambungan);

/* --- Masuk, keluar, dan membuka aplikasi --- */
function keluarPaksa(t) { if (!S.token) return; keMasuk(t); }
function bersihkanSesi() { S.token = ''; S.paket = null; S.materi = {}; S.hasil = {}; S.peran = ''; ['sesi', 'data', 'materi', 'kuis', 'kontak', 'notif'].forEach(k => Titip.hapus(k)); }
/** Setelah dosen keluar, halaman dimuat ulang agar layar dosen tidak tersisa di memori. */
function keMasuk(t) {
  bersihkanSesi(); if (window.Dosen) { try { if (t) sessionStorage.setItem('lms_kabar', t); } catch (e) { /* abaikan */ } location.reload(); return; }
  buka('masuk', {}, { akar: true }); if (t) pesan(t, { galat: true });
}
AKSI.keluar = async () => { if (!await tanya({ judul: 'Keluar dari akun?', isi: 'Anda perlu memasukkan ' + (S.peran === 'dosen' ? 'kata sandi' : 'PIN') + ' lagi untuk masuk di perangkat ini.', ya: 'Keluar' })) return; S.menutup = true; panggil('keluar', {}, { diam: true, coba: 1, diamSesi: true }).catch(() => {}); S.menutup = false; keMasuk(''); };

/** Layar dosen disimpan di berkas terpisah, sehingga mahasiswa tidak ikut mengunduhnya. */
let dosenSiap = null;
function muatDosen() { return dosenSiap || (dosenSiap = Promise.all(['kelas', 'nilai', 'pesan'].map(n => muatPustaka('./js/dosen-' + n + '.js')))); }
/** Setelah berhasil masuk atau membuka kembali: simpan token, isi data, tampilkan yang penting lebih dahulu. */
async function terimaMasuk(r) {
  if (r.token) { S.token = r.token; Titip.tulis('sesi', r.token); }
  if (r.wajib_ganti) { S.wajibGanti = true; S.peran = r.saya.peran; buka('gantiPin', {}, { akar: true }); return; }
  if (r.paket.saya.peran === 'dosen') await muatDosen(); S.wajibGanti = false; const awal = !S.paket || !S.layar || LAYAR[S.layar].gerbang; pakaiPaket(r.paket);
  if (awal) buka('beranda', {}, { akar: true }); else segarkan();
  if (r.klaim) tampilKlaim(r.klaim); setelahData(); setTimeout(() => muatMateri().catch(() => {}), 900);
}
function setelahData() { if (S.peran === 'dosen') return; if (lanjutkanKuis()) return; if (!lembarKini) tampilPengumumanPenting(); }
function tampilKlaim(k) { const poin = k.jenis === 'k'; lembar({ judul: poin ? 'Poin Keaktifan' : 'Presensi', isi: '<div class="kosong">' + ikon(k.ok ? 'check-circle-fill' : 'x-circle') + '<b>' + esc(k.ok ? (k.sudah ? 'Sudah tercatat sebelumnya' : poin ? '+' + k.poin + ' poin' : 'Kehadiran tercatat') : 'Belum berhasil') + '</b><p>' + esc(k.ok ? (poin ? k.alasan : k.kelas + ', pertemuan ' + k.ke + ', pukul ' + jam(k.w)) : k.pesan) + '</p></div>', kaki: (!k.ok && !poin ? '<button class="tombol garis" data-a="isiPresensi">Ketik kode</button>' : '') + '<button class="tombol" data-a="tutupLembar">Selesai</button>', tutup: () => setTimeout(tampilPengumumanPenting, 200) }); }


/** Nama dosen, mata kuliah, dan status pendaftaran untuk layar masuk. */
async function muatAwal() {
  const lama = JSON.stringify([A.siap, A.atur, A.mk]), r = await panggil('awal', {}, { diam: true, coba: 4 }); Object.assign(A, r); Titip.tulis('awal', r); if (!A.siap) return layarBelumSiap('Aplikasi belum dipasang', 'Jalankan setupAppEnvironment dari editor Apps Script, lalu muat ulang halaman ini.');
  if (lama !== JSON.stringify([A.siap, A.atur, A.mk]) && ['masuk', 'daftar'].indexOf(S.layar) > -1 && !$$('#isi input').some(i => i === document.activeElement || i.value !== i.defaultValue)) gambar(window.scrollY);
}
function layarBelumSiap(j, t) { LAYAR.belum = { gerbang: true, judul: 'Belum siap', isi: () => gerbang('<div class="kartu">' + kosong('tools', j, t, '<button class="tombol" data-a="muatUlang">Muat ulang</button>') + '</div>') }; buka('belum', {}, { akar: true }); }
AKSI.muatUlang = () => location.reload();
async function mulai() {
  tema(Titip.baca('tema') === 'dark' ? 'dark' : 'light'); Object.assign(A, Titip.baca('awal') || {});
  /* Di dalam bingkai situs lain aplikasi tidak dibuka: mencegah tombolnya disamarkan, dan simpanannya memang terpisah. */
  if (window.top !== window) { LAYAR.resmi = { gerbang: true, judul: 'Buka LMS Kelas', isi: () => gerbang('<div class="kartu tengah"><p class="lora">Buka di halamannya sendiri</p><p class="redup" style="margin:8px 0 18px">LMS Kelas tidak dapat dipakai dari dalam halaman lain.</p><a class="tombol lebar" target="_top" href="' + esc(alamatIni() + location.hash) + '">Buka LMS Kelas</a></div>') }; return buka('resmi', {}, { akar: true }); }
  if (!setelanLengkap()) return layarBelumSiap('Konfigurasi belum lengkap', 'Alamat server pada berkas js/config.js belum diisi atau bentuknya salah. Alamat itu diawali https://script.google.com/macros/s/ dan berakhiran /exec.');
  S.did = Titip.baca('did'); if (!/^[\w-]{16,60}$/.test(S.did || '')) { S.did = acak(24); Titip.tulis('did', S.did); } bacaKlaim(); tandaSambungan();
  S.token = Titip.baca('sesi') || '';
  if (!S.token) { buka('masuk', {}, { akar: true }); let k = ''; try { k = sessionStorage.getItem('lms_kabar') || ''; sessionStorage.removeItem('lms_kabar'); } catch (e) { /* abaikan */ } if (k) pesan(k, { galat: true }); muatAwal().catch(() => {}); return; }
  const simpan = Titip.baca('data');
  if (simpan && simpan.saya) try { if (simpan.saya.peran === 'dosen') await muatDosen(); pakaiPaket(simpan, true); buka('beranda', {}, { akar: true }); } catch (e) { console.error(e); S.paket = null; }
  bukaSesi();
}
async function bukaSesi() {
  try { const r = await panggil('buka', { klaim: S.klaim, alamat: alamatIni() }); S.klaim = ''; await terimaMasuk(r); }
  catch (e) {
    if (['SESI_HABIS', 'WAJIB_GANTI'].indexOf(e.kode) > -1) return; if (!e.kode) console.error(e);
    if (S.paket) { pesan('Menampilkan data terakhir. ' + pesanGalat(e), { galat: true, label: 'Coba lagi', aksi: bukaSesi }); return; }
    LAYAR.gagal = { gerbang: true, judul: 'Belum tersambung', isi: () => gerbang('<div class="kartu">' + kosong('wifi-off', 'Belum tersambung ke server', pesanGalat(e), '<button class="tombol" data-a="muatUlang">Coba lagi</button>') + '</div>') }; buka('gagal', {}, { akar: true });
  }
}
/** Kode QR dipindai saat aplikasi sudah terbuka. */
window.addEventListener('hashchange', () => { if (!bacaKlaim()) return; if (!S.token) return buka('masuk', {}, { akar: true }); if (S.peran === 'mahasiswa' && !document.body.classList.contains('mode-kuis')) { const k = S.klaim; S.klaim = ''; kirimKlaim(k); } });
