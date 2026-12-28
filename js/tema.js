/* LMS KELAS - tema.js: memasang tema gelap sebelum halaman digambar, agar layar tidak berkedip. */
try { if (localStorage.getItem('lms_tema') === '"dark"') document.documentElement.dataset.theme = 'dark'; } catch (e) { /* simpanan tidak tersedia */ }
