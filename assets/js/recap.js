/* assets/js/recap.js — "Kilas Panggung": rekap tahunan berbentuk sobekan tiket, satu cerita per lembar. Hanya index.html. */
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
    p.push(big('Tirai ditutup', y, `${rs.length} show, ${seats.length} kursi, ${meet.length} momen foto.`, '<p><button type="button" id="kp-save">Bagikan sebagai kartu</button></p>'));
    return p;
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
    if (e.target.id === 'kp-save') { dlg.close(); wrapped(); }
    else show(at + 1);
  };
  dlg.onkeydown = e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); };
})();
