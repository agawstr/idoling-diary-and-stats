/* assets/js/wrapped-custom.js — Wrapped custom (khusus admin): scrapbook, per periode dan/atau sampai 4 member, maksimal 6 foto. */
(() => {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const MAX = 6;
  let picked = new Set();

  // semua pertemuan 2-Shot/Chekicha: teater, Solo, dan tiket/event
  const meets = () => [
    ...records.flatMap(r => extras(r).map(x => ({member: x.member, kind: x.k, date: r.date, photo: x.photo, setlist: r.setlist}))),
    ...solo.map(w => ({member: w.member, kind: w.kind, date: w.date, photo: w.photo, setlist: w.setlist})),
    ...eventShots().map(t => ({member: t.member, kind: 'ts', date: t.date, photo: t.photo, ev: true}))
  ];
  const box = el('details', {className: 'pubopt'});
  const year = el('select', {}), month = el('select', {}), mode = el('select', {}), setlist = el('select', {}), size = el('select', {});
  mode.append(new Option('Sejajar (per member)', 'side'), new Option('Gabungan', 'mix'));
  size.append(new Option('Story 9:16', '1920'), new Option('Feed 4:5', '1350'));
  const price = el('input', {type: 'checkbox'}), map = el('input', {type: 'checkbox', checked: true});
  const who = el('div', {}), find = el('input', {type: 'search', placeholder: 'Cari member…'});
  const names = new Set();
  const grid = el('div', {}), note = el('small', {}), make = el('button', {type: 'button', className: 'btn main', textContent: 'Buat kartu'});
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  who.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;max-height:130px;overflow:auto';
  box.append(el('summary', {textContent: 'Wrapped custom'}), el('div', {className: 'pubopt-b'},
    el('label', {}, 'Tahun ', year), el('label', {}, 'Bulan ', month), el('label', {}, 'Setlist ', setlist), el('label', {}, 'Ukuran ', size),
    el('small', {textContent: 'Member (maksimal 4, kosong = semua)'}), find, who, el('label', {}, 'Mode ', mode),
    el('label', {}, map, ' Tampilkan peta kursi'), el('label', {}, price, ' Tampilkan total harga tiket'), note, grid, make));
  document.querySelector('#view-crud .tools').append(box);

  const fill = (sel, first, list) => {
    const old = sel.value;
    sel.replaceChildren(new Option(first, ''), ...list.map(([v, t]) => new Option(t, v)));
    sel.value = list.some(([v]) => v === old) ? old : '';
  };
  const inPeriod = d => (!year.value || d.startsWith(year.value)) && (!month.value || d.slice(5, 7) === month.value);
  const seen = (r, n) => (r.lineup || []).includes(n) || extras(r).some(x => x.member === n);
  const inSetlist = x => !setlist.value || x.setlist === setlist.value;
  function data(list = [...names]) {
    const rs = records.filter(r => inPeriod(r.date) && inSetlist(r) && (!list.length || list.some(n => seen(r, n))));
    const ms = meets().filter(x => inPeriod(x.date) && inSetlist(x) && (!list.length || list.includes(x.member)));
    const photos = ms.filter(x => x.photo).sort((a, b) => b.date.localeCompare(a.date));
    return {rs, ms, photos: [...new Map(photos.map(x => [x.photo, x])).values()]};
  }
  // bergiliran antar member supaya semua kebagian foto
  function autoPick(photos) {
    const groups = names.size ? [...names].map(n => photos.filter(p => p.member === n)) : [[...photos]];
    const out = [];
    for (let i = 0; out.length < MAX && groups.some(g => g[i]); i++) groups.forEach(g => g[i] && out.length < MAX && out.push(g[i].photo));
    return new Set(out);
  }
  function chips() {
    const q = find.value.trim().toLowerCase();
    who.replaceChildren(...knownMembers().filter(n => names.has(n) || n.toLowerCase().includes(q)).map(n => {
      const b = el('button', {type: 'button', className: 'btn-s', textContent: (names.has(n) ? '✓ ' : '') + n});
      b.setAttribute('aria-pressed', names.has(n));
      b.onclick = () => { names.has(n) ? names.delete(n) : names.size < 4 && names.add(n); refresh(); };
      return b;
    }));
    mode.disabled = names.size < 2;
  }
  function refresh() {
    const dates = [...records.map(r => r.date), ...meets().map(x => x.date)];
    fill(year, 'Semua tahun', [...new Set(dates.map(d => d.slice(0, 4)))].sort().reverse().map(y => [y, y]));
    fill(month, 'Semua bulan', Array.from({length: 12}, (_, i) => [String(i + 1).padStart(2, '0'), new Date(2000, i, 1).toLocaleDateString('id-ID', {month: 'long'})]));
    month.disabled = !year.value;
    if (!year.value) month.value = '';
    fill(setlist, 'Semua setlist', [...new Set([...records, ...solo].map(r => r.setlist).filter(Boolean))].sort().map(v => [v, v]));
    chips();
    const {photos} = data();
    picked = autoPick(photos);
    grid.replaceChildren(...photos.map(({photo: src, member}) => {
      const img = el('img', {src, alt: 'Foto ' + member, loading: 'lazy'});
      const b = el('button', {type: 'button', title: member}, img);
      img.style.cssText = 'width:56px;height:72px;object-fit:cover;border-radius:6px;display:block';
      const paint = () => { b.style.cssText = `padding:2px;border-radius:8px;background:none;border:2px solid ${picked.has(src) ? '#ff2a5f' : 'transparent'}`; b.setAttribute('aria-pressed', picked.has(src)); };
      b.onclick = () => { picked.has(src) ? picked.delete(src) : picked.size < MAX && picked.add(src); paint(); count(); };
      paint();
      return b;
    }));
    count();
  }
  const count = () => note.textContent = `Foto dipilih: ${picked.size} dari maksimal ${MAX}`;
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  const HAND = (c, t, x, y, size, color, max) => {
    do c.font = `700 ${size}px ${CARD_H}`; while (c.measureText(t).width > max && (size -= 2) > 20);
    c.fillStyle = color; c.textAlign = 'center'; c.fillText(t, x, y);
  };
  // polaroid miring + selotip; foto utuh di dalam bingkai (mengikuti rasio foto)
  function polaroid(c, p, cx, cy, maxW, maxH, tilt) {
    const im = p.img, pad = Math.max(8, maxW * .04), foot = pad * 3.2;
    const k = Math.min((maxW - pad * 2) / im.width, (maxH - pad - foot) / im.height);
    const w = im.width * k, h = im.height * k, fw = w + pad * 2, fh = h + pad + foot;
    const color = p.ev ? '#e4d7ff' : p.kind === 'ck' ? '#ffd3e0' : '#fff6e6';
    c.save(); c.translate(cx, cy); c.rotate(tilt * Math.PI / 180);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 30; c.shadowOffsetY = 14;
    c.fillStyle = color; c.fillRect(-fw / 2, -fh / 2, fw, fh);
    c.shadowColor = 'transparent';
    c.drawImage(im, -w / 2, -fh / 2 + pad, w, h);
    HAND(c, new Date(p.date + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'}), 0, fh / 2 - foot * .3, foot * .62, '#3f2a33', fw - pad);
    c.rotate(-.06); c.fillStyle = 'rgba(255,190,120,.6)'; c.fillRect(-fw * .18, -fh / 2 - foot * .3, fw * .36, foot * .62);
    c.restore();
  }
  // tumpukan polaroid di dalam sebuah area
  function pile(c, list, x, y, w, h) {
    if (!list.length) return HAND(c, 'belum ada foto', x + w / 2, y + h / 2, 40, '#a1a1aa', w);
    const cols = list.length < 3 && h > w * 1.1 ? 1 : list.length === 1 ? 1 : list.length < 5 ? 2 : 3;
    const rows = Math.ceil(list.length / cols), cw = w / cols, ch = h / rows;
    list.forEach((p, i) => {
      const row = Math.floor(i / cols), n = Math.min(cols, list.length - row * cols);
      polaroid(c, p, x + (w - n * cw) / 2 + (i % cols + .5) * cw, y + (row + .5) * ch, cw * .94, ch * .92, [-4, 3, -2, 4, -3, 2][i % 6]);
    });
  }
  function sticker(c, t, x, y, tilt, color, max) {
    c.save(); c.translate(x, y); c.rotate(tilt * Math.PI / 180);
    let size = 32; do c.font = `800 ${size}px ${CARD_F}`; while (c.measureText(t).width > max - 40 && (size -= 2) > 16);
    const w = c.measureText(t).width + 40;
    c.fillStyle = color; c.beginPath(); c.roundRect(-w / 2, -size, w, size * 1.9, size); c.fill();
    c.fillStyle = '#1a0d12'; c.textAlign = 'center'; c.fillText(t, 0, size * .3);
    c.restore();
  }
  const n2 = (ms, k) => ms.filter(x => x.kind === k).length;
  const tgl = d => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'});

  async function card() {
    const list = [...names], {rs, ms, photos} = data();
    if (!rs.length && !ms.length) return alert('Tidak ada data untuk pilihan ini.');
    const period = !year.value ? 'Semua waktu' : month.value ? `${month.selectedOptions[0].text} ${year.value}` : year.value;
    const chosen = (await Promise.all(photos.filter(p => picked.has(p.photo)).map(async p => ({...p, img: await load(p.photo)})))).filter(p => p.img);
    await cardFonts();
    const W = 1080, H = +size.value, cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d');
    cardBg(c, W, H, +year.value || 1);
    const side = list.length > 1 && mode.value === 'side';
    const title = !list.length ? (setlist.value || 'My Theater Story') : list.length === 1 ? list[0] : side ? 'My Line-up' : list.map(n => n.split(' ')[0]).join(' × ');
    HAND(c, title, W / 2, 150, 130, '#ff5c86', W - 100);
    sticker(c, setlist.value && list.length ? `${setlist.value} · ${period}` : period, W / 2, 212, -2, '#ffd23f', 800);
    const mapOn = map.checked && !side, foot = (mapOn ? 250 : 110) + (setlist.value ? 110 : 0);
    if (side) {
      // 2 member: dua kolom tinggi; 3–4 member: kisi 2×2
      const rows = list.length > 2 ? 2 : 1, ch = (H - 260 - 90) / rows;
      list.forEach((n, i) => {
        const alone = list.length === 3 && i === 2, x = alone ? 290 : 40 + (i % 2) * 500, y = 260 + Math.floor(i / 2) * ch;
        const d = data([n]), mine = chosen.filter(p => p.member === n).slice(0, rows > 1 ? 2 : 3);
        glass(c, x, y + 8, 500 - 16, ch - 16, 30);
        HAND(c, n, x + 242, y + 70, 56, '#fff', 440);
        pile(c, mine, x + 14, y + 90, 456, ch - 200);
        sticker(c, `${d.rs.length}× nonton dia`, x + 242, y + ch - 82, -2, '#ff8fab', 440);
        sticker(c, `${n2(d.ms, 'ts')} 2-Shot · ${n2(d.ms, 'ck')} Chekicha`, x + 242, y + ch - 36, 1, '#fff6e6', 440);
      });
    } else {
      const top = 262, stats = 270, photoH = H - top - stats - foot;
      pile(c, chosen, 50, top, W - 100, photoH);
      const y = top + photoH;
      HAND(c, `${rs.length}×`, W / 2, y + 125, 150, '#fff', 500);
      HAND(c, list.length ? (list.length > 1 ? 'nonton mereka tampil' : 'nonton dia tampil') : setlist.value ? 'nonton setlist ini' : 'duduk di teater', W / 2, y + 175, 52, '#ffb3c6', 800);
      sticker(c, `${n2(ms, 'ts')} 2-Shot`, 190, y + 80, -6, '#fff6e6', 280);
      sticker(c, `${n2(ms, 'ck')} Chekicha`, W - 190, y + 80, 5, '#ff8fab', 280);
      const song = setlist.value ? '' : (tally(rs, r => r.setlist) || [''])[0], first = ms.map(x => x.date).sort()[0];
      const fav = list.length ? '' : (tally(ms, x => x.member) || [''])[0];
      if (song) sticker(c, `♪ ${song}`, W / 2 - 250, y + 232, 2, '#c9b6ff', 460);
      if (first && !(setlist.value && !list.length)) sticker(c, fav ? `♥ ${fav}` : `pertama ketemu ${tgl(first)}`, W / 2 + 250, y + 232, -2, '#ffd23f', 500);
      if (setlist.value) {
        const seat = (tally(rs, r => r.seat, seatTie) || [''])[0], last = rs.map(r => r.date).sort().pop();
        const top = (tally(rs.flatMap(r => (r.lineup || []).map(m => ({m}))), x => x.m) || [''])[0];
        if (seat) sticker(c, `kursi favorit ${seat}`, W / 2 - 250, y + 232, 2, '#c9b6ff', 460);
        if (last) sticker(c, list.length ? `terakhir nonton ${tgl(last)}` : `${tgl(rs.map(r => r.date).sort()[0])} – ${tgl(last)}`, W / 2, y + 290, 1, '#fff6e6', 700);
        // tanpa filter member: stiker kanan diisi member yang paling sering tampil
        if (!list.length && top) sticker(c, `paling sering tampil: ${top}`, W / 2, y + 345, -1, '#ff8fab', 700);
      }
      if (mapOn) {
        const counts = {};
        rs.forEach(r => counts[r.seat] = (counts[r.seat] || 0) + 1);
        drawMiniMap(c, W / 2, H - foot + 8 + (setlist.value ? 110 : 0), 12, 2, counts, null);
      }
    }
    const paid = price.checked ? rs.reduce((a, r) => a + (r.harga || 0), 0) : 0;
    HAND(c, document.querySelector('h1').textContent + (paid ? ` · tiket ${rupiah(paid)}` : ''), W / 2, H - 30, 36, '#c9c9d1', W - 80);
    const file = `wrapped-${(list.join('-') || 'semua').toLowerCase().replace(/[^a-z0-9]+/g, '-')}${setlist.value ? '-' + setlist.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') : ''}-${year.value || 'all'}${month.value ? '-' + month.value : ''}.png`;
    openShare({title: 'Bagikan Wrapped', formats: false, file, text: `Theater Wrapped ${list.join(', ')} ${period}`, render: async () => cv});
  }
  box.addEventListener('toggle', () => box.open && refresh());
  find.addEventListener('input', chips);
  [year, month, setlist].forEach(s => s.addEventListener('change', refresh));
  make.onclick = card;
})();
