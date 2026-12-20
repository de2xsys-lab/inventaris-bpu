/* cetak.js — Cetak Label NUP di kertas stiker A4 (grid 3 × 10, 64 × 26,6 mm). Data dari barang.list.
   Logo (default: logo Unsri), kode universitas, dan template disimpan di browser ini (localStorage). Tidak butuh data tambahan di backend. */
const CETAK = {
  kunciLogo: 'inv.cetak.logo', kunciTpl: 'inv.cetak.tpl', kolom: 3, baris: 10, maksLogo: 200 * 1024, logoBawaan: './img/logo-unsri.png',
  tpl() {
    const bawaan = { prefix: '', mulai: 1, univ: '24', inisial: 'A M U', tampilRuang: true, kodeAset: false };
    try { return Object.assign(bawaan, JSON.parse(localStorage.getItem(this.kunciTpl)) || {}); } catch (e) { return bawaan; }
  },
  simpanTpl(t) { try { localStorage.setItem(this.kunciTpl, JSON.stringify(t)); return true; } catch (e) { return false; } },
  logoKustom() { try { return localStorage.getItem(this.kunciLogo) || ''; } catch (e) { return ''; } },
  logo() { return this.logoKustom() || this.logoBawaan; },
  simpanLogo(v) { try { if (v) localStorage.setItem(this.kunciLogo, v); else localStorage.removeItem(this.kunciLogo); return true; } catch (e) { return false; } },
  qrCache: new Map(),
  /** SVG QR untuk teks; hasil di-cache agar pratinjau dan cetak tidak menghitung ulang. */
  qr(teks) {
    if (this.qrCache.has(teks)) return Promise.resolve(this.qrCache.get(teks));
    return muatSkrip('./js/vendor/qrcode.js?v=1.4.3').then(() => {
      const q = qrcode(0, 'M'); q.addData(teks); q.make();
      const svg = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }).replace('<svg ', '<svg style="width:100%;height:100%;display:block" ');
      this.qrCache.set(teks, svg); return svg;
    });
  },
  /** Susun daftar label dari pilihan: [{ b (barang), dari (NUP awal), n (jumlah) }]. */
  daftarLabel(pilihan, t) {
    const out = [];
    pilihan.forEach(p => {
      for (let k = 0; k < p.n; k++) {
        const nup = p.dari + k;
        // Baris 1: kode universitas.kode unit.tahun (24.010.2026); baris 2: kode barang (3.10.01.02.001).
        const kodeUnit = [t.univ, p.b.kode_unit, p.b.tahun].map(x => x ? String(x) : '—').join('.');
        const kodeBarang = p.b.kode_barang || '—', ruang = p.b.lokasi || '';
        // Isi QR: Kode Univ.Unit.Tahun|Kode Barang|R:Ruang|NUP:0001|Nama Barang. Pemindai mencocokkannya ke data barang.
        const isi = [kodeUnit, kodeBarang, 'R:' + ruang, 'NUP:' + pad4(nup), p.b.nama];
        const data = (t.kodeAset ? [p.b.kode] : []).concat(isi).join('|');
        out.push({ kode: p.b.kode, kodeUnit, kodeBarang, ruang, nup, qr: (t.prefix || '') + data });
      }
    });
    return out;
  },
  /** Ukuran huruf (pt) terbesar agar teks muat satu baris dalam lebar maksMm (diukur di browser ini). */
  fitPt(teks, maksMm, maksPt, minPt) {
    const c = this._c || (this._c = document.createElement('canvas').getContext('2d'));
    c.font = 'bold 100px Arial, Helvetica, sans-serif';
    const lebar100 = c.measureText(String(teks || '')).width || 1;      // lebar pada 100 px
    const pt = maksMm / (lebar100 * (4 / 3) / 100 * 25.4 / 96);            // pt yang pas
    return Math.max(minPt, Math.min(maksPt, Math.floor(pt * 10) / 10));
  },
  /** HTML satu label, lebar kolom TETAP (mm) agar nama ruang yang panjang tidak merusak susunan:
      kolom 1 logo + AMU di bawahnya · kolom 2 kode unit, kode barang, RUANGAN, NUP · kolom 3 QR (setinggi label). */
  satu(k, logo, t) {
    const kotak = 'width:64mm;height:26.6mm;box-sizing:border-box;padding:1.2mm;border:.25mm solid #000;display:grid;grid-template-columns:14mm 24mm 22.6mm;grid-template-rows:1fr auto;overflow:hidden;gap:0;align-items:stretch;justify-items:stretch;font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;';
    const img = logo ? '<img src="' + logo + '" alt="" style="width:13mm;height:13mm;object-fit:contain;display:block">' : '';
    const logoSel = '<div style="grid-column:1;grid-row:1;display:flex;align-items:center;justify-content:center;min-height:0">' + img + '</div>';
    const amu = '<div style="grid-column:1;grid-row:2;align-self:center;text-align:center;font-weight:bold;font-size:9pt;letter-spacing:.12em;line-height:1;white-space:nowrap;overflow:hidden">' + esc(t.inisial || '') + '</div>';
    const ruangPt = this.fitPt(k.ruang, 22.8, 9, 4.5);
    const ruang = t.tampilRuang && k.ruang ? '<span style="font-size:5.5pt;line-height:1.1;margin-top:.8mm">RUANGAN :</span><b style="font-size:' + ruangPt + 'pt;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:clip">' + esc(k.ruang) + '</b>' : '';
    const teks = '<div style="grid-column:2;grid-row:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding-left:1mm;line-height:1.15;overflow:hidden">' +
      '<b style="font-size:8pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(k.kodeUnit) + '</b>' +
      '<b style="font-size:8pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(k.kodeBarang) + '</b>' + ruang + '</div>';
    const nup = '<div style="grid-column:2;grid-row:2;align-self:center;padding-left:1mm;font-weight:bold;font-size:8.5pt;line-height:1;white-space:nowrap">NUP : ' + pad4(k.nup) + '</div>';
    const qr = '<div style="grid-column:3;grid-row:1 / span 2;align-self:center;justify-self:center;width:21.6mm;height:21.6mm">' + k.svg + '</div>';
    return '<div class="lblA4" style="' + kotak + '">' + logoSel + amu + teks + nup + qr + '</div>';
  },
  /** HTML satu lembar A4 (30 kotak); kotak kosong untuk melewati stiker yang sudah terpakai. */
  lembar(kotak, logo, t) {
    const kertas = 'width:210mm;height:297mm;box-sizing:border-box;padding:11mm 0 0 7mm;display:grid;grid-template-columns:repeat(3,64mm);grid-auto-rows:26.6mm;column-gap:2mm;row-gap:1mm;background:#fff;color:#000;break-after:page;page-break-after:always;';
    return '<div class="kertas" style="' + kertas + '">' + kotak.map(k => k ? this.satu(k, logo, t) : '<div class="lblA4 kosong" style="width:64mm;height:26.6mm;box-sizing:border-box"></div>').join('') + '</div>';
  },
  /** Semua lembar (dengan QR) untuk pilihan dan template saat ini. */
  halaman(pilihan, t, logo) {
    const labels = this.daftarLabel(pilihan, t), per = this.kolom * this.baris;
    const urut = Array.from({ length: Math.max(0, t.mulai - 1) + labels.length }, (_, i) => i < t.mulai - 1 ? null : labels[i - (t.mulai - 1)]);
    const unik = [...new Set(labels.map(l => l.qr))];
    return Promise.all(unik.map(q => this.qr(q))).then(svgs => {
      const peta = new Map(unik.map((q, i) => [q, svgs[i]]));
      const kotak = urut.map(k => k ? Object.assign({}, k, { svg: peta.get(k.qr) }) : null);
      const hal = []; for (let i = 0; i < kotak.length; i += per) hal.push(kotak.slice(i, i + per));
      return { jumlahLabel: labels.length, jumlahHal: Math.max(1, hal.length), html: hal.map(h => this.lembar(h, logo, t)).join('') || this.lembar([], logo, t) };
    });
  }
};
function pad4(n) { return String(n).padStart(4, '0'); }

Router.daftar('cetak', {
  judul: 'Cetak Label', menu: 'cetak', kerangka: 'kartu', staf: true,
  muat() { return [['barang.list', {}]]; },
  render(ctx) {
    return Q('barang.list', {}).then(r => {
      if (ctx.basi()) return;
      const semua = r.items.slice().sort((a, b) => String(a.kode).localeCompare(String(b.kode)));
      const st = HST.cetak = Object.assign({ cari: '', pilih: {}, hal: 0 }, HST.cetak || {});
      const t = Object.assign(CETAK.tpl(), {}); let logo = CETAK.logo(), prevTimer = null, nomorBaru = 0;
      const sel = () => Object.keys(st.pilih).filter(id => st.pilih[id]).length;
      const pilihanAktif = () => semua.filter(b => st.pilih[b.id]).map(b => {
        const pn = st.pilih[b.id];
        return { b, dari: pn.dari, n: pn.n };
      });
      const baris = b => {
        const p = st.pilih[b.id], akhir = b.nup_awal + b.jumlah - 1, dari = p ? p.dari : b.nup_awal, n = p ? p.n : b.jumlah;
        return '<tr data-id="' + b.id + '"' + (p ? ' class="dipilih"' : '') + '><td class="c"><input type="checkbox" data-pilih="' + b.id + '"' + (p ? ' checked' : '') + ' aria-label="Pilih ' + esc(b.nama) + '"></td>' +
          '<td class="mono">' + esc(b.kode) + '</td><td>' + esc(b.nama) + (b.jumlah > 1 ? ' <span class="mut">· ' + angka(b.jumlah) + ' unit</span>' : '') + '</td>' +
          '<td>' + esc(b.lokasi || '') + '</td><td class="mono">' + pad4(b.nup_awal) + (b.jumlah > 1 ? '–' + pad4(akhir) : '') + '</td>' +
          '<td class="c"><input class="inp kecil" type="number" min="' + b.nup_awal + '" max="' + akhir + '" value="' + dari + '" data-dari="' + b.id + '" ' + (p ? '' : 'disabled') + ' aria-label="Dari NUP"></td>' +
          '<td class="c"><input class="inp kecil" type="number" min="1" max="' + b.jumlah + '" value="' + n + '" data-n="' + b.id + '" ' + (p ? '' : 'disabled') + ' aria-label="Jumlah label"></td></tr>';
      };
      const tabel = () => {
        const q = st.cari.trim().toLowerCase();
        const daftar = semua.filter(b => !q || (b.kode + ' ' + b.nama + ' ' + (b.lokasi || '')).toLowerCase().indexOf(q) >= 0);
        return daftar.length ? '<div class="tw"><table class="t"><thead><tr><th class="c"></th><th>Kode Aset</th><th>Nama Barang</th><th>Ruangan</th><th>NUP</th><th class="c">Dari NUP</th><th class="c">Jumlah label</th></tr></thead><tbody>' + daftar.map(baris).join('') + '</tbody></table></div>' : Ui.kosong('box', 'Barang tidak ditemukan', 'Coba kata kunci lain.');
      };
      const ringkas = () => {
        const n = pilihanAktif().reduce((s, p) => s + p.n, 0);
        return { n, hal: Math.ceil((t.mulai - 1 + n) / (CETAK.kolom * CETAK.baris)) || 0 };
      };
      const segarPratinjau = () => {
        const id = ++nomorBaru, pilih = pilihanAktif(), g = ringkas();
        const pra = $('#pra', ctx.el), info = $('#infoCetak', ctx.el);
        info.innerHTML = '<b>' + angka(g.n) + '</b> label · <b>' + angka(g.hal) + '</b> lembar A4 (' + CETAK.kolom * CETAK.baris + ' label per lembar)';
        $('#cetakA4', ctx.el).disabled = !g.n;
        if (!g.n) { pra.innerHTML = Ui.kosong('printer', 'Belum ada label dipilih', 'Centang barang di daftar untuk melihat pratinjau.'); return; }
        clearTimeout(prevTimer);
        prevTimer = setTimeout(() => CETAK.halaman(pilih, t, logo).then(h => {
          if (id !== nomorBaru || !ctx.el.contains(pra)) return;
          st.hal = Math.min(st.hal, h.jumlahHal - 1); const sekarang = h;
          const lem = sekarang.html.split('<div class="kertas"').slice(1).map(x => '<div class="kertas"' + x);
          pra.innerHTML = '<div class="pra-kertas">' + (lem[st.hal] || '') + '</div>';
          $('#halLbl', ctx.el).textContent = 'Lembar ' + (st.hal + 1) + ' dari ' + h.jumlahHal;
          $('#prevHal', ctx.el).disabled = st.hal <= 0; $('#nextHal', ctx.el).disabled = st.hal >= h.jumlahHal - 1;
        }), 120);
      };
      ctx.el.innerHTML = '<div class="ph"><div><h1>Cetak Label</h1><p class="sub">Label NUP untuk kertas stiker A4 · cetak langsung ke printer A4</p></div></div>' +
        '<div class="cetak-tata"><div class="card cetak-kiri"><div class="tool"><div class="cari">' + I('search') + '<input id="q" type="search" placeholder="Cari kode, nama, atau ruangan…" value="' + esc(st.cari) + '"></div>' +
        '<span class="mut" id="jmlPilih"></span></div><div id="daftarCetak">' + tabel() + '</div></div>' +
        '<div class="card cetak-kanan"><div class="pad"><h3 class="m-b">Pengaturan label</h3><div class="gp">' +
        Ui.fld('prefix', 'Awalan URL QR (opsional)', '<input class="inp" id="c_prefix" maxlength="200" placeholder="kosongkan: QR berisi data label" value="' + esc(t.prefix) + '">', { bantu: 'Kosongkan (disarankan). Jika diisi, ditempatkan di depan isi QR.' }) +
        '<label class="cek"><input type="checkbox" id="c_kodeaset"' + (t.kodeAset ? ' checked' : '') + '> Sertakan Kode Aset di QR</label>' + '<div class="fg">' + Ui.fld('univ', 'Kode Universitas', '<input class="inp" id="c_univ" maxlength="4" value="' + esc(t.univ) + '">', { bantu: 'Awalan baris 1 label: 24.010.2026' }) + Ui.fld('mulai', 'Mulai dari kotak', '<input class="inp" id="c_mulai" type="number" min="1" max="30" value="' + t.mulai + '">', { bantu: 'Lewati kotak yang sudah terpakai (1–30).' }) + Ui.fld('inisial', 'Teks baris bawah (kiri)', '<input class="inp" id="c_inisial" maxlength="30" placeholder="mis. A M U" value="' + esc(t.inisial) + '">', { bantu: 'Ditampilkan di kiri bawah label, seperti contoh.' }) + '</div>' +
        '<label class="cek"><input type="checkbox" id="c_ruang"' + (t.tampilRuang ? ' checked' : '') + '> Tampilkan ruangan</label>' +
        Ui.fld('logo', 'Logo instansi', '<div class="gap8"><input type="file" id="c_logo" accept="image/png,image/jpeg"><button class="btn btn-g sm" id="c_logoHapus" type="button"' + (CETAK.logoKustom() ? '' : ' hidden') + '>Kembali ke logo Unsri</button></div>', { bantu: 'Bawaan: logo Unsri. Ganti dengan PNG/JPG (maks. 200 KB), disimpan di browser ini.' }) +
        '<div class="gap8"><button class="btn btn-g" id="c_simpan" type="button">' + I('save') + 'Simpan template</button></div></div>' +
        '<h3 class="m-t m-b">Pratinjau</h3><div class="pra-bar"><button class="btn btn-g sm" id="prevHal" type="button">' + I('chev-l', 'sm') + '</button><span id="halLbl" class="mut"></span><button class="btn btn-g sm" id="nextHal" type="button">' + I('chev-r', 'sm') + '</button></div><div id="pra" class="pra"></div>' +
        '<div class="cetak-aksi"><p id="infoCetak" class="tx2"></p><div class="gap8"><button class="btn btn-g" id="kosongkan" type="button">Kosongkan pilihan</button><button class="btn btn-p" id="cetakA4" type="button">' + I('printer') + 'Cetak ke A4</button></div></div></div></div></div>';
      const tiap = () => { $('#jmlPilih', ctx.el).textContent = sel() + ' barang dipilih'; };
      tiap(); segarPratinjau();
      $('#q', ctx.el).addEventListener('input', e => { st.cari = e.target.value; $('#daftarCetak', ctx.el).innerHTML = tabel(); });
      /* Perubahan dicatat di tempat (tanpa render ulang tabel) agar input yang sedang difokus tidak terlepas dari DOM. */
      const barisDari = id => $('#daftarCetak', ctx.el).querySelector('tr[data-id="' + id + '"]');
      $('#daftarCetak', ctx.el).addEventListener('change', e => {
        const id = e.target.dataset.pilih || e.target.dataset.dari || e.target.dataset.n; if (!id) return;
        const b = semua.find(x => x.id === id), akhir = b.nup_awal + b.jumlah - 1, tr = barisDari(id), dariEl = tr.querySelector('[data-dari]'), nEl = tr.querySelector('[data-n]');
        if (e.target.dataset.pilih) {
          if (e.target.checked) { st.pilih[id] = { dari: b.nup_awal, n: b.jumlah }; }
          else delete st.pilih[id];
        } else if (st.pilih[id]) {
          const p = st.pilih[id];
          if (e.target.dataset.dari) { const v = Math.min(Math.max(parseInt(e.target.value, 10) || b.nup_awal, b.nup_awal), akhir); p.dari = v; p.n = Math.min(p.n, akhir - v + 1); }
          else { p.n = Math.min(Math.max(parseInt(e.target.value, 10) || 1, 1), akhir - p.dari + 1); }
        }
        const p = st.pilih[id];
        tr.classList.toggle('dipilih', !!p);
        dariEl.disabled = nEl.disabled = !p;
        dariEl.value = p ? p.dari : b.nup_awal; nEl.value = p ? p.n : b.jumlah;
        tiap(); segarPratinjau();
      });
      ctx.on('click', '#kosongkan', () => { st.pilih = {}; $('#daftarCetak', ctx.el).innerHTML = tabel(); tiap(); segarPratinjau(); });
      ctx.on('click', '#prevHal', () => { st.hal--; segarPratinjau(); });
      ctx.on('click', '#nextHal', () => { st.hal++; segarPratinjau(); });
      const bacaTpl = () => { t.kodeAset = $('#c_kodeaset', ctx.el).checked; t.univ = $('#c_univ', ctx.el).value.trim(); t.prefix = $('#c_prefix', ctx.el).value.trim(); t.mulai = Math.min(30, Math.max(1, parseInt($('#c_mulai', ctx.el).value, 10) || 1)); t.inisial = $('#c_inisial', ctx.el).value.trim(); t.tampilRuang = $('#c_ruang', ctx.el).checked; };
      ['#c_univ', '#c_prefix', '#c_mulai', '#c_inisial', '#c_ruang'].forEach(s => $(s, ctx.el).addEventListener('input', () => { bacaTpl(); segarPratinjau(); }));
      $('#c_ruang', ctx.el).addEventListener('change', () => { bacaTpl(); segarPratinjau(); });
      $('#c_kodeaset', ctx.el).addEventListener('change', () => { bacaTpl(); segarPratinjau(); });
      $('#c_logo', ctx.el).addEventListener('change', e => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > CETAK.maksLogo) { Ui.toast('Logo terlalu besar (maks. 200 KB).', 'bad'); e.target.value = ''; return; }
        const rd = new FileReader(); rd.onload = () => { logo = rd.result; CETAK.simpanLogo(logo); $('#c_logoHapus', ctx.el).hidden = false; segarPratinjau(); Ui.toast('Logo disimpan di browser ini.'); }; rd.readAsDataURL(f);
      });
      ctx.on('click', '#c_logoHapus', () => { CETAK.simpanLogo(''); logo = CETAK.logo(); $('#c_logo', ctx.el).value = ''; $('#c_logoHapus', ctx.el).hidden = true; segarPratinjau(); });
      ctx.on('click', '#c_simpan', () => { bacaTpl(); const ok = CETAK.simpanTpl(t); Ui.toast(ok ? 'Template disimpan.' : 'Gagal menyimpan template (penyimpanan browser penuh).', ok ? undefined : 'bad'); });
      ctx.on('click', '#cetakA4', () => {
        const pilih = pilihanAktif(); if (!pilih.length) return;
        bacaTpl(); CETAK.simpanTpl(t);
        CETAK.halaman(pilih, t, logo).then(h => {
          const c = $('#cetak'); c.className = 'a4'; c.innerHTML = h.html;
          setTimeout(() => window.print(), 80);
        }).catch(() => Ui.toast('Gagal menyiapkan label. Periksa koneksi lalu coba lagi.', 'bad'));
      });
    });
  }
});
