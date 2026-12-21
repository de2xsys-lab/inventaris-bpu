/* shell.js — sidebar 220px (desktop), drawer (tablet), bottom nav (HP), bilah atas, lonceng, menu pengguna */
const MENU = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'dashboard' }, { id: 'barang', label: 'Data Barang', ikon: 'box' },
  { id: 'pinjam', label: 'Peminjaman', ikon: 'loan' }, { id: 'mutasi', label: 'Mutasi', ikon: 'swap' },
  { id: 'pelihara', label: 'Pemeliharaan', ikon: 'wrench' }, { id: 'periksa', label: 'Pemeriksaan', ikon: 'check-list' },
  { id: 'laporan', label: 'Laporan', ikon: 'chart' }, { id: 'cetak', label: 'Cetak Label', ikon: 'printer' }, { id: 'impor', label: 'Impor & Ekspor', ikon: 'upload' }, { id: 'master', label: 'Pengaturan Master', ikon: 'sliders' },
  { id: 'pengguna', label: 'Pengguna & Akses', ikon: 'users' }, { id: 'log', label: 'Log Aktivitas', ikon: 'history' }
];
const Shell = {
  ada: false, cariLangsung: null,
  hapus() { if (!this.ada) return; $('#app').innerHTML = ''; this.ada = false; },
  pasang() {
    if (this.ada) return; this.ada = true;
    const me = Sesi.me || {}, boot = Sesi.boot;
    $('#app').innerHTML =
      '<aside class="sb" id="sb"><div class="sb-logo"><div class="logo logo-img"><img src="./img/logo-unsri.png" alt="Logo Universitas Sriwijaya"></div><div><b>Inventaris BPU</b><small>Inventaris Kantor</small></div></div><nav id="menu"></nav>' +
      '<div class="sb-foot"><button type="button" class="nv" id="keluar">' + I('logout') + 'Keluar</button></div></aside><div class="skrim" id="skrim"></div>' +
      '<div class="main"><header class="tb"><button type="button" class="ib ib-menu" id="bukaMenu" aria-label="Menu">' + I('menu') + '</button>' +
      '<form class="cari" id="cariForm" role="search">' + I('search') + '<input id="cari" type="search" placeholder="Cari aset, kode, atau lokasi…" autocomplete="off" enterkeyhint="search"></form>' +
      '<div class="tb-kanan"><button type="button" class="ib" id="lonceng" aria-label="Notifikasi">' + I('bell') + '<span class="titik" hidden></span></button>' +
      '<button type="button" class="ib user" id="pengguna"><div><b id="uNama"></b><small id="uPeran"></small></div><span class="ava" id="uAva"></span></button></div></header>' +
      '<main id="isi"></main></div><nav class="bn" id="bn" aria-label="Navigasi utama"></nav>';
    this.isiPengguna(me); this.gambarMenu(); this.badge();
    $('#keluar').onclick = () => Shell.keluar();
    $('#bukaMenu').onclick = () => $('#sb').classList.add('buka');
    $('#skrim').onclick = () => Shell.tutupDrawer();
    $('#cariForm').addEventListener('submit', e => { e.preventDefault(); Shell.cariGlobal($('#cari').value.trim()); });
    $('#cari').addEventListener('input', e => { if (Shell.cariLangsung) Shell.cariLangsung(e.target.value); });
    $('#pengguna').onclick = e => Shell.popPengguna(e.currentTarget);
    $('#lonceng').onclick = e => Shell.popLonceng(e.currentTarget);
    // prefetch per niat: kursor/jari/fokus mendekati tautan menu → ambil data halaman itu sekarang
    const niat = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(ev => document.addEventListener(ev, e => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.ada()) return;
      const mm = /^#\/barang\/([A-Za-z0-9_-]+)$/.exec(a.getAttribute('href'));
      if (mm && mm[1] !== 'baru') { const kk = 'det_' + mm[1]; if (Date.now() - (niat[kk] || 0) > 30000) { niat[kk] = Date.now(); Data.prefetch([['barang.detail', { id: mm[1] }]], true); } return; }
      const id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return; niat[id] = Date.now(); Data.prefetch(d.muat({ segmen: [], q: {} }), true);
    }, { passive: true }));
    // prefetch saat idle: 4 menu teratas milik peran
    Data.prefetch((boot ? boot.menu : []).slice(0, 5).reduce((a, m) => { const d = Halaman[m]; return d && d.muat ? a.concat(d.muat({ segmen: [], q: {} })) : a; }, []));
    this.mulaiPolling();
  },
  isiPengguna(me) { $('#uNama').textContent = me.nama || ''; $('#uPeran').textContent = PERAN_LABEL[me.peran] || me.peran || ''; $('#uAva').textContent = inisial(me.nama); },
  gambarMenu() {
    const boot = Sesi.boot, izin = boot ? boot.menu : ['dashboard', 'barang', 'pinjam'];
    const b = (boot && boot.badge) || {}, n = { pinjam: b.pinjam || 0, pelihara: b.pelihara || 0 };
    $('#menu').innerHTML = MENU.filter(m => izin.indexOf(m.id) >= 0).map(m => '<a class="nv" data-m="' + m.id + '" href="#/' + m.id + '">' + I(m.ikon) + '<span>' + m.label + '</span>' + (n[m.id] ? '<span class="lencana">' + n[m.id] + '</span>' : '') + '</a>').join('');
    const staf = Sesi.staf();
    $('#bn').innerHTML = [['dashboard', 'Beranda', 'home'], ['barang', 'Aset', 'box'], ['scan', 'Scan QR', 'scan'], ['pinjam', 'Pinjaman', 'loan']].map(x => '<a data-m="' + x[0] + '" href="#/' + x[0] + '"><span class="pl">' + I(x[2]) + '</span>' + x[1] + (x[0] === 'pinjam' && n.pinjam && staf ? '<span class="lencana">' + n.pinjam + '</span>' : '') + '</a>').join('');
    if (Router.rt) { const p = Halaman[Router.rt.id]; if (p) this.aktifkan(p.menu); }
  },
  aktifkan(menu, placeholder) {
    $$('#menu .nv, #bn a').forEach(a => a.classList.toggle('aktif', a.dataset.m === menu));
    const c = $('#cari'); if (c) { c.placeholder = placeholder || 'Cari aset, kode, atau lokasi…'; if (!this.cariLangsung) c.value = ''; }
  },
  badge() {
    const b = (Sesi.boot && Sesi.boot.badge) || {}, n = (b.pinjam || 0) + (Sesi.staf() ? (b.pelihara || 0) : 0), t = $('#lonceng .titik'); if (t) t.hidden = !n;
    $$('#menu .nv').forEach(a => { const k = a.dataset.m, v = k === 'pinjam' ? b.pinjam : k === 'pelihara' ? b.pelihara : 0; let l = $('.lencana', a); if (v) { if (!l) { l = document.createElement('span'); l.className = 'lencana'; a.appendChild(l); } l.textContent = v; } else if (l) l.remove(); });
  },
  tutupDrawer() { const s = $('#sb'); if (s) s.classList.remove('buka'); },
  cariGlobal(q) {
    if (!q) return; HST.barang = Object.assign(HST.barang || {}, { cari: q, hal: 1 });
    if (location.hash === '#/barang') Router.tampilkan(); else location.hash = '#/barang';
  },
  tutupPop() { $$('.pop').forEach(p => p.remove()); },
  pop(jangkar, html) {
    this.tutupPop(); const p = document.createElement('div'); p.className = 'pop'; p.innerHTML = html; document.body.appendChild(p);
    const r = jangkar.getBoundingClientRect(); p.style.top = (r.bottom + 6) + 'px'; p.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
    setTimeout(() => { const tutup = e => { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('mousedown', tutup); } }; document.addEventListener('mousedown', tutup); }, 0);
    p.addEventListener('click', e => { if (e.target.closest('a,button')) setTimeout(() => p.remove(), 0); });
    return p;
  },
  popPengguna(j) {
    const me = Sesi.me || {};
    const p = this.pop(j, '<div class="hd"><b>' + esc(me.nama) + '</b><small>' + esc(me.email) + '</small></div>' + (me.id !== 'darurat' ? '<button type="button" data-a="sandi">' + I('key') + 'Ubah kata sandi</button>' : '') + '<button type="button" data-a="keluar">' + I('logout') + 'Keluar</button>');
    p.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'keluar') Shell.keluar(); else Shell.ubahSandi(); });
  },
  popLonceng(j) {
    const b = (Sesi.boot && Sesi.boot.badge) || {}, staf = Sesi.staf(), it = [];
    if (b.pinjam) it.push('<a href="#/pinjam?status=Diajukan">' + I('loan') + '<span>' + b.pinjam + (staf ? ' pengajuan peminjaman menunggu' : ' pengajuan Anda menunggu persetujuan') + '</span></a>');
    if (staf && b.pelihara) it.push('<a href="#/pelihara">' + I('wrench') + '<span>' + b.pelihara + ' laporan kerusakan baru</span></a>');
    this.pop(j, '<div class="hd"><b>Notifikasi</b></div>' + (it.join('') || '<div class="hd mut" style="border:0">Tidak ada yang perlu ditindak.</div>'));
  },
  ubahSandi() {
    const m = Ui.modal({ judul: 'Ubah kata sandi', lebar: 'kecil', isi: '<div class="fe" hidden></div><div class="gp">' +
      Ui.fld('lama', 'Kata sandi lama', '<input class="inp" id="f_lama" type="password" autocomplete="current-password">') +
      Ui.fld('baru', 'Kata sandi baru', '<input class="inp" id="f_baru" type="password" autocomplete="new-password">', { bantu: 'Minimal 8 karakter, kombinasi huruf dan angka.' }) + '</div>',
      tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Simpan', kelas: 'btn-p', aksi: (e, mm, btn) => { return T('auth.ubahSandi', { lama: $('#f_lama', mm.el).value, baru: $('#f_baru', mm.el).value }).then(res => { if (res && res.token) { API.token = res.token; Sesi.simpanToken(res.token); } Ui.toast('Kata sandi berhasil diubah.'); return true; }, er => { Ui.galat(mm.el, er); return false; }); } }] });
  },
  async keluar() {
    this.tutupPop(); try { API.panggil('auth.keluar', {}, { diam: true }).catch(() => { }); } catch (e) { }
    Sesi.hapus(); this.hapus(); location.hash = '#/masuk'; Router.tampilkan();
  },
  mulaiPolling() {
    if (this._poll) return; let terakhirAktif = Date.now();
    ['pointerdown', 'keydown', 'scroll'].forEach(ev => window.addEventListener(ev, () => { terakhirAktif = Date.now(); }, { passive: true }));
    const siklus = () => {
      const idle = Date.now() - terakhirAktif > 120000;
      this._poll = setTimeout(() => {
        if (Sesi.ada() && !document.hidden) API.panggil('auth.boot', {}, { diam: true }).then(b => {
          if (hashData(b) !== hashData(Sesi.boot)) { const menuLama = JSON.stringify(Sesi.boot && Sesi.boot.menu); Sesi.terapkanBoot(b); Shell.badge(); if (JSON.stringify(b.menu) !== menuLama) Shell.gambarMenu(); }
        }).catch(() => { });
        siklus();
      }, idle ? 180000 : 60000);
    };
    siklus();
  }
};
