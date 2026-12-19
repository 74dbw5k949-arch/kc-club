/* กระดานแทคติกสำหรับประชุม (ฉายจอสด)
   ทีมเรา 11 คนจากใบซ้อมที่บันทึกไว้ คู่แข่งเลือกแผนแล้วขึ้นแค่ตำแหน่ง ลูกบอล ลูกศร ไฮไลท์สี่เหลี่ยม
   ขนาดแม่เหล็กปรับได้ทั้งสนาม สถานะเก็บในเครื่อง (localStorage) เปิดมาใหม่ยังอยู่ */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const KEY = 'kc-board-v2';
  const L = 1050, Wd = 680, M = 36;          // สนามแนวนอน ยาว 1050 กว้าง 680 ประตูเราอยู่ซ้าย
  const COLORS = [['#f5b81c', 'ทอง'], ['#ffffff', 'ขาว'], ['#ff5a4e', 'แดง'], ['#4fc3ff', 'ฟ้า']];

  // แผนคู่แข่ง: แถวจากหลังไปหน้า ตำแหน่งเรียงจากซ้ายไปขวาของคู่แข่งเอง
  const FORMS = {
    '4-4-2': [['LB', 'CB', 'CB', 'RB'], ['LM', 'CM', 'CM', 'RM'], ['ST', 'ST']],
    '4-3-3': [['LB', 'CB', 'CB', 'RB'], ['CM', 'CDM', 'CM'], ['LW', 'ST', 'RW']],
    '4-2-3-1': [['LB', 'CB', 'CB', 'RB'], ['CDM', 'CDM'], ['LM', 'CAM', 'RM'], ['ST']],
    '4-1-2-1-2': [['LB', 'CB', 'CB', 'RB'], ['CDM'], ['CM', 'CM'], ['CAM'], ['ST', 'ST']],
    '4-5-1': [['LB', 'CB', 'CB', 'RB'], ['LM', 'CM', 'CDM', 'CM', 'RM'], ['ST']],
    '3-5-2': [['CB', 'CB', 'CB'], ['LWB', 'CM', 'CDM', 'CM', 'RWB'], ['ST', 'ST']],
    '3-4-3': [['CB', 'CB', 'CB'], ['LM', 'CM', 'CM', 'RM'], ['LW', 'ST', 'RW']],
    '3-4-2-1': [['CB', 'CB', 'CB'], ['LM', 'CM', 'CM', 'RM'], ['CAM', 'CAM'], ['ST']],
    '5-3-2': [['LWB', 'CB', 'CB', 'CB', 'RWB'], ['CM', 'CM', 'CM'], ['ST', 'ST']],
  };

  const ICO = {
    move: '<path d="M6 3v16l4.2-4 3 6.6 2.6-1.2-3-6.4H18z" fill="currentColor"/>',
    pass: '<path d="M4 20L18.5 5.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M10.5 5H19v8.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    run: '<path d="M4 20L18.5 5.5" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3.2 3"/><path d="M10.5 5H19v8.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    cross: '<path d="M4 20C5 10 11 5.5 18.5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M14 2.6L19 6l-3.6 4.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    rect: '<rect x="3.5" y="6" width="17" height="12" rx="1.5" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="2.2"/>',
    text: '<path d="M5 5.5h14M12 5.5V20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
    poly: '<path d="M12 4.5L20 18.5H4z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="4.5" r="2.4" fill="currentColor"/><circle cx="20" cy="18.5" r="2.4" fill="currentColor"/><circle cx="4" cy="18.5" r="2.4" fill="currentColor"/>',
  };
  const TOOLS = [['move', 'ย้าย (V)'], ['pass', 'ลูกศรส่งบอล (A)'], ['run', 'ลูกศรวิ่ง (R)'], ['cross', 'ลูกศรโค้ง เปิดบอล (C) ลากจุดกลางเส้นเพื่อดัดความโค้ง'],
                 ['rect', 'ไฮไลท์สี่เหลี่ยม (H) ลากเป็นกรอบ'], ['poly', 'ไฮไลท์จิ้มจุด (P) คลิกทีละจุด คลิกจุดแรกหรือดับเบิลคลิกเพื่อปิดรูป'],
                 ['text', 'ข้อความ (T) คลิกบนสนามแล้วพิมพ์ ดับเบิลคลิกข้อความเพื่อแก้']];

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) { const t = el('text', Object.assign({x, y}, attrs), parent); t.textContent = s; return t; }

  // ทีมเรา 3-4-3 จากพิกัดใบซ้อม (แนวตั้ง) หมุนเป็นแนวนอน บุกไปทางขวา
  function ourShape() {
    // เริ่มแบบเขี่ยบอล: ทีมเราอยู่ครึ่งซ้าย คู่แข่งอยู่ครึ่งขวา ไม่ทับกัน
    // บุกไปทางขวา ซ้ายของเราคือด้านบนจอ
    const P = {gk: [60, 340], lcb: [180, 150], cb: [170, 340], rcb: [180, 530], lcm: [295, 255], rcm: [295, 425],
               lw: [470, 80], rw: [470, 600], lcam: [405, 235], rcam: [405, 445], st: [470, 340]};
    return SHEETS.SLOTS.map(s => ({k: s.k, pos: s.pos, x: P[s.k][0], y: P[s.k][1]}));
  }
  function oppShape(form) {
    const rows = FORMS[form] || FORMS['4-4-2'], out = [{lab: 'GK', x: L - 50, y: Wd / 2}];
    rows.forEach((row, i) => {
      const depth = rows.length > 1 ? 170 + i * (300 / (rows.length - 1)) : 300;
      row.forEach((lab, j) => {
        const n = row.length, y = n === 1 ? Wd / 2 : 80 + (Wd - 160) * j / (n - 1);
        // คู่แข่งหันหน้ามาทางซ้าย ซ้ายของเขาคือด้านล่างจอ
        out.push({lab, x: L - depth, y: Wd - y});
      });
    });
    return out;
  }
  function fresh(form) {
    return {us: ourShape(), opp: oppShape(form), ball: {x: L / 2, y: Wd / 2}, arrows: [], rects: [], polys: [], texts: [],
            size: 1.3, form, showOpp: true, showNames: true, day: null};
  }
  function norm(s) {
    for (const k of ['arrows', 'rects', 'polys', 'texts', 'opp']) s[k] = s[k] || [];
    return s;
  }
  // ไลน์อัพคู่แข่งจากหน้าสเกาต์คู่แข่ง: แถวตามแนวที่เกมบอก ชื่อใต้แม่เหล็ก ทีมเราอยู่ครึ่งซ้ายตามปกติ
  function rivalState(xi) {
    const X = {'ผู้รักษาประตู': L - 50, 'กองหลัง': L - 190, 'กองกลาง': L - 330, 'กองหน้า': L - 460};
    const LAB = {'ผู้รักษาประตู': 'GK', 'กองหลัง': 'DF', 'กองกลาง': 'MF', 'กองหน้า': 'FW'};
    const opp = [];
    for (const l in X) {
      const row = xi.filter(p => p.pos === l), n = row.length;
      row.forEach((p, i) => {
        const y = n === 1 ? Wd / 2 : 80 + (Wd - 160) * i / (n - 1);
        opp.push({lab: LAB[l], name: p.ea || p.name || '', x: X[l] + (n > 4 && i % 2 ? 45 : 0), y: Math.round(Wd - y)});
      });
    }
    const st = fresh('4-4-2');
    return Object.assign(st, {opp, opp0: JSON.parse(JSON.stringify(opp)), form: '', size: 1.1});
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.us) && s.us.length === 11) return norm(s);
    } catch (e) {}
    return fresh('4-4-2');
  }

  // opts.state = กระดานของเกมแพลน (ไม่ใช้ localStorage) opts.onSave เรียกทุกครั้งที่แก้
  // opts.mini = กระดานเล็กในหน้าเกมแพลน ไม่มีแถบเครื่องมือ ลากแม่เหล็กได้อย่างเดียว
  function page(app, h, opts) {
    opts = opts || {};
    const mini = !!opts.mini;
    return (async () => {
      const [ps, lineups] = await Promise.all([h.api('players'), h.api('lineups')]);
      const byId = Object.fromEntries(ps.map(p => [p.id, p]));
      const saved = lineups.filter(l => Object.keys(l.slots || {}).length);
      const st = opts.state ? norm(opts.state) : load();
      if (st.day === null || (st.day && !saved.find(l => l.day === st.day))) st.day = saved.length ? saved[0].day : '';
      let tool = 'move', color = COLORS[0][0], sel = null, undo = [], drag = null, draft = null;
      // opts.reveal = แสดงลูกศรแค่ n เส้นแรกตามลำดับที่วาด (ใช้ตอนสไลด์ให้ลูกศรโผล่ทีละเส้น)
      let reveal = opts.reveal == null ? null : opts.reveal;
      const EDIT = /^(arrow|rect|poly|text)/;
      const thd = d => new Date(d + 'T12:00:00').toLocaleDateString('th-TH', {weekday: 'short', day: 'numeric', month: 'short'});

      const vb = `${-M} ${-M} ${L + 2 * M} ${Wd + 2 * M}`;
      app.innerHTML = mini ? `<div class="bstage mini"><svg class="bsvg" viewBox="${vb}"></svg></div>` : `
        ${opts.head || `<div class="row noprint"><h1>กระดาน</h1><span class="sp"></span>
          <span class="small muted">กด F หรือปุ่มเต็มจอเพื่อฉายขึ้นจอประชุม</span></div>`}
        <div class="board ${st.bg ? 'bgimg' : ''}" id="board">
          <div class="btools" id="btools">
            <div class="bgrp">
              ${TOOLS.map(([k, t]) => `<button class="btn sm bico" data-tool="${k}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24">${ICO[k]}</svg></button>`).join('')}
              <span class="bcolors">${COLORS.map(([c, n]) => `<button class="bsw" data-color="${c}" title="${n}" style="background:${c}"></button>`).join('')}</span>
            </div>
            <div class="bgrp">
              <button class="btn sm" id="bdel" title="ลบเส้นหรือกรอบที่เลือก (Delete)">ลบที่เลือก</button>
              <button class="btn sm" id="bundo" title="ย้อนกลับ (Cmd+Z)">ย้อนกลับ</button>
              <button class="btn sm" id="bclear">ล้างที่วาดทั้งหมด</button>
            </div>
            <div class="bgrp bpitch">
              <label class="small">ไลน์อัพ <select id="bday"><option value="">ไม่ใส่ชื่อ</option>
                ${saved.map(l => `<option value="${l.day}">${thd(l.day)}</option>`).join('')}</select></label>
              <label class="small">คู่แข่ง <select id="bform">${Object.keys(FORMS).map(f => `<option>${f}</option>`).join('')}</select></label>
              <button class="btn sm" id="bopp">ซ่อนคู่แข่ง</button>
              <button class="btn sm" id="bnames">ซ่อนชื่อ</button>
            </div>
            <div class="bgrp bpitch">
              <span class="small">ตาราง</span>
              <button class="btn sm" id="bgridh" title="แบ่ง 5 ช่องทาง ริมเส้น 1 ฮาล์ฟสเปซ 2 กลาง 3">แนวตั้ง</button>
              <button class="btn sm" id="bgridv" title="แบ่งโซนตามความยาวสนาม">แนวนอน</button>
            </div>
            <div class="bgrp">
              <label class="small bsize bpitch">แม่เหล็ก <input type="range" id="bsize" min="0.6" max="1.8" step="0.05"></label>
              <button class="btn sm bpitch" id="breset" title="วางทุกคนกลับตามแผน">จัดตามแผน</button>
              <button class="btn sm" id="bpng">บันทึกเป็นรูป</button>
              ${h.toPlan ? '<button class="btn sm" id="bplan">ส่งเข้าเกมแพลน</button>' : ''}
              <button class="btn sm pri" id="bfull" title="เต็มจอ (F)">เต็มจอ</button>
            </div>
          </div>
          <div class="bstage"><svg id="bsvg" class="bsvg" viewBox="${vb}"></svg></div>
        </div>`;
      const svg = app.querySelector('svg.bsvg'), $ = s => app.querySelector(s), $$ = s => app.querySelectorAll(s);
      if (!mini) { $('#bday').value = st.day || ''; $('#bform').value = st.form; $('#bsize').value = st.size; }

      const save = () => { if (opts.onSave) opts.onSave(st); else try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
      const snap = () => { undo.push(JSON.stringify(st)); if (undo.length > 60) undo.shift(); };
      const nameOf = k => {
        const l = saved.find(x => x.day === st.day), pid = l && l.slots[k];
        return pid != null && byId[pid] ? byId[pid].name : '';
      };
      function syncUI() {
        if (mini) return;
        $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
        $$('[data-color]').forEach(b => b.classList.toggle('on', b.dataset.color === color));
        $('#bopp').textContent = st.showOpp ? 'ซ่อนคู่แข่ง' : 'เรียกคู่แข่ง';
        $('#bnames').textContent = st.showNames ? 'ซ่อนชื่อ' : 'แสดงชื่อ';
        $('#bgridv').classList.toggle('on', !!st.gridV);
        $('#bgridh').classList.toggle('on', !!st.gridH);
        $('#bdel').disabled = !sel || !EDIT.test(sel);
        $('#bundo').disabled = !undo.length;
        svg.style.cursor = tool === 'move' ? 'default' : 'crosshair';
      }

      // ── วาด ──
      function markings(g, th) {
        const s = el('g', {fill: 'none', stroke: th.line, 'stroke-width': 2.5}, g);
        el('rect', {x: 0, y: 0, width: L, height: Wd}, s);
        el('line', {x1: L / 2, y1: 0, x2: L / 2, y2: Wd}, s);
        el('circle', {cx: L / 2, cy: Wd / 2, r: 91.5}, s);
        for (const sd of [0, 1]) {
          const X = v => sd ? L - v : v;
          el('path', {d: `M${X(0)} 138.5H${X(165)}V541.5H${X(0)}`}, s);
          el('path', {d: `M${X(0)} 248.5H${X(55)}V431.5H${X(0)}`}, s);
          el('path', {d: `M${X(165)} 267A91.5 91.5 0 0 ${sd ? 0 : 1} ${X(165)} 413`}, s);
          el('path', {d: `M${X(0)} 303.4H${X(-12)}V376.6H${X(0)}`}, s);
          el('circle', {cx: X(110), cy: Wd / 2, r: 3.5, fill: th.line, stroke: 'none'}, s);
        }
        el('path', {d: `M10 0A10 10 0 0 1 0 10M${L - 10} 0A10 10 0 0 0 ${L} 10M0 ${Wd - 10}A10 10 0 0 1 10 ${Wd}M${L} ${Wd - 10}A10 10 0 0 0 ${L - 10} ${Wd}`}, s);
        el('circle', {cx: L / 2, cy: Wd / 2, r: 3.5, fill: th.line, stroke: 'none'}, s);
      }
      // ตาราง Positional play: แนวนอนตามขอบกรอบใหญ่และกรอบเล็ก ได้ 5 ช่องทาง
      // แนวตั้งตามขอบกรอบใหญ่ และกึ่งกลางระหว่างกรอบกับเส้นกลางสนาม
      function grid(g, th) {
        if (!st.gridV && !st.gridH) return;
        const s = el('g', {stroke: th.line, 'stroke-width': 2, 'stroke-dasharray': '12 9', 'stroke-opacity': .55, 'pointer-events': 'none'}, g);
        if (st.gridH) {
          for (const y of [138.5, 248.5, 431.5, 541.5]) el('line', {x1: 0, y1: y, x2: L, y2: y}, s);
          // เลขช่อง ริมเส้น 1 ฮาล์ฟสเปซ 2 กลาง 3 ไว้ที่ขอบนอกสนามทั้งสองฝั่ง
          [[69, 1], [193.5, 2], [340, 3], [486.5, 2], [611, 1]].forEach(([y, n]) => {
            for (const x of [-22, L + 22]) txt(g, x, y + 8, String(n), {'font-size': 24, 'font-weight': 800, fill: th.accent, 'text-anchor': 'middle', 'pointer-events': 'none'});
          });
        }
        if (st.gridV) for (const x of [165, (165 + L / 2) / 2, L / 2, (L / 2 + L - 165) / 2, L - 165]) el('line', {x1: x, y1: 0, x2: x, y2: Wd}, s);
      }
      function theme() {
        const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue('--' + n).trim();
        return {bg: v('bg'), pitch: v('pitch'), line: v('pitch-line'), token: v('token'), ring: v('token-ring'), ttext: v('token-text'),
                tagBg: v('tag-bg'), tagText: v('tag-text'), opp: v('sp-opp'), font: v('font'), accent: v('accent')};
      }
      function arrowPath(a) {
        return a.s === 'cross' && a.cx != null ? `M${a.x1} ${a.y1}Q${a.cx} ${a.cy} ${a.x2} ${a.y2}` : `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`;
      }
      // ลูกศรโค้งเริ่มต้น: โค้งออกด้านข้าง 28% ของความยาว
      function bend(a) {
        const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
        return Object.assign(a, {cx: Math.round((a.x1 + a.x2) / 2 + dy * .28), cy: Math.round((a.y1 + a.y2) / 2 - dx * .28)});
      }
      const midOf = a => ({x: (a.x1 + 2 * a.cx + a.x2) / 4, y: (a.y1 + 2 * a.cy + a.y2) / 4});
      function draw(preview) {
        const th = theme(), s = st.size;
        svg.innerHTML = '';
        svg.setAttribute('font-family', th.font);
        const defs = el('defs', {}, svg);
        for (const [c] of COLORS) {
          const m = el('marker', {id: 'bh' + c.slice(1), viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 4, markerHeight: 4, orient: 'auto-start-reverse'}, defs);
          el('path', {d: 'M0 0L10 5L0 10z', fill: c}, m);
        }
        // st.bg = หน้ารูปภาพในเกมแพลน: รูปแทนสนาม ไม่มีแม่เหล็ก วาดเส้นและข้อความทับได้
        if (st.bg) {
          el('rect', {x: -M, y: -M, width: L + 2 * M, height: Wd + 2 * M, fill: '#060a1c'}, svg);
          el('image', {href: st.bg, x: -M, y: -M, width: L + 2 * M, height: Wd + 2 * M, preserveAspectRatio: 'xMidYMid meet'}, svg);
        } else {
          el('rect', {x: -M, y: -M, width: L + 2 * M, height: Wd + 2 * M, fill: th.pitch}, svg);
          markings(svg, th);
          grid(svg, th);
        }
        // ไฮไลท์อยู่ใต้ทุกอย่าง
        const rects = st.rects.concat(preview && preview.rect ? [preview.rect] : []);
        rects.forEach((r, i) => {
          const on = sel === 'rect:' + i;
          el('rect', {x: Math.min(r.x, r.x + r.w), y: Math.min(r.y, r.y + r.h), width: Math.abs(r.w), height: Math.abs(r.h), rx: 4,
                      fill: r.c, 'fill-opacity': .2, stroke: r.c, 'stroke-width': on ? 5 : 3, 'stroke-dasharray': on ? '10 6' : 'none',
                      'data-t': 'rect:' + i}, svg);
        });
        st.polys.forEach((g, i) => {
          const on = sel === 'poly:' + i;
          el('polygon', {points: g.pts.map(q => q.join(',')).join(' '), fill: g.c, 'fill-opacity': .2, stroke: g.c, 'stroke-width': on ? 5 : 3,
                         'stroke-linejoin': 'round', 'stroke-dasharray': on ? '10 6' : 'none', 'data-t': 'poly:' + i}, svg);
        });
        if (draft) {
          const pts = draft.pts.concat(draft.cur ? [[draft.cur.x, draft.cur.y]] : []);
          if (pts.length > 2) el('polygon', {points: pts.map(q => q.join(',')).join(' '), fill: color, 'fill-opacity': .12, stroke: 'none', 'pointer-events': 'none'}, svg);
          el('polyline', {points: pts.map(q => q.join(',')).join(' '), fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-dasharray': '8 6', 'pointer-events': 'none'}, svg);
          draft.pts.forEach((q, j) => el('circle', {cx: q[0], cy: q[1], r: j ? 6 : 10, fill: j ? color : 'none', stroke: color, 'stroke-width': 3, 'pointer-events': 'none'}, svg));
        }
        const arrows = (reveal == null ? st.arrows : st.arrows.slice(0, reveal)).concat(preview && preview.arrow ? [preview.arrow] : []);
        arrows.forEach((a, i) => {
          const on = sel === 'arrow:' + i, w = 4 + s * 1.5;
          // เส้นหนาโปร่งใสไว้ให้คลิกโดนง่าย
          el('path', {d: arrowPath(a), stroke: 'transparent', fill: 'none', 'stroke-width': 26, 'data-t': 'arrow:' + i}, svg);
          if (on) el('path', {d: arrowPath(a), stroke: '#000', fill: 'none', 'stroke-opacity': .45, 'stroke-width': w + 8, 'stroke-linecap': 'round', 'pointer-events': 'none'}, svg);
          el('path', {d: arrowPath(a), stroke: a.c, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none',
                      'stroke-dasharray': a.s === 'run' ? `${w * 2.6} ${w * 2}` : 'none', 'marker-end': `url(#bh${a.c.slice(1)})`,
                      'pointer-events': 'none'}, svg);
        });
        // จุดจับ: กลางเส้นโค้ง (ดัดความโค้ง) และมุมของรูปที่เลือก (ย้ายมุม)
        const sa = sel && sel.startsWith('arrow:') && st.arrows[+sel.split(':')[1]];
        if (sa && sa.s === 'cross') { const m = midOf(sa); el('circle', {cx: m.x, cy: m.y, r: 10, fill: '#fff', stroke: sa.c, 'stroke-width': 4, 'data-t': 'ctrl:' + sel.split(':')[1], class: 'bhandle'}, svg); }
        const sp = sel && sel.startsWith('poly:') && st.polys[+sel.split(':')[1]];
        if (sp) sp.pts.forEach((q, j) => el('circle', {cx: q[0], cy: q[1], r: 9, fill: '#fff', stroke: sp.c, 'stroke-width': 4, 'data-t': `vert:${sel.split(':')[1]}:${j}`, class: 'bhandle'}, svg));
        if (st.showOpp && !st.bg) st.opp.forEach((o, i) => {
          const g = el('g', {transform: `translate(${o.x},${o.y}) scale(${s})`, 'data-t': 'opp:' + i, class: 'btok'}, svg);
          el('circle', {r: 21, fill: th.opp, stroke: '#0b1233', 'stroke-width': 3}, g);
          txt(g, 0, 5.5, o.lab, {'font-size': o.lab.length > 2 ? 13 : 15, 'font-weight': 800, fill: '#0b1233', 'text-anchor': 'middle', 'pointer-events': 'none'});
          if (st.showNames && o.name) tag(g, o.name, th, 26);
        });
        if (!st.bg) st.us.forEach((u, i) => {
          const g = el('g', {transform: `translate(${u.x},${u.y}) scale(${s})`, 'data-t': 'us:' + i, class: 'btok'}, svg);
          el('circle', {r: 23, fill: th.token, stroke: th.ring, 'stroke-width': 4}, g);
          txt(g, 0, 5.5, u.pos, {'font-size': u.pos.length > 2 ? 14 : 16, 'font-weight': 800, fill: th.ttext, 'text-anchor': 'middle', 'pointer-events': 'none'});
          const nm = st.showNames ? nameOf(u.k) : '';
          if (nm) tag(g, nm, th, 28);
        });
        if (!st.bg) {
          const b = el('g', {transform: `translate(${st.ball.x},${st.ball.y}) scale(${s})`, 'data-t': 'ball', class: 'btok'}, svg);
          el('circle', {r: 11, fill: '#fff', stroke: '#111', 'stroke-width': 2}, b);
          el('path', {d: 'M0 -4.5L4.3 -1.4L2.6 3.6H-2.6L-4.3 -1.4Z', fill: '#111', 'pointer-events': 'none'}, b);
        }
        // ข้อความอยู่บนสุด ขอบเข้มรอบตัวอักษรให้อ่านออกบนสนาม
        st.texts.forEach((x, i) => {
          const g = el('g', {'data-t': 'text:' + i, class: 'btok'}, svg);
          const t = txt(g, x.x, x.y, x.s, {'font-size': x.z || 26, 'font-weight': 800, fill: x.c, stroke: '#0b1233', 'stroke-width': 6,
                                           'paint-order': 'stroke', 'stroke-linejoin': 'round', 'text-anchor': 'middle', 'dominant-baseline': 'central'});
          if (sel === 'text:' + i) {
            try { const r = t.getBBox(); el('rect', {x: r.x - 8, y: r.y - 5, width: r.width + 16, height: r.height + 10, rx: 4, fill: 'none', stroke: x.c, 'stroke-width': 3, 'stroke-dasharray': '10 6', 'pointer-events': 'none'}, g); } catch (e) {}
          }
        });
        syncUI();
      }

      function tag(g, nm, th, y) {
        const w = Math.max(54, [...nm].reduce((a, ch) => a + (/[A-Z0-9MW]/.test(ch) ? 9 : 7.6), 0) + 14);
        el('rect', {x: -w / 2, y, width: w, height: 22, rx: 3, fill: th.tagBg, 'pointer-events': 'none'}, g);
        txt(g, 0, y + 16, nm, {'font-size': 14, 'font-weight': 700, fill: th.tagText, 'text-anchor': 'middle', 'pointer-events': 'none'});
      }
      // พิมพ์ข้อความลงสนาม: ช่องพิมพ์ลอยอยู่ตรงจุดที่คลิก Enter เก็บ Esc ยกเลิก ลบตัวอักษรหมดคือลบข้อความ
      function editText(i, p) {
        const old = i != null ? st.texts[i] : null, at = old || p, stage = svg.parentElement;
        const q = svg.createSVGPoint(); q.x = at.x; q.y = at.y;
        const sp = q.matrixTransform(svg.getScreenCTM()), sr = stage.getBoundingClientRect();
        stage.querySelectorAll('.btext').forEach(x => x.remove());
        const inp = document.createElement('input');
        inp.className = 'btext'; inp.value = old ? old.s : ''; inp.maxLength = 80; inp.placeholder = 'พิมพ์แล้วกด Enter';
        inp.style.left = (sp.x - sr.left) + 'px'; inp.style.top = (sp.y - sr.top) + 'px';
        stage.appendChild(inp);
        let done = false;
        const fin = ok => {
          if (done) return;
          done = true;
          const s = inp.value.trim();
          inp.remove();
          if (!ok || (old && s === old.s)) return draw();
          if (old) change(() => { if (s) old.s = s; else { st.texts.splice(i, 1); sel = null; } });
          else if (s) change(() => { st.texts.push({x: at.x, y: at.y, s, c: color, z: 26}); sel = 'text:' + (st.texts.length - 1); tool = 'move'; });
          else draw();
        };
        inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); };
        inp.onblur = () => fin(true);
        setTimeout(() => inp.focus(), 30);
      }

      // ── เมาส์ / นิ้ว ──
      function pt(ev) {
        const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
        const q = p.matrixTransform(svg.getScreenCTM().inverse());
        return {x: Math.round(q.x), y: Math.round(q.y)};
      }
      const clampX = x => Math.max(-M + 8, Math.min(L + M - 8, x)), clampY = y => Math.max(-M + 8, Math.min(Wd + M - 8, y));
      function target(t) {
        if (!t) return null;
        const [kind, i] = t.split(':');
        if (kind === 'ball') return st.ball;
        if (kind === 'ctrl') return st.arrows[+i];
        if (kind === 'vert') return st.polys[+i];
        return {us: st.us, opp: st.opp, arrow: st.arrows, rect: st.rects, poly: st.polys, text: st.texts}[kind][+i];
      }
      svg.addEventListener('pointerdown', ev => {
        const p = pt(ev), hit = ev.target.closest('[data-t]'), t = hit && hit.dataset.t;
        svg.setPointerCapture(ev.pointerId);
        const before = JSON.stringify(st);
        if (t && /^(ctrl|vert)/.test(t)) { drag = {t, p, before, orig: JSON.parse(JSON.stringify(target(t)))}; return; }
        if (tool === 'poly') {
          // ไฮไลท์จิ้มจุด: คลิกเพิ่มจุด คลิกใกล้จุดแรกเพื่อปิดรูป
          sel = null;
          if (!draft) draft = {pts: []};
          const f = draft.pts[0], last = draft.pts[draft.pts.length - 1];
          if (f && draft.pts.length >= 3 && Math.hypot(p.x - f[0], p.y - f[1]) < 16) { closePoly(); return; }
          if (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 6) draft.pts.push([p.x, p.y]);
          draw(); return;
        }
        if (tool === 'text') {
          sel = null;
          if (t && t.startsWith('text:')) editText(+t.split(':')[1]); else editText(null, p);
          return;
        }
        if (tool === 'move') {
          sel = t || null;
          if (t) drag = {t, p, before, orig: JSON.parse(JSON.stringify(target(t)))};
          draw(); return;
        }
        sel = null;
        // ลูกศรที่เริ่มบนตัวผู้เล่นหรือลูกบอล เริ่มจากกลางตัวพอดี
        const tok = t && /^(us|opp|ball)/.test(t) && target(t);
        drag = {draw: tool, p: tok && tool !== 'rect' ? {x: tok.x, y: tok.y} : p, before};
      });
      svg.addEventListener('pointermove', ev => {
        if (!drag) { if (draft) { draft.cur = pt(ev); draw(); } return; }
        const p = pt(ev), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
        if (drag.t) {
          const o = target(drag.t), g = drag.orig, kind = drag.t.split(':')[0];
          if (kind === 'ctrl') Object.assign(o, {cx: Math.round(2 * p.x - (o.x1 + o.x2) / 2), cy: Math.round(2 * p.y - (o.y1 + o.y2) / 2)});
          else if (kind === 'vert') o.pts[+drag.t.split(':')[2]] = [p.x, p.y];
          else if ('pts' in g) o.pts = g.pts.map(q => [q[0] + dx, q[1] + dy]);
          else if ('x1' in g) Object.assign(o, {x1: g.x1 + dx, y1: g.y1 + dy, x2: g.x2 + dx, y2: g.y2 + dy},
                                            g.cx != null ? {cx: g.cx + dx, cy: g.cy + dy} : {});
          else if ('w' in g) Object.assign(o, {x: g.x + dx, y: g.y + dy});
          else Object.assign(o, {x: clampX(g.x + dx), y: clampY(g.y + dy)});
          draw();
        } else if (drag.draw === 'rect') {
          draw({rect: {x: drag.p.x, y: drag.p.y, w: dx, h: dy, c: color}});
        } else {
          const a = {x1: drag.p.x, y1: drag.p.y, x2: p.x, y2: p.y, s: drag.draw, c: color};
          draw({arrow: drag.draw === 'cross' ? bend(a) : a});
        }
      });
      function end(ev) {
        if (!drag) return;
        const p = pt(ev), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
        if (drag.draw === 'rect' && Math.abs(dx) > 12 && Math.abs(dy) > 12) {
          st.rects.push({x: Math.min(drag.p.x, p.x), y: Math.min(drag.p.y, p.y), w: Math.abs(dx), h: Math.abs(dy), c: color});
          sel = 'rect:' + (st.rects.length - 1); tool = 'move';
        } else if (drag.draw && drag.draw !== 'rect' && Math.hypot(dx, dy) > 18) {
          const a = {x1: drag.p.x, y1: drag.p.y, x2: p.x, y2: p.y, s: drag.draw, c: color};
          st.arrows.push(drag.draw === 'cross' ? bend(a) : a);
          sel = 'arrow:' + (st.arrows.length - 1); tool = 'move';
        }
        if (JSON.stringify(st) !== drag.before) { undo.push(drag.before); save(); }
        drag = null; draw();
      }
      function closePoly() {
        if (!draft || draft.pts.length < 3) return;
        snap(); st.polys.push({pts: draft.pts, c: color}); sel = 'poly:' + (st.polys.length - 1); tool = 'move';
        draft = null; save(); draw();
      }
      svg.addEventListener('dblclick', ev => {
        const hit = ev.target.closest('[data-t]');
        if (!draft && !mini && hit && hit.dataset.t.startsWith('text:')) { editText(+hit.dataset.t.split(':')[1]); return; }
        closePoly();
      });
      svg.addEventListener('pointerleave', () => { if (draft) { draft.cur = null; draw(); } });
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);

      const change = fn => { snap(); fn(); save(); draw(); };
      if (mini) { draw(); return {svg, redraw: draw, state: st, arrows: st.arrows.length, setReveal: n => { reveal = n; draw(); }}; }

      // ── ปุ่ม ──
      const setTool = k => { tool = k; draft = null; draw(); };
      $$('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
      $$('[data-color]').forEach(b => b.onclick = () => {
        color = b.dataset.color;
        // เปลี่ยนสีเส้นหรือกรอบที่เลือกอยู่ด้วย
        const o = sel && EDIT.test(sel) && target(sel);
        if (o) change(() => { o.c = color; }); else draw();
      });
      function delSel() {
        if (!sel || !EDIT.test(sel)) return;
        const [k, i] = sel.split(':');
        change(() => { ({arrow: st.arrows, rect: st.rects, poly: st.polys, text: st.texts})[k].splice(+i, 1); sel = null; });
      }
      $('#bdel').onclick = delSel;
      function doUndo() { if (!undo.length) return; Object.assign(st, JSON.parse(undo.pop())); sel = null; save(); draw();
        $('#bsize').value = st.size; $('#bform').value = st.form; $('#bday').value = st.day || ''; }
      $('#bundo').onclick = doUndo;
      $('#bclear').onclick = () => { draft = null; if (st.arrows.length || st.rects.length || st.polys.length || st.texts.length) change(() => { st.arrows = []; st.rects = []; st.polys = []; st.texts = []; sel = null; }); else draw(); };
      $('#bday').onchange = e => change(() => { st.day = e.target.value; });
      $('#bform').onchange = e => change(() => { st.form = e.target.value; st.opp = oppShape(st.form); delete st.opp0; st.showOpp = true; });
      $('#bopp').onclick = () => change(() => { st.showOpp = !st.showOpp; });
      $('#bnames').onclick = () => change(() => { st.showNames = !st.showNames; });
      $('#bgridv').onclick = () => change(() => { st.gridV = !st.gridV; });
      $('#bgridh').onclick = () => change(() => { st.gridH = !st.gridH; });
      let sizing = false;
      $('#bsize').oninput = e => { if (!sizing) { snap(); sizing = true; } st.size = +e.target.value; draw(); };
      $('#bsize').onchange = () => { sizing = false; save(); };
      $('#breset').onclick = () => change(() => { st.us = ourShape(); st.opp = st.opp0 ? JSON.parse(JSON.stringify(st.opp0)) : oppShape(st.form); st.ball = {x: L / 2, y: Wd / 2}; });
      if ($('#bplan')) $('#bplan').onclick = () => h.toPlan(JSON.parse(JSON.stringify(st)));
      $('#bpng').onclick = () => {
        const keep = sel; sel = null; draw();
        SHEETS.png(svg, 'KC กระดาน.jpg', 2).catch(e => h.toast(e.message)).finally(() => { sel = keep; draw(); });
      };
      const board = $('#board');
      // เต็มจอ: ขอเต็มจอจริงก่อน ถ้าเบราว์เซอร์ไม่ยอม ก็ขยายกระดานเต็มหน้าต่างแทน
      const setLabel = () => { const b = document.getElementById('bfull'); if (b) b.textContent = board.classList.contains('present') ? 'ออกจากเต็มจอ' : 'เต็มจอ'; };
      function full() {
        if (board.classList.contains('present')) {
          board.classList.remove('present');
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        } else {
          board.classList.add('present');
          const rq = board.requestFullscreen || board.webkitRequestFullscreen;
          if (rq) Promise.resolve(rq.call(board)).catch(() => {});
        }
        document.body.classList.toggle('presenting', board.classList.contains('present'));
        setLabel(); draw();
      }
      $('#bfull').onclick = full;
      document.onfullscreenchange = () => { if (!document.fullscreenElement && board.isConnected) { board.classList.remove('present'); document.body.classList.remove('presenting'); } setLabel(); };

      // คีย์ลัด ใช้ได้เฉพาะตอนอยู่หน้ากระดาน
      window.onkeydown = ev => {
        if (!document.getElementById('bsvg') || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
        const k = ev.key.toLowerCase();
        if ((ev.metaKey || ev.ctrlKey) && k === 'z') { ev.preventDefault(); doUndo(); return; }
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        if (k === 'delete' || k === 'backspace') { ev.preventDefault(); delSel(); }
        else if (k === 'escape' && board.classList.contains('present')) full();
        else if (k === 'escape' && draft) { draft = null; draw(); }
        else if (k === 'enter' && draft) closePoly();
        else if (k === 'v' || k === 'escape') { sel = null; setTool('move'); }
        else if (k === 'a') setTool('pass');
        else if (k === 'r') setTool('run');
        else if (k === 'c') setTool('cross');
        else if (k === 'h') setTool('rect');
        else if (k === 'p') setTool('poly');
        else if (k === 't') setTool('text');
        else if (k === 'f') full();
      };
      draw();
      return {svg, redraw: draw, state: st};
    })();
  }

  window.BOARD = {page, FORMS, rivalState};
})();
