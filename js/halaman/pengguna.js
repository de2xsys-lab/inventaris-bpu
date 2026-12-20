/* Pengguna & Akses (admin). Sandi acak hanya ditampilkan SEKALI setelah dibuat / direset. */
function tampilSandi(judul, email, sandi) {
  Ui.modal({ judul, lebar: 'kecil', tetap: true, isi: '<p class="tx2">Kata sandi untuk <b>' + esc(email) + '</b>. Salin dan berikan kepada pengguna sekarang — <b>kata sandi ini tidak akan ditampilkan lagi</b>.</p><div class="sandi-baru m-t">' + esc(sandi) + '</div>', tombol: [{ label: 'Salin', kelas: 'btn-p', aksi: (e, m, b) => { salinTeks(sandi).then(() => { b.textContent = 'Tersalin ✓'; }); return false; } }, { label: 'Selesai', kelas: '' }] });
}
Router.daftar('pengguna', {
  judul: 'Pengguna & Akses', menu: 'pengguna', kerangka: 'tabel', cari: 'Cari nama atau email…',
  muat() { return [['pengguna.list', {}]]; },
  render(ctx) {
    return Q('pengguna.list', {}).then(r => {
      if (ctx.basi()) return;
      const items = r.items, m = Sesi.master(), sesudah = () => [['pengguna.list', {}]];
      ctx.el.innerHTML = '<div class="ph"><div><h1>Pengguna & Akses</h1><p class="sub">Atur siapa yang dapat masuk dan peran masing-masing.</p></div><div class="aksi"><button class="btn btn-p" id="baru">' + I('plus') + 'Tambah Pengguna</button></div></div><div class="card"><div id="tb"></div></div>' +
        '<div class="catatan info m-t"><b>Peran:</b> Admin — semua menu · Petugas Inventaris — kelola barang, peminjaman, mutasi, pemeliharaan, pemeriksaan, laporan · Pengguna Umum — melihat barang dan mengajukan peminjaman.</div>';
      function gambar() {
        const q = ($('#cari') && $('#cari').value || '').toLowerCase(), it = items.filter(x => !q || (x.nama + x.email).toLowerCase().includes(q));
        $('#tb', ctx.el).innerHTML = it.length ? '<div class="tw"><table class="t"><thead><tr><th>Nama</th><th>Peran</th><th>Unit</th><th>Status</th><th class="n">Aksi</th></tr></thead><tbody>' + it.map(x => '<tr><td><div class="gap8"><span class="ava" style="width:32px;height:32px">' + esc(inisial(x.nama)) + '</span><div><span class="nm">' + esc(x.nama) + '</span><div class="kd">' + esc(x.email) + '</div></div></div></td><td>' + pill(PERAN_LABEL[x.peran] || x.peran, x.peran === 'admin' ? 'dipinjam' : x.peran === 'petugas' ? 'tersedia' : 'mute') + '</td><td>' + esc(x.unit) + '</td><td>' + (x.aktif ? pill('Aktif', 'tersedia') : pill('Nonaktif', 'nonaktif')) + '</td><td class="n"><span class="aksi-ikon"><button class="ib" data-ubah="' + x.id + '" title="Ubah" aria-label="Ubah">' + I('edit') + '</button><button class="ib" data-reset="' + x.id + '" title="Reset kata sandi" aria-label="Reset kata sandi">' + I('key') + '</button></span></td></tr>').join('') + '</tbody></table></div>' : Ui.kosong('users', 'Tidak ada pengguna');
      }
      gambar(); Shell.cariLangsung = gambar;
      function form(x) {
        const baru = !x; x = x || { peran: 'umum', aktif: true };
        Ui.modal({ judul: baru ? 'Tambah Pengguna' : 'Ubah Pengguna', isi: '<div class="fe" hidden></div><div class="gp">' + Ui.fld('email', 'Email', '<input class="inp" id="f_email" type="email" value="' + esc(x.email) + '" autocomplete="off">', { wajib: 1 }) + Ui.fld('nama', 'Nama lengkap', '<input class="inp" id="f_nama" maxlength="100" value="' + esc(x.nama) + '">', { wajib: 1 }) +
          '<div class="fg">' + Ui.fld('peran', 'Peran', '<select class="sel" id="f_peran">' + Ui.opsi([{ v: 'admin', l: 'Admin' }, { v: 'petugas', l: 'Petugas Inventaris' }, { v: 'umum', l: 'Pengguna Umum' }], x.peran) + '</select>', { wajib: 1 }) + Ui.fld('unit', 'Unit kerja', '<select class="sel" id="f_unit">' + Ui.opsi(m.unit, x.unit || '', '—') + '</select>') + '</div>' +
          Ui.fld('sandi', baru ? 'Kata sandi awal' : 'Kata sandi baru', '<input class="inp" id="f_sandi" type="text" autocomplete="off" placeholder="' + (baru ? 'Kosongkan untuk dibuat otomatis' : 'Kosongkan bila tidak diubah') + '">', { bantu: 'Minimal 8 karakter, kombinasi huruf dan angka.' }) +
          '<label class="gap8" style="cursor:pointer"><span class="sw"><input type="checkbox" id="f_aktif"' + (x.aktif ? ' checked' : '') + '><span></span></span> Akun aktif</label></div>',
          tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Simpan', kelas: 'btn-p', aksi: (e, mm) => { const v = id => $(id, mm.el).value.trim();
            return T('pengguna.simpan', { id: x.id, email: v('#f_email'), nama: v('#f_nama'), peran: v('#f_peran'), unit: v('#f_unit'), sandi: v('#f_sandi'), aktif: $('#f_aktif', mm.el).checked }, { sesudah: sesudah() }).then(res => { Ui.toast('Pengguna tersimpan.'); Router.muatUlang(); if (res.sandiAwal) setTimeout(() => tampilSandi('Kata sandi awal', v('#f_email'), res.sandiAwal), 200); return true; }, er => { Ui.galat(mm.el, er); return false; }); } }] });
      }
      $('#baru', ctx.el).onclick = () => form(null);
      ctx.on('click', '[data-ubah]', (e, t) => form(items.find(x => x.id === t.dataset.ubah)));
      ctx.on('click', '[data-reset]', async (e, t) => {
        const x = items.find(i => i.id === t.dataset.reset);
        if (!await Ui.konfirmasi({ judul: 'Reset kata sandi?', pesan: 'Kata sandi ' + x.nama + ' akan diganti dengan kata sandi acak dan semua sesinya diakhiri.', ya: 'Reset', bahaya: true })) return;
        try { const r = await T('pengguna.resetSandi', { id: x.id }); tampilSandi('Kata sandi baru', x.email, r.sandiBaru); } catch (er) { Ui.toast(er.message, 'bad'); }
      });
    });
  }
});
