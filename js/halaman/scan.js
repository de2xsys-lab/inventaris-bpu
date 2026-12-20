/* Pemindai QR — BarcodeDetector bila ada, jsQR (dimuat saat dibutuhkan) bila tidak. Selalu tersedia input kode manual. */
function parseKode(teks) {
  const t = String(teks || '').trim(); const m = t.match(/[A-Za-z0-9]{2,}(?:-[A-Za-z0-9]+){1,}/);
  return m ? m[0].toUpperCase() : t.toUpperCase().replace(/\s+/g, '');
}
/** Cocokkan isi QR format label: Kode Univ.Unit.Tahun|Kode Barang|R:Ruang|NUP:0001|Nama → barang (null jika tidak cocok). */
function cocokQr(teks, items) {
  const bag = String(teks || '').split('|'); if (bag.length < 4) return null;
  // Format dengan Kode Aset di depan: BPU-ELK-0001|24.010.2025|...
  if (bag.length >= 6 && /-/.test(bag[0]) && bag[0].indexOf('.') < 0) {
    const kode = bag.shift().trim().toUpperCase();
    const b = items.find(x => String(x.kode || '').toUpperCase() === kode);
    return b || null;
  }
  const uy = bag[0].trim().split('.'); if (uy.length !== 3) return null;
  const mNup = /^NUP:(\d+)$/i.exec(bag[3].trim()); if (!mNup) return null;
  const kb = bag[1].trim(), nup = parseInt(mNup[1], 10), nama = (bag[4] || '').trim();
  const kandidat = items.filter(b => String(b.kode_unit || '') === uy[1] && String(b.tahun || '') === uy[2] && String(b.kode_barang || '') === kb && nup >= b.nup_awal && nup <= b.nup_awal + b.jumlah - 1);
  if (kandidat.length > 1) { const sama = kandidat.filter(b => b.nama === nama); if (sama.length) return sama[0]; }
  return kandidat[0] || null;
}
function bip() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(a.destination); o.start(); setTimeout(() => { o.stop(); a.close(); }, 90); } catch (e) { } try { navigator.vibrate && navigator.vibrate(50); } catch (e) { } }
const Scanner = {
  /** mulai(wadah, saatKode) → Promise<{stop, torch}> ; menolak bila kamera tidak dapat dipakai */
  async mulai(wadah, saatKode) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Peramban ini tidak mendukung akses kamera (perlu HTTPS).');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
    const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.muted = true; v.autoplay = true; v.srcObject = stream; wadah.prepend(v);
    await v.play().catch(() => { });
    let hidup = true, terakhir = '', tAkhir = 0, detektor = null, kanvas = null, ctx2 = null;
    if ('BarcodeDetector' in window) { try { detektor = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detektor = null; } }
    if (!detektor) { await muatSkrip('./js/vendor/jsQR.js?v=1.5.4'); kanvas = document.createElement('canvas'); ctx2 = kanvas.getContext('2d', { willReadFrequently: true }); }
    const lapor = t => { const now = Date.now(); if (t === terakhir && now - tAkhir < 2500) return; terakhir = t; tAkhir = now; bip(); saatKode(t); };
    const loop = async () => {
      if (!hidup) return;
      try {
        if (v.readyState >= 2) {
          if (detektor) { const r = await detektor.detect(v); if (r && r[0]) lapor(r[0].rawValue); }
          else { const s = Math.min(1, 520 / (v.videoWidth || 520)); kanvas.width = Math.round(v.videoWidth * s); kanvas.height = Math.round(v.videoHeight * s); ctx2.drawImage(v, 0, 0, kanvas.width, kanvas.height); const im = ctx2.getImageData(0, 0, kanvas.width, kanvas.height), c = jsQR(im.data, im.width, im.height, { inversionAttempts: 'dontInvert' }); if (c && c.data) lapor(c.data); }
        }
      } catch (e) { }
      setTimeout(() => requestAnimationFrame(loop), 120);
    };
    loop();
    const track = stream.getVideoTracks()[0];
    return {
      stop() { hidup = false; stream.getTracks().forEach(t => t.stop()); v.remove(); },
      bisaSenter: !!(track.getCapabilities && track.getCapabilities().torch),
      async senter(on) { try { await track.applyConstraints({ advanced: [{ torch: !!on }] }); return true; } catch (e) { return false; } }
    };
  },
  /** Tampilan kamera standar (bingkai + tombol senter). Kembalikan kontrol {stop} */
  tampil(wadah, saatKode, saatGalat) {
    wadah.innerHTML = '<div class="kt a"></div><div class="kt b"></div><div class="kt c"></div><div class="kt d"></div><div class="tip">Arahkan kamera ke label QR aset</div><div class="skel" style="position:absolute;inset:0;opacity:.15"></div>';
    let kontrol = null, batal = false;
    Scanner.mulai(wadah, saatKode).then(k => {
      if (batal) { k.stop(); return; } kontrol = k; const s = $('.skel', wadah); if (s) s.remove();
      if (k.bisaSenter) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.style.cssText = 'position:absolute;right:10px;top:10px;z-index:2'; b.innerHTML = I('flash', 'sm') + 'Senter'; let on = false; b.onclick = async () => { on = !on; if (!await k.senter(on)) on = !on; }; wadah.appendChild(b); }
    }).catch(er => { wadah.innerHTML = '<div style="padding:24px;text-align:center">' + I('camera', 'xl') + '<p style="margin-top:8px">' + esc(er && er.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan peramban, atau masukkan kode secara manual.' : (er && er.message) || 'Kamera tidak dapat diakses.') + '</p></div>'; if (saatGalat) saatGalat(er); });
    return { stop() { batal = true; if (kontrol) kontrol.stop(); } };
  }
};
Router.daftar('scan', {
  judul: 'Scan QR', menu: 'scan', kerangka: 'kartu', formulir: true,
  muat() { return [['barang.list', {}]]; },
  render(ctx) {
    ctx.el.innerHTML = '<div class="ph"><div><h1>Scan QR Aset</h1><p class="sub">Arahkan kamera ke label QR untuk membuka detail barang.</p></div></div><div class="card"><div class="card-b gp"><div class="cam" id="cam"></div><form class="gap8" id="fm" style="flex-wrap:nowrap"><input class="inp" id="kode" placeholder="Atau ketik kode aset, mis. BPU-ELK-0001" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn btn-p" type="submit">Buka</button></form></div></div>';
    let kontrol = null;
    const buka = async teks => {
      const t = String(teks || '').trim(); if (!t) return;
      const r = await Q('barang.list', {});
      let b, kode = '';
      if (t.indexOf('|') >= 0) { b = cocokQr(t, r.items); if (!b) { Ui.toast('Label tidak cocok dengan data barang.', 'bad'); return; } }
      else { kode = parseKode(t); b = r.items.find(x => x.kode.toUpperCase() === kode); if (!b) { Ui.toast('Kode "' + kode + '" tidak ditemukan.', 'bad'); return; } }
      if (kontrol) kontrol.stop(); location.hash = '#/barang/' + b.id;
    };
    $('#fm', ctx.el).onsubmit = e => { e.preventDefault(); buka($('#kode', ctx.el).value); };
    ctx.nanti(() => { kontrol = Scanner.tampil($('#cam', ctx.el), buka); });
    const lepas = () => { if (kontrol) kontrol.stop(); window.removeEventListener('hashchange', lepas); }; window.addEventListener('hashchange', lepas);
    return Promise.resolve();
  }
});
