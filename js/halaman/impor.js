/* impor.js — Impor & Ekspor barang lewat berkas CSV */
Router.daftar('impor', {
  judul: 'Impor & Ekspor', menu: 'impor', kerangka: 'kartu', staf: true,
  render(ctx) {
    const st = { baris: null, berkas: '' };
    const wajib = c => c.wajib ? '<b>Wajib</b>' : '<span class="mut">Opsional</span>';
    const kolom = CSV.KOLOM.map(c => '<tr><td>' + esc(c.h) + '</td><td>' + wajib(c) + '</td><td>' + esc(c.format) + '</td><td class="mono">' + esc(c.contoh || '—') + '</td></tr>').join('');
    ctx.el.innerHTML =
      '<div class="ph"><div><h1>Impor & Ekspor Barang</h1><p class="sub">Tambah banyak barang sekaligus dari berkas CSV, atau unduh data barang untuk cadangan dan pindah ke sistem lain.</p></div></div>' +
      '<div class="card m-b"><div class="card-h"><b>1. Unduh template</b></div><div class="card-b gp">' +
        '<p>Isi template di Excel atau Google Sheets, lalu simpan sebagai <b>CSV</b> (Excel Indonesia memakai pemisah titik koma <b>;</b>; keduanya dibaca). File .xlsx belum bisa dibaca langsung.</p>' +
        '<ul class="mut" style="margin:8px 0 14px 18px;line-height:1.6">' +
          '<li>Satu baris = satu unit. Baris dengan isian sama dan NUP berurutan digabung menjadi satu data barang (mis. NUP 0001–0300 kursi aula).</li>' +
          '<li>Sebelum mengetik, ubah kolom <b>Kode Universitas, Kode Unit Kerja, Tahun Perolehan, Kode Barang</b>, dan <b>NUP</b> menjadi format <b>Text</b> agar angka nol di depan tidak hilang.</li>' +
          '<li><b>Nomor Ruangan, Kategori, Unit Kerja</b> harus persis sama dengan isian di Pengaturan Master.</li>' +
          '<li>Baris contoh di template boleh dihapus. Kolom yang tidak ada di daftar di bawah diabaikan.</li>' +
        '</ul>' +
        '<div class="tw"><table class="t"><thead><tr><th>Kolom</th><th>Keterangan</th><th>Format</th><th>Contoh</th></tr></thead><tbody>' + kolom + '</tbody></table></div>' +
        '<div class="aksi" style="margin-top:14px"><button class="btn btn-p" type="button" id="imTpl">' + I('download') + 'Unduh template CSV</button></div>' +
      '</div></div>' +
      '<div class="card m-b"><div class="card-h"><b>2. Unggah dan impor</b></div><div class="card-b gp">' +
        '<input type="file" id="imBerkas" accept=".csv,text/csv" aria-label="Pilih berkas CSV">' +
        '<div id="imPra" style="margin-top:12px"></div>' +
        '<div id="imGalat" style="margin-top:12px"></div>' +
        '<div class="aksi" style="margin-top:14px"><button class="btn btn-p" type="button" id="imJalan" disabled>' + I('upload') + 'Impor data</button></div>' +
      '</div></div>' +
      '<div class="card"><div class="card-h"><b>3. Ekspor data barang</b></div><div class="card-b gp">' +
        '<p>Unduh seluruh data barang dalam format yang sama dengan template, satu baris per unit. Kolom terakhir (Kode Aset) hanya informasi dan tidak dibaca saat impor. Mengimpor ulang ke sistem yang sama akan ditolak karena NUP sudah ada.</p>' +
        '<div class="aksi" style="margin-top:14px"><button class="btn" type="button" id="imEkspor">' + I('download') + 'Unduh data barang (CSV)</button></div>' +
      '</div></div>';

    const pra = $('#imPra', ctx.el), galat = $('#imGalat', ctx.el), jalan = $('#imJalan', ctx.el);
    const tampilGalat = (judul, daftar) => {
      galat.innerHTML = '<div class="card-b" role="alert" style="border:1px solid #dc2626;border-radius:10px;padding:12px 14px;color:#b91c1c"><b>' + esc(judul) + '</b>' + (daftar.length ? '<ul style="margin:8px 0 0 18px;line-height:1.6">' +
        daftar.slice(0, 60).map(x => '<li>' + esc(x) + '</li>').join('') + (daftar.length > 60 ? '<li>… dan ' + (daftar.length - 60) + ' lainnya</li>' : '') + '</ul>' : '') + '</div>';
    };
    const tampilPra = () => {
      if (!st.baris) { pra.innerHTML = ''; jalan.disabled = true; return; }
      const b = st.baris, lihat = b.slice(0, 10);
      pra.innerHTML = '<p><b>' + angka(b.length) + '</b> baris terbaca dari <span class="mono">' + esc(st.berkas) + '</span>. Pratinjau ' + lihat.length + ' baris pertama:</p>' +
        '<div class="tw"><table class="t"><thead><tr><th>Baris</th><th>Kode Unit</th><th>Tahun</th><th>Kode Barang</th><th>Ruangan</th><th>NUP</th><th>Nama Barang</th></tr></thead><tbody>' +
        lihat.map(r => '<tr><td class="mono">' + r.no + '</td><td class="mono">' + esc(r.kode_unit) + '</td><td>' + esc(r.tahun) + '</td><td class="mono">' + esc(r.kode_barang) + '</td><td>' + esc(r.lokasi) + '</td><td class="mono">' + esc(r.nup) + '</td><td>' + esc(r.nama) + '</td></tr>').join('') +
        '</tbody></table></div>';
      jalan.disabled = false;
    };

    $('#imTpl', ctx.el).onclick = () => unduh(new Blob([CSV.template()], { type: 'text/csv;charset=utf-8' }), 'template-impor-barang.csv');
    $('#imBerkas', ctx.el).onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      st.baris = null; st.berkas = f ? f.name : ''; galat.innerHTML = ''; tampilPra();
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) { tampilGalat('Berkas terlalu besar (maks. 2 MB).', []); return; }
      const hasil = CSV.urai(await f.text());
      if (hasil.galat.length) { tampilGalat('Berkas belum bisa dibaca:', hasil.galat); return; }
      if (!hasil.baris.length) { tampilGalat('Tidak ada baris data di berkas.', []); return; }
      st.baris = hasil.baris; tampilPra();
    };
    jalan.onclick = async () => {
      if (!st.baris) return;
      jalan.disabled = true; jalan.innerHTML = I('upload') + 'Mengimpor…';
      try {
        const d = await T('barang.impor', { baris: st.baris });
        Ui.toast(angka(d.barang) + ' data barang (' + angka(d.unit) + ' unit) berhasil diimpor.');
        st.baris = null; st.berkas = ''; $('#imBerkas', ctx.el).value = ''; galat.innerHTML = ''; tampilPra();
      } catch (e) {
        tampilGalat(e.message || 'Impor gagal.', e.fields ? Object.keys(e.fields).map(k => k + ': ' + e.fields[k]) : []);
        jalan.disabled = false;
      } finally {
        jalan.innerHTML = I('upload') + 'Impor data';
        jalan.disabled = !st.baris;
      }
    };
    $('#imEkspor', ctx.el).onclick = async () => {
      try {
        const r = await Q('barang.list', {});
        const univ = (typeof CETAK !== 'undefined' && CETAK.tpl().univ) || '24';
        const tgl = new Date().toISOString().slice(0, 10);
        unduh(new Blob([CSV.ekspor(r.items, univ)], { type: 'text/csv;charset=utf-8' }), 'ekspor-barang-' + tgl + '.csv');
      } catch (e) { Ui.toast(e.message || 'Ekspor gagal.', 'bad'); }
    };
  }
});
