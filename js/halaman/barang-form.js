/* Form tambah / ubah barang. Foto dikecilkan di klien (maks 1024px JPEG) sebelum dikirim. */
Router.daftar('barang-form', {
  judul: 'Barang', menu: 'barang', kerangka: 'kartu', staf: true, formulir: true,
  muat(a) { return a.id ? [['barang.detail', { id: a.id }]] : [['barang.list', {}]]; },
  render(ctx) {
    const id = ctx.args.id, ubah = !!id;
    return (ubah ? Q('barang.detail', { id }).then(d => d.item) : Promise.resolve(null)).then(b => {
      if (ctx.basi()) return;
      const m = Sesi.master(); b = b || {}; let foto = null, hapusFoto = false;
      const sel = (n, daftar, v, ph) => '<select class="sel" id="f_' + n + '">' + Ui.opsi(daftar.concat(v && daftar.indexOf(v) < 0 ? [v] : []), v || '', ph) + '</select>';
      ctx.el.innerHTML = '<div class="rem"><a href="#/barang">Data Barang</a>' + I('chev-r', 'sm') + '<span>' + (ubah ? 'Ubah Barang' : 'Tambah Barang Baru') + '</span></div>' +
        '<div class="ph"><h1>' + (ubah ? 'Ubah Barang' : 'Tambah Barang Baru') + '</h1></div>' +
        '<form class="card" id="fb" novalidate><div class="card-b"><div class="fe" hidden></div><div class="fg">' +
        Ui.fld('kode', 'Kode Aset', '<div class="ig"><input class="inp" id="f_kode" readonly value="' + esc(ubah ? b.kode : 'Dibuat otomatis') + '" style="padding-right:38px"><span class="suf">' + I('lock', 'sm') + '</span></div>', { bantu: 'Dibuat otomatis oleh sistem' }) +
        Ui.fld('kode_unit', 'Kode Unit', '<input class="inp" id="f_kode_unit" inputmode="numeric" maxlength="3" placeholder="mis. 010" value="' + esc(b.kode_unit || '') + '">', { bantu: '3 digit, dicetak di label (24.010.2026).' }) +
        Ui.fld('kode_barang', 'Kode Barang', '<input class="inp" id="f_kode_barang" maxlength="20" placeholder="ketik 10 digit, mis. 3030101001" value="' + esc(b.kode_barang || '') + '">', { bantu: 'Ketik 10 digit; titik terpasang otomatis (3.03.01.01.001).' }) +
        Ui.fld('nama', 'Nama Barang', '<div class="sarankw-baris"><div class="sarankw"><input class="inp" id="f_nama" autocomplete="off" maxlength="150" placeholder="Ketik 3 huruf, mis. kur" value="' + esc(b.nama) + '"><div class="saran" id="f_saran" hidden></div></div><button type="button" class="saran-btn" id="f_saranBtn" title="Tampilkan semua nama barang" aria-label="Tampilkan semua nama barang">▾</button><span class="saran-hint">  Ketik 3 huruf untuk pilihan</span></div>', { wajib: 1, bantu: 'Ketik 3 huruf untuk pilihan dari katalog; kode barang terisi otomatis.' }) +
        Ui.fld('kategori', 'Kategori', sel('kategori', m.kategori, b.kategori, 'Pilih kategori barang'), { wajib: 1 }) +
        Ui.fld('merek', 'Merek / Tipe', '<input class="inp" id="f_merek" maxlength="80" placeholder="Contoh: Apple / A2918" value="' + esc(b.merek) + '">') +
        Ui.fld('nomor_seri', 'Nomor Seri', '<input class="inp" id="f_nomor_seri" maxlength="80" placeholder="Contoh: SN-C02XY123JG5H" value="' + esc(b.nomor_seri) + '">') +
        Ui.fld('tahun', 'Tahun Perolehan', '<input class="inp" id="f_tahun" inputmode="numeric" maxlength="4" placeholder="' + new Date().getFullYear() + '" value="' + esc(b.tahun) + '">', { wajib: !ubah }) +
        Ui.fld('nilai', 'Nilai Perolehan per Unit (Rp)', '<div class="ig"><span class="pre">Rp</span><input class="inp dgn" id="f_nilai" inputmode="numeric" placeholder="0" value="' + esc(b.nilai ? Number(b.nilai).toLocaleString('id-ID') : '') + '"></div>', { wajib: !ubah }) +
        Ui.fld('jumlah', 'Jumlah Unit', '<input class="inp" id="f_jumlah" inputmode="numeric" maxlength="6" placeholder="1" value="' + esc(b.jumlah || 1) + '">', { bantu: ubah && b.jumlah > 1 ? 'Hanya boleh bertambah (NUP yang sudah dicetak tidak dipakai ulang).' : 'Isi lebih dari 1 untuk barang massal (mis. 300 kursi): satu catatan, tiap unit punya NUP sendiri.' }) +
        Ui.fld('nup_awal', 'NUP Mulai dari (Nomor Urut Pendaftaran)', '<input class="inp" id="f_nup_awal" inputmode="numeric" maxlength="6" placeholder="1" value="' + esc(b.nup_awal || 1) + '"><div class="bt" id="nupInfo"></div>', { bantu: ubah ? 'Mengubah NUP membuat label yang sudah tercetak tidak sesuai lagi.' : '' }) +
        '<div class="fg-sub" id="grpKel" style="display:contents">' +
        Ui.fld('jumlah_rusak', 'Jumlah Unit Rusak', '<input class="inp" id="f_jumlah_rusak" inputmode="numeric" maxlength="6" placeholder="0" value="' + esc(b.jumlah_rusak || 0) + '">') +
        Ui.fld('jumlah_hilang', 'Jumlah Unit Hilang', '<input class="inp" id="f_jumlah_hilang" inputmode="numeric" maxlength="6" placeholder="0" value="' + esc(b.jumlah_hilang || 0) + '">') + '</div>' +
        Ui.fld('kondisi', 'Kondisi', '<select class="sel" id="f_kondisi">' + Ui.opsi(m.kondisi, b.kondisi || 'Baik') + '</select>', { wajib: 1 }) +
        Ui.fld('status', 'Status', '<select class="sel" id="f_status"' + (b.status === 'Dipinjam' ? ' disabled' : '') + '>' + (b.status === 'Dipinjam' ? '<option>Dipinjam</option>' : Ui.opsi(m.statusEdit, b.status || 'Tersedia')) + '</select>', { bantu: b.status === 'Dipinjam' ? 'Status berubah otomatis saat barang dikembalikan.' : '' }) +
        Ui.fld('lokasi', 'Lokasi', sel('lokasi', m.lokasi, b.lokasi, 'Pilih lokasi penyimpanan') + (Sesi.admin() ? '<a href="#" id="tbLokasi" class="kuat" style="display:inline-block;margin-top:6px;font-size:13px">+ Tambah lokasi baru</a>' : ''), { wajib: 1, bantu: Sesi.admin() ? '' : 'Lokasi baru ditambahkan oleh admin di Pengaturan Master.' }) +
        Ui.fld('unit', 'Unit Kerja', sel('unit', m.unit, b.unit, 'Pilih unit kerja'), { wajib: !ubah }) +
        Ui.fld('penanggung_jawab', 'Penanggung Jawab', '<input class="inp" id="f_penanggung_jawab" maxlength="100" placeholder="Nama lengkap pegawai penanggung jawab" value="' + esc(b.penanggung_jawab) + '">', { wajib: !ubah, l: 1 }) +
        Ui.fld('keterangan', 'Keterangan', '<textarea class="tx" id="f_keterangan" maxlength="500" placeholder="Catatan tambahan (opsional)">' + esc(b.keterangan) + '</textarea>', { l: 1 }) +
        '<div class="fld l" data-f="foto"><label class="lb">Foto Barang</label><div class="dz" id="dz" tabindex="0" role="button" aria-label="Unggah foto"></div><input type="file" id="f_foto" accept="image/png,image/jpeg,image/webp" hidden><div class="er"></div></div>' +
        '</div></div><div class="fa"><a class="btn btn-g" href="' + (ubah ? '#/barang/' + id : '#/barang') + '">Batal</a><button type="submit" class="btn btn-p" id="simpan">' + I('save') + 'Simpan</button></div></form>';
      const f = $('#fb', ctx.el), dz = $('#dz', ctx.el), fi = $('#f_foto', ctx.el);
      function gambarDz() {
        const url = foto ? foto.url : (!hapusFoto && b.foto_id ? fotoUrl(b.foto_id, 600) : '');
        dz.innerHTML = url ? '<img class="fto" alt="Pratinjau foto" referrerpolicy="no-referrer" src="' + url + '"><small>Klik atau seret untuk mengganti' + (foto || b.foto_id ? ' · <a href="#" id="hf">hapus foto</a>' : '') + '</small>'
          : '<div class="ic">' + I('upload', 'lg') + '</div><b>Seret foto ke sini atau klik untuk unggah</b><small>Format PNG, JPG, atau WEBP</small>';
        const hf = $('#hf', dz); if (hf) hf.onclick = e => { e.preventDefault(); e.stopPropagation(); foto = null; hapusFoto = true; gambarDz(); };
      }
      gambarDz();
      async function ambilFile(file) { if (!file) return; try { foto = await kecilkanFoto(file, 1024); hapusFoto = false; gambarDz(); Ui.bersih(f); } catch (er) { Ui.galat(f, { fields: { foto: er.message } }); } }
      dz.onclick = () => fi.click(); dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } };
      fi.onchange = () => ambilFile(fi.files[0]);
      ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('seret'); }));
      ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('seret'); }));
      dz.addEventListener('drop', e => ambilFile(e.dataTransfer.files[0]));
      const jm = $('#f_jumlah', ctx.el), kel = $('#grpKel', ctx.el), segarKel = () => { kel.style.display = (parseInt(jm.value, 10) || 1) > 1 ? 'contents' : 'none'; };
      const na = $('#f_nup_awal', ctx.el), segarNup = () => { const n = parseInt(na.value, 10) || 1, j = parseInt(jm.value, 10) || 1, z = n + j - 1, i = $('#nupInfo', ctx.el); if (i) i.textContent = 'Nomor: ' + (j > 1 ? nup4(n) + '–' + nup4(z) + ' (' + angka(j) + ' unit).' : nup4(n) + '.'); };
      jm.addEventListener('input', () => { segarKel(); segarNup(); }); na.addEventListener('input', segarNup); segarKel(); segarNup();
      const nilai = $('#f_nilai', ctx.el); nilai.addEventListener('input', () => { const d = nilai.value.replace(/\D/g, ''); nilai.value = d ? Number(d).toLocaleString('id-ID') : ''; });
      const tbl = $('#tbLokasi', ctx.el);
      if (tbl) tbl.onclick = e => {
        e.preventDefault();
        Ui.modal({ judul: 'Tambah Lokasi Baru', lebar: 'kecil', isi: '<div class="fe" hidden></div><div class="gp">' + Ui.fld('gedung', 'Gedung', '<input class="inp" id="f_gedung" maxlength="60" placeholder="Contoh: Gedung Utama">', { wajib: 1 }) + Ui.fld('ruangan', 'Ruangan', '<input class="inp" id="f_ruangan" maxlength="60" placeholder="Contoh: Aula Lt. 1">', { wajib: 1 }) + '</div>',
          tombol: [{ label: 'Batal', kelas: 'btn-g' }, { label: 'Simpan Lokasi', kelas: 'btn-p', aksi: (ev, mm) => {
            const g = $('#f_gedung', mm.el).value.trim(), r = $('#f_ruangan', mm.el).value.trim(), nama = g + ' - ' + r;
            return T('master.simpan', { jenis: 'lokasi', gedung: g, ruangan: r, aktif: true }, { sesudah: [['master.data', {}], ['auth.boot', {}]] })
              .then(() => Q('auth.boot', {})).then(bt => { Sesi.terapkanBoot(bt); const s = $('#f_lokasi', ctx.el); s.innerHTML = Ui.opsi(Sesi.master().lokasi, nama, 'Pilih lokasi penyimpanan'); s.value = nama; Ui.toast('Lokasi "' + nama + '" ditambahkan.'); return true; }, er => { Ui.galat(mm.el, er); return false; });
          } }] });
      };
      $('#f_kode_barang', f).addEventListener('input', e => { e.target.value = fmtKodeBarang(e.target.value); });
      Q('kodebarang.list', {}).then(r => { if (!ctx.basi()) pasangSaranKatalog(ctx.el, r.items || []); }).catch(() => {});
      f.addEventListener('submit', e => {
        e.preventDefault(); const v = n => $('#f_' + n, f).value.trim(), fl = {};
        ['nama', 'kategori', 'lokasi', 'kondisi'].forEach(n => { if (!v(n)) fl[n] = 'Wajib diisi.'; });
        if (!ubah) ['tahun', 'nilai', 'unit', 'penanggung_jawab'].forEach(n => { if (!v(n)) fl[n] = 'Wajib diisi.'; });
        if (v('tahun') && !/^\d{4}$/.test(v('tahun'))) fl.tahun = 'Tahun 4 digit, mis. 2025.';
        if (v('kode_unit') && !/^\d{3}$/.test(v('kode_unit'))) fl.kode_unit = 'Harus 3 digit, mis. 010.';
        if (v('kode_barang') && v('kode_barang').replace(/\D/g, '').length !== 10) fl.kode_barang = 'Harus 10 digit, mis. 3030101001.';
        const bil = (n, min) => { const x = v(n); return x === '' ? true : (/^\d+$/.test(x) && +x >= min); };
        if (!bil('jumlah', 1)) fl.jumlah = 'Bilangan bulat 1 atau lebih.';
        if (!bil('nup_awal', 1)) fl.nup_awal = 'Bilangan bulat 1 atau lebih.';
        ['jumlah_rusak', 'jumlah_hilang'].forEach(n => { if (!bil(n, 0)) fl[n] = 'Bilangan bulat 0 atau lebih.'; });
        if (ubah && b.jumlah > 1 && +(v('jumlah') || 1) < b.jumlah) fl.jumlah = 'Tidak boleh kurang dari ' + b.jumlah + ' (catat unit rusak/hilang di kolom di bawah).';
        if (Object.keys(fl).length) { Ui.galat(f, { fields: fl, message: 'Lengkapi isian yang ditandai.' }); return; }
        const p = { id: id || undefined, kode_unit: v('kode_unit'), kode_barang: v('kode_barang'), nama: v('nama'), kategori: v('kategori'), merek: v('merek'), nomor_seri: v('nomor_seri'), tahun: v('tahun'), nilai: v('nilai').replace(/\./g, ''), kondisi: v('kondisi'), status: b.status === 'Dipinjam' ? undefined : v('status'), lokasi: v('lokasi'), unit: v('unit'), penanggung_jawab: v('penanggung_jawab'), keterangan: v('keterangan'), jumlah: v('jumlah') || '1', nup_awal: v('nup_awal') || '1', jumlah_rusak: (+(v('jumlah') || 1) > 1 ? v('jumlah_rusak') || '0' : '0'), jumlah_hilang: (+(v('jumlah') || 1) > 1 ? v('jumlah_hilang') || '0' : '0') };
        if (foto) p.foto = { mime: foto.mime, data: foto.data }; else if (hapusFoto) p.hapus_foto = true;
        Ui.jalankan($('#simpan', f), async () => {
          const r = await T('barang.simpan', p, { sesudah: [['barang.list', {}], ['barang.detail', { id: '$id' }]] });
          if (r.jumlah === undefined || String(r.jumlah) !== String(p.jumlah) || String(r.nup_awal) !== String(p.nup_awal)) { Ui.toast('Data tersimpan, tetapi jumlah/NUP tidak ikut tersimpan: backend Apps Script belum diperbarui ke v1.5.2. Deploy ulang (Deploy → Kelola deployment → Edit → Versi baru).', 'bad'); location.hash = '#/barang/' + r.id; return; }
          Ui.toast(r.baru ? 'Barang ' + r.kode + ' berhasil ditambahkan.' : 'Perubahan tersimpan.');
          location.hash = '#/barang/' + r.id;
        }, f);
      });
    });
  }
});
/** Ketikan digit → 3.03.01.01.001 (1-2-2-2-3 digit, titik otomatis). */
function fmtKodeBarang(teks) {
  const d = String(teks || '').replace(/\D/g, '').slice(0, 10), g = [1, 2, 2, 2, 3], out = [];
  let i = 0; g.forEach(n => { if (i < d.length) { out.push(d.substr(i, n)); i += n; } });
  return out.join('.');
}

/** Saring katalog kode barang untuk saran: nama (atau awalan kode, jika angka) mengandung teks. Yang diawali teks didahulukan. */
function cariKatalog(items, teks, batas) {
  const q = String(teks || '').trim().toLowerCase(), maks = batas || 8;
  if (q.length < 3) return [];
  const angka = /^\d+$/.test(q);
  const cocok = items.filter(k => angka ? k.kode.replace(/\D/g, '').indexOf(q) === 0 : k.nama.toLowerCase().indexOf(q) >= 0);
  const awal = k => angka ? k.kode.replace(/\D/g, '').indexOf(q) === 0 : k.nama.toLowerCase().indexOf(q) === 0;
  return cocok.sort((a, b) => (awal(b) ? 1 : 0) - (awal(a) ? 1 : 0)).slice(0, maks);
}

/** Pasang saran nama barang dari katalog ke form. */
function pasangSaranKatalog(el, items) {
  const nama = $('#f_nama', el), kode = $('#f_kode_barang', el), box = $('#f_saran', el), tombol = $('#f_saranBtn', el);
  if (!nama || !kode || !box) return;
  const tampil = hasil => {
    box._hasil = hasil;
    if (!hasil.length) { box.hidden = true; return; }
    box.innerHTML = hasil.map((k, i) => '<div data-i="' + i + '"><span>' + esc(k.nama) + '</span> <span class="mono">' + esc(k.kode) + '</span></div>').join('');
    box.hidden = false;
  };
  nama.addEventListener('input', () => tampil(cariKatalog(items, nama.value, 15)));
  if (tombol) {
    tombol.addEventListener('mousedown', e => e.preventDefault());   // jaga fokus tetap di kolom nama
    tombol.addEventListener('click', () => {
      if (!box.hidden) { box.hidden = true; return; }
      nama.focus(); tampil(items.slice());
    });
  }
  box.addEventListener('mousedown', e => {
    const d = e.target.closest('[data-i]'); if (!d) return;
    e.preventDefault(); const k = (box._hasil || [])[+d.dataset.i]; if (!k) return;
    nama.value = k.nama; kode.value = k.kode; box.hidden = true;
  });
  nama.addEventListener('blur', () => setTimeout(() => { box.hidden = true; }, 150));
  nama.addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });
  kode.addEventListener('input', () => {
    if (nama.value.trim()) return;
    const k = items.find(x => x.kode === kode.value); if (k) nama.value = k.nama;
  });
}
