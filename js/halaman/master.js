/* Pengaturan Master — kategori, lokasi, unit kerja (admin). Mengganti nama otomatis memperbarui barang terkait. */
const MASTER_JENIS = [['kategori', 'Kategori'], ['lokasi', 'Lokasi'], ['unit', 'Unit Kerja']];
Router.daftar('master', {
  judul: 'Pengaturan Master', menu: 'master', kerangka: 'tabel', cari: 'Cari data master…',
  muat() { return [['master.data', {}], ['sistem.info', {}]]; },
  render(ctx) {
    return Promise.all([Q('master.data', {}), Q('sistem.info', {})]).then(([d, sis]) => {
      if (ctx.basi()) return;
      const st = HST.master = Object.assign({ tab: 'kategori' }, HST.master || {}), sesudah = () => [['master.data', {}], ['sistem.info', {}], ['auth.boot', {}]];
      ctx.el.innerHTML = '<div class="ph"><div><h1>Pengaturan Master</h1><p class="sub">Kelola daftar kategori, lokasi, dan unit kerja yang dipakai pada data barang.</p></div><div class="aksi"><button class="btn btn-p" id="baru">' + I('plus') + 'Tambah</button></div></div><div class="card"><div class="tabs" id="tabs">' + MASTER_JENIS.map(j => '<button type="button" data-tab="' + j[0] + '" class="' + (st.tab === j[0] ? 'on' : '') + '">' + j[1] + ' (' + d[j[0]].length + ')</button>').join('') + '<button type="button" data-tab="sistem" class="' + (st.tab === 'sistem' ? 'on' : '') + '">Sistem</button>' + '</div><div id="isi2"></div></div>';
      function gambarSistem() {
        const bt = $('#baru', ctx.el); if (bt) bt.hidden = true;
        $('#isi2', ctx.el).innerHTML = '<div class="card-b gp" style="max-width:640px"><div class="fe" hidden></div>' +
          '<div class="stat-row"><div><span>Versi aplikasi</span><b>' + esc(sis.versi) + '</b></div><div><span>Jumlah barang aktif</span><b>' + angka(sis.jumlah.barang) + '</b></div><div><span>Jumlah pengguna</span><b>' + angka(sis.jumlah.pengguna) + '</b></div></div>' +
          Ui.fld('instansi', 'Nama instansi (tampil di laporan)', '<input class="inp" id="s_instansi" maxlength="100" value="' + esc(sis.instansi) + '">') +
          Ui.fld('hari', 'Pengingat jatuh tempo (hari sebelumnya)', '<input class="inp" id="s_hari" inputmode="numeric" maxlength="2" value="' + esc(sis.pengingatHari) + '">', { bantu: 'Email pengingat dikirim sekian hari sebelum tanggal kembali. 0 = pada hari jatuh tempo.' }) +
          Ui.fld('cid', 'Google Client ID (login dengan Google)', '<input class="inp" id="s_cid" autocomplete="off" spellcheck="false" placeholder="1234567890-abc….apps.googleusercontent.com" value="' + esc(sis.googleClientId) + '">', { bantu: 'Boleh dikosongkan. Bukan rahasia; kunci dan sandi tidak pernah disimpan di sini.' }) +
          '<div class="gap8"><button class="btn btn-p" id="sSimpan" type="button">Simpan Pengaturan</button>' + (sis.spreadsheetUrl ? '<a class="btn" href="' + esc(sis.spreadsheetUrl) + '" target="_blank" rel="noopener">' + I('file') + 'Buka Spreadsheet</a>' : '') + '<button class="btn btn-g" id="sSegar" type="button">' + I('refresh') + 'Segarkan Cache</button></div>' +
          '<p class="catatan info">Bila Anda mengubah data langsung di Google Sheets, tekan <b>Segarkan Cache</b> agar perubahan langsung terlihat.</p></div>';
        $('#sSimpan', ctx.el).onclick = e => Ui.jalankan(e.currentTarget, async () => {
          const pasang = (key, value) => T('sistem.simpan', { key, value });
          const lama = { NAMA_INSTANSI: sis.instansi, PENGINGAT_HARI: String(sis.pengingatHari), GOOGLE_CLIENT_ID: sis.googleClientId }, baru = { NAMA_INSTANSI: $('#s_instansi', ctx.el).value.trim(), PENGINGAT_HARI: $('#s_hari', ctx.el).value.trim(), GOOGLE_CLIENT_ID: $('#s_cid', ctx.el).value.trim() };
          try { const ubah = Object.keys(baru).filter(k => baru[k] !== lama[k]); for (const k of ubah) await T('sistem.simpan', { key: k, value: baru[k] }, k === ubah[ubah.length - 1] ? { sesudah: [['sistem.info', {}], ['auth.boot', {}]] } : undefined); Ui.toast(ubah.length ? 'Pengaturan tersimpan.' : 'Tidak ada perubahan.'); try { localStorage.removeItem('ik_gcid'); } catch (x) { } if (ubah.length) Router.muatUlang(); }
          catch (er) { Ui.galat($('#isi2', ctx.el), er); }
        });
        $('#sSegar', ctx.el).onclick = e => Ui.jalankan(e.currentTarget, async () => { await T('sistem.segarkan', {}); Data.hapusSemua(); Ui.toast('Cache disegarkan.'); Router.muatUlang(); });
      }
      function gambar() {
        const bt = $('#baru', ctx.el); if (bt) bt.hidden = st.tab === 'sistem';
        if (st.tab === 'sistem') return gambarSistem();
        const j = st.tab, it = d[j], q = ($('#cari') && $('#cari').value || '').toLowerCase();
        const baris = it.filter(x => !q || (x.nama + ' ' + (x.kode || '') + ' ' + (x.kepala || '')).toLowerCase().includes(q));
        const kolKhusus = j === 'kategori' ? '<th>Kode</th>' : j === 'lokasi' ? '<th>Gedung</th><th>Ruangan</th>' : '<th>Kepala Unit</th>';
        $('#isi2', ctx.el).innerHTML = baris.length ? '<div class="tw"><table class="t"><thead><tr><th>Nama</th>' + (j === 'lokasi' ? '' : '') + kolKhusus + '<th class="n">Jumlah barang</th><th>Status</th><th class="n">Aksi</th></tr></thead><tbody>' + baris.map(x => '<tr><td><span class="nm">' + esc(x.nama) + '</span></td>' +
          (j === 'kategori' ? '<td class="mono">' + esc(x.kode) + '</td>' : j === 'lokasi' ? '<td>' + esc(x.gedung) + '</td><td>' + esc(x.ruangan) + '</td>' : '<td>' + esc(x.kepala) + '</td>') + '<td class="n">' + angka(x.jumlah) + '</td><td>' + (x.aktif ? pill('Aktif', 'tersedia') : pill('Nonaktif', 'nonaktif')) + '</td><td class="n"><button class="btn sm" data-ubah="' + x.id + '">' + I('edit', 'sm') + 'Ubah</button></td></tr>').join('') + '</tbody></table></div>' : Ui.kosong('sliders', 'Belum ada data');
      }
      gambar(); Shell.cariLangsung = gambar;
      ctx.on('click', '[data-tab]', (e, t) => { st.tab = t.dataset.tab; $$('#tabs button', ctx.el).forEach(b => b.classList.toggle('on', b === t)); gambar(); });
      function form(x) {
        const j = st.tab, baru = !x; x = x || { aktif: true };
        const isi = j === 'kategori' ? Ui.fld('nama', 'Nama kategori', '<input class="inp" id="f_nama" maxlength="80" value="' + esc(x.nama) + '">', { wajib: 1 }) + Ui.fld('kode', 'Kode (2–5 huruf/angka)', '<input class="inp" id="f_kode" maxlength="5" style="text-transform:uppercase" value="' + esc(x.kode) + '">', { wajib: 1, bantu: 'Dipakai pada kode aset, mis. BPU-ELK-0001.' })
          : j === 'lokasi' ? Ui.fld('gedung', 'Gedung', '<input class="inp" id="f_gedung" maxlength="60" value="' + esc(x.gedung) + '">', { wajib: 1 }) + Ui.fld('ruangan', 'Ruangan', '<input class="inp" id="f_ruangan" maxlength="60" value="' + esc(x.ruangan) + '">', { wajib: 1 })
          : Ui.fld('nama', 'Nama unit kerja', '<input class="inp" id="f_nama" maxlength="100" value="' + esc(x.nama) + '">', { wajib: 1 }) + Ui.fld('kepala', 'Kepala unit', '<input class="inp" id="f_kepala" maxlength="100" value="' + esc(x.kepala) + '">');
        Ui.modal({ judul: (baru ? 'Tambah ' : 'Ubah ') + MASTER_JENIS.filter(k => k[0] === j)[0][1], lebar: 'kecil', isi: '<div class="fe" hidden></div><div class="gp">' + isi + '<label class="gap8" style="cursor:pointer"><span class="sw"><input type="checkbox" id="f_aktif"' + (x.aktif ? ' checked' : '') + '><span></span></span> Aktif (dapat dipilih pada form barang)</label></div>' + (!baru && x.jumlah ? '<p class="catatan info m-t">Mengganti nama akan ikut memperbarui ' + x.jumlah + ' barang terkait.</p>' : ''),
          tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Simpan', kelas: 'btn-p', aksi: (e, mm) => { const v = id => { const el = $(id, mm.el); return el ? el.value.trim() : undefined; };
            return T('master.simpan', { jenis: j, id: x.id, nama: v('#f_nama'), kode: v('#f_kode'), gedung: v('#f_gedung'), ruangan: v('#f_ruangan'), kepala: v('#f_kepala'), aktif: $('#f_aktif', mm.el).checked }, { sesudah: sesudah() }).then(() => { Ui.toast('Data master tersimpan.'); Q('auth.boot', {}).then(b => Sesi.terapkanBoot(b)); Router.muatUlang(); return true; }, er => { Ui.galat(mm.el, er); return false; }); } }] });
      }
      $('#baru', ctx.el).onclick = () => form(null);
      ctx.on('click', '[data-ubah]', (e, t) => form(d[st.tab].find(x => x.id === t.dataset.ubah)));
    });
  }
});
