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

  // ── กราฟิกลงเพจ: ผลคืนล่าสุด คนเล่นดีที่สุด ตารางคะแนน (1080 x 1350) ────────
  // d = {logo, night, comp, results[{opp, logo, gf, ga, res, time}], top{name, pos, rat, n, g, a, sh, pas, tm, sav, mom}, table{rows, ours, t, title}}
  function matchday(d) {
    const th = theme(), W = 1080, H = 1350, X0 = 40, X1 = W - 40;
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, xmlns: NS, 'font-family': th.font});
    el('rect', {width: W, height: H, fill: th.bg}, svg);
    const fr = DECO.frame(svg, W, H, th, 23);
    const res = d.results && d.results.length ? d.results.slice(0, 3) : null;
    const dt = new Date(d.night + 'T12:00:00').toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
    posterHead(svg, th, {logo: d.logo, kicker: 'KC CLUB', title: res ? 'FULL TIME' : d.top ? 'TOP PERFORMANCE' : 'STANDINGS', sub: 'คืน' + dt, line: d.comp, size: 72}, W);
    const head = (y, s) => { DECO.title(svg, 52, y, s, 38, th, {fill: th.accent, rot: -1.5}); el('path', {d: DECO.streak(48, y + 14, X1, y + 10, 5, y), fill: th.line}, svg); };
    const WORD = {W: 'ชนะ', D: 'เสมอ', L: 'แพ้'};

    // ความสูงของแต่ละส่วน แล้วกระจายช่องว่างที่เหลือให้เท่ากัน
    const rows = d.table ? d.table.rows : [], two = rows.length > 8, perCol = two ? Math.ceil(rows.length / 2) : rows.length;
    const RH = two ? Math.min(58, Math.floor(470 / perCol)) : 56;
    const hRes = res ? 26 + res.length * 132 : 0, hTop = d.top ? 296 : 0, hTab = d.table ? 96 + perCol * RH : 0;
    const used = [hRes, hTop, hTab].filter(Boolean), top0 = 246, room = H - 50 - top0;
    const gap = Math.max(18, Math.min(70, (room - used.reduce((a, b) => a + b, 0)) / (used.length + 1)));
    let y = top0 + gap;

    if (res) {
      res.forEach((m, i) => {
        const yy = y + i * 132, cy = yy + 52;
        el('path', {d: DECO.rough(X0, yy, X1 - X0, 116, 71 + i, {jag: 9, end: 16}), fill: '#04071a', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 2}, svg);
        if (d.logo) el('image', {href: d.logo, x: 62, y: yy + 12, width: 50, height: 80, preserveAspectRatio: 'xMidYMid meet'}, svg);
        txt(svg, 126, cy + 12, 'KC CLUB', {'font-family': th.head, 'font-style': 'italic', 'font-size': 36, 'font-weight': 800, fill: '#fff'});
        const col = m.res === 'W' ? th.accent : m.res === 'L' ? '#e8ecf6' : th.draw || '#9aa6c8';
        DECO.banner(svg, 432, yy + 8, 216, 70, `${m.gf} - ${m.ga}`, {fill: col, color: th.accentText, size: 56, font: th.head, body: th.font, seed: 91 + i, rot: -2});
        txt(svg, 540, yy + 106, [WORD[m.res], m.time].filter(Boolean).join('  '), {'font-size': 19, 'font-weight': 700, fill: m.res === 'W' ? th.accent : th.muted, 'text-anchor': 'middle'});
        let ex = X1 - 24;
        if (m.logo) { el('image', {href: m.logo, x: ex - 64, y: yy + 20, width: 64, height: 64, preserveAspectRatio: 'xMidYMid meet'}, svg); ex -= 80; }
        txt(svg, ex, cy + 12, fit(m.opp, 32, ex - 672), {'font-family': th.head, 'font-style': 'italic', 'font-size': 32, 'font-weight': 800, fill: '#fff', 'text-anchor': 'end'});
      });
      y += hRes + gap;
    }

    if (d.top) {
      const p = d.top, py = y + 40;
      head(y + 28, 'TOP PERFORMANCE');
      el('path', {d: DECO.rough(X0, py + 18, X1 - X0, 232, 83, {jag: 8, end: 14}), fill: '#04071a', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 2}, svg);
      DECO.banner(svg, 66, py + 46, 220, 132, p.rat.toFixed(1), {fill: th.accent, color: th.accentText, size: 104, font: th.head, body: th.font, seed: 17, rot: -3});
      txt(svg, 176, py + 214, p.n > 1 ? `เรตติ้งเฉลี่ย ${p.n} นัด` : 'เรตติ้งในเกม', {'font-size': 20, 'font-weight': 700, fill: th.muted, 'text-anchor': 'middle'});
      const nm = fit(p.name, 54 * .92, X1 - 330 - 30);
      DECO.title(svg, 320, py + 98, nm, 54, th, {fill: '#fff'});
      txt(svg, 324, py + 136, [p.pos, p.mom ? 'แมนออฟเดอะแมตช์' : ''].filter(Boolean).join('  '), {'font-size': 24, 'font-weight': 700, fill: th.accent});
      const gk = p.pos === 'ผู้รักษาประตู';
      const chips = (gk ? [['เซฟ', p.sav], ['ส่งแม่น', p.pas == null ? '-' : p.pas + '%'], ['ส่งสำเร็จ', p.pm], ['ประตู', p.g]]
                        : [['ประตู', p.g], ['แอสซิสต์', p.a], ['ยิง', p.sh], ['ส่งแม่น', p.pas == null ? '-' : p.pas + '%'], ['แทกเกิล', p.tm]]);
      const cw = (X1 - 24 - 324) / chips.length;
      chips.forEach(([l, v], i) => {
        const cx = 324 + i * cw;
        if (i) el('line', {x1: cx - 6, x2: cx - 6, y1: py + 162, y2: py + 226, stroke: th.line, 'stroke-width': 2}, svg);
        txt(svg, cx + 8, py + 200, v, {'font-family': th.head, 'font-style': 'italic', 'font-size': 44, 'font-weight': 800, fill: '#fff'});
        txt(svg, cx + 8, py + 228, l, {'font-size': 19, 'font-weight': 700, fill: th.muted});
      });
      y += hTop + gap;
    }

    if (d.table) {
      head(y + 28, 'ตารางคะแนน');
      if (d.table.title) txt(svg, X1, y + 28, fit(d.table.title, 20, 560), {'font-size': 20, fill: th.muted, 'text-anchor': 'end'});
      const ty = y + 60, ours = d.table.ours || new Set();
      const colW = two ? (X1 - X0 - 30) / 2 : X1 - X0;
      [0, 1].slice(0, two ? 2 : 1).forEach(ci => {
        const x0 = X0 + ci * (colW + 30), part = rows.slice(ci * perCol, (ci + 1) * perCol);
        const C = two ? {n: x0 + 18, logo: x0 + 54, name: x0 + 98, p: x0 + colW - 150, gd: x0 + colW - 92, pts: x0 + colW - 30}
                      : {n: x0 + 26, logo: x0 + 56, name: x0 + 104, p: x0 + colW - 250, gd: x0 + colW - 150, pts: x0 + colW - 40};
        for (const [k, l] of [['p', 'P'], ['gd', 'GD'], ['pts', 'PTS']]) txt(svg, C[k], ty + 22, l, {'font-size': 19, 'font-weight': 700, fill: th.muted, 'text-anchor': 'middle'});
        part.forEach((r, i) => {
          const ry = ty + 34 + i * RH, mine = ours.has((r.name || '').toLowerCase()), cy = ry + RH / 2 + 9, fg = mine ? th.accentText : th.text;
          if (mine) el('path', {d: DECO.rough(x0 - 6, ry + 3, colW + 12, RH - 6, 61 + i, {jag: 5, end: 10}), fill: th.accent, transform: `rotate(-.8 ${x0 + colW / 2} ${ry + RH / 2})`}, svg);
          else if (i) el('line', {x1: x0, x2: x0 + colW, y1: ry, y2: ry, stroke: th.line, 'stroke-width': 1}, svg);
          txt(svg, C.n, cy, r.pos, {'font-size': 24, 'font-weight': 800, fill: fg, 'text-anchor': 'middle'});
          if (r.logo) el('image', {href: r.logo, x: C.logo - 18, y: ry + RH / 2 - 18, width: 36, height: 36, preserveAspectRatio: 'xMidYMid meet'}, svg);
          txt(svg, r.logo ? C.name : C.logo - 14, cy, fit(r.name, 24, C.p - 30 - C.name), {'font-size': 24, 'font-weight': mine ? 800 : 600, fill: fg});
          txt(svg, C.p, cy, r.p, {'font-size': 23, fill: fg, 'text-anchor': 'middle'});
          txt(svg, C.gd, cy, (r.gd > 0 ? '+' : '') + r.gd, {'font-size': 23, fill: fg, 'text-anchor': 'middle'});
          txt(svg, C.pts, cy, r.pts, {'font-family': th.head, 'font-style': 'italic', 'font-size': 28, 'font-weight': 800, fill: mine ? fg : th.accent, 'text-anchor': 'middle'});
        });
      });
    }
    txt(svg, 48, H - 26, 'ข้อมูลจาก telsuperleague.com และสถิติในเกม EA FC', {'font-size': 18, fill: th.muted});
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
    // พื้นผิวหยาบทำให้ PNG ใหญ่มาก ส่งออกเป็น JPG คุณภาพสูงแทน ส่งในแชทได้สะดวก
    const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', .9));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename.replace(/\.png$/i, '.jpg');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return blob;
  }

  window.SHEETS = {SLOTS, lineup, shape, standings, report, matchday, num, png, toDataURL};
})();
