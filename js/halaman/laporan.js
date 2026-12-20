/* Laporan — tabel saja (tanpa grafik). Unduh Excel dibuat di klien, PDF dibuat server (fallback: cetak). */
const JENIS_LAP = [['inventaris', 'Inventaris'], ['peminjaman', 'Peminjaman'], ['mutasi', 'Mutasi'], ['pemeliharaan', 'Pemeliharaan'], ['pemeriksaan', 'Pemeriksaan']];
Router.daftar('laporan', {
  judul: 'Laporan', menu: 'laporan', kerangka: 'tabel', staf: true, cari: 'Cari di laporan…',
  _p(a) {
    const st = HST.laporan = Object.assign({ jenis: 'inventaris', dari: '', sampai: '', kategori: '', lokasi: '', kondisi: '', status: '', sesi: '' }, HST.laporan || {});
    if (a.q.jenis) { st.jenis = a.q.jenis; st.sesi = a.q.sesi || ''; }
    const p = { jenis: st.jenis }; ['dari', 'sampai'].forEach(k => { if (st[k]) p[k] = st[k]; });
    if (st.jenis === 'inventaris') ['kategori', 'lokasi', 'kondisi'].forEach(k => { if (st[k]) p[k] = st[k]; });
    if (st.jenis === 'peminjaman' || st.jenis === 'pemeliharaan') if (st.status) p.status = st.status;
    if (st.jenis === 'pemeriksaan') { p.sesi_id = st.sesi; delete p.dari; delete p.sampai; }
    return { st, p };
  },
  muat(a) { const x = this._p(a); return x.st.jenis === 'pemeriksaan' && !x.st.sesi ? [['periksa.list', {}]] : [['lap.data', x.p]]; },
  render(ctx) {
    const { st, p } = this._p(ctx.args), m = Sesi.master();
    const dulu = st.jenis === 'pemeriksaan' ? Q('periksa.list', {}) : Promise.resolve(null);
    return dulu.then(daftarSesi => {
      let sesi = daftarSesi ? daftarSesi.items.filter(s => s.status === 'Selesai') : [];
      if (st.jenis === 'pemeriksaan') { if (!st.sesi && sesi[0]) { st.sesi = sesi[0].id; p.sesi_id = st.sesi; } if (!st.sesi) return { kosongSesi: true, sesi }; }
      return Q('lap.data', p).then(d => ({ d, sesi }));
    }).then(x => {
      if (ctx.basi()) return;
      const sesi = x.sesi || [], d = x.d, filter = () => {
        const sel = (id, daftar, v, ph) => '<div class="fld"><label class="lb" for="' + id + '">' + ph + '</label><select class="sel" id="' + id + '">' + Ui.opsi(daftar, v, 'Semua') + '</select></div>';
        const tg = (id, v, l) => '<div class="fld"><label class="lb" for="' + id + '">' + l + '</label><input class="inp" id="' + id + '" type="date" value="' + esc(v) + '"></div>';
        if (st.jenis === 'inventaris') return tg('fd', st.dari, 'Tanggal input dari') + tg('fs', st.sampai, 'Sampai') + sel('fk', m.kategori, st.kategori, 'Kategori') + sel('fl', m.lokasi, st.lokasi, 'Lokasi') + sel('fo', m.kondisi, st.kondisi, 'Kondisi');
        if (st.jenis === 'peminjaman') return tg('fd', st.dari, 'Diajukan dari') + tg('fs', st.sampai, 'Sampai') + sel('fst', ['Diajukan', 'Dipinjam', 'Dikembalikan', 'Ditolak'], st.status, 'Status');
        if (st.jenis === 'pemeliharaan') return tg('fd', st.dari, 'Dilaporkan dari') + tg('fs', st.sampai, 'Sampai') + sel('fst', ['Dilaporkan', 'Diperbaiki', 'Selesai'], st.status, 'Status');
        if (st.jenis === 'mutasi') return tg('fd', st.dari, 'Tanggal dari') + tg('fs', st.sampai, 'Sampai');
        return '<div class="fld"><label class="lb" for="fse">Sesi pemeriksaan (selesai)</label><select class="sel" id="fse">' + Ui.opsi(sesi.map(s => ({ v: s.id, l: s.nama + ' · ' + tgl(s.tgl_mulai) })), st.sesi) + '</select></div>';
      };
      let h = '<div class="ph"><div><h1>' + (d ? esc(d.judul) : 'Laporan') + '</h1><p class="sub">' + (d ? esc(d.instansi) + ' · ' + esc(d.periode) : 'Belum ada sesi pemeriksaan yang selesai.') + '</p></div><div class="aksi"><button class="btn" id="xl"' + (d ? '' : ' disabled') + '>' + I('download') + 'Unduh Excel</button><button class="btn btn-p" id="pdf"' + (d ? '' : ' disabled') + '>' + I('file') + 'Unduh PDF</button></div></div>' +
        '<div class="chips m-b" id="jenis">' + JENIS_LAP.map(j => '<button type="button" class="chip' + (st.jenis === j[0] ? ' on' : '') + '" data-j="' + j[0] + '">' + j[1] + '</button>').join('') + '</div>' +
        '<div class="card m-b"><div class="card-b"><div class="fg" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))" id="flt">' + filter() + '</div></div></div>';
      if (d) {
        h += '<div class="card"><div class="card-h"><div class="gap8"><h2>Daftar ' + esc(d.judul.replace(/^Laporan /, '')) + '</h2><span class="pill pill-total">' + angka(d.baris.length) + ' item</span></div><button class="btn btn-g sm" id="reset">' + I('filter-x', 'sm') + 'Reset Filter</button></div>' +
          (d.ringkasan.length ? '<div class="tf" style="border:0;border-bottom:1px solid var(--garis);justify-content:flex-start;gap:6px 22px">' + d.ringkasan.map(r => '<span>' + esc(r.l) + ': <b class="tx">' + esc(r.t === 'uang' ? rp(r.v) : angka(r.v)) + '</b></span>').join('') + '</div>' : '') +
          '<div class="tw" style="max-height:62vh;overflow:auto"><table class="t"><thead><tr><th>No</th>' + d.kolom.map(k => '<th' + (k.t === 'uang' || k.t === 'angka' ? ' class="n"' : '') + '>' + esc(k.l) + '</th>').join('') + '</tr></thead><tbody id="tbl"></tbody></table></div><div class="tf" id="tf"></div></div>';
      } else h += '<div class="card">' + Ui.kosong('check-list', 'Belum ada sesi pemeriksaan selesai', 'Selesaikan sesi di menu Pemeriksaan agar laporannya muncul di sini.') + '</div>';
      ctx.el.innerHTML = h;
      let tampilN = 200;
      function isiTabel(q) {
        if (!d) return; q = (q || '').toLowerCase(); const hasil = d.baris.map((b, i) => [i, b]).filter(x => !q || x[1].join(' ').toLowerCase().includes(q));
        $('#tbl', ctx.el).innerHTML = hasil.slice(0, tampilN).map(x => '<tr><td>' + (x[0] + 1) + '</td>' + x[1].map((v, j) => { const t = d.kolom[j].t; return '<td' + (t === 'uang' || t === 'angka' ? ' class="n"' : '') + (j === 0 ? ' style="white-space:nowrap"' : '') + '>' + (t === 'uang' && v !== '' && v != null ? esc(rp(v)) : esc(v)) + '</td>'; }).join('') + '</tr>').join('') || '<tr><td colspan="' + (d.kolom.length + 1) + '">' + Ui.kosong('search', 'Tidak ada data') + '</td></tr>';
        $('#tf', ctx.el).innerHTML = '<span>Menampilkan ' + Math.min(tampilN, hasil.length) + ' dari ' + hasil.length + ' ' + (q ? 'hasil' : 'baris') + ' · Diperbarui: ' + esc(d.dibuat) + '</span>' + (hasil.length > tampilN ? '<button class="btn sm" id="lagi">Tampilkan lebih banyak</button>' : '');
      }
      isiTabel(); Shell.cariLangsung = isiTabel;
      ctx.on('click', '#lagi', () => { tampilN += 300; isiTabel($('#cari').value); });
      const ulang = () => { if (location.hash.indexOf('?') >= 0) { history.replaceState(null, '', '#/laporan'); Router.rt = Router.parse(); } Router.muatUlang(); };
      ctx.on('click', '[data-j]', (e, t) => { if (HST.laporan.jenis === t.dataset.j) return; HST.laporan.jenis = t.dataset.j; HST.laporan.status = ''; HST.laporan.sesi = ''; ulang(); });
      [['fd', 'dari'], ['fs', 'sampai'], ['fk', 'kategori'], ['fl', 'lokasi'], ['fo', 'kondisi'], ['fst', 'status'], ['fse', 'sesi']].forEach(c => { const e = $('#' + c[0], ctx.el); if (e) e.addEventListener('change', () => { HST.laporan[c[1]] = e.value; ulang(); }); });
      const rs = $('#reset', ctx.el); if (rs) rs.onclick = () => { Object.assign(HST.laporan, { dari: '', sampai: '', kategori: '', lokasi: '', kondisi: '', status: '' }); ulang(); };
      if (d) {
        $('#xl', ctx.el).onclick = e => Ui.jalankan(e.currentTarget, async () => { await muatSkrip('./js/xlsx.js?v=1.5.2'); unduh(Xlsx.buat(d), 'laporan-' + st.jenis + '-' + hariIni() + '.xlsx'); Ui.toast('Berkas Excel diunduh.'); });
        $('#pdf', ctx.el).onclick = e => Ui.jalankan(e.currentTarget, async () => {
          try {
            const r = await API.panggil('lap.pdf', p, { batasMs: 60000 }), bin = atob(r.base64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            unduh(new Blob([u], { type: 'application/pdf' }), r.nama); Ui.toast('Berkas PDF diunduh.');
          } catch (er) { Ui.toast('PDF dari server gagal (' + er.message + '). Membuka tampilan cetak…', 'info'); cetakLaporan(d); }
        });
      }
    });
  }
});
function cetakLaporan(d) {
  const w = window.open('', '_blank'); if (!w) { Ui.toast('Izinkan pop-up untuk mencetak.', 'bad'); return; }
  const th = d.kolom.map(k => '<th>' + esc(k.l) + '</th>').join(''), tr = d.baris.map((b, i) => '<tr><td>' + (i + 1) + '</td>' + b.map((v, j) => '<td>' + esc(d.kolom[j].t === 'uang' && v !== '' ? rp(v) : v) + '</td>').join('') + '</tr>').join('');
  w.document.write('<html><head><meta charset="utf-8"><title>' + esc(d.judul) + '</title><style>@page{size:A4 landscape;margin:12mm}body{font:9pt Arial}h1{font-size:14pt;margin:0}table{border-collapse:collapse;width:100%;margin-top:8px}th,td{border:1px solid #999;padding:3px 5px;text-align:left}th{background:#e8ebff}</style></head><body><h1>' + esc(d.judul) + '</h1><div>' + esc(d.instansi) + ' · ' + esc(d.periode) + '</div><table><thead><tr><th>No</th>' + th + '</tr></thead><tbody>' + tr + '</tbody></table></body></html>'); w.document.close(); setTimeout(() => w.print(), 300);
}
