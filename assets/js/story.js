/* assets/js/story.js — Wrapped bergaya story: tiap slide digambar di canvas 1080x1920, jadi bisa langsung disimpan. */
(() => {
  const PINK = '#f6ddd2', LIME = '#efc66b', DARK = '#2a0e1c', BLUE = '#76213f', YEL = '#e98a68', CREAM = '#fbf4e8', ADMIN = /\/admin(\.html)?$/.test(location.pathname);
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const rank = a => Object.entries(a.reduce((o, k) => (k && (o[k] = (o[k] || 0) + 1), o), {})).sort((x, y) => y[1] - x[1]);
  const num = n => n.toLocaleString('id-ID');
  const load = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(fokus(i)); i.onerror = () => res(null); i.src = src; });

  function fokus(img) {
    const W = 200, H = Math.round(200 * img.height / img.width), k = document.createElement('canvas'); k.width = W; k.height = H;
    const g = k.getContext('2d'); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, px = (x, yy) => (yy * W + x) * 4, putih = (x, yy) => Math.min(d[px(x, yy)], d[px(x, yy) + 1], d[px(x, yy) + 2]) > 238;
    if (!putih(2, 2) || !putih(W - 3, 2)) return img;
    // bidang foto = baris/kolom yang sebagian besar bukan putih, ambil rentang terpanjang
    const rentang = (n, m, isi) => { let best = [0, n], len = 0, mulai = -1; for (let i = 0; i <= n; i++) { let c = 0; if (i < n) for (let j = 0; j < m; j++) c += isi(i, j) ? 0 : 1; if (c > m * .55) { if (mulai < 0) mulai = i; } else if (mulai >= 0) { if (i - mulai > len) { len = i - mulai; best = [mulai, i]; } mulai = -1; } } return best; };
    const [t, b] = rentang(H, W, (yy, x) => putih(x, yy)), [l, r] = rentang(W, b - t, (x, j) => putih(x, t + j));
    // sambungan dua foto: lompatan warna yang tajam di dekat tengah
    // dicari di bagian tengah: kolom yang warnanya berubah di hampir semua baris
    let jahit = 0, at = 0;
    for (let x = 75; x < 125; x++) { let n = 0, m = 0; for (let yy = Math.round(H * .2); yy < H * .65; yy++, m++) { let beda = 0; for (let ch = 0; ch < 3; ch++) beda += Math.abs(d[px(x, yy) + ch] - d[px(x + 1, yy) + ch]); if (beda > 18) n++; } if (n / m > jahit) { jahit = n / m; at = x + 1; } }
    const x0 = jahit > .7 ? at + 1 : l + 1, f = img.width / W, out = document.createElement('canvas');
    out.width = Math.max(1, Math.round((r - 1 - x0) * f)); out.height = Math.max(1, Math.round((b - t - 2) * f));
    out.getContext('2d').drawImage(img, x0 * f, (t + 1) * f, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  async function build(y) {
    const today = new Date().toLocaleDateString('en-CA'), inY = d => d && d.startsWith(y) && d <= today;
    const rs = records.filter(r => inY(r.date) && !/school/i.test(r.setlist)), tk = tickets.filter(t => inY(t.date) && t.status !== 'refund');
    const sh = tk.filter(t => t.type === 'SHOW'), lost = sh.filter(t => raffleOf(t.raffle) === 'lose'), win = sh.length - lost.length;
    const meet = [...rs.flatMap(r => extras(r).map(x => ({ kind: x.k, member: x.member, photo: x.photo, date: r.date }))), ...solo.filter(s => inY(s.date))];
    const excl = tk.filter(t => t.type !== 'SHOW' && raffleOf(t.raffle) !== 'lose' && (t.type === 'EXCLUSIVE' || tcat(t) === 'Video Call'));
    const jenis = t => /2[- ]?shot|two ?shot/i.test(t.name) ? 'Two Shot' : /^lane/i.test(t.lane || '') ? 'Video Call' : 'Meet and Greet';
    const qty = a => a.flatMap(t => Array(+t.bought || 1).fill(t));
    const cats = rank(excl.flatMap(t => Array(+t.bought || 1).fill(jenis(t))));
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
        .filter(t => inY(t.d) && t.n > 0 && (t.jenis === 'JKT48POINT' ? ['PAID', 'SETTLED'].includes(t.st) : t.st === 'PAID' && /point/i.test(t.cara)));
      if (rows.length) {
        uang = { top: Array(12).fill(0), pakai: Array(12).fill(0), kat: {} };
        rows.forEach(t => {
          const m = +t.d.slice(5, 7) - 1;
          if (t.jenis === 'JKT48POINT') { uang.top[m] += t.n; return; }
          const k = /bonus/i.test(t.cara) ? 'Bonus' : { SHOW: 'Tiket show', EXCLUSIVE: 'Exclusive', EVENT: 'Event' }[t.jenis] || 'Lainnya';
          uang.pakai[m] += t.n; uang.kat[k] = (uang.kat[k] || 0) + t.n;
        });
      }
    } catch (e) { uang = null; }

    await cardFonts(); await document.fonts.load('700 40px Caveat').catch(() => {});
    const slides = [];
    const slide = (bg, ink, badge, draw) => { const urutan = slides.length; slides.push(() => {
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
      let c = cv.getContext('2d');
      const gelap = bg === DARK || bg === BLUE, tinta = gelap ? '#ffffff' : DARK, aksen = gelap ? LIME : (bg === PINK || bg === YEL ? DARK : BLUE);
      const peta = k => k === DARK || k === '#1f3052' ? tinta : k === '#8a6f62' ? tinta + 'c0' : k === '#c4124a' || k === BLUE ? aksen : k;
      const box = (x, yy, w, h, color, r = 24) => { c.fillStyle = color === '#c9a57b3d' || color === '#f3b6c455' || color === '#ffffff66' ? tinta + '14' : color; c.beginPath(); c.roundRect(x, yy, w, h, r); c.fill(); };
      const text = (v, x, yy, size, color = DARK, w = 700, align = 'left', max = 880) => { c.textAlign = align; c.fillStyle = peta(color); fitFont(c, String(v), max, Math.max(size, 30), w); c.fillText(String(v), x, yy, max); };
      const tape = () => {};
      const bars = (rows, yy) => { const top = Math.max(1, ...rows.map(r => r[1])); rows.forEach(([k, n], i) => { const t = yy + i * 120; text(k, 80, t, 38, DARK, 700, 'left', 740); text(n + '×', 1000, t, 42, DARK, 900, 'right'); box(80, t + 24, 920, 22, tinta + '1f', 11); box(80, t + 24, 920 * n / top, 22, aksen, 11); }); };
      const chart = (vals, yy) => { const top = Math.max(1, ...vals); vals.forEach((n, i) => { const h = Math.max(8, n / top * 360); box(80 + i * 78, yy + 360 - h, 62, h, n === top ? aksen : tinta + '40', 10); text(MON_ID[i], 111 + i * 78, yy + 410, 24, DARK, 700, 'center', 70); }); };
      c.fillStyle = bg; c.fillRect(0, 0, 1080, 1920);
      // pola latar bergantian: titik, garis miring, kotak-kotak, lingkaran
      c.save(); c.strokeStyle = c.fillStyle = tinta + '16'; c.lineWidth = 3;
      const pola = urutan % 4;
      if (pola === 0) for (let q = 24; q < 1920; q += 48) for (let x = 24 + (q % 96 ? 24 : 0); x < 1080; x += 48) { c.beginPath(); c.arc(x, q, 4, 0, 7); c.fill(); }
      else if (pola === 1) for (let x = -1920; x < 1080; x += 54) { c.beginPath(); c.moveTo(x, 1920); c.lineTo(x + 1920, 0); c.stroke(); }
      else if (pola === 2) { for (let x = 0; x <= 1080; x += 72) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1920); c.stroke(); } for (let q = 0; q <= 1920; q += 72) { c.beginPath(); c.moveTo(0, q); c.lineTo(1080, q); c.stroke(); } }
      else for (let r = 90; r < 1500; r += 90) for (const [x, q] of [[1080, 0], [0, 1920]]) { c.beginPath(); c.arc(x, q, r, 0, 7); c.stroke(); }
      c.restore();
      text('Idoling Diary', 90, 140, 34, DARK, 900); text(`${nama} · ${y}`, 990, 140, 34, DARK, 700, 'right', 500);
      text(badge, 90, 278, 72, DARK, 900, 'left', 900); box(90, 308, 130, 14, aksen, 7);
      const utama = c, isi = document.createElement('canvas'); isi.width = 1080; isi.height = 1920;
      c = isi.getContext('2d');
      draw({ c, box, text, bars, chart, tape });
      c = utama;
      const a = isi.getContext('2d').getImageData(0, 0, 1080, 1920).data;
      let kiri = 1080, atas = 1920, kanan = 0, bawah = 0;
      for (let q = 0; q < 1920; q += 3) for (let x = 0; x < 1080; x += 3) if (a[(q * 1080 + x) * 4 + 3] > 12) { kiri = Math.min(kiri, x); kanan = Math.max(kanan, x + 3); atas = Math.min(atas, q); bawah = Math.max(bawah, q + 3); }
      if (kanan > kiri) {
        const w = kanan - kiri, h = bawah - atas, z = Math.min(900 / w, 1400 / h, 1.3);
        c.drawImage(isi, kiri, atas, w, h, (1080 - w * z) / 2, 370 + (1400 - h * z) / 2, w * z, h * z);
      }
      text('agaxx’s Idoling Diary', 90, 1835, 28, '#8a6f62', 700);
      return cv;
    }); };
    const big = (text, n, sub, ink) => { text(n, 72, 690, 240, ink, 900); text(sub, 80, 790, 44); };

    if (oshi) slide(PINK, DARK, 'Oshi tahun ini', ({ c, box, text, tape }) => {
      if (img) { const s = Math.min(img.width, img.height); c.save(); c.translate(540, 720); c.shadowColor = '#0005'; c.shadowBlur = 20; box(-290, -320, 580, 680, '#fff', 36); c.shadowBlur = 0; c.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, -260, -290, 520, 520); text(shot.date ? fmtDate(shot.date) : '', 0, 310, 40, '#111', 700, 'center'); c.restore(); tape(540, 405, .06); }
      const yy = img ? 1270 : 800;
      text(oshi, 80, yy, 130, DARK, 900);
      const n = meet.filter(m => m.member === oshi).length, e = exMem.find(m => m[0] === oshi);
      box(80, yy + 70, 920, 190, '#ffffff66'); text(`${n} momen 2-Shot dan Chekicha`, 120, yy + 145, 42); text(`${e ? e[1] : 0} tiket exclusive`, 120, yy + 215, 42);
    });
    if (sh.length) {
      slide(DARK, CREAM, 'Winrate theater', ({ box, text }) => {
        big(text, Math.round(win / sh.length * 1000) / 10 + '%', `dari ${sh.length} undian di ${y}`, BLUE);
        const cols = 8, h = Math.min(70, 700 / Math.ceil(sh.length / cols) - 14);
        sh.forEach((_, i) => box(80 + (i % cols) * 117, 880 + Math.floor(i / cols) * (h + 14), 101, h, i < win ? LIME : PINK, 12));
        text(`${win} menang, ${lost.length} kalah (perkiraan)`, 80, 1700, 36);
      });

    }
    const seen = rank(rs.flatMap(r => r.lineup || [])).slice(0, 10);
    if (seen.length) slide(YEL, DARK, 'Member sering ditonton', ({ box, text }) => {
      
      seen.forEach(([k, n], i) => { const t = 440 + i * 130; text(n + '×', 300, t, 80, '#c4124a', 900, 'right'); text(k, 350, t - 8, 48, DARK, 900, 'left', 600); });
    });
    if (events.length) slide(BLUE, CREAM, 'Event yang kamu ikuti', ({ box, text }) => {
      big(text, events.length, `event di ${y}`, BLUE);
      [...events].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).forEach((t, i) => { const q = 870 + i * 160; box(80, q, 920, 135, '#f3b6c455'); text(tname(t), 120, q + 62, 36, DARK, 900, 'left', 840); text(fmtDate(t.date), 120, q + 108, 28); });
    });
    const hari = {}; [...rs, ...solo.filter(s => inY(s.date)), ...excl, ...events].forEach(x => hari[x.date] = (hari[x.date] || 0) + 1);
    slide(CREAM, DARK, 'Kalender aktivitas', ({ box, text }) => {
      for (let m = 0; m < 12; m++) {
        text(MON_ID[m], 80, 425 + m * 92, 32);
        for (let d = 1; d <= new Date(+y, m + 1, 0).getDate(); d++) { const n = hari[`${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`] || 0; box(170 + (d - 1) % 16 * 52, 385 + m * 92 + Math.floor((d - 1) / 16) * 40, 40, 32, ['#3a2c2818', '#f3b6c4', '#e0668a', '#9d1040'][Math.min(3, n)]); }
      }
      text(`${rs.length + excl.length + events.length} aktivitas, ${new Set(rs.map(r => r.date)).size} hari di theater`, 80, 1680, 40);
      text(`${Object.keys(hari).length} tanggal, ${rs.length} show, ${qty(excl).length} tiket exclusive, ${events.length} event`, 80, 1600, 40);
    });
    if (sh.length) slide(PINK, DARK, 'Setlist: apply vs menang', ({ text }) => {
      text('apply', 780, 420, 34, BLUE, 700, 'right'); text('menang', 990, 420, 34, BLUE, 700, 'right');
      rank(sh.map(tname)).slice(0, 12).forEach(([k, n], i) => { const q = 510 + i * 100; text(k, 80, q, 38, DARK, 700, 'left', 580); text(n, 780, q, 44, DARK, 700, 'right'); text(n - lost.filter(t => tname(t) === k).length, 990, q, 44, '#c4124a', 700, 'right'); });
    });
    if (cats.length) slide(LIME, DARK, 'Exclusive', ({ box, text }) => {
      text(`${qty(excl).length} tiket di ${y}`, 540, 450, 60, '#1f3052', 900, 'center');
      cats.slice(0, 3).forEach(([j, total], i) => {
        const q = 560 + i * 390;
        text(j, 100, q, 52, '#c4124a'); text(total + '×', 980, q, 52, '#c4124a', 900, 'right'); box(100, q + 25, 880, 4, '#88888855', 0);
        rank(qty(excl.filter(t => jenis(t) === j)).map(t => t.member)).slice(0, 4).forEach(([k, n], m) => { text(k, 100, q + 100 + m * 66, 40); text(n + '×', 980, q + 100 + m * 66, 40, DARK, 700, 'right'); });
      });
    });
    if (uang) {
      const sum = a => a.reduce((x, n) => x + n, 0), total = sum(uang.pakai);
      slide(CREAM, DARK, 'Total top up', ({ box, text }) => {
        box(80, 480, 920, 1150, '#ffffff'); uang.top.forEach((n, i) => { text(MON_ID[i], 140, 570 + i * 75, 36); text(num(n) + ' P', 940, 570 + i * 75, 36, DARK, 700, 'right'); });
        text('Total', 140, 1550, 56, DARK, 900); text(num(sum(uang.top)) + ' P', 940, 1550, 56, DARK, 900, 'right', 600);
      });
      slide(BLUE, CREAM, 'Pengeluaran', ({ text, chart }) => {
        text(num(total), 80, 600, 130, '#c4124a', 900); text(`poin kepakai di ${y}`, 80, 680, 44); chart(uang.pakai, 760);
        Object.entries(uang.kat).sort((a, b) => b[1] - a[1]).forEach(([k, n], i) => { text(k, 80, 1310 + i * 75, 38); text(`${num(n)} (${Math.round(n / total * 100)}%)`, 1000, 1310 + i * 75, 38, DARK, 900, 'right', 600); });
      });
    } else slide(BLUE, CREAM, 'Bulan tersibuk', ({ text, chart }) => { const months = Array(12).fill(0); Object.entries(hari).forEach(([d, n]) => months[+d.slice(5, 7) - 1] += n); const m = months.indexOf(Math.max(...months)); big(text, MON_ID[m], `${months[m]} aktivitas`, BLUE); chart(months, 960); });
    // slide tiket: satu sobekan per show
    const warna = ['#f3b6c4', '#f2d675', '#a9d18e', '#b9a7e0', '#8cc4e8', '#f0b08a', '#e6e2d8'];
    const sets = rank(rs.map(r => r.setlist)).map(x => x[0]), urut = [...rs].sort((a, b) => b.date.localeCompare(a.date));
    for (let h = 0; h < urut.length; h += 26) slide(DARK, CREAM, `${y} Recap`, ({ c, box, text }) => {
      const bagian = urut.slice(h, h + 26), separuh = Math.ceil(bagian.length / 2);
      [bagian.slice(0, separuh), bagian.slice(separuh)].forEach((kol, k) => {
        const x = 85 + k * 465;
        // digambar dari bawah supaya sobekan di atasnya menimpa
        for (let i = kol.length - 1; i >= 0; i--) {
          const r = kol[i], q = i ? 370 + 250 + (i - 1) * 88 : 370, t = i ? 104 : 266;
          c.shadowColor = '#0006'; c.shadowBlur = 10; box(x, q, 445, t, warna[sets.indexOf(r.setlist) % 7], 4); c.shadowBlur = 0;
          if (i) { text(r.setlist, x + 18, q + 48, 28, '#111', 700, 'left', 270); text(fmtDate(r.date), x + 18, q + 82, 24, '#111'); text(r.seat, x + 425, q + 70, 48, '#111', 900, 'right', 130); }
          else { text(r.setlist, x + 18, q + 60, 44, '#111', 900, 'left', 410); text(fmtDate(r.date), x + 18, q + 120, 32, '#111'); text(r.sesi || '', x + 425, q + 120, 32, '#111', 700, 'right'); text('SEAT NUMBER', x + 425, q + 170, 26, '#111', 700, 'right'); text(r.seat, x + 425, q + 232, 60, '#111', 900, 'right'); }
        }
      });
    });
    // slide foto: polaroid, 12 per halaman
    const acara = eventShots().filter(t => inY(t.date));
    for (const [judul, list] of [['2-Shot Roulette', meet.filter(m => m.kind !== 'ck')], ['2-Shot Event', acara], ['Chekicha', meet.filter(m => m.kind === 'ck')]]) {
      const ada = list.filter(m => m.photo).sort((a, b) => a.date.localeCompare(b.date));
      const foto = await Promise.all(ada.map(m => load(m.photo)));
      const rapat = judul === '2-Shot Event', kol = rapat ? 5 : 3, n = kol * 3, w = rapat ? 176 : 292, t = rapat ? 330 : 440;
      for (let h = 0; h < ada.length; h += n) slide(DARK, CREAM, judul, ({ c, box, text }) => {
        ada.slice(h, h + n).forEach((m, i) => {
          const x = 78 + (i % kol) * (w + (rapat ? 11 : 16)), q = (rapat ? 480 : 370) + Math.floor(i / kol) * (t + 22), f = foto[h + i], fw = w - 20, fh = t - 80;
          c.shadowColor = '#0004'; c.shadowBlur = 12; box(x, q, w, t, '#fff', 3); c.shadowBlur = 0;
          if (f) { const k = Math.max(fw / f.width, fh / f.height), sw = fw / k, sh2 = fh / k; c.drawImage(f, (f.width - sw) / 2, (f.height - sh2) / 4, sw, sh2, x + 10, q + 10, fw, fh); }
          text(fmtDate(m.date), x + w / 2, q + t - 24, rapat ? 24 : 34, '#111', 700, 'center', fw);
        });
      });
    }
    slide(BLUE, CREAM, 'Tahunmu bareng JKT48', ({ c, box, text }) => {
      const per = j => rank(qty(excl.filter(t => jenis(t) === j)).map(t => t.member));
      const jumlah = j => (cats.find(x => x[0] === j) || ['', 0])[1];
      const milik = ['Meet and Greet', 'Two Shot', 'Video Call'].map(j => [(per(j).find(m => m[0] === oshi) || ['', 0])[1], j === 'Meet and Greet' ? 'MnG' : j]).filter(x => x[0]);
      const bulan = Array(12).fill(0); Object.entries(hari).forEach(([d, n]) => bulan[+d.slice(5, 7) - 1] += n);
      const sibuk = bulan.indexOf(Math.max(...bulan)), tgl = Object.keys(hari).sort(), seen = rank(rs.flatMap(r => r.lineup || []))[0];
      const kotak = (x, q, w, t, k, v, tengah) => { box(x, q, w, t, '#c9a57b3d', 14); const tx = tengah ? x + w / 2 : x + 24, al = tengah ? 'center' : 'left'; text(k, tx, q + 40, 24, '#8a6f62', 700, al, w - 30); text(v, tx, q + t - 24, tengah ? 52 : 38, '#1f3052', 900, al, w - 40); };
      c.translate(0, 70);
      if (img) { c.shadowColor = '#0005'; c.shadowBlur = 14; box(90, 318, 280, 330, '#fff', 4); c.shadowBlur = 0; const k = Math.max(256 / img.width, 306 / img.height); c.drawImage(img, (img.width - 256 / k) / 2, (img.height - 306 / k) / 4, 256 / k, 306 / k, 102, 330, 256, 306); }
      const x = img ? 400 : 100;
      text('Oshi tahun ini', x, 430, 28, '#c4124a'); text(oshi || '-', x, 497, 58, '#1f3052', 900, 'left', 980 - x);
      text(`${milik.reduce((a, m) => a + m[0], 0)}×`, x, 590, 82, '#1f3052', 900); text('tiket exclusive', x + 190, 588, 30);
      text(milik.map(m => `${m[0]} ${m[1]}`).join('  ·  '), x, 642, 30, DARK, 700, 'left', 980 - x);
      if (tgl.length) text(`${fmtDate(tgl[0])} sampai ${fmtDate(tgl[tgl.length - 1])}`, 95, 710, 28, '#8a6f62');
      kotak(90, 735, 442, 125, 'Hari di theater', `${new Set(rs.map(r => r.date)).size} hari`); kotak(548, 735, 442, 125, 'Winrate undian', sh.length ? Math.round(win / sh.length * 10000) / 100 + '%' : '-');
      kotak(90, 875, 442, 125, 'Bulan tersibuk', sibuk < 0 ? '-' : `${MON_ID[sibuk]} · ${bulan[sibuk]} kali`); kotak(548, 875, 442, 125, 'Member sering ditonton', seen ? `${seen[0]} ${seen[1]}×` : '-');
      [['Show', rs.length], ['Event', events.length], ['Video Call', jumlah('Video Call')], ['Two Shot', jumlah('Two Shot')], ['MnG', jumlah('Meet and Greet')]].forEach(([k, v], n) => kotak(90 + n * 182, 1020, 170, 140, k, v, true));
      [['MnG', 'Meet and Greet'], ['Video Call', 'Video Call'], ['Two Shot', 'Two Shot']].forEach(([k, j], n) => { const q = 1180 + n * 92, top = per(j)[0]; box(90, q, 900, 80, '#c9a57b3d', 14); text(`Top member ${k}`, 114, q + 50, 26, '#8a6f62'); text(top ? `${top[0]}  ${top[1]}×` : '-', 966, q + 51, 34, '#1f3052', 900, 'right', 540); });
      if (uang) { const sum = a => a.reduce((p, n) => p + n, 0); kotak(90, 1470, 442, 125, 'Total top up', num(sum(uang.top)) + ' P'); kotak(548, 1470, 442, 125, 'Pengeluaran', num(sum(uang.pakai)) + ' P'); }
      else { kotak(90, 1470, 442, 125, 'Setlist favorit', (rank(rs.map(r => r.setlist))[0] || ['-'])[0]); kotak(548, 1470, 442, 125, 'Momen foto', meet.length + acara.filter(t => t.photo).length); }
      c.translate(0, -70);
    });
    slides.oshi = oshi; slides.members = [...new Set([oshi, ...meet.map(m => m.member), ...exMem.map(m => m[0])].filter(Boolean))].sort();
    return slides;
  }

  document.head.insertAdjacentHTML('beforeend', `<style>#st{border:0;padding:0;background:transparent;max-width:100vw;max-height:100dvh;overflow:hidden}#st::backdrop{background:#000e}
  #st-w{position:relative;width:min(94vw,calc((100dvh - 70px) * .5625))}#st canvas{display:block;width:100%;border-radius:20px;cursor:pointer;touch-action:manipulation}
  #st-p{position:absolute;top:10px;left:14px;right:14px;display:flex;gap:4px}#st-p i{flex:1;height:3px;border-radius:3px;background:#8886}#st-p i.on{background:#fff;box-shadow:0 0 2px #000}
  #st-a{display:flex;justify-content:center;gap:8px;margin-top:8px}#st-a select{max-width:130px;border:0;border-radius:99px;padding:10px;background:#333;color:#fff;font:700 13px Inter,sans-serif}#st-a button{border:0;border-radius:99px;padding:10px 14px;background:#333;color:#fff;font:700 13px Inter,sans-serif;cursor:pointer}</style>`);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="st" aria-label="Wrapped story"><div id="st-w"><div id="st-c"></div><div id="st-p"></div><div id="st-a"><select id="st-o" aria-label="Pilih oshi"></select><button type="button" id="st-s">Simpan</button><button type="button" id="st-x">Tutup</button></div></div></dialog>');
  const dlg = $('st');
  let slides = [], at = 0, cv = null;
  const show = i => {
    at = Math.max(0, Math.min(slides.length - 1, i)); cv = slides[at]();
    cv.onclick = e => show(at + (e.offsetX < cv.clientWidth / 3 ? -1 : 1));
    $('st-c').replaceChildren(cv);
    $('st-p').innerHTML = slides.map((_, n) => `<i class="${n <= at ? 'on' : ''}"></i>`).join('');
  };
  $('wrap-btn').insertAdjacentHTML('afterend', '<button type="button" class="btn-s" id="st-open">Wrapped story</button>');
  const muat = async i => {
    slides = await build(String(calYear || new Date().getFullYear()));
    if (!slides.length) return alert('Belum ada data untuk dirangkum.');
    $('st-o').replaceChildren(...slides.members.map(m => new Option(m, m, false, m === slides.oshi)));
    show(i); if (!dlg.open) { dlg.showModal(); $('st-s').focus(); }
  };
  $('st-open').onclick = () => muat(0);
  $('st-o').onchange = e => { try { localStorage.setItem('kp_oshi', e.target.value); } catch (err) {} muat(at); };
  $('st-x').onclick = () => dlg.close();
  $('st-s').onclick = () => { const k = cv, f = `wrapped-${calYear || new Date().getFullYear()}-${at + 1}.png`; dlg.close(); openShare({ title: 'Bagikan Wrapped', formats: false, file: f, text: `JKT48 Wrapped ${calYear || new Date().getFullYear()}`, render: async () => k }); };
  dlg.onkeydown = e => { if (e.target.id === 'st-o') return; if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); };
})();
