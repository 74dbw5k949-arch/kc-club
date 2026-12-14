/* ตัวแก้ภาพสนามในเกมโมเดล
   วาดแบบเดียวกับ build.py ของหนังสือ (พิกัดกว้าง 0..680 ยาว -525..525 ประตูคู่แข่งอยู่บน)
   แก้เสร็จส่งข้อมูลภาพกลับไปให้เซิร์ฟเวอร์วาดใหม่ด้วยตัววาดของหนังสือ */
(function () {
  const C = {US: '#f5b81c', US_TXT: '#0d1430', OPP: '#c3cadf', BG: '#16296e', LINE: '#5b6db0', ACC2: '#7fa6ff', RED: '#e0645c'};
  const WIN = {build: [-200, 725], mid: [-380, 725], attack: [-545, 725], box: [-545, 400], low: [-40, 580]};
  const WIN_NAMES = [['build', 'แดนล่าง'], ['mid', 'แดนกลาง'], ['attack', 'แดนบน'], ['box', 'หน้ากรอบ'], ['low', 'แดนเรา']];
  const KINDS = [['p', 'ส่งบอล'], ['d', 'พาบอล'], ['r', 'วิ่ง'], ['o', 'คู่แข่งขยับ']];
  const ex = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  function markings() {
    let s = `<g fill="none" stroke="${C.LINE}" stroke-width="3" pointer-events="none"><rect x="0" y="-525" width="680" height="1050"/>
      <line x1="0" y1="0" x2="680" y2="0"/><circle cx="340" cy="0" r="91.5"/>`;
    for (const sg of [1, -1]) {
      const by = sg === 1 ? 360 : -525, gy = sg === 1 ? 470 : -525, ay = 360 * sg;
      s += `<rect x="138.5" y="${by}" width="403" height="165"/><rect x="248.5" y="${gy}" width="183" height="55"/>
        <path d="M266.9 ${ay}A91.5 91.5 0 0 ${sg === 1 ? 1 : 0} 413.1 ${ay}"/>
        <rect x="303" y="${sg === 1 ? 525 : -541}" width="74" height="16"/><circle cx="340" cy="${415 * sg}" r="4" fill="${C.LINE}" stroke="none"/>`;
    }
    return s + `<circle cx="340" cy="0" r="4" fill="${C.LINE}" stroke="none"/></g>`;
  }
  const pt = (p, P) => typeof p === 'string' ? (P[p] ? [P[p][1], P[p][2], true] : [0, 0, true]) : [p[0], p[1], false];

  // วาดภาพ sel = สิ่งที่เลือกอยู่ (ไว้วาดกรอบเน้น)
  function render(d, sel) {
    const [top, wh] = WIN[d.window] || WIN.build, P = d.players || {};
    const on = k => sel === k;
    const o = [`<svg viewBox="-20 ${top - 20} 720 ${wh + 40}" xmlns="http://www.w3.org/2000/svg" font-family="Avenir Next, sans-serif">
      <defs>${[['aw', '#fff'], ['ab', C.ACC2], ['ag', '#d6dae0']].map(([i, c]) => `<marker id="e${i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}</defs>
      <rect x="-20" y="${top - 20}" width="720" height="${wh + 40}" fill="${C.BG}" data-h="bg"/>`, markings()];
    (d.tri || []).forEach((t, i) => o.push(`<polygon points="${t.map(k => pt(k, P).slice(0, 2).join(',')).join(' ')}" fill="${C.US}" fill-opacity=".13" stroke="${on('tri:' + i) ? '#fff' : C.US}" stroke-opacity=".7" stroke-width="${on('tri:' + i) ? 5 : 2.5}" data-h="tri:${i}"/>`));
    (d.net || []).forEach(([k, a, b], i) => { const A = pt(a, P), B = pt(b, P);
      o.push(`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${k === '1' ? '#fff' : C.ACC2}" stroke-opacity=".8" stroke-width="${on('net:' + i) ? 7 : 3}" ${k === '2' ? 'stroke-dasharray="10 8"' : ''}/>
        <line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="transparent" stroke-width="22" data-h="net:${i}"/>`); });
    o.push('<g data-l="lines">');
    (d.lines || []).forEach((l, i) => o.push(`<line x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}" stroke="${C.ACC2}" stroke-width="${on('lines:' + i) ? 7 : 3}" stroke-dasharray="10 8"/>
        <line x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}" stroke="transparent" stroke-width="22" data-h="lines:${i}"/>`));
    o.push('</g><g data-l="rings">');
    (d.rings || []).forEach((r, i) => { const c = r[3] ? C.ACC2 : C.RED;
      o.push(`<circle cx="${r[0]}" cy="${r[1]}" r="${r[2]}" fill="${c}" fill-opacity=".10" stroke="${c}" stroke-width="${on('rings:' + i) ? 6 : 3}" data-h="rings:${i}"/>`); });
    o.push('</g>');
    (d.zone || []).forEach((z, i) => o.push(`<polygon points="${z.map(q => q.join(',')).join(' ')}" fill="${C.US}" fill-opacity=".12" stroke="${on('zone:' + i) ? '#fff' : C.ACC2}" stroke-opacity=".8" stroke-width="${on('zone:' + i) ? 5 : 2.5}" stroke-dasharray="10 8" data-h="zone:${i}"/>`));
    (d.opp || []).forEach((p, i) => o.push(`<g data-h="opp:${i}" class="gx-tok"><circle cx="${p[0]}" cy="${p[1]}" r="${p.length > 2 ? 21 : 17}" fill="${C.OPP}" ${on('opp:' + i) ? 'stroke="#fff" stroke-width="5"' : ''}/>
        ${p.length > 2 ? `<text x="${p[0]}" y="${p[1] + 5}" font-size="13" font-weight="700" fill="#24272c" text-anchor="middle">${ex(p[2])}</text>` : ''}</g>`));
    o.push('<g data-l="cut">');
    (d.cut || []).forEach(([a, b], i) => { const A = pt(a, P), B = pt(b, P), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
      ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      o.push(`<line x1="${A[0] + ux * 24}" y1="${A[1] + uy * 24}" x2="${B[0] - ux * 24}" y2="${B[1] - uy * 24}" stroke="${C.OPP}" stroke-opacity=".75" stroke-width="${on('cut:' + i) ? 6 : 2.5}" stroke-dasharray="6 7"/>
        <g stroke="${C.RED}" stroke-width="6" stroke-linecap="round"><line x1="${mx - 11}" y1="${my - 11}" x2="${mx + 11}" y2="${my + 11}"/><line x1="${mx - 11}" y1="${my + 11}" x2="${mx + 11}" y2="${my - 11}"/></g>
        <line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="transparent" stroke-width="22" data-h="cut:${i}"/>`); });
    o.push('</g>');
    const badges = [];
    (d.arrows || []).forEach((ar, i) => {
      const [k, a, b] = ar, n = ar[3], side = ar[4] || 1, A = pt(a, P), B = pt(b, P);
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
      let s0 = A[2] ? 28 : 0, s1 = B[2] ? 30 : 4;
      if (k === 'op') { s0 = 26; s1 = 28; }
      const x1 = A[0] + ux * s0, y1 = A[1] + uy * s0, x2 = B[0] - ux * s1, y2 = B[1] - uy * s1;
      const st = k === 'p' ? `stroke="#fff" stroke-width="3.5" marker-end="url(#eaw)"` : k === 'd' ? `stroke="${C.ACC2}" stroke-width="3.5" stroke-dasharray="9 7" marker-end="url(#eab)"`
        : k === 'r' ? `stroke="#d6dae0" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round" marker-end="url(#eag)"` : `stroke="${C.OPP}" stroke-width="3.5" marker-end="url(#eag)"`;
      if (on('arrows:' + i)) o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-opacity=".5" stroke-width="12" stroke-linecap="round"/>`);
      o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${st}/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="24" data-h="arrows:${i}"/>`);
      if (n) { const mx = (x1 + x2) / 2 - uy * 26 * side, my = (y1 + y2) / 2 + ux * 26 * side;
        badges.push(`<circle cx="${mx}" cy="${my}" r="18" fill="#24272c" stroke="${C.ACC2}" stroke-width="3" pointer-events="none"/><text x="${mx}" y="${my + 7}" font-size="20" fill="${C.ACC2}" text-anchor="middle" pointer-events="none">${n}</text>`); }
    });
    o.push('<g font-weight="700" text-anchor="middle">');
    const hl = new Set(d.hl || []);
    Object.entries(P).forEach(([k, [lab, x, y]]) => {
      const fs = lab.length >= 3 ? 13 : 18;
      o.push(`<g data-h="pl:${ex(k)}" class="gx-tok"><circle cx="${x}" cy="${y}" r="24" fill="${C.US}" ${on('pl:' + k) ? 'stroke="#fff" stroke-width="6"' : hl.has(k) ? `stroke="${C.ACC2}" stroke-width="5"` : 'stroke="#24272c" stroke-width="3"'}/>
        <text x="${x}" y="${y + (fs === 13 ? 5 : 6)}" font-size="${fs}" fill="${C.US_TXT}">${ex(lab)}</text></g>`);
    });
    if (d.ball != null) {
      const bk = d.ball;
      let x, y, off = [0, 0];
      if (typeof bk === 'string') {
        [x, y] = pt(bk, P); let t = [340, -525];
        for (const ar of d.arrows || []) if ((ar[0] === 'p' || ar[0] === 'd') && ar[1] === bk) { t = pt(ar[2], P); break; }
        const L = Math.hypot(t[0] - x, t[1] - y) || 1; off = [(t[0] - x) / L * 31, (t[1] - y) / L * 31];
      } else [x, y] = bk;
      o.push(`<circle cx="${x + off[0]}" cy="${y + off[1]}" r="9" fill="#fff" stroke="${on('ball') ? C.US : '#24272c'}" stroke-width="${on('ball') ? 4 : 2}" data-h="ball"/>`);
    }
    o.push('<g data-l="labels">');
    (d.labels || []).forEach(([x, y, t], i) => o.push(`<text x="${x}" y="${y}" font-size="26" font-weight="800" fill="${C.ACC2}" text-anchor="middle" data-h="labels:${i}" ${on('labels:' + i) ? 'text-decoration="underline"' : ''}>${ex(t)}</text>`));
    o.push('</g>' + badges.join(''));
    // จุดจับปลายลูกศรที่เลือก
    if (sel && sel.startsWith('arrows:')) {
      const ar = d.arrows[+sel.split(':')[1]];
      if (ar) [1, 2].forEach(j => { const q = pt(ar[j], P); o.push(`<circle cx="${q[0]}" cy="${q[1]}" r="11" fill="#fff" stroke="${C.US}" stroke-width="4" data-h="end:${j}" class="gx-h"/>`); });
    }
    return o.join('') + '</g></svg>';
  }

  // ── ตัวแก้ ──
  const TOOLS = [['move', 'ย้าย / เลือก'], ['p', 'ส่งบอล'], ['d', 'พาบอล'], ['r', 'วิ่ง'], ['o', 'คู่แข่งขยับ'],
    ['opp', 'เพิ่มคู่แข่ง'], ['us', 'เพิ่มผู้เล่นเรา'], ['ball', 'วางบอล'], ['hl', 'วงเน้นผู้เล่น'], ['text', 'ข้อความ']];

  function open(d0, title, onSave) {
    const d = JSON.parse(JSON.stringify(d0));
    ['opp', 'arrows', 'hl', 'tri', 'net', 'rings', 'labels', 'lines', 'zone', 'cut'].forEach(k => { d[k] = d[k] || []; });
    d.players = d.players || {};
    let tool = 'move', sel = null, drag = null, undo = [];
    const ov = document.createElement('div');
    ov.className = 'gx-ov';
    ov.innerHTML = `<div class="gx card">
      <div class="gx-top"><b>แก้รูป</b><span class="muted small">${title || ''}</span><span class="sp"></span>
        <button class="btn sm" data-a="cancel">ยกเลิก</button><button class="btn sm pri" data-a="save">บันทึกรูป</button></div>
      <div class="gx-tools">${TOOLS.map(([k, t]) => `<button class="btn sm" data-t="${k}">${t}</button>`).join('')}</div>
      <div class="gx-tools">
        <label class="small">ช่วงสนาม <select data-a="win">${WIN_NAMES.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
        <label class="small">ข้อความ / ชื่อบนตัว <input data-a="txt" maxlength="20" size="10" placeholder="เช่น CM"></label>
        <label class="small">เลขบนลูกศร <input data-a="num" type="number" min="0" max="9" style="width:52px"></label>
        <button class="btn sm" data-a="del">ลบที่เลือก</button><button class="btn sm" data-a="undo">ย้อนกลับ</button>
      </div>
      <div class="gx-stage"></div>
      <p class="small muted gx-tip"></p></div>`;
    document.body.appendChild(ov);
    const $ = s => ov.querySelector(s), stage = $('.gx-stage');
    $('[data-a=win]').value = d.window || 'build';
    const snap = () => { undo.push(JSON.stringify(d)); if (undo.length > 60) undo.shift(); };
    const TIP = {move: 'ลากผู้เล่น คู่แข่ง บอล ข้อความ หรือปลายลูกศรเพื่อย้าย คลิกเพื่อเลือก แล้วกดลบที่เลือก (Delete)',
      p: 'ลากจากจุดเริ่มไปจุดจบ ถ้าเริ่มหรือจบบนตัวผู้เล่น ลูกศรจะติดกับตัวนั้น', opp: 'คลิกตรงไหนก็วางคู่แข่งตรงนั้น ใส่ชื่อในช่องข้อความได้',
      us: 'คลิกเพื่อวางผู้เล่นเรา ชื่อบนตัวเอาจากช่องข้อความ', ball: 'คลิกที่ผู้เล่นให้บอลอยู่กับคนนั้น หรือคลิกที่ว่างวางบอลลอย',
      hl: 'คลิกผู้เล่นเพื่อใส่หรือเอาวงสีฟ้าออก', text: 'พิมพ์ในช่องข้อความก่อน แล้วคลิกตรงที่จะวาง'};
    function draw() {
      stage.innerHTML = render(d, sel);
      ov.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool));
      $('.gx-tip').textContent = TIP[tool] || TIP.p;
      $('[data-a=undo]').disabled = !undo.length;
      $('[data-a=del]').disabled = !sel;
      stage.querySelector('svg').style.cursor = tool === 'move' ? 'default' : 'crosshair';
    }
    function selInfo() {
      // ใส่ค่าของสิ่งที่เลือกลงช่องข้อความและเลข
      const [t, i] = (sel || '').split(':');
      const txt = $('[data-a=txt]'), num = $('[data-a=num]');
      if (t === 'pl') txt.value = d.players[sel.slice(3)][0];
      else if (t === 'opp') txt.value = d.opp[i][2] || '';
      else if (t === 'labels') txt.value = d.labels[i][2];
      if (t === 'arrows') num.value = d.arrows[i][3] || '';
    }
    const svgPt = ev => { const s = stage.querySelector('svg'), p = s.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
      const q = p.matrixTransform(s.getScreenCTM().inverse()); return [Math.round(q.x), Math.round(q.y)]; };
    const nearPlayer = ([x, y]) => { let best = null, bd = 34;
      for (const [k, v] of Object.entries(d.players)) { const dd = Math.hypot(v[1] - x, v[2] - y); if (dd < bd) { bd = dd; best = k; } } return best; };
    const hitOf = ev => { const e = ev.target.closest('[data-h]'); return e ? e.dataset.h : 'bg'; };

    function removeSel() {
      if (!sel) return;
      snap();
      const [t, i] = sel.split(':');
      if (t === 'pl') {
        const k = sel.slice(3), uses = p => p === k;
        delete d.players[k];
        d.arrows = d.arrows.filter(a => !uses(a[1]) && !uses(a[2]));
        d.net = d.net.filter(a => !uses(a[1]) && !uses(a[2])); d.cut = d.cut.filter(a => !uses(a[0]) && !uses(a[1]));
        d.tri = d.tri.filter(t => !t.includes(k)); d.hl = d.hl.filter(x => x !== k);
        if (d.ball === k) d.ball = null;
      } else if (t === 'ball') d.ball = null;
      else if (d[t]) d[t].splice(+i, 1);
      sel = null; draw();
    }

    stage.onpointerdown = ev => {
      const p = svgPt(ev), h = hitOf(ev);
      if (tool === 'move') {
        if (h.startsWith('end:')) { snap(); drag = {kind: 'end', j: +h.split(':')[1], i: +sel.split(':')[1]}; }
        else if (h === 'bg') { sel = null; draw(); selInfo(); return; }
        else {
          sel = h; selInfo(); snap();
          const [t] = h.split(':');
          if (t === 'pl' || t === 'opp' || t === 'labels' || t === 'rings' || (t === 'ball' && typeof d.ball !== 'string')) drag = {kind: 'move', h, last: p};
          else if (t === 'zone' || t === 'lines') drag = {kind: 'move', h, last: p};
          else undo.pop();
          draw();
        }
        stage.setPointerCapture(ev.pointerId);
        return;
      }
      if ('pdro'.includes(tool) && tool.length === 1) {
        snap();
        const k = nearPlayer(p);
        d.arrows.push([tool, k || p, p, +$('[data-a=num]').value || null, 1]);
        drag = {kind: 'new', i: d.arrows.length - 1};
        stage.setPointerCapture(ev.pointerId);
        return;
      }
      snap();
      const lab = $('[data-a=txt]').value.trim();
      if (tool === 'opp') { d.opp.push(lab ? [p[0], p[1], lab.slice(0, 4)] : p); sel = 'opp:' + (d.opp.length - 1); }
      else if (tool === 'us') {
        let n = 1; while (d.players['u' + n]) n++;
        d.players['u' + n] = [(lab || '?').slice(0, 6), p[0], p[1]]; sel = 'pl:u' + n;
      } else if (tool === 'ball') d.ball = nearPlayer(p) || p;
      else if (tool === 'hl') {
        const k = nearPlayer(p); if (!k) { undo.pop(); return; }
        d.hl = d.hl.includes(k) ? d.hl.filter(x => x !== k) : d.hl.concat([k]);
      } else if (tool === 'text') {
        if (!lab) { undo.pop(); $('[data-a=txt]').focus(); return; }
        d.labels.push([p[0], p[1], lab]); sel = 'labels:' + (d.labels.length - 1);
      }
      draw();
    };
    stage.onpointermove = ev => {
      if (!drag) return;
      const p = svgPt(ev);
      if (drag.kind === 'new') d.arrows[drag.i][2] = p;
      else if (drag.kind === 'end') d.arrows[drag.i][drag.j] = p;
      else {
        const dx = p[0] - drag.last[0], dy = p[1] - drag.last[1]; drag.last = p;
        const [t, i] = drag.h.split(':');
        if (t === 'pl') { const v = d.players[drag.h.slice(3)]; v[1] += dx; v[2] += dy; }
        else if (t === 'ball') { d.ball = [d.ball[0] + dx, d.ball[1] + dy]; }
        else if (t === 'zone') d.zone[i] = d.zone[i].map(([x, y]) => [x + dx, y + dy]);
        else if (t === 'lines') { const l = d.lines[i]; l[0] += dx; l[1] += dy; l[2] += dx; l[3] += dy; }
        else { const v = d[t][i]; v[0] += dx; v[1] += dy; }
      }
      draw();
    };
    stage.onpointerup = ev => {
      if (!drag) return;
      const p = svgPt(ev);
      if (drag.kind === 'new' || drag.kind === 'end') {
        const i = drag.i, j = drag.kind === 'new' ? 2 : drag.j, ar = d.arrows[i];
        ar[j] = nearPlayer(p) || p;
        const A = pt(ar[1], d.players), B = pt(ar[2], d.players);
        if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 15) { d.arrows.splice(i, 1); undo.pop(); sel = null; }
        else sel = 'arrows:' + i;
      }
      drag = null; draw(); selInfo();
    };
    ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tool = b.dataset.t; draw(); });
    $('[data-a=win]').onchange = e => { snap(); d.window = e.target.value; draw(); };
    $('[data-a=txt]').oninput = e => {
      const v = e.target.value, [t, i] = (sel || '').split(':');
      if (t === 'pl' && v.trim()) d.players[sel.slice(3)][0] = v.trim().slice(0, 6);
      else if (t === 'opp') { const o = d.opp[i]; if (v.trim()) o[2] = v.trim().slice(0, 4); else o.length = 2; }
      else if (t === 'labels' && v.trim()) d.labels[i][2] = v;
      else return;
      draw();
    };
    $('[data-a=num]').oninput = e => { const [t, i] = (sel || '').split(':'); if (t === 'arrows') { d.arrows[i][3] = +e.target.value || null; draw(); } };
    $('[data-a=del]').onclick = removeSel;
    $('[data-a=undo]').onclick = () => { if (undo.length) { Object.assign(d, JSON.parse(undo.pop())); sel = null; draw(); } };
    const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
    const key = ev => {
      if (ev.target.matches('input, select')) return;
      if (ev.key === 'Escape') close();
      else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); removeSel(); }
      else if ((ev.metaKey || ev.ctrlKey) && ev.key === 'z') { ev.preventDefault(); $('[data-a=undo]').click(); }
    };
    document.addEventListener('keydown', key);
    $('[data-a=cancel]').onclick = close;
    $('[data-a=save]').onclick = async () => {
      const b = $('[data-a=save]'); b.disabled = true;
      try { await onSave(d); close(); } catch (e) { b.disabled = false; $('.gx-tip').textContent = e.message; }
    };
    draw();
  }

  window.GMEDIT = {open, render};
})();
