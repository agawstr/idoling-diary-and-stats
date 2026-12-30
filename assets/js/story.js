/* assets/js/story.js — Wrapped bergaya story: tiap slide digambar di canvas 1080x1920, jadi bisa langsung disimpan. */
(() => {
  const PINK = '#ff99d2', LIME = '#d4ff4a', DARK = '#121016', BLUE = '#3b2cf5', YEL = '#ffc93c', CREAM = '#fff6df', ADMIN = /\/admin(\.html)?$/.test(location.pathname);
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const rank = a => Object.entries(a.reduce((o, k) => (k && (o[k] = (o[k] || 0) + 1), o), {})).sort((x, y) => y[1] - x[1]);
  const num = n => n.toLocaleString('id-ID');
  const load = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

  async function build(y) {
    const today = new Date().toLocaleDateString('en-CA'), inY = d => d && d.startsWith(y) && d <= today;
    const rs = records.filter(r => inY(r.date)), tk = tickets.filter(t => inY(t.date) && t.status !== 'refund');
    const sh = tk.filter(t => t.type === 'SHOW'), lost = sh.filter(t => raffleOf(t.raffle) === 'lose'), win = sh.length - lost.length;
    const meet = [...rs.flatMap(r => extras(r).map(x => ({ member: x.member, photo: x.photo, date: r.date }))), ...solo.filter(s => inY(s.date))];
    const excl = tk.filter(t => t.type !== 'SHOW' && raffleOf(t.raffle) !== 'lose' && (t.type === 'EXCLUSIVE' || tcat(t) === 'Video Call'));
    const cats = rank(excl.flatMap(t => Array(+t.bought || 1).fill(tcat(t))));
    const exMem = rank(excl.flatMap(t => Array(+t.bought || 1).fill(t.member)));
    const events = tk.filter(t => ['OFC Event', 'Theater Event'].includes(tcat(t)) && raffleOf(t.raffle) !== 'lose' && +t.used > 0);
    if (!rs.length && !sh.length && !meet.length) return [];

    let me = {}; try { me = JSON.parse(get('kp_me')) || {}; } catch (e) {}
    const oshi = get('kp_oshi') || (ADMIN && me.oshi) || (rank(meet.map(m => m.member))[0] || exMem[0] || [''])[0];
    const shot = [...meet].reverse().find(m => m.member === oshi && m.photo);
    const img = await load(shot && shot.photo), nama = (ADMIN && me.nama) || 'agaxx';
    const months = Array(12).fill(0);
    [...rs, ...solo.filter(s => inY(s.date))].forEach(x => months[+x.date.slice(5, 7) - 1]++);

    // uang: hanya admin, dari data impor yang sama dengan Kilas Panggung
    let uang = null;
    if (ADMIN) try {
      const rows = JSON.parse(get('kp_uang') || '[]').map(([tgl, jenis, n, cara, st]) => ({ d: new Date(tgl).toLocaleDateString('en-CA'), jenis, n, cara, st }))
        .filter(t => inY(t.d) && ['PAID', 'SETTLED'].includes(t.st) && t.n > 0);
      if (rows.length) {
        uang = { top: Array(12).fill(0), pakai: Array(12).fill(0), kat: {} };
        rows.forEach(t => {
          const m = +t.d.slice(5, 7) - 1;
          if (t.jenis === 'JKT48POINT') { uang.top[m] += t.n; return; }
          const k = t.cara === 'BONUS_POINT' ? 'Bonus' : { SHOW: 'Tiket show', EXCLUSIVE: 'Exclusive', EVENT: 'Event' }[t.jenis] || 'Lainnya';
          uang.pakai[m] += t.n; uang.kat[k] = (uang.kat[k] || 0) + t.n;
        });
      }
    } catch (e) { uang = null; }

    await cardFonts();
    const slides = [];
    const slide = (bg, ink, badge, draw) => slides.push(() => {
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
      const c = cv.getContext('2d');
      const box = (x, yy, w, h, color, r = 28) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, yy, w, h, r); c.fill(); };
      const text = (v, x, yy, size, color = ink, w = 700, align = 'left', max = 920) => { c.textAlign = align; c.fillStyle = color; fitFont(c, String(v), max, size, w); c.fillText(String(v), x, yy, max); };
      const bars = (rows, yy) => { const top = Math.max(1, ...rows.map(r => r[1])); rows.forEach(([k, n], i) => { const t = yy + i * 120; text(k, 80, t, 38, ink, 700, 'left', 740); text(n + '×', 1000, t, 42, ink, 900, 'right'); box(80, t + 24, 920, 22, '#88888844', 11); box(80, t + 24, 920 * n / top, 22, ink, 11); }); };
      const chart = (vals, yy) => { const top = Math.max(1, ...vals); vals.forEach((n, i) => { const h = Math.max(8, n / top * 360); box(80 + i * 78, yy + 360 - h, 62, h, n === top ? LIME : '#ffffff55', 10); text(MON_ID[i], 111 + i * 78, yy + 410, 24, ink, 700, 'center', 70); }); };
      c.fillStyle = bg; c.fillRect(0, 0, 1080, 1920);
      text('JKT48 Wrapped', 80, 160, 40, ink, 900); text(y, 1000, 160, 40, ink, 900, 'right'); text(nama, 1000, 205, 28, ink, 700, 'right', 400);
      c.font = '900 36px Inter, sans-serif'; box(80, 320, c.measureText(badge).width + 64, 80, ink, 40); text(badge, 112, 373, 36, bg, 900);
      draw({ c, box, text, bars, chart });
      text('agaxx’s Idoling Diary', 80, 1840, 30, ink, 700);
      return cv;
    });
    const big = (text, n, sub, ink) => { text(n, 72, 690, 240, ink, 900); text(sub, 80, 790, 44); };

    if (oshi) slide(PINK, DARK, 'Oshi tahun ini', ({ c, box, text }) => {
      if (img) { const s = Math.min(img.width, img.height); c.save(); c.beginPath(); c.arc(340, 720, 260, 0, 7); c.clip(); c.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 80, 460, 520, 520); c.restore(); }
      const yy = img ? 1150 : 800;
      text(oshi, 80, yy, 130, DARK, 900);
      const n = meet.filter(m => m.member === oshi).length, e = exMem.find(m => m[0] === oshi);
      box(80, yy + 70, 920, 190, '#ffffff66'); text(`${n} momen 2-Shot dan Chekicha`, 120, yy + 145, 42); text(`${e ? e[1] : 0} tiket exclusive`, 120, yy + 215, 42);
    });
    if (rs.length) slide(LIME, DARK, 'Setlist paling sering ditonton', ({ box, text }) => {
      rank(rs.map(r => r.setlist)).slice(0, 3).forEach(([k, n], i) => { const t = 620 + i * 230; box(80, t, 920, 180, CREAM, 90); text(k, 140, t + 108, 50, DARK, 900, 'left', 690); text(n + '×', 940, t + 108, 46, DARK, 700, 'right'); });
    });
    if (sh.length) {
      slide(DARK, CREAM, 'Winrate theater', ({ box, text }) => {
        big(text, Math.round(win / sh.length * 1000) / 10 + '%', `dari ${sh.length} undian di ${y}`, LIME);
        const cols = 8, h = Math.min(70, 700 / Math.ceil(sh.length / cols) - 14);
        sh.forEach((_, i) => box(80 + (i % cols) * 117, 880 + Math.floor(i / cols) * (h + 14), 101, h, i < win ? LIME : PINK, 12));
        text(`${win} menang, ${lost.length} kalah (perkiraan)`, 80, 1700, 36);
      });
      if (lost.length) slide(BLUE, CREAM, 'Undian yang kalah', ({ text, bars }) => { big(text, lost.length + '×', 'tiket show belum tembus', LIME); bars(rank(lost.map(tname)).slice(0, 4), 920); });
    }
    const seen = rank(rs.flatMap(r => r.lineup || [])).slice(0, 5);
    if (seen.length) slide(YEL, DARK, 'Member sering ditonton', ({ box, text }) => {
      box(80, 480, 920, 930, BLUE, 48);
      seen.forEach(([k, n], i) => { const t = 610 + i * 175; text(n + '×', 300, t, 80, LIME, 900, 'right'); text(k, 350, t - 8, 48, CREAM, 900, 'left', 600); });
    });
    if (events.length) slide(BLUE, CREAM, 'Event yang kamu ikuti', ({ box, text }) => {
      big(text, events.length, `event di ${y}`, LIME);
      [...events].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).forEach((t, i) => { const q = 870 + i * 160; box(80, q, 920, 135, '#00000033'); text(tname(t), 120, q + 62, 36, CREAM, 900, 'left', 840); text(fmtDate(t.date), 120, q + 108, 28); });
    });
    if (cats.length) slide(LIME, DARK, 'Exclusive', ({ text, bars }) => {
      big(text, cats.reduce((a, x) => a + x[1], 0) + '×', `tiket exclusive di ${y}`, BLUE);
      bars(cats.slice(0, 4), 920);
      text('Paling sering', 80, 1470, 36); exMem.slice(0, 3).forEach(([k, n], i) => text(`${k} ${n}×`, 80, 1540 + i * 62, 42, DARK, 900));
    });
    if (uang) {
      const sum = a => a.reduce((x, n) => x + n, 0), total = sum(uang.pakai);
      slide(CREAM, DARK, 'Total top up', ({ box, text }) => {
        box(80, 480, 920, 1150, '#ffffff'); uang.top.forEach((n, i) => { text(MON_ID[i], 140, 570 + i * 75, 36); text(num(n) + ' P', 940, 570 + i * 75, 36, DARK, 700, 'right'); });
        text('Total', 140, 1550, 56, DARK, 900); text(num(sum(uang.top)) + ' P', 940, 1550, 56, DARK, 900, 'right', 600);
      });
      slide(BLUE, CREAM, 'Pengeluaran', ({ text, chart }) => {
        text(num(total), 80, 600, 130, LIME, 900); text(`poin kepakai di ${y}`, 80, 680, 44); chart(uang.pakai, 760);
        Object.entries(uang.kat).sort((a, b) => b[1] - a[1]).forEach(([k, n], i) => { text(k, 80, 1310 + i * 75, 38); text(`${num(n)} (${Math.round(n / total * 100)}%)`, 1000, 1310 + i * 75, 38, CREAM, 900, 'right', 600); });
      });
    } else slide(BLUE, CREAM, 'Bulan tersibuk', ({ text, chart }) => { const m = months.indexOf(Math.max(...months)); big(text, MON_ID[m], `${months[m]} aktivitas`, LIME); chart(months, 960); });
    slide(BLUE, CREAM, 'Tahunmu bareng JKT48', ({ box, text }) => {
      const top = rank(rs.flatMap(r => r.lineup || []))[0];
      [['Oshi', oshi || '-'], ['Show ditonton', rs.length], ['Winrate', sh.length ? Math.round(win / sh.length * 100) + '%' : '-'], ['Sering ditonton', top ? top[0] : '-'], ['Momen foto', meet.length], ['Tiket exclusive', cats.reduce((a, x) => a + x[1], 0)], ['Event', events.length], ['Setlist favorit', (rank(rs.map(r => r.setlist))[0] || ['-'])[0]]]
        .forEach(([k, v], i) => { const x = 80 + (i % 2) * 470, q = 480 + Math.floor(i / 2) * 270; box(x, q, 450, 240, '#ffffff1f'); text(k, x + 36, q + 75, 32, CREAM, 700, 'left', 380); text(v, x + 36, q + 175, 68, CREAM, 900, 'left', 380); });
    });
    return slides;
  }

  document.head.insertAdjacentHTML('beforeend', `<style>#st{border:0;padding:0;background:transparent;max-width:100vw;max-height:100dvh;overflow:hidden}#st::backdrop{background:#000e}
  #st-w{position:relative;width:min(94vw,calc(88dvh * .5625))}#st canvas{display:block;width:100%;border-radius:20px;cursor:pointer;touch-action:manipulation}
  #st-p{position:absolute;top:10px;left:14px;right:14px;display:flex;gap:4px}#st-p i{flex:1;height:3px;border-radius:3px;background:#8886}#st-p i.on{background:#fff;box-shadow:0 0 2px #000}
  #st-a{position:absolute;right:10px;bottom:10px;display:flex;gap:8px}#st-a button{border:0;border-radius:99px;padding:10px 14px;background:#000a;color:#fff;font:700 13px Inter,sans-serif;cursor:pointer}</style>`);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="st" aria-label="Wrapped story"><div id="st-w"><div id="st-c"></div><div id="st-p"></div><div id="st-a"><button type="button" id="st-s">Simpan</button><button type="button" id="st-x">Tutup</button></div></div></dialog>');
  const dlg = $('st');
  let slides = [], at = 0, cv = null;
  const show = i => {
    at = Math.max(0, Math.min(slides.length - 1, i)); cv = slides[at]();
    cv.onclick = e => show(at + (e.offsetX < cv.clientWidth / 3 ? -1 : 1));
    $('st-c').replaceChildren(cv);
    $('st-p').innerHTML = slides.map((_, n) => `<i class="${n <= at ? 'on' : ''}"></i>`).join('');
  };
  $('wrap-btn').insertAdjacentHTML('afterend', '<button type="button" class="btn-s" id="st-open">Wrapped story</button>');
  $('st-open').onclick = async () => { slides = await build(String(calYear)); if (!slides.length) return alert('Belum ada data untuk dirangkum.'); show(0); dlg.showModal(); };
  $('st-x').onclick = () => dlg.close();
  $('st-s').onclick = () => { const k = cv, f = `wrapped-${calYear}-${at + 1}.png`; dlg.close(); openShare({ title: 'Bagikan Wrapped', formats: false, file: f, text: `JKT48 Wrapped ${calYear}`, render: async () => k }); };
  dlg.onkeydown = e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); };
})();
