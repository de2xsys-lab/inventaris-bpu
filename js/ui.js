/* ui.js — toast, modal, konfirmasi, bantuan formulir, pemilih barang, tabel & paginasi */
const Ui = {
  toast(pesan, jenis, ms) {
    const w = $('#toasts'), t = document.createElement('div'); jenis = jenis || 'ok';
    t.className = 'toast ' + jenis; t.innerHTML = I(jenis === 'ok' ? 'check-circle' : jenis === 'bad' ? 'alert' : 'info') + '<span>' + esc(pesan) + '</span><button type="button" aria-label="Tutup">' + I('x', 'sm') + '</button>';
    const tutup = () => { t.remove(); };
    t.querySelector('button').onclick = tutup; w.appendChild(t); while (w.children.length > 3) w.firstChild.remove();
    setTimeout(tutup, ms || (jenis === 'bad' ? 6000 : 3500));
  },
  /** modal({judul, isi, tombol:[{label, kelas, aksi(ev, m)}], lebar}) → {el, tutup} ; aksi mengembalikan false agar tidak menutup */
  modal(o) {
    const el = document.createElement('div'); el.className = 'md'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="md-b ' + (o.lebar || '') + '"><div class="md-h"><h2>' + esc(o.judul || '') + '</h2><button type="button" class="ib" data-x aria-label="Tutup">' + I('x') + '</button></div><div class="md-c">' + (o.isi || '') + '</div>' + (o.tombol && o.tombol.length ? '<div class="md-f"></div>' : '') + '</div>';
    const m = { el, tutup() { document.removeEventListener('keydown', esc_); el.remove(); if (o.saatTutup) o.saatTutup(); }, isi: $('.md-c', el) };
    const esc_ = e => { if (e.key === 'Escape' && el === $$('.md').pop()) m.tutup(); };
    document.addEventListener('keydown', esc_);
    $('[data-x]', el).onclick = m.tutup;
    el.addEventListener('mousedown', e => { if (e.target === el && !o.tetap) m.tutup(); });
    const f = $('.md-f', el);
    (o.tombol || []).forEach(b => {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'btn ' + (b.kelas || ''); x.textContent = b.label;
      x.onclick = ev => { const r = b.aksi ? b.aksi(ev, m, x) : null; if (r && r.then) { x.classList.add('proses'); r.then(ok => { x.classList.remove('proses'); if (ok !== false) m.tutup(); }, () => x.classList.remove('proses')); } else if (r !== false) m.tutup(); };
      f.appendChild(x); m['btn_' + (b.id || b.label)] = x;
    });
    document.body.appendChild(el);
    const fx = $('input:not([type=hidden]):not([readonly]),select,textarea', el); if (fx && !('ontouchstart' in window)) setTimeout(() => fx.focus(), 30);
    return m;
  },
  konfirmasi(o) {
    return new Promise(ok => {
      let sudah = false;
      const m = Ui.modal({ judul: o.judul || 'Konfirmasi', lebar: 'kecil', isi: '<p class="tx2">' + (o.html ? o.pesan : esc(o.pesan)) + '</p>' + (o.isi || ''),
        saatTutup() { if (!sudah) ok(false); },
        tombol: [{ label: o.batal || 'Batal', kelas: 'btn-g', aksi() { sudah = true; ok(false); } },
          { label: o.ya || 'Ya', kelas: o.bahaya ? 'btn-dp' : 'btn-p', aksi() { sudah = true; ok(true); } }] });
      return m;
    });
  },
  /** Tampilkan galat server pada formulir: pesan umum + per kolom (data-f="nama") */
  galat(root, er) {
    $$('.fld.salah', root).forEach(x => x.classList.remove('salah'));
    const fe = $('.fe', root); if (fe) { fe.hidden = true; }
    let pertama = null;
    if (er && er.fields) Object.keys(er.fields).forEach(k => {
      const f = $('[data-f="' + k + '"]', root); if (!f) return; f.classList.add('salah'); const e = $('.er', f); if (e) e.textContent = er.fields[k]; if (!pertama) pertama = f;
    });
    if (fe && er && !pertama) { fe.textContent = er.message || 'Terjadi kesalahan.'; fe.hidden = false; }
    else if (er && pertama && er.message && fe) { fe.textContent = er.message; fe.hidden = false; }
    if (pertama) { const i = $('input,select,textarea', pertama); if (i) i.focus(); }
    else if (er && !fe) Ui.toast(er.message, 'bad');
    return !!er;
  },
  bersih(root) { $$('.fld.salah', root).forEach(x => x.classList.remove('salah')); const fe = $('.fe', root); if (fe) fe.hidden = true; },
  /** Jalankan aksi tulis pada tombol: tampilkan proses, tangani galat. */
  async jalankan(btn, fn, root) {
    if (btn.classList.contains('proses')) return;
    btn.classList.add('proses'); if (root) Ui.bersih(root);
    try { return await fn(); }
    catch (er) { if (er && er.code === 'AUTH_REQUIRED') return; if (root) Ui.galat(root, er); else Ui.toast(er.message || 'Gagal.', 'bad'); return undefined; }
    finally { btn.classList.remove('proses'); }
  },
  opsi(daftar, terpilih, kosong) {
    return (kosong != null ? '<option value="">' + esc(kosong) + '</option>' : '') + daftar.map(x => { const v = typeof x === 'string' ? x : x.v, l = typeof x === 'string' ? x : x.l; return '<option value="' + esc(v) + '"' + (v === terpilih ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('');
  },
  kosong(ikon, judul, teks) { return '<div class="empty">' + I(ikon || 'inbox') + '<b>' + esc(judul) + '</b>' + (teks ? '<span>' + esc(teks) + '</span>' : '') + '</div>'; },
  fld(nama, label, isi, o) { o = o || {}; return '<div class="fld' + (o.l ? ' l' : '') + '" data-f="' + nama + '"><label class="lb" for="f_' + nama + '">' + esc(label) + (o.wajib ? ' <i>*</i>' : '') + '</label>' + isi + (o.bantu ? '<div class="bt">' + esc(o.bantu) + '</div>' : '') + '<div class="er"></div></div>'; },
  /** Paginasi: kembalikan HTML tombol */
  pager(hal, total, per) {
    const n = Math.max(1, Math.ceil(total / per)); if (n <= 1) return '';
    const b = (i, l, on, dis) => '<button type="button" data-hal="' + i + '"' + (on ? ' class="on"' : '') + (dis ? ' disabled' : '') + '>' + l + '</button>';
    let h = b(hal - 1, 'Sebelumnya', 0, hal <= 1); const mulai = Math.max(1, Math.min(hal - 1, n - 2)), akhir = Math.min(n, mulai + 2);
    for (let i = mulai; i <= akhir; i++) h += b(i, i, i === hal); return h + b(hal + 1, 'Berikutnya', 0, hal >= n);
  },
  skeleton(jenis) {
    const baris = n => Array.from({ length: n }, () => '<div class="skel" style="height:44px;margin:12px 16px"></div>').join('');
    if (jenis === 'dash') return '<div class="skel" style="height:32px;width:260px;margin-bottom:20px"></div><div class="kpis">' + Array.from({ length: 4 }, () => '<div class="skel" style="height:128px"></div>').join('') + '</div><div class="skel" style="height:300px"></div>';
    if (jenis === 'kartu') return '<div class="skel" style="height:32px;width:260px;margin-bottom:20px"></div><div class="skel" style="height:360px"></div>';
    return '<div class="skel" style="height:32px;width:260px;margin-bottom:20px"></div><div class="card" style="padding:8px 0">' + baris(7) + '</div>';
  },
  /** Pemilih barang berfitur cari (untuk modal). Kembalikan {el, nilai(), set(b)} */
  pilihBarang(root, o) {
    o = o || {}; let dipilih = o.awal || null, daftar = [];
    root.innerHTML = '<div class="pb"><input class="inp" id="f_barang" placeholder="Cari nama atau kode barang…" autocomplete="off"><div class="pb-l" hidden></div></div><div class="pb-pilih" hidden></div>';
    const inp = $('input', root), list = $('.pb-l', root), pilih = $('.pb-pilih', root);
    const tampil = () => {
      if (dipilih) { pilih.hidden = false; $('.pb', root).hidden = true; pilih.innerHTML = '<div><b>' + esc(dipilih.nama) + '</b><div class="kd mono mut">' + esc(dipilih.kode) + ' · ' + esc(dipilih.lokasi || '') + '</div></div>' + (o.tetap ? '' : '<button type="button" class="btn btn-g sm">Ganti</button>'); const b = $('button', pilih); if (b) b.onclick = () => { dipilih = null; tampil(); inp.focus(); }; }
      else { pilih.hidden = true; $('.pb', root).hidden = false; }
    };
    const cari = () => {
      const q = inp.value.trim().toLowerCase(); if (!q) { list.hidden = true; return; }
      const hasil = daftar.filter(b => (o.saring ? o.saring(b) : true) && (b.kode.toLowerCase().includes(q) || b.nama.toLowerCase().includes(q) || String(b.merek || '').toLowerCase().includes(q))).slice(0, 8);
      list.hidden = false; list.innerHTML = hasil.length ? hasil.map(b => '<button type="button" data-id="' + esc(b.id) + '"><span>' + esc(b.nama) + '<br><small class="mut">' + esc(b.lokasi || '') + ' · ' + (b.jumlah > 1 ? 'tersedia ' + angka(b.jumlah_tersedia) + ' dari ' + angka(b.jumlah) + ' unit' : esc(b.status)) + '</small></span><span class="kd">' + esc(b.kode) + '</span></button>').join('') : '<div class="kosong">Tidak ada barang yang cocok.</div>';
    };
    inp.addEventListener('input', cari);
    list.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (!b) return; dipilih = daftar.find(x => x.id === b.dataset.id); list.hidden = true; inp.value = ''; tampil(); if (o.saatPilih) o.saatPilih(dipilih); });
    const api = { nilai: () => dipilih, set(b) { dipilih = b; tampil(); }, muat(items) { daftar = items; } };
    tampil();
    Q('barang.list', {}).then(r => { api.muat(r.items); if (o.awalId && !dipilih) { const b = r.items.find(x => x.id === o.awalId); if (b) api.set(b); } });
    return api;
  }
};
/** Gambar QR sebagai SVG (lazy-load qrcode-generator) */
function qrSvg(teks, ukuranModul) {
  return muatSkrip('./js/vendor/qrcode.js?v=1.5.3').then(() => { const q = qrcode(0, 'M'); q.addData(String(teks)); q.make(); return q.createSvgTag({ cellSize: ukuranModul || 6, margin: 0, scalable: true }); });
}
// foto gagal dimuat → placeholder
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.dataset.fb !== '1' && t.classList.contains('fto')) { t.dataset.fb = '1'; t.replaceWith(Object.assign(document.createElement('span'), { innerHTML: I('image', 'xl') })); } }, true);
