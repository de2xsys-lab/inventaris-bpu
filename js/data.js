/* data.js — lapisan data klien: SWR 30 dtk + dedupe in-flight + epoch tulis + penggabung batch per tik
   + prefetch (idle & niat) + simpan sesi (sessionStorage) agar F5 tidak mulai dari nol. */
const Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci(a, p) { return a + '|' + JSON.stringify(p || {}); },
  /** BACA: kembalikan cache seketika, revalidasi di latar bila basi. Setelah TULIS: wajib ambil baru. */
  ambil(a, p, o) {
    o = o || {}; const k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  _jaringan(a, p, k, latar, fresh) {
    const self = this, ep = this.epoch;
    if (this.inflight[k] && !fresh) return this.inflight[k];                  // dedupe
    const payload = fresh ? Object.assign({}, p, { _fresh: true }) : p;
    const pr = this._antre(a, payload, latar).then(d => {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;                                // hasil latar dari sebelum TULIS: buang
      const lama = self.c[k], h = hashData(d);
      self.c[k] = { d, t: Date.now(), h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, er => { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre(a, p, diam) {
    const self = this;
    return new Promise((ok, gagal) => {
      if (!self.antre) { self.antre = []; setTimeout(() => self._kirimAntre(), 0); }
      self.antre.push({ a, p, ok, gagal, diam });
    });
  },
  _kirimAntre() {
    const q = this.antre; this.antre = null;
    while (q && q.length) {
      const paket = q.splice(0, 10);
      if (paket.length === 1) { const j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      API.panggil('batch', { calls: paket.map(j => ({ action: j.a, payload: j.p })) }, { diam: paket.every(j => j.diam) }).then(hasil => {
        paket.forEach((j, i) => {
          const r = hasil[i] || {};
          if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
          if (r.ok) j.ok(r.data);
          else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
        });
      }, er => { paket.forEach(j => j.gagal(er)); });
    }
  },
  /** TULIS: semua cache wajib-ambil-baru; hasil _sesudah langsung mengisi cache (0 panggilan tambahan). */
  setelahTulis(minta, hasil) {
    this.epoch++; const c = this.c, self = this;
    Object.keys(c).forEach(k => { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach((r, i) => { const q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  hapusSemua() { this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  /** Ambil lebih dulu: saat idle (default) atau segera (niat pengguna). */
  prefetch(daftar, segera) {
    const self = this, f = () => daftar.forEach(x => { const k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); });
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(() => {
    try { const o = {}; Object.keys(Data.c).sort((a, b) => Data.c[b].t - Data.c[a].t).slice(0, 24).forEach(k => { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { /* kuota penuh: abaikan */ }
  }, 1200),
  pulihkanSesi() { try { const o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(k => { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
const Q = (a, p, o) => Data.ambil(a, p, o);          // baca
const T = (a, p, o) => API.panggil(a, p, o);         // tulis
