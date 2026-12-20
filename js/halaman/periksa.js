/* Pemeriksaan Fisik — daftar sesi + sesi pemindaian QR (hasil dicatat tiap pindai) */
const HASIL_UI = { Cocok: ['check-circle', 'ok-bg', 'ok-tx'], Selisih: ['alert', 'warn-bg', 'warn-tx'], 'Tidak Ditemukan': ['x-circle', 'bad-bg', 'bad-tx'], Belum: ['clock', 'mute-bg', 'mute-tx'] };
Router.daftar('periksa', {
  judul: 'Pemeriksaan Fisik', menu: 'periksa', kerangka: 'kartu', staf: true,
  muat() { return [['periksa.list', {}]]; },
  render(ctx) {
    return Q('periksa.list', {}).then(r => {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="ph"><div><h1>Pemeriksaan Fisik</h1><p class="sub">Cocokkan barang di lapangan dengan data sistem menggunakan pemindaian QR.</p></div><div class="aksi"><button class="btn btn-p" id="baru">' + I('plus') + 'Mulai Sesi Baru</button></div></div>' +
        '<div class="card">' + (r.items.length ? r.items.map(s => { const p = s.total ? Math.round(s.diperiksa / s.total * 100) : 0; return '<div class="sesi"><div class="t"><b>' + esc(s.nama) + '</b> ' + (s.status === 'Berjalan' ? pill('Aktif', 'dipinjam') : pill('Selesai', 'tersedia')) + '<small>' + esc(s.lingkup) + ' · ' + esc(tglWaktu(s.tgl_mulai)) + ' · oleh ' + esc(s.dibuat_oleh) + '</small></div><div style="flex:1 1 180px;min-width:150px"><div class="prog"><i style="width:' + p + '%"></i></div><small class="mut">' + s.diperiksa + ' / ' + s.total + ' diperiksa · ' + s.cocok + ' cocok · ' + s.selisih + ' selisih · ' + s.tidak + ' hilang</small></div><div class="gap8"><a class="btn sm' + (s.status === 'Berjalan' ? ' btn-p' : '') + '" href="#/periksa/' + s.id + '">' + (s.status === 'Berjalan' ? 'Lanjutkan' : 'Lihat') + '</a>' + (s.status === 'Selesai' ? '<a class="btn sm" href="#/laporan?jenis=pemeriksaan&sesi=' + s.id + '">Laporan</a>' : '') + '</div></div>'; }).join('') : Ui.kosong('check-list', 'Belum ada sesi pemeriksaan', 'Mulai sesi baru untuk memeriksa barang per lokasi atau kategori.')) + '</div>';
      $('#baru', ctx.el).onclick = () => {
        const m = Sesi.master(), d = new Date(Date.now() + 7 * 3600e3);
        Ui.modal({ judul: 'Mulai Sesi Pemeriksaan', isi: '<div class="fe" hidden></div><div class="gp">' + Ui.fld('nama', 'Nama sesi', '<input class="inp" id="f_nama" maxlength="100" value="Pemeriksaan ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + '">', { wajib: 1 }) +
          Ui.fld('lokasi', 'Lokasi', '<select class="sel" id="f_lokasi">' + Ui.opsi(m.lokasi, '', 'Semua lokasi') + '</select>') + Ui.fld('kategori', 'Kategori', '<select class="sel" id="f_kategori">' + Ui.opsi(m.kategori, '', 'Semua kategori') + '</select>') + '</div>',
          tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Mulai', kelas: 'btn-p', aksi: (e, mm) => T('periksa.mulai', { nama: $('#f_nama', mm.el).value, lokasi: $('#f_lokasi', mm.el).value, kategori: $('#f_kategori', mm.el).value }, { sesudah: [['periksa.list', {}], ['periksa.detail', { id: '$id' }]] }).then(x => { location.hash = '#/periksa/' + x.id; return true; }, er => { Ui.galat(mm.el, er); return false; }) }] });
      };
    });
  }
});
Router.daftar('periksa-sesi', {
  judul: 'Sesi Pemeriksaan', menu: 'periksa', kerangka: 'kartu', staf: true, formulir: true,
  muat(a) { return a.id ? [['periksa.detail', { id: a.id }]] : []; },
  render(ctx) {
    const id = ctx.args.id;
    return Q('periksa.detail', { id }).then(d0 => {
      if (ctx.basi()) return;
      const d = JSON.parse(JSON.stringify(d0)), s = d.sesi, aktif = s.status === 'Berjalan'; let kontrol = null, rantai = Promise.resolve(), tab = 'hasil';
      ctx.el.innerHTML = '<div class="rem"><a href="#/periksa">Pemeriksaan</a>' + I('chev-r', 'sm') + '<span>' + esc(s.nama) + '</span></div><div class="ph"><div><div class="gap8"><h1>' + esc(s.nama) + '</h1>' + (aktif ? pill('Aktif', 'dipinjam') : pill('Selesai', 'tersedia')) + '</div><p class="sub">' + esc(s.lingkup) + ' · mulai ' + esc(tglWaktu(s.tgl_mulai)) + '</p></div>' + (!aktif ? '<div class="aksi"><a class="btn" href="#/laporan?jenis=pemeriksaan&sesi=' + id + '">' + I('chart') + 'Laporan</a></div>' : '') + '</div>' +
        '<div class="card m-b"><div class="card-b"><div class="gap8" style="justify-content:space-between;margin-bottom:8px"><b id="progTx"></b></div><div class="prog"><i id="progBar"></i></div></div></div>' +
        (aktif ? '<div class="card m-b"><div class="card-b gp"><button class="btn btn-p" id="mulaiScan" style="height:48px;font-size:15px">' + I('camera') + 'Mulai Pemindaian</button><div class="cam" id="cam" hidden></div><form class="gap8" id="fm" style="flex-wrap:nowrap"><input class="inp" id="kode" placeholder="Atau ketik kode aset manual" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" type="submit">Catat</button></form></div></div>' : '') +
        '<div class="card"><div class="tabs"><button type="button" data-tab="hasil" class="on" id="tHasil"></button><button type="button" data-tab="belum" id="tBelum"></button></div><div id="daftar"></div></div>' +
        '<div class="stk"><div class="cnt" id="cnt"></div>' + (aktif ? '<button class="btn btn-p" id="selesai">Selesaikan Sesi</button>' : '') + '</div>';
      const rekap = () => { const r = { total: d.items.filter(i => !i.luar).length, cocok: 0, selisih: 0, tidak: 0, belum: 0 }; d.items.forEach(i => { if (i.hasil === 'Cocok') r.cocok++; else if (i.hasil === 'Selisih') r.selisih++; else if (i.hasil === 'Tidak Ditemukan') r.tidak++; else r.belum++; }); return r; };
      const baris = i => { const u = HASIL_UI[i.hasil] || HASIL_UI.Belum; return '<div class="hs"><div class="ic" style="background:var(--' + u[1] + ');color:var(--' + u[2] + ')">' + I(u[0]) + '</div><div class="t"><b>' + esc(i.nama) + (i.luar ? ' <span class="mut">(di luar lingkup)</span>' : '') + '</b><small><span class="mono">' + esc(i.kode) + '</span> · ' + esc(i.lokasi) + (i.catatan ? ' · ' + esc(i.catatan) : '') + '</small></div>' + (i.proses ? '<span class="mut">memeriksa…</span>' : pill(i.hasil === 'Belum' ? 'Belum' : i.hasil, slug(i.hasil))) + (aktif && i.hasil === 'Belum' && !i.proses ? '<button class="btn sm" data-cocok="' + esc(i.barang_id) + '">Cocok</button>' : '') + '</div>'; };
      function gambar() {
        const r = rekap(), sudah = r.cocok + r.selisih + r.tidak, p = r.total ? Math.min(100, Math.round(sudah / r.total * 100)) : 0;
        $('#progTx', ctx.el).textContent = sudah + ' dari ' + r.total + ' aset diperiksa'; $('#progBar', ctx.el).style.width = p + '%';
        $('#tHasil', ctx.el).textContent = 'Hasil Pemindaian (' + sudah + ')'; $('#tBelum', ctx.el).textContent = 'Belum diperiksa (' + r.belum + ')';
        $('#cnt', ctx.el).innerHTML = '<span class="p-cocok">' + I('check', 'sm') + r.cocok + '</span><span class="p-selisih">' + I('alert', 'sm') + r.selisih + '</span><span class="p-tidak-ditemukan">' + I('x', 'sm') + r.tidak + '</span>';
        const dis = d.items.filter(i => tab === 'hasil' ? i.hasil !== 'Belum' : i.hasil === 'Belum').sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));
        $('#daftar', ctx.el).innerHTML = dis.length ? dis.slice(0, 200).map(baris).join('') : Ui.kosong(tab === 'hasil' ? 'scan' : 'check-circle', tab === 'hasil' ? 'Belum ada barang yang dipindai' : 'Semua barang sudah diperiksa');
      }
      gambar();
      function catat(payload, optimis) {
        const item = optimis;
        if (item) { item.proses = true; gambar(); }
        rantai = rantai.then(() => T('periksa.catat', Object.assign({ sesi_id: id }, payload))).then(r => {
          let it = d.items.find(i => i.kode === r.item.kode); const tanda = tglWaktu(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' '));
          if (!it) { it = { barang_id: '', kode: r.item.kode, nama: r.item.nama, lokasi: r.item.lokasi, luar: true }; d.items.push(it); }
          Object.assign(it, { hasil: r.hasil, catatan: r.catatan, proses: false, waktu: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ') }); gambar();
          if (r.hasil === 'Selisih') Ui.toast(r.item.nama + ': selisih lokasi', 'info'); else Ui.toast(r.item.nama + ' — cocok' + (r.ulang ? ' (dipindai ulang)' : ''));
        }, er => { if (item) { item.proses = false; gambar(); } if (er.code !== 'AUTH_REQUIRED') Ui.toast(er.message, 'bad'); });
        return rantai;
      }
      const saatKode = t => { const kode = parseKode(t); if (!kode) return; const it = d.items.find(i => i.kode.toUpperCase() === kode); catat({ kode }, it && !it.proses ? it : null); };
      if (aktif) {
        $('#mulaiScan', ctx.el).onclick = e => {
          const cam = $('#cam', ctx.el), btn = e.currentTarget;
          if (kontrol) { kontrol.stop(); kontrol = null; cam.hidden = true; btn.innerHTML = I('camera') + 'Mulai Pemindaian'; return; }
          cam.hidden = false; btn.innerHTML = I('x') + 'Hentikan Pemindaian'; kontrol = Scanner.tampil(cam, saatKode);
        };
        $('#fm', ctx.el).onsubmit = e => { e.preventDefault(); const i = $('#kode', ctx.el); saatKode(i.value); i.value = ''; i.focus(); };
        ctx.on('click', '[data-cocok]', (e, t) => { const it = d.items.find(i => i.barang_id === t.dataset.cocok); if (it) catat({ barang_id: it.barang_id, hasil: 'Cocok' }, it); });
        $('#selesai', ctx.el).onclick = async e => {
          const r = rekap(), btn = e.currentTarget;
          if (!await Ui.konfirmasi({ judul: 'Selesaikan sesi?', pesan: r.belum ? r.belum + ' barang yang belum dipindai akan dicatat sebagai "Tidak Ditemukan". Sesi tidak dapat dibuka kembali.' : 'Semua barang sudah diperiksa. Sesi akan ditutup.', ya: 'Selesaikan' })) return;
          await rantai; Ui.jalankan(btn, async () => { if (kontrol) { kontrol.stop(); kontrol = null; } await T('periksa.selesai', { id }, { sesudah: [['periksa.list', {}], ['periksa.detail', { id }]] }); Ui.toast('Sesi pemeriksaan selesai.'); Router.muatUlang(); });
        };
      }
      ctx.on('click', '[data-tab]', (e, t) => { tab = t.dataset.tab; $$('.tabs button', ctx.el).forEach(b => b.classList.toggle('on', b === t)); gambar(); });
      const lepas = () => { if (kontrol) { kontrol.stop(); kontrol = null; } window.removeEventListener('hashchange', lepas); }; window.addEventListener('hashchange', lepas);
    });
  }
});
