/* assets/js/recap.js — "Kilas Panggung": rekap tahunan berbentuk sobekan tiket, satu cerita per lembar. Di admin.html kartunya versi lengkap. */
(() => {
  const css = `
  #kp{border:0;padding:16px;background:transparent;width:min(400px,100%);max-height:100dvh;color:#2a1420}
  #kp::backdrop{background:rgba(12,4,10,.92)}
  .kp-t{background:#fff1e6;border-radius:18px;min-height:min(600px,78dvh);display:flex;flex-direction:column;overflow:hidden}
  .kp-b{flex:1;padding:28px 24px;cursor:pointer}
  .kp-b h2{margin:0 0 4px;font:700 34px/1.1 Caveat,cursive;color:#c4124a}
  .kp-n{font-size:clamp(64px,22vw,96px);font-weight:900;line-height:1;letter-spacing:-.04em;margin:24px 0 4px;overflow-wrap:anywhere}
  .kp-b p{margin:6px 0;line-height:1.5}
  .kp-l{list-style:none;padding:0;margin:22px 0}
  .kp-l li{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #2a142022;font-weight:700}
  .kp-m{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:24px;text-align:center;font-size:13px}
  .kp-m i{display:block;width:44px;height:44px;margin:0 auto 4px;border-radius:50%;background:rgba(196,18,74,var(--a));border:2px solid #c4124a}
  .kp-f{border-top:3px dashed #2a142055;padding:14px 16px;display:flex;align-items:center;gap:10px}
  .kp-f button{border:0;border-radius:99px;padding:10px 16px;font:700 14px inherit;background:#2a1420;color:#fff1e6;cursor:pointer}
  .kp-f button:disabled{opacity:.3}
  .kp-o label{display:block;font-weight:700;margin:12px 0}
  .kp-o input,.kp-o select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:2px solid #2a142055;border-radius:10px;background:#fff;color:#2a1420;font:500 16px inherit}
  #kp-save{margin-top:16px;border:0;border-radius:99px;padding:12px 20px;font:700 15px inherit;background:#c4124a;color:#fff;cursor:pointer}
  .kp-f span{flex:1;text-align:center;font-size:13px}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="kp" aria-label="Kilas Panggung"><div class="kp-t"><div class="kp-b" id="kp-b" aria-live="polite"></div>
    <div class="kp-f"><button type="button" id="kp-p">Kembali</button><span id="kp-i"></span><button type="button" id="kp-x">Tutup</button><button type="button" id="kp-n">Lanjut</button></div></div></dialog>`);

  const dlg = $('kp');
  let pages = [], at = 0;
  const rank = a => Object.entries(a.reduce((o, k) => (k && (o[k] = (o[k] || 0) + 1), o), {})).sort((x, y) => y[1] - x[1]);
  const list = a => `<ul class="kp-l">${a.slice(0, 3).map(([k, n]) => `<li><span>${esc(k)}</span><span>${n}×</span></li>`).join('')}</ul>`;
  const big = (title, n, text, extra = '') => `<h2>${title}</h2><div class="kp-n">${esc(n)}</div><p>${text}</p>${extra}`;

  function build(y) {
    const rs = records.filter(r => r.date.startsWith(y));
    if (!rs.length) return [];
    const months = Array(12).fill(0);
    rs.forEach(r => months[+r.date.slice(5, 7) - 1]++);
    const max = Math.max(...months);
    const seats = rank(rs.map(r => r.seat)), sets = rank(rs.map(r => r.setlist));
    const meet = [...rs.flatMap(extras), ...solo.filter(s => s.date.startsWith(y))];
    const mem = rank(meet.map(x => x.member));
    // sama dengan tab Tiket: tiket show tanpa status LOSE dihitung menang (perkiraan)
    const today = new Date().toLocaleDateString('en-CA');
    const tk = tickets.filter(t => t.type === 'SHOW' && t.date.startsWith(y) && t.date <= today);
    const lose = tk.filter(t => raffleOf(t.raffle) === 'lose').length, win = tk.length - lose;
    const p = [
      big(`Panggungmu di ${y}`, rs.length, 'kali duduk di teater. Ketuk untuk membuka sobekan berikutnya.'),
      `<h2>Lampu per bulan</h2><p>Makin pekat, makin sering kamu datang.</p><div class="kp-m">${months.map((n, i) => `<div><i style="--a:${n / max}"></i>${MON_ID[i]}<br><b>${n}</b></div>`).join('')}</div>`,
      big('Kursi langganan', seats[0][0], `${seats[0][1]} kali kamu duduk di sini, dari ${seats.length} kursi berbeda.`, list(seats.slice(1))),
      big('Setlist tahun ini', sets[0][1] + '×', `<b>${esc(sets[0][0])}</b> paling sering menemanimu.`, list(sets.slice(1)))
    ];
    if (mem.length) p.push(`<h2>Paling sering satu frame</h2><p>Gabungan 2-Shot dan Chekicha.</p>${list(mem)}<p>${meet.length} momen sepanjang ${y}.</p>`);
    if (tk.length) p.push(big('Hoki lotre', Math.round(win / tk.length * 100) + '%', `${win} menang, ${lose} kalah (perkiraan).`));
    p.push(big('Tirai ditutup', y, `${rs.length} show, ${seats.length} kursi, ${meet.length} momen foto.`, `<p class="kp-o"><label>Nama oshi<input id="kp-oshi" list="kp-mem" maxlength="40" value="${esc(ambil('kp_oshi') || dariImpor())}"></label><datalist id="kp-mem">${filterMembers().map(m => `<option value="${esc(m)}">`).join('')}</datalist>${ADMIN ? '<label>Nominal harga<select id="kp-harga"><option value="hide">Sembunyikan</option><option value="blur">Samarkan</option><option value="show">Tampilkan</option></select></label>' : ''}<label>Foto oshi (opsional)<input id="kp-foto" type="file" accept="image/*"></label><button type="button" id="kp-save">Buat kartu lengkap</button></p>`));
    return p;
  }
  const ADMIN = /\/admin(\.html)?$/.test(location.pathname);
  const ambil = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const dariImpor = () => { try { return ADMIN ? JSON.parse(ambil('kp_me') || '{}').oshi || '' : ''; } catch (e) { return ''; } };
  // isi sendiri; yang kosong tidak digambar
  const ME = {nama: 'agaxx', oshi: '', sejak: '', ofc: false};
  async function panjang(y) {
    if (ADMIN) try { const d = JSON.parse(ambil('kp_me') || '{}'); Object.assign(ME, {nama: d.nama || ME.nama, sejak: d.sejak ? fmtDate(d.sejak) : '', ofc: !!d.ofc}); } catch (e) {}
    const rs = records.filter(r => r.date.startsWith(y)), today = new Date().toLocaleDateString('en-CA');
    const harga = $('kp-harga') ? $('kp-harga').value : 'hide';
    const tk = tickets.filter(t => t.date.startsWith(y) && t.date <= today), sh = tk.filter(t => t.type === 'SHOW');
    const lose = sh.filter(t => raffleOf(t.raffle) === 'lose').length;
    const meet = [...rs.flatMap(extras), ...solo.filter(s => s.date.startsWith(y))];
    const ev = [...new Set(tk.filter(t => t.type !== 'SHOW' && t.used > 0 && ['OFC Event', 'Theater Event'].includes(tcat(t))).map(tname))].slice(0, 3);
    const top = a => rank(a).slice(0, 3).map(([k, n]) => [k, n + '×']);
    const sec = [
      ['Setlist paling sering ditonton', top(rs.map(r => r.setlist))],
      ['Paling sering di-apply', top(sh.map(tname))],
      ['Lotre (perkiraan)', sh.length ? [[`${sh.length - lose} menang, ${lose} kalah`, Math.round((sh.length - lose) / sh.length * 100) + '%']] : []],
      ['2-Shot dan Chekicha', top(meet.map(x => x.member))],
      ['Event', ev.map(n => [n, ''])]
    ];
    let uang = null, dompet = null;
    if (ADMIN) try {
      const rows = JSON.parse(ambil('kp_uang') || '[]').map(([tgl, jenis, n, cara, st]) => ({d: new Date(tgl).toLocaleDateString('en-CA'), jenis, n, cara, st}))
        .filter(t => t.d.startsWith(y) && t.n > 0 && (t.jenis === 'JKT48POINT' ? ['PAID', 'SETTLED'].includes(t.st) : t.st === 'PAID' && /point/i.test(t.cara)));
      if (rows.length) {
        dompet = {topup: 0, total: 0, bulan: Array(12).fill(0), kat: {}};
        rows.forEach(t => {
          if (t.jenis === 'JKT48POINT') { dompet.topup += t.n; return; }
          const k = /bonus/i.test(t.cara) ? 'Bonus' : {SHOW: 'Tiket show', EXCLUSIVE: 'Exclusive', EVENT: 'Event', OFC_RENEWAL: 'OFC', OFC_REGISTER: 'OFC'}[t.jenis] || 'Lainnya';
          dompet.kat[k] = (dompet.kat[k] || 0) + t.n; dompet.total += t.n; dompet.bulan[+t.d.slice(5, 7) - 1] += t.n;
        });
      }
    } catch (e) { dompet = null; }
    if (ADMIN) { // versi lengkap tanpa sensor, hanya di admin
      const sum = a => Object.entries(a.reduce((o, t) => (t.member && (o[t.member] = (o[t.member] || 0) + t.bought), o), {})).sort((x, z) => z[1] - x[1]);
      [['Video Call', ['Video Call']], ['2-Shot dan MnG (tiket)', BLUR_CATS.slice(1)]].forEach(([judul, cats]) => {
        const a = sum(tk.filter(t => cats.includes(tcat(t)) && raffleOf(t.raffle) !== 'lose' && t.status !== 'refund'));
        if (a.length) sec.push([judul, [...a.slice(0, 3).map(([k, n]) => [k, n + ' tiket']), ['Total', a.reduce((z, x) => z + x[1], 0) + ' tiket']]]);
      });
      const bulan = Array(12).fill(0);
      rs.forEach(r => bulan[+r.date.slice(5, 7) - 1] += r.harga || 0);
      const total = bulan.reduce((a, n) => a + n, 0);
      if (total && harga !== 'hide') uang = {bulan, total};
    }
    const isi = sec.filter(x => x[1].length);
    ME.oshi = $('kp-oshi').value.trim().slice(0, 40);
    try { localStorage.setItem('kp_oshi', ME.oshi); } catch (e) {}
    const who = [ME.oshi && 'Oshi: ' + ME.oshi, ME.sejak && 'Member sejak ' + ME.sejak, ME.ofc && 'Official Fan Club'].filter(Boolean);
    await cardFonts();
    const berkas = $('kp-foto').files[0];
    const foto = berkas ? await createImageBitmap(berkas).catch(() => null) : null;
    const W = 1080, H = 1920; // 9:16
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), ink = '#2a1420', red = '#c4124a';
    c.fillStyle = '#1b0912'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff1e6'; c.beginPath(); c.roundRect(40, 40, W - 80, H - 80, 40); c.fill();
    const text = (v, x, yy, size, color = ink, w = 700, align = 'left', max = 900) => {
      c.textAlign = align; c.fillStyle = color; fitFont(c, String(v), max, size, w); c.fillText(String(v), x, yy);
    };
    const balok = (x, yy, w, h, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, yy, w, h, 6); c.fill(); };
    const sobek = yy => { c.setLineDash([16, 12]); c.strokeStyle = '#2a142055'; c.lineWidth = 3; c.beginPath(); c.moveTo(40, yy); c.lineTo(W - 40, yy); c.stroke(); c.setLineDash([]); };
    text('Kilas Panggung', 90, 125, 50, red, 800);
    text(y, 90, 275, foto ? 130 : 150, ink, 900);
    text(ME.nama, 990, 125, 34, ink, 700, 'right', 360);
    who.forEach((v, n) => text(v, foto ? 770 : 990, 190 + n * 44, foto ? 24 : 28, ink, 700, 'right', foto ? 310 : 440));
    if (foto) {
      const s = Math.min(foto.width, foto.height);
      c.save(); c.beginPath(); c.arc(890, 222, 88, 0, 7); c.clip();
      c.drawImage(foto, (foto.width - s) / 2, (foto.height - s) / 2, s, s, 802, 134, 176, 176); c.restore();
    }
    sobek(320);
    // show + foto solo + tiket non-show yang tidak kalah/refund (tiket show sudah terhitung lewat riwayat)
    const aktif = {}, catat = d => { if (d) aktif[d] = (aktif[d] || 0) + 1; };
    rs.forEach(r => catat(r.date));
    solo.filter(s => s.date.startsWith(y)).forEach(s => catat(s.date));
    new Set(tk.filter(t => t.type !== 'SHOW' && raffleOf(t.raffle) !== 'lose' && t.status !== 'refund').map(t => t.date)).forEach(catat);
    const tgl = Object.keys(aktif).length;
    text(`${rs.length} show, ${meet.length} momen foto, ${tgl} tanggal`, 90, 385, 34);
    for (let m = 0; m < 12; m++) {
      text(MON_ID[m], 90, 437 + m * 27, 20);
      for (let d = 1; d <= new Date(+y, m + 1, 0).getDate(); d++) {
        const n = aktif[`${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`] || 0;
        c.fillStyle = ['#2a14201c', '#e58aa5', red, '#6d0a29'][Math.min(3, n)];
        c.beginPath(); c.arc(170 + d * 26, 430 + m * 27, 10, 0, 7); c.fill();
      }
    }
    sobek(760);
    // dua kolom: tiap bagian masuk ke kolom yang masih lebih pendek
    const col = [820, 820];
    isi.forEach(([judul, rows]) => {
      const k = col[0] <= col[1] ? 0 : 1, x = k ? 570 : 90;
      let yy = col[k];
      text(judul, x, yy, 30, red, 800, 'left', 420); yy += 48;
      rows.forEach(([a, b]) => { const maks = b ? 310 : 420; let nama = String(a); c.font = '700 20px Inter, sans-serif'; while (c.measureText(nama).width > maks - 10 && nama.length > 4) nama = nama.slice(0, -2) + '…'; text(nama, x, yy, 26, ink, 700, 'left', maks); if (b) text(b, x + 420, yy, 26, ink, 900, 'right', 110); yy += 41; });
      if (judul.startsWith('Lotre')) { const w = (sh.length - lose) / sh.length; balok(x, yy - 24, 420, 14, '#2a14201c'); balok(x, yy - 24, 420 * w, 14, red); yy += 24; }
      col[k] = yy + 24;
    });
    if (dompet && harga !== 'hide') {
      const samar = harga === 'blur', warna = ['#c4124a', '#6d0a29', '#e58aa5', '#e0912f', '#2a1420', '#8a7580'];
      const kat = Object.entries(dompet.kat).sort((a, b) => b[1] - a[1]), top = Math.max(...dompet.bulan, 1);
      sobek(1500);
      text('Pengeluaran', 90, 1548, 30, red, 800);
      if (samar) balok(790, 1522, 200, 30, '#2a142033');
      else text(`${rupiah(dompet.total)}  ·  top up ${rupiah(dompet.topup)}`, 990, 1548, 26, ink, 900, 'right', 640);
      let x = 90;
      kat.forEach(([k, n], i) => {
        const w = 900 * n / (dompet.total || 1); balok(x, 1568, w, 24, warna[i % 6]); x += w;
        const lx = 90 + (i % 3) * 300, ly = 1628 + Math.floor(i / 3) * 34;
        balok(lx, ly - 18, 18, 18, warna[i % 6]);
        text(`${k} ${Math.round(n / dompet.total * 100)}%`, lx + 28, ly, 22, ink, 700, 'left', 260);
      });
      dompet.bulan.forEach((n, m) => {
        const t = n ? Math.max(6, (samar ? .5 : n / top) * 120) : 3;
        balok(100 + m * 75, 1815 - t, 50, t, samar ? '#2a142033' : red);
        text(MON_ID[m], 125 + m * 75, 1848, 20, ink, 700, 'center', 60);
      });
    } else if (uang) {
      const top = Math.max(...uang.bulan), samar = harga === 'blur';
      sobek(1600);
      text('Pengeluaran tiket show', 90, 1655, 30, red, 800);
      if (samar) balok(790, 1630, 200, 30, '#2a142033'); else text(rupiah(uang.total), 990, 1655, 30, ink, 900, 'right', 300);
      uang.bulan.forEach((n, m) => {
        const t = n ? Math.max(6, (samar ? .5 : n / top) * 130) : 3; // samar: tinggi rata supaya nominal tak terbaca
        balok(100 + m * 75, 1815 - t, 50, t, samar ? '#2a142033' : red);
        text(MON_ID[m], 125 + m * 75, 1848, 20, ink, 700, 'center', 60);
      });
    }
    openShare({title: `Bagikan Kilas Panggung ${y}`, formats: false, file: `kilas-panggung-${y}.png`, text: `Kilas Panggung ${y}`, render: async () => cv});
  }

  function show(i) {
    at = Math.max(0, Math.min(pages.length - 1, i));
    $('kp-b').innerHTML = pages[at];
    $('kp-i').textContent = `${at + 1} dari ${pages.length}`;
    $('kp-p').disabled = !at; $('kp-n').disabled = at === pages.length - 1;
  }
  $('wrap-btn').insertAdjacentHTML('afterend', '<button type="button" class="btn-s" id="kp-open">Kilas Panggung</button>');
  $('kp-open').onclick = () => {
    pages = build(String(calYear));
    if (!pages.length) return alert('Belum ada show untuk dirangkum.');
    show(0); dlg.showModal();
  };
  $('kp-p').onclick = () => show(at - 1);
  $('kp-n').onclick = () => show(at + 1);
  $('kp-x').onclick = () => dlg.close();
  $('kp-b').onclick = e => {
    if (e.target.id === 'kp-save') { dlg.close(); panjang(String(calYear)); }
    else if (!e.target.closest('.kp-o')) show(at + 1);
  };
  dlg.onkeydown = e => { if (e.target.closest('.kp-o')) return; if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); };
})();
