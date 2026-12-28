/* assets/js/wrapped-custom.js — Wrapped custom (khusus admin): halaman buku catatan, per periode dan/atau sampai 4 member, maksimal 6 foto. */
(() => {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const MAX = 6;
  let picked = new Set();
  let manual = null; // pilihan foto buatan sendiri; null = pilih otomatis

  // semua pertemuan 2-Shot/Chekicha: teater, Solo, dan tiket/event
  const meets = () => [
    ...records.flatMap(r => extras(r).map(x => ({member: x.member, kind: x.k, date: r.date, photo: x.photo, setlist: r.setlist}))),
    ...solo.map(w => ({member: w.member, kind: w.kind, date: w.date, photo: w.photo, setlist: w.setlist})),
    ...eventShots().map(t => ({member: t.member, kind: 'ts', date: t.date, photo: t.photo, ev: true}))
  ];
  // status trainee: null = masih trainee (belum ada tanggal promosi), tanggal = mulai jadi member inti
  const TRAINEE = {};
  ['Astrella Virgiananda', 'Bong Aprilli', 'Hagia Sopia', 'Humaira Ramadhani', 'Jacqueline Immanuela', 'Jemima Evodie', 'Mikaela Kusjanto', 'Nur Intan']
    .forEach(n => TRAINEE[n] = '2027-01-01'); // Gen 13
  ['Afera Thalia', 'Carissa Dini', 'Christabella Bonita', 'Fahira Putri', 'Fatimah Azzahra', 'Heidi Suyangga', 'Maxine Faye', 'Putry Jazyta', 'Ralyne Van Irwan', 'Sona Kalyana']
    .forEach(n => TRAINEE[n] = null); // Gen 14
  const box = el('details', {className: 'pubopt'});
  const year = el('select', {}), month = el('select', {}), mode = el('select', {}), setlist = el('select', {}), size = el('select', {});
  mode.append(new Option('Sejajar (per member)', 'side'), new Option('Gabungan', 'mix'));
  size.append(new Option('Story 9:16', '1920'), new Option('Feed 4:5', '1350'), new Option('Landscape 16:9', 'land'));
  const price = el('input', {type: 'checkbox'}), map = el('input', {type: 'checkbox', checked: true});
  const stubs = el('input', {type: 'checkbox', checked: true}), extra = el('input', {type: 'file', accept: 'image/*'});
  const songs = el('input', {type: 'checkbox', checked: true});
  const brand = el('input', {type: 'checkbox', checked: true});
  const memo = el('input', {type: 'text', maxLength: 70, placeholder: 'mis. makasih udah nemenin setahun ini'}), who = el('div', {}), find = el('input', {type: 'search', placeholder: 'Cari member…'});
  const names = new Set();
  const sumBox = el('div', {}), SKEY = 'wrapped_custom_sum';
  let sums = {};
  const loadSums = () => { try { sums = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { /* pakai yang ada di memori */ } };
  loadSums();
  const sumKey = set => `${[...names].sort().join('+')}|${set}`; // per member + setlist
  const countSets = rs => Object.entries(rs.reduce((o, r) => (r.setlist && (o[r.setlist] = (o[r.setlist] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const theme = el('select', {}), preview = el('div', {}), info = el('small', {});
  theme.append(new Option('Buku catatan', 'book'), new Option('Polos gelap', 'dark'), new Option('Pink', 'pink'));
  const grid = el('div', {}), note = el('small', {}), make = el('button', {type: 'button', className: 'btn main', textContent: 'Buat kartu'});
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  who.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;max-height:130px;overflow:auto';
  box.append(el('summary', {textContent: 'Wrapped custom'}), el('div', {className: 'pubopt-b'},
    el('label', {}, 'Tahun ', year), el('label', {}, 'Bulan ', month), el('label', {}, 'Setlist ', setlist), el('label', {}, 'Ukuran ', size), el('label', {}, 'Tema ', theme),
    el('label', {}, 'Catatanmu ', memo),
    el('small', {textContent: 'Member (maksimal 4, kosong = semua)'}), find, who, el('label', {}, 'Mode ', mode),
    el('label', {}, map, ' Tampilkan peta kursi'), el('label', {}, stubs, ' Tempel sobekan tiket'), el('label', {}, songs, ' Daftar setlist yang ditonton'),
    el('label', {}, 'Foto tambahan (mis. tumpukan tiket) ', extra),
    el('small', {textContent: 'Tiket dan foto tambahan tidak muncul di mode Sejajar. Foto tambahan hanya dipakai di kartu ini, tidak disimpan.'}), el('label', {}, price, ' Tampilkan total harga tiket'), el('label', {}, brand, ' Tampilkan nama web'), note, grid, sumBox, info, preview, make));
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
  // rangkuman per setlist: catatan asli hanya dibaca, tidak diubah dan tidak masuk kartu
  function summaries() {
    sumBox.replaceChildren();
    if (!songs.checked || setlist.value || isSide()) return;
    const {rs} = data(), sets = countSets(rs).slice(0, 8);
    if (!sets.length) return;
    sumBox.append(el('small', {textContent: 'Rangkuman per setlist (opsional, maks 40 karakter)'}));
    sets.forEach(([set, n]) => {
      const notes = rs.filter(x => x.setlist === set && x.note).sort((a, b) => a.date.localeCompare(b.date));
      const input = el('input', {type: 'text', maxLength: 40, value: sums[sumKey(set)] || '', placeholder: 'Rangkumanmu…'});
      const key = sumKey(set);
      input.style.width = '100%';
      input.addEventListener('input', () => {
        sums[key] = input.value;
        try { localStorage.setItem(SKEY, JSON.stringify(sums)); } catch (e) {}
        later();
      });
      input.addEventListener('change', () => bumpDirty()); // ikut pengingat backup
      const read = notes.length ? el('details', {}, el('summary', {textContent: `Lihat catatanmu (${notes.length})`}), ...notes.map(x => el('div', {textContent: `${short(x.date)}: ${x.note}`}))) : el('small', {textContent: 'Belum ada catatan show.'});
      sumBox.append(el('div', {}, el('b', {textContent: `${set} (${n}x)`}), read, input));
    });
  }
  function chips() {
    const q = find.value.trim().toLowerCase();
    who.replaceChildren(...knownMembers().filter(n => names.has(n) || n.toLowerCase().includes(q)).map(n => {
      const b = el('button', {type: 'button', className: 'btn-s', textContent: (names.has(n) ? '✓ ' : '') + n});
      b.setAttribute('aria-pressed', names.has(n));
      b.onclick = () => { names.has(n) ? names.delete(n) : names.size < 4 && names.add(n); refresh(); };
      return b;
    }));
    mode.disabled = names.size < 2 || isLand();
    [map, stubs, songs, extra].forEach(i => i.disabled = isSide());
  }
  const isLand = () => size.value === 'land';
  const isSide = () => !isLand() && names.size > 1 && mode.value === 'side';
  const isFeed = () => size.value === '1350' && !isSide(); // Feed: maksimal 3 foto sebaris
  const limit = () => (isFeed() ? 3 : MAX) - (extra.files[0] && !isSide() ? 1 : 0); // foto tambahan ikut dihitung
  function refresh() {
    const dates = [...records.map(r => r.date), ...meets().map(x => x.date)];
    fill(year, 'Semua tahun', [...new Set(dates.map(d => d.slice(0, 4)))].sort().reverse().map(y => [y, y]));
    fill(month, 'Semua bulan', Array.from({length: 12}, (_, i) => [String(i + 1).padStart(2, '0'), new Date(2000, i, 1).toLocaleDateString('id-ID', {month: 'long'})]));
    month.disabled = !year.value;
    if (!year.value) month.value = '';
    fill(setlist, 'Semua setlist', [...new Set([...records, ...solo].map(r => r.setlist).filter(Boolean))].sort().map(v => [v, v]));
    chips();
    summaries();
    const {photos} = data();
    const kept = manual && photos.map(p => p.photo).filter(src => manual.has(src));
    picked = kept && kept.length ? new Set(kept) : autoPick(photos);
    trim();
    grid.replaceChildren(...photos.map(({photo: src, member}) => {
      const img = el('img', {src, alt: 'Foto ' + member, loading: 'lazy'});
      const b = el('button', {type: 'button', title: member}, img);
      img.style.cssText = 'width:56px;height:72px;object-fit:cover;border-radius:6px;display:block';
      const paint = () => { b.style.cssText = `padding:2px;border-radius:8px;background:none;border:2px solid ${picked.has(src) ? '#ff2a5f' : 'transparent'}`; b.setAttribute('aria-pressed', picked.has(src)); };
      b.onclick = () => { picked.has(src) ? picked.delete(src) : picked.size < limit() && picked.add(src); manual = new Set(picked); paint(); count(); };
      b.paint = paint;
      paint();
      return b;
    }));
    count();
  }
  const trim = () => picked = new Set([...picked].slice(0, limit()));
  const count = () => note.textContent = `Foto dipilih: ${picked.size} dari maksimal ${limit()}` +
    (extra.files[0] && !isSide() ? ' (+1 foto tambahan)' : '') +
    (isSide() ? `. Mode Sejajar hanya memakai ${names.size > 2 ? 1 : 3} foto per member.` : '');
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  // buang tanggal yang tercetak di bingkai cheki; foto lain dikembalikan apa adanya
  function noDate(im) {
    if (!im || im.height / im.width < 1.5) return im;
    const w = im.width, h = im.height, cv = el('canvas', {width: w, height: h}), c = cv.getContext('2d');
    c.drawImage(im, 0, 0);
    const px = c.getImageData(0, 0, w, h).data;
    // porsi piksel tidak putih pada baris y, antara posisi a dan b (0..1 dari lebar)
    const ink = (y, a, b) => {
      let n = 0, t = 0;
      for (let x = Math.round(w * a); x < w * b; x++, t++) { const i = (y * w + x) * 4; if (Math.min(px[i], px[i + 1], px[i + 2]) < 225) n++; }
      return n / t;
    };
    let dated = false;
    for (let y = Math.round(h * .055); y < h * .085; y++) {
      if (ink(y, .05, .55) > .02) return im; // kiri atas tidak putih: bukan bingkai bertanggal
      if (ink(y, .65, .95) > .03) dated = true;
    }
    if (!dated) return im;
    let top = Math.round(h * .085);
    while (top < h * .3 && ink(top, .12, .88) < .35) top++; // tepi atas foto di dalam bingkai
    if (top >= h * .3) return im;
    const cut = Math.max(0, top - Math.round(h * .035)), out = el('canvas', {width: w, height: h - cut}), o = out.getContext('2d');
    o.drawImage(im, 0, -cut);
    o.fillStyle = '#fff'; o.fillRect(0, 0, w, top - cut);
    return out;
  }

  const THEMES = {
    book: {INK: '#2b2a4c', RED: '#c2334d', PAPER: '#f7f1e1', MUTE: '#6d6678', EMPTY: 'rgba(43,42,76,.35)', DEEP: '#8f1630', RULE: 'rgba(80,120,180,.22)'},
    dark: {INK: '#f4f1ea', RED: '#ff6b86', PAPER: '#17151c', MUTE: '#a8a3b3', EMPTY: 'rgba(244,241,234,.3)', DEEP: '#ffd1da', RULE: ''},
    pink: {INK: '#4a1d35', RED: '#c2255c', PAPER: '#ffe3ec', MUTE: '#85566c', EMPTY: 'rgba(74,29,53,.3)', DEEP: '#7a1038', RULE: 'rgba(194,37,92,.18)'}
  };
  let INK, RED, PAPER, MUTE, EMPTY, DEEP, RULE;
  const useTheme = k => ({INK, RED, PAPER, MUTE, EMPTY, DEEP, RULE} = THEMES[k] || THEMES.book);
  useTheme('book');
  const HAND = (c, t, x, y, size, color = INK, max = 900, align = 'center') => {
    do c.font = `700 ${size}px ${CARD_H}`; while (c.measureText(t).width > max && (size -= 2) > 20);
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(t, x, y);
    return c.measureText(t).width;
  };
  function paper(c, W, H) {
    c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
    if (!RULE) return; // tema polos: tanpa garis dan spiral
    c.fillStyle = RULE;
    for (let y = 230; y < H - 20; y += 56) c.fillRect(0, y, W, 2);
    c.fillStyle = 'rgba(194,51,77,.45)'; c.fillRect(104, 0, 3, H);
    for (let y = 60; y < H - 30; y += 92) { // lubang + kawat spiral
      c.fillStyle = '#3a3440'; c.beginPath(); c.arc(46, y, 15, 0, 7); c.fill();
      c.strokeStyle = '#8d8a94'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(46, y); c.quadraticCurveTo(14, y - 26, -10, y - 6); c.stroke();
    }
  }
  // coretan pulpen: garis bawah dan lingkaran yang tidak rata
  function scribble(c, x, y, w, color = RED) {
    c.strokeStyle = color; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
    c.moveTo(x - w / 2, y); c.bezierCurveTo(x - w / 6, y - 9, x + w / 6, y + 7, x + w / 2, y - 5); c.stroke();
  }
  function ring(c, x, y, rx, ry) {
    c.strokeStyle = RED; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, rx, ry, -.08, .3, 6.9); c.stroke();
  }
  const short = d => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: '2-digit'});
  function photo(c, p, cx, cy, maxW, maxH, tilt) {
    const im = p.img, bare = p.kind === 'ck' && !p.ev; // cheki sudah punya bingkai sendiri
    const pad = bare ? 0 : Math.max(8, maxW * .035), foot = Math.max(8, maxW * .035) * 3.4;
    const k = Math.min((maxW - pad * 2) / im.width, (maxH - pad - foot) / im.height);
    const w = im.width * k, h = im.height * k, fw = w + pad * 2, fh = h + pad + foot;
    c.save(); c.translate(cx, cy); c.rotate(tilt * Math.PI / 180);
    c.shadowColor = 'rgba(60,40,20,.35)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
    c.fillStyle = '#fff'; c.fillRect(-fw / 2, -fh / 2, fw, bare ? h : fh);
    c.shadowColor = 'transparent';
    c.drawImage(im, -w / 2, -fh / 2 + pad, w, h);
    HAND(c, p.label || short(p.date), 0, fh / 2 - foot * .28, foot * .7, bare ? INK : '#2b2a4c', fw - pad);
    // washi tape bergaris; warna menandai jenis foto
    const tw = fw * .42, th = foot * .7;
    c.translate(0, -fh / 2); c.rotate(tilt > 0 ? -.09 : .09);
    c.fillStyle = p.ev ? 'rgba(160,140,220,.75)' : p.kind === 'ck' ? 'rgba(240,140,165,.75)' : 'rgba(225,190,110,.75)';
    c.fillRect(-tw / 2, -th / 2, tw, th);
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let x = -tw / 2 + 8; x < tw / 2 - 8; x += 22) c.fillRect(x, -th / 2, 8, th);
    c.restore();
  }
  function pile(c, list, x, y, w, h, row1) {
    if (!list.length) return HAND(c, '(belum ada foto)', x + w / 2, y + h / 2, 40, MUTE, w);
    const cols = row1 ? list.length : list.length === 1 || (list.length < 3 && h > w * 1.1) ? 1 : list.length < 5 ? 2 : list.length > 6 ? 4 : 3;
    const rows = Math.ceil(list.length / cols), cw = w / cols, ch = h / rows;
    list.forEach((p, i) => {
      const row = Math.floor(i / cols), n = Math.min(cols, list.length - row * cols);
      photo(c, p, x + (w - n * cw) / 2 + (i % cols + .5) * cw, y + (row + .5) * ch + (i % 2 ? 8 : -6), cw * .95, ch * .93, [-5, 3, -2, 4, -3, 2][i % 6]);
    });
  }
  // denah digambar langsung di kertas: kursi = bulatan pulpen, yang pernah ditempati diisi merah
  function seatMap(c, cx, y0, r, g, counts) {
    const step = r * 2 + g, gap = r * 2.4;
    const bw = [0, 1, 2, 3].map(j => Math.max(...LAYOUT.map(row => row[j].length)) * step - g);
    let x0 = cx - (bw.reduce((a, b) => a + b) + gap * 3) / 2;
    bw.forEach((width, j) => {
      LAYOUT.forEach((row, i) => row[j].forEach((code, k) => {
        const x = (j % 2 ? x0 : x0 + width - row[j].length * step + g) + k * step + r, y = y0 + i * step + r, n = counts[code];
        c.beginPath(); c.arc(x, y, n ? r + 1 : r - 1, 0, 7);
        if (n) { c.fillStyle = n > 1 ? DEEP : RED; c.fill(); }
        else { c.lineWidth = 1.5; c.strokeStyle = EMPTY; c.stroke(); }
        if (n > 1) ring(c, x, y, r + 5, r + 5);
      }));
      x0 += width + gap;
    });
  }
  // sobekan tiket dari data riwayat; harga dan nomor seri sengaja tidak digambar
  function stub(c, r, label, cx, cy, tilt) {
    const colors = ['#efe9dc', '#efb4cf', '#a9d49a', '#86cbea'];
    const show = tickets.find(t => t.type === 'SHOW' && t.date === r.date && t.name === r.setlist);
    const w = 420, h = 172;
    c.save(); c.translate(cx, cy); c.rotate(tilt * Math.PI / 180); c.scale(.82, .82); // sobekan dikecilkan supaya foto lebih lega
    c.shadowColor = 'rgba(60,40,20,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
    c.fillStyle = colors[[...r.setlist].reduce((a, ch) => a + ch.charCodeAt(0), 0) % colors.length];
    c.fillRect(-w / 2, -h / 2, w, h);
    c.shadowColor = 'transparent';
    c.fillStyle = PAPER; // tepi bergerigi
    for (let y = -h / 2 + 10; y < h / 2; y += 19) [-w / 2, w / 2].forEach(x => { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); });
    const t = (txt, x, y, font, max, align = 'left') => { c.font = font; c.fillStyle = '#26222a'; c.textAlign = align; c.fillText(txt, x, y, max); };
    t(`JKT48 THEATER · ${label}`, -w / 2 + 24, -h / 2 + 30, `600 17px ${CARD_F}`, w - 48);
    t(r.setlist, -w / 2 + 24, -h / 2 + 76, 'italic 700 36px Georgia,serif', w - 48);
    t(short(r.date), -w / 2 + 24, 34, `700 22px ${CARD_F}`, 190);
    t(show && show.start ? show.start : (r.sesi || ''), -w / 2 + 24, 62, `600 20px ${CARD_F}`, 190);
    t('SEAT NUMBER', w / 2 - 24, 28, `500 15px ${CARD_F}`, 170, 'right');
    t(r.seat, w / 2 - 24, 66, 'italic 700 40px Georgia,serif', 170, 'right');
    c.restore();
  }
  const n2 = (ms, k) => ms.filter(x => x.kind === k).length;

  const count2 = (ms, sep) => [['ts', '2s'], ['ck', 'cheki']].filter(([k]) => n2(ms, k)).map(([k, t]) => `${n2(ms, k)}x ${t}`).join(sep);
  function badge(name) {
    if (!(name in TRAINEE)) return '';
    const up = TRAINEE[name], now = new Date().toLocaleDateString('sv-SE'); // tanggal lokal YYYY-MM-DD
    const end = year.value ? `${year.value}-${month.value || '12'}-31` : now;
    const ref = end < now ? end : now; // status dilihat di akhir periode kartu
    if (!up || ref < up) return 'TRAINEE';
    if (year.value && `${year.value}-${month.value || '01'}-01` >= up) return '';
    const met = [...records.filter(x => seen(x, name)), ...meets().filter(x => x.member === name)].some(x => x.date < up);
    return met ? 'nemenin dari trainee' : '';
  }
  // cap stempel miring; x dibatasi supaya tidak keluar kartu
  function stamp(c, text, left, y, limit) {
    if (!text) return;
    c.save();
    c.font = `700 32px ${CARD_H}`;
    const w = c.measureText(text).width + 30;
    c.translate(Math.min(left + w / 2, limit - w / 2), y); c.rotate(-.09);
    c.strokeStyle = c.fillStyle = RED; c.lineWidth = 3; c.strokeRect(-w / 2, -24, w, 48);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 1);
    c.restore();
  }
  async function build() {
    const list = [...names], {rs, ms, photos} = data();
    if (!rs.length && !ms.length) return {error: 'Tidak ada data untuk pilihan ini.'};
    let own = null;
    if (extra.files[0]) {
      const url = URL.createObjectURL(extra.files[0]);
      own = await load(url);
      URL.revokeObjectURL(url);
      if (!own) return {error: 'Foto tambahan tidak bisa dibaca.'};
    }
    const period = !year.value ? 'dari awal sampai sekarang' : month.value ? `${month.selectedOptions[0].text.toLowerCase()} ${year.value}` : `selama ${year.value}`;
    const chosen = (await Promise.all(photos.filter(p => picked.has(p.photo)).map(async p => {
      const im = await load(p.photo);
      return {...p, img: p.kind === 'ck' && !p.ev ? noDate(im) : im};
    }))).filter(p => p.img);
    await cardFonts();
    await document.fonts.load(`700 40px Caveat`).catch(() => {});
    useTheme(theme.value); // setelah semua await, supaya gambar satu kartu memakai satu tema
    const hidden = [];
    const land = isLand(), W = land ? 1920 : 1080, H = land ? 1080 : +size.value, cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d');
    paper(c, W, H);
    const side = isSide(), mid = land ? 540 : 584, right = 1440;
    if (land) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(956, 0, 8, H); } // lipatan buku
    if (own && !side) chosen.push({img: own, label: 'tiketku'});
    const title = !list.length ? (setlist.value || 'catatan ngidol') : list.length === 1 ? list[0] : side ? 'oshi-ku' : list.map(n => n.split(' ')[0]).join(' + ');
    scribble(c, mid, 160, HAND(c, title, mid, 140, 132, INK, land ? 780 : 880));
    // periode + cap trainee dipusatkan sebagai satu kelompok di bawah nama
    const sub = setlist.value && list.length ? `pas ${setlist.value}, ${period}` : period;
    const tag = list.length === 1 ? badge(list[0]) : '';
    c.font = `700 32px ${CARD_H}`;
    const tagW = tag ? c.measureText(tag).width + 30 : 0, gap = tag ? 24 : 0;
    const room = land ? 800 : 900; // landscape: jangan melewati lipatan buku
    let fs = 48;
    do c.font = `700 ${fs}px ${CARD_H}`; while (c.measureText(sub).width > room - tagW - gap && (fs -= 2) > 20);
    const subW = c.measureText(sub).width, left = mid - (subW + gap + tagW) / 2;
    HAND(c, sub, left, 218, fs, RED, room, 'left');
    stamp(c, tag, left + subW + gap, 208, land ? 940 : W - 24);
    const mapOn = map.checked && !side && rs.length > 0, paid = price.checked ? rs.reduce((a, r) => a + (r.harga || 0), 0) : 0;
    if (side) {
      const rows = list.length > 2 ? 2 : 1, ch = (H - 250 - 170) / rows;
      list.forEach((n, i) => {
        const alone = list.length === 3 && i === 2, x = alone ? mid - 235 : 122 + (i % 2) * 474, y = 250 + Math.floor(i / 2) * ch;
        const d = data([n]), mine = chosen.filter(p => p.member === n).slice(0, rows > 1 ? 1 : 3);
        scribble(c, x + 235, y + 68, HAND(c, n, x + 235, y + 56, 60, INK, 440));
        pile(c, mine, x + 5, y + 82, 460, ch - 200);
        stamp(c, badge(n), x + 300, y + 92, x + 470);
        HAND(c, d.rs.length ? `nonton dia ${d.rs.length}x` : `ketemu dia ${d.ms.length}x`, x + 235, y + ch - 66, 52, RED, 440);
        HAND(c, count2(d.ms, ', '), x + 235, y + ch - 20, 42, INK, 440);
      });
    } else {
      const lines = [];
      const seenSets = countSets(rs);
      let sets = songs.checked && !setlist.value && !(mapOn && !land && H < 1500) ? seenSets.slice(0, 8) : [];
      let more = sets.length ? seenSets.length - sets.length : 0;
      const sumOf = name => (sums[sumKey(name)] || '').trim();
      const hasSum = sets.some(([name]) => sumOf(name)), rowH = hasSum ? 78 : 46, minPh = hasSum ? 300 : 380;
      const pecah = (name, n) => {
        const t = `✓ ${name} (${n}x)`, w = t.split(' ');
        c.font = `700 40px ${CARD_H}`;
        if (c.measureText(t).width <= 420 || w.length < 3) return [t];
        const lebar = i => Math.max(c.measureText(w.slice(0, i).join(' ')).width, c.measureText(w.slice(i).join(' ')).width);
        let k = 2; for (let i = 3; i < w.length; i++) if (lebar(i) < lebar(k)) k = i;
        return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
      };
      const judul = sets.map(([name, n]) => pecah(name, n));
      const tinggi = Array.from({length: Math.ceil(sets.length / 2)}, (_, j) => rowH + (judul.slice(j * 2, j * 2 + 2).some(l => l.length > 1) ? 40 : 0));
      const totalBaris = tinggi.reduce((a, b) => a + b, 0);
      let setsH = sets.length ? 56 + totalBaris + (more ? 40 : 0) : 0;
      const song = setlist.value ? '' : (tally(rs, r => r.setlist) || [''])[0];
      const dates = rs.map(r => r.date).sort(), first = ms.map(x => x.date).sort()[0];
      if (song && !sets.length) lines.push(`paling sering pas ${song}`);
      if (list.length && first) lines.push(`pertama kali foto ${list.length > 1 ? 'bareng' : 'berdua'}: ${short(first)}`);
      if (setlist.value && dates.length) lines.push(`nontonnya ${short(dates[0])} – ${short(dates[dates.length - 1])}`);
      if (setlist.value) { const seat = (tally(rs, r => r.seat, seatTie) || [''])[0]; if (seat) lines.push(`kursi andalan: ${seat}`); }
      if (!list.length) {
        const top = (tally(ms, x => x.member) || [''])[0];
        if (top) lines.push(`paling sering ketemu ${top}`);
      }
      let y;
      const drawSets = mid => {
      if (sets.length) {
        scribble(c, mid, y + 14, HAND(c, 'setlist yang udah ditonton', mid, y, 44, RED, 860));
        y += 56;
        sets.forEach(([name, n], i) => {
          const x = i % 2 ? mid + 20 : mid - 424, sy = y + tinggi.slice(0, Math.floor(i / 2)).reduce((a, b) => a + b, 0);
          judul[i].forEach((l, j) => HAND(c, l, x + (j ? 36 : 0), sy + j * 40, 40, INK, j ? 390 : 420, 'left'));
          if (sumOf(name)) HAND(c, sumOf(name), x + 36, sy + 32 + (judul[i].length - 1) * 40, 30, MUTE, 390, 'left');
        });
        y += totalBaris;
        if (more) { HAND(c, `+ ${more} setlist lagi`, mid, y, 36, MUTE); y += 40; }
      }
      };
      const drawMap = mid => {
      if (mapOn) {
        const counts = {};
        rs.forEach(r => counts[r.seat] = (counts[r.seat] || 0) + 1);
        const big = land && y <= 700; // landscape: peta dibesarkan kalau masih muat
        const r = H > 1500 || big ? 9 : land ? 6 : 5, g = H > 1500 ? 5 : big ? 4 : land ? 3 : 2, mh = 10 * (r * 2 + g);
        HAND(c, 'panggung', mid, y - 8, 32, MUTE);
        seatMap(c, mid, y + 6, r, g, counts);
        HAND(c, 'merah = tempat dudukku', mid, y + mh + 42, 38, RED);
      }
      };
      if (land) { // kiri: foto & sobekan tiket, kanan: cerita
        const byD = [...rs].sort((a, b) => a.date.localeCompare(b.date));
        const at = stubs.checked ? [...new Set([byD[0], byD[byD.length - 1]])].filter(Boolean) : [];
        pile(c, chosen, 130, 250, 800, at.length ? 610 : 790);
        at.forEach((r, i) => stub(c, r, at.length < 2 ? 'TIKETKU' : i ? 'TERAKHIR' : 'PERTAMA', mid + (at.length < 2 ? 0 : i ? 190 : -190), 965, i ? 2.5 : -3));
        const whom = list.length > 1 ? 'mereka' : 'dia';
        HAND(c, !rs.length ? `udah ketemu ${list.length ? whom : 'member'} ${ms.length}x` : list.length ? `udah nonton ${whom} ${rs.length}x` : setlist.value ? `udah nonton ${rs.length}x` : `udah ke teater ${rs.length}x`, right, 130, 88, INK, 860);
        HAND(c, count2(ms, '  ·  '), right, 192, 48, RED);
        y = 250;
        lines.forEach(t => { HAND(c, t, right, y, 40, INK, 860); y += 48; });
        y += 28;
        drawSets(right);
        y += 24;
        drawMap(right);
      } else {
      const byDate = [...rs].sort((a, b) => a.date.localeCompare(b.date));
      let tix = stubs.checked && !(mapOn && !land && H < 1500) ? [...new Set([byDate[0], byDate[byDate.length - 1]])].filter(Boolean) : [];
      const top = 250, tall = H > 1500;
      const tixH = 165, statH = tall ? 170 : 190, lineH = tall ? 48 : 52; // Story: teks dirapatkan
      const room = () => H - top - statH - setsH - lines.length * lineH - (mapOn ? (H > 1500 ? 350 : 230) : 0) - (memo.value.trim() ? 200 : 130) - (tix.length ? tixH : 0);
      if (room() < minPh && sets.length) { sets = []; setsH = 0; more = 0; hidden.push('daftar setlist'); if (song) lines.push(`paling sering pas ${song}`); }
      if (room() < minPh && tix.length) { tix = []; hidden.push('sobekan tiket'); }
      const ph = room();
      pile(c, chosen, 130, top, W - 160, ph, H < 1500);
      tix.forEach((r, i) => stub(c, r, tix.length < 2 ? 'TIKETKU' : i ? 'TERAKHIR' : 'PERTAMA', mid + (tix.length < 2 ? 0 : i ? 195 : -195), top + ph + 88, i ? 2.5 : -3));
      y = top + ph + (tall ? 100 : 115) + (tix.length ? tixH : 0);
      const whom = list.length > 1 ? 'mereka' : 'dia';
      const big = !rs.length ? `udah ketemu ${list.length ? whom : 'member'} ${ms.length}x` : list.length ? `udah nonton ${whom} ${rs.length}x` : setlist.value ? `udah nonton ${rs.length}x` : `udah ke teater ${rs.length}x`;
      HAND(c, big, mid, y, tall ? 80 : 96, INK, 860);
      c.font = `700 96px ${CARD_H}`;
      HAND(c, count2(ms, '  ·  '), mid, y + (tall ? 60 : 70), tall ? 46 : 54, RED);
      y += tall ? 112 : 130;
      lines.forEach(t => { HAND(c, t, mid, y, tall ? 40 : 44, INK, 860); y += lineH; });
      drawSets(mid);
      drawMap(mid);
      }
    }
    if (memo.value.trim()) HAND(c, `“${memo.value.trim()}”`, land ? right : mid, H - 92, land ? 48 : 56, RED, land ? 820 : 900);
    const foot = [brand.checked && `— ${document.querySelector('h1').textContent}`, paid && `tiket ${rupiah(paid)}`].filter(Boolean).join(' · ');
    if (foot) HAND(c, foot, W - 44, H - 28, 34, MUTE, 800, 'right');
    const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const file = `wrapped-${slug(list.join('-') || 'semua')}${setlist.value ? '-' + slug(setlist.value) : ''}-${year.value || 'all'}${month.value ? '-' + month.value : ''}.png`;
    const warn = hidden.length ? `Disembunyikan supaya foto tidak sesak: ${hidden.join(' dan ')}.` : '';
    return {cv, file, text: `${title}, ${period}`, warn};
  }
  async function card() {
    const k = await build();
    if (k.error) return alert(k.error);
    openShare({title: 'Bagikan Wrapped', formats: false, file: k.file, text: k.text, render: async () => k.cv});
  }
  let timer, seq = 0;
  function later() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!box.open) return;
      const mine = ++seq, k = await build();
      if (mine !== seq) return; // hasil lama, sudah ada yang lebih baru
      info.textContent = k.error || k.warn;
      if (k.cv) k.cv.style.cssText = `width:100%;max-width:${isLand() ? 560 : 320}px;height:auto;border-radius:10px;display:block`;
      preview.replaceChildren(...(k.cv ? [k.cv] : []));
    }, 350);
  }
  // pengaturan terakhir disimpan di browser ini
  const OPTS = {size, mode, theme, map, stubs, songs, price, brand}, OKEY = 'wrapped_custom_opts';
  try {
    const saved = JSON.parse(localStorage.getItem(OKEY)) || {};
    Object.entries(OPTS).forEach(([k, i]) => {
      if (i.type === 'checkbox') { if (typeof saved[k] === 'boolean') i.checked = saved[k]; }
      else if ([...i.options].some(o => o.value === saved[k])) i.value = saved[k];
    });
  } catch (e) { /* penyimpanan tidak tersedia: pakai bawaan */ }
  const save = () => { try { localStorage.setItem(OKEY, JSON.stringify(Object.fromEntries(Object.entries(OPTS).map(([k, i]) => [k, i.type === 'checkbox' ? i.checked : i.value])))); } catch (e) {} };
  Object.values(OPTS).forEach(i => i.addEventListener('change', save));
  box.addEventListener('toggle', () => { if (box.open) { refresh(); later(); } });
  box.addEventListener('change', later);
  songs.addEventListener('change', summaries);
  memo.addEventListener('input', later);
  [who, grid].forEach(n => n.addEventListener('click', later));
  find.addEventListener('input', chips);
  [mode, extra, size].forEach(s => s.addEventListener('change', refresh));
  [year, month, setlist].forEach(s => s.addEventListener('change', refresh));
  // rangkuman berubah karena Restore: baca ulang
  window.addEventListener('wrapped-sums', () => { loadSums(); if (box.open) { summaries(); later(); } });
  make.onclick = card;
  // ---------- Video ucapan makasih: foto "tercuci" satu per satu, lalu halaman denah kursi ----------
  const vbtn = el('button', {type: 'button', className: 'btn', textContent: 'Buat video'}), vout = el('div', {});
  make.after(vbtn, vout);
  // versi pudar seperti cetakan instan yang belum muncul warnanya
  function faded(im) {
    const cv = el('canvas', {width: im.width, height: im.height}), c = cv.getContext('2d');
    c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, im.width, im.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = 150 + (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) * .4;
    c.putImageData(d, 0, 0);
    return cv;
  }
  async function video() {
    const type = window.MediaRecorder && ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4d0028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    if (!type) return alert('Browser ini belum bisa merekam video. Coba Chrome atau Safari terbaru.');
    const list = [...names], {rs, ms, photos} = data();
    const chosen = (await Promise.all(photos.filter(p => picked.has(p.photo)).map(async p => {
      const im = await load(p.photo);
      return {...p, img: im && p.kind === 'ck' && !p.ev ? noDate(im) : im};
    }))).filter(p => p.img).sort((a, b) => a.date.localeCompare(b.date)); // dari yang terlama
    if (!chosen.length) return alert('Pilih foto dulu.');
    await cardFonts();
    await document.fonts.load('700 40px Caveat').catch(() => {});
    useTheme(theme.value);
    const land = isLand(), W = land ? 1920 : 1080, H = land ? 1080 : +size.value, mid = land ? 540 : 584, right = land ? 1440 : mid;
    const cols = land ? Math.min(3, chosen.length) : chosen.length < 3 ? 1 : 2, rows = Math.ceil(chosen.length / cols);
    // tiket pertama dan terakhir, ikut pilihan yang sama dengan kartu; area foto dikecilkan supaya muat
    const urut = [...rs].sort((a, b) => a.date.localeCompare(b.date));
    const tix = stubs.checked ? [...new Set([urut[0], urut[urut.length - 1]])].filter(Boolean) : [];
    const area = land ? {y: 240, w: 800, h: tix.length ? 630 : 800} : {y: 270, w: 900, h: H - (H > 1500 ? 540 : 300) - (tix.length ? 200 : 0)};
    const cw = area.w / cols, ch = Math.min(area.h / rows, 760);
    // setlist yang ditonton, sama seperti di kartu: maksimal 6, dua kolom
    const allSets = songs.checked && !setlist.value ? countSets(rs) : [], sets = allSets.slice(0, 8), rest = allSets.length - sets.length;
    // posisi teks dan denah: halaman kanan (landscape) atau halaman kedua (tegak); ada dua susunan, dengan dan tanpa daftar setlist
    const at = sets.length
      ? land ? {big: 140, count: 210, stage: 300, map: 320, head: 650, row: 715, step: 76, thanks: 998} : H > 1500 ? {big: 330, count: 420, stage: 540, map: 570, head: 970, row: 1050, step: 96, thanks: 1480} : {big: 190, count: 265, stage: 350, map: 370, head: 690, row: 755, step: 76, thanks: 1120}
      : land ? {big: 190, count: 275, stage: 385, map: 415, thanks: 860} : H > 1500 ? {big: 480, count: 570, stage: 720, map: 750, thanks: 1320} : {big: 300, count: 390, stage: 510, map: 540, thanks: 1090};
    if (land && sets.length > 6) Object.assign(at, {head: 610, row: 670, step: 74, thanks: 1012});
    // tiap foto digambar sekali di kanvas sendiri (pudar dan berwarna), lalu tinggal ditumpuk
    const cards = chosen.map((p, i) => {
      const draw = img => {
        const cv = el('canvas', {width: Math.ceil(cw + 80), height: Math.ceil(ch + 80)});
        photo(cv.getContext('2d'), {...p, img}, cv.width / 2, cv.height / 2, cw * .93, ch * .9, [-4, 3, -2, 4, -3, 2][i % 6]);
        return cv;
      };
      const n = Math.min(cols, chosen.length - Math.floor(i / cols) * cols);
      return {pale: draw(faded(p.img)), full: draw(p.img), x: mid + (i % cols - (n - 1) / 2) * cw, y: area.y + (area.h - rows * ch) / 2 + (Math.floor(i / cols) + .5) * ch};
    });
    const period = !year.value ? 'dari awal sampai sekarang' : month.value ? `${month.selectedOptions[0].text.toLowerCase()} ${year.value}` : `selama ${year.value}`;
    const title = !list.length ? 'catatan ngidol' : list.map(n => list.length > 1 ? n.split(' ')[0] : n).join(' + ');
    const seats = [...rs].sort((a, b) => a.date.localeCompare(b.date));
    const thanks = memo.value.trim() || 'makasih ya';
    const clamp = v => Math.max(0, Math.min(1, v));
    const EACH = .8, tTiket = 1 + chosen.length * EACH, t1 = tTiket + tix.length * EACH + 1, tSum = t1 + 3.4, tEnd = tSum + (sets.length ? sets.length * .45 + .8 : 0), huruf = Array.from(thanks), tKetik = Math.max(1.2, Math.min(2, huruf.length * .06)), end = tEnd + tKetik + 2.2;
    const cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d');
    cv.style.cssText = `width:100%;max-width:${land ? 560 : 280}px;height:auto;border-radius:10px;display:block`;
    const fold = () => { if (land) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(956, 0, 8, H); } };
    function frame(t) {
      c.globalAlpha = 1;
      paper(c, W, H); fold();
      c.globalAlpha = clamp(t / .6);
      scribble(c, mid, 172, HAND(c, title, mid, 152, 120, INK, 880));
      HAND(c, period, mid, 232, 48, RED, 880);
      cards.forEach((k, i) => {
        const sec = t - 1 - i * EACH;
        if (sec <= 0) return;
        const z = 1 + .15 * (1 - clamp(sec / .25)); // "plek" saat ditempel
        c.save(); c.translate(k.x, k.y); c.scale(z, z);
        c.globalAlpha = clamp(sec / .2); c.drawImage(k.pale, -k.pale.width / 2, -k.pale.height / 2);
        c.globalAlpha = clamp((sec - .2) / .7); c.drawImage(k.full, -k.full.width / 2, -k.full.height / 2);
        c.restore();
      });
      tix.forEach((r, i) => {
        const sec = t - tTiket - i * EACH;
        if (sec <= 0) return;
        const z = 1 + .15 * (1 - clamp(sec / .25));
        c.save(); c.translate(mid + (tix.length < 2 ? 0 : i ? 190 : -190), area.y + area.h + (land ? 95 : 100)); c.scale(z, z);
        c.globalAlpha = clamp(sec / .3);
        stub(c, r, tix.length < 2 ? 'TIKETKU' : i ? 'TERAKHIR' : 'PERTAMA', 0, 0, i ? 2.5 : -3);
        c.restore();
      });
      c.globalAlpha = 1;
      if (t < t1) return;
      const slide = land ? 0 : Math.pow(1 - clamp((t - t1) / .7), 3); // tegak: halaman baru menggeser dari kanan
      c.save(); c.translate(slide * W, 0);
      if (!land) paper(c, W, H);
      const muncul = (mulai, lama = .8) => c.globalAlpha = clamp((t - mulai) / lama); // bagian kanan masuk pelan, berurutan
      const p = clamp((t - t1 - .5) / 2.4), n = Math.round(p * seats.length), counts = {};
      seats.slice(0, n).forEach(r => counts[r.seat] = (counts[r.seat] || 0) + 1);
      const whom = list.length > 1 ? 'mereka' : 'dia';
      const head = !seats.length ? `udah ketemu ${list.length ? whom : 'member'} ${ms.length}x` : list.length ? `udah nonton ${whom} ${n}x` : `udah ke teater ${n}x`;
      muncul(t1);
      HAND(c, head, right, at.big, 96, INK, 860);
      muncul(t1 + .2);
      HAND(c, count2(ms, '  ·  '), right, at.count, 56, RED, 860);
      if (seats.length) {
        muncul(t1 + .4);
        HAND(c, 'panggung', right, at.stage, 40, MUTE);
        seatMap(c, right, at.map, land ? (sets.length ? 9 : 10) : H > 1500 ? 11 : 9, land || H < 1500 ? 4 : 5, counts);
      }
      c.globalAlpha = 1;
      if (sets.length) {
        c.globalAlpha = clamp((t - tSum) / .4);
        scribble(c, right, at.head + 14, HAND(c, 'setlist yang udah ditonton', right, at.head, 46, RED, 840));
        sets.forEach(([name, num], i) => {
          c.globalAlpha = clamp((t - tSum - .3 - i * .45) / .35);
          const x = i % 2 ? right + 20 : right - 424, sy = at.row + Math.floor(i / 2) * at.step, sum = (sums[sumKey(name)] || '').trim();
          HAND(c, `✓ ${name} (${num}x)`, x, sy, 42, INK, 420, 'left');
          if (sum) { c.save(); c.globalAlpha *= .72; HAND(c, sum, x + 36, sy + 36, 36, INK, 390, 'left'); c.restore(); } // sedikit lebih muda dari judulnya
        });
        if (rest) HAND(c, `+ ${rest} setlist lagi`, right, at.row + Math.ceil(sets.length / 2) * at.step, 34, MUTE);
      }
      // catatan penutup diketik; ukuran dan titik mulai dihitung dari kalimat utuh supaya teksnya tidak geser
      c.globalAlpha = 0;
      const lebar = HAND(c, thanks, right, at.thanks, 88, RED, 840);
      c.globalAlpha = 1; c.textAlign = 'left';
      c.fillText(huruf.slice(0, Math.round(clamp((t - tEnd) / tKetik) * huruf.length)).join(''), right - lebar / 2, at.thanks);
      c.globalAlpha = clamp((t - tEnd) / .8);
      if (brand.checked) HAND(c, `— ${document.querySelector('h1').textContent}`, W - 44, H - 40, 34, MUTE, 800, 'right');
      c.restore();
    }
    frame(0);
    vbtn.disabled = true; vbtn.textContent = 'Merekam… jangan pindah tab';
    vout.replaceChildren(cv);
    try {
      const stream = cv.captureStream(30), rec = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: 5e6}), parts = [];
      let cutAt = 0, why = '', now2 = 0; // perekam bisa berhenti sendiri sebelum animasi selesai
      rec.onerror = e => why = e.error ? `${e.error.name}: ${e.error.message}` : 'error perekam';
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const stopped = new Promise(ok => rec.onstop = ok);
      rec.start(1000);
      await new Promise(ok => {
        let t0;
        const tick = now => { t0 ??= now; const t = (now - t0) / 1000; if (!cutAt && rec.state === 'inactive') cutAt = now2; now2 = t; frame(Math.min(t, end)); t < end ? requestAnimationFrame(tick) : ok(); };
        requestAnimationFrame(tick);
      });
      if (rec.state === 'inactive') cutAt ||= now2; else rec.stop();
      await stopped;
      stream.getTracks().forEach(x => x.stop());
      const ext = type.includes('mp4') ? 'mp4' : 'webm', url = URL.createObjectURL(new Blob(parts, {type: type.split(';')[0]}));
      const player = el('video', {src: url, controls: true, playsInline: true});
      player.style.cssText = cv.style.cssText;
      if (cutAt) alert(`Rekaman terpotong di detik ${cutAt.toFixed(1)} dari ${end.toFixed(1)}. ${why}`);
      vout.replaceChildren(player, el('a', {href: url, download: `makasih-${list.join('-').toLowerCase().replace(/\s+/g, '-') || 'semua'}.${ext}`, className: 'btn main', textContent: `Unduh video (.${ext})`}));
    } finally { vbtn.disabled = false; vbtn.textContent = 'Buat video'; }
  }
  vbtn.onclick = video;
})();
