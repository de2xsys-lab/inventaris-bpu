/* sesi.js — token & profil. Token HMAC kedaluwarsa 12 jam; disimpan di localStorage agar PWA tetap masuk.
   Cache data & boot hanya di sessionStorage (per tab, hilang saat ditutup) dan dihapus saat keluar. */
const Sesi = {
  uid: '', me: null, boot: null,
  _baca(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  ada() { return !!(API.token && this.me); },
  pulihkan() {
    const t = this._baca('ik_tok');
    try { const m = JSON.parse(this._baca('ik_me') || 'null'); if (t && m) { API.token = t; this.me = m; this.uid = m.id; return true; } } catch (e) { }
    return false;
  },
  simpanToken(t) { try { localStorage.setItem('ik_tok', t); } catch (e) { } },
  simpan(token, me) {
    API.token = token; this.me = me; this.uid = me.id;
    try { localStorage.setItem('ik_tok', token); localStorage.setItem('ik_me', JSON.stringify(me)); } catch (e) { }
  },
  bootTersimpan() { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  terapkanBoot(b) {
    this.boot = b; if (b.me) { this.me = b.me; try { localStorage.setItem('ik_me', JSON.stringify(b.me)); } catch (e) { } }
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
  },
  hapus() {
    const u = this.uid; Data.hapusSemua();
    try { localStorage.removeItem('ik_tok'); localStorage.removeItem('ik_me'); sessionStorage.removeItem('boot_' + u); sessionStorage.removeItem('swr_' + u); } catch (e) { }
    API.token = ''; this.me = null; this.boot = null; this.uid = ''; HST = {};
  },
  berakhir(pesan) {
    if (!this.me) return;
    this.hapus(); Shell.hapus(); if (typeof Ui !== 'undefined') Ui.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'info');
    location.hash = '#/masuk'; Router.tampilkan();
  },
  peran() { return this.me ? this.me.peran : ''; },
  staf() { return this.peran() === 'admin' || this.peran() === 'petugas'; },
  admin() { return this.peran() === 'admin'; },
  master() { return (this.boot && this.boot.master) || { kategori: [], lokasi: [], unit: [], kondisi: [], status: [], statusEdit: [] }; }
};
let HST = {};   // status tampilan per halaman (filter/tab) — bertahan saat pindah menu
