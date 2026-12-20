/* Detail barang — foto + QR, informasi aset, tab riwayat (mutasi / peminjaman / pemeliharaan) */
Router.daftar('barang-detail', {
  judul: 'Detail Barang', menu: 'barang', kerangka: 'kartu',
  muat(a) { return a.id ? [['barang.detail', { id: a.id }]] : []; },
  render(ctx) {
    const id = ctx.args.id;
    return Q('barang.detail', { id }).then(d => {
      if (ctx.basi()) return;
      const b = d.item, staf = Sesi.staf(), st = HST['bd_' + id] = HST['bd_' + id] || { tab: 'mutasi' };
      const kv = (k, v) => '<dl class="kv" style="margin:0"><dt>' + k + '</dt><dd>' + v + '</dd></dl>';
      const kelompok = b.jumlah > 1, bolehPinjam = kelompok ? b.jumlah_tersedia > 0 : b.status === 'Tersedia' && b.kondisi !== 'Rusak Berat' && b.kondisi !== 'Tidak Layak Pakai';
      let h = '<div class="rem"><a href="#/barang">Data Barang</a>' + I('chev-r', 'sm') + '<span class="mono">' + esc(b.kode) + '</span></div>' +
        '<div class="ph"><div class="gap8"><h1>' + esc(b.nama) + '</h1>' + pillStatus(b.status) + '</div><div class="aksi">' +
        (staf ? '<a class="btn" href="#/barang/' + id + '/ubah">' + I('edit') + 'Edit</a><button class="btn" id="aMutasi">' + I('swap') + 'Ajukan Mutasi</button>' : '') +
        (bolehPinjam ? '<button class="btn" id="aPinjam">' + I('loan') + (staf ? 'Catat Peminjaman' : 'Ajukan Pinjam') + '</button>' : '') +
        (staf ? '<button class="btn' + (kelompok ? ' btn-p' : '') + '" id="aNup">' + I('qr') + 'Cetak Label NUP</button>' : '') + (staf ? '<button class="btn btn-d" id="aRusak">' + I('alert') + 'Tandai Rusak</button>' : '') + (Sesi.admin() ? '<button class="btn btn-g" id="aHapus" title="Hapus barang" aria-label="Hapus barang">' + I('trash') + '</button>' : '') + '</div></div>';
      h += '<div class="dt"><div class="card"><div class="foto" id="foto">' + (b.foto_id ? '<img class="fto" alt="Foto ' + esc(b.nama) + '" loading="lazy" referrerpolicy="no-referrer" src="' + fotoUrl(b.foto_id, 800) + '">' : I('image', 'xl')) + '<button type="button" class="qrchip btn sm" id="aQr">' + I('qr', 'sm') + esc(b.kode) + '</button></div>' +
        '<div class="card-h" style="border-top:1px solid var(--garis)"><h2>Informasi Aset</h2></div>' +
        kv('Kode Aset', '<span class="mono">' + esc(b.kode) + '</span>') + kv('Kode Unit & Kode Barang', '<span class="mono">' + esc(b.kode_unit || '—') + '</span> · <span class="mono">' + esc(b.kode_barang || '—') + '</span>') + kv('Jumlah & NUP', '<b>' + angka(b.jumlah) + ' unit</b> · <span class="mono">' + nupTeks(b) + '</span>' + (b.jumlah_rusak ? ' · <span class="mut">' + angka(b.jumlah_rusak) + ' rusak</span>' : '') + (b.jumlah_hilang ? ' · <span class="mut">' + angka(b.jumlah_hilang) + ' hilang</span>' : '')) + (kelompok ? kv('Ketersediaan', '<b>' + angka(b.jumlah_tersedia) + '</b> unit tersedia' + (b.jumlah_dipinjam ? ' · ' + angka(b.jumlah_dipinjam) + ' sedang dipinjam' : '') + (staf && d.pinjamAktifDaftar && d.pinjamAktifDaftar.length ? '<div class="mut" style="font-size:12.5px">' + d.pinjamAktifDaftar.map(x => esc(x.peminjam_nama) + ' (' + angka(x.jumlah) + ' unit, kembali ' + esc(tgl(x.rencana_kembali)) + ')').join('<br>') + '</div>' : '')) : '') + kv('Kategori', esc(b.kategori)) + kv('Merek / Tipe', esc(b.merek) || '—') +
        (staf ? kv('Nomor Seri', b.nomor_seri ? '<span class="mono">' + esc(b.nomor_seri) + '</span>' : '—') : '') +
        kv(staf ? 'Tahun & Nilai' : 'Tahun', esc(b.tahun || '—') + (staf && b.nilai ? ' · ' + esc(rp(b.nilai)) + (kelompok ? ' / unit (total ' + esc(rp(b.nilai * b.jumlah)) + ')' : '') : '')) +
        kv('Lokasi', esc(b.lokasi)) + kv('Unit Kerja', esc(b.unit) || '—') + (staf ? kv('Penanggung Jawab', esc(b.penanggung_jawab) || '—') : '') +
        kv('Kondisi', pillKondisi(b.kondisi)) + kv('Status', pillStatus(b.status) + (d.pinjamAktif ? ' <span class="mut">oleh ' + esc(d.pinjamAktif.peminjam_nama) + ' (kembali ' + esc(tgl(d.pinjamAktif.rencana_kembali)) + ')</span>' : '')) +
        (staf && b.keterangan ? kv('Keterangan', esc(b.keterangan)) : '') + '</div>';
      if (staf) {
        h += '<div class="card"><div class="tabs" id="tabs">' + [['mutasi', 'Riwayat Mutasi', d.mutasi.length], ['pinjam', 'Peminjaman', d.pinjam.length], ['pelihara', 'Pemeliharaan', d.pelihara.length]].map(t => '<button type="button" data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + ' (' + t[2] + ')</button>').join('') + '</div><div id="tabIsi"></div></div>';
      } else h += '<div class="card"><div class="card-b">' + Ui.kosong('info', 'Riwayat barang hanya tersedia untuk petugas', 'Anda dapat mengajukan peminjaman bila barang tersedia.') + '</div></div>';
      h += '</div>'; ctx.el.innerHTML = h;
      const tl = (judul, sub, p) => '<div class="e"><b>' + judul + '</b><small>' + sub + '</small>' + (p ? '<p>' + p + '</p>' : '') + '</div>';
      function isiTab() {
        const w = $('#tabIsi', ctx.el); if (!w) return; let x = '';
        if (st.tab === 'mutasi') x = d.mutasi.map(r => tl(esc(r.asal_lokasi) + ' → ' + esc(r.tujuan_lokasi), esc(tgl(r.tanggal)) + ' · ' + esc(r.nomor) + ' · oleh ' + esc(r.petugas), esc(r.alasan))).join('');
        else if (st.tab === 'pinjam') x = d.pinjam.map(r => tl(esc(r.peminjam_nama) + ' ' + pillStatus(r.status === 'Diajukan' ? 'Menunggu' : r.status), esc(tgl(r.tgl_pinjam)) + ' → ' + esc(tgl(r.tgl_kembali || r.rencana_kembali)), esc(r.keperluan))).join('');
        else x = d.pelihara.map(r => tl(pillKondisi(r.tingkat === 'Ringan' ? 'Rusak Ringan' : 'Rusak Berat') + ' ' + pillStatus(r.status), esc(tgl(r.tgl_lapor)) + ' · dilaporkan ' + esc(r.pelapor), esc(r.deskripsi) + (r.catatan ? '<br><span class="mut">Teknisi: ' + esc(r.catatan) + '</span>' : ''))).join('');
        w.innerHTML = x ? '<div class="tl">' + x + '</div>' : Ui.kosong('history', 'Belum ada riwayat');
      }
      isiTab();
      ctx.on('click', '[data-tab]', (e, t) => { st.tab = t.dataset.tab; $$('#tabs button', ctx.el).forEach(x => x.classList.toggle('on', x === t)); isiTab(); });
      const on = (sel, fn) => { const e = $(sel, ctx.el); if (e) e.onclick = fn; };
      on('#aQr', () => bukaQr(b));
      on('#aNup', () => cetakNup(b));
      on('#aMutasi', () => Mutasi.form(b));
      on('#aPinjam', () => Pinjam.form(b));
      on('#aRusak', () => Pelihara.lapor(b));
      on('#aHapus', async () => {
        if (!await Ui.konfirmasi({ judul: 'Hapus barang?', pesan: 'Barang "' + b.nama + '" (' + b.kode + ') akan dihapus dari daftar. Riwayatnya tetap tersimpan di log. Lanjutkan?', ya: 'Hapus', bahaya: true })) return;
        try { await T('barang.hapus', { id }, { sesudah: [['barang.list', {}]] }); Ui.toast('Barang dihapus.'); location.hash = '#/barang'; } catch (er) { Ui.toast(er.message, 'bad'); }
      });
    });
  }
});
