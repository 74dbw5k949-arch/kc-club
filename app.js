/* KC Club ทีมแมเนเจอร์ หน้าเว็บหน้าเดียว เปลี่ยนหน้าด้วย #/... */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const app = $('#app');
  const POS = ['GK', 'LCB', 'CB', 'RCB', 'LW', 'CDM', 'CM', 'RW', 'CAM', 'ST'];
  // ฉบับดูอย่างเดียวบน GitHub Pages (สร้างโดย publish.py) ตั้ง window.KC_SITE ไว้ในหน้าเว็บ อ่านจากไฟล์แทนเซิร์ฟเวอร์
  const RO = window.KC_SITE;
  const LOGO = RO ? 'kc-logo.png' : '/static/kc-logo.png', TELLOGO = '/static/tel-logo.png';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  const files = {};
  const getFile = n => files[n] = files[n] || fetch(`data/${n}.json?v=${RO.v}`).then(r => { if (!r.ok) throw new Error('โหลดข้อมูลไม่ได้ ลองรีเฟรชหน้า'); return r.json(); })
    .catch(e => { delete files[n]; throw e; });
  async function readApi(path) {
    const [p, q] = path.split('?'), [head, ...rest] = p.split('/'), arg = decodeURIComponent(rest.join('/'));
    if (head === 'gamemodel') return getFile('model-' + (new URLSearchParams(q).get('m') || 'attack'));
    const d = (await getFile('base'))[head], v = arg ? (d || {})[arg] : d;
    if (v === undefined) throw new Error('ไม่มีข้อมูลนี้บนเว็บทีม');
    return JSON.parse(JSON.stringify(v));
  }

  async function api(path, opt) {
    if (RO) return readApi(path);
    opt = opt || {};
    if (opt.body && typeof opt.body !== 'string') {
      opt.body = JSON.stringify(opt.body);
      opt.headers = {'Content-Type': 'application/json'};
    }
    const r = await fetch('/api/' + path, opt);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.detail || 'เกิดข้อผิดพลาด');
    return d;
  }
  function toast(s) {
    const t = $('#toast');
    t.textContent = s; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function err(e) { toast(e.message || String(e)); }
  function today() {
    const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function addDays(ds, n) {
    const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  // คืนแข่ง: นัดหลังเที่ยงคืนนับเป็นคืนก่อนหน้า
  const nightOf = t => { const d = new Date((t - 6 * 3600) * 1000); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const thDate = ds => new Date(ds + 'T12:00:00').toLocaleDateString('th-TH', {weekday: 'short', day: 'numeric', month: 'short'});
  const when = t => t ? new Date(t * 1000).toLocaleString('th-TH', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  // การลา: วันเริ่มถึงวันสุดท้ายนับรวมทั้งสองวัน
  const leaveOn = (lv, pid, ds) => lv.find(l => l.player_id === pid && l.start <= ds && l.end >= ds);
  const getLeaves = () => api('leaves').catch(() => []);
  const compLabel = c => c ? (c.league && !c.league.includes(c.name) ? c.league + ' ' + c.name : (c.league || c.name)) : '';

  let comps = null;
  async function getComps() { if (!comps) comps = await api('comps'); return comps; }

  // ── หน้า ────────────────────────────────────────────────────────────
  const board = () => BOARD.page(app, RO ? {api, toast} : {api, toast, toPlan: st => sendPlan({kind: 'board', title: 'กระดาน', board: st})});
  const model = k => MODEL.page(app, {api, toast}, k);
  const routes = RO ? {home, roster, lineup: lineupView, leave, setpieces, setpiece: setpieceView, board, model, standings, stats, analysis} : {home, roster, lineup, leave, plan, setpieces, setpiece, board, model, standings, stats, rival, scout, settings, analysis, post, ranks};
  // เมนูหลักมีแค่ 4 หมวด หน้าที่เหลืออยู่ในเมนูย่อยของหมวดนั้น
  const GROUPS = {
    home: [['lineup', 'ไลน์อัพ'], ['plan', 'เกมแพลน'], ['roster', 'รายชื่อนักเตะ'], ['leave', 'การลา'], ['standings', 'ตารางคะแนน'], ['post', 'กราฟิกลงเพจ'], ['ranks', 'อันดับนักเตะ']],
    board: [['board', 'กระดาน'], ['setpieces', 'เซ็ตพีซ']],
    // สถิติกับวิเคราะห์รวมเป็นแถบเดียวในหน้า (statTabs) จึงไม่มีเมนูย่อย ส่วนสเกาต์กับคู่แข่งแยกเป็นเมนูหลักของตัวเอง
    stats: [['stats', 'สถิติ'], ['analysis', 'วิเคราะห์']],
    scout: [['scout', 'สเกาต์'], ['rival', 'คู่แข่ง']],
  };
  const NOSUB = ['stats'];
  function menu(name) {
    const page = name === 'setpiece' ? 'setpieces' : name;
    const g = Object.keys(GROUPS).find(k => GROUPS[k].some(x => x[0] === page)) || page;
    $$('header nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === g));
    const items = NOSUB.includes(g) ? [] : (GROUPS[g] || []).filter(x => routes[x[0]]);
    $('#sub').innerHTML = items.length > 1 ? items.map(([k, l]) => `<a href="#/${k}" class="${k === page ? 'on' : ''}">${l}</a>`).join('') : '';
  }
  async function route() {
    document.body.classList.remove('presenting');
    const [name, ...args] = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
    menu(routes[name] ? name : 'home');
    const nav = $('header nav'), on = $('header nav a.on');
    if (RO && on) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
    app.ondragover = app.ondragleave = app.ondrop = null;   // หน้าเกมแพลนรับรูปที่ลากมาวาง หน้าอื่นไม่รับ
    app.innerHTML = '<p class="muted">กำลังโหลด...</p>';
    try { await (routes[name] || routes.home)(...args.map(decodeURIComponent)); }
    catch (e) { app.innerHTML = `<div class="msg err">${esc(e.message)}</div>`; }
  }
  window.addEventListener('hashchange', route);

  // ── หน้าแรก ─────────────────────────────────────────────────────────
  const teamLogo = u => !u ? '' : `<img src="${esc(RO ? u : '/api/img?u=' + encodeURIComponent(u))}" alt="">`;
  const sheetMatches = d => {
    const m = d.match || {mode: 'auto'};
    return m.mode === 'none' ? [] : m.mode === 'manual' ? ((m.time || m.opp || m.comp) ? [m] : []) : d.auto;
  };
  // กล่องแจ้งเตือนหน้าแรก: ใครลาอยู่ ลาถึงวันไหน และใครจะลาในเจ็ดวันข้างหน้า
  function leaveBox(lv, now) {
    const cur = lv.filter(l => l.start <= now && l.end >= now).sort((a, b) => a.end < b.end ? -1 : 1);
    const soon = lv.filter(l => l.start > now && dayDiff(now, l.start) <= 7).sort((a, b) => a.start < b.start ? -1 : 1);
    if (!cur.length && !soon.length) return '';
    const left = l => l.end === now ? '<b class="h">วันนี้วันสุดท้าย</b>' : `เหลือ ${dayDiff(now, l.end) + 1} วัน กลับมา ${thDate(addDays(l.end, 1))}`;
    return `<a class="leavebox" href="#/leave">
      ${cur.length ? `<div><b class="h">ลาอยู่ ${cur.length} คน</b>${cur.map(l => `<span class="lv"><b>${esc(l.name)}</b> ลาถึง <b>${thDate(l.end)}</b> <span class="muted">${left(l)}</span></span>`).join('')}</div>` : ''}
      ${soon.length ? `<div><b class="h">จะลาเร็ว ๆ นี้</b>${soon.map(l => `<span class="lv"><b>${esc(l.name)}</b> ${thDate(l.start)}${l.end !== l.start ? ' ถึง ' + thDate(l.end) : ''}</span>`).join('')}</div>` : ''}
    </a>`;
  }

  // ── การลา ───────────────────────────────────────────────────────────
  async function leave() {
    const [ps, lv] = await Promise.all([api('players'), getLeaves()]), now = today();
    const cur = lv.filter(l => l.end >= now).sort((a, b) => a.start < b.start ? -1 : 1), old = lv.filter(l => l.end < now).slice(0, 15);
    const span = l => l.start === l.end ? thDate(l.start) : `${thDate(l.start)} ถึง ${thDate(l.end)}`;
    const state = l => l.start > now ? `<span class="tag">อีก ${dayDiff(now, l.start)} วันเริ่มลา</span>` :
      l.end === now ? '<span class="tag main">วันนี้วันสุดท้าย</span>' : `<span class="tag main">ลาอยู่ เหลือ ${dayDiff(now, l.end) + 1} วัน</span>`;
    const row = (l, live) => `<tr><td><b>${esc(l.name)}</b>${!RO && l.reason ? `<div class="small muted">${esc(l.reason)}</div>` : ''}</td>
      <td>${span(l)}</td><td>${live ? state(l) : `<span class="small muted">${dayDiff(l.start, l.end) + 1} วัน</span>`}</td>
      ${RO ? '' : `<td class="n"><button class="btn sm" data-edit="${l.id}">แก้ไข</button></td>`}</tr>`;
    app.innerHTML = `
      <div class="row"><h1>การลา</h1><span class="sp"></span>${RO ? '' : '<button class="btn pri" id="add">แจ้งลา</button>'}</div>
      <div class="${RO ? '' : 'grid2'}">
        <div>
          <div class="tablewrap"><table class="t">
            <thead><tr><th>ชื่อ</th><th>วันที่ลา</th><th>สถานะ</th>${RO ? '' : '<th></th>'}</tr></thead>
            <tbody>${cur.map(l => row(l, true)).join('') || `<tr><td colspan="4" class="muted">ตอนนี้ไม่มีใครลา</td></tr>`}</tbody>
          </table></div>
          ${old.length && !RO ? `<h2>ลาที่ผ่านมา</h2><div class="tablewrap"><table class="t"><tbody>${old.map(l => row(l, false)).join('')}</tbody></table></div>` : ''}
        </div>
        <form class="card" id="form" hidden></form>
      </div>`;
    if (RO) return;
    const form = $('#form');
    function open(l) {
      l = l || {player_id: '', start: now, end: now, reason: ''};
      form.hidden = false;
      form.innerHTML = `<b>${l.id ? 'แก้ไขการลา' : 'แจ้งลา'}</b>
        <label class="f">ใครลา<select name="player_id" required><option value="">เลือกนักเตะ</option>${ps.map(p => `<option value="${p.id}" ${p.id === l.player_id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <div class="fields"><label class="f">เริ่มลา<input type="date" name="start" required value="${l.start}"></label>
          <label class="f">ลาถึงวันที่<input type="date" name="end" required value="${l.end}"></label></div>
        <div class="row small" style="margin-top:6px">${[['1 วัน', 0], ['3 วัน', 2], ['1 สัปดาห์', 6], ['2 สัปดาห์', 13]].map(([t, n]) => `<button type="button" class="btn sm" data-n="${n}">${t}</button>`).join('')}</div>
        <label class="f">เหตุผล<input name="reason" maxlength="200" value="${esc(l.reason || '')}" placeholder="ไม่ใส่ก็ได้ เห็นเฉพาะในเครื่องนี้"></label>
        <p class="small muted" id="sum"></p>
        <div class="row" style="margin-top:10px"><button class="btn pri">บันทึก</button><button type="button" class="btn" id="cancel">ยกเลิก</button>
          <span class="sp"></span>${l.id ? '<button type="button" class="btn danger" id="del">ลบ</button>' : ''}</div>`;
      const sum = () => {
        const a = form.start.value, b = form.end.value;
        $('#sum').textContent = a && b ? (b < a ? 'วันสุดท้ายอยู่ก่อนวันเริ่มลา' : `ลา ${dayDiff(a, b) + 1} วัน กลับมาเล่นได้ ${thDate(addDays(b, 1))}`) : '';
      };
      form.start.onchange = () => { if (form.end.value < form.start.value) form.end.value = form.start.value; sum(); };
      form.end.onchange = sum;
      $$('[data-n]', form).forEach(b => b.onclick = () => { form.end.value = addDays(form.start.value || now, +b.dataset.n); sum(); });
      sum();
      $('#cancel').onclick = () => { form.hidden = true; };
      form.onsubmit = async ev => {
        ev.preventDefault();
        const body = {player_id: +form.player_id.value, start: form.start.value, end: form.end.value, reason: form.reason.value};
        try { await api(l.id ? 'leaves/' + l.id : 'leaves', {method: l.id ? 'PUT' : 'POST', body}); toast('บันทึกแล้ว'); leave(); } catch (e) { err(e); }
      };
      if (l.id) $('#del').onclick = async () => {
        if (!confirm(`ลบรายการลาของ ${l.name}?`)) return;
        try { await api('leaves/' + l.id, {method: 'DELETE'}); toast('ลบแล้ว'); leave(); } catch (e) { err(e); }
      };
    }
    $('#add').onclick = () => open();
    $$('[data-edit]').forEach(b => b.onclick = () => open(lv.find(l => l.id === +b.dataset.edit)));
  }

  // ── เกมแพลน ─────────────────────────────────────────────────────────
  // หน้าละหนึ่งอย่าง (กระดาน ไลน์อัพคู่แข่ง หรือใบเซ็ตพีซ) โน้ตอยู่ข้าง ๆ ดูเป็นสไลด์เต็มจอไว้แชร์หน้าจอได้
  // ส่งเข้ามาจากหน้าอื่น: เลือกเกมแพลนที่มีอยู่หรือสร้างใหม่
  async function sendPlan(item, opp) {
    const list = await api('plans').catch(e => { err(e); return null; });
    if (!list) return;
    const pre = list.find(p => opp && p.opp.toLowerCase() === opp.toLowerCase()) || list[0];
    const dlg = document.createElement('dialog');
    dlg.className = 'dlg';
    dlg.innerHTML = `<form method="dialog"><h2 style="margin:0 0 4px">ส่งเข้าเกมแพลน</h2>
      <label class="f">เกมแพลน<select name="pid">${list.map(p => `<option value="${p.id}" ${p === pre ? 'selected' : ''}>${esc(p.title)}${p.day ? ' ' + thDate(p.day) : ''} (${p.n} หน้า)</option>`).join('')}
        <option value="new" ${pre ? '' : 'selected'}>สร้างเกมแพลนใหม่</option></select></label>
      <div class="nw"><label class="f">ชื่อเกมแพลน<input name="ptitle" maxlength="80" value="${esc(opp ? 'พบ ' + opp : '')}" placeholder="เช่น พบ Chalarm eSports"></label>
        <div class="fields"><label class="f">วันแข่ง<input type="date" name="day" value="${today()}"></label>
          <label class="f">คู่แข่ง<input name="opp" maxlength="60" value="${esc(opp || '')}"></label></div></div>
      <label class="f">หัวข้อหน้านี้<input name="it" maxlength="80" value="${esc(item.title)}"></label>
      <div class="row" style="margin-top:16px"><button class="btn pri" value="ok">ส่ง</button><button class="btn" value="no" formnovalidate>ยกเลิก</button></div></form>`;
    document.body.appendChild(dlg);
    const f = dlg.querySelector('form'), nw = dlg.querySelector('.nw');
    const sync = () => { nw.hidden = f.pid.value !== 'new'; };
    f.pid.onchange = sync; sync();
    f.onsubmit = ev => { if (ev.submitter && ev.submitter.value === 'ok' && f.pid.value === 'new' && !f.ptitle.value.trim()) { ev.preventDefault(); f.ptitle.focus(); } };
    dlg.onclose = async () => {
      const ok = dlg.returnValue === 'ok';
      dlg.remove();
      if (!ok) return;
      const it = Object.assign({}, item, {title: f.it.value.trim() || item.title, note: ''});
      try {
        if (f.pid.value === 'new') {
          await api('plans', {method: 'POST', body: {title: f.ptitle.value.trim(), day: f.day.value, opp: f.opp.value.trim(), items: [it]}});
          toast(`สร้างเกมแพลน ${f.ptitle.value.trim()} แล้ว`);
        } else {
          await api(`plans/${f.pid.value}/items`, {method: 'POST', body: it});
          toast(`ส่งเข้า ${list.find(p => p.id === +f.pid.value).title} แล้ว`);
        }
      } catch (e) { err(e); }
    };
    window.addEventListener('hashchange', () => { if (dlg.open) dlg.close('no'); }, {once: true});
    dlg.showModal();
  }

  // บันทึกทั้งเกมแพลนหลังหยุดแก้ครู่หนึ่ง
  function planSaver(p, show) {
    let tm = null;
    return () => {
      show('กำลังบันทึก...');
      clearTimeout(tm);
      tm = setTimeout(async () => {
        try { await api('plans/' + p.id, {method: 'PUT', body: p}); show('บันทึกแล้ว'); } catch (e) { show('บันทึกไม่สำเร็จ'); err(e); }
      }, 600);
    };
  }

  async function planList() {
    const list = await api('plans');
    app.innerHTML = `<div class="row"><h1>เกมแพลน</h1><span class="sp"></span><button class="btn pri" id="new">เกมแพลนใหม่</button></div>
      <p class="small muted">ส่งหน้าเข้ามาได้จากกระดาน ไลน์อัพในหน้าคู่แข่ง และใบเซ็ตพีซ ด้วยปุ่ม "ส่งเข้าเกมแพลน"</p>
      <form class="card" id="nf" hidden><div class="fields"><label class="f">ชื่อเกมแพลน<input name="ptitle" maxlength="80" required placeholder="เช่น พบ Chalarm eSports"></label>
        <label class="f">วันแข่ง<input type="date" name="day" value="${today()}"></label><label class="f">คู่แข่ง<input name="opp" maxlength="60"></label></div>
        <div class="row" style="margin-top:12px"><button class="btn pri">สร้าง</button><button type="button" class="btn" id="nc">ยกเลิก</button></div></form>
      <div class="plist">${list.map(p => `<a class="card" href="#/plan/${p.id}"><b>${esc(p.title)}</b>
        <span class="small muted">${[p.day && thDate(p.day), p.opp && 'พบ ' + esc(p.opp), p.n + ' หน้า'].filter(Boolean).join('  ')}</span></a>`).join('') || '<div class="msg">ยังไม่มีเกมแพลน</div>'}</div>`;
    const nf = $('#nf');
    $('#new').onclick = () => { nf.hidden = false; nf.ptitle.focus(); };
    $('#nc').onclick = () => { nf.hidden = true; };
    nf.onsubmit = async ev => {
      ev.preventDefault();
      try {
        const r = await api('plans', {method: 'POST', body: {title: nf.ptitle.value, day: nf.day.value, opp: nf.opp.value, items: []}});
        location.hash = '#/plan/' + r.id;
      } catch (e) { err(e); }
    };
  }

  // ย่อรูปให้ด้านยาวไม่เกิน 1920 แล้วเป็น JPG ก่อนส่ง (รูปจอจาก Discord หรือเกมมักใหญ่มาก)
  function shrinkImage(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1920 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        const x = cv.getContext('2d'); x.fillStyle = '#060a1c'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', .88));
      };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('เปิดรูปนี้ไม่ได้')); };
      im.src = u;
    });
  }
  // หน้าข้อความ: บรรทัดละข้อ ตัวใหญ่
  const textHTML = s => (s || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('') || '<p class="muted">ยังไม่มีข้อความ</p>';
  // หน้าวิดีโอ: ไฟล์ในเครื่อง ตัดช่วงเล่นด้วยเวลาเริ่มและจบ (วินาที)
  const mmss = v => v == null ? '' : `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}${v % 1 ? '.' + String(Math.round(v % 1 * 10)) : ''}`;
  const unmmss = s => { s = (s || '').trim(); if (!s) return null; const m = s.match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/); return m ? (+(m[1] || 0)) * 60 + +m[2] : undefined; };
  function videoEl(v, big) {
    const el = document.createElement('video');
    el.src = v.url + (v.start != null ? `#t=${v.start}` : '');
    el.controls = true; el.preload = 'metadata'; el.playsInline = true;
    el.className = big ? 'svideo' : 'pvideo';
    // เล่นถึงเวลาจบแล้วหยุด กดเล่นอีกครั้งเริ่มจากต้นช่วงใหม่
    el.ontimeupdate = () => { if (v.end != null && el.currentTime >= v.end) { el.pause(); el.currentTime = v.end; } };
    el.onplay = () => { if (v.end != null && el.currentTime >= v.end - .05) el.currentTime = v.start || 0; };
    return el;
  }
  const planVis = (host, it, ps, onSave, reveal, big) => {
    host.innerHTML = '';
    if (it.kind === 'video') { const el = videoEl(it.video, big); host.appendChild(el); return Promise.resolve({svg: null, video: el}); }
    if (it.kind === 'text') { host.innerHTML = `<div class="ptext">${textHTML(it.note)}</div>`; return Promise.resolve({svg: null}); }
    if (it.kind === 'board') return BOARD.page(host, {api, toast}, {mini: true, state: it.board, onSave, reveal});
    host.appendChild(SP.render(it.sp, spOpts(ps)));
    return Promise.resolve({svg: host.firstChild});
  };

  async function plan(id, sub, iid) {
    if (!id) return planList();
    const [p, ps] = await Promise.all([api('plans/' + id), api('players')]);
    if (sub === 'b') return planBoard(p, iid);
    const save = planSaver(p, t => { const e = $('#pst'); if (e) e.textContent = t; });
    app.innerHTML = `<div class="row noprint"><a class="btn sm" href="#/plan">เกมแพลนทั้งหมด</a><h1 style="margin:0" id="ph">${esc(p.title)}</h1><span class="sp"></span>
        <span class="small muted" id="pst">บันทึกแล้ว</span><button class="btn" id="addi">เพิ่มหน้ารูปภาพ</button><input type="file" id="addif" accept="image/*" multiple hidden><button class="btn" id="addv">เพิ่มหน้าวิดีโอ</button><input type="file" id="addvf" accept="video/mp4,video/quicktime,video/webm" multiple hidden><button class="btn" id="addt">เพิ่มหน้าข้อความ</button><button class="btn" id="addb">เพิ่มกระดานเปล่า</button><button class="btn pri" id="show">ดูแบบสไลด์เต็มจอ</button></div>
      <div class="card row"><label>ชื่อ <input id="pt" maxlength="80" value="${esc(p.title)}"></label><label>วันแข่ง <input type="date" id="pd" value="${p.day}"></label>
        <label>คู่แข่ง <input id="po" maxlength="60" value="${esc(p.opp)}"></label><span class="sp"></span><button class="btn danger sm" id="pdel">ลบเกมแพลน</button></div>
      <label class="f">แผนหลักของนัดนี้ (ขึ้นเป็นหน้าแรกของสไลด์)<textarea id="pn" rows="3" maxlength="4000">${esc(p.note)}</textarea></label>
      <div id="items" class="stack" style="margin-top:16px"></div>`;
    const head = () => { p.title = $('#pt').value.trim() || p.title; $('#ph').textContent = p.title; p.day = $('#pd').value; p.opp = $('#po').value.trim(); save(); };
    $('#pt').oninput = head; $('#pd').onchange = head; $('#po').oninput = head;
    $('#pn').oninput = e => { p.note = e.target.value; save(); };
    $('#pdel').onclick = async () => {
      if (!confirm(`ลบเกมแพลน ${p.title} ทั้งหมด ${p.items.length} หน้า?`)) return;
      try { await api('plans/' + p.id, {method: 'DELETE'}); location.hash = '#/plan'; } catch (e) { err(e); }
    };
    $('#addb').onclick = () => {
      const lu = BOARD.rivalState([]);
      lu.opp = []; lu.opp0 = null; lu.form = '4-4-2';
      p.items.push({id: Math.random().toString(36).slice(2, 12), kind: 'board', title: 'กระดาน', note: '', board: lu});
      save(); draw();
    };
    // หน้ารูปภาพ: กระดานที่ใช้รูปแทนสนาม วาดเส้นและข้อความทับได้ วางรูปจากคลิปบอร์ด (Cmd+V) หรือลากไฟล์มาวางก็ได้
    const addImages = async files => {
      const imgs = [...files].filter(f => /^image\//.test(f.type));
      if (!imgs.length) return;
      $('#pst').textContent = 'กำลังใส่รูป...';
      for (const f of imgs) {
        try {
          const url = (await api('planimg', {method: 'POST', body: {data: await shrinkImage(f)}})).url;
          p.items.push({id: Math.random().toString(36).slice(2, 12), kind: 'board', title: (f.name || 'รูปภาพ').replace(/\.[a-z0-9]+$/i, '').slice(0, 80) || 'รูปภาพ', note: '',
            board: {bg: url, us: [], opp: [], ball: {x: 0, y: 0}, arrows: [], rects: [], polys: [], texts: [], size: 1.3, form: '', showOpp: false, showNames: false, day: ''}});
        } catch (e) { err(e); }
      }
      save(); draw();
    };
    // หน้าวิดีโอ: ส่งไฟล์ดิบขึ้นเครื่องนี้ ไฟล์ใหญ่ใช้เวลาสักพัก
    const VIDT = ['video/mp4', 'video/quicktime', 'video/webm'];
    const addVideos = async files => {
      const vs = [...files].filter(f => VIDT.includes(f.type));
      if (!vs.length) return [...files].some(f => /^video\//.test(f.type)) && toast('รับเฉพาะวิดีโอ MP4 MOV หรือ WebM');
      for (const f of vs) {
        $('#pst').textContent = `กำลังใส่วิดีโอ ${Math.round(f.size / 1e6)} MB...`;
        try {
          const r = await fetch('/api/planvid', {method: 'POST', headers: {'Content-Type': f.type}, body: f});
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.detail || 'ใส่วิดีโอไม่ได้');
          p.items.push({id: Math.random().toString(36).slice(2, 12), kind: 'video', title: (f.name || 'วิดีโอ').replace(/\.[a-z0-9]+$/i, '').slice(0, 80) || 'วิดีโอ', note: '',
            video: {url: d.url, start: null, end: null}});
        } catch (e) { err(e); }
      }
      save(); draw();
    };
    const addFiles = files => { addImages(files); addVideos(files); };
    $('#addv').onclick = () => $('#addvf').click();
    $('#addvf').onchange = e => { addVideos(e.target.files); e.target.value = ''; };
    $('#addi').onclick = () => $('#addif').click();
    $('#addif').onchange = e => { addImages(e.target.files); e.target.value = ''; };
    const onPaste = ev => {
      if (!location.hash.startsWith('#/plan/' + p.id) || location.hash.includes('/b/')) return document.removeEventListener('paste', onPaste);
      if (/INPUT|TEXTAREA/.test(ev.target.tagName) && !(ev.clipboardData.files || []).length) return;
      const fs = ev.clipboardData.files; if (fs && fs.length) { ev.preventDefault(); addFiles(fs); }
    };
    document.addEventListener('paste', onPaste);
    window.addEventListener('hashchange', () => document.removeEventListener('paste', onPaste), {once: true});
    app.ondragover = ev => { if ([...ev.dataTransfer.types].includes('Files')) { ev.preventDefault(); app.classList.add('pdrop'); } };
    app.ondragleave = ev => { if (ev.target === app) app.classList.remove('pdrop'); };
    app.ondrop = ev => { app.classList.remove('pdrop'); if (ev.dataTransfer.files.length) { ev.preventDefault(); addFiles(ev.dataTransfer.files); } };
    $('#addt').onclick = () => {
      p.items.push({id: Math.random().toString(36).slice(2, 12), kind: 'text', title: '3 เรื่องที่ต้องทำคืนนี้', note: '1. \n2. \n3. '});
      save(); draw();
      const ta = $$('.pitem textarea').pop(); if (ta) { ta.focus(); ta.setSelectionRange(3, 3); }
    };
    $('#show').onclick = () => present(p, ps, save);
    function draw() {
      const box = $('#items');
      if (!p.items.length) { box.innerHTML = '<div class="msg">ยังไม่มีหน้า ส่งเข้ามาจากกระดาน หน้าคู่แข่ง หรือใบเซ็ตพีซ หรือกดเพิ่มกระดานเปล่า</div>'; return; }
      box.innerHTML = p.items.map((it, i) => `<section class="card pitem ${it.kind === 'text' ? 'ptxt' : ''}" data-i="${i}">
        <div class="row"><b class="pn">${i + 1}</b><input class="ptitle" maxlength="80" value="${esc(it.title)}" aria-label="หัวข้อหน้า"><span class="sp"></span>
          ${it.kind === 'board' ? `<a class="btn sm" href="#/plan/${p.id}/b/${it.id}">${it.board.bg ? 'วาดทับรูป' : 'แก้กระดานแบบเต็ม'}</a>` : ''}
          ${it.kind === 'text' || it.kind === 'video' ? '' : '<button class="btn sm" data-a="png">บันทึกเป็นรูป</button>'}<button class="btn sm" data-a="dup" title="ทำสำเนาหน้านี้ต่อท้ายหน้านี้">คัดลอก</button><button class="btn sm" data-a="up" ${i ? '' : 'disabled'}>ขึ้น</button>
          <button class="btn sm" data-a="dn" ${i < p.items.length - 1 ? '' : 'disabled'}>ลง</button><button class="btn danger sm" data-a="del">ลบ</button></div>
        ${it.kind === 'text' ? `<div class="pgrid"><textarea class="pnote big" maxlength="4000" placeholder="บรรทัดละข้อ ขึ้นสไลด์ตัวใหญ่">${esc(it.note)}</textarea><div class="pvis"></div></div>` : `<div class="pgrid"><div><div class="pvis"></div>${it.kind === 'video' ? `<div class="row small pvt"><label>เล่นตั้งแต่ <input class="vt" data-k="start" value="${mmss(it.video.start)}" placeholder="ต้นคลิป"></label><button class="btn sm" data-now="start">ใช้ตอนนี้</button>
              <label>ถึง <input class="vt" data-k="end" value="${mmss(it.video.end)}" placeholder="จบคลิป"></label><button class="btn sm" data-now="end">ใช้ตอนนี้</button></div>
              <div class="small muted">หยุดวิดีโอตรงจังหวะที่ต้องการแล้วกดใช้ตอนนี้ หรือพิมพ์เวลาเช่น 1:25 เว้นว่างไว้คือเล่นทั้งคลิป</div>` : it.kind === 'board' && it.board.bg ? '<div class="small muted">กดวาดทับรูปเพื่อขีดลูกศร ไฮไลท์ หรือพิมพ์ข้อความบนรูป</div>' : it.kind === 'board' ? '<div class="small muted">ลากแม่เหล็กบนกระดานนี้ได้เลย วาดลูกศรหรือพิมพ์ข้อความใช้ปุ่มแก้กระดานแบบเต็ม</div>' : '<div class="small muted">สำเนาใบเซ็ตพีซ ณ ตอนที่ส่งมา</div>'}</div>
          <textarea class="pnote" maxlength="4000" placeholder="โน้ตของหน้านี้ เช่น สิ่งที่อยากให้ทุกคนทำ">${esc(it.note)}</textarea></div>`}</section>`).join('');
      $$('.pitem', box).forEach(sec => {
        const i = +sec.dataset.i, it = p.items[i];
        const vis = planVis($('.pvis', sec), it, ps, save);
        $('.ptitle', sec).oninput = e => { it.title = e.target.value; save(); };
        if (it.kind === 'video') {
          const setT = (k, v) => { it.video[k] = v == null ? null : Math.round(v * 10) / 10; $(`.vt[data-k="${k}"]`, sec).value = mmss(it.video[k]); save(); };
          $$('.vt', sec).forEach(inp => inp.onchange = () => { const v = unmmss(inp.value); if (v === undefined) { toast('ใส่เวลาแบบ 1:25 หรือ 85'); inp.value = mmss(it.video[inp.dataset.k]); return; } setT(inp.dataset.k, v); });
          $$('[data-now]', sec).forEach(b => b.onclick = async () => { const v = (await vis).video; setT(b.dataset.now, v.currentTime); });
        }
        $('.pnote', sec).oninput = e => { it.note = e.target.value; save(); if (it.kind === 'text') $('.pvis', sec).innerHTML = `<div class="ptext">${textHTML(it.note)}</div>`; };
        $$('[data-a]', sec).forEach(b => b.onclick = async () => {
          const a = b.dataset.a;
          if (a === 'png') { const v = await vis; SHEETS.png(v.svg, `KC ${p.title} ${i + 1}.png`, 2).catch(err); return; }
          if (a === 'dup') {   // สำเนาทั้งหน้า (กระดาน ลูกศร โน้ต) วางต่อจากหน้าเดิม รูปและวิดีโอใช้ไฟล์เดียวกัน
            const c = JSON.parse(JSON.stringify(it));
            c.id = Math.random().toString(36).slice(2, 12);
            c.title = ((it.title || 'หน้า ' + (i + 1)) + ' (สำเนา)').slice(0, 80);
            p.items.splice(i + 1, 0, c);
            save(); draw();
            const ns = $(`.pitem[data-i="${i + 1}"]`); if (ns) ns.scrollIntoView({behavior: 'smooth', block: 'start'});
            return;
          }
          if (a === 'del' && !confirm(`ลบหน้า ${it.title || i + 1}?`)) return;
          if (a === 'del') p.items.splice(i, 1);
          else { const j = a === 'up' ? i - 1 : i + 1; [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; }
          save(); draw();
        });
      });
    }
    draw();
    if (sub === 'show') present(p, ps, save);
  }

  // แก้กระดานหนึ่งหน้าของเกมแพลนด้วยกระดานเต็ม บันทึกให้เองทุกครั้งที่แก้
  async function planBoard(p, iid) {
    const it = p.items.find(x => x.id === iid);
    if (!it || it.kind !== 'board') throw new Error('ไม่พบหน้านี้ในเกมแพลน');
    const save = planSaver(p, t => { const e = $('#pst'); if (e) e.textContent = t; });
    await BOARD.page(app, {api, toast}, {state: it.board, onSave: save,
      head: `<div class="row noprint"><a class="btn sm" href="#/plan/${p.id}">กลับเกมแพลน</a><h1 style="margin:0">${esc(it.title || 'กระดาน')}</h1>
        <span class="small muted">${esc(p.title)}</span><span class="sp"></span><span class="small muted" id="pst">บันทึกให้เองทุกครั้งที่แก้</span></div>`});
  }

  // สไลด์เต็มจอ ไว้แชร์หน้าจอใน Discord: หน้าแรกเป็นแผนหลัก แล้วหน้าละหนึ่งภาพพร้อมโน้ต
  // ลูกศรซ้ายขวาหรือเว้นวรรคเปลี่ยนหน้า Esc ออก แม่เหล็กยังลากได้ระหว่างนำเสนอ
  // ลูกศรบนกระดานโผล่ทีละเส้นตามลำดับที่วาด (ปิดได้ด้วย S) ปากกาวาดทับจอ (P) ล้างที่วาด (C) ที่วาดหายเมื่อเปลี่ยนหน้า
  const PENS = [['#f5b81c', 'ทอง'], ['#ff4d4d', 'แดง'], ['#ffffff', 'ขาว']];
  function present(p, ps, save) {
    const pages = [null, ...p.items];
    let at = 0, rev = null, vis = null, pen = false, ink = PENS[0][0], strokes = [], cur = null;
    let step = localStorage.getItem('kc-step') !== '0';
    const ov = document.createElement('div');
    ov.className = 'slides';
    document.body.appendChild(ov);
    document.body.classList.add('presenting');
    const rq = ov.requestFullscreen || ov.webkitRequestFullscreen;
    if (rq) Promise.resolve(rq.call(ov)).catch(() => {});
    const total = () => vis && vis.arrows || 0;
    const stepInfo = () => {
      const e = $('.sstep', ov); if (!e) return;
      e.textContent = step && total() ? `ลูกศร ${rev} / ${total()}` : '';
    };
    const show = fromBack => {
      const it = pages[at];
      vis = null; strokes = []; cur = null;
      ov.innerHTML = `<div class="shead"><img src="${LOGO}" alt=""><b>${esc(it ? it.title : p.title)}</b><span class="sp"></span>
          <span class="muted">${esc(p.title)}</span><span class="scount">${at + 1} / ${pages.length}</span></div>
        ${!it ? `<div class="scover"><img src="${LOGO}" alt=""><h1>${esc(p.title)}</h1><div class="gold">${[p.day && thDate(p.day), p.opp && !p.title.toLowerCase().includes(p.opp.toLowerCase()) && 'พบ ' + esc(p.opp)].filter(Boolean).join('  ')}</div>
            ${p.note.trim() ? `<div class="snote">${esc(p.note)}</div>` : ''}</div>`
          : it.kind === 'text' ? `<div class="stextp"><div class="ptext">${textHTML(it.note)}</div></div>`
          : `<div class="sbody ${it.note.trim() ? '' : 'wide'}"><div class="svis"></div>${it.note.trim() ? `<div class="snote">${esc(it.note)}</div>` : ''}</div>`}
        <canvas class="sink"></canvas>
        <div class="sfoot"><button class="btn sm" data-g="-1" ${at ? '' : 'disabled'}>ก่อนหน้า</button><button class="btn sm" data-g="1">ถัดไป</button>
          <span class="small gold sstep"></span>
          <span class="sp"></span>
          <button class="btn sm ${pen ? 'on' : ''}" data-g="pen" title="ปากกา (P)">ปากกา</button>
          ${PENS.map(([c, n]) => `<button class="bsw ${c === ink ? 'on' : ''}" data-ink="${c}" title="${n}" style="background:${c}"></button>`).join('')}
          <button class="btn sm" data-g="clr" title="ล้างที่วาด (C)">ล้างที่วาด</button>
          <button class="btn sm ${step ? 'on' : ''}" data-g="step" title="ลูกศรทีละเส้น (S)">ลูกศรทีละเส้น</button>
          <span class="small muted">${it && it.kind === 'video' ? 'เว้นวรรคเล่นหรือหยุด ' : ''}ซ้ายขวาเปลี่ยนหน้า Esc ออก</span><button class="btn sm" data-g="x">ออก</button></div>`;
      if (it && it.kind !== 'text') planVis($('.svis', ov), it, ps, save, step ? 0 : null, true).then(v => {
        if (pages[at] !== it) return;
        vis = v;
        if (v.video) v.video.addEventListener('play', clearInk);   // เล่นต่อ ที่วาดไว้ตอนหยุดภาพหายไป
        rev = step && total() ? (fromBack ? total() : 0) : null;
        if (vis.setReveal) vis.setReveal(rev);
        stepInfo();
      });
      $$('[data-g]', ov).forEach(b => b.onclick = () => {
        const g = b.dataset.g;
        if (g === 'x') close(); else if (g === 'pen') setPen(!pen); else if (g === 'clr') clearInk(); else if (g === 'step') setStep(!step); else go(+g);
      });
      $$('[data-ink]', ov).forEach(b => b.onclick = () => { ink = b.dataset.ink; $$('[data-ink]', ov).forEach(x => x.classList.toggle('on', x === b)); setPen(true); });
      wireInk();
    };
    // ปากกา: เก็บเส้นเป็นสัดส่วนของจอ วาดใหม่ได้เมื่อจอเปลี่ยนขนาด
    function wireInk() {
      const cv = $('.sink', ov);
      cv.classList.toggle('on', pen);
      const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; };
      cv.onpointerdown = ev => { if (!pen) return; cv.setPointerCapture(ev.pointerId); cur = {c: ink, pts: [pos(ev)]}; strokes.push(cur); paint(); };
      cv.onpointermove = ev => { if (cur) { cur.pts.push(pos(ev)); paint(); } };
      cv.onpointerup = cv.onpointercancel = () => { cur = null; };
      paint();
    }
    function paint() {
      const cv = $('.sink', ov); if (!cv) return;
      const r = cv.getBoundingClientRect(), k = devicePixelRatio || 1;
      if (cv.width !== Math.round(r.width * k) || cv.height !== Math.round(r.height * k)) { cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); }
      const x = cv.getContext('2d');
      x.clearRect(0, 0, cv.width, cv.height);
      x.lineCap = x.lineJoin = 'round';
      strokes.forEach(sk => {
        x.strokeStyle = sk.c; x.lineWidth = 6 * k;
        x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 4 * k;
        x.beginPath();
        sk.pts.forEach(([u, v], i) => i ? x.lineTo(u * cv.width, v * cv.height) : x.moveTo(u * cv.width, v * cv.height));
        if (sk.pts.length === 1) x.lineTo(sk.pts[0][0] * cv.width + .1, sk.pts[0][1] * cv.height);
        x.stroke();
      });
    }
    const setPen = on => { pen = on; const b = $('[data-g="pen"]', ov); if (b) b.classList.toggle('on', pen); $('.sink', ov).classList.toggle('on', pen); };
    const clearInk = () => { strokes = []; cur = null; paint(); };
    const setStep = on => {
      step = on; localStorage.setItem('kc-step', on ? '1' : '0');
      const b = $('[data-g="step"]', ov); if (b) b.classList.toggle('on', step);
      rev = step && total() ? total() : null;
      if (vis && vis.setReveal) vis.setReveal(rev);
      stepInfo();
    };
    const go = d => {
      // ลูกศรทีละเส้นก่อน หมดแล้วค่อยเปลี่ยนหน้า
      if (rev != null && vis && vis.setReveal && ((d > 0 && rev < total()) || (d < 0 && rev > 0))) { rev += d; vis.setReveal(rev); stepInfo(); return; }
      const n = Math.max(0, Math.min(pages.length - 1, at + d));
      if (n !== at) { at = n; rev = null; show(d < 0); }
    };
    const key = ev => {
      if (/INPUT|TEXTAREA/.test(ev.target.tagName)) return;
      if (ev.key === ' ' && vis && vis.video) { ev.preventDefault(); vis.video.paused ? vis.video.play() : vis.video.pause(); }
      else if (['ArrowRight', 'PageDown', ' '].includes(ev.key)) { ev.preventDefault(); go(1); }
      else if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); go(-1); }
      else if (ev.key === 'Escape') close();
      else if (ev.key === 'p' || ev.key === 'P') setPen(!pen);
      else if (ev.key === 'c' || ev.key === 'C') clearInk();
      else if (ev.key === 's' || ev.key === 'S') setStep(!step);
    };
    const onResize = () => paint();
    function close() {
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', onResize);
      ov.remove();
      document.body.classList.remove('presenting');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (/\/show$/.test(location.hash)) location.hash = '#/plan/' + p.id; else route();
    }
    document.addEventListener('keydown', key, true);
    window.addEventListener('resize', onResize);
    show();
  }

  // แผนคืนนี้หรือนัดถัดไปใน 7 วัน ขึ้นหน้าแรก (เฉพาะในเครื่อง)
  function planBox(plans, now) {
    const soon = plans.filter(x => x.day && x.day >= now && dayDiff(now, x.day) <= 7).sort((a, b) => a.day < b.day ? -1 : 1);
    if (!soon.length) return '';
    const d0 = soon[0].day, list = soon.filter(x => x.day === d0);
    return `<section class="card planbox"><div class="row"><h2>${d0 === now ? 'เกมแพลนคืนนี้' : 'เกมแพลนนัดถัดไป'} <span class="small muted">${thDate(d0)}</span></h2></div>
      ${list.map(x => `<div class="row pbrow"><b>${esc(x.title)}</b><span class="small muted">${[x.opp && !x.title.toLowerCase().includes(x.opp.toLowerCase()) && 'พบ ' + esc(x.opp), x.n + ' หน้า'].filter(Boolean).join('  ')}</span><span class="sp"></span>
        <a class="btn sm" href="#/plan/${x.id}">เปิดแผน</a><a class="btn pri sm" href="#/plan/${x.id}/show">ดูสไลด์</a></div>`).join('')}</section>`;
  }

  async function home() {
    const now = today();
    const [cfg, ps, list, cs, lv, plans] = await Promise.all([api('settings'), api('players'), api('lineups'), getComps().catch(() => []), getLeaves(), RO ? [] : api('plans').catch(() => [])]);
    const ours = new Set([...cfg.tel_names, ...cfg.ftl_names].map(n => n.toLowerCase())), mine = n => ours.has((n || '').toLowerCase());
    const byKey = Object.fromEntries(cs.map(c => [c.key, c])), byId = Object.fromEntries(ps.map(p => [p.id, p]));
    const filled = list.filter(l => Object.keys(l.slots || {}).length).sort((a, b) => a.day < b.day ? 1 : -1);
    const lu = filled.find(l => l.day === now) || filled.find(l => l.day < now) || filled[0];
    const day = await api('lineup/' + now).catch(() => ({match: null, auto: []}));   // ฉบับเว็บไม่มีวันที่ยังไม่จัดใบ
    app.innerHTML = `
      <div class="today" id="today"></div>
      ${planBox(plans, now)}
      ${leaveBox(lv, now)}
      <div class="dash">
        <section class="card">
          <div class="row"><h2>${lu && lu.day === now ? 'ไลน์อัพวันนี้' : lu ? `ไลน์อัพล่าสุด <span class="small muted">${thDate(lu.day)}</span>` : 'ไลน์อัพ'}</h2><span class="sp"></span>
            ${RO ? '<a class="btn sm" href="#/lineup">ดูใบเต็ม</a>' : `<a class="btn pri" href="#/lineup/${now}">${lu && lu.day === now ? 'แก้ไลน์อัพ' : 'ทำไลน์อัพวันนี้'}</a>`}</div>
          <a class="minipitch" href="#/lineup/${RO && lu ? lu.day : now}" aria-label="เปิดใบไลน์อัพ" id="mini"></a>
        </section>
        <div class="stack">
          <section class="card" id="h_st"><h2>ตารางคะแนน</h2><p class="muted">กำลังโหลด...</p></section>
          <section class="card" id="h_fx"><h2>ผลการแข่ง</h2><p class="muted">กำลังโหลด...</p></section>
          <section class="card" id="h_sc"><h2>ดาวซัลโว</h2><p class="muted">กำลังโหลด...</p></section>
        </div>
      </div>`;
    if (lu) $('#mini').appendChild(SHEETS.lineup({bare: true, day: lu.day, slots: lu.slots, players: byId}));
    else $('#mini').innerHTML = '<p class="muted">ยังไม่มีไลน์อัพที่บันทึกไว้</p>';

    const fxs = await Promise.all(cfg.tracked.map(k => api('fixtures/' + encodeURIComponent(k)).then(d => d.rows.filter(m => mine(m.home) || mine(m.away))
      .map(m => Object.assign({}, m, {comp: compLabel(byKey[k])})), () => null)));
    if (!$('#h_fx')) return;      // เปลี่ยนหน้าไปแล้วระหว่างโหลด
    const fx = fxs.filter(Boolean).flat(), dead = fxs.length && fxs.every(x => !x), key = m => `${m.date} ${m.time}`;
    const opp = m => mine(m.home) ? m.away : m.home;
    const play = !day.saved && RO ? fx.filter(m => m.date === now && !m.post).map(m => ({time: m.time, opp: opp(m), comp: m.comp})) : sheetMatches(day);
    const next = fx.filter(m => !m.played && m.date > now).sort((a, b) => key(a) < key(b) ? -1 : 1)[0];
    const res = m => fx.find(x => x.date === now && x.played && opp(x).toLowerCase() === (m.opp || '').toLowerCase());
    $('#today').innerHTML = `<div class="dt"><b>${new Date(now + 'T12:00:00').toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'long'})}</b>
        <span>${play.length ? `วันนี้มีแข่ง ${play.length} นัด` : 'วันนี้ไม่มีแข่ง'}</span></div>
      ${play.map(m => { const r = res(m); return `<div class="tm"><b class="t">${r ? `${mine(r.home) ? r.hs : r.as} - ${mine(r.home) ? r.as : r.hs}` : esc(m.time || '--:--')}</b><div><b>${m.opp ? 'พบ ' + rv(m.opp, esc(m.opp)) : 'คู่แข่งยังไม่ระบุ'}</b><span>${esc(m.comp || '')}</span></div></div>`; }).join('')}
      ${!play.length ? `<div class="nx">${next ? `นัดต่อไป <b>${thDate(next.date)} ${esc(next.time)} พบ ${rv(opp(next), esc(opp(next)))}</b>` : dead || day.auto_err ? 'ดึงตารางแข่งจากลีกไม่ได้' : 'ลีกยังไม่ลงนัดถัดไป'}</div>` : ''}`;

    const done = fx.filter(m => m.played || m.post).sort((a, b) => key(a) < key(b) ? 1 : -1).slice(0, 6);
    const ea = await api('ea').catch(() => null);
    if (!$('#h_fx')) return;
    const eam = m => ea && ea.matches.find(x => x.kind === 'friendly' && nightOf(x.t) === m.date && x.opp.toLowerCase() === opp(m).toLowerCase());
    const last = ea && ea.matches.find(x => x.kind === 'friendly');
    $('#h_fx').innerHTML = `<div class="row"><h2>ผลการแข่ง</h2><span class="sp"></span>${last ? `<a class="btn sm" href="#/stats/ea/friendly/${last.id}">สถิตินัดล่าสุด</a>` : ''}</div>${done.map(m => {
      const h = mine(m.home), a = h ? m.hs : m.as, b = h ? m.as : m.hs, r = a > b ? 'W' : a < b ? 'L' : 'D', md = m.md ? `<span class="md">MD${m.md}</span>` : '';
      if (m.post) return `<div class="fxr">${md}<span class="pp">เลื่อนการแข่ง</span><span class="o">${rv(opp(m), esc(opp(m)))}</span><span class="small muted">${thDate(m.date)}</span></div>`;
      return `<div class="fxr">${md}<span class="res ${r}">${RES[r]}</span><b>${a} - ${b}</b><span class="o">${rv(opp(m), esc(opp(m)))}</span><span class="small muted">${thDate(m.date)}</span>${eam(m) ? `<a class="small" href="#/stats/ea/friendly/${eam(m).id}">สถิติ</a>` : ''}</div>`;
    }).join('') || `<p class="muted">${dead ? 'ดึงผลการแข่งไม่ได้' : 'ยังไม่มีผลการแข่งในรายการที่ติดตาม'}</p>`}`;

    const tables = await Promise.all(cfg.tracked.map(k => api('standings/' + encodeURIComponent(k)).catch(() => null)));
    if (!$('#h_st')) return;
    $('#h_st').innerHTML = `<div class="row"><h2>ตารางคะแนน</h2><span class="sp"></span><a class="btn sm" href="#/standings">ดูเต็ม</a></div>` +
      (cfg.tracked.map((k, i) => !tables[i] ? '' : `<p class="small muted">${esc(compLabel(byKey[k]))}</p><table class="t mini"><thead><tr><th></th><th>ทีม</th><th class="n">แข่ง</th><th class="n">+/-</th><th class="n">แต้ม</th></tr></thead>
        <tbody>${tables[i].rows.map(r => `<tr class="${mine(r.name) ? 'mine' : ''}"><td>${r.pos}</td><td class="tn">${mine(r.name) ? `${teamLogo(r.logo)}<span>${esc(r.name)}</span>` : rv(r.name, `${teamLogo(r.logo)}<span>${esc(r.name)}</span>`)}</td><td class="n">${r.p}</td><td class="n">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="n"><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`).join('')
        || `<p class="muted">${cfg.tracked.length ? 'ดึงตารางคะแนนไม่ได้' : 'ยังไม่ได้เลือกรายการแข่ง ไปที่ตั้งค่า'}</p>`);

    // ดาวซัลโว: นับเฉพาะลีกที่แข่งจริง ไม่เอาตัวเลขซ้อมในเกมมาแทน
    const os = await api('ourstats').catch(() => null);
    if (!$('#h_sc')) return;
    const top = Object.values((os ? os.comps.flatMap(c => c.rows) : []).reduce((o, r) => {
      const k = r.roster_name || r.name, x = o[k] = o[k] || {name: k, g: 0, a: 0};
      x.g += r.g || 0; x.a += r.a || 0; return o;
    }, {})).filter(r => r.g).sort((a, b) => b.g - a.g || b.a - a.a).slice(0, 5);
    const down = !os || (os.errors || []).length;
    $('#h_sc').innerHTML = '<h2>ดาวซัลโว</h2>' + (top.length ? `<p class="small muted">เฉพาะนัดแข่งลีก</p><table class="t mini"><thead><tr><th></th><th>นักเตะ</th><th class="n">แอสซิสต์</th><th class="n">ประตู</th></tr></thead>
      <tbody>${top.map((r, n) => `<tr><td>${n + 1}</td><td><b>${esc(r.name)}</b></td><td class="n">${r.a}</td><td class="n"><b class="gold">${r.g}</b></td></tr>`).join('')}</tbody></table>`
      : `<p class="muted">${down ? 'ดึงสถิติจากเว็บลีกไม่ได้' : 'เว็บลีกยังไม่ลงชื่อคนยิงของทีมเรา ลงเมื่อไหร่จะขึ้นตรงนี้เอง'}</p>`);
  }

  // ── รายชื่อนักเตะ ────────────────────────────────────────────────────
  async function roster() {
    const ps = await api('players');
    app.innerHTML = `
      <div class="row"><h1>รายชื่อนักเตะ</h1><span class="sp"></span><span class="muted">${ps.length} คน</span>
        ${RO ? '' : '<button class="btn pri" id="add">เพิ่มนักเตะ</button>'}</div>
      <div class="${RO ? '' : 'grid2'}">
        <div class="tablewrap"><table class="t">
          <thead><tr><th>ชื่อ</th><th>EA ID</th><th>ตำแหน่งหลัก</th><th>ตำแหน่งอื่น</th>${RO ? '' : '<th></th>'}</tr></thead>
          <tbody>${ps.map(p => `<tr data-id="${p.id}">
            <td><b>${esc(p.name)}</b>${p.note ? `<div class="small muted">${esc(p.note)}</div>` : ''}</td>
            <td>${esc(p.ea_id) || '<span class="muted">-</span>'}</td>
            <td>${p.pos ? `<span class="tag main">${p.pos}</span>` : '<span class="muted">-</span>'}</td>
            <td>${p.pos2.map(x => `<span class="tag">${x}</span>`).join('')}</td>
            ${RO ? '' : `<td class="n"><button class="btn sm" data-edit="${p.id}">แก้ไข</button></td>`}</tr>`).join('') ||
            '<tr><td colspan="5" class="muted">ยังไม่มีนักเตะ กดเพิ่มนักเตะด้านบน</td></tr>'}</tbody>
        </table></div>
        <form class="card" id="form" hidden></form>
      </div>`;
    if (RO) return;
    const form = $('#form');
    function open(p) {
      p = p || {name: '', ea_id: '', pos: '', pos2: [], note: ''};
      form.hidden = false;
      form.innerHTML = `<b>${p.id ? 'แก้ไขนักเตะ' : 'เพิ่มนักเตะ'}</b>
        <label class="f">ชื่อ<input name="name" required maxlength="60" value="${esc(p.name)}"></label>
        <label class="f">EA ID<input name="ea_id" maxlength="40" value="${esc(p.ea_id)}" placeholder="ไอดีในเกม ใช้จับคู่สถิติจากลีก"></label>
        <label class="f">ตำแหน่งหลัก<select name="pos"><option value="">-</option>${POS.map(x => `<option ${x === p.pos ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <div class="f small muted" style="margin-top:10px">ตำแหน่งอื่นที่เล่นได้</div>
        <div class="chips">${POS.map(x => `<label><input type="checkbox" name="pos2" value="${x}" ${p.pos2.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div>
        <label class="f">หมายเหตุ<input name="note" maxlength="200" value="${esc(p.note)}"></label>
        <div class="row" style="margin-top:14px"><button class="btn pri">บันทึก</button><button type="button" class="btn" id="cancel">ยกเลิก</button>
          <span class="sp"></span>${p.id ? '<button type="button" class="btn danger" id="del">ลบ</button>' : ''}</div>`;
      form.name.focus();
      $('#cancel').onclick = () => { form.hidden = true; };
      form.onsubmit = async ev => {
        ev.preventDefault();
        const body = {name: form.name.value, ea_id: form.ea_id.value, pos: form.pos.value, note: form.note.value,
                      pos2: $$('input[name=pos2]:checked', form).map(i => i.value)};
        try {
          await api(p.id ? 'players/' + p.id : 'players', {method: p.id ? 'PUT' : 'POST', body});
          toast('บันทึกแล้ว'); roster();
        } catch (e) { err(e); }
      };
      if (p.id) $('#del').onclick = async () => {
        if (!confirm(`ลบ ${p.name} ออกจากรายชื่อ? ชื่อจะถูกเอาออกจากไลน์อัพที่เคยจัดไว้ด้วย`)) return;
        await api('players/' + p.id, {method: 'DELETE'}); toast('ลบแล้ว'); roster();
      };
    }
    $('#add').onclick = () => open();
    $$('[data-edit]').forEach(b => b.onclick = () => open(ps.find(p => p.id === +b.dataset.edit)));
  }

  // ── ใบซ้อม ฉบับดูอย่างเดียว ──
  async function lineupView(day) {
    const [ps, list] = await Promise.all([api('players'), api('lineups')]);
    const rows = list.filter(l => l.n).sort((a, b) => a.day < b.day ? 1 : -1), now = today();
    if (!rows.length) { app.innerHTML = '<h1>ไลน์อัพ</h1><div class="msg">ยังไม่มีไลน์อัพ</div>'; return; }
    // เปิดมาเจอใบของวันนี้ก่อน ไม่มีก็ใบถัดไปที่ใกล้ที่สุด ไม่มีอีกก็ใบล่าสุด
    if (!rows.find(l => l.day === day)) day = (rows.filter(l => l.day >= now).pop() || rows[0]).day;
    const d = await api('lineup/' + day), m = d.match || {mode: 'auto'};
    const byId = Object.fromEntries(ps.map(p => [p.id, p])), slots = {};
    for (const k in d.slots) if (byId[d.slots[k]]) slots[k] = d.slots[k];
    const matches = m.mode === 'none' ? [] : m.mode === 'manual' ? ((m.time || m.opp || m.comp) ? [m] : []) : d.auto;
    const mk = () => SHEETS.lineup({day, slots, players: byId, matches, note: d.note, logo: LOGO});
    app.innerHTML = `<div class="row noprint"><h1>ไลน์อัพ</h1><span class="sp"></span><button class="btn" id="png">บันทึกเป็นรูป</button></div>
      <div class="grid2"><div class="sheet printme" id="sheet"></div>
        <div class="card daylist noprint"><b>ใบที่จัดไว้</b>${rows.map(l =>
          `<a href="#/lineup/${l.day}" class="${l.day === day ? 'on' : ''}">${thDate(l.day)}</a>`).join('')}</div></div>`;
    $('#sheet').appendChild(mk());
    $('#png').onclick = () => SHEETS.png(mk(), `KC ไลน์อัพ ${day}.png`).catch(err);
  }

  // ── ใบไลน์อัพรายวัน ─────────────────────────────────────────────────
  // เลือกชื่อจากช่องบนสนามทีละตำแหน่งแบบเดียวกับ Touchline เลือกคนที่ลงอยู่แล้ว = สลับที่กัน
  async function lineup(day) {
    day = day || today();
    const [ps, d, list, lv] = await Promise.all([api('players'), api('lineup/' + day), api('lineups'), getLeaves()]);
    const off = p => leaveOn(lv, p.id, day);
    const byId = Object.fromEntries(ps.map(p => [p.id, p]));
    const st = {slots: Object.assign({}, d.slots), note: d.note || '',
                match: d.match || {mode: 'auto', comp: '', time: '', opp: ''}, dirty: false};
    for (const k in st.slots) if (!byId[st.slots[k]]) delete st.slots[k];
    const slotPos = Object.fromEntries(SHEETS.SLOTS.map(s => [s.k, s.pos]));
    const past = list.filter(l => l.day !== day && Object.keys(l.slots || {}).length).sort((a, b) => a.day < b.day ? 1 : -1);
    const before = past.find(l => l.day < day) || past[0];
    const vs = l => l.match && l.match.mode === 'manual' && l.match.opp ? ` พบ ${esc(l.match.opp)}` : '';

    app.innerHTML = `
      <div class="row noprint"><h1>ไลน์อัพ</h1><span class="sp"></span>
        <a class="btn" href="#/lineup/${addDays(day, -1)}">วันก่อน</a>
        <input type="date" id="day" value="${day}">
        <a class="btn" href="#/lineup/${addDays(day, 1)}">วันถัดไป</a></div>
      <div class="card row noprint pullbar">
        ${past.length ? `<label>ดึงจากครั้งก่อน <select id="from">${past.map(l => `<option value="${l.day}" ${l === before ? 'selected' : ''}>${thDate(l.day)}${vs(l)} (${l.n} คน)</option>`).join('')}</select></label>
          <button class="btn pri" id="pull">ใช้ไลน์อัพนี้</button>` : '<span class="muted">บันทึกใบแรกแล้ว ครั้งต่อไปจะดึงมาใช้ได้จากตรงนี้</span>'}
        <span class="sp"></span><button class="btn" id="auto">เติมช่องว่างตามตำแหน่ง</button><button class="btn" id="clear">ล้างทั้งหมด</button></div>
      <div class="grid2">
        <div class="noprint">
          <div class="ped" id="ped"><i class="half"></i><i class="cc"></i><i class="pa top"></i><i class="pa bot"></i>
            ${SHEETS.SLOTS.map(s => `<label class="ps" style="left:${(s.x / 680 * 100).toFixed(1)}%;top:${((s.y + 525) / 1050 * 100).toFixed(1)}%"><span>${s.pos}</span><select data-k="${s.k}" aria-label="${s.pos}"></select></label>`).join('')}</div>
        </div>
        <div class="stack noprint">
          <div class="card">
            <div class="row"><b id="count"></b><span class="sp"></span><span class="small muted" id="saved"></span></div>
            <p class="small muted" id="left" style="margin:6px 0 0"></p>
            <div class="row" style="margin-top:12px"><button class="btn pri" id="save">บันทึก</button>
              <button class="btn" id="png">บันทึกเป็นรูป</button><button class="btn" id="print">พิมพ์</button></div>
          </div>
          <div class="card">
            <b>นัดแข่งวันนี้</b>
            <div class="small muted" id="autoinfo"></div>
            <div class="row" style="margin-top:8px">
              <label><input type="radio" name="mm" value="auto"> ตามตารางลีก</label>
              <label><input type="radio" name="mm" value="manual"> กรอกเอง</label>
              <label><input type="radio" name="mm" value="none"> ไม่มีแข่ง</label></div>
            <div id="manual">
              <label class="f">รายการแข่ง<input id="m_comp" maxlength="80"></label>
              <div class="fields"><label class="f">เวลา<input id="m_time" type="time"></label>
                <label class="f">คู่แข่ง<input id="m_opp" maxlength="60"></label></div>
            </div>
            <label class="f">หมายเหตุท้ายใบ<input id="note" maxlength="120" value="${esc(st.note)}" placeholder="เช่น เข้าห้อง 21:30"></label>
          </div>
          ${list.length ? `<div class="card daylist"><div class="row"><b>ใบที่จัดไว้</b><span class="sp"></span>${d.saved ? '<button class="btn danger sm" id="del">ลบใบนี้</button>' : ''}</div>${list.map(l =>
            `<a href="#/lineup/${l.day}" class="${l.day === day ? 'on' : ''}">${thDate(l.day)}${vs(l)} <span class="muted small">${l.n}/11</span></a>`).join('')}</div>` : ''}
        </div>
      </div>
      <h2 class="noprint">ตัวอย่างใบที่แชร์</h2>
      <div class="sheet printme" id="sheet"></div>`;

    function fitOf(p, pos) {
      if (p.pos === pos) return 2;
      if (p.pos2.includes(pos)) return 1;
      if (pos === 'CM' && p.pos === 'CDM') return 1;   // แผนเราไม่มีช่อง CDM ใช้ยืนช่อง CM ได้
      return 0;
    }
    const mk = () => SHEETS.lineup({day, slots: st.slots, players: byId, matches: sheetMatches({match: st.match, auto: d.auto}), note: st.note, logo: LOGO});
    function draw() {
      const at = Object.fromEntries(Object.entries(st.slots).map(([k, v]) => [v, k])), n = Object.keys(st.slots).length;
      $$('#ped select').forEach(s => {
        const k = s.dataset.k, pos = slotPos[k], cur = st.slots[k];
        const opt = p => `<option value="${p.id}" ${p.id === cur ? 'selected' : ''}>${esc(p.name)}${off(p) ? ` (ลาถึง ${thDate(off(p).end)})` : at[p.id] && at[p.id] !== k ? ` (อยู่ ${slotPos[at[p.id]]})` : ''}</option>`;
        const away = ps.filter(off);
        const grp = (label, f) => { const r = ps.filter(p => !off(p) && fitOf(p, pos) === f).sort((a, b) => (!!at[a.id]) - (!!at[b.id]) || a.name.localeCompare(b.name)); return r.length ? `<optgroup label="${label}">${r.map(opt).join('')}</optgroup>` : ''; };
        s.innerHTML = `<option value="">${cur ? 'เอาออก' : 'เลือก'}</option>` + grp('ตำแหน่งหลัก ' + pos, 2) + grp('เล่นได้', 1) + grp('ตำแหน่งอื่น', 0) +
          (away.length ? `<optgroup label="ลาวันนี้">${away.map(opt).join('')}</optgroup>` : '');
        s.value = cur || '';
        s.parentElement.classList.toggle('set', !!cur);
      });
      $('#sheet').replaceChildren(mk());
      $('#count').textContent = `จัดแล้ว ${n}/11 คน`;
      const out = ps.filter(p => !at[p.id] && !off(p)), gone = ps.filter(off), bad = gone.filter(p => at[p.id]);
      $('#left').innerHTML = (!ps.length ? 'ยังไม่มีนักเตะ เพิ่มที่หน้ารายชื่อนักเตะก่อน' : out.length ? 'ยังไม่ได้ลง: ' + esc(out.map(p => p.name).join(', ')) : 'ลงครบทุกคนที่ว่างแล้ว') +
        (gone.length ? `<br>ลาวันนี้: ${gone.map(p => `${esc(p.name)} (ถึง ${thDate(off(p).end)})`).join(', ')}` : '') +
        (bad.length ? `<br><b class="danger">${esc(bad.map(p => p.name).join(', '))} ลาอยู่แต่ถูกจัดลงใบนี้</b>` : '');
      const m = st.match;
      $$('input[name=mm]').forEach(r => r.checked = r.value === m.mode);
      $('#manual').hidden = m.mode !== 'manual';
      $('#autoinfo').textContent = d.auto_err ? 'ดึงตารางลีกไม่ได้ ใช้กรอกเองได้' :
        d.auto.length ? d.auto.map(a => `${a.time} พบ ${a.opp} (${a.comp})`).join(', ') : 'ตารางลีกไม่มีนัดของเราวันนี้';
      $('#saved').textContent = st.dirty || !d.saved ? 'ยังไม่ได้บันทึก' : 'บันทึกแล้ว';
    }
    const changed = () => { st.dirty = true; draw(); };
    $$('#ped select').forEach(s => s.onchange = () => {
      const k = s.dataset.k, pid = +s.value || null, cur = st.slots[k];
      const was = pid && Object.keys(st.slots).find(x => st.slots[x] === pid);
      if (!pid) delete st.slots[k];
      else {
        if (was && was !== k) { if (cur) st.slots[was] = cur; else delete st.slots[was]; }
        st.slots[k] = pid;
      }
      changed();
    });
    $('#clear').onclick = () => { st.slots = {}; changed(); };
    if (past.length) $('#pull').onclick = () => {
      const l = past.find(x => x.day === $('#from').value);
      st.slots = {};
      for (const k in l.slots) if (byId[l.slots[k]]) st.slots[k] = l.slots[k];
      changed();
      toast(`ใช้ไลน์อัพ ${thDate(l.day)} แล้ว กดบันทึกเพื่อเก็บ`);
    };
    $('#auto').onclick = () => {
      // เติมเฉพาะตำแหน่งที่ว่าง ตำแหน่งหลักก่อน แล้วค่อยตำแหน่งที่เล่นได้
      const used = new Set(Object.values(st.slots));
      for (const pass of [2, 1]) for (const s of SHEETS.SLOTS) {
        if (st.slots[s.k]) continue;
        const p = ps.find(p => !used.has(p.id) && !off(p) && fitOf(p, s.pos) === pass);
        if (p) { st.slots[s.k] = p.id; used.add(p.id); }
      }
      changed();
    };
    $('#day').onchange = e => { if (e.target.value) location.hash = '#/lineup/' + e.target.value; };
    $$('input[name=mm]').forEach(r => r.onchange = () => {
      st.match.mode = r.value;
      if (r.value === 'manual' && !st.match.time && d.auto[0]) Object.assign(st.match, {comp: d.auto[0].comp, time: d.auto[0].time, opp: d.auto[0].opp});
      $('#m_comp').value = st.match.comp; $('#m_time').value = st.match.time; $('#m_opp').value = st.match.opp;
      changed();
    });
    for (const f of ['comp', 'time', 'opp']) {
      const i = $('#m_' + f); i.value = st.match[f] || '';
      i.oninput = () => { st.match[f] = i.value; changed(); };
    }
    $('#note').oninput = e => { st.note = e.target.value; changed(); };
    $('#save').onclick = async () => {
      try {
        const r = await api('lineup/' + day, {method: 'PUT', body: {slots: st.slots, note: st.note, match: st.match}});
        Object.assign(d, r); st.dirty = false; toast('บันทึกแล้ว');
        if (!list.find(l => l.day === day)) lineup(day); else draw();
      } catch (e) { err(e); }
    };
    $('#png').onclick = () => SHEETS.png(mk(), `KC ไลน์อัพ ${day}.png`).catch(err);
    $('#print').onclick = () => window.print();
    if ($('#del')) $('#del').onclick = async () => {
      if (!confirm(`ลบไลน์อัพ ${thDate(day)}?`)) return;
      try { await api('lineup/' + day, {method: 'DELETE'}); st.dirty = false; toast('ลบแล้ว'); lineup(day); } catch (e) { err(e); }
    };
    window.onbeforeunload = () => st.dirty ? true : undefined;
    draw();
  }

  // ── เซ็ตพีซ ─────────────────────────────────────────────────────────
  // หมวดแบบ Touchline: ชื่อหมวดขึ้นหน้าชื่อใบเอง โค้ชตั้งแค่หัวข้อ (2Block จะเป็น Attack Corner 2Block)
  const SPCATS = [['corner_att', 'Attack Corner'], ['corner_def', 'Defend Corner'], ['fk_att', 'Attack Freekick'],
                  ['fk_def', 'Defend Freekick'], ['throw', 'Throw in'], ['other', 'อื่น ๆ']];
  const SPCAT = Object.fromEntries(SPCATS);
  const OLDKIND = {'เตะมุมรุก': 'corner_att', 'เตะมุมรับ': 'corner_def', 'ฟรีคิกรุก': 'fk_att', 'ฟรีคิกรับ': 'fk_def', 'ทุ่มบอล': 'throw', 'อื่น ๆ': 'other'};
  const spKind = k => SPCAT[k] ? k : (OLDKIND[k] || 'other');
  // ใบเก่าที่ตั้งชื่อเป็นชื่อชนิดภาษาไทย (เตะมุมรุก 1) ตัดชื่อชนิดออก ไม่ให้ซ้ำกับชื่อหมวด
  const spTopic = t => { t = (t || '').trim(); for (const o of Object.keys(OLDKIND)) if (t.startsWith(o)) return t.slice(o.length).trim(); return t; };
  const spTitle = (k, t) => [k === 'other' ? '' : SPCAT[spKind(k)], spTopic(t)].filter(Boolean).join(' ') || 'Set piece';
  function spOpts(ps) {
    const th = getComputedStyle(document.documentElement);
    return {players: Object.fromEntries(ps.map(p => [p.id, {lab: p.pos || '', name: p.name}])), logo: LOGO,
            ring: th.getPropertyValue('--sp-accent').trim(),
            dark: th.getPropertyValue('--token').trim(), labelColor: th.getPropertyValue('--token-text').trim(),
            pitch: th.getPropertyValue('--pitch').trim(), opp: th.getPropertyValue('--sp-opp').trim(), run: th.getPropertyValue('--sp-run').trim(), font: th.getPropertyValue('--font').trim(),
            playerOptions: ps.map(p => `<option value="${p.id}">${esc(p.name)}${p.pos ? ' (' + p.pos + ')' : ''}</option>`).join('')};
  }
  // ตำแหน่งเริ่มต้นตามชนิด (พิกัดสไลด์ 1920x1080 ประตูอยู่ด้านล่าง)
  function template(kind) {
    const atk = /att|throw/.test(kind), corner = /corner/.test(kind);
    const items = [];
    if (corner) {
      items.push({k: 'ball', x: 1660, y: 975});
      if (atk) {
        for (const [x, y, lab] of [[1640, 950, 'CAM'], [880, 640, 'CB'], [1050, 620, 'ST'], [760, 760, 'RCB'], [1150, 760, 'LCB'], [945, 470, 'CM'], [1300, 600, 'CAM']])
          items.push({k: 'us', x, y, lab});
        for (const [x, y] of [[950, 960], [1120, 900], [900, 860], [1010, 800], [800, 820]]) items.push({k: 'opp', x, y});
      } else {
        items.push({k: 'gk', x: 945, y: 960, lab: 'GK'});
        for (const [x, y, lab] of [[1080, 900, 'CB'], [900, 880, 'LCB'], [1180, 840, 'RCB'], [1010, 790, 'ST'], [1500, 880, 'RW'], [945, 470, 'CAM']])
          items.push({k: 'us', x, y, lab});
        for (const [x, y] of [[1640, 950], [880, 700], [1050, 690], [760, 780]]) items.push({k: 'opp', x, y});
      }
    } else {
      items.push({k: 'ball', x: 945, y: 420});
      if (atk) {
        for (const [x, y, lab] of [[920, 400, 'CAM'], [800, 540, 'ST'], [1080, 520, 'CB'], [1250, 560, 'RCB'], [650, 560, 'CAM']])
          items.push({k: 'us', x, y, lab});
        for (const [x, y] of [[880, 600], [950, 600], [1020, 600], [1090, 600]]) items.push({k: 'opp', x, y});
        items.push({k: 'opp', x: 945, y: 960, lab: 'GK'});
      } else {
        items.push({k: 'gk', x: 945, y: 960, lab: 'GK'});
        for (const [x, y, lab] of [[870, 600, 'ST'], [940, 600, 'CAM'], [1010, 600, 'CAM'], [1080, 600, 'CM']]) items.push({k: 'us', x, y, lab});
        for (const [x, y] of [[920, 400], [800, 540], [1080, 520]]) items.push({k: 'opp', x, y});
      }
    }
    return {items, arrows: [], box: {lines: []}};
  }

  // ใส่ชื่อให้ตัวที่ยังว่าง โดยจับตำแหน่งบนตัวกับไลน์อัพล่าสุด (ไม่มีค่อยใช้ตำแหน่งหลักในรายชื่อ)
  function fillNames(data, ps, lineups) {
    const last = (lineups || []).find(l => Object.keys(l.slots || {}).length);
    const pool = [];
    if (last) for (const sl of SHEETS.SLOTS) if (last.slots[sl.k] != null) pool.push({pos: sl.pos, id: last.slots[sl.k]});
    for (const p of ps) if (p.pos && !pool.find(x => x.id === p.id)) pool.push({pos: p.pos, id: p.id, bench: true});
    const used = new Set(data.items.filter(it => it.pid != null).map(it => it.pid));
    let n = 0;
    for (const it of data.items) {
      if ((it.k !== 'us' && it.k !== 'gk') || it.pid != null) continue;
      const want = it.k === 'gk' ? 'GK' : (it.lab || '').toUpperCase();
      const m = pool.find(x => !used.has(x.id) && x.pos === want) ||
                pool.find(x => !used.has(x.id) && !x.bench && want.endsWith(x.pos.replace(/^[LR]/, '')) && x.pos !== 'GK');
      if (m) { it.pid = m.id; used.add(m.id); n++; }
    }
    // ตัวที่เพิ่มเองไม่มีตำแหน่งให้จับ ใส่คนในไลน์อัพที่ยังไม่ได้อยู่ในใบ
    for (const it of data.items) {
      if (it.k !== 'us' || it.pid != null || it.lab) continue;
      const m = pool.find(x => !used.has(x.id) && !x.bench && x.pos !== 'GK');
      if (m) { it.pid = m.id; used.add(m.id); n++; }
    }
    return n;
  }

  async function setpieces() {
    const [list, ps] = await Promise.all([api('setpieces'), api('players')]);
    list.forEach(x => x.kind = spKind(x.kind));
    app.innerHTML = `
      <div class="row"><h1>เซ็ตพีซ</h1><span class="sp"></span><span class="muted">${list.length} ใบ</span></div>
      <p class="small muted">${RO ? 'กดที่ใบเพื่อดูใหญ่' : 'แยกตามหมวด กดช่อง "+ ใบใหม่" ในหมวดที่ต้องการ ตั้งแค่หัวข้อ ชื่อหมวดขึ้นหน้าให้เอง'}</p>
      ${RO && !list.length ? '<div class="msg">ยังไม่มีใบเซ็ตพีซ</div>' : ''}
      ${SPCATS.map(([k, lab]) => {
        const rows = list.filter(x => x.kind === k);
        if (RO && !rows.length) return '';
        return `<h2 class="spcat">${esc(lab)} <span class="muted small">${rows.length} ใบ</span></h2>
        <div class="spgrid">${rows.map(x => `<div class="spcard card">
            <a href="#/setpiece/${x.id}" data-sp="${x.id}" title="${RO ? 'กดเพื่อดูใหญ่' : 'คลิกเพื่อแก้'}"></a>
            <div class="row" style="margin-top:8px"><span class="ti">${esc(spTitle(k, x.title))}</span><span class="sp"></span>
              ${RO ? '' : `<button class="btn sm" data-dup="${x.id}">ทำสำเนา</button>`}</div></div>`).join('')}
          ${RO ? '' : `<button class="spnew" data-new="${k}"><b>+ ใบใหม่</b><span class="small muted">${esc(lab)}</span></button>`}
        </div>`;
      }).join('')}`;
    const o = spOpts(ps);
    list.forEach(x => $(`[data-sp="${x.id}"]`).appendChild(SP.render(Object.assign({}, x.data, {title: spTitle(x.kind, x.title)}), o)));
    $$('[data-new]').forEach(b => b.onclick = async () => {
      const k = b.dataset.new;
      try {
        const d = Object.assign(template(k), {title: spTitle(k, '')});
        fillNames(d, ps, await api('lineups'));
        const r = await api('setpieces', {method: 'POST', body: {title: '', kind: k, data: d}});
        location.hash = '#/setpiece/' + r.id;
      } catch (e) { err(e); }
    });
    $$('[data-dup]').forEach(b => b.onclick = async () => {
      const x = list.find(y => y.id === +b.dataset.dup);
      const t = x.title ? x.title + ' (สำเนา)' : 'สำเนา';
      try { await api('setpieces', {method: 'POST', body: {title: t, kind: x.kind, data: x.data}}); toast('ทำสำเนาแล้ว'); setpieces(); }
      catch (e) { err(e); }
    });
  }

  async function setpieceView(id) {
    const [list, ps] = await Promise.all([api('setpieces'), api('players')]);
    const s = list.find(x => x.id === +id);
    if (!s) throw new Error('ไม่พบใบเซ็ตพีซนี้');
    const data = Object.assign({items: [], arrows: [], box: {lines: []}}, s.data, {title: spTitle(s.kind, s.title)});
    const mk = () => SP.render(data, spOpts(ps));
    app.innerHTML = `<div class="row noprint"><a href="#/setpieces" class="btn sm">กลับ</a><h1 style="margin:0">${esc(data.title)}</h1>
        <span class="sp"></span>${RO ? '' : '<button class="btn" id="toplan">ส่งเข้าเกมแพลน</button>'}<button class="btn" id="png">บันทึกเป็นรูป</button></div>
      <div class="sp-host printme" id="host" style="margin-top:14px"></div>`;
    $('#host').appendChild(mk());
    if (!RO) $('#toplan').onclick = () => sendPlan({kind: 'setpiece', title: data.title, sp: JSON.parse(JSON.stringify(data))});
    $('#png').onclick = () => SHEETS.png(mk(), `KC ${data.title}.png`, 1).catch(err);
  }

  async function setpiece(id) {
    const [list, ps] = await Promise.all([api('setpieces'), api('players')]);
    const s = list.find(x => x.id === +id);
    if (!s) throw new Error('ไม่พบใบเซ็ตพีซนี้');
    s.kind = spKind(s.kind);
    const data = Object.assign({items: [], arrows: [], box: {lines: []}}, s.data, {title: spTitle(s.kind, s.title)});
    let dirty = false;
    app.innerHTML = `
      <div class="row noprint"><a href="#/setpieces" class="btn sm">กลับ</a><h1 style="margin:0" id="h1">${esc(data.title)}</h1></div>
      <div class="grid2" style="margin-top:14px">
        <div><div class="toolbar noprint" id="tools">
            <button class="btn sm" data-tool="us">+ ผู้เล่นเรา</button><button class="btn sm" data-tool="gk">+ ผู้รักษาประตู</button>
            <button class="btn sm" data-tool="opp">+ คู่แข่ง</button><button class="btn sm" data-tool="ball">+ ลูกบอล</button>
            <button class="btn sm" data-tool="a:run">ลูกศรวิ่ง</button><button class="btn sm" data-tool="a:pass">ลูกศรส่งบอล</button></div>
          <div class="sp-host printme" id="host"></div></div>
        <div class="stack noprint">
          <div class="card" id="panel"></div>
          <div class="card">
            <label class="f" style="margin-top:0">หมวด<select id="kind">${SPCATS.map(([k, l]) => `<option value="${k}" ${k === s.kind ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            <label class="f">หัวข้อ (ไม่ต้องพิมพ์ชื่อหมวด เช่น 2Block, Short, Near post)<input id="title" maxlength="60" value="${esc(spTopic(s.title))}"></label>
            <div class="f small muted" style="margin-top:10px">บนตัวผู้เล่น</div>
            <div class="chips"><label><input type="radio" name="spshow" value="name" ${data.show !== 'pos' ? 'checked' : ''}> ชื่อ</label>
              <label><input type="radio" name="spshow" value="pos" ${data.show === 'pos' ? 'checked' : ''}> ตำแหน่ง</label></div>
            <button class="btn sm" id="fill" style="margin-top:10px">ใส่ชื่อตามไลน์อัพล่าสุด</button>
            <div class="small muted">เติมเฉพาะตัวที่ยังไม่มีชื่อ จับจากตำแหน่งบนตัว ตัวที่เพิ่มเองจะได้คนในไลน์อัพที่ยังไม่อยู่ในใบ</div>
            <label class="f">กล่องข้อความมุมขวา (บรรทัดละข้อ ขึ้นต้นด้วยเลขจะมีเส้นให้เขียนต่อ)<textarea id="box" rows="4">${esc((data.box.lines || []).join('\n'))}</textarea></label>
          </div>
          <div class="card"><div class="row"><button class="btn pri" id="save">บันทึก</button>
            <button class="btn" id="png">บันทึกเป็นรูป</button><button class="btn" id="print">พิมพ์</button><button class="btn" id="toplan">ส่งเข้าเกมแพลน</button>
            <span class="sp"></span><button class="btn danger sm" id="del">ลบ</button></div>
            <div class="small muted" id="st" style="margin-top:6px">บันทึกแล้ว</div></div>
        </div></div>`;
    const o = Object.assign(spOpts(ps), {toolbar: $('#tools'), panel: $('#panel'), titleInput: $('#title'), boxInput: $('#box')});
    const ed = SP.editor($('#host'), data, o, () => { dirty = true; $('#st').textContent = 'ยังไม่ได้บันทึก'; });
    const retitle = () => { data.title = spTitle($('#kind').value, $('#title').value); $('#h1').textContent = data.title; ed.changed(); };
    $('#title').oninput = retitle;
    $('#box').oninput = e => { data.box = {lines: e.target.value.split('\n')}; ed.changed(); };
    $('#kind').onchange = retitle;
    $$('input[name=spshow]').forEach(r => r.onchange = () => { data.show = r.value; ed.changed(); });
    $('#fill').onclick = async () => {
      const n = fillNames(data, ps, await api('lineups'));
      if (n) { ed.redraw(); ed.changed(); }
      toast(n ? `ใส่ชื่อแล้ว ${n} คน กดบันทึกเพื่อเก็บ` : 'ไม่มีตัวที่ว่างหรือหาคนตำแหน่งตรงไม่เจอ');
    };
    $('#save').onclick = async () => {
      try {
        await api('setpieces/' + s.id, {method: 'PUT', body: {title: $('#title').value, kind: $('#kind').value, data}});
        dirty = false; $('#st').textContent = 'บันทึกแล้ว'; toast('บันทึกแล้ว');
      } catch (e) { err(e); }
    };
    $('#png').onclick = () => SHEETS.png(SP.render(data, spOpts(ps)), `KC ${data.title}.png`, 1).catch(err);
    $('#toplan').onclick = () => sendPlan({kind: 'setpiece', title: data.title, sp: JSON.parse(JSON.stringify(data))});
    $('#print').onclick = () => {
      const host = $('#host'), keep = host.innerHTML;
      host.innerHTML = ''; host.appendChild(SP.render(data, spOpts(ps)));
      setTimeout(() => { window.print(); setpiece(id); }, 50);
    };
    $('#del').onclick = async () => {
      if (!confirm(`ลบ ${data.title}?`)) return;
      await api('setpieces/' + s.id, {method: 'DELETE'}); location.hash = '#/setpieces';
    };
    window.onbeforeunload = () => dirty ? true : undefined;
  }

  // ── ตารางคะแนน ──────────────────────────────────────────────────────
  async function standings(pick) {
    const [cfg, cs] = await Promise.all([api('settings'), getComps()]);
    const byKey = Object.fromEntries(cs.map(c => [c.key, c]));
    const keys = pick ? [pick] : cfg.tracked;
    const ours = new Set([...cfg.tel_names, ...cfg.ftl_names].map(n => n.toLowerCase()));
    app.innerHTML = `
      <div class="row"><h1>ตารางคะแนน</h1><span class="sp"></span>
        ${RO ? '' : `<select id="other"><option value="">รายการที่ทีมเราแข่ง</option>${compOptions(cs, pick)}</select>`}</div>
      ${keys.length ? '' : '<div class="msg">ยังไม่ได้เลือกรายการแข่งของทีม ไปที่หน้าตั้งค่า</div>'}
      <div id="list" class="stack"></div>`;
    if (!RO) $('#other').onchange = e => { location.hash = '#/standings' + (e.target.value ? '/' + encodeURIComponent(e.target.value) : ''); };
    for (const key of keys) {
      const c = byKey[key] || {name: key};
      const box = document.createElement('div');
      box.className = 'card';
      box.innerHTML = `<div class="row noprint"><b>${esc(compLabel(c))}</b><span class="sp"></span><span class="small muted" data-t></span>
        ${RO ? '' : '<button class="btn sm" data-r>ดึงใหม่</button>'}<button class="btn sm" data-png>บันทึกเป็นรูป</button></div>
        <div class="graphic" style="margin-top:10px"><p class="muted">กำลังโหลด...</p></div><div data-fx></div>`;
      $('#list').appendChild(box);
      const load = async force => {
        try {
          const [st, fx] = await Promise.all([api(`standings/${encodeURIComponent(key)}?force=${force ? 1 : 0}`),
                                               api(`fixtures/${encodeURIComponent(key)}?force=${force ? 1 : 0}`)]);
          const rows = st.rows.map(r => Object.assign({}, r, {logo: !r.logo ? null : RO ? r.logo : '/api/img?u=' + encodeURIComponent(r.logo)}));
          const params = {title: c.name, sub: c.league, rows, ours, t: st.t, logo: LOGO,
                          source: key.startsWith('tel') ? 'telsuperleague.com' : 'ftleagues.com'};
          const g = $('.graphic', box); g.innerHTML = ''; g.appendChild(SHEETS.standings(params));
          if (!RO) $$('[data-team]', g).forEach(x => { if (!ours.has(x.dataset.team.toLowerCase())) x.onclick = () => { location.hash = rvHref(x.dataset.team); }; });
          $('[data-t]', box).textContent = 'ข้อมูล ณ ' + when(st.t);
          $('[data-png]', box).onclick = () => SHEETS.png(SHEETS.standings(params), `ตารางคะแนน ${c.name}.png`).catch(err);
          const club = n => ours.has(n.toLowerCase()) ? esc(n) : rv(n, esc(n));
          const mine = fx.rows.filter(m => ours.has(m.home.toLowerCase()) || ours.has(m.away.toLowerCase()));
          $('[data-fx]', box).innerHTML = mine.length ? `<h2>นัดของเรา</h2><div class="tablewrap"><table class="t"><tbody>${mine.map(m => `<tr>
            <td>${m.md ? `<b>MD${m.md}</b>` : ''}</td><td>${thDate(m.date)}</td><td>${m.time}</td><td class="n">${club(m.home)}</td>
            <td style="text-align:center"><b>${m.played ? `${m.hs} - ${m.as}` : m.post ? '<span class="tag">เลื่อนการแข่ง</span>' : 'vs'}</b></td><td>${club(m.away)}</td></tr>`).join('')}</tbody></table></div>` : '';
        } catch (e) { $('.graphic', box).innerHTML = `<div class="msg err">${esc(e.message)}</div>`; }
      };
      if (!RO) $('[data-r]', box).onclick = () => load(true);
      load(false);
    }
  }

  function compOptions(cs, sel) {
    const groups = {};
    cs.slice().sort((a, b) => (b.active - a.active) || (b.order - a.order)).forEach(c => {
      const g = (c.src === 'tel' ? 'TEL Super League' : 'FTLeagues') + (c.active ? ' (กำลังแข่ง)' : '');
      (groups[g] = groups[g] || []).push(c);
    });
    return Object.entries(groups).map(([g, L]) => `<optgroup label="${esc(g)}">${L.map(c =>
      `<option value="${esc(c.key)}" ${c.key === sel ? 'selected' : ''}>${esc(compLabel(c))}</option>`).join('')}</optgroup>`).join('');
  }

  // ── ตารางสถิตินักเตะ (ใช้ทั้งหน้าทีมเราและสเกาต์) ──────────────────────
  const COLS = [['name', 'นักเตะ'], ['club', 'ทีม'], ['pos', 'ตำแหน่ง'], ['apps', 'นัด', 1], ['rat', 'เรตติ้ง', 1], ['g', 'ประตู', 1],
                ['a', 'แอสซิสต์', 1], ['sht', 'ยิงตรงกรอบ', 1], ['pas', 'ส่งสำเร็จ', 1], ['pas_pct', 'ส่ง %', 1], ['tck', 'แทกเกิล', 1], ['sav', 'เซฟ', 1]];
  function statTable(host, rows, opt) {
    opt = opt || {};
    let sort = opt.sort || 'rat', dir = -1;
    const cols = (opt.cols || COLS).filter(c => !(opt.hide || []).includes(c[0]) && !(c[0] === 'apps' && rows.every(r => r.apps == null)));
    function draw() {
      const R = rows.slice().sort((a, b) => {
        const x = a[sort], y = b[sort];
        if (typeof x === 'string' || typeof y === 'string') return dir * String(x || '').localeCompare(String(y || ''));
        return dir * ((x == null ? -1 : x) - (y == null ? -1 : y));
      });
      host.innerHTML = `<div class="tablewrap"><table class="t"><thead><tr>${cols.map(([k, l, n]) =>
        `<th class="sort ${n ? 'n' : ''} ${k === sort ? 'sorted' : ''}" data-k="${k}">${l}</th>`).join('')}</tr></thead>
        <tbody>${R.map(r => `<tr>${cols.map(([k, , n]) => {
          let v = r[k];
          const fm = (cols.find(c => c[0] === k) || [])[3];
          if (fm) v = fm(r);
          else if (k === 'name') v = `<b>${esc(r.name)}</b>${r.ea && r.ea !== r.name ? ` <span class="small muted">${esc(r.ea)}</span>` : ''}` +
            (opt.roster ? (r.player_id ? (r.roster_name !== r.name ? ` <span class="tag main">${esc(r.roster_name)}</span>` : '') : ' <span class="tag">ไม่อยู่ในรายชื่อ</span>') : '');
          else if (k === 'rat') v = v == null ? '-' : Number(v).toFixed(2);
          else if (k === 'win') v = Math.round(v) + '%';
          else if (['pas_pct', 'sht_pct'].includes(k)) v = v ? Math.round(v) + '%' : '-';
          else if (v == null || v === '') v = '-';
          else v = esc(v);
          return `<td class="${n ? 'n' : ''}">${v}</td>`;
        }).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="muted">${opt.empty || 'ไม่มีข้อมูล'}</td></tr>`}</tbody></table></div>`;
      $$('th[data-k]', host).forEach(th => th.onclick = () => {
        if (sort === th.dataset.k) dir = -dir; else { sort = th.dataset.k; dir = ['name', 'club', 'pos'].includes(sort) ? 1 : -1; }
        draw();
      });
    }
    draw();
  }

  // ── สถิติทีมเรา ─────────────────────────────────────────────────────
  // แถบเดียวของหมวดสถิติ: ตัวเลขทีมเรา (เว็บลีก ในเกม) กับหน้าวิเคราะห์เทียบทั้งลีก
  const statTabs = on => {
    on = on === true ? 'ea' : on === false ? 'league' : on;
    const t = (k, href, l) => `<a class="btn ${on === k ? 'on' : ''}" href="${href}">${l}</a>`;
    return `<div class="row"><h1>สถิติทีมเรา</h1><span class="sp"></span>
    ${t('league', '#/stats', 'แข่งลีก')}${t('match', '#/stats/match', 'รายคนรายนัด')}${t('ea', '#/stats/ea/friendly', 'ในเกม Clubs')}${t('team', '#/analysis/team', 'วิเคราะห์ทีม') + t('player', '#/analysis/player', 'วิเคราะห์นักเตะ') + (RO ? '' : t('height', '#/stats/height', 'ความสูง'))}`;
  };
  const EACOLS = [['name', 'นักเตะ'], ['pos', 'ตำแหน่ง'], ['apps', 'นัด', 1], ['rat', 'เรตติ้ง', 1], ['g', 'ประตู', 1], ['a', 'แอสซิสต์', 1], ['win', 'ชนะ %', 1],
                  ['sht_pct', 'ยิงแม่น %', 1], ['pas_pct', 'ส่ง %', 1], ['tck', 'แทกเกิล', 1], ['mom', 'MOM', 1]];
  const RES = {W: 'ชนะ', D: 'เสมอ', L: 'แพ้'};
  // สถิติในเกมแบบแยกหมวด [ช่อง, หัวตาราง, ตัวเลข, วิธีแสดง, มีเฉพาะลีกในเกม]
  const of = (a, b) => r => r[b] ? `${r[a]}/${r[b]}` : '0', pc = k => r => r[k] == null ? '-' : Math.round(r[k]) + '%', d1 = k => r => r[k] == null ? '-' : r[k].toFixed(1);
  const EAG = [
    ['ภาพรวม', [['rat', 'เรตติ้ง', 1, r => r.rat.toFixed(2)], ['min', 'นาที', 1], ['g', 'ประตู', 1], ['a', 'แอสซิสต์', 1], ['ga_', 'ประตู+แอสซิสต์', 1], ['a2', 'ส่งก่อนแอสซิสต์', 1, null, 1], ['mom', 'MOM', 1], ['yel', 'ใบเหลือง', 1, null, 1], ['red', 'ใบแดง', 1]]],
    ['ยิง', [['sh', 'ยิง', 1], ['on', 'ตรงกรอบ', 1, null, 1], ['on_p', 'ตรงกรอบ %', 1, pc('on_p'), 1], ['inb', 'ยิงในกรอบเขต', 1, null, 1], ['out', 'ยิงนอกกรอบเขต', 1, null, 1], ['g', 'ประตู', 1], ['g_p', 'ยิงเป็นประตู %', 1, pc('g_p')]]],
    ['ส่งบอล', [['pm', 'ส่งสำเร็จ', 1, of('pm', 'pa')], ['pas_p', 'ส่ง %', 1, pc('pas_p')], ['pm90', 'สำเร็จต่อนัด', 1, d1('pm90')], ['s1', 'สั้น', 1, of('s1', 'sA'), 1], ['m1', 'กลาง', 1, of('m1', 'mA'), 1], ['l1', 'ยาว', 1, of('l1', 'lA'), 1], ['f1', 'ไปข้างหน้า', 1, of('f1', 'fA'), 1],
      ['thr', 'ทะลุช่อง', 1, null, 1], ['one', 'จังหวะเดียว', 1, null, 1], ['swi', 'เปลี่ยนแกน', 1, null, 1], ['crs', 'ครอสสำเร็จ', 1, null, 1]]],
    ['ครองบอล', [['beat', 'เลี้ยงผ่าน', 1], ['fwon', 'ถูกฟาวล์', 1], ['lo', 'เสียบอลรวม', 1], ['lo1', 'เสียแดนหลัง', 1], ['lo2', 'เสียแดนกลาง', 1], ['lo3', 'เสียแดนหน้า', 1], ['good', 'เลือกส่งดี', 1], ['els', 'ควรส่งทางอื่น', 1]], 1],
    ['เกมรับ', [['tm', 'แทกเกิลสำเร็จ', 1, of('tm', 'ta')], ['tm_p', 'แทกเกิล %', 1, pc('tm_p')], ['tm90', 'สำเร็จต่อนัด', 1, d1('tm90')], ['int', 'ตัดบอล', 1, null, 1], ['air', 'โหม่งชนะ', 1, null, 1], ['wo', 'แย่งบอลได้รวม', 1, null, 1], ['wo1', 'ได้แดนหลัง', 1, null, 1], ['wo2', 'ได้แดนกลาง', 1, null, 1], ['wo3', 'ได้แดนหน้า', 1, null, 1], ['foul', 'ฟาวล์', 1, null, 1]]],
    ['ยืนตำแหน่ง', [['ok_p', 'ยืนถูกตำแหน่ง %', 1, pc('ok_p')], ['ok', 'ยืนถูก (ครั้ง)', 1], ['oop', 'หลุดตำแหน่ง (ครั้ง)', 1]], 1],
    ['ผู้รักษาประตู', [['sav', 'เซฟ', 1], ['gc', 'เสียประตู', 1], ['sav_p', 'เซฟ %', 1, pc('sav_p')], ['sdir', 'พุ่งถูกทาง', 1], ['sdive', 'พุ่งรับ', 1], ['sref', 'ปฏิกิริยา', 1], ['scrs', 'ตัดครอส', 1], ['spun', 'ชก', 1], ['spar', 'ปัด', 1]], 0, r => r.pos === 'ผู้รักษาประตู'],
  ];
  const SUMS = ['g', 'a', 'sh', 'pm', 'pa', 'tm', 'ta', 'sav', 'gc', 'mom', 'red', 'sec', 'sdive', 'scrs', 'sdir', 'spar', 'spun', 'sref', 'on', 'off', 'inb', 'out', 'a2', 's1', 's0', 'm1', 'm0', 'l1', 'l0', 'f1', 'f0', 'thr', 'crs', 'swi', 'one',
                'beat', 'fwon', 'lo1', 'lo2', 'lo3', 'int', 'air', 'foul', 'yel', 'wo1', 'wo2', 'wo3', 'ok', 'oop', 'good', 'els'];
  function total(list) {
    const o = {apps: list.length};
    SUMS.forEach(k => { if (list.some(p => p[k] != null)) o[k] = list.reduce((s, p) => s + (p[k] || 0), 0); });
    const p = (a, b) => b ? a / b * 100 : null;
    return Object.assign(o, {min: Math.round((o.sec || 0) / 60), ga_: o.g + o.a, g_p: p(o.g, o.sh), pas_p: p(o.pm, o.pa), tm_p: p(o.tm, o.ta), sav_p: p(o.sav, o.sav + o.gc),
      pm90: o.pm / o.apps, tm90: o.tm / o.apps, on_p: p(o.on, o.on + o.off), ok_p: p(o.ok, o.ok + o.oop)},
      o.ok == null ? {} : {sA: o.s1 + o.s0, mA: o.m1 + o.m0, lA: o.l1 + o.l0, fA: o.f1 + o.f0, lo: o.lo1 + o.lo2 + o.lo3, wo: o.wo1 + o.wo2 + o.wo3});
  }
  function sumPlayers(ms, members) {
    const by = {}, who = Object.fromEntries(members.map(m => [m.ea, m])), most = a => Object.entries(a.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).sort((x, y) => y[1] - x[1])[0][0];
    ms.forEach(m => m.players.forEach(p => (by[p.ea] = by[p.ea] || []).push(p)));
    return Object.entries(by).map(([ea, l]) => Object.assign(total(l), {ea, name: ea, pos: most(l.map(p => p.pos)), rat: l.reduce((s, p) => s + p.rat, 0) / l.length,
      player_id: (who[ea] || {}).player_id, roster_name: (who[ea] || {}).roster_name}));
  }
  // ตารางเดียวเปลี่ยนหมวดได้ ใช้ทั้งยอดรวมและรายแมตช์
  function eaTable(host, rows, one, open, away) {
    const deep = rows.some(r => r.ok != null), gs = EAG.filter(g => deep || !g[2]);
    const put = (box, g) => {
      const cols = g[1].filter(c => (deep || !c[4]) && !(one && c[0].endsWith('90')));
      statTable(box, rows.filter(g[3] || (() => true)), {cols: [['name', 'นักเตะ'], ['pos', 'ตำแหน่ง'], ...(away ? [['arch', 'บิลด์']] : []), ...(one ? [] : [['apps', 'นัด', 1]]), ...cols], sort: cols[0][0], roster: !away, empty: 'ไม่มีผู้รักษาประตูที่เป็นคนเล่นเอง'});
    };
    if (open) {   // กางทุกหมวดต่อกัน ปุ่มด้านบนไว้เลื่อนไปหา
      host.innerHTML = `<div class="row eacat">${gs.map((g, i) => `<button class="btn sm" data-g="${i}">${g[0]}</button>`).join('')}</div>${gs.map((g, i) => `<section data-s="${i}"><h3>${g[0]}</h3><div></div></section>`).join('')}`;
      gs.forEach((g, i) => put($(`[data-s="${i}"] > div`, host), g));
      $$('[data-g]', host).forEach(b => b.onclick = () => $(`[data-s="${b.dataset.g}"]`, host).scrollIntoView({behavior: 'smooth', block: 'start'}));
      return;
    }
    host.innerHTML = `<div class="row eacat">${gs.map((g, i) => `<button class="btn sm" data-g="${i}">${g[0]}</button>`).join('')}</div><div></div>`;
    const show = i => {
      $$('[data-g]', host).forEach(b => b.classList.toggle('on', +b.dataset.g === i));
      put(host.lastElementChild, gs[i]);
    };
    $$('[data-g]', host).forEach(b => b.onclick = () => show(+b.dataset.g));
    show(0);
  }
  // สถิติทีมจากหน้า Summary ในคลิปถ่ายทอด ใช้ได้ทั้งนัดเดียวและเฉลี่ยหลายนัด
  const VODROWS = [['ครองบอล', 'poss', '%'], ['xG', 'xg', 'x'], ['ยิง', 'shots'], ['ยิงเข้ากรอบ', 'shot_pct', '%'], ['ผ่านบอล', 'passes'], ['ส่งแม่น', 'pass_pct', '%'],
    ['เลี้ยงผ่านสำเร็จ', 'drib_pct', '%'], ['แทกเกิล', 'tackles'], ['แทกเกิลสำเร็จ', 'tackles_won'], ['ตัดบอล', 'inter'], ['เวลาแย่งบอลคืน (วินาที)', 'recov', 's'],
    ['เซฟ', 'saves'], ['ฟาวล์', 'fouls'], ['เตะมุม', 'corners'], ['ล้ำหน้า', 'offsides'], ['ใบเหลือง', 'yellow']];
  function vodBox(vs, name, left) {
    const avg = (side, k) => { const xs = vs.map(v => v[side][k]).filter(x => x != null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
    const many = vs.length > 1, F = (v, u) => v == null ? '-' : u === 'x' ? v.toFixed(2) : u === '%' ? Math.round(v) + '%' : many ? v.toFixed(1) : v;
    return `<div class="eavs"><div class="h"><b>${esc(left || 'เรา')}</b><span></span><b>${esc(name)}</b></div>${VODROWS.map(([l, k, u]) => {
      const x = avg('us', k), y = avg('them', k);
      if (x == null && y == null) return '';
      const t = (x || 0) + (y || 0) || 1, low = k === 'recov' || k === 'fouls' || k === 'yellow';
      return `<div><b>${F(x, u)}</b><span>${l}<i><u style="width:${(low ? (y || 0) : (x || 0)) / t * 100}%"></u></i></span><b>${F(y, u)}</b></div>`;
    }).join('')}</div>`;
  }
  const vodLink = m => `https://www.youtube.com/watch?v=${m.vod.vid}&t=${Math.max(0, Math.floor(m.vod.pos) - 3)}s`;
  function vodCard(m) {
    const v = m.vod;
    if (!v) return '';
    const warn = v.status === 'check' ? `<div class="msg err">ตัวเลขชุดนี้อ่านไม่ผ่านการเช็ก (${esc((v.why || []).join(', '))}) ดูเทียบกับภาพก่อนใช้</div>` : '';
    return `<h3>สถิติทีมจากหน้าจอหลังเกม</h3>${warn}${vodBox([v], m.opp)}
      <p class="small muted">อ่านจากคลิปถ่ายทอด <a href="${vodLink(m)}" target="_blank" rel="noopener">เปิดคลิปตรงหน้าสถิติ</a>${RO ? '' : ` หรือ <a href="/api/vodframe/${m.id}" target="_blank">ดูภาพที่อ่าน</a>`}</p>`;
  }
  function versus(ms, name, left) {   // หลายนัด = เฉลี่ยต่อนัด
    const a = total(ms.flatMap(m => m.players)), b = total(ms.map(m => m.them)), deep = a.ok != null && b.ok != null, P = v => v == null ? '-' : Math.round(v) + '%';
    const N = v => ms.length > 1 ? ((v || 0) / ms.length).toFixed(1) : v;
    const R = [['ยิง', a.sh, b.sh], ['ส่งสำเร็จ', a.pm, b.pm], ['ส่งแม่น', a.pas_p, b.pas_p, 1], ['แทกเกิลสำเร็จ', a.tm, b.tm], ['เซฟ', a.sav, b.sav]];
    if (deep) R.splice(1, 0, ['ยิงตรงกรอบ', a.on, b.on]), R.push(['ตัดบอล', a.int, b.int], ['ส่งทะลุช่อง', a.thr, b.thr], ['เลี้ยงผ่าน', a.beat, b.beat], ['โหม่งชนะ', a.air, b.air], ['แย่งบอลได้แดนหน้า', a.wo3, b.wo3], ['เสียบอลแดนหลัง', a.lo1, b.lo1], ['ยืนถูกตำแหน่ง', a.ok_p, b.ok_p, 1]);
    return `<div class="eavs"><div class="h"><b>${esc(left || 'เรา')}</b><span></span><b>${esc(name)}</b></div>${R.map(([l, x, y, p]) => {
      const t = (x || 0) + (y || 0) || 1;
      return `<div><b>${p ? P(x) : N(x)}</b><span>${l}<i><u style="width:${(x || 0) / t * 100}%"></u></i></span><b>${p ? P(y) : N(y)}</b></div>`;
    }).join('')}</div>`;
  }
  // สถิติในเกมจาก EA (ea.py): friendly = โหมดที่ใช้แข่งลีก, league = ลีกในเกม ละเอียดกว่า
  async function eaStats(mode, keepAll, mid) {
    const d = await api('ea'), c = d.club, every = mode === 'all', lg = !every && mode !== 'friendly', full = lg ? d.league.filter(m => !m.dnf) : [], ms = lg ? d.league : d.matches;
    const who = Object.fromEntries(d.members.map(m => [m.ea, m]));
    const cnt = r => ms.filter(m => m.res === r).length, sum = k => ms.reduce((s, m) => s + m[k], 0);
    const tiles = !c ? [] : every ? [['แข่ง', c.p], ['ชนะ', c.w], ['เสมอ', c.d], ['แพ้', c.l], ['ยิงได้', c.gf], ['เสีย', c.ga], ['คลีนชีต', c.cs], ['ดิวิชั่น', c.div]]
      : [['แข่ง', ms.length], ['ชนะ', cnt('W')], ['เสมอ', cnt('D')], ['แพ้', cnt('L')], ['ยิงได้', sum('gf')], ['เสีย', sum('ga')], ['คลีนชีต', ms.filter(m => !m.ga).length]];
    const list = ms.map((m, i) => `<details data-m="${i}"><summary><span class="res ${m.res}">${RES[m.res]}</span><b>${m.gf} - ${m.ga}</b>
        <span class="opp">${esc(m.opp)}</span>${m.vod && m.vod.us.xg != null ? `<span class="xg${m.vod.status === 'check' ? ' chk' : ''}">xG ${m.vod.us.xg.toFixed(2)} - ${m.vod.them.xg != null ? m.vod.them.xg.toFixed(2) : '?'}</span>` : ''}${m.comp ? `<span class="tag main">${esc(m.comp)}</span>` : ''}${m.dnf ? '<span class="tag">จบก่อนเวลา</span>' : ''}<span class="small muted">${when(m.t)}</span></summary><div></div></details>`).join('');
    const tab = (k, l) => `<a class="btn sm ${(every ? 'all' : lg ? '' : 'friendly') === k ? 'on' : ''}" href="#/stats/ea${k ? '/' + k : ''}">${l}</a>`;
    // นัดแข่ง TEL/FTL เล่นในโหมด Club friendly จึงเรียกว่านัดแข่งจริง
    app.innerHTML = `${statTabs(true)}${RO ? '' : '<button class="btn sm" id="r">ดึงใหม่</button>'}</div>
      <div class="row">${tab('friendly', 'นัดแข่งจริง')}${tab('', 'ลีกในเกม')}${tab('all', 'รวมทุกโหมด')}
        <span class="sp"></span><span class="small muted">${d.t ? `ข้อมูลในเกม ณ ${when(d.t)}` : ''}</span></div>
      ${d.err ? `<div class="msg err">ดึงจาก EA ไม่ได้ (${esc(d.err)})${d.t ? ' ตัวเลขด้านล่างเป็นของที่เก็บไว้ล่าสุด' : ''}</div>` : ''}
      ${!c ? (d.err ? '' : '<div class="msg">ยังไม่มีข้อมูลจากในเกม</div>') : !every && !ms.length ? `<div class="msg">${lg ? 'ยังไม่มีแมตช์ลีกที่เก็บไว้' : 'ยังไม่มีแมตช์ Club friendly ที่เก็บไว้ แข่งจบแล้วรอสักครู่ กดดึงใหม่ก่อนไปเล่นโหมดอื่น'}</div>` : `
      <div class="eatiles" style="--n:${tiles.length}">${tiles.map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      ${(() => { const vs = ms.filter(m => m.vod && m.vod.status === 'ok').map(m => m.vod); return vs.length ? `<h2>จากหน้าจอหลังเกม <span class="small muted">เฉลี่ยต่อนัด จาก ${vs.length} นัดที่มีคลิปถ่ายทอด</span></h2><div class="card">${vodBox(vs, 'คู่แข่ง')}</div>` : ''; })()}
      ${full.length ? `<h2>ทีมเราเทียบคู่แข่ง <span class="small muted">เฉลี่ยต่อนัด จาก ${full.length} นัดที่แข่งจบ</span></h2><div class="card">${versus(full, 'คู่แข่ง')}</div>` : ''}
      <div class="row"><h2>สถิติรายคน <span class="small muted">${every ? 'ทุกโหมดรวมกัน' : `รวม ${ms.length} นัด`}</span></h2><span class="sp"></span>
        ${every || lg ? `<label class="small"><input type="checkbox" id="all" ${keepAll ? 'checked' : ''}> แสดงคนที่ไม่อยู่ในรายชื่อด้วย</label>` : ''}</div>
      <div id="mem"></div>
      ${every || lg ? '' : '<p class="small muted">โหมดนี้ EA ให้สถิติแค่พื้นฐาน แบบละเอียด เช่น ตัดบอล เสียบอลแดนไหน ยืนถูกตำแหน่ง ดูได้ที่ลีกในเกม</p>'}
      ${lg ? '<p class="small muted">หมวดละเอียดมาจากรหัสที่ชุมชนถอดความหมายไว้ ไม่ใช่คำอธิบายจาก EA ใช้ดูแนวโน้มมากกว่ายึดตัวเลขเป๊ะ</p>' : ''}
      ${every ? '' : `<h2>แมตช์ <span class="small muted">กดที่แมตช์เพื่อดูเทียบสองทีมและรายคน</span></h2><div class="eams">${list}</div>`}
      ${d.missing.length ? `<p class="small muted">ยังไม่เจอในสโมสร: ${d.missing.map(esc).join(', ')} ถ้าใช้ชื่ออื่นในเกม แก้ EA ID ได้ที่หน้ารายชื่อนักเตะ</p>` : ''}`}`;
    const mem = $('#mem');
    if (mem) {
      const ok = m => !$('#all') || $('#all').checked || m.player_id;
      const draw = () => every ? statTable(mem, d.members.filter(ok), {cols: EACOLS, sort: 'apps', roster: true}) : eaTable(mem, sumPlayers(ms, d.members).filter(ok), false, lg);
      if ($('#all')) $('#all').onchange = draw;
      draw();
      $$('[data-m]').forEach(el => el.ontoggle = () => {
        const box = el.lastElementChild, m = ms[+el.dataset.m];
        if (!el.open || box.innerHTML) return;
        box.innerHTML = vodCard(m) + (m.vod ? '<h3>จาก EA</h3>' : '') + versus([m], m.opp) + '<div></div>';
        eaTable(box.lastElementChild, m.players.map(p => Object.assign(total([p]), {ea: p.ea, name: p.ea, pos: p.pos, rat: p.rat, player_id: (who[p.ea] || {}).player_id, roster_name: (who[p.ea] || {}).roster_name})), true);
      });
      const pick = mid && $(`[data-m="${ms.findIndex(m => m.id === mid)}"]`);
      if (pick) { pick.open = true; pick.scrollIntoView({block: 'start'}); }
    }
    if (!RO) $('#r').onclick = async e => {
      const keep = $('#all') && $('#all').checked;
      e.target.disabled = true; e.target.textContent = 'กำลังดึง...';
      const n = await api('ea?force=1').catch(x => { err(x); return {}; });
      await eaStats(mode, keep);
      if (!n.err) toast(n.t === d.t ? 'เพิ่งดึงไปไม่ถึง 15 นาที ใช้ข้อมูลเดิม' : 'ดึงใหม่แล้ว');
    };
  }
  // สถิติรายคนของนัดแข่งจริงทีละนัด เรียงช่องตามที่เว็บลีกใช้ ไว้ให้คนกรอกเปิดดูหรือคัดลอก
  const MCOLS = [['pos', 'ตำแหน่ง'], ['rat', 'เรตติ้ง'], ['g', 'ประตู'], ['a', 'แอสซิสต์'], ['sh', 'ยิง'], ['sh_pct', 'ยิงแม่น %'], ['pas', 'ส่ง'], ['pas_pct', 'ส่งแม่น %'],
    ['tck', 'แทกเกิล'], ['tck_pct', 'แทกเกิล %'], ['sav', 'เซฟ']];
  const MCOLS2 = [['drb', 'เลี้ยง'], ['drb_pct', 'เลี้ยงสำเร็จ %'], ['won', 'ได้บอล'], ['lost', 'เสียบอล'], ['foul', 'ฟาวล์'], ['off', 'ล้ำหน้า'], ['min', 'นาที'], ['dist', 'ระยะวิ่ง (กม.)'], ['spr', 'สปรินต์ (กม.)']];
  async function matchStats(mid) {
    const d = await api('ea'), ms = d.matches.filter(m => m.comp && m.players.length), m = ms.find(x => x.id === mid) || ms[0];
    const head = `${statTabs('match')}</div>`;
    if (!m) { app.innerHTML = head + '<div class="msg">ยังไม่มีนัดแข่งที่เก็บสถิติไว้</div>'; return; }
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const order = ['GK', 'LCB', 'CB', 'RCB', 'LM', 'LCM', 'RCM', 'RM', 'LAM', 'RAM', 'ST', 'ผู้รักษาประตู', 'กองหลัง', 'กองกลาง', 'กองหน้า'];
    const rows = m.players.map(p => Object.assign({ea: p.ea, pos: p.pos, rat: p.rat, g: p.g, a: p.a, sh: p.sh, pas: p.pa, pas_pct: pct(p.pm, p.pa), tck: p.ta, tck_pct: pct(p.tm, p.ta),
      sav: p.sav, min: Math.round(p.sec / 60), mom: p.mom}, (m.perf || {})[p.ea])).sort((x, y) => order.indexOf(x.pos) - order.indexOf(y.pos));
    const cols = m.perf ? [...MCOLS, ...MCOLS2] : MCOLS;
    const val = (r, k) => r[k] == null ? '-' : k === 'rat' || k === 'dist' || k === 'spr' ? r[k].toFixed(1) : r[k];
    app.innerHTML = `${head}
      <div class="card row"><label>นัดแข่ง <select id="mt">${ms.map(x => `<option value="${x.id}" ${x === m ? 'selected' : ''}>${esc(`${thDate(nightOf(x.t))}  พบ ${x.opp}  ${x.gf}-${x.ga}`)}</option>`).join('')}</select></label>
        <span class="sp"></span><button class="btn pri" id="cp">คัดลอกทั้งตาราง</button></div>
      <h2><span class="res ${m.res}">${RES[m.res]}</span> KC CLUB ${m.gf} - ${m.ga} ${esc(m.opp)} <span class="small muted">${esc(m.comp)} ${when(m.t)}</span></h2>
      <div class="tablewrap"><table class="t mstat"><thead><tr><th>EA ID</th>${cols.map(([k, l]) => `<th class="${k === 'pos' ? '' : 'n'}">${l}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr><td><b>${esc(r.ea)}</b>${r.mom ? ' <span class="tag main">MOM</span>' : ''}</td>${cols.map(([k]) => `<td class="${k === 'pos' ? '' : 'n'}">${esc(val(r, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="small muted">${m.perf ? 'ตัวเลขจากหน้า Player Performance ในเกมหลังแข่งจบ' : 'ตัวเลขจาก EA ซึ่งไม่ให้ความแม่นยำการยิง และอาจต่างจากหน้าจอในเกมเล็กน้อย'} ช่องส่งกับแทกเกิลคือจำนวนครั้งทั้งหมด ส่วน % คือที่สำเร็จ</p>`;
    $('#mt').onchange = e => { location.hash = '#/stats/match/' + e.target.value; };
    $('#cp').onclick = async () => {
      try {
        await navigator.clipboard.writeText([['EA ID', ...cols.map(c => c[1])], ...rows.map(r => [r.ea, ...cols.map(([k]) => val(r, k))])].map(l => l.join('\t')).join('\n'));
        toast('คัดลอกแล้ว วางลง Excel หรือ Google Sheets ได้เลย');
      } catch (e) { toast('คัดลอกไม่ได้ ลองลากเลือกตารางแทน'); }
    };
  }
  // ความสูงตัวละครที่จดไว้หลังนัด Friendly มีเฉพาะในเครื่อง
  async function heightStats(mid) {
    const d = await api('heights'), m = d.matches.find(x => x.id === mid) || d.matches[0];
    const POSN = {goalkeeper: 'ผู้รักษาประตู', defender: 'กองหลัง', midfielder: 'กองกลาง', forward: 'กองหน้า'}, ord = Object.keys(POSN);
    const late = (got, t) => { const h = (got - t) / 3600; return h < 1 ? 'จดภายใน 1 ชั่วโมงหลังเกม' : h < 24 ? `จดหลังเกมประมาณ ${Math.round(h)} ชั่วโมง` : `จดหลังเกม ${Math.round(h / 24)} วัน ค่าอาจไม่ใช่ของวันแข่ง`; };
    const chg = (was, h) => was ? `<span class="tag main">${h > was ? 'เพิ่ม' : 'ลด'} ${Math.abs(h - was)} จาก ${was}</span>` : '';
    const side = (name, ps, got) => {
      if (!ps) return `<div><h2>${esc(name)}</h2><div class="msg">ยังดึงความสูงของทีมนี้ไม่ได้</div></div>`;
      const ok = ps.filter(p => p.h), avg = ok.length ? (ok.reduce((s, p) => s + p.h, 0) / ok.length).toFixed(1) : '-';
      return `<div><h2>${esc(name)} <span class="small muted">เฉลี่ย ${avg} ซม.</span></h2><p class="small muted">${late(got, m.t)}</p>
        <div class="tablewrap"><table class="t"><thead><tr><th>EA ID</th><th>ตำแหน่ง</th><th class="n">สูง (ซม.)</th><th>เทียบครั้งก่อน</th></tr></thead>
        <tbody>${ps.slice().sort((a, b) => ord.indexOf(a.pos) - ord.indexOf(b.pos) || (b.h || 0) - (a.h || 0)).map(p => `<tr><td><b>${esc(p.ea)}</b></td><td>${POSN[p.pos] || ''}</td><td class="n">${p.h || '-'}</td><td>${chg(p.was, p.h)}</td></tr>`).join('')}</tbody></table></div></div>`;
    };
    app.innerHTML = `${statTabs('height')}<button class="btn sm" id="r">ดึงใหม่</button></div>
      <p class="small muted">EA ไม่ได้บันทึกความสูงแยกรายนัด แอปจึงจดค่าที่เห็นตอนดึงหลังเกม นัดนอกตารางแข่งให้กดดึงใหม่หลังจบเกมทันที ข้อมูลหน้านี้อยู่ในเครื่อง ไม่ขึ้นเว็บ</p>
      ${d.err ? `<div class="msg err">${esc(d.err)}</div>` : ''}
      ${m ? `<div class="card row"><label>นัด Friendly <select id="mt">${d.matches.map(x => `<option value="${x.id}" ${x === m ? 'selected' : ''}>${esc(`${when(x.t)}  พบ ${x.opp}`)}</option>`).join('')}</select></label></div>
      <div class="grid2">${side('KC CLUB', m.us, m.us_got)}${side(m.opp, m.them, m.them_got)}</div>` : '<div class="msg">ยังไม่มีนัดที่จดไว้ กดดึงใหม่เพื่อเริ่มจด</div>'}
      <h2>ความสูงล่าสุดของทีมเรา</h2>
      <div class="tablewrap"><table class="t"><thead><tr><th>EA ID</th><th class="n">สูง (ซม.)</th><th>ประวัติที่จดได้</th></tr></thead>
      <tbody>${d.ours.map(p => `<tr><td><b>${esc(p.ea)}</b></td><td class="n">${p.h}</td><td class="small">${p.hist.length > 1 ? p.hist.map(x => `${x.h} ซม. ตั้งแต่ ${when(x.t)}`).join('<br>') : '<span class="muted">ยังไม่เคยเปลี่ยน</span>'}</td></tr>`).join('')}</tbody></table></div>`;
    if (m) $('#mt').onchange = e => { location.hash = '#/stats/height/' + e.target.value; };
    $('#r').onclick = async e => {
      e.target.disabled = true; e.target.textContent = 'กำลังดึง...';
      const n = await api('ea?force=1').catch(x => { err(x); return {}; });
      await heightStats();
      if (n.t && !n.err) toast(n.t === d.t ? 'เพิ่งดึงไปไม่ถึง 15 นาที ใช้ข้อมูลเดิม' : 'ดึงใหม่แล้ว');
    };
  }
  async function stats(tab, mode, mid) {
    if (tab === 'match') return matchStats(mode);
    if (tab === 'height' && !RO) return heightStats(mode);
    if (tab === 'ea') return eaStats(mode, false, mid);
    const d = await api('ourstats');
    app.innerHTML = `${statTabs(false)}${RO ? '' : '<button class="btn sm" id="r">ดึงใหม่</button>'}</div>
      <p class="small muted">${RO ? 'ตัวเลขจากเว็บลีก ลีกจะลงสถิติหลังแข่งจบ' : 'ดึงจากเว็บลีก จับคู่กับรายชื่อนักเตะด้วย EA ID ถ้าชื่อในลีกไม่ตรงกับ EA ID ในรายชื่อ จะขึ้นว่าไม่อยู่ในรายชื่อ'}</p>
      ${d.errors.map(e => `<div class="msg err">${esc(e)}</div>`).join('')}
      ${d.comps.length ? '' : '<div class="msg">ยังไม่ได้เลือกรายการแข่งของทีม ไปที่หน้าตั้งค่า</div>'}
      <div id="list"></div>`;
    if (!RO) $('#r').onclick = async () => { await api('ourstats?force=1'); stats(); };
    for (const c of d.comps) {
      const box = document.createElement('div');
      box.innerHTML = `<h2>${esc(compLabel(c))} <span class="small muted">ข้อมูล ณ ${when(c.t)}</span></h2><div></div>`;
      $('#list').appendChild(box);
      statTable(box.lastElementChild, c.rows, {hide: ['club'], roster: true,
        empty: 'ยังไม่มีสถิติของทีมเราในรายการนี้ (ลีกจะลงสถิติหลังแข่งจบ)'});
    }
  }

  // ── คู่แข่ง ─────────────────────────────────────────────────────────
  // ลิงก์ชื่อหรือโลโก้ไปหน้าสเกาต์ทีมนั้น ฉบับเว็บไม่มีหน้านี้จึงเป็นข้อความเฉย ๆ
  const rvHref = n => '#/rival/' + encodeURIComponent(n);
  const rv = (n, html) => RO || !n ? html : `<a class="rv" href="${rvHref(n)}" title="ดูสเกาต์ ${esc(n)}">${html}</a>`;
  const LINES = ['ผู้รักษาประตู', 'กองหลัง', 'กองกลาง', 'กองหน้า'];
  // บิลด์ (archetype) ที่เลือกในเกม กับหน้าที่ที่มักใช้
  const BUILD = {'Shot Stopper': 'โกลสายเซฟ', 'Sweeper Keeper': 'โกลสายออกบอล', 'Progressor': 'เซ็นเตอร์สายจ่าย', 'Boss': 'เซ็นเตอร์สายปะทะ', 'Marauder': 'แบ็กหรือวิงแบ็ก',
    'Disruptor': 'กลางรับตัวตัดเกม', 'Recycler': 'กลางรับสายจ่าย', 'Maestro': 'กลางคุมเกม', 'Creator': 'กลางรุก', 'Spark': 'ปีก', 'Magician': 'ตัวรุกสายเทคนิค', 'Finisher': 'หน้าตัวจบ', 'Target': 'หน้าตัวเป้า'};
  const tally = a => Object.entries(a.reduce((o, x) => (x && (o[x] = (o[x] || 0) + 1), o), {})).sort((x, y) => y[1] - x[1]);

  // ชุดที่น่าจะลง: นัดแข่งจริงมีน้ำหนักเท่ากับซ้อม 3 นัด จำนวนคนแต่ละแนวตามนัดแข่งล่าสุดที่คนครบ
  function builds(ms) {
    const by = {};
    ms.forEach(m => m.players.forEach(p => {
      const x = by[p.ea] = by[p.ea] || {ea: p.ea, w: 0, real: 0, train: 0, pos: [], arch: [], rpos: [], rarch: []}, k = m.kind === 'friendly' ? 3 : 1;
      x.w += k; x[k === 3 ? 'real' : 'train']++;
      x.pos.push(p.pos); x.arch.push(p.arch);
      if (k === 3) x.rpos.push(p.pos), x.rarch.push(p.arch);      // เคยลงนัดแข่งแล้ว ยึดแนวที่ยืนตอนแข่ง ไม่เอาตอนซ้อมที่สลับตำแหน่งเล่น
    }));
    const all = Object.values(by).map(x => Object.assign(x, {pos: (tally(x.rpos)[0] || tally(x.pos)[0] || [''])[0], arch: (tally(x.rarch)[0] || tally(x.arch)[0] || [''])[0], used: tally(x.arch)})).sort((a, b) => b.w - a.w);
    return all;
  }
  function likely(ms) {
    const all = builds(ms);
    const full = ms.find(m => m.kind === 'friendly' && m.n >= 10), pick = [all.find(x => x.pos === LINES[0])].filter(Boolean);
    if (full) for (const l of LINES.slice(1)) pick.push(...all.filter(x => x.pos === l).slice(0, full.players.filter(p => p.pos === l).length));
    else pick.push(...all.filter(x => x.pos && x.pos !== LINES[0]).slice(0, 10));
    return pick.map(x => Object.assign(x, {sub: x.arch, sub2: [x.real && `แข่ง ${x.real}`, x.train && `ซ้อม ${x.train}`].filter(Boolean).join(' ')}));
  }

  // สร้างเกมแพลนจากหน้าคู่แข่ง เลือกได้ว่าจะเอาหน้าไหนบ้าง
  async function planFromRival(t, mk) {
    const sps = await api('setpieces').catch(() => []);
    const xi = mk.xi();
    const pages = [
      ['key', 'คนที่ต้องระวัง', mk.key.length > 0, mk.key.length ? mk.key.length + ' คนจากสถิติในเกม' : 'ยังไม่มีข้อมูลในเกม'],
      ['xi', 'ไลน์อัพคู่แข่ง', xi.length > 0, xi.length ? 'กระดานพร้อมแม่เหล็กคู่แข่ง ลากได้' : 'ยังไม่มีไลน์อัพในเกม'],
      ['info', 'ข้อมูลทีม', mk.info.length > 0, mk.info.length ? 'อันดับ สถิติ และผล 5 นัดล่าสุด' : 'ไม่ได้อยู่ในรายการที่กำลังแข่ง'],
      ['todo', '3 เรื่องที่ต้องทำคืนนี้', true, 'หน้าข้อความว่าง ไว้เขียนเอง'],
    ];
    const dlg = document.createElement('dialog');
    dlg.className = 'dlg';
    dlg.innerHTML = `<form method="dialog"><h2 style="margin:0 0 4px">สร้างเกมแพลนพบ ${esc(t.name)}</h2>
      <div class="fields"><label class="f">ชื่อเกมแพลน<input name="ptitle" maxlength="80" value="${esc('พบ ' + t.name)}"></label>
        <label class="f">วันแข่ง<input type="date" name="day" value="${mk.day}"></label></div>
      <b class="small">หน้าที่จะใส่</b>
      ${pages.map(([k, l, ok, why]) => `<label class="row" style="padding:3px 0"><input type="checkbox" name="pg" value="${k}" ${ok ? 'checked' : 'disabled'}> ${l} <span class="small muted">${why}</span></label>`).join('')}
      ${sps.length ? `<b class="small" style="display:block;margin-top:10px">ใบเซ็ตพีซ</b><div class="spck">${sps.map(x => `<label class="row" style="padding:2px 0"><input type="checkbox" name="sp" value="${x.id}"> ${esc(spTitle(x.kind, x.title))}</label>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:16px"><button class="btn pri" value="ok">สร้าง</button><button class="btn" value="no" formnovalidate>ยกเลิก</button></div></form>`;
    document.body.appendChild(dlg);
    const f = dlg.querySelector('form');
    dlg.onclose = async () => {
      const ok = dlg.returnValue === 'ok';
      dlg.remove();
      if (!ok) return;
      const id = () => Math.random().toString(36).slice(2, 12), on = new Set([...f.querySelectorAll('[name=pg]:checked')].map(x => x.value));
      const items = [];
      if (on.has('key')) items.push({id: id(), kind: 'text', title: 'คนที่ต้องระวัง', note: mk.key.join('\n')});
      if (on.has('xi')) items.push({id: id(), kind: 'board', title: 'ไลน์อัพ ' + t.name, note: '', board: BOARD.rivalState(xi)});
      if (on.has('info')) items.push({id: id(), kind: 'text', title: 'ข้อมูล ' + t.name, note: mk.info.join('\n')});
      for (const c of f.querySelectorAll('[name=sp]:checked')) {
        const x = sps.find(y => y.id === +c.value); if (!x) continue;
        const data = Object.assign({items: [], arrows: [], box: {lines: []}}, x.data, {title: spTitle(x.kind, x.title)});
        items.push({id: id(), kind: 'setpiece', title: data.title, note: '', sp: data});
      }
      if (on.has('todo')) items.push({id: id(), kind: 'text', title: '3 เรื่องที่ต้องทำคืนนี้', note: '1. \n2. \n3. '});
      try {
        const r = await api('plans', {method: 'POST', body: {title: f.ptitle.value.trim() || 'พบ ' + t.name, day: f.day.value, opp: t.name, note: '', items}});
        location.hash = '#/plan/' + r.id;
      } catch (e) { err(e); }
    };
    window.addEventListener('hashchange', () => { if (dlg.open) dlg.close('no'); }, {once: true});
    dlg.showModal();
  }

  async function rival(name) {
    const d = await api('rival?name=' + encodeURIComponent(name || '')), t = d.team, mk = {key: [], xi: () => []};
    const grp = (l, f) => { const r = d.teams.filter(f); return r.length ? `<optgroup label="${l}">${r.map(x => `<option value="${esc(x.name)}" ${t && x.key === t.key ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''; };
    const head = `<div class="row"><h1>คู่แข่ง</h1><span class="sp"></span><label>ทีม <select id="team">${t ? '' : '<option value="">เลือกทีม</option>'}
        ${grp('ทีมเรา', x => x.ours)}${grp('รายการที่เราแข่ง', x => x.near && !x.ours)}${grp('ทีมอื่น', x => !x.near && x.ok)}${grp('ยังหาสโมสรในเกมไม่เจอ', x => !x.near && !x.ok)}</select></label>
        ${t && t.ok ? '<button class="btn sm" id="r">ดึงใหม่</button>' : ''}${t && !RO ? '<button class="btn pri sm" id="mkplan">สร้างเกมแพลนจากทีมนี้</button>' : ''}</div>`;
    const wire = () => {
      $('#team').onchange = e => { if (e.target.value) location.hash = rvHref(e.target.value); };
      if ($('#mkplan')) $('#mkplan').onclick = () => planFromRival(t, mk);
      if ($('#r')) $('#r').onclick = async e => {
        e.target.disabled = true; e.target.textContent = 'กำลังดึง...';
        const at = location.hash, r = await api('rival/refresh?name=' + encodeURIComponent(t.name), {method: 'POST'}).catch(x => ({err: x.message}));
        if (location.hash !== at) return;
        await rival(name);
        toast(r.err || 'ข้อมูลล่าสุดแล้ว');
      };
    };
    if (!t) { app.innerHTML = head + `<div class="msg">${name ? `ไม่พบ ${esc(name)} ในทีมที่ติดตาม` : 'เลือกทีมจากช่องด้านบน'}</div>`; wire(); return; }

    const real = d.matches.filter(m => m.kind === 'friendly'), train = d.matches.filter(m => m.kind === 'league'), lg = d.league, row = lg && lg.row;
    const cfg = await api('settings'), ours = new Set([...cfg.tel_names, ...cfg.ftl_names].map(n => n.toLowerCase())), us = n => ours.has((n || '').toLowerCase());
    const low = n => (n || '').toLowerCase().replace(/[^a-z0-9ก-๙]/g, ''), isT = n => low(n) === low(t.name);
    const fx = (lg ? lg.fixtures : []).map(m => { const h = isT(m.home); return Object.assign({}, m, {opp: h ? m.away : m.home, gf: h ? m.hs : m.as, ga: h ? m.as : m.hs}); });
    const met = fx.find(m => us(m.opp) && m.played), next = fx.filter(m => us(m.opp) && !m.played).pop();
    // ข้อมูลสำหรับปุ่มสร้างเกมแพลน เติมเพิ่มเมื่อคำนวณส่วนล่างเสร็จ
    const RW = {W: 'ชนะ', D: 'เสมอ', L: 'แพ้'};
    mk.day = next ? next.date : today();
    mk.info = [row ? `อันดับ ${row.pos} ${compLabel(lg.comp)}` : '', row ? `แข่ง ${row.p} ชนะ ${row.w} เสมอ ${row.d} แพ้ ${row.l}  ได้ ${row.gf} เสีย ${row.ga}` : '',
      ...fx.filter(m => m.played).slice(0, 5).map(m => { const r = m.gf > m.ga ? 'W' : m.gf < m.ga ? 'L' : 'D'; return `${RW[r]} ${m.gf}-${m.ga} พบ ${m.opp}`; })].filter(Boolean);
    const fxRow = m => { const r = m.gf > m.ga ? 'W' : m.gf < m.ga ? 'L' : 'D'; return `<div class="fxr"><span class="res ${r}">${RES[r]}</span><b>${m.gf} - ${m.ga}</b><span class="o">${us(m.opp) ? `<b class="gold">${esc(m.opp)}</b>` : rv(m.opp, esc(m.opp))}</span><span class="small muted">${thDate(m.date)}</span></div>`; };
    app.innerHTML = `${head}
      <div class="today rvh">${t.logo ? teamLogo(t.logo) : ''}<div class="dt"><b>${esc(t.name)}</b><span>${row ? `อันดับ ${row.pos} ${esc(compLabel(lg.comp))}` : 'ไม่ได้อยู่ในรายการที่กำลังแข่ง'}</span></div>
        ${row ? `<div>แข่ง <b>${row.p}</b> ชนะ <b>${row.w}</b> เสมอ <b>${row.d}</b> แพ้ <b>${row.l}</b><br>ได้ <b>${row.gf}</b> เสีย <b>${row.ga}</b> แต้ม <b>${row.pts}</b></div>` : ''}
        <div class="nx">${next ? `เจอเรา <b>${thDate(next.date)} ${esc(next.time)}</b>` : met ? `เจอเราล่าสุด ${thDate(met.date)} <b>เรา ${met.ga} - ${met.gf} เขา</b>` : 'ยังไม่เคยเจอกันในรายการนี้'}</div></div>
      ${!t.ok ? '<div class="msg">ยังหาสโมสรของทีมนี้ในเกมไม่เจอ จึงยังไม่มีไลน์อัพกับสถิติรายคน ถ้ารู้ชื่อสโมสรในเกม บอกมาแล้วเพิ่มให้ได้</div>' : !d.matches.length ? '<div class="msg">ยังไม่มีข้อมูลที่เก็บไว้ กดดึงใหม่ ใช้เวลาไม่ถึงหนึ่งนาที</div>' : `
      <div class="dash">
        <section class="card"><div class="row"><h2>ไลน์อัพ</h2><span class="sp"></span><button class="btn sm" id="toplan">ส่งเข้าเกมแพลน</button><select id="lu"><option value="">ชุดที่น่าจะลง</option>
            ${[['นัดแข่ง', real], ['ซ้อม', train]].map(([l, a]) => a.length ? `<optgroup label="${l}">${a.map(m => `<option value="${m.id}">${new Date(m.t * 1000).toLocaleDateString('th-TH', {day: 'numeric', month: 'short'})} พบ ${esc(m.opp)} ${m.gf}-${m.ga} (${m.n} คน)</option>`).join('')}</optgroup>` : '').join('')}</select></div>
          <div id="pit" class="minipitch"></div><p class="small muted" id="lun"></p></section>
        <div class="stack">
          <section class="card"><h2>คนที่ต้องระวัง</h2><div id="key"></div></section>
          <section class="card"><div class="row"><h2>สถิติทีม</h2><span class="sp"></span><span id="tt"></span></div><div id="ts"></div></section>
          ${fx.some(m => m.played) ? `<section class="card"><h2>ผลในลีก</h2>${fx.filter(m => m.played).slice(0, 6).map(fxRow).join('')}</section>` : ''}
        </div></div>
      <h2>ใครใช้บิลด์อะไร</h2><div id="bd"></div>
      <p class="small muted">ยึดบิลด์ตอนแข่งก่อน ไม่เคยลงแข่งจึงใช้ตอนซ้อม หน้าที่ในวงเล็บเป็นงานที่บิลด์นั้นมักเล่น ไม่ใช่ตำแหน่งที่เกมบอก</p>
      <div class="row"><h2>รายบุคคล</h2><span class="sp"></span><span id="pt"></span></div><div id="mem"></div>
      <h2>แมตช์ที่เก็บไว้ <span class="small muted">กดที่แมตช์เพื่อดูเทียบสองทีมและรายคน</span></h2>
      <div class="eams">${d.matches.map((m, i) => `<details data-m="${i}"><summary><span class="res ${m.res}">${RES[m.res]}</span><b>${m.gf} - ${m.ga}</b><span class="opp">${esc(m.opp)}</span>
        <span class="tag ${m.kind === 'friendly' ? 'main' : ''}">${m.kind === 'friendly' ? 'นัดแข่ง' : 'ซ้อม'}</span><span class="tag">${m.n} คน</span>${m.dnf ? '<span class="tag">จบก่อนเวลา</span>' : ''}<span class="small muted">${when(m.t)}</span></summary><div></div></details>`).join('')}</div>
      <p class="small muted">${d.t ? `ข้อมูลในเกม ณ ${when(d.t)} ` : ''}EA ให้ดูย้อนหลังโหมดละ 10 นัด แอพเก็บสะสมไว้ให้ ซ้อมคือลีกในเกม ส่วนนัดแข่งคือ Club friendly ซึ่งอาจมีนัดอุ่นเครื่องปนอยู่</p>`}`;
    wire();
    if (!t.ok || !d.matches.length) return;

    const drawXI = () => {
      const m = d.matches.find(x => x.id === $('#lu').value), xi = m ? m.players.map(p => Object.assign({}, p, {sub: p.arch, sub2: BUILD[p.arch]})) : likely(d.matches);
      curXI = xi.length >= 10 && !xi.some(p => p.pos === LINES[0]) ? [...xi, {ea: 'คอมคุม', pos: LINES[0]}] : xi;
      $('#pit').replaceChildren(SHEETS.shape(curXI));
      const f = LINES.slice(1).map(l => xi.filter(p => p.pos === l).length).join('-');
      $('#lun').textContent = (m ? `${m.kind === 'friendly' ? 'นัดแข่ง' : 'ซ้อม'} มีคนเล่นจริง ${m.n} คน${m.n < 11 ? ' ที่เหลือเป็นคอมคุม' : ` ยืน ${f}`}${m.players.some(p => p.arch) ? ' ใต้ชื่อคือบิลด์ที่ใช้นัดนั้น' : ''}`
        : `รวมจากนัดแข่ง ${real.length} นัด กับซ้อม ${train.length} นัด ใต้ชื่อคือบิลด์ที่ใช้กับจำนวนนัดที่ลง ยืน ${f}`) + ' เกมบอกแค่ว่าเล่นแนวไหน ไม่บอกว่ายืนซ้ายหรือขวา';
    };
    let curXI = [];
    mk.xi = () => curXI;
    $('#lu').onchange = drawXI; drawXI();
    $('#toplan').onclick = () => {
      const o = $('#lu').selectedOptions[0];
      sendPlan({kind: 'board', title: `ไลน์อัพ ${t.name}${$('#lu').value ? ' ' + o.textContent.split(' พบ ')[0] : ''}`, board: BOARD.rivalState(curXI)}, t.name);
    };

    // ปุ่มสลับแหล่งข้อมูล ใช้กับสถิติทีมและรายบุคคล
    const toggle = (host, items, fn) => {
      host.innerHTML = items.map((x, i) => `<button class="btn sm" data-i="${i}">${x}</button>`).join(' ');
      const go = i => { $$('button', host).forEach((b, j) => b.classList.toggle('on', i === j)); fn(i); };
      $$('button', host).forEach((b, i) => b.onclick = () => go(i)); go(0);
    };
    const src = [['ซ้อม', train.filter(m => !m.dnf)], ['นัดแข่ง', real]].filter(s => s[1].length);
    const sum = (a, k) => a.reduce((s, m) => s + m[k], 0);
    toggle($('#tt'), [...src.map(s => s[0]), ...(d.all ? ['ทั้งซีซั่น'] : [])], i => {
      const tile = a => `<div class="eatiles" style="--n:${a.length}">${a.map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
      if (!src[i]) { const a = d.all; $('#ts').innerHTML = tile([['แข่ง', a.p], ['ชนะ', a.w], ['เสมอ', a.d], ['แพ้', a.l], ['ยิงได้', a.gf], ['เสีย', a.ga]]) + '<p class="small muted">ยอดรวมทุกโหมดที่ EA นับให้สโมสรนี้</p>'; return; }
      const ms = src[i][1], n = ms.length, a = total(ms.flatMap(m => m.players)), vs = ms.filter(m => m.them), cnt = r => ms.filter(m => m.res === r).length;
      const share = (x, y) => y ? Math.round(x / y * 100) + '%' : '-', ps = a.sA + a.mA + a.lA;
      $('#ts').innerHTML = tile([['แข่ง', n], ['ชนะ', cnt('W')], ['เสมอ', cnt('D')], ['แพ้', cnt('L')], ['ได้ต่อนัด', (sum(ms, 'gf') / n).toFixed(1)], ['เสียต่อนัด', (sum(ms, 'ga') / n).toFixed(1)]]) +
        (a.ok == null || !ps ? '' : `<div class="nst"><section><h3>แนวการเล่น</h3>${[['ส่งสั้น', share(a.sA, ps)], ['ส่งกลาง', share(a.mA, ps)], ['ส่งยาว', share(a.lA, ps)], ['ส่งไปข้างหน้า', share(a.fA, a.pa)]].map(x => `<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</section>
          <section><h3>จุดที่ได้และเสียบอล</h3>${[['ยิงในกรอบเขต', share(a.inb, a.inb + a.out)], ['แย่งบอลได้แดนหน้า', share(a.wo3, a.wo)], ['เสียบอลแดนหลัง', share(a.lo1, a.lo)], ['เสียบอลแดนกลาง', share(a.lo2, a.lo)]].map(x => `<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</section></div>`) +
        (vs.length ? `<h3 class="vsh">เฉลี่ยต่อนัด เทียบทีมที่เขาเจอ <span class="small muted">${vs.length} นัด</span></h3>${versus(vs, 'ทีมที่เจอ', t.name)}` : '') +
        `<p class="small muted">ประตูเป็นของทั้งทีม ตัวเลขอื่นนับเฉพาะคนที่เล่นเอง มีคนเล่นจริงเฉลี่ย ${(sum(ms, 'n') / n).toFixed(1)} คนต่อนัด</p>`;
    });

    const bs = builds(d.matches), archOf = Object.fromEntries(bs.map(b => [b.ea, b.arch]));
    statTable($('#bd'), bs.map(b => Object.assign({}, b, {name: b.ea, apps: b.real + b.train})), {sort: 'w', empty: 'ยังไม่มีข้อมูล', cols: [['name', 'นักเตะ'], ['pos', 'แนวที่เล่น'],
      ['arch', 'บิลด์หลัก', 0, r => r.arch ? `<b class="gold bld">${esc(r.arch)}</b> <span class="small muted">(${BUILD[r.arch]})</span>` : '-'],
      ['used', 'ทุกบิลด์ที่เจอ', 0, r => r.used.map(([a, n]) => `<span class="tag">${esc(a)} ${n} นัด</span>`).join('') || '-'], ['real', 'นัดแข่ง', 1], ['train', 'ซ้อม', 1]]});
    const people = ms => sumPlayers(ms, []).map(p => Object.assign(p, {arch: archOf[p.ea] || ''}));
    const ppl = people([...real, ...train.filter(m => !m.dnf)]).filter(p => p.apps >= 2);
    const used = new Set(), key = [];
    const add = (why, rows, ok) => { const p = rows.find(x => !used.has(x.ea) && ok(x)); if (p) { used.add(p.ea); key.push([p, why(p)]); } };
    const by = k => ppl.slice().sort((a, b) => b[k] - a[k] || b.rat - a.rat);
    add(p => `ยิง ${p.g} ประตูใน ${p.apps} นัด`, by('g'), p => p.g); add(p => `แอสซิสต์ ${p.a} ครั้งใน ${p.apps} นัด`, by('a'), p => p.a);
    add(p => `เรตติ้งเฉลี่ย ${p.rat.toFixed(2)} จาก ${p.apps} นัด`, by('rat'), p => p.apps >= 3); add(p => `แทกเกิลสำเร็จ ${p.tm} ครั้งใน ${p.apps} นัด`, by('tm'), p => p.tm);
    mk.key = key.map(([p, w]) => `${p.name} (${p.pos}${p.arch ? ' ' + p.arch : ''}) ${w}`);
    $('#key').innerHTML = key.map(([p, w]) => `<div class="fxr"><span class="o"><b>${esc(p.name)}</b> <span class="small muted">${esc(p.pos)}${p.arch ? ' ' + esc(p.arch) : ''}</span></span><span>${w}</span></div>`).join('') || '<p class="muted">ข้อมูลยังน้อยเกินไป</p>';

    toggle($('#pt'), [...src.map(s => s[0]), ...(d.members.length ? ['ทั้งซีซั่น'] : [])], i => {
      if (!src[i]) statTable($('#mem'), d.members, {cols: EACOLS, sort: 'apps'});
      else eaTable($('#mem'), people(src[i][1]), false, false, true);
    });
    $$('[data-m]').forEach(el => el.ontoggle = () => {
      const box = el.lastElementChild, m = d.matches[+el.dataset.m];
      if (!el.open || box.innerHTML) return;
      box.innerHTML = (m.them ? versus([m], m.opp, t.name) : '') + '<div></div>';
      eaTable(box.lastElementChild, m.players.map(p => Object.assign(total([p]), {ea: p.ea, name: p.ea, pos: p.pos, arch: p.arch, rat: p.rat})), true, false, true);
    });
  }

  // ── สเกาต์ ─────────────────────────────────────────────────────────
  const scoutTabs = k => `<div class="row"><h1>สเกาต์</h1><span class="sp"></span>
      <a class="btn ${k ? 'on' : ''}" href="#/scout">เด่นประจำคืน</a><a class="btn ${k ? '' : 'on'}" href="#/scout/league">สถิติในลีก</a></div>`;
  const nightName = d => {
    const a = new Date(d + 'T12:00:00'), f = o => a.toLocaleDateString('th-TH', o);
    return `คืน${f({weekday: 'long'})}ที่ ${f({day: 'numeric', month: 'short'})}`;
  };
  let nightTimer;
  // รายชื่อทีมแจมที่ติดตาม เพิ่มด้วยชื่อสโมสรในเกม (สะกดตามหน้าสโมสร ตัวเล็กตัวใหญ่ไม่สำคัญ)
  async function jamBox() {
    const box = $('#jam');
    if (!box) return;
    const jam = await api('scout/jam').catch(() => []);
    box.innerHTML = `<div class="row"><b>ทีมแจมที่ติดตาม ${jam.length} ทีม</b><span class="sp"></span>
        <input id="jn" placeholder="ชื่อสโมสรในเกม" maxlength="40" style="min-width:200px"><button class="btn sm" id="ja">เพิ่มทีมแจม</button></div>
      <p>${jam.map(j => `<span class="tag">${esc(j.name)} <a href="#" data-jd="${j.id}" class="small">เอาออก</a></span>`).join(' ') || '<span class="muted">ยังไม่มี</span>'}</p>
      <p class="small muted">ทีมที่เพิ่มใหม่จะเริ่มมีข้อมูลหลังกดดึงใหม่หรือรอบดึงถัดไป</p>`;
    $('#ja').onclick = async () => {
      const name = $('#jn').value.trim();
      if (!name) return;
      $('#ja').disabled = true;
      try { await api('scout/jam', {method: 'POST', body: {name}}); toast('เพิ่มแล้ว'); jamBox(); } catch (e) { err(e); $('#ja').disabled = false; }
    };
    $('#jn').onkeydown = e => { if (e.key === 'Enter') $('#ja').click(); };
    $$('[data-jd]', box).forEach(a => a.onclick = async e => {
      e.preventDefault();
      const j = jam.find(x => x.id === a.dataset.jd);
      if (!confirm(`เอา ${j.name} ออกจากทีมแจมที่ติดตาม?`)) return;
      try { await api('scout/jam/' + j.id, {method: 'DELETE'}); jamBox(); } catch (x) { err(x); }
    });
  }

  // นักเตะทีมไทยที่ฟอร์มดีตอนซ้อมลีกในเกม (scout.py)
  async function scoutNight(day) {
    clearTimeout(nightTimer);
    const d = await api('scout/night' + (day ? '?day=' + encodeURIComponent(day) : ''));
    const POSN = ['ทั้งหมด', 'กองหน้า', 'กองกลาง', 'กองหลัง', 'ผู้รักษาประตู'];
    app.innerHTML = `${scoutTabs(true)}
      <div class="card row">
        ${d.day ? `<label>เลือกคืน <select id="day">${d.nights.map(n => `<option value="${n.day}" ${n.day === d.day ? 'selected' : ''}>${nightName(n.day)} (${n.n} คน)</option>`).join('')}</select></label>` : ''}
        <label>ทีม <select id="grp"><option value="">ทุกทีม</option><option value="jam">เฉพาะทีมแจม</option><option value="lg">เฉพาะทีมในลีก</option></select></label>
        <label class="small"><input type="checkbox" id="ours"> รวมนักเตะของเรา</label><span class="sp"></span>
        <span class="small muted" id="bz">${d.t ? `ข้อมูล ณ ${when(d.t)}` : ''}</span><button class="btn sm" id="r">ดึงใหม่</button></div>
      ${d.err ? `<div class="msg err">ดึงจาก EA ไม่ได้ (${esc(d.err)}) ตัวเลขด้านล่างเป็นของที่เก็บไว้ล่าสุด</div>` : ''}
      ${d.day ? `<div class="row nhead"><h2>20 คนเด่น ${nightName(d.day)}</h2><span class="sp"></span>${POSN.map((p, i) => `<button class="btn sm" data-p="${i}">${p}</button>`).join('')}</div>
      <div class="eams nl" id="nl"></div>
      <h2>ทีมที่ซ้อมคืนนี้</h2><p>${d.clubs.map(c => `<span class="tag ${c.jam ? 'main' : ''}">${c.jam ? esc(c.name) + ' (แจม)' : rv(c.name, esc(c.name))} ${c.n} นัด</span>`).join(' ')}</p>
      <p class="small muted">คะแนนเต็ม 100 คิดจากเรตติ้งกับสถิติตามตำแหน่ง เทียบกับคนตำแหน่งเดียวกันทุกคืนที่เก็บไว้ นับคนที่ลงตั้งแต่ ${d.min} นัด ในนัดที่ทีมมีคนเล่นจริงตั้งแต่ ${d.humans} คน ลงน้อยนัดคะแนนจะถูกดึงเข้าหา 50
        EA ให้ดูย้อนหลังสโมสรละ 10 นัด ทีมที่เล่นเยอะอาจได้ไม่ครบทุกนัด</p>
      <p class="small muted">ติดตามอยู่ ${d.watch} ทีม${d.lost.length ? ` ยังหาสโมสรในเกมไม่เจอ: ${d.lost.map(esc).join(', ')}` : ''}</p>` : '<div class="msg">ยังไม่มีข้อมูล กดดึงใหม่ ใช้เวลาราว 2 ถึง 4 นาที</div>'}
      <div class="card" id="jam"></div>`;
    jamBox();
    let pos = 0;
    const draw = () => {
      $$('[data-p]').forEach(b => b.classList.toggle('on', +b.dataset.p === pos));
      const g = $('#grp').value;
      const rows = d.rows.filter(r => (!pos || r.pos === POSN[pos]) && (!r.ours || $('#ours').checked) && (!g || (g === 'jam') === r.jam)).slice(0, 20);
      $('#nl').innerHTML = rows.map((r, i) => `<details data-i="${d.rows.indexOf(r)}"><summary><i class="rk">${i + 1}</i>
        <div class="who"><b>${esc(r.ea)}</b>${r.ours ? '<span class="tag main">ทีมเรา</span>' : ''}${r.jam ? '<span class="tag">ทีมแจม</span>' : ''}<span class="small muted">${r.pos}${r.arch ? ` <b class="gold bld">${esc(r.arch)}</b>` : ''} ${r.clubs.map(c => rv(c, esc(c))).join(', ')}</span></div>
        <div class="why">${r.why.map(w => `<span>${esc(w)}</span>`).join('')}</div>
        <div class="num"><b>${r.n}</b><span>นัด</span></div><div class="num"><b>${r.rat.toFixed(2)}</b><span>เรตติ้ง</span></div><div class="num sc"><b>${r.score}</b><span>คะแนน</span></div></summary><div></div></details>`).join('')
        || '<div class="msg">คืนนี้ไม่มีคนที่เข้าเกณฑ์ในตำแหน่งนี้</div>';
      $$('#nl details').forEach(el => el.ontoggle = () => {
        const box = el.lastElementChild, r = d.rows[+el.dataset.i];
        if (!el.open || box.innerHTML) return;
        const t = Object.assign(total(r.ps), {rat: r.rat});
        const gs = EAG.filter(g => !g[3] || g[3](r)).map(g => `<section><h3>${g[0]}</h3>${g[1].filter(c => !(g[0] === 'ยิง' && c[0] === 'g')).map(c => `<div><span>${c[1]}</span><b>${c[3] ? c[3](t) : t[c[0]] == null ? '-' : t[c[0]]}</b></div>`).join('')}</section>`);
        box.innerHTML = `<p class="small muted">${r.reg.length ? `มีสถิติในลีกกับ ${r.reg.map(esc).join(', ')}` : 'ไม่พบชื่อนี้ในสถิติลีก'} ทีมที่ลงด้วยมีคนเล่นจริงเฉลี่ย ${r.mates} คนต่อนัด</p>
          <div class="nst">${gs.join('')}</div>
          <div class="nms">${r.ps.map(p => `<div><span class="small muted">${when(p.t)}</span><span class="tag">${esc(p.club)}</span><b>${p.gf} - ${p.ga}</b><span class="opp">${esc(p.opp)}</span><span>${[p.g && `${p.g} ประตู`, p.a && `${p.a} แอสซิสต์`].filter(Boolean).join(' ')}</span><b>${p.rat.toFixed(1)}</b></div>`).join('')}</div>`;
      });
    };
    if (d.day) {
      $('#day').onchange = e => { location.hash = '#/scout/night/' + e.target.value; };
      $('#ours').onchange = draw;
      $('#grp').onchange = draw;
      $$('[data-p]').forEach(b => b.onclick = () => { pos = +b.dataset.p; draw(); });
      draw();
    }
    // ดึงทุกทีมใช้เวลาหลายนาที ทำเบื้องหลังแล้วคอยถามความคืบหน้า
    const watch = async () => {
      const n = $('#bz') && await api('scout/night').catch(() => null);
      if (!$('#bz')) return;
      if (n && !n.busy.on) {
        const same = n.t === d.t && !n.err;
        await scoutNight(day);
        toast(n.err ? 'ดึงไม่สำเร็จ ใช้ข้อมูลเดิม' : same ? 'เพิ่งดึงไปไม่ถึง 30 นาที ใช้ข้อมูลเดิม' : 'ดึงใหม่แล้ว');
        return;
      }
      if (n) $('#bz').textContent = n.busy.all ? `กำลังดึง ${n.busy.done} จาก ${n.busy.all}` : 'กำลังเริ่มดึง';
      nightTimer = setTimeout(watch, 4000);
    };
    $('#r').onclick = async e => {
      e.target.disabled = true; $('#bz').textContent = 'กำลังเริ่มดึง';
      try { await api('scout/refresh', {method: 'POST'}); nightTimer = setTimeout(watch, 1500); } catch (x) { err(x); e.target.disabled = false; }
    };
    if (d.busy.on) { $('#r').disabled = true; watch(); }
  }
  async function scout(key, club) {
    if (!key || key === 'night') return scoutNight(club);
    if (key === 'league') key = '';
    const [cfg, cs] = await Promise.all([api('settings'), getComps()]);
    key = key || cfg.tracked[0] || (cs.find(c => c.active) || {}).key;
    app.innerHTML = `${scoutTabs(false)}
      <div class="card row">
        <label>รายการแข่ง <select id="comp">${compOptions(cs, key)}</select></label>
        <label>ทีม <select id="club"><option value="">ทุกทีม</option></select></label>
        <input id="q" placeholder="ค้นชื่อนักเตะ" style="min-width:200px">
        <span class="sp"></span><span class="small muted" id="t"></span></div>
      <div id="tbl" style="margin-top:14px"><p class="muted">กำลังโหลด...</p></div>`;
    $('#comp').onchange = e => { location.hash = '#/scout/' + encodeURIComponent(e.target.value); };
    if (!key) return;
    const d = await api('stats/' + encodeURIComponent(key));
    const ours = new Set([...cfg.tel_names, ...cfg.ftl_names].map(n => n.toLowerCase()));
    const clubs = [...new Set(d.rows.map(r => r.club))].sort((a, b) => a.localeCompare(b));
    $('#club').innerHTML = '<option value="">ทุกทีม</option>' + clubs.map(c =>
      `<option ${c === club ? 'selected' : ''}>${esc(c)}</option>`).join('');
    $('#t').textContent = d.t ? `${d.rows.length} คน ข้อมูล ณ ${when(d.t)}` : '';
    function draw() {
      const cl = $('#club').value, q = $('#q').value.trim().toLowerCase();
      const rows = d.rows.filter(r => (!cl || r.club === cl) && (!q || (r.name + ' ' + r.ea).toLowerCase().includes(q)) &&
                                      (cl || !ours.has(r.club.toLowerCase()) || q));
      statTable($('#tbl'), rows, {hide: cl ? ['club'] : [], empty: d.rows.length ? 'ไม่พบนักเตะ' : 'รายการนี้ยังไม่มีสถิตินักเตะ'});
    }
    $('#club').onchange = () => { history.replaceState(null, '', '#/scout/' + encodeURIComponent(key) + ($('#club').value ? '/' + encodeURIComponent($('#club').value) : '')); draw(); };
    $('#q').oninput = draw;
    draw();
  }

  // ── วิเคราะห์ ──────────────────────────────────────────────────────
  // #/analysis/team/<key>/<ทีม>   #/analysis/player/<key>/<ea>|<ทีม>/<ea2>|<ทีม2>
  async function analysis(kind, key, a, b) {
    kind = kind === 'player' ? 'player' : 'team';
    // เว็บทีม: อ่านจากไฟล์ที่ publish.py เตรียมไว้ มีแค่ทีมเรากับนักเตะทีมเรา
    const AN = RO ? await api('analysis') : null;
    const roGet = (kind2, k, id) => { const v = ((AN || {})[kind2] || {})[k]; const r = id === undefined ? v : (v || {})[id];
      if (!r) throw new Error('ไม่มีข้อมูลนี้บนเว็บทีม'); return r; };
    const [cfg, cs] = await Promise.all([api('settings'), getComps()]);
    key = key || cfg.tracked[0] || (cs.find(c => c.active) || {}).key;
    const ours = new Set([...cfg.tel_names, ...cfg.ftl_names].map(n => n.toLowerCase()));
    const go = (...parts) => { location.hash = '#/analysis/' + parts.map(x => encodeURIComponent(x || '')).join('/').replace(/\/+$/, ''); };
    app.innerHTML = `${statTabs(kind)}</div>
      <div class="card row noprint"><label>รายการแข่ง <select id="comp">${compOptions(cs, key)}</select></label>
        <span id="pick" class="row"></span><span class="sp"></span>
        <button class="btn" id="png" disabled>บันทึกเป็นรูป</button></div>
      <div id="note" class="small muted" style="margin:10px 0"></div>
      <div class="graphic printme" id="out"><p class="muted">กำลังคำนวณ...</p></div>`;
    $('#comp').onchange = e => go(kind, e.target.value);
    if (!key) return;
    const fname = s => s.replace(/[\\/:*?"<>|]/g, ' ');
    const show = (svg, name) => {
      $('#out').innerHTML = ''; $('#out').appendChild(svg);
      $('#png').disabled = false;
      $('#png').onclick = () => SHEETS.png(svg, fname(name) + '.png').catch(err);
    };

    if (kind === 'team') {
      const d = RO ? roGet('team', key) : await api(`analysis/team?key=${encodeURIComponent(key)}&team=${encodeURIComponent(a || '')}`);
      $('#pick').innerHTML = `<label>ทีม <select id="team">${d.teams.map(t =>
        `<option ${d.team && t === d.team.name ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
      $('#team').onchange = e => go('team', key, e.target.value);
      if (!d.team) { $('#out').innerHTML = '<div class="msg">ไม่พบทีมนี้ในรายการ เลือกทีมจากช่องด้านบน</div>'; return; }
      const t = d.team;
      $('#note').textContent = `เทียบกับ ${d.n_played} ทีมที่ลงแข่งแล้วใน ${d.pool.join(', ')}  ขีดขาวคือค่าเฉลี่ยลีก แถบยาวไปทางขวาคือดีกว่า (ตัวที่น้อยกว่าดีกว่า เช่น เสียประตู กลับด้านให้แล้ว)`;
      if (!t.p) { $('#out').innerHTML = `<div class="msg">${esc(t.name)} ยังไม่ได้ลงแข่งในรายการนี้ ลีกจะมีข้อมูลหลังแข่งนัดแรก</div>`; return; }
      const secs = [];
      for (const m of d.metrics) {
        let sec = secs.find(s => s.name === m.section);
        if (!sec) secs.push(sec = {name: m.section, rows: []});
        const span = m.max - m.min || 1, f = v => m.better === false ? (m.max - v) / span : (v - m.min) / span;
        sec.rows.push({label: m.label + (m.unit === '%' ? ' %' : ''), sub: 'เฉลี่ยลีก ' + SHEETS.num(m.avg, m.unit),
          v: SHEETS.num(m.v, m.unit), pos: f(m.v), avgPos: f(m.avg),
          right: m.rank ? `อันดับ ${m.rank}/${m.n}` : '', right2: m.rank ? '' : 'ไม่จัดอันดับ'});
      }
      const svg = SHEETS.report({title: t.name, sub: t.comp, logo: LOGO,
        line: `แข่ง ${t.p} ชนะ ${t.w} เสมอ ${t.d} แพ้ ${t.l}  ได้ ${t.gf} เสีย ${t.ga}  ${t.pts} แต้ม`,
        sections: secs, foot: ['ขีดขาว = ค่าเฉลี่ยลีก  แถบยาวทางขวา = ดีกว่าทีมอื่น',
          'ข้อมูลจาก ' + (key.startsWith('tel') ? 'telsuperleague.com' : 'ftleagues.com') + '  สถิติยิง ส่ง แทกเกิล มาจากผลรวมนักเตะที่ทีมส่งเข้าระบบ']});
      show(svg, 'วิเคราะห์ทีม ' + t.name);
      return;
    }

    const list = RO ? roGet('players', key) : await api('analysis/players?key=' + encodeURIComponent(key));
    const [ea, club] = (a || '').split('|'), [ea2, club2] = (b || '').split('|');
    const mine = list.players.filter(p => ours.has(p.club.toLowerCase()));
    const rest = list.players.filter(p => !ours.has(p.club.toLowerCase()));
    const opt = (p, sel) => `<option value="${esc(p.ea + '|' + p.club)}" ${sel ? 'selected' : ''}>${esc(p.name)}${p.pos ? ' (' + p.pos + ')' : ''}</option>`;
    const groups = (selEa, selClub) => {
      const by = {};
      rest.forEach(p => (by[p.club] = by[p.club] || []).push(p));
      const is = p => p.ea === selEa && (!selClub || p.club === selClub);
      return (mine.length ? `<optgroup label="ทีมเรา">${mine.map(p => opt(p, is(p))).join('')}</optgroup>` : '') +
        Object.entries(by).map(([c, ps]) => `<optgroup label="${esc(c)}">${ps.map(p => opt(p, is(p))).join('')}</optgroup>`).join('');
    };
    $('#pick').innerHTML = `<label>นักเตะ <select id="p1"><option value="">เลือกนักเตะ</option>${groups(ea, club)}</select></label>
      <label>เทียบกับ <select id="p2"><option value="">ค่ากลางของลีก</option>${groups(ea2, club2)}</select></label>`;
    $('#p1').onchange = e => go('player', key, e.target.value, $('#p2').value);
    $('#p2').onchange = e => go('player', key, $('#p1').value, e.target.value);
    $('#note').textContent = `เทียบกับนักเตะตำแหน่งกลุ่มเดียวกันใน ${list.pool.join(', ')}  ` + (list.per_game
      ? 'คิดต่อนัด นับเฉพาะคนที่ลงเล่นพอสมควร'
      : 'TEL ให้แต่ยอดรวมทั้งรายการ ไม่มีจำนวนนัด ตัวเลขรวมจึงขึ้นกับจำนวนนัดที่ลงด้วย ค่าที่เป็น % และเรตติ้งเทียบได้ตรงกว่า');
    if (!list.players.length) { $('#out').innerHTML = '<div class="msg">รายการนี้ยังไม่มีสถิตินักเตะ ลีกจะลงสถิติหลังแข่ง</div>'; return; }
    if (!ea) { $('#out').innerHTML = `<div class="msg">เลือกนักเตะจากช่องด้านบน${mine.length ? '' : ' (ยังไม่มีสถิติของทีมเราในรายการนี้ ดูนักเตะทีมอื่นได้)'}</div>`; return; }
    const d = RO ? roGet('player', key, ea + '|' + (club || '') + (ea2 ? '~' + ea2 + '|' + (club2 || '') : '')) : await api(`analysis/player?key=${encodeURIComponent(key)}&ea=${encodeURIComponent(ea)}&club=${encodeURIComponent(club || '')}` +
                        (ea2 ? `&ea2=${encodeURIComponent(ea2)}&club2=${encodeURIComponent(club2 || '')}` : ''));
    if (!d.player) { $('#out').innerHTML = '<div class="msg">ไม่พบนักเตะคนนี้</div>'; return; }
    const p = d.player, o = d.other;
    const rows = d.metrics.map(m => ({label: m.label + (m.unit === '%' ? ' %' : ''),
      sub: (o ? '' : 'ค่ากลาง ' + SHEETS.num(m.median, m.unit) + '  ') + 'สูงสุด ' + SHEETS.num(m.max, m.unit),
      v: SHEETS.num(m.v, m.unit), v2: o ? SHEETS.num(m.v2, m.unit) : null,
      pos: m.pct / 100, pos2: o && m.pct2 != null ? m.pct2 / 100 : null, avgPos: o ? null : .5,
      right: `ดีกว่า ${m.pct}%`, right2: o && m.pct2 != null ? `${esc(o.name)} ${m.pct2}%` : ''}));
    const svg = SHEETS.report({title: p.name, logo: LOGO,
      sub: `วิเคราะห์นักเตะ เทียบ${d.group_th}ทั้งลีก (${d.n_peers} คน)`,
      line: `${p.club}  ${p.pos || ''}${p.apps ? '  ลง ' + p.apps + ' นัด' : ''}`,
      legend: o ? [p.name + ' (' + p.club + ')', o.name + ' (' + o.club + ')'] : null,
      sections: [{name: d.per_game ? 'ต่อนัด เทียบเปอร์เซ็นไทล์' : 'ยอดรวมทั้งรายการ เทียบเปอร์เซ็นไทล์', rows}],
      foot: [o ? 'แถบทอง = ' + p.name + '  วงขาว = ' + o.name + '  ตัวเลขด้านขวาคือดีกว่ากี่ % ของ' + d.group_th + 'ในลีก'
               : 'ดีกว่า X% = เก่งกว่านักเตะ' + d.group_th + 'กี่ % ในลีก  ขีดขาวตรงกลาง = ค่ากลาง',
             d.qualified ? 'ข้อมูลจาก ' + (key.startsWith('tel') ? 'telsuperleague.com' : 'ftleagues.com')
                         : 'นักเตะคนนี้ลงเล่นน้อย ตัวเลขอาจยังไม่นิ่ง']});
    show(svg, 'วิเคราะห์ ' + p.name + (o ? ' เทียบ ' + o.name : ''));
  }

  // ── ตั้งค่า ────────────────────────────────────────────────────────
  async function settings() {
    const [cfg, cs] = await Promise.all([api('settings'), getComps()]);
    const tracked = new Set(cfg.tracked);
    const show = cs.filter(c => c.active || tracked.has(c.key)).sort((a, b) => a.src.localeCompare(b.src) || b.order - a.order);
    app.innerHTML = `<h1>ตั้งค่า</h1>
      <div class="grid2"><div class="card">
        <b>รายการแข่งที่ทีมเราแข่ง</b>
        <p class="small muted">ใช้กับตารางคะแนน หน้าแรก ใบไลน์อัพ และสถิติทีมเรา</p>
        <div id="cl">${show.map(c => `<label class="row" style="padding:3px 0"><input type="checkbox" value="${esc(c.key)}" ${tracked.has(c.key) ? 'checked' : ''}>
          ${esc(compLabel(c))} <span class="small muted">${c.src === 'tel' ? 'TEL' : 'FTL'}${c.active ? '' : ' จบแล้ว'}</span></label>`).join('')}</div>
        <div class="row" style="margin-top:10px"><select id="more"><option value="">เพิ่มรายการอื่น...</option>${compOptions(cs)}</select></div>
        <div class="row" style="margin-top:14px"><button class="btn pri" id="save">บันทึก</button>
          <button class="btn" id="detect">ค้นหาให้อัตโนมัติ</button></div>
      </div>
      <div class="card">
        <b>ชื่อทีมเราบนเว็บลีก</b>
        <label class="f">TEL Super League<input id="tel" value="${esc(cfg.tel_names.join(', '))}"></label>
        <label class="f">FTLeagues<input id="ftl" value="${esc(cfg.ftl_names.join(', '))}"></label>
        <label class="f">ชื่อสโมสรในเกม Clubs<input id="ean" maxlength="40" value="${esc(cfg.ea_name)}"></label>
        <p class="small muted">ใส่ได้หลายชื่อ คั่นด้วยจุลภาค ข้อมูลลีกเก็บไว้ในเครื่องและดึงใหม่ทุก 6 ชั่วโมง</p>
      </div></div>`;
    $('#more').onchange = e => {
      const k = e.target.value; if (!k || $(`#cl input[value="${CSS.escape(k)}"]`)) return;
      const c = cs.find(x => x.key === k);
      $('#cl').insertAdjacentHTML('beforeend', `<label class="row" style="padding:3px 0"><input type="checkbox" value="${esc(k)}" checked> ${esc(compLabel(c))}</label>`);
    };
    const body = () => ({tracked: $$('#cl input:checked').map(i => i.value),
      tel_names: $('#tel').value.split(','), ftl_names: $('#ftl').value.split(','), ea_name: $('#ean').value});
    $('#save').onclick = async () => { try { await api('settings', {method: 'PUT', body: body()}); toast('บันทึกแล้ว'); } catch (e) { err(e); } };
    $('#detect').onclick = async () => {
      try {
        await api('settings', {method: 'PUT', body: {tel_names: body().tel_names, ftl_names: body().ftl_names}});
        await api('settings/detect', {method: 'POST'}); toast('ค้นหาแล้ว'); settings();
      } catch (e) { err(e); }
    };
  }

  // ── กราฟิกลงเพจ: ผลคืนล่าสุด คนเล่นดีที่สุด ตารางคะแนน ──────────────────
  async function post(night) {
    const [cfg, cs, ea, ps] = await Promise.all([api('settings'), getComps().catch(() => []), api('ea').catch(() => null), api('players').catch(() => [])]);
    const ours = new Set([...cfg.tel_names, ...cfg.ftl_names].map(n => n.toLowerCase())), mine = n => ours.has((n || '').toLowerCase());
    const byKey = Object.fromEntries(cs.map(c => [c.key, c])), keys = cfg.tracked;
    const [fxs, sts] = await Promise.all([Promise.all(keys.map(k => api('fixtures/' + encodeURIComponent(k)).catch(() => null))),
                                          Promise.all(keys.map(k => api('standings/' + encodeURIComponent(k)).catch(() => null)))]);
    const fx = fxs.flatMap((d, i) => (d ? d.rows : []).filter(m => (m.played || m.post) && (mine(m.home) || mine(m.away))).map(m => Object.assign({}, m, {key: keys[i]})));
    const real = ea ? ea.matches.filter(m => m.kind === 'friendly') : [];
    const nights = [...new Set([...fx.map(m => m.date), ...real.map(m => nightOf(m.t))])].sort().reverse();
    if (!nights.length) { app.innerHTML = '<h1>กราฟิกลงเพจ</h1><div class="msg">ยังไม่มีผลการแข่งที่เก็บไว้</div>'; return; }
    // ลีกแข่งสัปดาห์ละ 3 นัด (พุธ พฤหัส) จึงรวมเป็นสรุปสัปดาห์ เลือกดูทีละ MD ก็ได้
    const monday = ds => addDays(ds, -((new Date(ds + 'T12:00:00').getDay() + 6) % 7));
    const op = m => mine(m.home) ? m.away : m.home, byT = (a, b) => a.date + a.time < b.date + b.time ? -1 : 1;
    const wks = [...new Set(fxs.flatMap(d => d ? d.rows : []).filter(m => mine(m.home) || mine(m.away)).map(m => monday(m.date)))].sort();
    const seen = new Set(), picks = nights.flatMap(n => {
      const w = monday(n), l = fx.filter(m => monday(m.date) === w).sort(byT);
      if (!fx.some(m => m.date === n)) return [{v: n, dates: [n], ms: [], l: `${thDate(n)}  กระชับมิตร`}];
      if (seen.has(w)) return [];
      seen.add(w);
      const mds = l.map(m => m.md).filter(Boolean), no = wks.indexOf(w) + 1, dates = [...new Set(l.map(m => m.date))];
      const md = mds.length > 1 ? `MD${Math.min(...mds)} ถึง MD${Math.max(...mds)}` : mds.length ? 'MD' + mds[0] : '';
      return [{v: 'w' + w, dates, ms: l, week: no, md, l: `สรุปสัปดาห์ ${no}  ${md}`},
        ...l.slice().reverse().map(m => ({v: `${m.date}@${m.time}`, dates: [m.date], ms: [m], md: m.md ? 'MD' + m.md : '', l: `${m.md ? 'MD' + m.md : m.time}  พบ ${op(m)}`}))];
    });
    const pk = picks.find(p => p.v === night) || picks.find(p => p.week) || picks[0];
    night = pk.dates[pk.dates.length - 1];
    const roster = Object.fromEntries(ps.map(p => [p.id, p.name])), who = Object.fromEntries((ea ? ea.members : []).map(m => [m.ea, m]));
    const nameOf = e => (who[e] && (who[e].roster_name || roster[who[e].player_id])) || e;
    const logoOf = {};
    sts.forEach(s => s && s.rows.forEach(r => { if (r.logo) logoOf[r.name.toLowerCase()] = '/api/img?u=' + encodeURIComponent(r.logo); }));

    // ผลจากเว็บลีกเป็นหลัก คืนที่ลีกไม่มี (เช่นนัดกระชับมิตร) ใช้ผลในเกม
    const oppOf = m => mine(m.home) ? m.away : m.home;
    const lgN = pk.ms;
    const eaN = real.filter(m => pk.dates.includes(nightOf(m.t))).sort((a, b) => a.t - b.t);
    const results = lgN.length ? lgN.map(m => { const h = mine(m.home), gf = h ? m.hs : m.as, ga = h ? m.as : m.hs;
      return {opp: oppOf(m), gf, ga, post: m.post, md: m.md, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', time: m.time, comp: compLabel(byKey[m.key])}; })
      : eaN.map(m => ({opp: m.opp, gf: m.gf, ga: m.ga, res: m.res, time: new Date(m.t * 1000).toTimeString().slice(0, 5), comp: m.comp || 'กระชับมิตร'}));
    results.forEach(r => r.logo = logoOf[r.opp.toLowerCase()]);
    // คนเล่นดีที่สุด: นัดในเกมคืนนั้นที่ตรงกับคู่แข่ง ถ้าจับคู่ไม่ได้ใช้ทุกนัดของคืนนั้น
    const opps = new Set(results.map(r => r.opp.toLowerCase())), matched = eaN.filter(m => opps.has(m.opp.toLowerCase())), use = matched.length || lgN.length ? matched : eaN;
    const agg = {};
    use.forEach(m => m.players.forEach(p => {
      const x = agg[p.ea] = agg[p.ea] || {ea: p.ea, pos: p.pos, n: 0, rat: 0, g: 0, a: 0, sh: 0, pm: 0, pa: 0, tm: 0, sav: 0, mom: 0};
      x.n++; x.rat += p.rat || 0; for (const k of ['g', 'a', 'sh', 'pm', 'pa', 'tm', 'sav', 'mom']) x[k] += p[k] || 0;
    }));
    const cand = Object.values(agg).filter(x => x.n * 2 >= use.length).map(x => Object.assign(x, {rat: x.rat / x.n, name: nameOf(x.ea)})).sort((a, b) => b.rat - a.rat || (b.g + b.a) - (a.g + a.a));
    const st = Object.assign({cat: 1 + Math.floor(Math.random() * 9999)}, post.st || {}, {night});
    post.st = st;
    const ki = Math.max(0, keys.findIndex(k => lgN.some(m => m.key === k))), table = sts[ki];

    app.innerHTML = `<div class="row"><h1>กราฟิกลงเพจ</h1><span class="sp"></span><button class="btn sm" id="cat">สุ่มหน้าแมวใหม่</button><button class="btn pri" id="png">บันทึกเป็นรูป</button></div>
      <div class="row">
        <label>เลือก <select id="night">${picks.map(p => `<option value="${p.v}" ${p === pk ? 'selected' : ''}>${esc(p.l)}</option>`).join('')}</select></label>
        <label>คนเล่นดีที่สุด <select id="top">${cand.map((c, i) => `<option value="${i}">${esc(c.name)} เรตติ้ง ${c.rat.toFixed(1)}</option>`).join('') || '<option value="">ไม่มีสถิติในเกม</option>'}</select></label>
        ${[['res', 'ผลการแข่ง'], ['top', 'คนเล่นดีที่สุด'], ['table', 'ตารางคะแนน']].map(([k, l]) => `<label class="small"><input type="checkbox" data-s="${k}" ${(st['no_' + k]) ? '' : 'checked'}> ${l}</label>`).join('')}
      </div>
      <p class="small muted">ผลจากเว็บลีก คนเล่นดีที่สุดเลือกจากเรตติ้งในเกมเฉลี่ยของนัดที่เลือก เปลี่ยนคนได้ที่ช่องด้านบน รูปแนวนอนขนาด 1600 x 900 ลงเพจได้เลย</p>
      ${lgN.length && lgN.filter(m => !m.post).length > use.length ? `<p class="small muted">ยังไม่มีสถิติในเกมของ ${lgN.filter(m => !m.post && !use.some(e => e.opp.toLowerCase() === oppOf(m).toLowerCase())).map(m => `${m.md ? 'MD' + m.md + ' ' : ''}${esc(oppOf(m))}`).join(', ')} คนเล่นดีที่สุดจึงคิดจาก ${use.length} นัดที่มี</p>` : ''}
      <div class="graphic wide" id="out"></div>`;
    const params = () => {
      const c = cand[+$('#top').value || 0];
      const tel = lgN.some(m => m.key.startsWith('tel')) || eaN.some(m => /^TEL/i.test(m.comp || '')) || (!st.no_table && table && keys[ki].startsWith('tel'));
      return {logo: LOGO, tel: tel ? TELLOGO : null, night, dates: pk.dates, week: pk.week, played: use.length, md: pk.md, cat: st.cat, face: c && faces[c.ea], results: st.no_res ? null : results,
        top: st.no_top || !c ? null : Object.assign({}, c, {pas: c.pa ? Math.round(c.pm / c.pa * 100) : null}),
        table: st.no_table || !table ? null : {rows: table.rows.map(r => Object.assign({}, r, {logo: logoOf[r.name.toLowerCase()]})), ours, t: table.t}};
    };
    const faces = await catFaces(cand);
    const draw = () => {
      const o = $('#out'); o.innerHTML = ''; o.appendChild(SHEETS.matchday(params()));
      $('#cat').hidden = !!faces[(cand[+$('#top').value || 0] || {}).ea];
    };
    $('#night').onchange = e => { location.hash = '#/post/' + e.target.value; };
    $('#top').onchange = draw;
    $('#cat').onclick = () => { st.cat = 1 + Math.floor(Math.random() * 9999); draw(); };
    $$('[data-s]').forEach(x => x.onchange = () => { st['no_' + x.dataset.s] = !x.checked; draw(); });
    $('#png').onclick = () => SHEETS.png(SHEETS.matchday(params()), `KC ${pk.week ? 'สรุปสัปดาห์ ' + pk.week : 'ผลการแข่ง'} ${pk.md ? pk.md + ' ' : ''}${night}.png`).catch(err);
    draw();
  }

  // หน้าแมวประจำตัว static/cats/<ชื่อในรายชื่อ ตัวเล็ก ไม่มีสัญลักษณ์>.png คืน {ea: ที่อยู่รูป}
  async function catFaces(list) {
    const faces = {};
    await Promise.all(list.map(async c => {
      const u = `/static/cats/${c.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.png`;
      if ((await fetch(u, {method: 'HEAD'}).catch(() => ({}))).ok) faces[c.ea] = u;
    }));
    return faces;
  }

  // ── อันดับนักเตะในทีม: เรตติ้ง ยิง แอสซิสต์ จากสถิติในเกม เลือกรายการได้ ──────────
  async function ranks(sel) {
    const [ea, ps] = await Promise.all([api('ea'), api('players').catch(() => [])]);
    const all = [...ea.matches, ...ea.league];
    if (!all.length) { app.innerHTML = '<h1>อันดับนักเตะ</h1><div class="msg">ยังไม่มีสถิติในเกม</div>'; return; }
    const roster = Object.fromEntries(ps.map(p => [p.id, p.name])), who = Object.fromEntries(ea.members.map(m => [m.ea, m]));
    const nameOf = e => (who[e] && (who[e].roster_name || roster[who[e].player_id])) || e;
    // รายการ: แต่ละรายการลีกที่จับคู่นัดได้ ลีกในเกม กระชับมิตรอื่น และทุกนัด
    const comps = [...new Set(all.map(m => m.comp).filter(Boolean))];
    const opts = [...comps.map(c => ['c:' + c, c, m => m.comp === c]),
      ['league', 'ลีกในเกม Clubs', m => m.kind === 'league'],
      ['friendly', 'กระชับมิตรอื่น ๆ', m => m.kind === 'friendly' && !m.comp],
      ['all', 'ทุกนัด', () => true]].filter(o => all.some(o[2]));
    const st = ranks.st = ranks.st || {min: 0};
    const o = opts.find(x => x[0] === sel) || opts[0];
    const ms = all.filter(o[2]).sort((a, b) => a.t - b.t);
    const agg = {};
    ms.forEach(m => m.players.forEach(p => {
      const x = agg[p.ea] = agg[p.ea] || {ea: p.ea, n: 0, rat: 0, g: 0, a: 0};
      x.n++; x.rat += p.rat || 0; x.g += p.g || 0; x.a += p.a || 0;
    }));
    const people = Object.values(agg).map(x => Object.assign(x, {rat: x.rat / x.n, name: nameOf(x.ea)}));
    const most = Math.max(...people.map(x => x.n)), defMin = ms.length >= 5 ? Math.max(1, Math.round(most * .3)) : 1;
    const minN = st.min || defMin, faces = await catFaces(people);
    const seed = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) + 1;
    const row = (x, v, note) => ({name: x.name, v, note, face: faces[x.ea], cat: seed(x.ea)});
    const games = x => x.n + ' นัด';
    const cols = [
      {head: 'TOP RATING', unit: 'เรตติ้งเฉลี่ย', rows: people.filter(x => x.n >= minN).sort((a, b) => b.rat - a.rat || b.n - a.n).slice(0, 3).map(x => row(x, x.rat.toFixed(1), games(x)))},
      {head: 'TOP SCORER', unit: 'ประตู', rows: people.filter(x => x.g).sort((a, b) => b.g - a.g || a.n - b.n).slice(0, 3).map(x => row(x, x.g, games(x)))},
      {head: 'TOP ASSIST', unit: 'แอสซิสต์', rows: people.filter(x => x.a).sort((a, b) => b.a - a.a || a.n - b.n).slice(0, 3).map(x => row(x, x.a, games(x)))},
    ];
    const last = nightOf(ms[ms.length - 1].t), first = nightOf(ms[0].t);
    const dfmt = n => new Date(n + 'T12:00:00').toLocaleDateString('th-TH', {day: 'numeric', month: 'short', year: '2-digit'});
    const isTel = /^TEL/i.test(o[1]);
    const params = () => ({logo: LOGO, tel: isTel ? TELLOGO : null, title: 'TOP PLAYERS',
      sub: [isTel ? '' : o[1], `${ms.length} นัด`, first === last ? dfmt(last) : `${dfmt(first)} ถึง ${dfmt(last)}`].filter(Boolean).join('  '), cols});
    app.innerHTML = `<div class="row"><h1>อันดับนักเตะ</h1><span class="sp"></span><button class="btn pri" id="png">บันทึกเป็นรูป</button></div>
      <div class="row">
        <label>รายการ <select id="comp">${opts.map(x => `<option value="${esc(x[0])}" ${x === o ? 'selected' : ''}>${esc(x[1])} (${all.filter(x[2]).length} นัด)</option>`).join('')}</select></label>
        <label>เรตติ้งนับคนที่ลงอย่างน้อย <select id="min">${[1, 2, 3, 5, 10].concat(defMin).filter((v, i, a) => a.indexOf(v) === i && v <= Math.max(most, 1)).sort((a, b) => a - b)
          .map(v => `<option value="${v}" ${v === minN ? 'selected' : ''}>${v} นัด</option>`).join('')}</select></label>
      </div>
      <p class="small muted">จากสถิติในเกม EA FC ของนัดที่เก็บไว้ อันดับ 3 คนแรกของแต่ละหมวด ยิงเท่ากันคนที่ลงน้อยกว่าอยู่ก่อน รูปแนวนอนขนาด 1600 x 900</p>
      <div class="graphic wide" id="out"></div>`;
    $('#out').appendChild(SHEETS.ranks(params()));
    $('#comp').onchange = e => { st.min = 0; location.hash = '#/ranks/' + encodeURIComponent(e.target.value); };
    $('#min').onchange = e => { st.min = +e.target.value; ranks(o[0]); };
    $('#png').onclick = () => SHEETS.png(SHEETS.ranks(params()), `KC อันดับนักเตะ ${o[1]}.png`).catch(err);
  }

  // พื้นหลังแบบโปสเตอร์ วาดด้วยชิ้นเดียวกับกราฟิก
  function bgdeco() {
    const old = document.getElementById('bgdeco'); if (old) old.remove();
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue('--' + n).trim();
    const W = innerWidth, H = innerHeight;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'bgdeco'; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
    const fr = DECO.frame(svg, W, H, {accent: v('accent'), blue: v('blue')}, 2);
    svg.querySelector('.deco-back > rect').setAttribute('opacity', .2);
    svg.querySelectorAll('.deco-back > path').forEach(p => p.setAttribute('opacity', Math.min(.4, +p.getAttribute('opacity'))));
    svg.querySelectorAll('.deco-back > g').forEach(g => g.setAttribute('opacity', .22));
    fr.front().setAttribute('opacity', .03);
    document.body.prepend(svg);
  }
  bgdeco();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(bgdeco, 200); });

  route();
})();
