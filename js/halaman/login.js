/* Halaman Masuk — email + kata sandi, atau Google (bila Client ID diatur admin). Login + boot + data dashboard = 1 panggilan. */
Router.daftar('masuk', {
  judul: 'Masuk',
  render(ctx) {
    const el = ctx.el, gcid0 = (function () { try { return localStorage.getItem('ik_gcid') || ''; } catch (e) { return ''; } })();
    el.innerHTML = '<div class="lgw"><div class="card lg-k"><div class="hd"><div class="logo logo-img"><img src="./img/logo-unsri.png" alt="Logo Universitas Sriwijaya"></div><h1>Inventaris BPU</h1><p>Inventaris Kantor</p></div>' +
      '<form id="fLogin" novalidate><div class="fe" hidden></div>' +
      Ui.fld('email', 'Email', '<input class="inp" id="f_email" type="email" inputmode="email" autocomplete="username" placeholder="nama@instansi.go.id" autocapitalize="none" spellcheck="false">') +
      '<div class="fld" data-f="sandi"><div class="row"><label class="lb" for="f_sandi">Kata Sandi</label><a href="#" id="lupa">Lupa sandi?</a></div><div class="ig"><input class="inp" id="f_sandi" type="password" autocomplete="current-password" placeholder="••••••••" style="padding-right:44px"><button type="button" class="ib mata" id="mata" aria-label="Tampilkan kata sandi">' + I('eye') + '</button></div><div class="er"></div></div>' +
      '<button class="btn btn-p" type="submit" id="masuk">Masuk</button></form>' +
      '<div id="gWrap" ' + (gcid0 ? '' : 'hidden') + '><div class="atau">atau</div><div id="gBtn" style="display:flex;justify-content:center;min-height:42px"></div></div>' +
      '<p class="ft">Sistem Manajemen Aset Terpusat • Inventaris BPU</p></div></div>';
    const f = $('#fLogin', el), em = $('#f_email', el), sa = $('#f_sandi', el), btn = $('#masuk', el);
    API.hangatkan('login');
    $('#mata', el).onclick = () => { const t = sa.type === 'password'; sa.type = t ? 'text' : 'password'; $('#mata', el).innerHTML = I(t ? 'eye-off' : 'eye'); };
    $('#lupa', el).onclick = e => { e.preventDefault(); Ui.modal({ judul: 'Lupa kata sandi', lebar: 'kecil', isi: '<p class="tx2">Hubungi admin inventaris untuk mereset kata sandi Anda. Admin dapat membuatkan kata sandi baru dari menu <b>Pengguna & Akses</b>.</p>', tombol: [{ label: 'Mengerti', kelas: 'btn-p' }] }); };
    try { const e0 = localStorage.getItem('ik_email'); if (e0) em.value = e0; } catch (e) { }
    (em.value ? sa : em).focus();
    function masukDengan(aksi, payload) {
      Data.hapusSemua();
      const muat = Halaman.dashboard.muat({ segmen: [], q: {} });
      return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(res => {
        Sesi.simpan(res.data.token, res.data.me);
        const boot = res.sesudah && res.sesudah[0];
        const lanjut = b => { Sesi.terapkanBoot(b); location.hash = '#/dashboard'; el.innerHTML = ''; Router.tampilkan(); };
        if (boot && boot.ok) lanjut(boot.data); else return API.panggil('auth.boot', {}).then(lanjut);
      });
    }
    f.addEventListener('submit', e => {
      e.preventDefault(); Ui.bersih(f);
      const email = em.value.trim(), sandi = sa.value, fl = {};
      if (!email) fl.email = 'Email wajib diisi.'; if (!sandi) fl.sandi = 'Kata sandi wajib diisi.';
      if (Object.keys(fl).length) { Ui.galat(f, { fields: fl }); return; }
      btn.classList.add('proses');
      masukDengan('auth.login', { email, sandi }).then(() => { try { localStorage.setItem('ik_email', email); } catch (e) { } }).catch(er => {
        btn.classList.remove('proses'); sa.value = '';
        Ui.galat(f, er.code === 'VALIDATION' ? er : { message: er.message }); sa.focus();
      });
    });
    // tombol Google bila Client ID tersedia
    const siapkanGoogle = cid => {
      if (!cid) return; $('#gWrap', el).hidden = false;
      muatSkrip('https://accounts.google.com/gsi/client').then(() => {
        google.accounts.id.initialize({ client_id: cid, callback: r => { btn.classList.add('proses'); masukDengan('auth.google', { idToken: r.credential }).catch(er => { btn.classList.remove('proses'); Ui.galat(f, { message: er.message }); }); } });
        google.accounts.id.renderButton($('#gBtn', el), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: Math.min(340, $('.lg-k', el).clientWidth - 56), locale: 'id' });
      }).catch(() => { $('#gWrap', el).hidden = true; });
    };
    if (gcid0) siapkanGoogle(gcid0);
    API.panggil('auth.config', {}, { diam: true }).then(c => { try { localStorage.setItem('ik_gcid', c.googleClientId || ''); } catch (e) { } if (c.googleClientId && c.googleClientId !== gcid0) siapkanGoogle(c.googleClientId); else if (!c.googleClientId) $('#gWrap', el).hidden = true; }).catch(() => { });
  }
});
