/* ลูกเล่นแบบโปสเตอร์ KC Club: รอยแปรง กระดาษขาด ตาหมากรุก มงกุฎ พื้นผิวหยาบ
   ใช้ทั้งกราฟิก SVG (ใบซ้อม ตาราง รายงาน) และตกแต่งหน้าเว็บ ทุกอย่างสุ่มแบบมี seed ให้ออกมาเหมือนเดิมทุกครั้ง */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const f1 = n => Math.round(n * 10) / 10;
  // ฟอนต์หัว (Avenir Condensed) ไม่มีตัวไทย ถ้าใช้กับไทยจะได้ตัวเอียงปลอมอ่านยาก
  // ข้อความที่มีภาษาไทยจึงใช้ฟอนต์ไทยตัวตรงแทน ส่วนอังกฤษกับตัวเลขยังเอียงแบบโปสเตอร์
  const isThai = s => /[\u0E00-\u0E7F]/.test(String(s || ''));
  function face(text, head, body) {
    return isThai(text) ? {'font-family': body, 'font-style': 'normal', 'font-weight': 700}
                        : {'font-family': head, 'font-style': 'italic', 'font-weight': 800};
  }

  // กระดาษขาด / แถบแปรง: สี่เหลี่ยมขอบหยัก ปลายซ้ายขวาขาดมากกว่า
  function rough(x, y, w, h, seed, o) {
    o = o || {};
    const r = rng(seed), jag = o.jag != null ? o.jag : Math.min(7, h * .12), end = o.end != null ? o.end : Math.min(18, w * .05);
    const step = o.step || 14, pts = [];
    for (let px = 0; px <= w; px += step * (.6 + r() * .8)) pts.push([x + px, y + (r() - .5) * jag]);
    pts.push([x + w + (r() - .3) * end, y + (r() - .5) * jag]);
    for (let py = h * .25; py < h; py += h * .25) pts.push([x + w + (r() - .5) * end, y + py]);
    pts.push([x + w - (r() - .3) * end, y + h + (r() - .5) * jag]);
    for (let px = w; px >= 0; px -= step * (.6 + r() * .8)) pts.push([x + px, y + h + (r() - .5) * jag]);
    pts.push([x - (r() - .3) * end, y + h + (r() - .5) * jag]);
    for (let py = h * .75; py > 0; py -= h * .25) pts.push([x - (r() - .5) * end, y + py]);
    return 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join('L') + 'Z';
  }

  // รอยแปรงยาว หัวท้ายเรียว
  function streak(x1, y1, x2, y2, wd, seed) {
    const r = rng(seed), n = 18, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, taper = Math.sin(Math.PI * Math.min(1, t * 1.4 + .05)) ** .6;
      const half = wd / 2 * taper * (.75 + r() * .5), cx = x1 + dx * t, cy = y1 + dy * t;
      L.push([cx + nx * half, cy + ny * half]); R.unshift([cx - nx * half * (.6 + r() * .5), cy - ny * half * (.6 + r() * .5)]);
    }
    return 'M' + L.concat(R).map(p => f1(p[0]) + ',' + f1(p[1])).join('L') + 'Z';
  }

  function crown(g, x, y, s, color) {
    el('path', {d: `M${x},${y} l${4 * s},${-11 * s} l${6 * s},${7 * s} l${6 * s},${-12 * s} l${6 * s},${12 * s} l${6 * s},${-7 * s} l${4 * s},${11 * s} z`,
                fill: 'none', stroke: color, 'stroke-width': 2.6 * s, 'stroke-linejoin': 'round'}, g);
  }

  // ตาหมากรุกขาดขอบ วางมุม
  function checker(g, x, y, w, h, cell, seed, uid, color) {
    const cid = uid + 'ck' + seed;
    const cp = el('clipPath', {id: cid}, g);
    el('path', {d: rough(x, y, w, h, seed, {jag: cell * .8, end: cell * 1.5, step: cell * .7})}, cp);
    const grp = el('g', {'clip-path': `url(#${cid})`, opacity: .9}, g);
    for (let i = 0; i * cell < w + cell; i++) for (let j = 0; j * cell < h + cell; j++)
      if ((i + j) % 2 === 0) el('rect', {x: x + i * cell, y: y + j * cell, width: cell, height: cell, fill: color}, grp);
  }

  // พื้นผิวหยาบ + รอยแปรงตามมุม + ตาหมากรุก ใส่ทั้งภาพ
  function frame(svg, W, H, th, seed) {
    const uid = 'dc' + seed + '_';
    const defs = el('defs', {}, svg);
    const f = el('filter', {id: uid + 'n', x: 0, y: 0, width: '100%', height: '100%'}, defs);
    el('feTurbulence', {type: 'fractalNoise', baseFrequency: .85, numOctaves: 2, seed: seed % 97, result: 't'}, f);
    el('feColorMatrix', {type: 'matrix', values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.6 1.05'}, f);
    const f2 = el('filter', {id: uid + 'b', x: 0, y: 0, width: '100%', height: '100%'}, defs);
    el('feTurbulence', {type: 'fractalNoise', baseFrequency: .012, numOctaves: 3, seed: seed % 31 + 3}, f2);
    el('feColorMatrix', {type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.25'}, f2);
    const back = el('g', {class: 'deco-back'}, svg);
    el('rect', {width: W, height: H, filter: `url(#${uid}b)`, opacity: .3}, back);
    // รอยแปรงมุมซ้ายบนกับขวาล่าง (ทองกับน้ำเงิน)
    const S = (x1, y1, x2, y2, w, c, o, s) => el('path', {d: streak(x1, y1, x2, y2, w, seed * 13 + s), fill: c, opacity: o}, back);
    S(-30, 26, 150, -22, 26, th.accent, .9, 1);
    S(-20, 300, 22, 120, 12, th.blue, .9, 2);
    S(W - 200, H + 30, W + 40, H - 120, 44, th.accent, .9, 4);
    S(W - 120, H + 20, W + 30, H - 80, 18, th.blue, .95, 5);
    S(W - 330, H + 10, W - 140, H - 40, 10, th.accent, .65, 6);
    S(W - 120, 40, W + 40, -40, 22, th.blue, .8, 7);
    checker(back, W - 170, H - 56, 210, 100, 22, seed + 11, uid, '#f2f2f2');
    checker(back, W - 150, -40, 190, 96, 22, seed + 17, uid, '#f2f2f2');
    return {front: () => el('rect', {width: W, height: H, filter: `url(#${uid}n)`, opacity: .035, 'pointer-events': 'none', class: 'deco-front'}, svg)};
  }

  // แบนเนอร์แปรงเอียงพร้อมข้อความ
  function banner(svg, x, y, w, h, text, o) {
    o = o || {};
    const g = el('g', {transform: `rotate(${o.rot != null ? o.rot : -1.8} ${x + w / 2} ${y + h / 2})`}, svg);
    el('path', {d: rough(x, y, w, h, o.seed || 7, {jag: o.jag, end: o.end}), fill: o.fill}, g);
    if (text) {
      const t = el('text', {x: o.anchor === 'start' ? x + (o.pad || 22) : x + w / 2, y: y + h / 2 + (o.size || 30) * .36,
        'text-anchor': o.anchor || 'middle', 'font-size': o.size || 30, fill: o.color}, g);
      for (const [k, v] of Object.entries(face(text, o.font || '', o.body || o.font || ''))) t.setAttribute(k, v);
      t.textContent = text;
    }
    return g;
  }

  // ข้อความหัวใหญ่แบบโปสเตอร์ มีเงาดำ
  function title(svg, x, y, text, size, th, o) {
    o = o || {};
    const rot = o.rot != null ? o.rot : (isThai(text) ? -1 : -2);
    const at = Object.assign({x, y, 'font-size': size, 'text-anchor': o.anchor || 'start', transform: `rotate(${rot} ${x} ${y})`},
                             face(text, th.head, th.font));
    // เงาสั้น ๆ พอให้ลอยจากพื้น ไม่ให้ขอบตัวอักษรเบลอ
    const sh = el('text', Object.assign({}, at, {fill: '#000', opacity: .55, x: x + Math.max(2, size * .035), y: y + Math.max(2, size * .04)}), svg);
    sh.textContent = text;
    const t = el('text', Object.assign({}, at, {fill: o.fill || th.text}), svg);
    t.textContent = text;
    return t;
  }

  window.DECO = {isThai, face, rough, streak, crown, checker, frame, banner, title, rng};
})();
