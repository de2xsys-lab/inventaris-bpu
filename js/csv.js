/* csv.js — baca & tulis berkas CSV untuk impor/ekspor barang. Pemisah ';' atau ',' (keduanya dibaca). */
const CSV = (() => {
  /** Kolom template. "k" = nama field yang dikirim ke server; "h" = judul kolom di berkas. */
  const KOLOM = [
    { k: 'kode_universitas', h: 'Kode Universitas', wajib: true, format: 'angka, mis. 24 (dicek, tidak disimpan)', contoh: '24' },
    { k: 'kode_unit', h: 'Kode Unit Kerja', wajib: true, format: '3 digit, nol di depan tetap ditulis', contoh: '110' },
    { k: 'tahun', h: 'Tahun Perolehan', wajib: true, format: '4 digit', contoh: '2025' },
    { k: 'kode_barang', h: 'Kode Barang', wajib: true, format: '10 digit, titik boleh (3.05.02.01.003)', contoh: '3050201003' },
    { k: 'lokasi', h: 'Nomor Ruangan', wajib: true, format: 'nama ruangan persis seperti di Pengaturan Master › Lokasi', contoh: 'Gedung Utama - Lt. 2' },
    { k: 'nup', h: 'NUP', wajib: true, format: 'angka; satu baris = satu unit', contoh: '0001' },
    { k: 'nama', h: 'Nama Barang', wajib: true, format: 'teks', contoh: 'Kursi Besi/Metal' },
    { k: 'kategori', h: 'Kategori', wajib: true, format: 'persis seperti di Pengaturan Master › Kategori', contoh: 'Mebel' },
    { k: 'unit', h: 'Unit Kerja', wajib: true, format: 'persis seperti di Pengaturan Master › Unit Kerja', contoh: 'Sekretariat' },
    { k: 'penanggung_jawab', h: 'Penanggung Jawab', wajib: true, format: 'teks', contoh: 'Sinta Dewi' },
    { k: 'kondisi', h: 'Kondisi', wajib: true, format: 'Baik / Rusak Ringan / Rusak Berat / Tidak Layak Pakai', contoh: 'Baik' },
    { k: 'merek', h: 'Merek', wajib: false, format: 'teks', contoh: '' },
    { k: 'nomor_seri', h: 'Nomor Seri', wajib: false, format: 'teks', contoh: '' },
    { k: 'nilai', h: 'Nilai', wajib: false, format: 'angka tanpa titik, mis. 1500000', contoh: '1500000' },
    { k: 'keterangan', h: 'Keterangan', wajib: false, format: 'teks bebas', contoh: '' }
  ];
  /** Nama lain yang juga diterima saat membaca header (huruf kecil). */
  const ALIAS = { kode_barang: ['kode barang universitas'], lokasi: ['ruangan', 'nomor ruangan'], kode_unit: ['kode unit'] };

  const pad = (s, n) => { s = String(s == null ? '' : s).trim(); return /^\d+$/.test(s) && s.length < n ? s.padStart(n, '0') : s; };
  const cocokHeader = (h) => {
    const t = String(h).replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ');
    return KOLOM.find(c => c.h.toLowerCase() === t || c.k === t || (ALIAS[c.k] || []).indexOf(t) >= 0);
  };

  /** Pecah teks CSV (mendukung tanda kutip dan baris baru di dalam sel). Mengembalikan [{ no, sel[] }]. */
  function pecah(teks, sep) {
    const out = []; let sel = [], f = '', q = false, no = 1, mulai = 1;
    teks = String(teks || '').replace(/^\uFEFF/, '');
    for (let i = 0; i < teks.length; i++) {
      const c = teks[i];
      if (q) {
        if (c === '"') { if (teks[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else { f += c; if (c === '\n') no++; }
      }
      else if (c === '"') q = true;
      else if (c === sep) { sel.push(f); f = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && teks[i + 1] === '\n') i++;
        sel.push(f); out.push({ no: mulai, sel }); sel = []; f = ''; no++; mulai = no;
      }
      else f += c;
    }
    if (f !== '' || sel.length) { sel.push(f); out.push({ no: mulai, sel }); }
    return out.filter(b => b.sel.some(x => String(x).trim() !== ''));
  }

  /** Baca berkas impor. Mengembalikan { galat: [], baris: [{ no, kode_universitas, ... }] }. */
  function urai(teks) {
    const teksBersih = String(teks || '').replace(/^\uFEFF/, '');
    const pertama = teksBersih.split(/\r?\n/).find(b => b.trim() !== '') || '';
    const sep = pertama.split(';').length > pertama.split(',').length ? ';' : ',';
    const data = pecah(teksBersih, sep);
    if (!data.length) return { galat: ['Berkas kosong.'], baris: [] };
    const peta = data[0].sel.map(cocokHeader);
    const galat = [];
    KOLOM.filter(c => c.wajib).forEach(c => { if (peta.indexOf(c) < 0) galat.push('Kolom "' + c.h + '" tidak ditemukan di baris pertama.'); });
    if (galat.length) return { galat, baris: [] };
    const baris = data.slice(1).map(b => {
      const o = { no: b.no };
      KOLOM.forEach(c => o[c.k] = '');
      peta.forEach((c, i) => { if (c) o[c.k] = String(b.sel[i] == null ? '' : b.sel[i]).trim(); });
      o.kode_unit = pad(o.kode_unit, 3);
      o.nup = pad(o.nup, 4);
      if (/^\d+$/.test(o.tahun)) o.tahun = Number(o.tahun);
      if (/^\d+$/.test(o.nup)) o.nup = Number(o.nup);
      o.nilai = o.nilai.replace(/\D/g, '');
      if (o.nilai) o.nilai = Number(o.nilai);
      return o;
    });
    return { galat: [], baris };
  }

  /** Tulis baris ke teks CSV: pemisah ';' (Excel Indonesia), BOM UTF-8, sel dengan ; " atau baris baru diberi tanda kutip. */
  function tulis(baris) {
    const sel = s => { s = s == null ? '' : String(s); return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return '\uFEFF' + baris.map(r => r.map(sel).join(';')).join('\r\n') + '\r\n';
  }

  /** Template impor: judul kolom + satu baris contoh (boleh dihapus di Excel). */
  function template() {
    return tulis([KOLOM.map(c => c.h), KOLOM.map(c => c.contoh)]);
  }

  /** Ekspor: satu baris per unit (NUP dipecah per unit), format sama dengan template agar bisa diimpor lagi. */
  function ekspor(items, univ) {
    const baris = [KOLOM.map(c => c.h).concat(['Kode Aset (info, tidak dibaca saat impor)'])];
    (items || []).forEach(b => {
      const jml = Math.max(1, Math.floor(Number(b.jumlah)) || 1), awal = Math.max(1, Math.floor(Number(b.nup_awal)) || 1);
      for (let n = 0; n < jml; n++) {
        baris.push([
          univ || '24', pad(b.kode_unit, 3), b.tahun || '', String(b.kode_barang || '').replace(/\D/g, ''), b.lokasi || '',
          String(awal + n).padStart(4, '0'), b.nama || '', b.kategori || '', b.unit || '', b.penanggung_jawab || '', b.kondisi || '',
          b.merek || '', b.nomor_seri || '', b.nilai === '' || b.nilai == null ? '' : b.nilai, b.keterangan || '', b.kode || ''
        ]);
      }
    });
    return tulis(baris);
  }

  return { KOLOM, urai, template, ekspor, tulis, pecah };
})();
