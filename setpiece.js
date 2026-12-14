/* Setpiece diagram (ยกมาจาก Touchline clubdocs-demo/static/setpiece.js ปรับให้สีมาจากธีม และโชว์ชื่อนักเตะใต้ตัว)
   พิกัดสไลด์ 1920×1080
   SP.render(data, opts) → <svg> SP.editor(host, data, opts, onChange)
   opts: {players: {pid: {lab, name}}, logo: url, ring: สีขอบตัวผู้เล่น, labelColor, dark, warn: Set(pid)} */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 1920, H = 1080, R = 46;
  const LINE = '#eef0ec';
  const isPos = s => /^(GK|[LR]?CB|[LR]?W|[LR]?CM|CDM|CAM|ST|CF|[LR]B|[LR]WB|[LR]M)$/i.test(s);

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) {
    const t = el('text', Object.assign({x, y}, attrs || {}), parent);
    t.textContent = s;
    return t;
  }
  // ความกว้างโดยประมาณของข้อความตัวหนา (ไม่ต้องวัดจริง PDF ไม่มีเวลารอวัด)
  function tw(s, size) {
    let w = 0;
    for (const ch of String(s)) w += /[A-Z0-9MW]/.test(ch) ? .66 : (/[il.,'|]/.test(ch) ? .3 : .55);
    return w * size;
  }

  function defs(svg, uid, o) {
    const d = el('defs', {}, svg);
    const f = el('filter', {id: uid + 'd', x: '-10%', y: '-20%', width: '120%', height: '150%'}, d);
    el('feDropShadow', {dx: 0, dy: 6, stdDeviation: 8, 'flood-color': '#000', 'flood-opacity': .35}, f);
    const g = el('linearGradient', {id: uid + 'g', x1: 0, y1: 0, x2: 0, y2: 1}, d);
    el('stop', {offset: 0, 'stop-color': o.pitch || '#3d8a34'}, g);
    el('stop', {offset: 1, 'stop-color': o.pitch || '#357c2e'}, g);
    const p = el('pattern', {id: uid + 's', width: 1920, height: 216, patternUnits: 'userSpaceOnUse'}, d);
    el('rect', {width: 1920, height: 108, fill: 'rgba(255,255,255,.035)'}, p);
    for (const [id, c] of [['k', (o && o.run) || '#16181b'], ['y', '#ffe23d']]) {
      const m = el('marker', {id: uid + id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7,
                              orient: 'auto-start-reverse', markerUnits: 'strokeWidth'}, d);
      el('path', {d: 'M0,0 L10,5 L0,10 z', fill: c}, m);
    }
    return d;
  }

  function pitch(svg, uid, vb) {
    const bg = {x: vb.x, y: vb.y, width: vb.w, height: vb.h};
    el('rect', Object.assign({fill: `url(#${uid}g)`}, bg), svg);
    el('rect', Object.assign({fill: `url(#${uid}s)`}, bg), svg);
    const g = el('g', {fill: 'none', stroke: LINE, 'stroke-width': 7, 'stroke-linejoin': 'round'}, svg);
    el('path', {d: 'M214,0 V990 H1676 V0'}, g);                         // ข้างสนาม + เส้นประตู
    el('rect', {x: 418, y: 556, width: 1054, height: 434}, g);          // กรอบเขตโทษ
    el('rect', {x: 706, y: 846, width: 476, height: 144}, g);           // กรอบ 6 หลา
    el('rect', {x: 848, y: 990, width: 194, height: 68}, g);            // ประตู
    el('path', {d: 'M782.2,556 A220,220 0 0 1 1107.8,556'}, g);         // โค้งเขตโทษ
    el('path', {d: 'M744.3,0 A220,220 0 0 0 1145.7,0'}, g);             // วงกลมกลางสนาม
    el('path', {d: 'M214,950 A40,40 0 0 1 254,990'}, g);                // มุมซ้าย
    el('path', {d: 'M1636,990 A40,40 0 0 1 1676,950'}, g);              // มุมขวา
    el('circle', {cx: 945, cy: 704, r: 11, fill: LINE, stroke: 'none'}, svg);
  }

  function header(svg, data, o, vb) {
    const ox = vb.x, oy = vb.y;
    const ring = o.ring || '#d8400f';
    // ป้ายชื่อหน้า: พื้นดำ ขอบสีสโมสร ให้เข้าธีมเว็บ
    const t = data.title || '';
    const w = (o.logo ? 112 : 34) + tw(t, 48) + 34;
    el('rect', {x: ox + 16, y: oy + 16, width: w, height: 84, rx: 16, fill: o.dark || '#1d1f23', stroke: ring, 'stroke-width': 4,
                filter: `url(#${svg._uid}d)`}, svg);
    if (o.logo) el('image', {href: o.logo, x: ox + 30, y: oy + 24, width: 68, height: 68, preserveAspectRatio: 'xMidYMid meet'}, svg);
    txt(svg, ox + (o.logo ? 112 : 34), oy + 74, t, {'font-size': 48, 'font-weight': 800, fill: '#fff', class: 'sp-title'});
    // กล่องขวา: พื้นขาวไว้เขียนด้วยปากกา หัวข้อสีสโมสร บรรทัดที่มีเลขมีเส้นให้เขียนต่อ
    const lines = ((data.box || {}).lines || []);
    if (!lines.length) return;
    const head = s => s.trim() && !/^\d/.test(s.trim());
    const hs = lines.map(s => !s.trim() ? 20 : 48);
    const bw = Math.max(420, 56 + Math.max(...lines.map(s => tw(s, 40)))), bh = 30 + hs.reduce((a, b) => a + b, 0);
    const g = el('g', {class: 'sp-box'}, svg), x0 = vb.x + vb.w - bw - 16;
    el('rect', {x: x0, y: oy + 16, width: bw, height: bh, rx: 16, fill: '#fff', stroke: ring, 'stroke-width': 4,
                filter: `url(#${svg._uid}d)`}, g);
    el('rect', {x: x0 + 2, y: oy + 18, width: 12, height: bh - 4, rx: 6, fill: ring}, g);
    let y = oy + 32;
    lines.forEach((s, i) => {
      if (!s.trim()) { y += hs[i]; return; }
      if (head(s)) {
        txt(g, x0 + 34, y + 36, s.trim(), {'font-size': 36, 'font-weight': 800, fill: ring});
      } else {
        txt(g, x0 + 34, y + 37, s.trim(), {'font-size': 36, 'font-weight': 700, fill: '#16181b'});
        const nx = x0 + 34 + tw(s.trim().match(/^\d+\.?/)[0], 36) + 12;
        el('line', {x1: nx, y1: y + 44, x2: x0 + bw - 22, y2: y + 44, stroke: '#cfd3d8', 'stroke-width': 2.5}, g);
      }
      y += hs[i];
    });
  }

  function arrow(g, a, uid, o) {
    const pass = a.s === 'pass';
    const at = {x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, stroke: pass ? '#ffe23d' : ((o && o.run) || '#16181b'),
                'stroke-width': pass ? 6 : 4, 'stroke-linecap': 'round',
                'marker-end': `url(#${uid}${pass ? 'y' : 'k'})`};
    if (!pass) at['stroke-dasharray'] = '3 11';
    if (a.s === 'both') at['marker-start'] = `url(#${uid}k)`;
    return el('line', at, g);
  }

  function token(g, it, o) {
    const p = it.pid != null ? (o.players || {})[it.pid] : null;
    const t = el('g', {transform: `translate(${it.x},${it.y})`, class: 'sp-it'}, g);
    if (it.ghost) t.setAttribute('opacity', .42);
    if (it.k === 'ball') {
      el('circle', {r: 15, fill: '#fff', stroke: '#111', 'stroke-width': 2.5}, t);
      el('path', {d: 'M0,-6 L5.7,-1.9 L3.5,4.9 L-3.5,4.9 L-5.7,-1.9 Z', fill: '#111'}, t);
      for (const [x, y] of [[0, -15], [14.3, -4.6], [8.8, 12.1], [-8.8, 12.1], [-14.3, -4.6]])
        el('line', {x1: x * .55, y1: y * .55, x2: x * .95, y2: y * .95, stroke: '#111', 'stroke-width': 2}, t);
      el('circle', {r: 30, fill: 'transparent'}, t);           // พื้นที่จับลากให้ใหญ่ขึ้น
      return t;
    }
    const lab = it.lab || (p ? p.lab : '');
    if (it.k === 'opp') {
      el('circle', {r: R, fill: o.opp || '#f6e04a', stroke: '#16181b', 'stroke-width': 5}, t);
      if (lab) txt(t, 0, 12, lab, {'font-size': 32, 'font-weight': 800, fill: '#16181b', 'text-anchor': 'middle'});
    } else {
      const gk = it.k === 'gk';
      el('circle', {r: R + 2, fill: 'rgba(0,0,0,.28)', transform: 'translate(3,5)'}, t);
      el('circle', {r: R, fill: o.dark || '#2c3035', stroke: gk ? '#8b9097' : (o.ring || '#d8400f'), 'stroke-width': 8}, t);
      const fg = gk ? '#d5d8dc' : (o.labelColor || '#fff');
      if (o.show !== 'pos') {
        // โหมดชื่อ: ชื่อเล็ก ๆ บนตัวแทนตำแหน่ง (ข้อความบนตัวที่พิมพ์เองมาก่อน ไม่มีค่อยใช้ชื่อนักเตะ แล้วค่อยตำแหน่ง)
        // ข้อความบนตัวที่เป็นรหัสตำแหน่ง (CM, CB) ไม่ทับชื่อ ส่วนชื่อเล่นที่พิมพ์เองทับได้
        const custom = it.lab && !isPos(it.lab);
        const nm = (custom ? it.lab : '') || (p ? p.name : '') || lab;
        if (nm) {
          const n = [...nm].length, fs = n <= 9 ? 27 : 23;
          txt(t, 0, fs * .36, nm, {'font-size': fs, 'font-weight': 800, fill: fg, 'text-anchor': 'middle',
              stroke: o.dark || '#2c3035', 'stroke-width': 6, 'paint-order': 'stroke', 'stroke-linejoin': 'round'});
        }
      } else {
        if (lab) txt(t, 0, lab.length > 3 ? 10 : 12, lab, {'font-size': lab.length > 3 ? 26 : 34, 'font-weight': 800, fill: fg, 'text-anchor': 'middle'});
        if (p && p.name) txt(t, 0, R + 40, p.name, {'font-size': 30, 'font-weight': 800, fill: '#fff', 'text-anchor': 'middle',
                     stroke: 'rgba(0,0,0,.55)', 'stroke-width': 7, 'paint-order': 'stroke'});
      }
      if (o.warn && it.pid != null && o.warn.has(String(it.pid)))
        el('circle', {r: R + 12, fill: 'none', stroke: '#ffe23d', 'stroke-width': 4, 'stroke-dasharray': '8 8'}, t);
    }
    if (it.tag) {
      const w = 24 + tw(it.tag, 24);
      el('rect', {x: -w / 2, y: -R - 44, width: w, height: 36, rx: 3, fill: '#c3170d'}, t);
      txt(t, 0, -R - 17, it.tag, {'font-size': 24, 'font-weight': 800, fill: '#fff', 'text-anchor': 'middle'});
    }
    return t;
  }

  // ช่องภาพสำหรับพิมพ์ให้ใหญ่ที่สุด: ตัดหญ้านอกสนามที่ไม่มีอะไรทิ้ง เหลือเส้นข้างสนาม ตัวผู้เล่น ลูกศร
  // และพอให้ป้ายชื่อหน้ากับกล่องเขียนวางคู่กันได้ แล้วต่อพื้นหญ้าบน-ล่างให้สัดส่วนตรงกับช่องบนกระดาษ
  function frame(data, o, aspect) {
    let lo = 214 - 40, hi = 1676 + 40;
    for (const it of data.items || []) {
      const half = Math.max(R + 30, it.tag ? (24 + tw(it.tag, 24)) / 2 + 10 : 0);
      lo = Math.min(lo, it.x - half); hi = Math.max(hi, it.x + half);
    }
    for (const a of data.arrows || []) { lo = Math.min(lo, a.x1 - 30, a.x2 - 30); hi = Math.max(hi, a.x1 + 30, a.x2 + 30); }
    const t = data.title || '', lines = ((data.box || {}).lines || []);
    const hw = (o.logo ? 112 : 34) + tw(t, 48) + 34 + 16;
    const bw = lines.length ? Math.max(420, 56 + Math.max(...lines.map(s => tw(s, 40)))) + 16 : 0;
    let w = Math.max(hi - lo, hw + bw + 40), cx = (lo + hi) / 2;
    w = Math.min(w, W + 200);
    const h = Math.max(H, w / aspect);
    w = Math.max(w, h * aspect);
    return {x: cx - w / 2, y: (H - h) / 2, w, h};
  }

  let seq = 0;
  function render(data, o) {
    o = o || {};
    const uid = 'sp' + (++seq) + '_';
    const vb = o.aspect ? frame(data, o, o.aspect) : {x: 0, y: 0, w: W, h: H};
    const svg = el('svg', {viewBox: `${vb.x} ${vb.y} ${vb.w} ${vb.h}`, xmlns: NS, 'font-family': o.font || 'Helvetica Neue, Arial, sans-serif'});
    svg._uid = uid;
    defs(svg, uid, o);
    pitch(svg, uid, vb);
    const ga = el('g', {class: 'sp-arrows'}, svg);
    (data.arrows || []).forEach(a => arrow(ga, a, uid, o));
    const gi = el('g', {class: 'sp-items'}, svg);
    // ลูกบอลวาดหลังสุด ไม่ให้ตัวผู้เล่นบัง
    (data.items || []).map((it, i) => [it, i]).sort((a, b) => (a[0].k === 'ball') - (b[0].k === 'ball'))
      .forEach(([it, i]) => { token(gi, it, Object.assign({}, o, {show: data.show})).dataset.i = i; });
    header(svg, data, o, vb);
    svg._uid = uid;
    return svg;
  }

  // ── ตัวแก้ไข ──────────────────────────────────────────────────────────
  function editor(host, data, o, onChange) {
    let sel = null, tool = null, drag = null, svg = null, swap = null;
    const ui = {};
    function pt(ev) {
      const m = svg.getScreenCTM().inverse();
      const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
      const q = p.matrixTransform(m);
      return {x: Math.max(0, Math.min(W, Math.round(q.x))), y: Math.max(0, Math.min(H, Math.round(q.y)))};
    }
    function changed() { draw(); onChange && onChange(data); }
    // ระหว่างพิมพ์ วาดเฉพาะสนาม ห้ามสร้างแผงใหม่ ไม่งั้นช่องที่พิมพ์อยู่หายไปและเคอร์เซอร์หลุดทุกตัวอักษร
    function typed() { draw(true); onChange && onChange(data); }
    function draw(keepPanel) {
      const nsvg = render(data, o);
      nsvg.classList.add('sp-edit');
      if (svg) host.replaceChild(nsvg, svg); else host.appendChild(nsvg);
      svg = nsvg;
      if (sel && sel.t === 'it' && data.items[sel.i]) {
        const it = data.items[sel.i];
        el('circle', {cx: it.x, cy: it.y, r: it.k === 'ball' ? 30 : R + 14, fill: 'none', stroke: swap === sel.i ? '#ffe23d' : '#fff',
                      'stroke-width': swap === sel.i ? 6 : 4, 'stroke-dasharray': '10 7', 'pointer-events': 'none'}, svg);
        if (it.k !== 'ball') {
          // ปุ่ม ⇄ ติดตัวที่เลือก กดแล้วคลิกอีกคนเพื่อสลับ (ลากตัวยังใช้ได้ตามเดิม)
          const on = swap === sel.i, bx = Math.min(W - 42, it.x + R + 22), by = Math.max(42, it.y - R - 22);
          const b = el('g', {class: 'sp-swap', transform: `translate(${bx},${by})`}, svg);
          el('circle', {r: 38, fill: on ? '#ffe23d' : '#fff', stroke: '#16181b', 'stroke-width': 3}, b);
          el('path', {d: 'M-14,-6 H12 M5,-13 L12,-6 L5,1 M14,6 H-12 M-5,-1 L-12,6 L-5,13', fill: 'none', stroke: '#16181b',
                      transform: 'scale(1.35)', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, b);
          if (on) txt(svg, bx, by + 66, 'คลิกอีกคน', {'font-size': 26, 'font-weight': 800, fill: '#ffe23d', 'text-anchor': 'middle',
                      stroke: '#16181b', 'stroke-width': 6, 'paint-order': 'stroke', 'pointer-events': 'none'});
        }
      }
      if (sel && sel.t === 'ar' && data.arrows[sel.i]) {
        const a = data.arrows[sel.i];
        for (const [x, y, end] of [[a.x1, a.y1, 1], [a.x2, a.y2, 2]])
          el('circle', {cx: x, cy: y, r: 18, fill: '#fff', stroke: '#111', 'stroke-width': 3, class: 'sp-h', 'data-end': end}, svg);
      }
      // เส้นลูกศรเลือกยาก วาดเส้นใสหนา ๆ ทับไว้ให้คลิกง่าย
      const hit = el('g', {}, svg);
      data.arrows.forEach((a, i) => el('line', {x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, stroke: 'transparent',
        'stroke-width': 30, class: 'sp-ah', 'data-a': i}, hit));
      svg.insertBefore(hit, svg.querySelector('.sp-items'));
      svg.addEventListener('pointerdown', down);
      if (keepPanel !== true) panel();
    }
    function down(ev) {
      const p = pt(ev);
      if (ev.target.closest('.sp-swap') && sel && sel.t === 'it') {
        swap = swap === sel.i ? null : sel.i; host.classList.toggle('swapping', swap != null); draw();
        ev.preventDefault();
        return;
      }
      const h = ev.target.closest('.sp-h');
      if (h) { drag = {t: 'end', i: sel.i, end: +h.dataset.end}; svg.setPointerCapture(ev.pointerId); return; }
      if (tool && tool.startsWith('a:')) {
        data.arrows.push({x1: p.x, y1: p.y, x2: p.x, y2: p.y, s: tool.slice(2)});
        sel = {t: 'ar', i: data.arrows.length - 1};
        drag = {t: 'end', i: sel.i, end: 2, fresh: true};
        svg.setPointerCapture(ev.pointerId);
        return;
      }
      if (tool) {
        const it = {k: tool, x: p.x, y: p.y};
        data.items.push(it);
        sel = {t: 'it', i: data.items.length - 1};
        setTool(null);
        changed();
        return;
      }
      const g = ev.target.closest('.sp-it');
      if (g && swap != null) {
        const i = +g.dataset.i, a = data.items[swap], b = data.items[i];
        if (i !== swap && b.k !== 'ball') {
          // สลับคน (นักเตะ + ข้อความบนตัว) ตำแหน่ง ป้าย และชนิดตัวคงที่เดิม
          for (const f of ['pid', 'lab']) { const t = a[f]; if (b[f] != null) a[f] = b[f]; else delete a[f]; if (t != null) b[f] = t; else delete b[f]; }
          sel = {t: 'it', i};
        }
        swap = null; host.classList.remove('swapping');
        changed();
        return;
      }
      if (g) {
        const i = +g.dataset.i, it = data.items[i];
        sel = {t: 'it', i};
        drag = {t: 'it', i, dx: it.x - p.x, dy: it.y - p.y, moved: false};
        ev.preventDefault();
        draw();
        return;
      }
      const a = ev.target.closest('.sp-ah');
      if (a) { sel = {t: 'ar', i: +a.dataset.a}; draw(); return; }
      if (ev.target.closest('.sp-title')) { sel = null; draw(); ui.title && ui.title.focus(); return; }
      if (ev.target.closest('.sp-box')) { sel = null; draw(); ui.box && ui.box.focus(); return; }
      sel = null; swap = null; host.classList.remove('swapping'); draw();
    }
    window.addEventListener('pointermove', ev => {
      if (!drag || !svg) return;
      const p = pt(ev);
      if (drag.t === 'it') {
        const it = data.items[drag.i];
        it.x = p.x + drag.dx; it.y = p.y + drag.dy; drag.moved = true;
        const g = svg.querySelector(`.sp-it[data-i="${drag.i}"]`);
        if (g) g.setAttribute('transform', `translate(${it.x},${it.y})`);
      } else {
        const a = data.arrows[drag.i];
        a['x' + drag.end] = p.x; a['y' + drag.end] = p.y; drag.moved = true;
        const l = svg.querySelectorAll('.sp-arrows line')[drag.i];
        if (l) { l.setAttribute('x' + drag.end, p.x); l.setAttribute('y' + drag.end, p.y); }
      }
    });
    window.addEventListener('pointerup', () => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.fresh) {
        const a = data.arrows[d.i];
        if (Math.hypot(a.x2 - a.x1, a.y2 - a.y1) < 25) { data.arrows.splice(d.i, 1); sel = null; }
        setTool(null);
      }
      if (d.moved || d.fresh) changed();
    });

    // แผงคุณสมบัติของชิ้นที่เลือก
    function panel() {
      const box = o.panel;
      if (!box) return;
      box.innerHTML = '';
      if (!sel) { box.innerHTML = '<p class="small muted">คลิกตัวผู้เล่น คู่แข่ง หรือลูกศรเพื่อแก้ ลากเพื่อย้าย เลือกเครื่องมือด้านบนแล้วคลิกบนสนามเพื่อเพิ่ม</p>'; return; }
      if (sel.t === 'ar') {
        const a = data.arrows[sel.i];
        box.innerHTML = `<div class="row"><b>ลูกศร</b><select data-f="s">
          <option value="run">วิ่ง (เส้นประ)</option><option value="pass">ส่งบอล (เหลือง)</option><option value="both">คุมสองทาง</option></select>
          <span class="sp"></span><button type="button" class="btn sm" data-x="del">ลบ</button></div>
          <p class="small muted">ลากจุดสีขาวที่ปลายเพื่อปรับทิศ</p>`;
        box.querySelector('[data-f=s]').value = a.s;
        box.querySelector('[data-f=s]').onchange = e => { a.s = e.target.value; changed(); };
        box.querySelector('[data-x=del]').onclick = () => { data.arrows.splice(sel.i, 1); sel = null; changed(); };
        return;
      }
      const it = data.items[sel.i];
      const kindTH = {us: 'ผู้เล่นเรา', gk: 'ผู้รักษาประตู', opp: 'คู่แข่ง', ball: 'ลูกบอล'}[it.k];
      let h = `<div class="row"><b>${kindTH}</b><span class="sp"></span>`;
      if (it.k !== 'ball') h += `<select data-f="k"><option value="us">ผู้เล่นเรา</option><option value="gk">ผู้รักษาประตู</option><option value="opp">คู่แข่ง (เหลือง)</option></select>`;
      h += `<button type="button" class="btn sm" data-x="dup">ทำซ้ำ</button><button type="button" class="btn sm" data-x="del">ลบ</button></div>`;
      if (it.k !== 'ball') h += `<button type="button" class="btn sm ${swap === sel.i ? 'on' : ''}" data-x="swap" style="margin-top:8px;width:100%">⇄ ${swap === sel.i ? 'คลิกอีกคนบนสนามเพื่อสลับ… (กดอีกครั้งเพื่อยกเลิก)' : 'สลับตำแหน่งกับคนอื่น'}</button>`;
      if (it.k === 'us' || it.k === 'gk') {
        h += `<label class="f">นักเตะ<select data-f="pid"><option value="">ว่าง</option>${o.playerOptions || ''}</select></label>`;
      }
      if (it.k !== 'ball') {
        h += `<div class="fields"><label class="f">ข้อความบนตัว<input data-f="lab" maxlength="12" placeholder="${it.k === 'opp' ? 'ว่างได้' : 'ว่าง = ใช้ชื่อนักเตะ'}"></label>
          <label class="f">ป้ายแดง<input data-f="tag" list="sptags" maxlength="14" placeholder="Block / Zonal"></label></div>
          <label class="row small"><input type="checkbox" data-f="ghost"> ตำแหน่งสำรอง (โปร่งใส)</label>`;
      }
      box.innerHTML = h;
      const f = n => box.querySelector(`[data-f=${n}]`);
      if (f('k')) { f('k').value = it.k; f('k').onchange = e => { it.k = e.target.value; if (it.k === 'opp') delete it.pid; changed(); }; }
      if (f('pid')) { f('pid').value = it.pid != null ? String(it.pid) : ''; f('pid').onchange = e => {
        if (e.target.value) { it.pid = +e.target.value; if (it.lab && !isPos(it.lab)) delete it.lab; }   // เลือกคนใหม่แล้ว ชื่อที่พิมพ์ค้างไว้ต้องไม่บัง
        else delete it.pid;
        changed();
      }; }
      if (f('lab')) { f('lab').value = it.lab || ''; f('lab').oninput = e => { it.lab = e.target.value.trim(); if (!it.lab) delete it.lab; typed(); }; }
      if (f('tag')) { f('tag').value = it.tag || ''; f('tag').oninput = e => { it.tag = e.target.value.trim(); if (!it.tag) delete it.tag; typed(); }; }
      if (f('ghost')) { f('ghost').checked = !!it.ghost; f('ghost').onchange = e => { if (e.target.checked) it.ghost = true; else delete it.ghost; changed(); }; }
      if (box.querySelector('[data-x=swap]')) box.querySelector('[data-x=swap]').onclick = () => {
        swap = swap === sel.i ? null : sel.i; host.classList.toggle('swapping', swap != null); panel();
      };
      box.querySelector('[data-x=del]').onclick = () => { data.items.splice(sel.i, 1); sel = null; changed(); };
      box.querySelector('[data-x=dup]').onclick = () => {
        const c = Object.assign({}, it, {x: Math.min(W, it.x + 70), y: it.y}); delete c.pid;
        data.items.push(c); sel = {t: 'it', i: data.items.length - 1}; changed();
      };
    }
    function setTool(t) {
      tool = t;
      (o.toolbar ? o.toolbar.querySelectorAll('[data-tool]') : []).forEach(b => b.classList.toggle('on', b.dataset.tool === t));
      host.classList.toggle('adding', !!t);
    }
    if (o.toolbar) o.toolbar.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(tool === b.dataset.tool ? null : b.dataset.tool)));
    ui.title = o.titleInput; ui.box = o.boxInput;
    document.addEventListener('keydown', ev => {
      if (!sel || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (ev.key === 'Delete' || ev.key === 'Backspace') {
        (sel.t === 'it' ? data.items : data.arrows).splice(sel.i, 1); sel = null; changed(); ev.preventDefault();
      }
      if (ev.key === 'Escape') { sel = null; swap = null; host.classList.remove('swapping'); setTool(null); draw(); }
    });
    draw();
    return {redraw: draw, changed};
  }

  window.SP = {render, editor};
})();
