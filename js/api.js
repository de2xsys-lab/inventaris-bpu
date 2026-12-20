/* api.js — klien REST ke GAS. POST text/plain (tanpa preflight CORS), batas waktu 45 dtk,
   ulang otomatis hanya untuk aksi BACA dan SERVER_BUSY, token diperbarui otomatis. */
const CFG = window.CONFIG || {};
const BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(a => { if (a) BACA[a] = 1; }); }
aksiBaca('ping auth.config auth.boot dash.data barang.list barang.detail master.data pinjam.list mutasi.list pelihara.list periksa.list periksa.detail lap.data lap.pdf pengguna.list log.list sistem.info sistem.segarkan');

class ApiError extends Error {
  constructor(code, message, fields) { super(message || 'Terjadi kesalahan.'); this.code = code || 'SERVER'; this.fields = fields || null; }
}
const Muat = {
  n: 0, t: null,
  mulai() { if (this.n++ === 0) { clearTimeout(this.t); const b = $('#progres'); if (b) { b.className = ''; void b.offsetWidth; b.className = 'on'; } } },
  selesai() { if (--this.n <= 0) { this.n = 0; const b = $('#progres'); if (b) b.className = 'selesai'; } }
};

const API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  siap() { return CFG.GAS_URL && !/GANTI_DENGAN/.test(CFG.GAS_URL); },
  /** panggil(aksi, payload, {diam, lengkap, sesudah, batasMs}) */
  panggil(action, payload, o) {
    o = o || {};
    const self = this, req = { action, token: this.token, payload: Object.assign({}, payload || {}) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    if (!this.siap()) { if (!o.diam) Muat.selesai(); return Promise.reject(new ApiError('KONFIG', 'Alamat server belum diisi. Edit js/config.js dan isi GAS_URL.')); }
    return this._kirim(req, o, 0).then(res => {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        const er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') {
        let minta = o.sesudah;
        if (minta && res.data && res.data.id) minta = JSON.parse(JSON.stringify(minta).replace(/"\$id"/g, JSON.stringify(res.data.id)));
        Data.setelahTulis(minta, res.sesudah);
      }
      return o.lengkap ? res : res.data;
    }, err => {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim(req, o, coba) {
    const self = this, ctrl = window.AbortController ? new AbortController() : null;
    const batas = setTimeout(() => { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    const bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // simple request: TANPA preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(r => { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(t => { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
      .then(res => {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(() => self._kirim(req, o, coba + 1));
        return res;
      }, err => {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(() => self._kirim(req, o, coba + 1));
        self.putus = true;                                                  // TULIS tidak pernah diulang saat jaringan putus
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
  },
  /** ping ringan agar mesin GAS bangun selagi pengguna mengetik; maks 1x / 4 menit per lingkup */
  hangatkan(lingkup) {
    try {
      if (!this.siap()) return;
      const k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(() => { });
    } catch (e) { }
  }
};
const kurasNotif = debounce(() => { API.panggil('notif.kuras', {}, { diam: true }).catch(() => { }); }, 600);
