/* assets/js/rekap-foto.js — Rekap foto (khusus admin): pilih foto sendiri, dibagi jadi beberapa halaman siap posting. */
(() => {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const select = list => el('select', {}, ...list.map(([v, t]) => new Option(t, v)));
  const all = () => [
    ...records.flatMap(r => extras(r).map(x => ({member: x.member, kind: x.k, date: r.date, photo: x.photo, setlist: r.setlist, from: 'teater', cat: x.k === 'ck' ? 'Cheki' : /birthday/i.test(x.label) ? 'Birthday 2-Shot' : '2-Shot Rulet'}))),
    ...solo.map(w => ({member: w.member, kind: w.kind, date: w.date, photo: w.photo, setlist: w.setlist, from: 'solo', cat: w.kind === 'ck' ? 'Cheki' : w.type === 'birthday' ? 'Birthday 2-Shot' : '2-Shot Rulet'})),
    ...eventShots().map(t => ({member: t.member, kind: 'ts', date: t.date, photo: t.photo, from: 'event', cat: 'Event', event: tname(t)}))
  ].filter(x => x.photo).sort((a, b) => a.date.localeCompare(b.date));

  const year = el('select', {}), month = el('select', {}), setlist = el('select', {}), member = el('select', {});
  const kind = select([['', '2-Shot & cheki'], ['ts', '2-Shot'], ['ck', 'Cheki']]);
  const from = select([['', 'Semua'], ['teater', 'Teater'], ['event', 'Event'], ['solo', 'Solo']]);
  const size = select([['1350', 'Feed 4:5'], ['1920', 'Story 9:16'], ['1080', 'Kotak 1:1'], ['land', 'Landscape 16:9']]);
  const per = select([['4', '4'], ['6', '6'], ['9', '9'], ['10', '10'], ['12', '12'], ['20', '20'], ['30', '30']]); per.value = '9';
  const theme = select([['collage', 'Kolase'], ['table', 'Meja'], ['hang', 'Gantungan'], ['night', 'Gantungan malam'], ['pink', 'Pink'], ['book', 'Krem'], ['dark', 'Gelap']]);
  const split = select([['', 'Tidak dipisah'], ['cat', 'Kategori (rulet, cheki, event)'], ['setlist', 'Setlist'], ['event', 'Nama event'], ['month', 'Bulan']]);
  let group = ''; // judul kelompok yang sedang digambar
  const groupOf = p => ({cat: p.cat, setlist: p.setlist || p.event || 'Lainnya', event: p.event || 'Di luar event', month: `${MON_ID[+p.date.slice(5, 7) - 1]} ${p.date.slice(0, 4)}`})[split.value] || '';
  const title = el('input', {type: 'text', maxLength: 40, placeholder: 'teks bebas (kosong = otomatis)'});
  const caps = el('input', {type: 'checkbox', checked: true});
  const crop = el('input', {type: 'checkbox', checked: true});
  const grid = el('div', {}), note = el('small', {}), out = el('div', {});
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;max-height:320px;overflow:auto';
  const NKEY = 'rekap_foto_tulisan', notes = el('details', {}), ticket = el('input', {type: 'checkbox', checked: true});
  let memo = {};
  try { memo = JSON.parse(localStorage.getItem(NKEY)) || {}; } catch (e) {}
  const every = el('input', {type: 'checkbox', checked: true});
  document.head.append(el('link', {rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap'}));
  const picked = new Map(); // foto -> data, urutan pilih = urutan di kartu
  let shown = [];
  const btn = (text, fn, cls = 'btn-s') => el('button', {type: 'button', className: cls, textContent: text, onclick: fn});
  const box = el('details', {className: 'pubopt'});
  box.append(el('summary', {textContent: 'Rekap foto'}), el('div', {className: 'pubopt-b'},
    el('label', {}, 'Tahun ', year), el('label', {}, 'Bulan ', month), el('label', {}, 'Setlist ', setlist), el('label', {}, 'Member ', member),
    el('label', {}, 'Jenis ', kind), el('label', {}, 'Dari ', from),
    btn('Pilih semua yang tampil', () => { shown.forEach(p => picked.set(p.photo, p)); paint(); }), btn('Kosongkan', () => { picked.clear(); paint(); }),
    note, grid, notes, el('label', {}, ticket, ' Selipkan sobekan tiket (tema Meja)'),
    el('label', {}, 'Judul ', title), el('label', {}, 'Ukuran ', size), el('label', {}, 'Pisah slide per ', split), el('label', {}, 'Foto per halaman ', per), el('label', {}, 'Tema ', theme),
    el('label', {}, every, ' Kolase: tanggal di semua foto'), el('label', {}, caps, ' Tulis nama member'), el('label', {}, crop, ' Cheki: foto member saja'), btn('Buat kartu', build, 'btn main'), out));
  document.querySelector('#view-crud .tools').append(box);

  function fill(sel, first, values, text = v => v) {
    const old = sel.value;
    sel.replaceChildren(new Option(first, ''), ...values.map(v => new Option(text(v), v)));
    sel.value = values.includes(old) ? old : '';
  }
  const uniq = list => [...new Set(list.filter(Boolean))].sort();
  function paint() {
    const order = [...picked.keys()];
    [...grid.children].forEach((b, i) => {
      const n = order.indexOf(shown[i].photo);
      b.style.borderColor = n < 0 ? 'transparent' : '#ff2a5f';
      b.lastChild.textContent = n < 0 ? '' : n + 1;
      b.setAttribute('aria-pressed', n >= 0);
    });
    notes.replaceChildren(el('summary', {textContent: 'Tulisan per foto (tema Meja)'}), ...[...picked.values()].map(p => {
      const i = el('input', {type: 'text', maxLength: 28, value: memo[p.photo] || '', placeholder: fmtDate(p.date)});
      i.oninput = () => { memo[p.photo] = i.value; try { localStorage.setItem(NKEY, JSON.stringify(memo)); } catch (e) {} };
      return el('label', {}, `${p.member.split(' ')[0]} `, i);
    }));
    note.textContent = `${picked.size} foto dipilih, ${shown.length} tampil. Nomor = urutan di kartu.`;
  }
  function refresh() {
    const list = all();
    fill(year, 'Semua tahun', uniq(list.map(p => p.date.slice(0, 4))));
    fill(month, 'Semua bulan', uniq(list.map(p => p.date.slice(5, 7))), m => MON_ID[+m - 1]);
    fill(setlist, 'Semua setlist', uniq(list.map(p => p.setlist)));
    fill(member, 'Semua member', uniq(list.map(p => p.member)));
    shown = list.filter(p => (!year.value || p.date.startsWith(year.value)) && (!month.value || p.date.slice(5, 7) === month.value) &&
      (!setlist.value || p.setlist === setlist.value) && (!member.value || p.member === member.value) &&
      (!kind.value || p.kind === kind.value) && (!from.value || p.from === from.value));
    grid.replaceChildren(...shown.map(p => {
      const b = el('button', {type: 'button', title: `${p.member}, ${fmtDate(p.date)}`}, el('img', {src: p.photo, alt: p.member, loading: 'lazy'}), el('b', {}));
      b.style.cssText = 'position:relative;padding:0;background:none;border:3px solid transparent;border-radius:8px';
      b.firstChild.style.cssText = 'width:64px;height:84px;object-fit:cover;display:block;border-radius:5px';
      b.lastChild.style.cssText = 'position:absolute;top:2px;left:4px;color:#fff;text-shadow:0 0 4px #000';
      b.onclick = () => { picked.has(p.photo) ? picked.delete(p.photo) : picked.set(p.photo, p); paint(); };
      return b;
    }));
    paint();
  }
  const heading = () => group || title.value.trim() || [setlist.value || member.value || 'rekap ngidol',
    month.value && MON_ID[+month.value - 1], year.value].filter(Boolean).join(' ');

  // cheki berbingkai (kamu kiri, member kanan): ambil panel kanan saja. Foto tanpa bingkai dikembalikan utuh.
  function memberOnly(im) {
    const w = im.width, h = im.height, cv = el('canvas', {width: w, height: h}), c = cv.getContext('2d', {willReadFrequently: true});
    c.drawImage(im, 0, 0);
    const px = c.getImageData(0, 0, w, h).data;
    const ink = (x, y) => { const i = (y * w + x) * 4; return Math.min(px[i], px[i + 1], px[i + 2]) < 245; };
    const share = (from, to, at) => { let n = 0; for (let v = from; v < to; v++) n += at(v) ? 1 : 0; return n / (to - from); };
    const longest = (len, test) => {
      let best = [0, 0], start = 0;
      for (let i = 0; i <= len; i++) if (i === len || !test(i)) { if (i - start > best[1] - best[0]) best = [start, i]; start = i + 1; }
      return best;
    };
    const x3 = Math.round(w * .03);
    if (share(Math.round(h * .1), Math.round(h * .6), y => ink(x3, y)) > .05) return im; // tepi kiri tidak putih: tanpa bingkai
    const [top, bottom] = longest(h, y => share(Math.round(w * .1), Math.round(w * .9), x => ink(x, y)) > .6);
    if (bottom - top < h * .25) return im;
    const [left, right] = longest(w, x => share(top, bottom, y => ink(x, y)) > .5);
    if (right - left < w * .6) return im;
    // foto melebar = dua panel; foto tegak = cuma member, jangan dibelah
    const mid = (right - left) / (bottom - top) > .85 ? Math.round((left + right) / 2) : left, out = el('canvas', {width: right - mid - 4, height: bottom - top - 4});
    out.getContext('2d').drawImage(im, mid + 2, top + 2, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }
  // gantungan: tali berlampu dengan polaroid dijepit. Ujung tali setinggi di kiri dan kanan, jadi nyambung antar slide.
  function hang(c, W, H, list, per, first) {
    const g = c.createRadialGradient(W / 2, H * .4, 100, W / 2, H / 2, Math.max(W, H) * .75);
    const night = theme.value === 'night';
    g.addColorStop(0, night ? '#5a1f3a' : '#c49a74'); g.addColorStop(1, night ? '#140a14' : '#4e3529');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // acak tapi tetap (sama tiap dibuat ulang)
    const rnd = i => { const v = Math.sin(i * 127.1 + 3) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(255,240,220,.07)' : 'rgba(60,35,20,.07)'; c.fillRect(rnd(i) * W, rnd(i + 9000) * H, 3, 3); }
    const leaf = (x, y, a, len) => {
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#8fa882';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len / 2, -len / 3, len, 0); c.quadraticCurveTo(len / 2, len / 3, 0, 0); c.fill(); c.restore();
    };
    const vine = (x, y, dx, dy) => { // sulur di pojok
      c.strokeStyle = '#718a66'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * 180, y + dy * 30, x + dx * 230, y + dy * 190); c.stroke();
      for (let i = 1; i < 8; i++) {
        const t = i / 8, px = x + dx * (360 * t * (1 - t) + 230 * t * t), py = y + dy * (60 * t * (1 - t) + 190 * t * t);
        leaf(px, py, Math.atan2(dy, dx) + (i % 2 ? 1 : -.7), 62 - i * 3);
      }
    };
    vine(-10, 10, 1, 1); vine(W + 10, 10, -1, 1);
    const heart = (x, y, z) => { c.fillStyle = 'rgba(255,214,220,.75)'; c.font = `${z}px serif`; c.textAlign = 'center'; c.fillText('\u2665', x, y); };
    [[.14, .11, 40], [.2, .07, 24], [.82, .12, 34], [.87, .08, 22]].forEach(([x, y, z]) => heart(W * x, H * y, z));
    const top = H * .17, land = W > H;
    const rows = land ? (per <= 4 ? 1 : per <= 12 ? 2 : 3) : Math.ceil(per / (per <= 12 ? 3 : per <= 20 ? 4 : 5)), cols = Math.ceil(per / rows);
    const rh = (H - top - 30) / rows, cw = W / cols, sag = Math.min(60, rh * .14);
    const rope = (x, r) => top + r * rh + 4 * sag * (x / W) * (1 - x / W);
    for (let r = 0; r < rows; r++) {
      c.strokeStyle = night ? '#a98a78' : '#4a3426'; c.lineWidth = 3; c.beginPath();
      for (let x = 0; x <= W; x += 20) x ? c.lineTo(x, rope(x, r)) : c.moveTo(x, rope(x, r));
      c.stroke();
      for (let x = 30; x < W; x += 48) { // lampu
        const y = rope(x, r) + 9, l = c.createRadialGradient(x, y, 0, x, y, 42);
        l.addColorStop(0, 'rgba(255,244,190,.95)'); l.addColorStop(.2, 'rgba(255,205,100,.55)'); l.addColorStop(1, 'rgba(255,190,80,0)');
        c.fillStyle = l; c.fillRect(x - 42, y - 42, 84, 84);
      }
    }
    list.forEach((p, i) => {
      const r = Math.floor(i / cols), n = Math.min(cols, list.length - r * cols);
      const x = W / 2 + (i % cols - (n - 1) / 2) * cw, tilt = [-4, 3, -2, 4, -3, 2][i % 6] * Math.PI / 180;
      const foot = caps.checked ? 78 : 48, maxW = cw * .86 - 20, maxH = rh - sag - foot - 30;
      const k = Math.min(maxW / p.img.width, maxH / p.img.height), w = p.img.width * k, h = p.img.height * k;
      const b = Math.max(6, w * .025), fw = w + 2 * b;
      c.save(); c.translate(x, rope(x, r)); c.rotate(tilt);
      c.shadowColor = 'rgba(30,15,5,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
      c.fillStyle = '#fffdf8'; c.fillRect(-fw / 2, 18 - b, fw, h + foot + b);
      c.shadowColor = 'transparent';
      c.drawImage(p.img, -w / 2, 18, w, h);
      c.fillStyle = '#2b2a4c'; c.textAlign = 'center';
      const lines = [fmtDate(p.date), ...(caps.checked ? [p.member.split(' ')[0]] : [])];
      lines.forEach((t, j) => { fitTxt(c, t, fw - 12, 32, 700, 'Caveat', 14); c.fillText(t, 0, h + 48 + j * 30, fw - 12); });
      c.fillStyle = '#b9854f'; c.fillRect(-9, -16, 18, 46); // jepit kayu
      c.fillStyle = '#6b4a2c'; c.fillRect(-9, 2, 18, 5);
      c.restore();
    });
    if (!first) { // slide lanjutan: rentang tanggal di ruang judul
      const a = fmtDate(list[0].date), z = fmtDate(list[list.length - 1].date);
      c.fillStyle = '#fff6e8'; c.textAlign = 'center'; c.font = '700 64px Caveat'; c.fillText(a === z ? a : `${a} - ${z}`, W / 2, top * .68);
    }
    if (first) {
      c.fillStyle = '#fff6e8'; c.textAlign = 'center';
      fitTxt(c, heading(), W * .56, land ? 120 : 140, 700, 'Caveat');
      // judul seperti tali dibentuk: bayangan, benang pink tebal, lalu kilau tipis
      const t = heading(), x = W / 2, y = top * .72;
      c.save(); c.lineJoin = c.lineCap = 'round';
      c.shadowColor = 'rgba(30,10,10,.55)'; c.shadowBlur = 10; c.shadowOffsetY = 8;
      c.strokeStyle = '#d9607f'; c.lineWidth = 9; c.strokeText(t, x, y);
      c.shadowColor = 'transparent';
      c.fillStyle = '#f08ca5'; c.fillText(t, x, y);
      c.setLineDash([7, 9]); c.strokeStyle = 'rgba(255,230,235,.85)'; c.lineWidth = 2; c.strokeText(t, x, y);
      c.restore();
    }
  }
  // meja kayu dengan polaroid bertumpuk; foto pilihan pertama jadi favorit (besar, paling atas)
  function table(c, W, H, list, first, cover) {
    let s = 7 + list.length;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#6b4630'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { // serat kayu
      const x = R() * W - 200, y = R() * H;
      c.strokeStyle = i % 2 ? 'rgba(35,18,8,.22)' : 'rgba(190,140,95,.14)'; c.lineWidth = R() * 3 + .5;
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 150, y + R() * 14 - 7, x + 300, y + R() * 14 - 7, x + 300 + R() * 400, y); c.stroke();
    }
    const shadow = () => { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 20; c.shadowOffsetX = 6; c.shadowOffsetY = 11; };
    const top = H * .15, fav = first && list.length > 2 ? list[0] : null, rest = fav ? list.slice(1) : list;
    // cari grid yang cukup; sel di tengah dikosongkan untuk foto favorit supaya tidak ada foto yang hilang
    const fw = Math.min(W * .4, (H - top) * .42), mx = W / 2, my = top + (H - top) * .48;
    let cells = [], cw, ch;
    for (let cols = 2; cells.length < rest.length; cols++) {
      cw = (W - 60) / cols;
      const rows = Math.max(1, Math.round((H - top - 40) / (cw * 1.25)));
      ch = (H - top - 40) / rows; cells = [];
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const x = 30 + (k + .5) * cw, y = top + (r + .5) * ch;
        if (!fav || Math.abs(x - mx) > fw * .62 || Math.abs(y - my) > fw * .74) cells.push([x, y]);
      }
    }
    const polaroid = (p, x, y, w, a) => {
      const h = w * 1.12, b = w * .025, foot = w * .2;
      c.save(); c.translate(x, y); c.rotate(a); shadow();
      c.fillStyle = '#f4efe4'; c.fillRect(-w / 2 - b, -(h + foot) / 2 - b, w + 2 * b, h + foot + b);
      c.shadowColor = 'transparent';
      const m = p.img, k = Math.max(w / m.width, h / m.height), sw = w / k, sh = h / k;
      c.drawImage(m, (m.width - sw) / 2, (m.height - sh) / 3, sw, sh, -w / 2, -(h + foot) / 2, w, h);
      const t = (memo[p.photo] || '').trim() || (caps.checked ? p.member.split(' ')[0] + ', ' : '') + fmtDate(p.date);
      c.fillStyle = '#29253d'; c.textAlign = 'center'; fitTxt(c, t, w, Math.round(w * .11), 700, 'Caveat', 12);
      c.fillText(t, 0, (h + foot) / 2 - foot * .25, w); c.restore();
    };
    const pw = Math.min(cw * 1.02, ch * .8);
    rest.forEach((p, i) => {
      const [x, y] = cells[Math.floor(i * cells.length / rest.length)];
      polaroid(p, x + (R() - .5) * cw * .14, y + (R() - .5) * ch * .08, pw * (.94 + R() * .08), (R() - .5) * .28);
    });
    if (fav) polaroid(fav, mx, my, fw, .03);
    const shows = records.filter(r => (!year.value || r.date.startsWith(year.value)) && (!month.value || r.date.slice(5, 7) === month.value) && (!setlist.value || r.setlist === setlist.value)).sort((a, b) => b.date.localeCompare(a.date));
    if (ticket.checked && cover && shows[0]) {
      const r = shows[0];
      c.save(); c.translate(W - 230, H - 105); c.rotate(-.09); shadow(); c.fillStyle = '#efb4cf'; c.fillRect(-185, -70, 370, 140); c.shadowColor = 'transparent';
      c.fillStyle = '#26222a'; c.textAlign = 'left'; c.font = '600 18px sans-serif'; c.fillText('JKT48 THEATER', -160, -36);
      c.font = 'italic 700 32px Georgia'; c.fillText(r.setlist, -160, 10, 320);
      c.font = '600 24px sans-serif'; c.fillText(fmtDate(r.date), -160, 48); c.textAlign = 'right'; c.fillText(r.seat || '', 160, 48); c.restore();
    }
    for (let i = 0; i < W * H / 25; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; c.fillRect(R() * W, R() * H, 2, 2); }
    if (first) { c.fillStyle = '#f7ead6'; c.textAlign = 'center'; fitTxt(c, heading(), W - 100, 116, 700, 'Caveat'); c.fillText(heading(), W / 2, top * .65); }
  }
  // kolase: satu foto besar, delapan di sekelilingnya; bingkai tipis, bawah tebal, tanggal spidol
  const SLOTS = { // x, y, lebar, tinggi foto (bagian dari kartu), miring
    wide: [[.5, .33, .42, .52, 0], [.12, .19, .18, .31, .06], [.88, .19, .18, .31, -.06], [.17, .5, .18, .31, -.04], [.83, .5, .18, .31, .04],
      [.12, .81, .18, .31, .04], [.88, .81, .18, .31, -.04], [.375, .815, .23, .31, -.02], [.625, .815, .23, .31, .02]],
    tall: [[.5, .45, .56, .45, 0], [.18, .14, .29, .22, -.08], [.5, .11, .29, .19, .02], [.82, .14, .29, .22, .08], [.12, .45, .24, .23, .06],
      [.88, .45, .24, .23, -.06], [.18, .83, .29, .24, .05], [.5, .84, .29, .22, -.02], [.82, .83, .29, .24, -.05]]
  };
  function collage(c, W, H, list) {
    // latar: foto utama diburamkan (diperkecil lalu dibesarkan lagi)
    const tiny = el('canvas', {width: 32, height: 32}), m0 = list[0].img;
    tiny.getContext('2d').drawImage(m0, 0, 0, 32, 32);
    c.imageSmoothingQuality = 'high'; c.drawImage(tiny, -60, -60, W + 120, H + 120);
    c.fillStyle = 'rgba(20,10,10,.45)'; c.fillRect(0, 0, W, H);
    const slots = SLOTS[W > H ? 'wide' : 'tall'];
    list.map((p, i) => [p, slots[i], i]).reverse().forEach(([p, [x, y, sw, sh, a], i]) => {
      const w = W * sw, h = H * sh, b = w * .025, foot = Math.max(34, h * .13), date = every.checked || !i;
      c.save(); c.translate(W * x, H * y); c.rotate(a);
      c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 18; c.shadowOffsetY = 8;
      c.fillStyle = '#fbf8f0'; c.fillRect(-w / 2 - b, -(h + foot) / 2 - b, w + 2 * b, h + foot + b);
      c.shadowColor = 'transparent';
      const m = p.img, k = Math.max(w / m.width, h / m.height), cw = w / k, ch = h / k;
      c.drawImage(m, (m.width - cw) / 2, (m.height - ch) * .25, cw, ch, -w / 2, -(h + foot) / 2, w, h);
      if (date) {
        const [yy, mm, dd] = p.date.split('-'), t = (memo[p.photo] || '').trim() || `${dd} . ${mm} . ${yy}`;
        c.fillStyle = '#17131a'; c.textAlign = 'center'; c.textBaseline = 'middle';
        fitTxt(c, t, w * .9, Math.round(foot * .55), 400, "'Permanent Marker'", 14); c.fillText(t, 0, h / 2, w * .9);
      }
      // selotip kotak-kotak di tepi atas
      c.translate(0, -(h + foot) / 2 - b); c.rotate(i % 2 ? .05 : -.05);
      const tw = w * .24, th = Math.max(18, w * .065);
      c.fillStyle = 'rgba(224,200,170,.85)'; c.fillRect(-tw / 2, -th / 2, tw, th);
      c.fillStyle = 'rgba(150,60,60,.4)';
      for (let u = -tw / 2 + 6; u < tw / 2 - 6; u += 18) c.fillRect(u, -th / 2, 6, th);
      c.fillRect(-tw / 2, -3, tw, 6);
      c.restore();
    });
  }
  async function build() {
    if (!picked.size) return alert('Pilih foto dulu.');
    out.replaceChildren('Membuat kartu…');
    await cardFonts();
    const items = await Promise.all([...picked.values()].map(async p => ({...p, img: await loadImg(p.photo)})));
    if (crop.checked) items.forEach(p => { if (p.img && p.kind === 'ck') p.img = memberOnly(p.img); });
    const ok = items.filter(p => p.img), n = theme.value === 'collage' ? 9 : +per.value;
    await document.fonts.load("40px 'Permanent Marker'").catch(() => {});
    const groups = new Map();
    ok.forEach(p => { const k = groupOf(p); groups.has(k) || groups.set(k, []); groups.get(k).push(p); });
    const slides = [...groups].flatMap(([name, list]) => Array.from({length: Math.ceil(list.length / n)}, (_, i) => ({name, first: !i, list: list.slice(i * n, (i + 1) * n)})));
    const pages = slides.length;
    const [bg, ink] = {collage: [], table: [], hang: [], night: [], pink: ['#ffe3ec', '#7a1038'], book: ['#f7f1e1', '#2b2a4c'], dark: ['#17151c', '#f4f1ea']}[theme.value];
    out.replaceChildren(...(ok.length < items.length ? [`${items.length - ok.length} foto gagal dimuat. `] : []));
    for (let pg = 0; pg < pages; pg++) {
      const {name, first, list} = slides[pg]; group = name;
      const land = size.value === 'land', W = land ? 1920 : 1080, H = land ? 1080 : +size.value;
      const cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d');
      if (theme.value === 'collage') collage(c, W, H, list);
      else if (theme.value === 'table') table(c, W, H, list, first, !pg);
      else if (theme.value === 'hang' || theme.value === 'night') hang(c, W, H, list, n, first);
      else {
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      c.fillStyle = ink; c.textAlign = 'center';
      fitTxt(c, heading(), W - 120, 96, 700, 'Caveat'); c.fillText(heading(), W / 2, 120);
      // jumlah kolom dipilih supaya foto (rasio 3:4) tampil sebesar mungkin
      const aw = W - 80, ah = H - 240;
      let cols = 1, best = 0;
      for (let k = 1; k <= list.length; k++) {
        const s = Math.min(aw / k, ah / Math.ceil(list.length / k) * .75);
        if (s > best) { best = s; cols = k; }
      }
      const rows = Math.ceil(list.length / cols), cw = aw / cols, ch = ah / rows, cap = 68;
      list.forEach((p, i) => {
        const r = Math.floor(i / cols), inRow = Math.min(cols, list.length - r * cols);
        const cx = W / 2 + (i % cols - (inRow - 1) / 2) * cw, cy = 170 + (r + .5) * ch;
        const k = Math.min((cw - 36) / p.img.width, (ch - 36 - cap) / p.img.height), w = p.img.width * k, h = p.img.height * k;
        c.save(); c.translate(cx, cy); c.rotate((i % 2 ? 1.5 : -1.5) * Math.PI / 180);
        c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
        c.fillStyle = '#fff'; const b = Math.max(6, w * .025);
        c.fillRect(-w / 2 - b, -(h + cap) / 2 - b, w + 2 * b, h + cap + b);
        c.shadowColor = 'transparent';
        c.drawImage(p.img, -w / 2, -(h + cap) / 2, w, h); // pas di bingkai, tidak dipotong lagi
        if (cap) {
          const t = (caps.checked ? p.member.split(' ')[0] + ', ' : '') + fmtDate(p.date);
          c.fillStyle = '#2b2a4c'; fitTxt(c, t, w, 34, 700, 'Caveat', 14); c.fillText(t, 0, (h + cap) / 2 - cap * .32, w);
        }
        c.restore();
      });
      const count = k => list.filter(p => p.kind === k).length;
      c.fillStyle = ink; c.font = '700 40px Caveat';
      c.fillText([count('ts') && `${count('ts')}x 2-shot`, count('ck') && `${count('ck')}x cheki`].filter(Boolean).join(', ') + (pages > 1 ? `   ${pg + 1}/${pages}` : ''), W / 2, H - 28);
      }
      cv.style.cssText = `width:100%;max-width:${land ? 520 : 300}px;height:auto;display:block;border-radius:10px`;
      const file = `rekap-${heading().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${pg + 1}.png`;
      const text = heading();
      out.append(cv, btn(`Bagikan halaman ${pg + 1}`, () => openShare({title: 'Bagikan rekap', formats: false, file, text, render: async () => cv}), 'btn main'));
    }
    group = '';
  }
  box.addEventListener('toggle', () => { if (box.open) refresh(); });
  [year, month, setlist, member, kind, from].forEach(s => s.addEventListener('change', refresh));
})();
