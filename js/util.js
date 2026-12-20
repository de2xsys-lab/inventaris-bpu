/* util.js — pembantu kecil tanpa dependensi */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ESC[c]);
function debounce(fn, ms) { let t; return function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(() => fn.apply(s, a), ms); }; }
function jeda(ms) { return new Promise(ok => setTimeout(ok, ms)); }
function hashData(d) { const s = JSON.stringify(d); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function rp(n) { n = Number(n); if (!isFinite(n)) return '—'; return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }
function rpSingkat(n) {
  n = Number(n) || 0;
  if (n >= 1e12) return 'Rp ' + (n / 1e12).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' T';
  if (n >= 1e9) return 'Rp ' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M';
  if (n >= 1e6) return 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  return rp(n);
}
function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }
/** 'yyyy-MM-dd[ HH:mm[:ss]]' (WIB) → Date */
function keDate(s) { s = String(s || ''); if (!s) return null; const t = s.length <= 10 ? s + 'T00:00:00+07:00' : s.replace(' ', 'T') + (s.length === 16 ? ':00' : '') + '+07:00'; const d = new Date(t); return isNaN(d) ? null : d; }
function tgl(s) { const d = keDate(s); if (!d) return s ? esc(s) : '—'; const w = new Date(d.getTime() + 7 * 3600e3); return w.getUTCDate() + ' ' + BULAN[w.getUTCMonth()] + ' ' + w.getUTCFullYear(); }
function tglWaktu(s) { const d = keDate(s); if (!d) return s ? esc(s) : '—'; const w = new Date(d.getTime() + 7 * 3600e3); return tgl(s) + ', ' + String(w.getUTCHours()).padStart(2, '0') + ':' + String(w.getUTCMinutes()).padStart(2, '0'); }
function relatif(s) {
  const d = keDate(s); if (!d) return '';
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  if (m < 1) return 'baru saja'; if (m < 60) return m + ' menit lalu'; const j = Math.round(m / 60); if (j < 24) return j + ' jam lalu';
  const h = Math.round(j / 24); if (h === 1) return 'Kemarin'; if (h < 7) return h + ' hari lalu'; return tgl(s);
}
function hariIni() { const w = new Date(Date.now() + 7 * 3600e3); return w.toISOString().slice(0, 10); }
function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function inisial(nama) { const p = String(nama || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }
const PERAN_LABEL = { admin: 'Admin Inventaris', petugas: 'Petugas Inventaris', umum: 'Pengguna Umum' };
function pill(teks, kelas) { return '<span class="pill p-' + esc(kelas || slug(teks)) + '">' + esc(teks) + '</span>'; }
function pillKondisi(k) { return k ? pill(k, slug(k)) : ''; }
function pillStatus(s) { return s ? pill(s, slug(s)) : ''; }
function unduh(blob, nama) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function salinTeks(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  return new Promise((ok, no) => { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy') ? ok() : no(); } catch (e) { no(e); } x.remove(); });
}
function muatSkrip(src) {
  return new Promise((ok, no) => { if (muatSkrip.c[src]) return muatSkrip.c[src].then(ok, no); const s = document.createElement('script'); s.src = src; muatSkrip.c[src] = new Promise((a, b) => { s.onload = a; s.onerror = () => { delete muatSkrip.c[src]; b(new Error('Gagal memuat ' + src)); }; }); muatSkrip.c[src].then(ok, no); document.head.appendChild(s); });
}
muatSkrip.c = {};
function fotoUrl(id, w) { return id ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (w || 400) : ''; }
/** Kecilkan foto di klien (maks 1024px, JPEG) → {mime, data(base64), url} */
function kecilkanFoto(file, maks) {
  maks = maks || 1024;
  return new Promise((ok, no) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return no(new Error('Format foto harus JPG, PNG, atau WebP.'));
    if (file.size > 12 * 1024 * 1024) return no(new Error('Ukuran foto terlalu besar (maks. 12 MB sebelum dikecilkan).'));
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight; const r = Math.min(1, maks / Math.max(w, h)); w = Math.round(w * r); h = Math.round(h * r);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      let q = .85, url = c.toDataURL('image/jpeg', q); while (url.length > 2400000 && q > .4) { q -= .1; url = c.toDataURL('image/jpeg', q); }
      URL.revokeObjectURL(u); ok({ mime: 'image/jpeg', data: url.split(',')[1], url });
    };
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error('Foto tidak dapat dibaca.')); };
    img.src = u;
  });
}
