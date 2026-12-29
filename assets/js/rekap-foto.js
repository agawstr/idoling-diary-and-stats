/* assets/js/rekap-foto.js — Rekap foto (khusus admin): pilih foto sendiri, dibagi jadi beberapa halaman siap posting. */
(() => {
  const fmtDate = d => d.split('-').reverse().join('.'); // khusus rekap foto: 28.12.2026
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
  const theme = select([['scrap', 'Scrapbook denim'], ['baby', 'Scrapbook baby blue'], ['dump', 'Photo dump'], ['collage', 'Kolase'], ['table', 'Meja'], ['hang', 'Gantungan'], ['night', 'Gantungan malam'], ['pink', 'Binder pink'], ['book', 'Binder krem'], ['dark', 'Binder hitam']]);
  const split = select([['', 'Tidak dipisah'], ['cat', 'Kategori (rulet, cheki, event)'], ['setlist', 'Setlist'], ['event', 'Nama event'], ['month', 'Bulan']]);
  let group = ''; // judul kelompok yang sedang digambar
  const groupOf = p => ({cat: p.cat, setlist: p.setlist || p.event || 'Lainnya', event: p.event || 'Di luar event', month: `${MON_ID[+p.date.slice(5, 7) - 1]} ${p.date.slice(0, 4)}`})[split.value] || '';
  const title = el('input', {type: 'text', maxLength: 40, placeholder: 'teks bebas (kosong = otomatis)'});
  const caps = el('input', {type: 'checkbox', checked: true});
  const crop = el('input', {type: 'checkbox', checked: true}), light = el('input', {type: 'checkbox', checked: true}), words = el('input', {type: 'checkbox', checked: true});
  const grid = el('div', {}), note = el('small', {}), out = el('div', {});
  grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;max-height:320px;overflow:auto';
  const NKEY = 'rekap_foto_tulisan', notes = el('details', {}), ticket = el('input', {type: 'checkbox', checked: true});
  let memo = {};
  try { memo = JSON.parse(localStorage.getItem(NKEY)) || {}; } catch (e) {}
  const every = el('input', {type: 'checkbox', checked: true});
  document.head.append(el('link', {rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap'}));
  const picked = new Map(); // foto -> data, urutan pilih = urutan di kartu
  let shown = [];
  const photoRow = el('div', {}), groupRow = el('div', {}), orderBox = el('div', {});
  photoRow.style.cssText = groupRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0';
  const editor = el('div', {}), gallery = el('div', {});
  const btn = (text, fn, cls = 'btn-s') => el('button', {type: 'button', className: cls, textContent: text, onclick: fn});
  const box = el('details', {className: 'pubopt'});
  const step = (name, ...kids) => { const d = el('details', {open: true}, el('summary', {textContent: name}), ...kids); d.style.margin = '10px 0'; return d; };
  box.append(el('summary', {textContent: 'Rekap foto'}), el('div', {className: 'pubopt-b'},
    step('1. Pilih foto', el('label', {}, 'Tahun ', year), el('label', {}, 'Bulan ', month), el('label', {}, 'Setlist ', setlist), el('label', {}, 'Member ', member),
      el('label', {}, 'Jenis ', kind), el('label', {}, 'Dari ', from),
      btn('Pilih semua yang tampil', () => { shown.forEach(p => picked.set(p.photo, p)); paint(); }), btn('Kosongkan', () => { picked.clear(); editor.replaceChildren(); paint(); }), note, grid),
    step('2. Susun', el('label', {}, 'Pisah slide per ', split), orderBox, editor, notes),
    step('3. Gaya', gallery, el('label', {}, 'Tema ', theme), el('label', {}, 'Judul ', title), el('label', {}, 'Ukuran ', size), el('label', {}, 'Foto per halaman ', per),
      el('label', {}, ticket, ' Selipkan sobekan tiket (tema Meja)'), el('label', {}, every, ' Kolase: tanggal di semua foto'), el('label', {}, caps, ' Tulis nama member'),
      el('label', {}, crop, ' Cheki: foto member saja'), el('label', {}, words, ' Tempel tulisan cheki'), el('label', {}, light, ' Perbaiki cahaya otomatis'), btn('Buat kartu', build, 'btn main'), out)));
  document.querySelector('#view-crud .tools').append(box);

  function fill(sel, first, values, text = v => v) {
    const old = sel.value;
    sel.replaceChildren(new Option(first, ''), ...values.map(v => new Option(text(v), v)));
    sel.value = values.includes(old) ? old : '';
  }
  const uniq = list => [...new Set(list.filter(Boolean))].sort();
  let groupOrder = [];
  const groupNames = () => {
    const now = [...new Set([...picked.values()].map(groupOf))];
    return [...groupOrder.filter(k => now.includes(k)), ...now.filter(k => !groupOrder.includes(k))];
  };
  // geser-susun (mouse dan sentuh): tahan satu kotak, geser ke posisi kotak lain
  function sortable(row, node, done) {
    node.style.cssText += ';touch-action:none;cursor:grab;user-select:none';
    node.onpointerdown = e => {
      e.preventDefault(); node.style.opacity = '.5';
      let moved = false; const x0 = e.clientX, y0 = e.clientY;
      const move = ev => {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        moved = true;
        const to = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-key]');
        if (!to || to === node || to.parentNode !== row) return;
        const kids = [...row.children];
        kids.indexOf(node) < kids.indexOf(to) ? to.after(node) : to.before(node);
      };
      const end = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        node.style.opacity = ''; if (!moved) return node.tap?.();
        done([...row.children].map(n => n.dataset.key)); paint();
      };
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    };
    return node;
  }
  function paintOrder() {
    photoRow.replaceChildren(...[...picked.values()].map(p => {
      const img = el('img', {src: p.photo, alt: p.member, draggable: false});
      img.style.cssText = 'width:56px;height:72px;object-fit:cover;display:block;border-radius:5px;pointer-events:none';
      const tile = el('div', {title: `${p.member}, ${fmtDate(p.date)}`}, img);
      tile.dataset.key = p.photo; tile.tap = () => adjust(p);
      return sortable(photoRow, tile, keys => {
        const old = new Map(picked); picked.clear(); keys.forEach(k => picked.set(k, old.get(k)));
      });
    }));
    groupRow.replaceChildren(...(split.value ? groupNames() : []).map((name, i) => {
      const chip = el('div', {textContent: `☰ ${i + 1}. ${name}`});
      chip.dataset.key = name; chip.style.cssText = 'padding:8px 12px;border:1px solid currentColor;border-radius:999px';
      return sortable(groupRow, chip, keys => { groupOrder = keys; });
    }));
    orderBox.replaceChildren(...(picked.size ? [el('small', {textContent: 'Geser foto untuk menyusun. Ketuk foto untuk mengatur potongannya.'}), photoRow] : []),
      ...(picked.size && split.value ? [el('small', {textContent: 'Geser untuk mengurutkan kelompok slide.'}), groupRow] : []));
  }
  function paint() {
    paintOrder();
    save(); clearTimeout(paint.t); paint.t = setTimeout(thumbs, 500);
    const order = [...picked.keys()];
    [...grid.children].forEach((b, i) => {
      const n = order.indexOf(shown[i].photo);
      b.style.borderColor = n < 0 ? 'transparent' : '#ff2a5f';
      b.lastChild.textContent = n < 0 ? '' : n + 1;
      b.setAttribute('aria-pressed', n >= 0);
    });
    notes.replaceChildren(el('summary', {textContent: 'Tulisan per foto (Scrapbook, Photo dump, Meja, Kolase, Binder)'}), ...[...picked.values()].map(p => {
      const i = el('input', {type: 'text', maxLength: 28, value: memo[p.photo] || '', placeholder: fmtDate(p.date)});
      i.oninput = () => { memo[p.photo] = i.value; try { localStorage.setItem(NKEY, JSON.stringify(memo)); } catch (e) {} };
      return el('label', {}, `${p.member.split(' ')[0]} `, i);
    }));
    const visible = new Set(shown.map(p => p.photo)), hidden = [...picked.keys()].filter(k => !visible.has(k));
    note.textContent = `${picked.size} foto dipilih, ${shown.length} tampil. Nomor = urutan di kartu.`;
    // pilihan lama tetap terbawa saat filter diganti: beri tahu, jangan diam-diam
    if (hidden.length) note.append(el('br', {}), `${hidden.length} foto terpilih ada di luar filter dan tetap masuk kartu. `,
      btn('Buang yang di luar filter', () => { hidden.forEach(k => picked.delete(k)); paint(); }));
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
  const heading = () => (split.value === 'cat' && CATS.find(x => x[0] === group)?.[1]) || group || title.value.trim() || [setlist.value || member.value || 'rekap ngidol',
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
  // tulisan di bingkai cheki dijadikan stiker, termasuk coretan yang naik ke dalam foto
  function sticker(im) {
    const W = im.width, H = im.height, cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d', {willReadFrequently: true});
    c.drawImage(im, 0, 0);
    const px = c.getImageData(0, 0, W, H).data, at = i => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
    let putih = 0; // bingkai asli: jalur paling atas putih polos (tembok terang di foto tidak lolos)
    const rows = Math.round(H * .03);
    for (let i = rows * W; i < 2 * rows * W; i++) putih += Math.min(...at(i)) >= 245 ? 1 : 0;
    if (putih < rows * W * .93) return null;
    let foot = 0; // tepi bawah foto: baris terakhir yang hampir penuh terisi
    for (let y = 0; y < H * .85; y++) {
      let n = 0;
      for (let x = Math.round(W * .15); x < W * .85; x++) n += Math.min(...at(y * W + x)) < 245 ? 1 : 0;
      if (n > W * .65) foot = y + 1;
    }
    const vivid = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) > 60 && !(r > 120 && g < 60 && b < 90); // merah = logo JKT48
    // kotak logo JKT48 (merah pekat); di dalamnya hanya warna spidol yang boleh diambil, supaya logo tidak ikut
    let lx0 = W, ly0 = H, lx1 = -1, ly1 = -1;
    for (let i = (foot + 5) * W; i < W * H; i++) {
      const [r, g, b] = at(i);
      if (r > 150 && g < 50 && b < 70) { const x = i % W, y = i / W | 0; lx0 = Math.min(lx0, x - 5); lx1 = Math.max(lx1, x + 5); ly0 = Math.min(ly0, y - 5); ly1 = Math.max(ly1, y + 5); }
    }
    const logo = i => { const x = i % W, y = i / W | 0; return x >= lx0 && x <= lx1 && y >= ly0 && y <= ly1; };
    const on = new Uint8Array(W * H), queue = [], sum = [0, 0, 0];
    for (let i = (foot + 5) * W; i < W * H; i++) if (!logo(i) && vivid(at(i))) { on[i] = 1; queue.push(i); at(i).forEach((v, k) => sum[k] += v); }
    if (queue.length < W * H * .002) return null; // tidak ada tulisan
    const pen = sum.map(v => v / queue.length), far = i => Math.hypot(...at(i).map((v, k) => v - pen[k]));
    queue.splice(0).forEach(i => far(i) < 60 ? queue.push(i) : on[i] = 0); // buang sisa tepi foto yang bukan warna spidol
    for (let q = 0; q < queue.length; q++) { // telusuri goresan yang menyambung ke atas dan yang melewati logo
      const i = queue[q];
      for (const j of [i - 1, i + 1, i - W, i + W, i - 2 * W, i + 2 * W]) if (j >= 0 && j < W * H && !on[j] && far(j) < (logo(j) ? 45 : 60)) { on[j] = 1; queue.push(j); }
    }
    const seen = new Uint8Array(W * H), keep = []; // buang bintik kecil yang bukan goresan
    for (const start of queue) {
      if (seen[start]) continue;
      const part = [start]; seen[start] = 1;
      for (let q = 0; q < part.length; q++) for (const d of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1, -2 * W, 2 * W]) { const j = part[q] + d; if (on[j] && !seen[j]) { seen[j] = 1; part.push(j); } }
      if (part.length > W * H * .00012) for (const i of part) keep.push(i);
    }
    queue.length = 0; for (const i of keep) queue.push(i);
    if (!queue.length) return null;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    queue.forEach(i => { const x = i % W, y = i / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const pad = Math.ceil(W * .035), w = x1 - x0 + 1 + 2 * pad, h = y1 - y0 + 1 + 2 * pad;
    const ink = el('canvas', {width: w, height: h}), ic = ink.getContext('2d'), data = ic.createImageData(w, h);
    queue.forEach(i => data.data.set([...at(i), 255], ((i / W | 0) - y0 + pad) * w * 4 + (i % W - x0 + pad) * 4));
    ic.putImageData(data, 0, 0);
    // goresan ditebalkan, lalu pinggiran putih dan garis gelap tipis di luarnya supaya terbaca di latar apa pun
    const grow = (src, r, color) => {
      const o = el('canvas', {width: w, height: h}), g = o.getContext('2d');
      for (let a = 0; a < 16; a++) g.drawImage(src, Math.cos(a * Math.PI / 8) * r, Math.sin(a * Math.PI / 8) * r);
      if (color) { g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
      else g.drawImage(src, 0, 0);
      return o;
    };
    const bold = grow(ink, W * .004), white = grow(bold, W * .014, '#fff'), out = grow(white, W * .005, 'rgba(35,15,45,.85)');
    out.getContext('2d').drawImage(white, 0, 0); out.getContext('2d').drawImage(bold, 0, 0);
    return out;
  }
  // stiker digambar paling akhir supaya tidak tertimpa foto atau selotip lain
  const later = [], stiker = {}; // atur manual per foto: x, y (0 sampai 1), k (ukuran), off
  let hit = null; // kotak stiker terakhir, untuk diseret di pratinjau
  function stick(c, m, x, y, w, h, lift = 0) {
    const s = m.sticker;
    const u = stiker[m.fid] || {};
    hit = null;
    if (!s || u.off) return;
    const k = Math.min(Math.min(w * .96 / s.width, h * .34 / s.height) * (u.k || 1), w / s.width, h / s.height), sw = s.width * k, sh = s.height * k, at = c.getTransform();
    const keep = (v, half, len) => Math.min(len - half, Math.max(half, v)); // selalu utuh di dalam foto
    const cx = x + keep(u.x == null ? w / 2 : u.x * w, sw / 2, w), cy = y + keep(u.y == null ? h - lift - sh / 2 - h * .015 : u.y * h, sh / 2, h);
    hit = {cx, cy, sw, sh};
    later.push(() => {
      c.save(); c.setTransform(at); c.translate(cx, cy); c.rotate(-.05);
      c.shadowColor = 'rgba(15,8,20,.6)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
      c.drawImage(s, -sw / 2, -sh / 2, sw, sh); c.restore();
    });
  }
  // cahaya otomatis, lembut: rentang gelap-terang direntangkan, foto gelap diangkat. Hanya terang/kontras, isi foto tidak diubah.
  function fixLight(im) {
    const cv = el('canvas', {width: im.width, height: im.height}), c = cv.getContext('2d', {willReadFrequently: true});
    c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, cv.width, cv.height), px = d.data, hist = new Array(256).fill(0), n = px.length / 4;
    const lum = i => Math.round(px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114);
    for (let i = 0; i < px.length; i += 4) hist[lum(i)]++;
    const at = q => { let sum = 0, v = 0; while (v < 255 && (sum += hist[v]) < n * q) v++; return v; };
    const terang = at(.995), lo = Math.min(at(.005), 30), hi = terang < 185 ? Math.max(180, terang + 18) : Math.max(terang, 238), mid = (at(.5) - lo) / (hi - lo);
    const lift = Math.min(.55, Math.max(0, .42 - mid) * 2.5); // 0 untuk foto yang sudah cukup terang
    const lut = Array.from({length: 256}, (_, v) => { const x = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return 255 * (x + lift * x * (1 - x) * (1 - x)); });
    for (let i = 0; i < px.length; i += 4) { // dikali rata, dan tidak ada kanal yang boleh mentok putih
      const l = lum(i), top = Math.max(px[i], px[i + 1], px[i + 2]), k = l ? Math.min(lut[l] / l, Math.max(1, 250 / top)) : 1;
      px[i] *= k; px[i + 1] *= k; px[i + 2] *= k;
    }
    c.putImageData(d, 0, 0);
    return cv;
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
      putPhoto(c, p.img, -w / 2, 18, w, h);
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
    const stub = ticket.checked && cover ? 130 : 0; // ruang bawah untuk sobekan tiket
    const top = H * .15, rapi = list.some(p => p.img.sticker), fav = !rapi && first && list.length > 2 ? list[0] : null, rest = fav ? list.slice(1) : list;
    // cari grid yang cukup; sel di tengah dikosongkan untuk foto favorit supaya tidak ada foto yang hilang
    const fw = Math.min(W * .4, (H - top) * .42), mx = W / 2, my = top + (H - top - stub) * .48;
    let cells = [], cw, ch;
    for (let cols = 2; cells.length < rest.length; cols++) {
      cw = (W - 60) / cols;
      const rows = Math.max(1, Math.round((H - top - 40 - stub) / (cw * 1.25)));
      ch = (H - top - 40 - stub) / rows; cells = [];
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
      putPhoto(c, m, -w / 2, -(h + foot) / 2, w, h, 1 / 3);
      const t = (memo[p.photo] || '').trim() || (caps.checked ? p.member.split(' ')[0] + ', ' : '') + fmtDate(p.date);
      c.fillStyle = '#29253d'; c.textAlign = 'center'; fitTxt(c, t, w, Math.round(w * .11), 700, 'Caveat', 12);
      c.fillText(t, 0, (h + foot) / 2 - foot * .25, w); c.restore();
    };
    if (rapi) { // kisi pas, baris terakhir di tengah
      const cols = Math.ceil(Math.sqrt(rest.length * W / (H - top) * 1.25) - .1), rows = Math.ceil(rest.length / cols);
      cw = (W - 60) / cols; ch = (H - top - 40 - stub) / rows;
      cells = rest.map((p, i) => { const r = Math.floor(i / cols), n = Math.min(cols, rest.length - r * cols); return [W / 2 + (i % cols - (n - 1) / 2) * cw, top + (r + .5) * ch]; });
    }
    const pw = rapi ? Math.min(cw * .9, ch * .72) : Math.min(cw * 1.02, ch * .8); // ada stiker: jangan bertumpuk
    rest.forEach((p, i) => {
      const [x, y] = cells[Math.floor(i * cells.length / rest.length)];
      polaroid(p, x + (R() - .5) * cw * .14, y + (R() - .5) * ch * .08, pw * (.94 + R() * .08), (R() - .5) * .28);
    });
    if (fav) polaroid(fav, mx, my, fw, .03);
    const shows = records.filter(r => (!year.value || r.date.startsWith(year.value)) && (!month.value || r.date.slice(5, 7) === month.value) && (!setlist.value || r.setlist === setlist.value)).sort((a, b) => b.date.localeCompare(a.date));
    if (ticket.checked && cover && shows[0]) {
      const r = shows[0];
      c.save(); c.translate(W - 230, H - 85); c.rotate(-.09); shadow(); c.fillStyle = '#efb4cf'; c.fillRect(-185, -70, 370, 140); c.shadowColor = 'transparent';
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
    tall: [[.5, .47, .52, .41, 0], [.18, .12, .28, .2, -.04], [.5, .12, .28, .2, .015], [.82, .12, .28, .2, .04], [.12, .47, .19, .27, .04],
      [.88, .47, .19, .27, -.04], [.18, .835, .28, .22, .03], [.5, .835, .28, .22, -.015], [.82, .835, .28, .22, -.03]]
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
      putPhoto(c, m, -w / 2, -(h + foot) / 2, w, h);
      if (date) {
        const t = (memo[p.photo] || '').trim() || fmtDate(p.date);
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
  // tulisan bawah per kategori; angkanya total dari semua halaman, bukan isi satu halaman
  const CATS = [['2-Shot Rulet', '2-Shot Roulette'], ['Birthday 2-Shot', 'Birthday 2-Shot'], ['Event', '2-Shot Event'], ['Cheki', 'Chekicha']];
  let totals = null;
  const tally = list => CATS.map(([cat, name]) => list.some(p => p.cat === cat) && `${(totals || list).filter(p => p.cat === cat).length} ${name}`).filter(Boolean).join(' · ');
  // binder: halaman kantong cheki, nama ditulis spidol di selotip; pilihan pertama dilingkari hati
  function binder(c, W, H, list, per, pg, pages) {
    const [bg, page, ink] = {pink: ['#c4526f', '#f3b8c6', '#4a0d22'], book: ['#8a6a48', '#e9ddc3', '#2b2a4c'], dark: ['#08070a', '#24212a', '#f4f1ea']}[theme.value];
    let s = 11 + pg;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 24; c.shadowOffsetX = 8;
    c.fillStyle = page; c.beginPath(); c.roundRect(34, 24, W - 58, H - 48, 22); c.fill();
    c.shadowColor = 'transparent';
    for (let i = 1; i <= 6; i++) { // lubang ring
      const y = H * i / 7;
      c.fillStyle = bg; c.beginPath(); c.arc(72, y, 17, 0, 7); c.fill();
      c.strokeStyle = '#d8d6d2'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, y - 8); c.quadraticCurveTo(40, y - 26, 72, y); c.stroke();
    }
    const tape = (text, x, y, w, h, z, a) => {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = 'rgba(247,238,214,.96)'; c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2);
      for (let k = 1; k <= 5; k++) c.lineTo(w / 2 - (k % 2) * 8, -h / 2 + h * k / 5); // ujung sobek
      c.lineTo(-w / 2, h / 2);
      for (let k = 4; k >= 0; k--) c.lineTo(-w / 2 + (k % 2) * 8, -h / 2 + h * k / 5);
      c.fill();
      c.fillStyle = '#1d1a24'; c.textAlign = 'center'; c.textBaseline = 'middle';
      fitTxt(c, text, w - 26, z, 400, "'Permanent Marker'", 12); c.fillText(text, 0, 2, w - 26); c.restore();
    };
    const x0 = 112, y0 = 190, aw = W - x0 - 48, ah = H - y0 - 110;
    let cols = 1, best = 0;
    for (let k = 1; k <= per; k++) {
      const v = Math.min(aw / k, ah / Math.ceil(per / k) * .75);
      if (v > best) { best = v; cols = k; }
    }
    const rows = Math.ceil(per / cols), pw = aw / cols, ph = ah / rows;
    for (let i = 0; i < rows * cols; i++) { // kantong kosong tetap terlihat, seperti binder asli
      const x = x0 + (i % cols) * pw + 6, y = y0 + Math.floor(i / cols) * ph + 6, w = pw - 12, h = ph - 12, p = list[i];
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x, y, w, h);
      if (p) {
        const m = p.img, fw = w - 20, fh = h - 24, k = Math.max(fw / m.width, fh / m.height), sw = fw / k, sh = fh / k;
        c.save(); c.translate(x + w / 2 + R() * 6 - 3, y + h / 2 + 2); c.rotate((R() - .5) * .025);
        putPhoto(c, m, -fw / 2, -fh / 2, fw, fh, .25, 56); c.restore();
      }
      // kilau plastik + jahitan kantong
      c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x + w * .55, y); c.lineTo(x + w * .78, y); c.lineTo(x + w * .3, y + h); c.lineTo(x + w * .07, y + h); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
      c.setLineDash([9, 7]); c.strokeStyle = 'rgba(0,0,0,.22)'; c.strokeRect(x + 5, y + 5, w - 10, h - 10); c.setLineDash([]);
      if (!p) continue;
      const name = (memo[p.photo] || '').trim() || (caps.checked ? p.member.split(' ')[0] : fmtDate(p.date));
      tape(name, x + w / 2, y + h - 34, w * .82, 50, 32, (R() - .5) * .09);
      const [, mm, dd] = p.date.split('-');
      if (caps.checked) tape(`${dd}.${mm}`, x + 50, y + 26, 82, 34, 21, -.12 + R() * .08);
      if (!i && !pg) { // hati digambar tangan
        c.save(); c.translate(x + w - 42, y + 42); c.rotate(.2); c.strokeStyle = '#e8174f'; c.lineWidth = 7; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-48, -6, -22, -40, 0, -12); c.bezierCurveTo(20, -42, 50, -8, -5, 29); c.stroke(); c.restore();
      }
    }
    tape(heading(), x0 + aw / 2, 108, Math.min(aw, 720), 108, 66, -.022);
    c.fillStyle = ink; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.font = "34px 'Permanent Marker'";
    c.fillText(tally(list) + (pages > 1 ? `   hal. ${pg + 1}/${pages}` : ''), W - 56, H - 56, W - 180);
  }
  // scrapbook bersih: kain denim pudar (atau baby blue), jahitan, bingkai putih
  function scrap(c, W, H, list, pg, pages) {
    let s = 23; // latar sama di semua halaman supaya menyambung
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const baby = theme.value === 'baby', INK = '#1f3352';
    const [base, thread, foot] = baby ? ['#b9d2e8', '#ffffff', INK] : ['#587a9e', '#d9a66a', '#f4f1ea'];
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { // bagian yang pudar
      const x = R() * W, y = R() * H, r = 120 + R() * 320, g = c.createRadialGradient(x, y, 0, x, y, r), light = i % 3;
      g.addColorStop(0, light ? 'rgba(235,243,250,.2)' : 'rgba(15,35,65,.14)'); g.addColorStop(1, light ? 'rgba(235,243,250,0)' : 'rgba(15,35,65,0)');
      c.fillStyle = g; // diulang di kiri dan kanan supaya tidak terpotong di sambungan
      [-W, 0, W].forEach(d => { c.save(); c.translate(d, 0); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); });
    }
    c.lineWidth = 2; // serat miring kain jeans
    for (let x = -H; x < W; x += 6) { c.strokeStyle = `rgba(255,255,255,${.04 + R() * .09})`; c.beginPath(); c.moveTo(x, H); c.lineTo(x + H, 0); c.stroke(); }
    for (let i = 0; i < W * H / 40; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(10,30,60,.13)'; c.fillRect(R() * W, R() * H, 2, 2 + R() * 5); }
    const stitch = (x, y, w, h, color) => { c.setLineDash([14, 9]); c.lineDashOffset = (pg * W) % 23; c.lineWidth = 3; c.strokeStyle = color; c.beginPath(); c.roundRect(x, y, w, h, 14); c.stroke(); c.setLineDash([]); };
    const prev = pg > 0, next = pg < pages - 1; // jahitan terus ke halaman sebelah
    [24, 36].forEach(m => { const left = prev ? -60 : m, right = next ? W + 60 : W - m; stitch(left, m, right - left, H - 2 * m, thread); });
    s = 97 + pg;
    const shadow = on => { c.shadowColor = on ? 'rgba(10,25,50,.32)' : 'transparent'; c.shadowBlur = 18; c.shadowOffsetY = 8; };
    // judul di label kain
    fitTxt(c, heading(), W - 260, 82, 700, 'Caveat');
    const lw = Math.max(420, c.measureText(heading()).width + 110);
    shadow(1); c.fillStyle = '#f6f2ea'; c.fillRect((W - lw) / 2, 68, lw, 116); shadow(0);
    stitch((W - lw) / 2 + 10, 78, lw - 20, 96, '#8fa9c4');
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(heading(), W / 2, 128);
    const x0 = 62, y0 = 214, aw = W - 124, ah = H - y0 - 104;
    const footOf = v => Math.min(80, Math.max(42, v * .23));
    let cols = 1, best = 0;
    for (let k = 1; k <= list.length; k++) { // ukuran foto terbesar yang muat, sudah termasuk bingkai bawahnya
      let v = aw / k - 48;
      for (let n = 0; n < 4; n++) v = Math.min(v, (ah / Math.ceil(list.length / k) - footOf(v) - 32) * .75);
      if (v > best) { best = v; cols = k; }
    }
    const rows = Math.ceil(list.length / cols), cw = aw / cols, ch = Math.min(ah / rows, best / .75 + footOf(best) + 56), up = (ah - rows * ch) / 2;
    list.forEach((p, i) => {
      const r = Math.floor(i / cols), n = Math.min(cols, list.length - r * cols);
      // bingkai polaroid: samping dan atas tipis, bawah tebal
      const bd = Math.max(5, Math.round(best * .03)), w = best + 2 * bd + 8, fw = w - 2 * bd, fh = (w - 24) / .75, foot2 = Math.round(Math.min(80, Math.max(42, w * .23))), h = fh + bd + foot2; // bingkai bawah ikut ukuran foto
      c.save(); c.translate(W / 2 + (i % cols - (n - 1) / 2) * cw, y0 + up + (r + .5) * ch); c.rotate((R() - .5) * .06);
      c.fillStyle = '#fdfcf9'; // dua lapis bayangan: lembut jatuh ke bawah, lalu rapat di tepi
      c.shadowColor = 'rgba(8,20,45,.42)'; c.shadowBlur = 26; c.shadowOffsetY = 14; c.fillRect(-w / 2, -h / 2, w, h);
      c.shadowColor = 'rgba(8,20,45,.5)'; c.shadowBlur = 5; c.shadowOffsetY = 3; c.fillRect(-w / 2, -h / 2, w, h); shadow(0);
      putPhoto(c, p.img, -fw / 2, -h / 2 + bd, fw, fh);
      if (i % 4 === 1) { // selotip kertas di sebagian foto saja
        c.save(); c.translate(0, -h / 2 + 1); c.rotate((R() - .5) * .22);
        c.shadowColor = 'rgba(8,20,45,.2)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
        c.fillStyle = 'rgba(233,219,188,.86)'; c.fillRect(-w * .2, -13, w * .4, 26); c.restore();
      }
      const t = (memo[p.photo] || '').trim() || (caps.checked ? p.member.split(' ')[0] : fmtDate(p.date));
      c.fillStyle = INK; fitTxt(c, t, fw, Math.round(foot2 * .64), 700, 'Caveat', 12); c.fillText(t, 0, h / 2 - foot2 / 2, fw);
      c.restore();
    });
    c.fillStyle = foot; c.font = '700 36px Caveat';
    c.fillText(tally(list) + (pages > 1 ? `   ${pg + 1}/${pages}` : ''), W / 2, H - 72, W - 130);
  }
  // photo dump: foto bertepi sobek memenuhi kartu, judul dapat kotak sendiri supaya tidak menutupi muka
  function dump(c, W, H, list) {
    let s = 41 + list.length;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#f3efe8'; c.fillRect(0, 0, W, H);
    const items = [null, ...list]; // null = judul
    const rows = Math.max(2, Math.min(items.length, Math.round(Math.sqrt(items.length * H / W * 1.15))));
    const path = (x, y, w, h) => {
      const pts = [], side = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 22); for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n + R() * 16 - 8, ay + (by - ay) * i / n + R() * 16 - 8]); };
      side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y);
      c.beginPath(); pts.forEach(([px, py]) => c.lineTo(px, py)); c.closePath();
    };
    let at = 0, titleBox;
    for (let r = 0; r < rows; r++) {
      const n = Math.floor((items.length + r) / rows), ch = H / rows;
      const wide = Array.from({length: n}, () => .85 + R() * .3), sum = wide.reduce((a, b) => a + b, 0);
      let x = 0;
      for (let k = 0; k < n; k++, at++) {
        const w = W * wide[k] / sum, p = items[at], y = r * ch;
        if (!p) titleBox = [x, y, w, ch];
        else {
          c.save(); c.translate(x + w / 2, y + ch / 2); c.rotate((R() - .5) * .05);
          path(-w / 2 - 4, -ch / 2 - 4, w + 8, ch + 8);
          c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 16; c.fillStyle = '#fff'; c.fill(); c.shadowColor = 'transparent';
          c.save(); c.clip();
          const m = p.img, q = Math.max((w + 20) / m.width, (ch + 20) / m.height), sw = (w + 20) / q, sh = (ch + 20) / q;
          putPhoto(c, m, -w / 2 - 10, -ch / 2 - 10, w + 20, ch + 20, .2, 62); c.restore();
          c.lineWidth = 11; c.strokeStyle = '#fdfbf6'; c.stroke();
          const t = (memo[p.photo] || '').trim() || (caps.checked ? p.member.split(' ')[0] : fmtDate(p.date));
          if (t) {
            c.font = "28px 'Permanent Marker'"; const tw = Math.min(c.measureText(t).width + 28, w - 30);
            c.fillStyle = '#fdfbf6'; c.fillRect(-tw / 2, ch / 2 - 58, tw, 42);
            c.fillStyle = '#1d1a24'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, ch / 2 - 36, tw - 18);
          }
          c.restore();
        }
        x += w;
      }
    }
    // judul huruf warna-warni, maksimal tiga baris
    const [x, y, w, h] = titleBox, words = heading().toLowerCase().split(' ');
    const lines = words.length > 3 ? [words.slice(0, 1).join(' '), words.slice(1, 3).join(' '), words.slice(3).join(' ')] : words;
    const lh = Math.min(h / (lines.length + .4), w * .34), colors = ['#f08a9b', '#2f5d9f', '#e8b23a', '#2f8f83', '#b8304f'];
    let i = 0;
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    lines.forEach((line, l) => {
      c.font = `italic 900 ${lh}px Georgia, serif`;
      const k = Math.min(1, (w - 40) / c.measureText(line).width);
      c.save(); c.translate(x + w / 2, y + h / 2 + (l - (lines.length - 1) / 2) * lh * .95); c.scale(k, 1);
      let u = -c.measureText(line).width / 2;
      for (const t of line) {
        c.strokeStyle = '#fff'; c.lineWidth = 16; c.strokeText(t, u, 0);
        c.fillStyle = colors[i++ % colors.length]; c.fillText(t, u, 0); u += c.measureText(t).width;
      }
      c.restore();
    });
  }
  // potongan per foto (x, y: 0 sampai 1; z: perbesar), disimpan bersama susunan
  const focus = {}, ready = new Map(), ratios = {};
  const hash = t => { let h = 5381; for (let i = 0; i < t.length; i += 1 + (t.length >> 12)) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return `${h.toString(36)}-${t.length}`; };
  function putPhoto(c, m, x, y, w, h, vy = .25, lift = 0) {
    ratios[m.fid] = w / h;
    const f = focus[m.fid] || {x: .5, y: vy, z: 1}, k = Math.max(w / m.width, h / m.height) * f.z, sw = w / k, sh = h / k;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const a = (f.r || 0) * Math.PI / 180, grow = Math.cos(a) + Math.abs(Math.sin(a)) * Math.max(w / h, h / w); // diperbesar secukupnya supaya sudut tidak bolong
    c.translate(x + w / 2, y + h / 2); c.rotate(a); c.scale(grow, grow);
    c.drawImage(m, (m.width - sw) * f.x, (m.height - sh) * f.y, sw, sh, -w / 2, -h / 2, w, h);
    c.restore();
    stick(c, m, x, y, w, h, lift);
  }
  async function prepare(p) { // muat + potong cheki + cahaya, sekali saja per kombinasi opsi
    const key = [hash(p.photo), crop.checked, light.checked, words.checked].join();
    if (!ready.has(key)) ready.set(key, loadImg(p.photo).then(im => {
      if (!im) return null;
      let tulisan = null;
      if (crop.checked && p.kind === 'ck') {
        const full = im;
        im = memberOnly(im);
        if (words.checked && im !== full) tulisan = sticker(full);
      }
      if (light.checked) im = fixLight(im);
      im.fid = hash(p.photo);
      im.sticker = tulisan;
      return im;
    }));
    return {...p, img: await ready.get(key)};
  }
  async function adjust(p) {
    const {img} = await prepare(p);
    if (!img) return;
    const f = focus[img.fid] ||= {x: .5, y: .25, z: 1};
    const cv = el('canvas', {width: 480, height: Math.round(480 / (ratios[img.fid] || .75))}), c = cv.getContext('2d'), zoom = el('input', {type: 'range', min: 1, max: 2.5, step: .05, value: f.z});
    cv.style.cssText = 'width:240px;height:auto;touch-action:none;cursor:move;display:block;border-radius:8px';
    const show = () => { putPhoto(c, img, 0, 0, cv.width, cv.height); later.splice(0).forEach(f => f()); };
    const point = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.onpointerdown = e => {
      cv.setPointerCapture(e.pointerId); cv.last = [e.clientX, e.clientY]; show();
      const [px, py] = point(e);
      cv.grab = hit && Math.abs(px - hit.cx) < hit.sw / 2 + 12 && Math.abs(py - hit.cy) < hit.sh / 2 + 12 ? [px - hit.cx, py - hit.cy] : null;
    };
    cv.onpointermove = e => {
      if (!cv.last || !e.buttons) return;
      if (cv.grab) {
        const [px, py] = point(e), u = stiker[img.fid] ||= {};
        u.x = Math.min(1, Math.max(0, (px - cv.grab[0]) / cv.width)); u.y = Math.min(1, Math.max(0, (py - cv.grab[1]) / cv.height));
        return show();
      }
      const vw = 240, vh = cv.height / 2, k = Math.max(vw / img.width, vh / img.height) * f.z, move = (v, d, room) => room > 1 ? Math.min(1, Math.max(0, v - d / room)) : v;
      f.x = move(f.x, e.clientX - cv.last[0], img.width * k - vw); f.y = move(f.y, e.clientY - cv.last[1], img.height * k - vh);
      cv.last = [e.clientX, e.clientY]; show();
    };
    cv.onpointerup = () => { cv.last = null; save(); };
    zoom.oninput = () => { f.z = +zoom.value; show(); save(); };
    const turn = el('input', {type: 'range', min: -20, max: 20, step: .5, value: f.r || 0}), degree = el('b', {textContent: `${f.r || 0}°`});
    turn.oninput = () => { f.r = +turn.value; degree.textContent = `${f.r}°`; show(); save(); };
    const size = el('input', {type: 'range', min: .5, max: 1.8, step: .05, value: stiker[img.fid]?.k || 1}), hide = el('input', {type: 'checkbox', checked: !!stiker[img.fid]?.off});
    size.oninput = () => { (stiker[img.fid] ||= {}).k = +size.value; show(); save(); };
    hide.onchange = () => { (stiker[img.fid] ||= {}).off = hide.checked; show(); save(); };
    const extra = img.sticker ? [el('label', {}, 'Ukuran tulisan ', size), el('label', {}, hide, ' Sembunyikan tulisan')] : [];
    editor.replaceChildren(el('small', {textContent: `${p.member}: ${img.sticker ? 'seret tulisannya untuk memindahkan, seret di luar tulisan untuk menggeser foto.' : 'geser gambar, atau perbesar.'}`}), cv, ...extra, el('label', {}, 'Perbesar ', zoom), el('label', {}, 'Putar ', turn, ' ', degree),
      btn('Kembalikan', () => { delete focus[img.fid]; delete stiker[img.fid]; save(); editor.replaceChildren(); }), btn('Selesai', () => { editor.replaceChildren(); thumbs(); }));
    show();
  }
  // 2. susunan tersimpan di browser (foto dicatat lewat sidik pendek, bukan isi fotonya)
  const SKEY = 'rekap_foto_susunan';
  const fields = () => ({year, month, setlist, member, kind, from, size, split, per, theme, title, ticket, every, caps, crop, light, words});
  let restored = false;
  function save() {
    if (!restored) return;
    const ui = Object.fromEntries(Object.entries(fields()).map(([k, e]) => [k, e.type === 'checkbox' ? e.checked : e.value]));
    try { localStorage.setItem(SKEY, JSON.stringify({ui, picks: [...picked.keys()].map(hash), groupOrder, focus, stiker})); } catch (e) {}
  }
  function restore() {
    if (restored) return;
    let d = null;
    try { d = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {}
    if (d) {
      refresh(); // isi dulu daftar pilihan filter
      Object.entries(fields()).forEach(([k, e]) => { if (k in d.ui) e[e.type === 'checkbox' ? 'checked' : 'value'] = d.ui[k]; });
      const byId = new Map(all().map(p => [hash(p.photo), p]));
      d.picks.forEach(id => { const p = byId.get(id); if (p) picked.set(p.photo, p); });
      groupOrder = d.groupOrder || []; Object.assign(focus, d.focus); Object.assign(stiker, d.stiker);
    }
    restored = true;
  }
  // tema dipilih lewat gambar kecil dari fotomu sendiri
  gallery.style.cssText = 'display:flex;gap:8px;overflow-x:auto;padding:4px 0';
  let turn = 0;
  async function thumbs() {
    const mine = ++turn;
    if (!picked.size) return gallery.replaceChildren(el('small', {textContent: 'Pilih foto dulu untuk melihat contoh tema.'}));
    await cardFonts();
    const items = (await Promise.all([...picked.values()].slice(0, 9).map(prepare))).filter(p => p.img);
    if (mine !== turn || !items.length) return;
    const chosen = theme.value, tiles = [...theme.options].map(o => {
      const b = el('button', {type: 'button', onclick: () => { theme.value = o.value; save(); [...gallery.children].forEach(n => mark(n)); }}, el('canvas', {width: 120, height: 150}), el('div', {textContent: o.text}));
      b.value = o.value; b.style.cssText = 'flex:none;width:132px;padding:4px;background:none;color:inherit;border:3px solid transparent;border-radius:10px;font-size:12px';
      return b;
    });
    const mark = b => { b.style.borderColor = b.value === theme.value ? '#ff2a5f' : 'transparent'; b.setAttribute('aria-pressed', b.value === theme.value); };
    tiles.forEach(mark); gallery.replaceChildren(...tiles);
    for (const b of tiles) {
      await new Promise(r => setTimeout(r));
      if (mine !== turn) return;
      const keep = theme.value; theme.value = b.value; // draw membaca tema aktif
      const big = draw({list: items, first: true, name: ''}, 0, 1, b.value === 'collage' ? 9 : +per.value, 1080, 1350);
      theme.value = keep;
      b.firstChild.getContext('2d').drawImage(big, 0, 0, 120, 150);
    }
  }
  function draw({name, first, list}, pg, pages, n, W, H, all = null) {
    group = name; totals = all;
    const cv = el('canvas', {width: W, height: H}), c = cv.getContext('2d'), t = theme.value;
    list = list.slice(0, n);
    if (t === 'dump') dump(c, W, H, list);
    else if (t === 'scrap' || t === 'baby') scrap(c, W, H, list, pg, pages);
    else if (t === 'collage') collage(c, W, H, list);
    else if (t === 'table') table(c, W, H, list, first, !pg);
    else if (t === 'hang' || t === 'night') hang(c, W, H, list, n, first);
    else binder(c, W, H, list, n, pg, pages);
    later.splice(0).forEach(f => f());
    group = '';
    return cv;
  }
  async function build() {
    if (!picked.size) return alert('Pilih foto dulu.');
    out.replaceChildren('Membuat kartu…');
    await cardFonts();
    const items = await Promise.all([...picked.values()].map(prepare));
    const ok = items.filter(p => p.img), n = theme.value === 'collage' ? 9 : +per.value;
    await document.fonts.load("40px 'Permanent Marker'").catch(() => {});
    const groups = new Map();
    ok.forEach(p => { const k = groupOf(p); groups.has(k) || groups.set(k, []); groups.get(k).push(p); });
    const rank = groupNames();
    const slides = [...groups].sort((a, b) => rank.indexOf(a[0]) - rank.indexOf(b[0])).flatMap(([name, list]) => Array.from({length: Math.ceil(list.length / n)}, (_, i) => ({name, first: !i, list: list.slice(i * n, (i + 1) * n)})));
    const pages = slides.length;
    out.replaceChildren(...(ok.length < items.length ? [`${items.length - ok.length} foto gagal dimuat. `] : []));
    const land = size.value === 'land', W = land ? 1920 : 1080, H = land ? 1080 : +size.value, cards = [];
    // karousel: geser ke samping, atau pakai tombol panah (mouse)
    const track = el('div', {}), count = el('b', {textContent: `1/${pages}`});
    track.style.cssText = 'display:flex;overflow-x:auto;scroll-snap-type:x mandatory';
    const go = d => track.scrollBy({left: d * track.clientWidth, behavior: 'smooth'});
    track.onscroll = () => { count.textContent = `${Math.round(track.scrollLeft / track.clientWidth) + 1}/${pages}`; };
    out.append(track);
    if (pages > 1) {
      const nav = el('div', {}, btn('‹', () => go(-1)), count, btn('›', () => go(1)));
      nav.style.cssText = 'display:flex;justify-content:center;align-items:center;gap:14px;margin:8px 0';
      out.append(nav);
    }
    for (let pg = 0; pg < pages; pg++) {
      const cv = draw(slides[pg], pg, pages, n, W, H, ok);
      group = slides[pg].name; const text = heading(); group = '';
      const file = `rekap-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${pg + 1}.png`;
      cv.style.cssText = `width:100%;max-width:${land ? 520 : 300}px;height:auto;display:block;border-radius:10px`;
      cards.push({cv, file});
      const slide = el('div', {}, cv, btn(`Bagikan halaman ${pg + 1}`, () => openShare({title: 'Bagikan rekap', formats: false, file, text, render: async () => cv}), 'btn main'));
      slide.style.cssText = 'flex:0 0 100%;min-width:0;scroll-snap-align:center;scroll-snap-stop:always;display:flex;flex-direction:column;align-items:center;gap:8px';
      track.append(slide);
    }
    if (pages > 1) {
      // berkas disiapkan sekarang: menu bagikan HP harus dibuka langsung dari ketukan
      const files = await Promise.all(cards.map(async ({cv, file}) => new File([await new Promise(r => cv.toBlob(r, 'image/png'))], file, {type: 'image/png'})));
      const download = () => files.forEach((f, i) => setTimeout(() => {
        const a = el('a', {href: URL.createObjectURL(f), download: f.name});
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, i * 400));
      out.prepend(btn(`Bagikan semua (${pages} halaman)`, () => {
        if (navigator.canShare?.({files})) navigator.share({files}).catch(e => { if (e.name !== 'AbortError') download(); });
        else download();
      }, 'btn main'));
    }
  }
  box.addEventListener('toggle', () => { if (box.open) { restore(); refresh(); } });
  box.addEventListener('change', e => { save(); if ([caps, crop, light, words, per, ticket, every, title].includes(e.target)) thumbs(); });
  split.addEventListener('change', () => { groupOrder = []; paint(); });
  [year, month, setlist, member, kind, from].forEach(s => s.addEventListener('change', refresh));
})();
