/* router.js — router hash instan. Kontrak: seq naik tiap navigasi, ctx.basi() dicek setelah setiap await;
   skeleton hanya bila render > 90 ms; konten dirakit di elemen terpisah lalu ditukar sekali;
   segarkanDiam() = render ulang tanpa kedip (gulir tetap) saat revalidasi latar menemukan data berubah. */
const Halaman = {};
const Router = {
  seq: 0, rseq: 0, sedang: false, rt: null,
  daftar(id, def) { Halaman[id] = def; },
  parse() {
    const h = (location.hash || '').replace(/^#\/?/, ''), p = h.split('?'), seg = p[0].split('/').filter(Boolean).map(decodeURIComponent), q = {};
    (p[1] || '').split('&').forEach(x => { if (x) { const kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } });
    let id = seg[0] || 'dashboard', a = { segmen: seg.slice(1), q };
    if (id === 'barang' && seg.length > 1) { id = seg[1] === 'baru' ? 'barang-form' : seg[2] === 'ubah' ? 'barang-form' : 'barang-detail'; a.id = seg[1] === 'baru' ? '' : seg[1]; }
    if (id === 'periksa' && seg.length > 1) { id = 'periksa-sesi'; a.id = seg[1]; }
    return { id, a, hash: location.hash };
  },
  tampilkan() {
    const rt = this.parse(), id = rt.id;
    if (!Sesi.ada()) { if (id !== 'masuk') { history.replaceState(null, '', '#/masuk'); } this.seq++; this.rseq++; this.rt = null; Shell.hapus(); Halaman.masuk.render({ el: $('#app'), args: rt.a, basi: () => false, on() { }, nanti: f => f() }); return; }
    if (id === 'masuk') { location.replace('#/dashboard'); return; }
    const page = Halaman[id];
    if (!page) { location.replace('#/dashboard'); return; }
    Shell.pasang();
    const izin = page.menu === 'scan' || (Sesi.boot && Sesi.boot.menu.indexOf(page.menu) >= 0) || !Sesi.boot;
    if (!izin || (page.staf && !Sesi.staf())) { Ui.toast('Anda tidak memiliki akses ke halaman itu.', 'bad'); location.replace('#/dashboard'); return; }
    this.rt = rt; Shell.aktifkan(page.menu, page.cari); document.title = (page.judul || 'Inventaris') + ' · Inventaris Kantor';
    Shell.cariLangsung = null; Shell.tutupDrawer();
    this._render(rt, 'nav');
  },
  _render(rt, mode) {
    const page = Halaman[rt.id], target = $('#isi'); if (!page || !target) return;
    const seq = mode === 'nav' ? ++this.seq : this.seq, rseq = ++this.rseq, self = this;
    const el = document.createElement('div'); if (mode === 'nav') el.className = 'hal';
    const ctx = {
      el, args: rt.a, id: rt.id,
      basi: () => seq !== self.seq || rseq !== self.rseq,
      on(ev, sel, fn) { el.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      nanti(fn) { setTimeout(() => { if (!ctx.basi()) fn(); }, 0); },
      muatUlang: () => Router.muatUlang()
    };
    this.sedang = mode === 'nav';
    let skel = null;
    if (mode === 'nav') skel = setTimeout(() => { if (!ctx.basi()) { target.classList.remove('memuat-ulang'); target.innerHTML = Ui.skeleton(page.kerangka); } }, 90);
    if (mode === 'ulang') target.classList.add('memuat-ulang');
    Promise.resolve().then(() => page.render(ctx)).then(() => {
      clearTimeout(skel); if (ctx.basi()) return;
      const y = mode === 'nav' ? 0 : window.scrollY;
      target.classList.remove('memuat-ulang'); target.replaceChildren(el); self.sedang = false;
      if (mode === 'nav') window.scrollTo(0, 0); else window.scrollTo(0, y);
      if (page.sesudah) page.sesudah(ctx);
    }).catch(er => {
      clearTimeout(skel); if (ctx.basi()) return; self.sedang = false; target.classList.remove('memuat-ulang');
      if (er && er.code === 'AUTH_REQUIRED') return;
      target.innerHTML = '<div class="card">' + Ui.kosong('alert', er && er.code === 'FORBIDDEN' ? 'Akses ditolak' : er && er.code === 'NOT_FOUND' ? 'Data tidak ditemukan' : 'Gagal memuat halaman', er && er.message) + '<div class="ctr m-b"><button class="btn btn-p" id="ulangi">Coba lagi</button> <a class="btn" href="#/dashboard">Ke Dashboard</a></div></div>';
      const b = $('#ulangi'); if (b) b.onclick = () => { Router.tampilkan(); };
      if (er && !(er.code in { FORBIDDEN: 1, NOT_FOUND: 1 })) console.warn('Render gagal', rt.id, er);
    });
  },
  /** setelah tulis: isi lama meredup (tidak dikosongkan), lalu ditukar */
  muatUlang() { if (this.rt) this._render(this.rt, 'ulang'); },
  segarkanDiam: debounce(() => {
    const p = Router.rt && Halaman[Router.rt.id]; if (!p || p.formulir || Router.sedang || document.hidden) return;
    if ($('.md')) return;                                  // jangan ubah halaman saat modal terbuka
    Router._render(Router.rt, 'diam');
  }, 120)
};
window.addEventListener('hashchange', () => Router.tampilkan());
