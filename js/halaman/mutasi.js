/* Mutasi Barang — daftar + pencatatan perpindahan lokasi / unit / penanggung jawab */
const Mutasi = {
  sesudah: () => [['mutasi.list', {}], ['barang.list', {}]],
  form(barang) {
    const m = Sesi.master(), hariIni_ = hariIni();
    const md = Ui.modal({ judul: 'Catat Mutasi Barang', isi: '<div class="fe" hidden></div><div class="gp">' + Ui.fld('barang_id', 'Barang', '<div id="pb"></div>', { wajib: 1 }) +
      '<div class="fg">' + Ui.fld('tujuan_lokasi', 'Lokasi tujuan', '<select class="sel" id="f_tl">' + Ui.opsi(m.lokasi, barang ? barang.lokasi : '', 'Pilih lokasi') + '</select>', { wajib: 1 }) + Ui.fld('tujuan_unit', 'Unit kerja tujuan', '<select class="sel" id="f_tu">' + Ui.opsi(m.unit, barang ? barang.unit : '', 'Pilih unit') + '</select>') + '</div>' +
      '<div class="fg">' + Ui.fld('tujuan_pj', 'Penanggung jawab baru', '<input class="inp" id="f_tp" maxlength="100" value="' + esc(barang && barang.penanggung_jawab) + '">') + Ui.fld('tanggal', 'Tanggal mutasi', '<input class="inp" id="f_tg" type="date" value="' + hariIni_ + '">', { wajib: 1 }) + '</div>' +
      Ui.fld('alasan', 'Alasan mutasi', '<textarea class="tx" id="f_alasan" maxlength="300" placeholder="Mis. Kebutuhan staf baru akuntansi"></textarea>', { wajib: 1 }) + '</div>',
      tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Simpan mutasi', kelas: 'btn-p', aksi: (e, mm) => {
        const b = pb.nilai(), v = id => $(id, mm.el).value.trim();
        if (!b) { Ui.galat(mm.el, { fields: { barang_id: 'Pilih barang yang dimutasi.' } }); return false; }
        return T('mutasi.catat', { barang_id: b.id, tujuan_lokasi: v('#f_tl'), tujuan_unit: v('#f_tu'), tujuan_pj: v('#f_tp'), tanggal: v('#f_tg'), alasan: v('#f_alasan') }, { sesudah: Mutasi.sesudah() })
          .then(() => { Ui.toast('Mutasi berhasil dicatat'); if (/^#\/(mutasi|barang)/.test(location.hash)) Router.muatUlang(); return true; }, er => { Ui.galat(mm.el, er); return false; });
      } }] });
    const pb = Ui.pilihBarang($('#pb', md.el), { awal: barang, awalId: barang && barang.id, tetap: !!barang, saring: b => b.status !== 'Dipinjam' && b.status !== 'Hilang', saatPilih: b => { $('#f_tl', md.el).value = b.lokasi; $('#f_tu', md.el).value = b.unit || ''; $('#f_tp', md.el).value = b.penanggung_jawab || ''; } });
  }
};
Router.daftar('mutasi', {
  judul: 'Mutasi Barang', menu: 'mutasi', kerangka: 'tabel', cari: 'Cari nama barang, kode, asal, atau tujuan…', staf: true,
  muat() { return [['mutasi.list', {}]]; },
  render(ctx) {
    return Q('mutasi.list', {}).then(r => {
      if (ctx.basi()) return;
      const items = r.items, st = HST.mutasi = Object.assign({ cari: '', tanggal: '', hal: 1 }, HST.mutasi || {});
      ctx.el.innerHTML = '<div class="ph"><div><h1>Mutasi Barang</h1><p class="sub">Kelola dan pantau perpindahan aset antar unit atau ruangan di lingkungan BPU.</p></div><div class="aksi"><button class="btn btn-p" id="baru">' + I('plus') + 'Catat Mutasi</button></div></div>' +
        '<div class="tool sendiri"><div class="cari">' + I('search') + '<input id="q" type="search" placeholder="Cari nama barang, kode, asal, atau tujuan…" value="' + esc(st.cari) + '"></div><input class="inp" id="tg" type="date" style="width:auto" value="' + esc(st.tanggal) + '" aria-label="Tanggal"><button class="btn" id="reset">' + I('filter-x') + 'Reset</button></div>' +
        '<div class="card"><div id="tb"></div><div class="tf" id="tf"></div></div>';
      const tb = $('#tb', ctx.el), tf = $('#tf', ctx.el);
      function gambar() {
        const q = st.cari.trim().toLowerCase(), hasil = items.filter(x => (!st.tanggal || x.tanggal === st.tanggal) && (!q || [x.nama_barang, x.kode, x.asal_lokasi, x.tujuan_lokasi, x.alasan, x.nomor].join(' ').toLowerCase().includes(q)));
        const n = Math.max(1, Math.ceil(hasil.length / PER_HAL)); if (st.hal > n) st.hal = n; const mulai = (st.hal - 1) * PER_HAL, hal = hasil.slice(mulai, mulai + PER_HAL);
        if (!hasil.length) { tb.innerHTML = Ui.kosong('swap', 'Belum ada data mutasi'); tf.innerHTML = ''; return; }
        const unit = (a, b) => a !== b ? '<div class="mut" style="font-size:12px">' + esc(b || '—') + '</div>' : '';
        tb.innerHTML = '<div class="tw t-desk"><table class="t"><thead><tr><th>Barang</th><th>Asal</th><th>Tujuan</th><th>Tanggal</th><th>Alasan</th><th>Petugas</th></tr></thead><tbody>' +
          hal.map(x => '<tr><td><a class="nm" href="#/barang/' + esc(x.barang_id) + '">' + esc(x.nama_barang) + '</a><div class="kd">' + esc(x.kode) + ' · ' + esc(x.nomor) + '</div></td><td>' + esc(x.asal_lokasi) + unit(x.asal_unit, x.asal_unit) + '</td><td>' + esc(x.tujuan_lokasi) + (x.tujuan_unit !== x.asal_unit ? '<div class="mut" style="font-size:12px">' + esc(x.tujuan_unit) + '</div>' : '') + '</td><td>' + esc(tgl(x.tanggal)) + '</td><td>' + esc(x.alasan) + '</td><td>' + esc(x.petugas) + '</td></tr>').join('') + '</tbody></table></div>' +
          '<div class="kartu-list">' + hal.map(x => '<a class="kl" href="#/barang/' + esc(x.barang_id) + '"><div class="b1"><div><b>' + esc(x.nama_barang) + '</b><div class="mono mut">' + esc(x.kode) + '</div></div><span class="mut">' + esc(tgl(x.tanggal)) + '</span></div><div class="b2"><span>' + esc(x.asal_lokasi) + ' → ' + esc(x.tujuan_lokasi) + '</span></div><div class="b2">' + esc(x.alasan) + ' · ' + esc(x.petugas) + '</div></a>').join('') + '</div>';
        tf.innerHTML = '<span>Menampilkan ' + hal.length + ' dari ' + hasil.length + ' data mutasi</span><div class="pg">' + Ui.pager(st.hal, hasil.length, PER_HAL) + '</div>';
      }
      gambar();
      $('#q', ctx.el).addEventListener('input', debounce(e => { st.cari = e.target.value; st.hal = 1; gambar(); }, 120));
      Shell.cariLangsung = v => { st.cari = v; const q = $('#q', ctx.el); if (q) q.value = v; st.hal = 1; gambar(); };
      $('#tg', ctx.el).onchange = e => { st.tanggal = e.target.value; st.hal = 1; gambar(); };
      $('#reset', ctx.el).onclick = () => { st.cari = ''; st.tanggal = ''; st.hal = 1; $('#q', ctx.el).value = ''; $('#tg', ctx.el).value = ''; gambar(); };
      ctx.on('click', '[data-hal]', (e, t) => { st.hal = +t.dataset.hal; gambar(); });
      $('#baru', ctx.el).onclick = () => Mutasi.form();
    });
  }
});
