/* assets/js/wrapped-custom.js — Wrapped custom (khusus admin): per periode dan/atau per member, maksimal 6 foto. */
(() => {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const MAX = 6;
  let picked = new Set();

  // semua pertemuan 2-Shot/Chekicha: teater, Solo, dan tiket/event
  const meets = () => [
    ...records.flatMap(r => extras(r).map(x => ({member: x.member, kind: x.k, date: r.date, photo: x.photo}))),
    ...solo.map(w => ({member: w.member, kind: w.kind, date: w.date, photo: w.photo})),
    ...eventShots().map(t => ({member: t.member, kind: 'ts', date: t.date, photo: t.photo}))
  ];
  const box = el('details', {className: 'pubopt'});
  const year = el('select', {}), month = el('select', {}), member = el('select', {});
  const price = el('input', {type: 'checkbox'});
  const grid = el('div', {}), note = el('small', {}), make = el('button', {type: 'button', className: 'btn main', textContent: 'Buat kartu'});
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  box.append(el('summary', {textContent: 'Wrapped custom'}), el('div', {className: 'pubopt-b'},
    el('label', {}, 'Tahun ', year), el('label', {}, 'Bulan ', month), el('label', {}, 'Member ', member),
    el('label', {}, price, ' Tampilkan total harga tiket'), note, grid, make));
  document.querySelector('#view-crud .tools').append(box);

  const fill = (sel, first, list) => {
    const old = sel.value;
    sel.replaceChildren(new Option(first, ''), ...list.map(([v, t]) => new Option(t, v)));
    sel.value = list.some(([v]) => v === old) ? old : '';
  };
  const inPeriod = d => (!year.value || d.startsWith(year.value)) && (!month.value || d.slice(5, 7) === month.value);
  function data() {
    const name = member.value;
    const rs = records.filter(r => inPeriod(r.date) && (!name || (r.lineup || []).includes(name) || extras(r).some(x => x.member === name)));
    const ms = meets().filter(x => inPeriod(x.date) && (!name || x.member === name));
    return {name, rs, ms, photos: [...new Set(ms.filter(x => x.photo).sort((a, b) => b.date.localeCompare(a.date)).map(x => x.photo))]};
  }
  function refresh() {
    const dates = [...records.map(r => r.date), ...meets().map(x => x.date)];
    fill(year, 'Semua tahun', [...new Set(dates.map(d => d.slice(0, 4)))].sort().reverse().map(y => [y, y]));
    fill(month, 'Semua bulan', Array.from({length: 12}, (_, i) => [String(i + 1).padStart(2, '0'), new Date(2000, i, 1).toLocaleDateString('id-ID', {month: 'long'})]));
    month.disabled = !year.value;
    if (!year.value) month.value = '';
    fill(member, 'Semua member', knownMembers().map(n => [n, n]));
    const {photos} = data();
    picked = new Set(photos.slice(0, MAX));
    grid.replaceChildren(...photos.map(src => {
      const img = el('img', {src, alt: 'Foto pilihan', loading: 'lazy'});
      const b = el('button', {type: 'button'}, img);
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

  async function card() {
    const {name, rs, ms} = data();
    if (!rs.length && !ms.length) return alert('Tidak ada data untuk pilihan ini.');
    const period = !year.value ? 'Semua waktu' : month.value ? `${month.selectedOptions[0].text} ${year.value}` : year.value;
    const imgs = (await Promise.all([...picked].map(load))).filter(Boolean);
    await cardFonts();
    const W = 1080, H = 1350, cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d');
    cardBg(c, W, H, +year.value || 1);
    c.textAlign = 'center';
    const text = (t, x, y, size, color, max = W - 120) => { c.fillStyle = color; fitFont(c, t, max, size, 800); c.fillText(t, x, y); };
    text('THEATER WRAPPED', W / 2, 80, 26, '#e4e4e7');
    text(name || period, W / 2, 180, 84, '#ff2a5f');
    if (name) text(period, W / 2, 232, 34, '#fff');
    const top = fn => (tally(rs, fn) || ['-'])[0];
    const stats = [
      [name ? 'DITONTON TAMPIL' : 'SHOW', rs.length],
      ['2-SHOT', ms.filter(x => x.kind === 'ts').length],
      ['CHEKICHA', ms.filter(x => x.kind === 'ck').length],
      ['SETLIST TERBANYAK', top(r => r.setlist)],
      ['KURSI FAVORIT', top(r => r.seat)],
      name ? ['PERTAMA KETEMU', ms.map(x => x.date).sort()[0] || '-'] : ['MEMBER TERATAS', (tally(ms, x => x.member) || ['-'])[0]]
    ];
    stats.forEach(([label, val], i) => {
      const x = 60 + (i % 3) * 325, y = 270 + Math.floor(i / 3) * 150;
      glass(c, x, y, 310, 132, 24);
      text(label, x + 155, y + 42, 19, '#a1a1aa', 280);
      text(String(val), x + 155, y + 100, 42, '#fff', 280);
    });
    const counts = {};
    rs.forEach(r => counts[r.seat] = (counts[r.seat] || 0) + 1);
    drawMiniMap(c, W / 2, 590, imgs.length ? 16 : 30, 3, counts, null);
    // foto: 3 kolom, utuh (tidak dipotong) supaya kedua orang di 2-Shot tetap kelihatan
    imgs.forEach((im, i) => {
      const w = 300, h = 232, row = Math.floor(i / 3), inRow = Math.min(3, imgs.length - row * 3);
      const x = (W - inRow * w - (inRow - 1) * 20) / 2 + (i % 3) * (w + 20), y = 800 + row * (h + 12);
      const k = Math.min(w / im.width, h / im.height);
      c.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k);
    });
    const paid = price.checked ? rs.reduce((a, r) => a + (r.harga || 0), 0) : 0;
    if (paid) text(`Total tiket teater ${rupiah(paid)}`, W / 2, 1295, 26, '#e4e4e7');
    text(document.querySelector('h1').textContent, W / 2, 1330, 22, '#9a9aa4');
    const file = `wrapped-${(name || 'semua').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${year.value || 'all'}${month.value ? '-' + month.value : ''}.png`;
    openShare({title: 'Bagikan Wrapped', formats: false, file, text: `Theater Wrapped ${name ? name + ' · ' : ''}${period}`, render: async () => cv});
  }
  box.addEventListener('toggle', () => box.open && refresh());
  [year, month, member].forEach(s => s.addEventListener('change', refresh));
  make.onclick = card;
})();
