/* กราฟิกที่แชร์ได้: ใบซ้อมรายวัน ตารางคะแนน และตัวส่งออกเป็นรูป PNG
   สีและฟอนต์อ่านจากตัวแปร CSS ใน style.css เปลี่ยนธีมแล้วกราฟิกเปลี่ยนตาม */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) {
    attrs = Object.assign({}, attrs || {});
    // ตัวเอียงกับภาษาไทยอ่านยาก: ข้อความไทยใช้ฟอนต์ไทยตัวตรงเสมอ
    if (attrs['font-style'] === 'italic' && DECO.isThai(s)) {
      attrs['font-style'] = 'normal'; attrs['font-family'] = theme.font || attrs['font-family'];
      if (+attrs['font-weight'] > 700) attrs['font-weight'] = 700;
    }
    const t = el('text', Object.assign({x, y}, attrs), parent);
    t.textContent = s;
    return t;
  }
  function theme() {
    theme.font = getComputedStyle(document.documentElement).getPropertyValue('--font').trim();
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue('--' + n).trim();
    return {font: v('font'), head: v('font-head'), tagBg: v('tag-bg'), tagText: v('tag-text'), bg: v('sheet-bg'), text: v('sheet-text'), muted: v('sheet-muted'), accent: v('accent'),
            accentText: v('accent-text'), soft: v('accent-soft'), line: v('line'), pitch: v('pitch'), pline: v('pitch-line'),
            blue: v('blue'), token: v('token'), ring: v('token-ring'), tokenText: v('token-text'), win: v('win'), draw: v('draw'), loss: v('loss')};
  }
  // ตัดข้อความยาวให้พอดีความกว้างโดยประมาณ
  function fit(s, size, maxw) {
    s = String(s || '');
    const w = str => [...str].reduce((a, ch) => a + (/[A-Z0-9MW]/.test(ch) ? .66 : /[a-z]/.test(ch) ? .52 : .55), 0) * size;
    if (w(s) <= maxw) return s;
    while (s.length > 1 && w(s + '...') > maxw) s = s.slice(0, -1);
    return s + '...';
  }

  // หัวแบบโปสเตอร์: โลโก้ หัวใหญ่ขาวเงาดำเอียง มงกุฎ แบนเนอร์แปรงทองใต้หัว
  function posterHead(svg, th, d, W) {
    if (d.logo) el('image', {href: d.logo, x: 40, y: 26, width: 96, height: 160, preserveAspectRatio: 'xMidYMid meet'}, svg);
    const hx = d.logo ? 158 : 48, maxw = W - hx - 60;
    if (d.kicker) txt(svg, hx + 4, 52, d.kicker, {'font-family': th.head, 'font-style': 'italic', 'font-size': 28, 'font-weight': 800, fill: th.accent, 'letter-spacing': 2});
    let ts = d.size || 66;
    while (ts > 34 && fit(d.title || '', ts * .92, maxw).endsWith('...')) ts -= 2;
    const t = fit(d.title || '', ts * .92, maxw);
    DECO.title(svg, hx, 118, t, ts, th);
    const tw = [...t].reduce((a, ch) => a + (/[A-Z0-9MW]/.test(ch) ? .62 : .5), 0) * ts * .92;
    DECO.crown(svg, Math.min(W - 70, hx + tw + 6), 66, 1.6, th.accent);
    if (d.sub) {
      const st = fit(d.sub, 24, maxw - 40), bw = Math.min(maxw, [...st].reduce((a, ch) => a + (/[A-Z0-9MW]/.test(ch) ? .64 : .52), 0) * 24 + 56);
      DECO.banner(svg, hx - 6, 136, bw, 44, st, {fill: th.accent, color: th.accentText, size: 24, font: th.head, body: th.font, seed: 5, anchor: 'start', pad: 24});
    }
    if (d.line) txt(svg, hx, 214, fit(d.line, 24, maxw), {'font-size': 24, fill: th.muted});
  }
  let seedN = 1;

  // ── ใบซ้อม 3-4-3 ──────────────────────────────────────────────────
  // พิกัดสนามแนวตั้ง กว้าง 0..680 ยาว -525 (ประตูคู่แข่ง) .. 525 (ประตูเรา) เหมือน tnc-guideline/build.py
  const SLOTS = [
    {k: 'gk', pos: 'GK', x: 340, y: 450}, {k: 'lcb', pos: 'LCB', x: 160, y: 265}, {k: 'cb', pos: 'CB', x: 340, y: 290},
    {k: 'rcb', pos: 'RCB', x: 520, y: 265}, {k: 'lcm', pos: 'CM', x: 235, y: 90}, {k: 'rcm', pos: 'CM', x: 445, y: 90},
    {k: 'lw', pos: 'LW', x: 90, y: -340}, {k: 'rw', pos: 'RW', x: 590, y: -340}, {k: 'lcam', pos: 'CAM', x: 225, y: -180},
    {k: 'rcam', pos: 'CAM', x: 455, y: -180}, {k: 'st', pos: 'ST', x: 340, y: -340},
  ];

  function markings(g, th) {
    const s = el('g', {fill: 'none', stroke: th.pline, 'stroke-width': 3}, g);
    el('rect', {x: 0, y: -525, width: 680, height: 1050}, s);
    el('line', {x1: 0, y1: 0, x2: 680, y2: 0}, s);
    el('circle', {cx: 340, cy: 0, r: 91.5}, s);
    for (const sg of [1, -1]) {
      el('rect', {x: 138.5, y: sg === 1 ? 360 : -525, width: 403, height: 165}, s);
      el('rect', {x: 248.5, y: sg === 1 ? 470 : -525, width: 183, height: 55}, s);
      el('path', {d: `M266.9 ${360 * sg}A91.5 91.5 0 0 ${sg === 1 ? 1 : 0} 413.1 ${360 * sg}`}, s);
      el('circle', {cx: 340, cy: 415 * sg, r: 4, fill: th.pline, stroke: 'none'}, s);
    }
    el('circle', {cx: 340, cy: 0, r: 4, fill: th.pline, stroke: 'none'}, s);
  }

  function lineup(d) {
    // d = {day, slots{k: pid}, players{pid: player}, matches[{comp,time,opp}], note, sel, logo}
    // bare = เอาแค่สนามกับตัวผู้เล่น ใช้บนหน้าแรก
    const th = theme(), [W, H] = d.bare ? [760, 1120] : [1080, 1350];
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, xmlns: NS, 'font-family': th.font});
    const by = 214; let bh = 0, fr = null;
    if (!d.bare) poster();
    function poster() {
      el('rect', {width: W, height: H, fill: th.bg}, svg);
      fr = DECO.frame(svg, W, H, th, 3);
      const dt = new Date(d.day + 'T12:00:00');
      posterHead(svg, th, {logo: d.logo, kicker: 'KC CLUB', title: 'LINE UP XI',
        sub: dt.toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}, W);
      // แถบนัดแข่ง: กระดาษดำขาด เวลาอยู่ในแถบแปรงทอง
      const ms = (d.matches || []).slice(0, 2), rh = 82;
      bh = ms.length ? 28 + ms.length * rh : 84;
      el('path', {d: DECO.rough(40, by, W - 80, bh, 21, {jag: 10, end: 16}), fill: '#04071a', stroke: 'rgba(255,255,255,.18)', 'stroke-width': 2}, svg);
      if (ms.length) {
        DECO.title(svg, 66, by + 52, 'วันนี้มีแข่ง', 30, th, {fill: th.accent});
        ms.forEach((m, i) => {
          const y = by + 14 + i * rh;
          DECO.banner(svg, 238, y + 10, 150, 60, m.time || '--:--', {fill: th.accent, color: th.accentText, size: 44, font: th.head, body: th.font, seed: 31 + i, rot: -2.5});
          txt(svg, 414, y + 40, fit(m.opp ? 'พบ ' + m.opp : 'คู่แข่งยังไม่ระบุ', 32, W - 500), {'font-family': th.head, 'font-style': 'italic', 'font-size': 32, 'font-weight': 800, fill: '#fff'});
          txt(svg, 414, y + 70, fit(m.comp, 21, W - 500), {'font-size': 21, fill: th.muted});
        });
      } else {
        txt(svg, W / 2, by + 54, 'วันนี้ไม่มีแข่ง', {'font-family': th.head, 'font-style': 'italic', 'font-size': 32, 'font-weight': 800, fill: th.muted, 'text-anchor': 'middle'});
      }
    }
    // สนาม
    const top = d.bare ? 35 : by + bh + 58, bottom = d.bare ? 1085 : d.note ? 1250 : 1306, ph = bottom - top;
    const s = ph / 1050, pw = 680 * s, px = (W - pw) / 2;
    el('path', {d: DECO.rough(px - 20, top - 20, pw + 40, ph + 40, 41, {jag: 9, end: 12}), fill: th.pitch}, svg);
    const g = el('g', {transform: `translate(${px},${top + 525 * s}) scale(${s})`}, svg);
    markings(g, th);
    const n = Object.keys(d.slots || {}).length;
    for (const sl of SLOTS) {
      const pid = (d.slots || {})[sl.k], p = pid != null ? (d.players || {})[pid] : null;
      const t = el('g', {transform: `translate(${sl.x},${sl.y})`, class: 'slot', 'data-k': sl.k}, g);
      const on = d.sel === sl.k;
      if (on) el('circle', {r: 52, fill: 'none', stroke: '#ffe23d', 'stroke-width': 6, class: 'noexport'}, t);
      if (p) {
        el('circle', {r: 40, fill: th.token, stroke: th.ring, 'stroke-width': 5}, t);
        txt(t, 0, 10, sl.pos, {'font-size': sl.pos.length > 2 ? 24 : 28, 'font-weight': 800, fill: th.tokenText, 'text-anchor': 'middle'});
        const name = fit(p.name, 21, 230), w = Math.max(90, [...name].reduce((a, ch) => a + (/[A-Z0-9MW]/.test(ch) ? .56 : .46), 0) * 26 + 30);
        // ป้ายชื่อกระดาษขาวขาด เอียงนิด ๆ มีแถบทองใต้ แบบโปสเตอร์ SQUAD LIST
        const tg = el('g', {}, t);
        el('path', {d: DECO.rough(-w / 2 - 4, 82, w + 8, 9, sl.x + 7, {jag: 3, end: 6}), fill: th.accent}, tg);
        el('path', {d: DECO.rough(-w / 2, 49, w, 40, sl.x * 3 + sl.y, {jag: 4, end: 7}), fill: th.tagBg}, tg);
        txt(tg, 0, 78, name, {'font-size': 25, 'font-weight': 700, fill: th.tagText, 'text-anchor': 'middle'});
      } else {
        el('circle', {r: 40, fill: 'rgba(255,255,255,.12)', stroke: th.pline, 'stroke-width': 4, 'stroke-dasharray': '8 7'}, t);
        txt(t, 0, 10, sl.pos, {'font-size': 26, 'font-weight': 700, fill: th.pline, 'text-anchor': 'middle'});
      }
    }
    if (d.note && !d.bare) txt(svg, 48, 1300, fit(d.note, 28, W - 96), {'font-family': th.head, 'font-style': 'italic', 'font-size': 30, 'font-weight': 700, fill: th.text});
    if (d.showCount) txt(svg, px + pw + 18, top - 30, `${n}/11`, {class: 'noexport', 'font-size': 24, 'font-weight': 700, fill: n === 11 ? th.text : th.muted, 'text-anchor': 'end'});
    if (fr) fr.front();
    return svg;
  }

  // ไลน์อัพคู่แข่ง: รู้แค่แนวที่เล่น จึงเรียงแถวละแนว คนที่บทบาทเป็นตัวริมเส้นอยู่ด้านนอก
  const WIDE = ['Marauder', 'Spark'], SHORT = {'ผู้รักษาประตู': 'GK', 'กองหลัง': 'DF', 'กองกลาง': 'MF', 'กองหน้า': 'FW'};
  function shape(ps) {
    const th = theme(), svg = el('svg', {viewBox: '0 0 760 1120', xmlns: NS, 'font-family': th.font});
    el('path', {d: DECO.rough(20, 15, 720, 1090, 41, {jag: 9, end: 12}), fill: th.pitch}, svg);
    const g = el('g', {transform: 'translate(40,560)'}, svg);
    markings(g, th);
    const Y = {'ผู้รักษาประตู': 395, 'กองหลัง': 190, 'กองกลาง': -40, 'กองหน้า': -330};
    for (const l in Y) {
      const row = ps.filter(p => p.pos === l), out = row.filter(p => WIDE.includes(p.arch)), n = row.length;
      const line = [...out.filter((_, i) => i % 2 === 0), ...row.filter(p => !out.includes(p)), ...out.filter((_, i) => i % 2)];
      line.forEach((p, i) => {
        // แถวละหลายคน สลับสูงต่ำให้ป้ายชื่อไม่ชนกัน
        const x = n === 1 ? 340 : 340 + (i - (n - 1) / 2) * Math.min(215, 525 / (n - 1)), gap = n > 4 ? 140 : n > 3 ? 62 : 0, y = Y[l] + (i % 2 ? gap / 2 : -gap / 2);
        const t = el('g', {transform: `translate(${x},${y})`}, g);
        el('circle', {r: 34, fill: th.token, stroke: th.ring, 'stroke-width': 4}, t);
        txt(t, 0, 9, SHORT[l], {'font-size': 25, 'font-weight': 800, fill: th.tokenText, 'text-anchor': 'middle'});
        const name = fit(p.ea, 20, 205), w = Math.max(84, [...name].reduce((a, ch) => a + (/[A-Z0-9MW]/.test(ch) ? .6 : .5), 0) * 22 + 22);
        el('path', {d: DECO.rough(-w / 2, 41, w, 34, Math.round(x * 3 + y), {jag: 3, end: 6}), fill: th.tagBg}, t);
        txt(t, 0, 66, name, {'font-size': 21, 'font-weight': 700, fill: th.tagText, 'text-anchor': 'middle'});
        if (p.sub) txt(t, 0, 97, p.sub, {'font-size': 20, 'font-weight': 700, fill: th.accent, 'text-anchor': 'middle'});
        if (p.sub2) txt(t, 0, p.sub ? 119 : 97, p.sub2, {'font-size': 17, 'font-weight': 600, fill: '#fff', 'text-anchor': 'middle'});
      });
    }
    return svg;
  }

  // ── ตารางคะแนน ─────────────────────────────────────────────────────
  function standings(d) {
    // d = {title, sub, rows[], ours: Set(lowercase names), t}
    const th = theme(), W = 1080, RH = 74, top = 214, rows = d.rows || [];
    const H = top + 56 + rows.length * RH + 90;
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, xmlns: NS, 'font-family': th.font});
    el('rect', {width: W, height: H, fill: th.bg}, svg);
    const fr = DECO.frame(svg, W, H, th, 5);
    posterHead(svg, th, {logo: d.logo, title: d.title || 'ตารางคะแนน', sub: d.sub, size: 60}, W);
    const showForm = rows.some(r => (r.form || []).length);
    const cols = showForm ? [['P', 545], ['W', 600], ['D', 650], ['L', 700], ['GD', 765], ['PTS', 845]]
                          : [['P', 640], ['W', 700], ['D', 750], ['L', 800], ['GD', 870], ['PTS', 960]];
    const nameEnd = cols[0][1] - 40;
    const hy = top + 34;
    if (showForm) txt(svg, 970, hy, 'ฟอร์ม', {'font-size': 22, 'font-weight': 700, fill: th.muted, 'text-anchor': 'middle'});
    txt(svg, 60, hy, '#', {'font-size': 22, 'font-weight': 700, fill: th.muted, 'text-anchor': 'middle'});
    txt(svg, 110, hy, 'ทีม', {'font-size': 22, 'font-weight': 700, fill: th.muted});
    for (const [c, x] of cols) txt(svg, x, hy, c, {'font-size': 22, 'font-weight': 700, fill: th.muted, 'text-anchor': 'middle'});
    el('line', {x1: 40, x2: W - 40, y1: top + 52, y2: top + 52, stroke: th.line, 'stroke-width': 2}, svg);
    rows.forEach((r, i) => {
      const y = top + 56 + i * RH, mine = (d.ours || new Set()).has((r.name || '').toLowerCase());
      if (mine) el('path', {d: DECO.rough(34, y + 4, W - 68, RH - 8, 61, {jag: 6, end: 14}), fill: th.accent, transform: `rotate(-.6 ${W / 2} ${y + RH / 2})`}, svg);
      else if (i) el('line', {x1: 40, x2: W - 40, y1: y, y2: y, stroke: th.line, 'stroke-width': 1}, svg);
      const fg = mine ? th.accentText : th.text, cy = y + RH / 2 + 10;
      txt(svg, 60, cy, r.pos, {'font-size': 28, 'font-weight': 800, fill: fg, 'text-anchor': 'middle'});
      let nx = 110;
      if (r.logoData || r.logo) {
        el('image', {href: r.logoData || r.logo, x: 104, y: y + 13, width: 48, height: 48, preserveAspectRatio: 'xMidYMid meet', 'data-team': r.name}, svg);
        nx = 166;
      } else if (r.abb) {
        el('rect', {x: 104, y: y + 17, width: 60, height: 40, rx: 6, fill: mine ? 'rgba(255,255,255,.18)' : th.soft}, svg);
        txt(svg, 134, y + 45, r.abb, {'font-size': 18, 'font-weight': 800, fill: fg, 'text-anchor': 'middle'});
        nx = 178;
      }
      txt(svg, nx, cy, fit(r.name, 28, nameEnd - nx), {'font-size': 28, 'font-weight': mine ? 800 : 600, fill: fg, 'data-team': r.name});
      const vals = [r.p, r.w, r.d, r.l, (r.gd > 0 ? '+' : '') + r.gd, r.pts];
      cols.forEach(([c, x], j) => txt(svg, x, cy, vals[j], {'font-size': c === 'PTS' ? 30 : 26, 'font-weight': c === 'PTS' ? 800 : 500,
        fill: fg, 'text-anchor': 'middle'}));
      if (showForm) (r.form || []).slice(-5).forEach((f, k) => {
        const fx = 914 + k * 28, col = f === 'W' ? th.win : f === 'L' ? th.loss : th.draw;
        el('circle', {cx: fx, cy: y + RH / 2, r: 12, fill: col, stroke: mine ? th.accentText : 'none', 'stroke-width': 2}, svg);
        txt(svg, fx, y + RH / 2 + 5, f, {'font-size': 14, 'font-weight': 800, fill: '#fff', 'text-anchor': 'middle'});
      });
    });
    txt(svg, 48, H - 30, (d.source || '') + (d.t ? '  ข้อมูล ณ ' + new Date(d.t * 1000).toLocaleString('th-TH', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : ''),
        {'font-size': 20, fill: th.muted});
    fr.front();
    return svg;
  }

  // ── หน้าแมวสุ่ม: สีขน ลาย ตา และของประดับ เปลี่ยนตาม seed ───────────────
  const FUR = [['#f0a040', '#b8621a', '#fde4c2'], ['#9aa3b5', '#5d6577', '#e6e9f0'], ['#2b2e38', '#121419', '#6b7082'],
               ['#f4f1ea', '#c9c0ad', '#ffffff'], ['#e3c48e', '#9c7444', '#f8ecd2'], ['#efe3cf', '#4f3728', '#fff7ea']];
  const EYE = ['#9bd14a', '#f5b81c', '#6fb8ff', '#ff9f43'];
  function cat(svg, cx, cy, r, seed, th) {
    const R = DECO.rng(seed * 7919 + 13), pick = a => a[Math.floor(R() * a.length)];
    const [fur, dark, light] = pick(FUR), eye = pick(EYE), pat = pick(['tabby', 'patch', 'mask', 'tux', 'plain', 'tabby']);
    const look = pick(['round', 'round', 'sleepy', 'fierce', 'wink']), gear = pick(['crown', 'band', 'none', 'crown', 'blush']);
    const g = el('g', {transform: `translate(${cx},${cy}) scale(${r / 100})`}, svg), P = (d, f, o) => el('path', Object.assign({d, fill: f}, o || {}), g);
    const tilt = (R() - .5) * 10;
    g.setAttribute('transform', g.getAttribute('transform') + ` rotate(${tilt.toFixed(1)})`);
    // หู
    for (const s of [-1, 1]) {
      P(`M${74 * s},-8 L${58 * s},-92 L${12 * s},-48 Z`, pat === 'mask' ? dark : fur, {stroke: '#04071a', 'stroke-width': 5, 'stroke-linejoin': 'round'});
      P(`M${62 * s},-22 L${54 * s},-72 L${26 * s},-46 Z`, '#f2a5a8');
    }
    // หัว
    el('ellipse', {cx: 0, cy: 10, rx: 80, ry: 66, fill: fur, stroke: '#04071a', 'stroke-width': 5}, g);
    if (pat === 'tabby') for (const x of [-18, 0, 18]) P(`M${x - 6},-52 Q${x},-30 ${x + 5},-52 Z`, dark);
    if (pat === 'tabby') for (const s of [-1, 1]) { P(`M${78 * s},0 L${54 * s},6 L${78 * s},12 Z`, dark); P(`M${76 * s},20 L${56 * s},22 L${74 * s},30 Z`, dark); }
    if (pat === 'patch') el('ellipse', {cx: R() < .5 ? -34 : 34, cy: -6, rx: 30, ry: 26, fill: dark}, g);
    if (pat === 'mask') el('ellipse', {cx: 0, cy: 26, rx: 42, ry: 34, fill: dark, opacity: .85}, g);
    if (pat === 'tux') P('M0,-6 C-30,-6 -44,40 -30,66 L30,66 C44,40 30,-6 0,-6 Z', '#ffffff');
    // ปาก จมูก
    for (const s of [-1, 1]) el('ellipse', {cx: 16 * s, cy: 36, rx: 20, ry: 14, fill: pat === 'mask' ? light : light}, g);
    P('M-9,22 L9,22 L0,32 Z', '#e8727a');
    el('path', {d: 'M0,32 Q-8,44 -18,38 M0,32 Q8,44 18,38', fill: 'none', stroke: '#04071a', 'stroke-width': 3.5, 'stroke-linecap': 'round'}, g);
    for (const s of [-1, 1]) for (const k of [-1, 0, 1])
      el('line', {x1: 34 * s, y1: 34 + k * 7, x2: 98 * s, y2: 30 + k * 16, stroke: pat === 'plain' && fur === FUR[3][0] ? '#7a7f8e' : '#ffffff', 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: .9}, g);
    // ตา
    for (const s of [-1, 1]) {
      const x = 32 * s, y = 0, shut = look === 'sleepy' || (look === 'wink' && s === 1);
      if (shut) { el('path', {d: `M${x - 13},${y} Q${x},${y + 10} ${x + 13},${y}`, fill: 'none', stroke: '#04071a', 'stroke-width': 4.5, 'stroke-linecap': 'round'}, g); continue; }
      el('ellipse', {cx: x, cy: y, rx: 14, ry: 15, fill: eye, stroke: '#04071a', 'stroke-width': 3.5}, g);
      el('ellipse', {cx: x, cy: y, rx: 4.5, ry: 12, fill: '#04071a'}, g);
      el('circle', {cx: x + 4, cy: y - 6, r: 3.4, fill: '#fff'}, g);
      if (look === 'fierce') P(`M${x - 18 * s},${y - 22} L${x + 18 * s},${y - 8} L${x + 18 * s},${y - 24} Z`, fur);
    }
    if (gear === 'blush') for (const s of [-1, 1]) el('ellipse', {cx: 54 * s, cy: 22, rx: 11, ry: 7, fill: '#f2a5a8', opacity: .8}, g);
    if (gear === 'band') { P('M-80,-30 Q0,-52 80,-30 L78,-16 Q0,-38 -78,-16 Z', th.accent, {stroke: '#04071a', 'stroke-width': 3}); }
    if (gear === 'crown') P('M-34,-56 L-28,-92 L-12,-70 L0,-100 L12,-70 L28,-92 L34,-56 Z', th.accent, {stroke: '#04071a', 'stroke-width': 4, 'stroke-linejoin': 'round'});
    return g;
  }

  // ── กราฟิกลงเพจแนวนอน 1600 x 900: ซ้ายผลการแข่งกับคนเล่นดีที่สุด ขวาตารางคะแนน ─────
  // d = {logo, tel, night, cat, results[{opp, logo, gf, ga, res, time}], top{name, pos, rat, n, mom}, table{rows, ours}}
  // tel = ที่อยู่โลโก้ลีก ใส่แทนชื่อรายการ
  // ย่อตัวอักษรก่อน ถ้ายังไม่พอค่อยตัดท้าย คืน [ข้อความ, ขนาด]
  function shrink(s, size, maxw, min) {
    let z = size;
    while (z > (min || size * .6) && fit(s, z, maxw).endsWith('...')) z -= 1;
    return [fit(s, z, maxw), z];
  }
  function leagueLogo(svg, href, x1) {
    if (href) el('image', {href, x: x1 - 176, y: 40, width: 168, height: 106, preserveAspectRatio: 'xMaxYMid meet'}, svg);
  }
  function face(svg, d, cx, cy, r, th) {
    el('circle', {cx, cy, r: r + 3, fill: th.blue || '#2a3f9e', stroke: th.accent, 'stroke-width': Math.max(3, r / 20)}, svg);
    // หน้าแมวประจำตัวจากโปสเตอร์ SQUAD LIST ถ้าไม่มีวาดหน้าแมวสุ่มแทน
    if (d.face) {
      el('image', {href: d.face, x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, preserveAspectRatio: 'xMidYMid slice'}, svg);
      el('circle', {cx, cy, r: r + 2, fill: 'none', stroke: th.accent, 'stroke-width': Math.max(4, r / 18)}, svg);
    } else cat(svg, cx, cy + r * .12, r * .92, d.cat || 1, th);
  }
  function matchday(d) {
    const th = theme(), W = 1600, H = 900, LX0 = 40, LX1 = d.table ? 900 : W - 40, RX0 = 940, RX1 = W - 40;
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, xmlns: NS, 'font-family': th.font});
    el('rect', {width: W, height: H, fill: th.bg}, svg);
    const fr = DECO.frame(svg, W, H, th, 23);
    const res = d.results && d.results.length ? d.results.slice(0, 3) : null;
    const dt = new Date(d.night + 'T12:00:00').toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
    posterHead(svg, th, {logo: d.logo, kicker: 'KC CLUB', title: d.week ? 'WEEK ' + d.week : res ? (res.every(m => m.post) ? 'POSTPONED' : 'FULL TIME') : d.top ? 'TOP PERFORMANCE' : 'STANDINGS', sub: d.md ? d.md + '  ' + [...(d.dates && d.dates.length > 1 ? [new Date(d.dates[0] + 'T12:00:00').toLocaleDateString('th-TH', d.dates[0].slice(0, 7) === d.night.slice(0, 7) ? {day: 'numeric'} : {day: 'numeric', month: 'short'})] : []), new Date(d.night + 'T12:00:00').toLocaleDateString('th-TH', {day: 'numeric', month: 'short'})].join('-') : 'คืน' + dt, size: 70}, LX1 - 150);
    leagueLogo(svg, d.tel, LX1);
    const head = (x0, x1, y, s, z) => { DECO.title(svg, x0 + 12, y, s, z || 36, th, {fill: th.accent, rot: -1.5}); el('path', {d: DECO.streak(x0 + 8, y + 14, x1, y + 10, 5, y + x0), fill: th.line}, svg); };
    const panel = (x0, y0, x1, y1, s) => el('path', {d: DECO.rough(x0, y0, x1 - x0, y1 - y0, s, {jag: 8, end: 14}), fill: '#04071a', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 2}, svg);
    const WORD = {W: 'ชนะ', D: 'เสมอ', L: 'แพ้'}, MID = (LX0 + LX1) / 2;

    // ซ้าย: ผลการแข่งตัวใหญ่ คนเล่นดีที่สุดเป็นแถบเล็กด้านล่าง
    const TOPH = 236, yEnd = H - 44, rEnd = d.top ? yEnd - TOPH - 14 : yEnd;
    if (res) {
      const n = res.length, rh = Math.min(140, (rEnd - 226 - (n - 1) * 12) / n), k = Math.min(1.15, rh / 100);
      const y0 = 226 + (rEnd - 226 - n * rh - (n - 1) * 12) / 2;
      res.forEach((m, i) => {
        const yy = y0 + i * (rh + 12), cy = yy + rh / 2;
        panel(LX0, yy, LX1, yy + rh, 71 + i);
        if (d.logo) el('image', {href: d.logo, x: LX0 + 18, y: yy + 10, width: 60 * k, height: rh - 20, preserveAspectRatio: 'xMidYMid meet'}, svg);
        txt(svg, LX0 + 26 + 60 * k, cy + 13 * k, 'KC CLUB', {'font-family': th.head, 'font-style': 'italic', 'font-size': 38 * k, 'font-weight': 800, fill: '#fff'});
        const col = m.post ? '#9aa6c8' : m.res === 'W' ? th.accent : m.res === 'L' ? '#e8ecf6' : th.draw || '#9aa6c8', bw = 220 * k, bh = 74 * k;
        DECO.banner(svg, MID - bw / 2, cy - bh / 2 - 12 * k, bw, bh, m.post ? 'เลื่อนการแข่ง' : `${m.gf} - ${m.ga}`, {fill: col, color: th.accentText, size: (m.post ? 32 : 62) * k, font: th.head, body: th.font, seed: 91 + i, rot: -2});
        txt(svg, MID, cy + 46 * k, [m.md ? 'MD' + m.md : '', m.post ? 'รอวันแข่งใหม่' : WORD[m.res], m.post ? '' : m.time].filter(Boolean).join('  '), {'font-size': 20 * k, 'font-weight': 700, fill: m.res === 'W' ? th.accent : th.muted, 'text-anchor': 'middle'});
        let ex = LX1 - 20;
        if (m.logo) { el('image', {href: m.logo, x: ex - 70 * k, y: cy - 35 * k, width: 70 * k, height: 70 * k, preserveAspectRatio: 'xMidYMid meet'}, svg); ex -= 84 * k; }
        const [on, oz] = shrink(m.opp, 40 * k, ex - MID - bw / 2 - 18, 20);
        txt(svg, ex, cy + oz * .36, on, {'font-family': th.head, 'font-style': 'italic', 'font-size': oz, 'font-weight': 800, fill: '#fff', 'text-anchor': 'end'});
      });
    }
    if (d.top) {
      const p = d.top, y1 = yEnd, py = y1 - TOPH + 44;
      head(LX0, LX1, py - 16, 'TOP PERFORMANCE', 30);
      const ph = y1 - py, r = ph * .36, ccx = LX0 + 34 + r, mY = py + ph / 2;
      panel(LX0, py, LX1, y1, 83);
      face(svg, d, ccx, mY, r, th);
      const tx = ccx + r + 32, tw = LX1 - 24 - tx;
      const [pn, pz] = shrink(p.name, 42 * .92, tw, 24);
      DECO.title(svg, tx, mY - 22, pn, pz / .92, th, {fill: '#fff'});
      DECO.banner(svg, tx, mY - 4, 128, 76, p.rat.toFixed(1), {fill: th.accent, color: th.accentText, size: 54, font: th.head, body: th.font, seed: 17, rot: -3});
      txt(svg, tx + 148, mY + 30, [p.n > 1 ? `เรตติ้งเฉลี่ย ${p.n} นัด` : 'เรตติ้งในเกม', p.g ? p.g + ' ประตู' : '', p.a ? p.a + ' แอสซิสต์' : ''].filter(Boolean).join('  '), {'font-size': 16, 'font-weight': 700, fill: th.muted});
      txt(svg, tx + 148, mY + 56, [p.pos, p.mom ? 'แมนออฟเดอะแมตช์' : ''].filter(Boolean).join('  '), {'font-size': 19, 'font-weight': 700, fill: th.accent});
    }

    // ขวา: ตารางคะแนนตัวใหญ่ ไม่มีชื่อรายการ
    if (d.table) {
      const rows = d.table.rows, ours = d.table.ours || new Set();
      head(RX0, RX1, 70, 'ตารางคะแนน', 44);
      const ty = 100, RH = Math.min(58, Math.floor((H - 40 - ty - 40) / Math.max(1, rows.length)));
      panel(RX0, ty, RX1, ty + 40 + rows.length * RH + 10, 97);
      const C = {n: RX0 + 32, logo: RX0 + 74, name: RX0 + 106, p: RX1 - 196, gd: RX1 - 118, pts: RX1 - 42};
      for (const [k, l] of [['p', 'P'], ['gd', 'GD'], ['pts', 'PTS']]) txt(svg, C[k], ty + 30, l, {'font-size': 21, 'font-weight': 700, fill: th.muted, 'text-anchor': 'middle'});
      const fs = Math.min(30, RH * .56);
      rows.forEach((r, i) => {
        const ry = ty + 40 + i * RH, mine = ours.has((r.name || '').toLowerCase()), cy = ry + RH / 2 + fs * .36, fg = mine ? th.accentText : th.text;
        if (mine) el('path', {d: DECO.rough(RX0 - 8, ry + 2, RX1 - RX0 + 16, RH - 4, 61 + i, {jag: 5, end: 10}), fill: th.accent, transform: `rotate(-.7 ${(RX0 + RX1) / 2} ${ry + RH / 2})`}, svg);
        else if (i) el('line', {x1: RX0 + 12, x2: RX1 - 12, y1: ry, y2: ry, stroke: th.line, 'stroke-width': 1}, svg);
        txt(svg, C.n, cy, r.pos, {'font-size': fs, 'font-weight': 800, fill: fg, 'text-anchor': 'middle'});
        const ls = Math.min(40, RH - 10);
        if (r.logo) el('image', {href: r.logo, x: C.logo - ls / 2, y: ry + (RH - ls) / 2, width: ls, height: ls, preserveAspectRatio: 'xMidYMid meet'}, svg);
        txt(svg, C.name, cy, fit(r.name, fs, C.p - 30 - C.name), {'font-size': fs, 'font-weight': mine ? 800 : 700, fill: fg});
        txt(svg, C.p, cy, r.p, {'font-size': fs - 2, fill: fg, 'text-anchor': 'middle'});
        txt(svg, C.gd, cy, (r.gd > 0 ? '+' : '') + r.gd, {'font-size': fs - 2, fill: fg, 'text-anchor': 'middle'});
        txt(svg, C.pts, cy, r.pts, {'font-family': th.head, 'font-style': 'italic', 'font-size': fs + 6, 'font-weight': 800, fill: mine ? fg : th.accent, 'text-anchor': 'middle'});
      });
    }
    txt(svg, LX0 + 8, H - 14, 'ข้อมูลจาก telsuperleague.com และสถิติในเกม EA FC', {'font-size': 16, fill: th.muted});
    fr.front();
    return svg;
  }

  // ── อันดับนักเตะในทีม 1600 x 900: สามคอลัมน์ คอลัมน์ละ 3 อันดับ ─────────────
  // d = {logo, tel, title, sub, cols: [{head, unit, rows: [{name, v, note, face, cat}]}]}
  function ranks(d) {
    const th = theme(), W = 1600, H = 900;
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, xmlns: NS, 'font-family': th.font});
    el('rect', {width: W, height: H, fill: th.bg}, svg);
    const fr = DECO.frame(svg, W, H, th, 29);
    posterHead(svg, th, {logo: d.logo, kicker: 'KC CLUB', title: d.title || 'TOP PLAYERS', sub: d.sub, size: 70}, W - 260);
    leagueLogo(svg, d.tel, W - 250);
    const GAP = 28, CW = (W - 80 - 2 * GAP) / 3, PY = 270, PB = H - 44;
    d.cols.forEach((c, ci) => {
      const x0 = 40 + ci * (CW + GAP), x1 = x0 + CW;
      DECO.title(svg, x0 + 12, PY - 18, c.head, 38, th, {fill: th.accent, rot: -1.5});
      el('path', {d: DECO.streak(x0 + 8, PY - 4, x1, PY - 8, 5, x0 + ci), fill: th.line}, svg);
      el('path', {d: DECO.rough(x0, PY + 6, CW, PB - PY - 6, 120 + ci, {jag: 8, end: 14}), fill: '#04071a', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 2}, svg);
      if (!c.rows.length) { txt(svg, (x0 + x1) / 2, PY + 200, 'ยังไม่มีข้อมูล', {'font-size': 26, fill: th.muted, 'text-anchor': 'middle'}); return; }
      // อันดับ 1 ใหญ่ อันดับ 2 และ 3 เป็นแถว
      const p = c.rows[0], r = 78, cx = x0 + 34 + r, cy = PY + 36 + r;
      face(svg, p, cx, cy, r, th);
      DECO.banner(svg, x0 + 14, cy + r - 18, 54, 46, '1', {fill: th.accent, color: th.accentText, size: 34, font: th.head, body: th.font, seed: 40 + ci, rot: -4});
      const tx = cx + r + 26, tw = x1 - 20 - tx;
      const [pn, pz] = shrink(p.name, 34 * .92, tw, 20);
      DECO.title(svg, tx, cy - 18, pn, pz / .92, th, {fill: '#fff'});
      DECO.banner(svg, tx, cy + 2, 124, 74, p.v, {fill: th.accent, color: th.accentText, size: 54, font: th.head, body: th.font, seed: 50 + ci, rot: -3});
      txt(svg, tx + 2, cy + 104, [c.unit, p.note].filter(Boolean).join('  '), {'font-size': 18, 'font-weight': 700, fill: th.muted});
      c.rows.slice(1, 3).forEach((q, i) => {
        const ry = PY + 268 + i * 150, rcy = ry + 66, rr = 46;
        el('line', {x1: x0 + 20, x2: x1 - 20, y1: ry, y2: ry, stroke: th.line, 'stroke-width': 2}, svg);
        txt(svg, x0 + 38, rcy + 20, i + 2, {'font-family': th.head, 'font-style': 'italic', 'font-size': 56, 'font-weight': 800, fill: th.muted, 'text-anchor': 'middle'});
        face(svg, q, x0 + 82 + rr, rcy, rr, th);
        const nx = x0 + 82 + 2 * rr + 22, vx = x1 - 28;
        const [qn, qz] = shrink(q.name, 28, vx - 84 - nx, 18);
        txt(svg, nx, rcy + 4, qn, {'font-family': th.head, 'font-style': 'italic', 'font-size': qz, 'font-weight': 800, fill: '#fff'});
        if (q.note) txt(svg, nx, rcy + 34, q.note, {'font-size': 17, 'font-weight': 700, fill: th.muted});
        txt(svg, vx, rcy + 18, q.v, {'font-family': th.head, 'font-style': 'italic', 'font-size': 54, 'font-weight': 800, fill: th.accent, 'text-anchor': 'end'});
      });
    });
    txt(svg, 48, H - 14, 'สถิติในเกม EA FC', {'font-size': 16, fill: th.muted});
    fr.front();
    return svg;
  }

  // ── รายงานวิเคราะห์ ────────────────────────────────────────────────
  function num(v, unit) {
    if (v == null) return '-';
    if (unit === '%') return Math.round(v) + '%';
    if (Number.isInteger(v)) return String(v);
    return Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(1);
  }
  // d = {title, sub, line, logo, sections: [{name, rows: [{label, sub, v, v2, pos(0..1), pos2, avgPos, right, right2}]}], legend, foot}
  function report(d) {
    const th = theme(), W = 1080, RH = 74, cmp = d.legend && d.legend.length > 1;
    const nrows = d.sections.reduce((a, s) => a + s.rows.length, 0);
    let y = 236 + (d.legend ? 44 : 0);
    const H = y + d.sections.length * 56 + nrows * RH + 90;
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, xmlns: NS, 'font-family': th.font});
    el('rect', {width: W, height: H, fill: th.bg}, svg);
    const fr = DECO.frame(svg, W, H, th, 9);
    posterHead(svg, th, Object.assign({size: 60}, d), W);
    if (d.legend) {
      let lx = 48;
      d.legend.forEach((l, i) => {
        el('circle', {cx: lx + 10, cy: 254, r: 10, fill: i ? th.text : th.accent}, svg);
        const t = fit(l, 24, 420);
        txt(svg, lx + 28, 262, t, {'font-size': 24, 'font-weight': 700, fill: th.text});
        lx += 60 + t.length * 13;
      });
    }
    const vx = cmp ? 440 : 500, v2x = 540, bx0 = cmp ? 580 : 560, bx1 = 850;
    for (const sec of d.sections) {
      y += 46;
      DECO.title(svg, 52, y + 2, sec.name, 32, th, {fill: th.accent, rot: -1.5});
      el('path', {d: DECO.streak(48, y + 14, W - 48, y + 12, 5, y), fill: th.line}, svg);
      y += 10;
      for (const r of sec.rows) {
        const cy = y + RH / 2;
        txt(svg, 48, cy - 2, fit(r.label, 27, vx - 150), {'font-size': 27, 'font-weight': 700, fill: th.text});
        if (r.sub) txt(svg, 48, cy + 26, fit(r.sub, 20, vx - 100), {'font-size': 20, fill: th.muted});
        txt(svg, vx, cy + 10, r.v, {'font-family': th.head, 'font-style': 'italic', 'font-size': 34, 'font-weight': 800, fill: th.accent, 'text-anchor': 'end'});
        if (cmp) txt(svg, v2x, cy + 10, r.v2 == null ? '-' : r.v2, {'font-family': th.head, 'font-style': 'italic', 'font-size': 34, 'font-weight': 800, fill: th.text, 'text-anchor': 'end'});
        const X = f => bx0 + (bx1 - bx0) * Math.max(0, Math.min(1, f));
        el('rect', {x: bx0, y: cy - 6, width: bx1 - bx0, height: 12, rx: 6, fill: th.line}, svg);
        if (r.pos != null) el('rect', {x: bx0, y: cy - 6, width: Math.max(12, X(r.pos) - bx0), height: 12, rx: 6, fill: th.accent}, svg);
        if (r.avgPos != null) el('rect', {x: X(r.avgPos) - 2, y: cy - 16, width: 4, height: 32, fill: th.text}, svg);
        if (r.pos2 != null) el('circle', {cx: X(r.pos2), cy, r: 11, fill: th.bg, stroke: th.text, 'stroke-width': 4}, svg);
        if (r.pos != null) el('circle', {cx: X(r.pos), cy, r: 12, fill: th.accent, stroke: th.bg, 'stroke-width': 3}, svg);
        txt(svg, W - 48, cy - 2, r.right || '', {'font-size': 24, 'font-weight': 800, fill: th.text, 'text-anchor': 'end'});
        if (r.right2) txt(svg, W - 48, cy + 26, r.right2, {'font-size': 20, fill: th.muted, 'text-anchor': 'end'});
        y += RH;
      }
    }
    if (d.foot) d.foot.slice(0, 2).forEach((f, i) => txt(svg, 48, H - 52 + i * 28, fit(f, 20, W - 96), {'font-size': 20, fill: th.muted}));
    fr.front();
    return svg;
  }

  // ── ส่งออก ────────────────────────────────────────────────────────
  async function toDataURL(url) {
    const r = await fetch(url);
    const b = await r.blob();
    return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
  }
  async function inlineImages(svg) {
    for (const im of svg.querySelectorAll('image')) {
      const h = im.getAttribute('href');
      if (h && !h.startsWith('data:')) im.setAttribute('href', await toDataURL(h));
    }
  }
  async function png(svg, filename, scale) {
    const c = svg.cloneNode(true);
    c.querySelectorAll('.noexport').forEach(e => e.remove());
    // Safari ไม่วาดรูปที่ฝังอยู่ใน SVG ลง canvas (ได้ภาพไม่มีโลโก้) จึงดึงรูปออกมาวาดเองทีหลัง
    // รูปที่อยู่ในกลุ่มที่หมุนหรือย้ายตำแหน่งยังปล่อยไว้ใน SVG เหมือนเดิม
    const layers = [...c.querySelectorAll('image')].filter(im => !im.parentNode.closest('[transform]')).map(im => {
      const n = k => +im.getAttribute(k) || 0, L = {href: im.getAttribute('href'), x: n('x'), y: n('y'), w: n('width'), h: n('height'),
        slice: /slice/.test(im.getAttribute('preserveAspectRatio') || '')};
      im.remove(); return L;
    });
    await inlineImages(c);
    const vb = c.viewBox.baseVal;
    c.setAttribute('width', vb.width); c.setAttribute('height', vb.height);
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = src; });
    const k = scale || 2, cv = document.createElement('canvas');
    cv.width = vb.width * k; cv.height = vb.height * k;
    const ctx = cv.getContext('2d');
    ctx.scale(k, k);
    ctx.drawImage(img, 0, 0, vb.width, vb.height);
    for (const L of layers) {
      const b = new Image();
      try { await new Promise((res, rej) => { b.onload = res; b.onerror = rej; b.src = L.href; }); } catch (e) { continue; }
      const s = (L.slice ? Math.max : Math.min)(L.w / b.naturalWidth, L.h / b.naturalHeight), dw = b.naturalWidth * s, dh = b.naturalHeight * s;
      ctx.save(); ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip();
      ctx.drawImage(b, L.x + (L.w - dw) / 2, L.y + (L.h - dh) / 2, dw, dh);
      ctx.restore();
    }
    // พื้นผิวหยาบทำให้ PNG ใหญ่มาก ส่งออกเป็น JPG คุณภาพสูงแทน ส่งในแชทได้สะดวก
    const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', .9));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename.replace(/\.png$/i, '.jpg');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return blob;
  }

  window.SHEETS = {SLOTS, lineup, shape, standings, report, matchday, ranks, num, png, toDataURL};
})();
