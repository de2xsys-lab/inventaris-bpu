/* Berita Acara Serah Terima / Pengembalian barang pinjaman — dibuka di jendela baru lalu dicetak (A4 portrait). */
const Ba = {
  tglPanjang(t) { if (!t) return '…………………'; const d = new Date(t.slice(0, 10) + 'T00:00:00'); return isNaN(d) ? esc(t) : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); },
  wa(n) { return n ? '0' + String(n).replace(/^62/, '') : '—'; },
  async cetak(id, jenis) {
    const w = window.open('', '_blank');                       // dibuka sinkron agar tidak diblokir pop-up blocker
    if (!w) { Ui.toast('Izinkan pop-up untuk mencetak Berita Acara.', 'bad'); return; }
    w.document.write('<p style="font:14px Arial;padding:20px">Menyiapkan Berita Acara…</p>');
    try { const d = await T('pinjam.ba', { id, jenis }, { sesudah: [['pinjam.list', {}]] }); w.document.open(); w.document.write(Ba.html(d)); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); Router.muatUlang(); }
    catch (er) { w.close(); Ui.toast(er.message || 'Gagal membuat Berita Acara.', 'bad'); }
  },
  html(d) {
    const kembali = d.jenis === 'kembali', P = d.peminjam, B = d.barang, e = esc;
    const judul = kembali ? 'BERITA ACARA PENGEMBALIAN BARANG PINJAMAN' : 'BERITA ACARA SERAH TERIMA BARANG PINJAMAN';
    const pihak = (no, nama, ket, unit) => '<table class="p"><tr><td>Nama</td><td>: <b>' + (nama ? e(nama) : '…………………………………') + '</b></td></tr><tr><td>Jabatan / Unit</td><td>: ' + (unit ? e(unit) : '…………………………………') + '</td></tr>' + ket + '</table>';
    const kondisiTxt = kembali ? (B.kelompok ? (d.rusak || d.hilang ? d.rusak + ' unit rusak, ' + d.hilang + ' unit hilang, selebihnya baik' : 'Baik seluruhnya') : (B.kondisi || '—')) : (B.kondisi || 'Baik');
    const baris = '<tr><td class="c">1</td><td>' + e(B.kode) + '</td><td>' + e(B.nama) + (B.merek ? '<br><small>' + e(B.merek) + '</small>' : '') + '</td><td>' + e(B.kelompok ? (B.nup || '—') : [B.nup, B.nomor_seri ? 'SN ' + B.nomor_seri : ''].filter(Boolean).join(' · ')) + '</td><td class="c">' + angka(B.jumlah) + ' unit</td><td>' + e(kondisiTxt) + '</td></tr>';
    const pertama = pihak(1, d.petugas, '', 'Petugas Pengelola Inventaris — ' + d.instansi);
    const kedua = pihak(2, P.nama, '<tr><td>No. WhatsApp</td><td>: ' + e(Ba.wa(P.wa)) + '</td></tr>', P.unit);
    const isi = kembali
      ? 'Pihak Kedua telah <b>mengembalikan</b> kepada Pihak Pertama barang inventaris milik ' + e(d.instansi) + ' yang dipinjam pada ' + Ba.tglPanjang(d.tgl_pinjam) + ' (Berita Acara Serah Terima terkait), dengan rincian sebagai berikut:'
      : 'Pihak Pertama telah <b>menyerahkan</b> kepada Pihak Kedua, dan Pihak Kedua menyatakan telah <b>menerima</b>, barang inventaris milik ' + e(d.instansi) + ' untuk dipinjam dengan rincian sebagai berikut:';
    const ketentuan = kembali
      ? '<ol><li>Barang dikembalikan pada ' + Ba.tglPanjang(d.tgl_kembali) + (d.rencana_kembali ? ' (batas pengembalian ' + Ba.tglPanjang(d.rencana_kembali) + ')' : '') + '.</li><li>Kondisi barang saat dikembalikan: ' + e(kondisiTxt) + '.</li>' + (d.catatan ? '<li>Catatan: ' + e(d.catatan) + '</li>' : '') + '<li>Dengan ditandatanganinya berita acara ini, tanggung jawab Pihak Kedua atas barang tersebut berakhir, kecuali untuk unit yang dinyatakan rusak/hilang di atas.</li></ol>'
      : '<ol><li>Keperluan peminjaman: ' + e(d.keperluan || '—') + '.</li><li>Barang dipinjam mulai ' + Ba.tglPanjang(d.tgl_pinjam) + ' dan wajib dikembalikan paling lambat ' + Ba.tglPanjang(d.rencana_kembali) + '.</li><li>Pihak Kedua bertanggung jawab menjaga keutuhan dan kondisi barang, serta tidak memindahtangankan atau menggunakannya di luar keperluan di atas.</li><li>Apabila barang rusak atau hilang selama dipinjam, Pihak Kedua wajib melaporkan kepada Pihak Pertama dan mengganti/memperbaikinya sesuai ketentuan yang berlaku.</li></ol>';
    const ttd = (peran, nama) => '<td class="s"><div>' + peran + '</div><div class="g"></div><b>' + (nama ? e(nama) : '(………………………………)') + '</b></td>';
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + e(d.nomor) + '</title><style>@page{size:A4;margin:18mm 18mm 16mm}*{box-sizing:border-box}body{font:11pt/1.45 "Times New Roman",serif;color:#000;margin:0}' +
      '.k{text-align:center;border-bottom:3px double #000;padding-bottom:6px;margin-bottom:12px}.k b{display:block;font-size:13pt;text-transform:uppercase}h1{text-align:center;font-size:12.5pt;margin:12px 0 0;text-decoration:underline}.no{text-align:center;margin:2px 0 12px}' +
      'table{border-collapse:collapse;width:100%}table.p td{padding:1px 4px;vertical-align:top}table.p td:first-child{width:34%}table.b th,table.b td{border:1px solid #000;padding:4px 6px;vertical-align:top}table.b th{background:#eee}.c{text-align:center}small{font-size:9pt}ol{margin:4px 0 8px;padding-left:20px}' +
      'table.t{margin-top:14px;page-break-inside:avoid}td.s{text-align:center;width:50%;vertical-align:top}.g{height:70px}.mid{text-align:center;margin-top:10px;page-break-inside:avoid}.mid .g{height:70px}</style></head><body>' +
      '<div class="k"><b>' + e(d.instansi) + '</b>Pengelolaan Barang Inventaris</div><h1>' + judul + '</h1><div class="no">Nomor: ' + e(d.nomor) + '</div>' +
      '<p>Pada hari ini, <b>' + Ba.tglPanjang(d.tanggal) + '</b>, yang bertanda tangan di bawah ini:</p>' +
      '<p style="margin:4px 0"><b>I. PIHAK PERTAMA</b> (' + (kembali ? 'yang menerima pengembalian' : 'yang menyerahkan') + ')</p>' + pertama +
      '<p style="margin:8px 0 4px"><b>II. PIHAK KEDUA</b> (' + (kembali ? 'yang mengembalikan' : 'peminjam / yang menerima') + ')</p>' + kedua +
      '<p style="margin-top:10px">' + isi + '</p>' +
      '<table class="b"><thead><tr><th style="width:6%">No</th><th style="width:17%">Kode Aset</th><th>Nama Barang</th><th style="width:20%">' + (B.kelompok ? 'NUP' : 'NUP / No. Seri') + '</th><th style="width:11%">Jumlah</th><th style="width:17%">Kondisi</th></tr></thead><tbody>' + baris + '</tbody></table>' +
      (B.lokasi ? '<p style="margin:6px 0 0"><small>Lokasi asal barang: ' + e(B.lokasi) + '</small></p>' : '') +
      '<p style="margin:10px 0 2px">Dengan ketentuan sebagai berikut:</p>' + ketentuan +
      '<p>Demikian berita acara ini dibuat dalam rangkap 2 (dua) untuk dipergunakan sebagaimana mestinya.</p>' +
      '<table class="t"><tr>' + ttd('PIHAK PERTAMA', d.petugas) + ttd('PIHAK KEDUA', P.nama) + '</tr></table>' +
      (d.penanggung_jawab ? '<div class="mid">Mengetahui,<br>Penanggung Jawab Barang<div class="g"></div><b>' + e(d.penanggung_jawab) + '</b></div>' : '') +
      '</body></html>';
  }
};
