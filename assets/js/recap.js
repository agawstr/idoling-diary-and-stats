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
    p.push(big('Tirai ditutup', y, `${rs.length} show, ${seats.length} kursi, ${meet.length} momen foto.`, `<p class="kp-o"><label>Nama oshi<input id="kp-oshi" list="kp-mem" maxlength="40" value="${esc(ambil('kp_oshi'))}"></label><datalist id="kp-mem">${filterMembers().map(m => `<option value="${esc(m)}">`).join('')}</datalist>${ADMIN ? '<label>Nominal harga<select id="kp-harga"><option value="hide">Sembunyikan</option><option value="blur">Samarkan</option><option value="show">Tampilkan</option></select></label>' : ''}<button type="button" id="kp-save">Buat kartu lengkap</button></p>`));
    return p;
  }
  const ADMIN = /\/admin(\.html)?$/.test(location.pathname);
  const ambil = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  // isi sendiri; yang kosong tidak digambar
  const ME = {nama: 'agaxx', oshi: '', sejak: '', ofc: false};
  async function panjang(y) {
    const rs = records.filter(r => r.date.startsWith(y)), today = new Date().toLocaleDateString('en-CA');
    const harga = $('kp-harga') ? $('kp-harga').value : 'hide';
    const tk = tickets.filter(t => t.date.startsWith(y) && t.date <= today), sh = tk.filter(t => t.type === 'SHOW');
    const lose = sh.filter(t => raffleOf(t.raffle) === 'lose').length;
    const meet = [...rs.flatMap(extras), ...solo.filter(s => s.date.startsWith(y))];
    const ev = [...new Set(tk.filter(t => t.type !== 'SHOW' && t.used > 0 && ['OFC Event', 'Theater Event'].includes(tcat(t))).map(tname))];
    const top = a => rank(a).slice(0, 3).map(([k, n]) => [k, n + '×']);
    const sec = [
      ['Setlist paling sering ditonton', top(rs.map(r => r.setlist))],
      ['Paling sering di-apply', top(sh.map(tname))],
      ['Lotre (perkiraan)', sh.length ? [[`${sh.length - lose} menang, ${lose} kalah`, Math.round((sh.length - lose) / sh.length * 100) + '%']] : []],
      ['2-Shot dan Chekicha', top(meet.map(x => x.member))],
      ['Event', ev.map(n => [n, ''])]
    ];
    if (ADMIN) { // versi lengkap tanpa sensor, hanya di admin
      const sum = a => Object.entries(a.reduce((o, t) => (t.member && (o[t.member] = (o[t.member] || 0) + t.bought), o), {})).sort((x, z) => z[1] - x[1]);
      [['Video Call', ['Video Call']], ['2-Shot dan MnG (tiket)', BLUR_CATS.slice(1)]].forEach(([judul, cats]) => {
        const a = sum(tk.filter(t => cats.includes(tcat(t)) && raffleOf(t.raffle) !== 'lose' && t.status !== 'refund'));
        if (a.length) sec.push([judul, [...a.slice(0, 3).map(([k, n]) => [k, n + ' tiket']), ['Total', a.reduce((z, x) => z + x[1], 0) + ' tiket']]]);
      });
      const bulan = Array(12).fill(0);
      rs.forEach(r => bulan[+r.date.slice(5, 7) - 1] += r.harga || 0);
      const total = bulan.reduce((a, n) => a + n, 0);
      if (total && harga !== 'hide') sec.push(['Pengeluaran tiket show (yang tercatat)', [...bulan.map((n, i) => [MON_ID[i], n ? (harga === 'blur' ? '▒' : rupiah(n)) : '-']), ['Total', harga === 'blur' ? '▒' : rupiah(total)]]]);
    }
    const isi = sec.filter(x => x[1].length);
    ME.oshi = $('kp-oshi').value.trim().slice(0, 40);
    try { localStorage.setItem('kp_oshi', ME.oshi); } catch (e) {}
    const who = [ME.oshi && 'Oshi: ' + ME.oshi, ME.sejak && 'Member sejak ' + ME.sejak, ME.ofc && 'Official Fan Club'].filter(Boolean);
    await cardFonts();
    const W = 1080, H = 900 + who.length * 46 + isi.reduce((a, x) => a + 130 + x[1].length * 62, 0);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), ink = '#2a1420', red = '#c4124a';
    c.fillStyle = '#1b0912'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff1e6'; c.beginPath(); c.roundRect(50, 50, W - 100, H - 100, 40); c.fill();
    const text = (v, x, yy, size, color = ink, w = 700, align = 'left', max = 880) => {
      c.textAlign = align; c.fillStyle = color; fitFont(c, String(v), max, size, w); c.fillText(String(v), x, yy);
    };
    const sobek = yy => { c.setLineDash([16, 12]); c.strokeStyle = '#2a142055'; c.lineWidth = 3; c.beginPath(); c.moveTo(50, yy); c.lineTo(W - 50, yy); c.stroke(); c.setLineDash([]); };
    text('Kilas Panggung', 100, 150, 54, red, 800);
    text(y, 100, 310, 170, ink, 900);
    text(ME.nama, 980, 150, 36, ink, 700, 'right', 360);
    let yy = 370;
    who.forEach(v => { text(v, 100, yy, 30); yy += 46; });
    sobek(yy); yy += 70;
    const tgl = new Set([...rs, ...meet.filter(x => x.date)].map(x => x.date)).size;
    text(`${rs.length} show, ${meet.length} momen foto, ${tgl} tanggal`, 100, yy, 36);
    // satu titik per hari, satu baris per bulan
    const days = new Set(rs.map(r => r.date));
    for (let m = 0; m < 12; m++) {
      text(MON_ID[m], 100, yy + 57 + m * 26, 20);
      for (let d = 1; d <= new Date(+y, m + 1, 0).getDate(); d++) {
        c.fillStyle = days.has(`${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`) ? red : '#2a14201c';
        c.beginPath(); c.arc(175 + d * 26, yy + 50 + m * 26, 9, 0, 7); c.fill();
      }
    }
    yy += 380;
    isi.forEach(([judul, rows]) => {
      sobek(yy); text(judul, 100, yy + 75, 38, red, 800); yy += 130;
      rows.forEach(([a, b]) => { text(a, 100, yy, 32, ink, 700, 'left', b ? 720 : 880); if (b === '▒') { c.fillStyle = '#2a142033'; c.beginPath(); c.roundRect(820, yy - 28, 160, 32, 10); c.fill(); } else if (b) text(b, 980, yy, 32, ink, 900, 'right', 140); yy += 62; });
    });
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
