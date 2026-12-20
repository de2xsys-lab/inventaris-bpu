/* Log Aktivitas (admin) — jejak tindakan pengguna, terbaru di atas */
Router.daftar('log', {
  judul: 'Log Aktivitas', menu: 'log', kerangka: 'tabel', cari: 'Cari aktivitas, pengguna, atau kode…',
  muat() { return [['log.list', { limit: 200 }]]; },
  render(ctx) {
    return Q('log.list', { limit: 200 }).then(r => {
      if (ctx.basi()) return;
      const st = HST.log = Object.assign({ jenis: '', hal: 1 }, HST.log || {}), jenis = Array.from(new Set(r.items.map(x => x.jenis))).sort();
      ctx.el.innerHTML = '<div class="ph"><div><h1>Log Aktivitas</h1><p class="sub">Riwayat tindakan pengguna pada sistem (200 aktivitas terbaru).</p></div><div class="aksi"><button class="btn" id="seg">' + I('refresh') + 'Segarkan</button></div></div><div class="card"><div class="tool"><select class="sel" id="fj" aria-label="Jenis">' + Ui.opsi(jenis, st.jenis, 'Semua jenis') + '</select></div><div id="tb"></div><div class="tf" id="tf"></div></div>';
      function gambar() {
        const q = ($('#cari') && $('#cari').value || '').toLowerCase(), it = r.items.filter(x => (!st.jenis || x.jenis === st.jenis) && (!q || [x.nama, x.aksi, x.kode, x.ringkasan, x.email].join(' ').toLowerCase().includes(q)));
        const n = Math.max(1, Math.ceil(it.length / 20)); if (st.hal > n) st.hal = n; const mulai = (st.hal - 1) * 20, hal = it.slice(mulai, mulai + 20);
        $('#tb', ctx.el).innerHTML = hal.length ? '<div class="tw"><table class="t"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Ringkasan</th></tr></thead><tbody>' + hal.map(x => '<tr><td style="white-space:nowrap">' + esc(tglWaktu(x.waktu)) + '</td><td>' + esc(x.nama) + '<div class="kd">' + esc(x.email) + '</div></td><td><span class="pill p-' + (BADGE_AKSI[x.badge] || BADGE_AKSI[x.aksi] || 'mute') + '">' + esc(x.aksi) + '</span></td><td>' + esc(x.ringkasan) + '</td></tr>').join('') + '</tbody></table></div>' : Ui.kosong('history', 'Tidak ada aktivitas');
        $('#tf', ctx.el).innerHTML = '<span>Menampilkan ' + hal.length + ' dari ' + it.length + ' aktivitas</span><div class="pg">' + Ui.pager(st.hal, it.length, 20) + '</div>';
      }
      gambar(); Shell.cariLangsung = () => { st.hal = 1; gambar(); };
      $('#fj', ctx.el).onchange = e => { st.jenis = e.target.value; st.hal = 1; gambar(); };
      ctx.on('click', '[data-hal]', (e, t) => { st.hal = +t.dataset.hal; gambar(); });
      $('#seg', ctx.el).onclick = e => Ui.jalankan(e.currentTarget, async () => { await Q('log.list', { limit: 200 }, { paksa: true }); Router.muatUlang(); });
    });
  }
});
