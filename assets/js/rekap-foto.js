/* assets/js/rekap-foto.js — Rekap foto (khusus admin): pilih foto sendiri, dibagi jadi beberapa halaman siap posting. */
(() => {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const select = list => el('select', {}, ...list.map(([v, t]) => new Option(t, v)));
  const all = () => [
    ...records.flatMap(r => extras(r).map(x => ({member: x.member, kind: x.k, date: r.date, photo: x.photo, setlist: r.setlist, from: 'teater'}))),
    ...solo.map(w => ({member: w.member, kind: w.kind, date: w.date, photo: w.photo, setlist: w.setlist, from: 'solo'})),
    ...eventShots().map(t => ({member: t.member, kind: 'ts', date: t.date, photo: t.photo, from: 'event'}))
  ].filter(x => x.photo).sort((a, b) => a.date.localeCompare(b.date));

  const year = el('select', {}), month = el('select', {}), setlist = el('select', {}), member = el('select', {});
  const kind = select([['', '2-Shot & cheki'], ['ts', '2-Shot'], ['ck', 'Cheki']]);
  const from = select([['', 'Semua'], ['teater', 'Teater'], ['event', 'Event'], ['solo', 'Solo']]);
  const size = select([['1350', 'Feed 4:5'], ['1920', 'Story 9:16'], ['1080', 'Kotak 1:1']]);
  const per = select([['4', '4'], ['6', '6'], ['9', '9'], ['12', '12']]); per.value = '9';
  const theme = select([['pink', 'Pink'], ['book', 'Krem'], ['dark', 'Gelap']]);
  const title = el('input', {type: 'text', maxLength: 40, placeholder: 'otomatis'});
  const caps = el('input', {type: 'checkbox', checked: true});
  const crop = el('input', {type: 'checkbox', checked: true});
  const grid = el('div', {}), note = el('small', {}), out = el('div', {});
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;max-height:320px;overflow:auto';
  const picked = new Map(); // foto -> data, urutan pilih = urutan di kartu
  let shown = [];
  const btn = (text, fn, cls = 'btn-s') => el('button', {type: 'button', className: cls, textContent: text, onclick: fn});
  const box = el('details', {className: 'pubopt'});
  box.append(el('summary', {textContent: 'Rekap foto'}), el('div', {className: 'pubopt-b'},
    el('label', {}, 'Tahun ', year), el('label', {}, 'Bulan ', month), el('label', {}, 'Setlist ', setlist), el('label', {}, 'Member ', member),
    el('label', {}, 'Jenis ', kind), el('label', {}, 'Dari ', from),
    btn('Pilih semua yang tampil', () => { shown.forEach(p => picked.set(p.photo, p)); paint(); }), btn('Kosongkan', () => { picked.clear(); paint(); }),
    note, grid,
    el('label', {}, 'Judul ', title), el('label', {}, 'Ukuran ', size), el('label', {}, 'Foto per halaman ', per), el('label', {}, 'Tema ', theme),
    el('label', {}, caps, ' Tulis nama & tanggal'), el('label', {}, crop, ' Cheki: foto member saja'), btn('Buat kartu', build, 'btn main'), out));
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
  const heading = () => title.value.trim() || [setlist.value || member.value || 'rekap ngidol',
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
  async function build() {
    if (!picked.size) return alert('Pilih foto dulu.');
    out.replaceChildren('Membuat kartu…');
    await cardFonts();
    const items = await Promise.all([...picked.values()].map(async p => ({...p, img: await loadImg(p.photo)})));
    if (crop.checked) items.forEach(p => { if (p.img && p.kind === 'ck') p.img = memberOnly(p.img); });
    const ok = items.filter(p => p.img), n = +per.value, pages = Math.ceil(ok.length / n);
    const [bg, ink] = {pink: ['#ffe3ec', '#7a1038'], book: ['#f7f1e1', '#2b2a4c'], dark: ['#17151c', '#f4f1ea']}[theme.value];
    out.replaceChildren(...(ok.length < items.length ? [`${items.length - ok.length} foto gagal dimuat. `] : []));
    for (let pg = 0; pg < pages; pg++) {
      const list = ok.slice(pg * n, (pg + 1) * n), W = 1080, H = +size.value;
      const cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      c.fillStyle = ink; c.textAlign = 'center';
      fitTxt(c, heading(), 960, 96, 700, 'Caveat'); c.fillText(heading(), W / 2, 120);
      // jumlah kolom dipilih supaya foto (rasio 3:4) tampil sebesar mungkin
      const aw = W - 80, ah = H - 240;
      let cols = 1, best = 0;
      for (let k = 1; k <= list.length; k++) {
        const s = Math.min(aw / k, ah / Math.ceil(list.length / k) * .75);
        if (s > best) { best = s; cols = k; }
      }
      const rows = Math.ceil(list.length / cols), cw = aw / cols, ch = ah / rows, cap = caps.checked ? 44 : 0;
      list.forEach((p, i) => {
        const r = Math.floor(i / cols), inRow = Math.min(cols, list.length - r * cols);
        const cx = W / 2 + (i % cols - (inRow - 1) / 2) * cw, cy = 170 + (r + .5) * ch;
        const k = Math.min((cw - 36) / p.img.width, (ch - 36 - cap) / p.img.height), w = p.img.width * k, h = p.img.height * k;
        c.save(); c.translate(cx, cy); c.rotate((i % 2 ? 1.5 : -1.5) * Math.PI / 180);
        c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
        c.fillStyle = '#fff'; c.fillRect(-w / 2 - 10, -(h + cap) / 2 - 10, w + 20, h + cap + 20);
        c.shadowColor = 'transparent';
        c.drawImage(p.img, -w / 2, -(h + cap) / 2, w, h); // pas di bingkai, tidak dipotong lagi
        if (cap) {
          const t = `${p.member.split(' ')[0]}, ${fmtDate(p.date)}`;
          c.fillStyle = '#2b2a4c'; fitTxt(c, t, w, 34, 700, 'Caveat', 14); c.fillText(t, 0, (h + cap) / 2 - 6, w);
        }
        c.restore();
      });
      const count = k => ok.filter(p => p.kind === k).length;
      c.fillStyle = ink; c.font = '700 40px Caveat';
      c.fillText([count('ts') && `${count('ts')}x 2-shot`, count('ck') && `${count('ck')}x cheki`].filter(Boolean).join(', ') + (pages > 1 ? `   ${pg + 1}/${pages}` : ''), W / 2, H - 28);
      cv.style.cssText = 'width:100%;max-width:300px;height:auto;display:block;border-radius:10px';
      const file = `rekap-${heading().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${pg + 1}.png`;
      out.append(cv, btn(`Bagikan halaman ${pg + 1}`, () => openShare({title: 'Bagikan rekap', formats: false, file, text: heading(), render: async () => cv}), 'btn main'));
    }
  }
  box.addEventListener('toggle', () => { if (box.open) refresh(); });
  [year, month, setlist, member, kind, from].forEach(s => s.addEventListener('change', refresh));
})();
