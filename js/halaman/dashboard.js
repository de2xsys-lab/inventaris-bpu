/* Dashboard — 4 KPI, aktivitas terbaru, perlu tindakan, jatuh tempo, sebaran kondisi/kategori */
const JENIS_AKT = { pinjam: ['loan', 'info'], mutasi: ['swap', 'pri'], pelihara: ['wrench', 'warn'], barang: ['box', 'pri'], periksa: ['check-list', 'ok'], pengguna: ['users', 'mute'], sistem: ['sliders', 'mute'] };
const BADGE_AKSI = { Dipinjam: 'dipinjam', Kembali: 'tersedia', Mutasi: 'menunggu', Rusak: 'rusak-ringan', Baru: 'tersedia', Ubah: 'mute', Hapus: 'rusak-berat', Diajukan: 'menunggu', Disetujui: 'dipinjam', Ditolak: 'rusak-berat', Batal: 'mute', Mulai: 'dipinjam', Selesai: 'tersedia', Diperbaiki: 'dipinjam', Dilaporkan: 'menunggu' };
Router.daftar('dashboard', {
  judul: 'Dashboard', menu: 'dashboard', kerangka: 'dash', cari: 'Cari aset, kode barang, atau peminjam…',
  muat() { return [['dash.data', {}]]; },
  render(ctx) {
    return Q('dash.data', {}).then(d => {
      if (ctx.basi()) return;
      const staf = Sesi.staf(), k = d.kpi;
      const kartu = (ikon, kls, label, nilai, tag, tagKls) => '<div class="card kpi"><div class="r"><div class="ik ' + kls + '">' + I(ikon, 'lg') + '</div>' + (tag ? '<span class="pill ' + (tagKls || 'p-mute') + '">' + esc(tag) + '</span>' : '') + '</div><div class="v">' + nilai + '</div><div class="k">' + label + '</div></div>';
      let h = '<div class="ph"><div><h1>Dashboard Ringkasan</h1><p class="sub">Pantau status aset kantor, peminjaman aktif, dan aktivitas inventaris terkini.</p></div><div class="aksi"><a class="btn" href="#/scan">' + I('scan') + 'Scan QR</a>' + (staf ? '<a class="btn btn-p" href="#/barang/baru">' + I('plus') + 'Tambah Barang</a>' : '') + '</div></div>';
      h += '<div class="kpis">' + kartu('box', 'ik-pri', 'Total Unit Barang', angka(k.total), k.jenis && k.jenis !== k.total ? angka(k.jenis) + ' jenis' : '', 'p-mute') +
        (staf && k.nilai != null ? kartu('money', 'ik-ok', 'Total Nilai Aset', rpSingkat(k.nilai), '', '') : '') +
        kartu('alert', 'ik-bad', 'Barang Rusak', angka(k.rusak), k.rusak ? 'Perlu Tindakan' : '', 'p-menunggu') +
        kartu('loan', 'ik-info', 'Barang Dipinjam', angka(k.dipinjam), k.dipinjam ? k.dipinjam + ' Aktif' : '', 'p-dipinjam') + '</div>';
      h += '<div class="dg"><div class="gp">';
      if (staf) {
        h += '<div class="card"><div class="card-h"><div><h2>Aktivitas Terbaru</h2><p>Riwayat peminjaman, pengembalian, mutasi, dan pemeliharaan</p></div>' + (Sesi.admin() ? '<a href="#/log" class="kuat">Lihat Semua</a>' : '') + '</div>' +
          (d.aktivitas.length ? d.aktivitas.map(a => { const j = JENIS_AKT[a.jenis] || ['box', 'pri'], bk = BADGE_AKSI[a.aksi] || 'mute'; return '<div class="akt"><div class="ik ik-' + j[1] + '">' + I(j[0]) + '</div><div class="t"><b>' + esc(a.ringkasan) + '</b><small>Oleh ' + esc(a.nama) + '</small></div><div class="gap8"><span class="pill p-' + bk + '">' + esc(a.aksi) + '</span><span class="w">' + esc(relatif(a.waktu)) + '</span></div></div>'; }).join('') : Ui.kosong('history', 'Belum ada aktivitas')) + '</div>';
      } else {
        h += '<div class="card"><div class="card-h"><div><h2>Peminjaman Saya</h2><p>Barang yang sedang Anda pinjam</p></div><a href="#/pinjam" class="kuat">Lihat Semua</a></div>' +
          (d.jatuhTempo.length ? d.jatuhTempo.map(r => '<div class="akt"><div class="ik ik-info">' + I('loan') + '</div><div class="t"><b>' + esc(r.nama_barang) + '</b><small>' + esc(r.kode) + ' · kembali ' + esc(tgl(r.rencana_kembali)) + '</small></div>' + (r.terlambat ? '<span class="pill p-rusak-berat">Terlambat</span>' : '<span class="pill p-menunggu">Segera</span>') + '</div>').join('') : Ui.kosong('loan', 'Tidak ada peminjaman jatuh tempo', 'Ajukan peminjaman dari menu Data Barang.')) + '</div>';
      }
      const maks = Math.max.apply(null, d.perKategori.map(x => x.jumlah).concat([1]));
      h += '<div class="card"><div class="card-h"><h2>Barang per Kategori</h2></div><div class="bar-r">' + (d.perKategori.map(x => '<div style="margin:6px 0 12px"><div class="row"><span>' + esc(x.nama) + '</span><b>' + angka(x.jumlah) + '</b></div><div class="tr"><i style="width:' + Math.max(3, Math.round(x.jumlah / maks * 100)) + '%"></i></div></div>').join('') || Ui.kosong('box', 'Belum ada data')) + '</div></div>';
      h += '</div><div class="gp">';
      if (staf) h += '<div class="card"><div class="card-h"><h2>Perlu Tindakan</h2></div><div class="lst">' +
        '<a class="it" href="#/pinjam?status=Diajukan" style="color:inherit"><span>Pengajuan peminjaman<small>Menunggu persetujuan</small></span><span class="pill ' + (d.menunggu.pinjam ? 'p-menunggu' : 'p-mute') + '">' + d.menunggu.pinjam + '</span></a>' +
        '<a class="it" href="#/pelihara" style="color:inherit"><span>Laporan kerusakan<small>Belum ditangani</small></span><span class="pill ' + (d.menunggu.pelihara ? 'p-rusak-berat' : 'p-mute') + '">' + d.menunggu.pelihara + '</span></a></div></div>';
      if (staf) h += '<div class="card"><div class="card-h"><h2>Jatuh Tempo</h2><p>≤ 3 hari</p></div><div class="lst">' + (d.jatuhTempo.length ? d.jatuhTempo.map(r => '<div class="it"><span>' + esc(r.nama_barang) + '<small>' + esc(r.peminjam_nama) + ' · ' + esc(tgl(r.rencana_kembali)) + '</small></span>' + (r.terlambat ? '<span class="pill p-rusak-berat">Terlambat</span>' : '<span class="pill p-menunggu">Segera</span>') + '</div>').join('') : '<div class="it mut">Tidak ada peminjaman jatuh tempo.</div>') + '</div></div>';
      h += '<div class="card"><div class="card-h"><h2>Kondisi Barang</h2></div><div class="lst">' + d.perKondisi.map(x => '<div class="it"><span>' + pillKondisi(x.nama) + '</span><b>' + angka(x.jumlah) + '</b></div>').join('') + '</div></div>';
      h += '</div></div>';
      ctx.el.innerHTML = h;
    });
  }
});
