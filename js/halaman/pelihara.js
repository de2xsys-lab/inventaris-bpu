/* Pemeliharaan & Perbaikan — papan kanban: Dilaporkan → Diperbaiki → Selesai */
const Pelihara = {
  sesudah: () => [['pelihara.list', {}], ['barang.list', {}], ['auth.boot', {}]],
  lapor(barang) {
    const md = Ui.modal({ judul: 'Laporkan Kerusakan', isi: '<div class="fe" hidden></div><div class="gp">' + Ui.fld('barang_id', 'Barang', '<div id="pb"></div>', { wajib: 1 }) +
      Ui.fld('tingkat', 'Tingkat kerusakan', '<div class="radio-g"><label><input type="radio" name="tk" value="Ringan" checked> Rusak Ringan</label><label><input type="radio" name="tk" value="Berat"> Rusak Berat</label></div>', { wajib: 1 }) +
      Ui.fld('deskripsi', 'Deskripsi kerusakan', '<textarea class="tx" id="f_deskripsi" maxlength="500" placeholder="Jelaskan kerusakan yang terjadi"></textarea>', { wajib: 1 }) + '</div>',
      tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Kirim laporan', kelas: 'btn-p', aksi: (e, mm) => {
        const b = pb.nilai(); if (!b) { Ui.galat(mm.el, { fields: { barang_id: 'Pilih barang yang rusak.' } }); return false; }
        return T('pelihara.lapor', { barang_id: b.id, tingkat: $('input[name=tk]:checked', mm.el).value, deskripsi: $('#f_deskripsi', mm.el).value }, { sesudah: Sesi.staf() ? Pelihara.sesudah() : [['barang.list', {}]] })
          .then(() => { Ui.toast('Laporan kerusakan terkirim.'); if (Sesi.staf()) Q('auth.boot', {}).then(x => { Sesi.terapkanBoot(x); Shell.badge(); }); if (/^#\/(pelihara|barang)/.test(location.hash)) Router.muatUlang(); return true; }, er => { Ui.galat(mm.el, er); return false; });
      } }] });
    const pb = Ui.pilihBarang($('#pb', md.el), { awal: barang, awalId: barang && barang.id, tetap: !!barang, saring: b => b.status !== 'Hilang' });
  }
};
Router.daftar('pelihara', {
  judul: 'Pemeliharaan', menu: 'pelihara', kerangka: 'kartu', staf: true, cari: 'Cari barang atau kode…',
  muat() { return [['pelihara.list', {}]]; },
  render(ctx) {
    return Q('pelihara.list', {}).then(r => {
      if (ctx.basi()) return;
      const st = HST.pelihara = Object.assign({ tingkat: '', semuaSelesai: false }, HST.pelihara || {}), kolom = [['Dilaporkan', '#b45309'], ['Diperbaiki', '#1d4ed8'], ['Selesai', '#16a34a']];
      const aktif = r.items.filter(x => x.status !== 'Selesai').length;
      ctx.el.innerHTML = '<div class="ph"><div><h1>Pemeliharaan & Perbaikan</h1><p class="sub">Pantau laporan kerusakan dan progres perbaikan aset.</p></div><div class="aksi"><button class="btn btn-p" id="lapor">' + I('plus') + 'Laporkan Kerusakan</button></div></div>' +
        '<div class="gap8 m-b" style="justify-content:space-between"><div class="chips" id="chips">' + [['', 'Semua Laporan'], ['Ringan', 'Rusak Ringan'], ['Berat', 'Rusak Berat']].map(c => '<button type="button" class="chip' + (st.tingkat === c[0] ? ' on' : '') + '" data-t="' + c[0] + '">' + c[1] + '</button>').join('') + '</div><span class="mut">Menampilkan ' + aktif + ' laporan aktif</span></div><div class="kb" id="kb"></div>';
      function gambar() {
        $('#kb', ctx.el).innerHTML = kolom.map(k => {
          let it = r.items.filter(x => x.status === k[0] && (!st.tingkat || x.tingkat === st.tingkat)); const tot = it.length;
          if (k[0] === 'Selesai' && !st.semuaSelesai) it = it.slice(0, 15);
          return '<div class="kb-k"><div class="kb-h"><i style="background:' + k[1] + '"></i>' + k[0] + '<span class="jml">' + tot + '</span></div>' +
            (it.map(x => '<div class="kb-c"><div class="a"><b>' + esc(x.nama_barang) + '</b>' + pill(x.tingkat === 'Ringan' ? 'Rusak Ringan' : 'Rusak Berat', x.tingkat === 'Ringan' ? 'rusak-ringan' : 'rusak-berat') + '</div><div class="kd">' + esc(x.kode) + '</div><div class="d">' + esc(x.deskripsi) + '</div><div class="m"><span>' + I('calendar', 'sm') + ' ' + esc(k[0] === 'Selesai' ? 'Selesai ' + tgl(x.tgl_selesai) : tgl(x.tgl_lapor)) + '</span><span>' + I('user', 'sm') + ' Pelapor: ' + esc(x.pelapor) + '</span>' + (x.biaya ? '<span>' + I('money', 'sm') + ' ' + esc(rp(x.biaya)) + '</span>' : '') + '</div>' + (k[0] !== 'Selesai' ? '<button class="btn sm" data-id="' + x.id + '">Tindak Lanjut</button>' : '') + '</div>').join('') || '<div class="mut ctr" style="padding:20px 0">Tidak ada laporan</div>') +
            (k[0] === 'Selesai' && tot > 15 && !st.semuaSelesai ? '<button class="btn btn-g sm" id="lagi" style="width:100%">Tampilkan semua (' + tot + ')</button>' : '') + '</div>';
        }).join('');
      }
      gambar();
      Shell.cariLangsung = v => { const q = v.trim().toLowerCase(); $$('.kb-c', ctx.el).forEach(c => { c.hidden = !!q && !c.textContent.toLowerCase().includes(q); }); };
      ctx.on('click', '[data-t]', (e, t) => { st.tingkat = t.dataset.t; $$('#chips .chip', ctx.el).forEach(c => c.classList.toggle('on', c === t)); gambar(); });
      ctx.on('click', '#lagi', () => { st.semuaSelesai = true; gambar(); });
      $('#lapor', ctx.el).onclick = () => Pelihara.lapor();
      ctx.on('click', '[data-id]', (e, t) => {
        const x = r.items.find(i => i.id === t.dataset.id), m = Sesi.master();
        const md = Ui.modal({ judul: 'Tindak Lanjut', isi: '<div class="fe" hidden></div><p class="m-b"><b>' + esc(x.nama_barang) + '</b> <span class="mono mut">' + esc(x.kode) + '</span><br><span class="tx2">' + esc(x.deskripsi) + '</span></p><div class="gp">' +
          Ui.fld('status', 'Status', '<select class="sel" id="f_st">' + Ui.opsi(x.status === 'Diperbaiki' ? ['Diperbaiki', 'Selesai'] : ['Dilaporkan', 'Diperbaiki', 'Selesai'], x.status) + '</select>', { wajib: 1 }) +
          '<div class="fld" data-f="kondisi_akhir" id="wKa" hidden><label class="lb">Kondisi barang setelah selesai</label><select class="sel" id="f_ka">' + Ui.opsi(m.kondisi, 'Baik') + '</select><div class="er"></div></div>' +
          Ui.fld('biaya', 'Biaya perbaikan (Rp)', '<input class="inp" id="f_biaya" inputmode="numeric" value="' + esc(x.biaya || '') + '" placeholder="Opsional">') +
          Ui.fld('catatan', 'Catatan teknisi', '<textarea class="tx" id="f_cat" maxlength="500">' + esc(x.catatan) + '</textarea>') + '</div>',
          tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Simpan', kelas: 'btn-p', aksi: (ev, mm) => T('pelihara.ubah', { id: x.id, status: $('#f_st', mm.el).value, kondisi_akhir: $('#f_ka', mm.el).value, biaya: $('#f_biaya', mm.el).value.replace(/\D/g, ''), catatan: $('#f_cat', mm.el).value }, { sesudah: Pelihara.sesudah() })
            .then(() => { Ui.toast('Status pemeliharaan diperbarui.'); Q('auth.boot', {}).then(b => { Sesi.terapkanBoot(b); Shell.badge(); }); Router.muatUlang(); return true; }, er => { Ui.galat(mm.el, er); return false; }) }] });
        const sw = () => { $('#wKa', md.el).hidden = $('#f_st', md.el).value !== 'Selesai'; }; $('#f_st', md.el).onchange = sw; sw();
      });
    });
  }
});
