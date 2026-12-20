/* app.js — titik masuk: pulihkan sesi, tampilkan shell dari boot tersimpan (0 menunggu), daftarkan service worker. */
(function () {
  function selesaiBoot(b) { Sesi.terapkanBoot(b); }
  function mulai() {
    API.hangatkan('app');
    if (Sesi.pulihkan()) {
      const lama = Sesi.bootTersimpan();
      if (lama) {                                                // F5: gambar dulu dari boot tersimpan, segarkan diam-diam
        Sesi.terapkanBoot(lama); Data.pulihkanSesi(); Router.tampilkan();
        API.panggil('auth.boot', {}, { diam: true }).then(b => {
          if (hashData(b) !== hashData(lama)) { Sesi.terapkanBoot(b); Shell.badge(); Shell.gambarMenu(); }
        }).catch(er => { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
        return;
      }
      Data.pulihkanSesi();
      API.panggil('auth.boot', {}).then(b => { selesaiBoot(b); Router.tampilkan(); }).catch(er => { if (er.code !== 'AUTH_REQUIRED') { Sesi.hapus(); } Router.tampilkan(); });
      return;
    }
    Router.tampilkan();
  }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { }); });
  }
  mulai();
})();
