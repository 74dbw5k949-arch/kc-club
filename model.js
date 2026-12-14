/* หน้าเกมโมเดลของทีม: 4 จังหวะของเกม + บทบาทรายตำแหน่ง
   เนื้อหามาจากหนังสือหลักการ (เกมรุก เกมรับ) ผ่าน /api/gamemodel
   กดแก้ไขที่หัวข้อไหนก็พิมพ์ทับข้อความได้ และกดแก้รูปเพื่อขยับคน ลูกศร บอล
   สิ่งที่แก้เก็บในฐานข้อมูลของเว็บ ทับเนื้อหาจากหนังสือ กดคืนค่าตามหนังสือได้ */
(function () {
  const LEGEND = `<div class="gm-legend">
    <span><i class="d us"></i>ทีมเรา</span><span><i class="d op"></i>คู่แข่ง</span>
    <span><i class="l p"></i>ส่งบอล</span><span><i class="l d2"></i>พาบอล</span><span><i class="l r"></i>วิ่ง</span></div>`;

  // ช่องที่แก้ได้ทุกช่องมี data-p บอกทางไปยังข้อมูล (เช่น figs.0.steps.2)
  const E = (tag, p, html, cls) => `<${tag} data-p="${p}"${cls ? ` class="${cls}"` : ''}>${html || ''}</${tag}>`;
  const PLAY = `<div class="gm-play"><button class="btn sm pri" data-m="play">เล่น</button><button class="btn sm" data-m="step">ทีละจังหวะ</button>
      <button class="btn sm" data-m="slow" aria-pressed="false">ช้า</button><button class="btn sm" data-m="still" hidden>ภาพนิ่ง</button><span class="small gm-way" data-m="way"></span></div>`;
  const steps = (f, i, cls) => `<ol${cls ? ` class="${cls}"` : ''}>${(f.steps || []).map((x, j) => E('li', `figs.${i}.steps.${j}`, x)).join('')}${E('li', `figs.${i}.steps.${(f.steps || []).length}`, '', 'gm-add')}</ol>`;
  const fig = (f, i, withSteps) => `<figure class="gm-fig" data-fig="${i}">${E('figcaption', `figs.${i}.title`, f.title)}
      <div class="gm-svg">${f.svg}<button class="btn sm gm-figbtn" data-editfig="${i}">แก้รูป</button></div>${MOTION.can(f.d) ? PLAY : ''}${withSteps ? steps(f, i) : ''}</figure>`;
  const tools = s => `<div class="gm-tools">
      ${s.edited ? '<span class="gm-mark">แก้แล้ว</span>' : ''}
      <button class="btn sm gm-ed" data-act="edit">แก้ไข</button>
      <button class="btn sm pri gm-ing" data-act="save">บันทึก</button>
      <button class="btn sm gm-ing" data-act="cancel">ยกเลิก</button>
      ${s.edited ? '<button class="btn sm gm-ing" data-act="reset">คืนค่าตามหนังสือ</button>' : ''}</div>`;

  const plain = x => (x || '').replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
  // เลขช่วง: ทางเลือกที่เริ่มจากจุดเดียวกันใช้เลขเดียวกัน ต่อท้ายด้วย .1 .2 .3
  function numbers(parts) {
    let n = 0, a = 0;
    return parts.map((p, i) => { if (!p.alt) { a = 0; return String(++n); } if (!(parts[i - 1] || {}).alt) { n++; a = 0; } return `${n}.${++a}`; });
  }

  // ── จอวิดีโอ ── ทุกหัวข้อที่มีภาพใช้จอเดียวกัน: วิดีโอใหญ่ซ้าย คำสั้นขวาไล่ตามจังหวะ ข้อความยาวอยู่ใน "อ่านเพิ่ม"
  const stage = moves => `<div class="gm-stage"><div class="gm-svg"></div>${moves ? `
      <input type="range" min="0" max="1000" value="0" data-m="seek" aria-label="เลื่อนวิดีโอ">${PLAY.replace('</div>', `${document.fullscreenEnabled ? '<button class="btn sm gm-full" data-full>เต็มจอ</button>' : ''}</div>`)}` : ''}</div>`;
  const chips = list => list.length < 2 ? '' : `<div class="gm-chips">${list.map((c, i) => `<button class="gm-chip" data-pick="${i}"><i>${c.no}</i>${c.name}</button>`).join('')}</div>`;
  const part = (s, k, no) => { const f = s.figs[k]; return `<div class="gm-part" data-part="${s.key}|${k}">
      <div class="gm-ptitle">${no ? `<span class="gm-pno">${no}</span>` : ''}${E('span', `figs.${k}.title`, f.title)}</div>${steps(f, k)}
      <div class="gm-svg gm-thumb">${f.svg}<button class="btn sm gm-figbtn" data-editfig="${k}">แก้รูปช่วงนี้</button></div>${f.cont && k === s.figs.length - 1 ? `<button class="btn sm gm-ing" data-delfig="${k}">ลบช่วงนี้</button>` : ''}</div>`; };
  const more = (s, rest, open) => s.text || s.text === '' || rest ? `<details class="gm-more"${open ? ' open' : ''}${!s.text && !rest ? ' data-empty' : ''}><summary>อ่านเพิ่ม</summary>
      ${E('p', 'text', s.text, 'gm-text')}${rest ? `<div class="gm-figs gm-rest" style="--n:2">${rest}</div>` : ''}</details>` : '';
  const rowsOf = s => s.rows ? `<div class="gm-rows">${s.rows.map(([a, b], i) => `<div>${E('span', `rows.${i}.0`, a, 'gm-pos')}${E('span', `rows.${i}.1`, b)}</div>`).join('')}</div>` : '';
  const tableOf = s => s.table ? `<div class="tablewrap"><table class="t gm-t"><thead><tr>${s.table.cols.map((c, j) => E('th', `table.cols.${j}`, c)).join('')}</tr></thead>
      <tbody>${s.table.rows.map((r, i) => `<tr>${r.map((c, j) => E('td', `table.rows.${i}.${j}`, c)).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  const trigOf = s => { const t = s.trigger; return t ? `<div class="gm-trig"><div class="gm-k">ทริกเกอร์</div>${E('b', 'trigger.title', t.title, 'gm-tt')}${E('p', 'trigger.lead', t.lead)}
      <ol>${t.items.map((x, j) => E('li', `trigger.items.${j}`, x)).join('')}${E('li', `trigger.items.${t.items.length}`, '', 'gm-add')}</ol></div>` : ''; };

  // หลายหัวข้อที่ภาพต่อเนื่องกัน รวมเป็นวิดีโอเดียว แต่ละหัวข้อแก้ข้อความของตัวเองได้
  function sequence(q, byKey) {
    const no = numbers(q.parts), name = p => { const s = byKey[p.sec]; return plain(s.figs[p.fig].title || (s.figs[p.fig].cont ? 'ช่วงต่อ' : s.title)); };
    const groups = [];
    q.parts.forEach((p, i) => { const g = groups[groups.length - 1]; if (g && g.sec === p.sec) g.parts.push(i); else groups.push({sec: p.sec, parts: [i]}); });
    const panel = g => {
      const s = byKey[g.sec], used = g.parts.map(i => q.parts[i].fig);
      const rest = s.figs.map((f, i) => used.includes(i) ? '' : fig(f, i, true)).join('');
      return `<div class="gm-panel gm-unit" data-key="${s.key}">${tools(s)}<h4>${E('span', 'title', s.title)}</h4>${E('p', 'lead', s.lead, 'gm-lead')}
        <div class="gm-parts">${g.parts.map(i => part(s, q.parts[i].fig, no[i])).join('')}</div>${more(s, rest)}</div>`;
    };
    return `<article class="gm-sec card gm-seq" data-seq="${q.key}">
      <div class="gm-unit gm-seqh" data-key="${q.key}">${tools(q)}<h3>${E('span', 'title', q.title)}</h3>${E('p', 'lead', q.lead, 'gm-lead')}</div>
      ${chips(q.parts.map((p, i) => ({no: no[i], name: name(p)})))}
      <div class="gm-seqb">${stage(true)}<div class="gm-words"><div class="gm-panels">${groups.map(panel).join('')}</div></div></div></article>`;
  }

  // หัวข้อเดียว: แต่ละภาพเป็นหนึ่งช่วง ภาพที่มีสองทางเลือกเป็นสองช่วง ไม่เชื่อมคนข้ามช่วงเพราะเป็นคนละสถานการณ์
  function partsOf(s) {
    const out = [];
    s.figs.forEach((f, i) => {
      const ways = MOTION.can(f.d) ? MOTION.compile(f.d, `${s.key}|${i}`, (f.steps || []).length).length : 1;
      for (let w = 0; w < ways; w++) out.push({sec: s.key, fig: i, way: w, solo: !f.cont && !f.flow, no: ways > 1 ? `${i + 1}.${w + 1}` : String(i + 1),
        name: plain(f.title || (f.cont ? 'ช่วงต่อ' : s.title)) + (w ? ' อีกทาง' : '')});
    });
    return out;
  }
  function section(s) {
    const n = s.n ? `<span class="gm-n">${s.n}</span>` : '', head = `${tools(s)}<h3>${n}${E('span', 'title', s.title)}</h3>${E('p', 'lead', s.lead, 'gm-lead')}`;
    if (!(s.figs || []).length)
      return `<article class="gm-sec card gm-unit" data-key="${s.key}">${head}${E('p', 'text', s.text, 'gm-text')}${s.wide ? `<div class="gm-wide">${s.wide}</div>` : ''}${rowsOf(s)}${tableOf(s)}${trigOf(s)}</article>`;
    const ps = partsOf(s), moves = s.figs.some(f => MOTION.can(f.d));
    const bare = !s.rows && !s.table && !s.figs.some(f => (f.steps || []).length);   // ไม่มีคำสั้นเลย เปิดข้อความเต็มไว้
    return `<article class="gm-sec card gm-seq gm-unit" data-seq="${s.key}" data-key="${s.key}">${head}${s.wide ? `<div class="gm-wide">${s.wide}</div>` : ''}
      ${chips(ps)}<div class="gm-seqb">${stage(moves)}<div class="gm-words">
        <div class="gm-parts">${s.figs.map((f, i) => part(s, i, s.figs.length > 1 ? i + 1 : '')).join('')}</div>${rowsOf(s)}${tableOf(s)}${more(s, '', bare)}</div></div>
      ${trigOf(s)}</article>`;
  }
  // ลำดับหัวข้อมาจากเซิร์ฟเวอร์ (c.items) วิดีโอรวมหลายหัวข้อนับเป็นหนึ่งรายการ ฉบับร่างมีแถบย้าย ซ่อน เพิ่ม
  function body(c, byKey, draft) {
    const seq = Object.fromEntries((c.seqs || []).map(q => [q.key, q]));
    const cutsNo = c.relaid || (c.seqs || []).some(q => q.parts.some(p => byKey[p.sec].n));
    const html = c.items.map(({key, hidden}, i) => {
      const s = seq[key] || byKey[key];
      const act = (op, label) => `<button class="btn sm" data-lay="${op}">${label}</button>`;
      if (hidden) return draft ? `<div class="gm-item off" data-item="${key}"><span class="small muted">ซ่อนอยู่ ${plain(s.title)}</span>${act('show', 'แสดง')}</div>` : '';
      const card = seq[key] ? sequence(s, byKey) : section(cutsNo ? Object.assign({}, s, {n: null}) : s);
      if (!draft) return card;
      return `<div class="gm-item" data-item="${key}"><div class="gm-ibar">${i ? act('up', 'ย้ายขึ้น') : ''}${i < c.items.length - 1 ? act('down', 'ย้ายลง') : ''}
        ${seq[key] || (s.figs || []).length ? '<button class="btn sm" data-addpart>เพิ่มช่วงวิดีโอ</button>' : ''}${seq[key] ? '' : act('copy', 'ทำสำเนา')}${s.added ? act('remove', 'ลบ') : act('hide', 'ซ่อน')}</div>${card}</div>`;
    }).join('');
    return html + (draft ? `<button class="gm-new" data-chap="${c.key}"><b>เพิ่มหัวข้อใหม่</b><span class="small muted">ได้จอวิดีโอกับรูปทรงทีมตั้งต้น แล้ววาดลูกศรเอง</span></button>` : '');
  }

  // ตัดแท็กที่ไม่ใช่ตัวหนาและขึ้นบรรทัด (เวลาวางข้อความจากที่อื่นจะติดแท็กมาเยอะ)
  function clean(el) {
    let s = el.innerHTML.replace(/<(\/?)strong\b[^>]*>/gi, '<$1b>').replace(/<div[^>]*>/gi, '<br>').replace(/<\/div>/gi, '');
    s = s.replace(/<(?!\/?(b|br|span)\b)[^>]*>/gi, '').replace(/&nbsp;/g, ' ').replace(/(<br>\s*)+$/i, '').trim();
    return s;
  }

  const MODE = 'kc.gm.draft';
  const lastPart = {};   // กลับมาช่วงเดิมหลังบันทึก

  function page(app, h, key) {
    return (async () => {
      key = key || 'attack';
      const RO = window.KC_SITE, want = !RO && localStorage.getItem(MODE) === '1';
      const d = await h.api('gamemodel?m=' + encodeURIComponent(key) + (want ? '&draft=1' : '')), draft = !!d.draft;
      const lock = !RO && d.has_draft && !draft;   // มีร่างค้างอยู่ ฉบับจริงดูอย่างเดียว
      const cur = d.moments.find(m => m.key === key) || d.moments[0];
      const cyc = d.moments.filter(m => m.no);
      const roles = d.moments.find(m => !m.no);
      const card = m => `<a class="gm-mo ${m.key === cur.key ? 'on' : ''}" href="#/model/${m.key}">
          ${m.no ? `<span class="gm-no">${String(m.no).padStart(2, '0')}</span>` : ''}
          <span class="gm-en">${m.en}</span><b>${m.name}</b><span class="gm-when">${m.when}</span>
          <span class="gm-cnt">${m.count} หัวข้อ</span></a>`;
      const chaps = cur.chapters || [];
      const byKey = {};
      chaps.forEach(c => { byKey[c.key] = c; c.sections.forEach(s => { byKey[s.key] = s; }); (c.seqs || []).forEach(q => { byKey[q.key] = q; }); });
      app.innerHTML = `
        <div class="row"><h1>เกมโมเดล</h1><span class="sp"></span>${RO ? `<span class="muted">KC CLUB ระบบ ${d.system}</span>` : `<div class="gm-mode">
          <button class="btn ${draft ? '' : 'on'}" data-mode="0">ฉบับจริง</button><button class="btn ${draft ? 'on' : ''}" data-mode="1">ฉบับร่าง</button></div>`}</div>
        ${draft ? `<div class="gm-draft"><b>กำลังแก้ฉบับร่าง</b><span>แก้ เพิ่ม ซ่อน ย้ายได้เต็มที่ ฉบับจริงยังไม่เปลี่ยน</span><span class="sp"></span>
          <button class="btn sm" data-draft="discard">ทิ้งร่าง</button><button class="btn sm pri" data-draft="publish">ใช้ร่างนี้เป็นฉบับจริง</button></div>`
          : lock ? '<div class="gm-draft"><span>มีฉบับร่างที่ยังแก้ไม่เสร็จ หน้านี้ดูได้อย่างเดียว ถ้าจะแก้ให้ไปที่ฉบับร่าง</span></div>' : ''}
        <div class="gm-cycle">${cyc.map(card).join('<span class="gm-arr" aria-hidden="true"></span>')}</div>
        <div class="gm-rolesrow">${roles ? card(roles) : ''}</div>
        <div class="gm-head">
          <div><span class="gm-en">${cur.en}</span><h2>${cur.name}</h2></div>
          ${chaps.length > 1 ? `<nav class="gm-toc">${chaps.map((c, i) => `<a href="#gmc${i}" data-jump="gmc${i}">${(c.opener && c.opener.title) || c.title}</a>`).join('')}</nav>` : ''}
        </div>
        <div class="row">${LEGEND}<span class="sp"></span><span class="small muted gm-edithint"${lock ? ' hidden' : ''}>กดแก้ไขที่หัวข้อไหนก็ได้ เพื่อเปลี่ยนคำพูดหรือแก้รูป</span></div>
        <div class="gm${lock ? ' lock' : ''}">${chaps.map((c, i) => `
          <section class="gm-ch" id="gmc${i}">
            ${chaps.length > 1 || c.opener ? `<div class="gm-chh gm-unit" data-key="${c.key}"><span class="gm-chno">${String(i + 1).padStart(2, '0')}</span>
              <div>${E('h2', 'opener.title', c.opener ? c.opener.title : c.title)}${E('p', 'opener.lead', c.opener ? c.opener.lead : '', 'gm-lead')}</div>${tools(c)}</div>` : ''}
            ${body(c, byKey, draft)}
          </section>`).join('')}</div>`;
      // ลิงก์ในหน้า ห้ามไปเปลี่ยน hash เพราะ hash ใช้เป็นเส้นทางของเว็บ
      app.querySelectorAll('[data-jump]').forEach(a => a.onclick = ev => {
        ev.preventDefault(); document.getElementById(a.dataset.jump).scrollIntoView({behavior: 'smooth', block: 'start'});
      });

      // ── ภาพขยับ ── เล่นทีละภาพ กดภาพใหม่ภาพเก่าหยุด
      const players = {};
      let playing = null;
      const solo = me => { if (playing && playing !== me) playing.pause(); playing = me; };
      app.querySelectorAll('.gm-unit').forEach(u => {
        const s = byKey[u.dataset.key];
        if (u.classList.contains('gm-chh')) return;
        u.querySelectorAll('.gm-fig').forEach(el => {
          const i = +el.dataset.fig, f = s.figs[i];
          if (!MOTION.can(f.d)) return;
          const lis = (f.steps || []).map((_, j) => u.querySelector(`[data-p="figs.${i}.steps.${j}"]`)).filter(Boolean);
          const id = s.key + '|' + i;
          players[id] = MOTION.attach(el, f, id, lis, solo);
        });
      });
      MOTION.page = players;

      // ── วิดีโอหลายช่วง ──
      const seqs = {};
      app.querySelectorAll('.gm-seq').forEach(el => {
        const key = el.dataset.seq, parts = byKey[key].parts || partsOf(byKey[key]), F = parts.map(p => byKey[p.sec].figs[p.fig]);
        const all = [...el.querySelectorAll('.gm-part')], pe = parts.map(p => all.find(e => e.dataset.part === `${p.sec}|${p.fig}`));
        const lis = pe.map(e => [...e.querySelectorAll('ol > li:not(.gm-add)')]);
        const panels = [...el.querySelectorAll('.gm-panel')], chip = [...el.querySelectorAll('.gm-chip')], host = el.querySelector('.gm-stage');
        const tmp = document.createElement('div'), back = lastPart[key] || 0, busy = () => el.classList.contains('editing') || el.querySelector('.editing');
        const stills = F.map(f => { tmp.innerHTML = f.svg; return tmp.firstElementChild; });
        const show = i => {
          lastPart[key] = i;
          chip.forEach((c, j) => { c.classList.toggle('on', j === i); if (j === i) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current'); });
          all.forEach(e => e.classList.toggle('on', e === pe[i]));
          panels.forEach(p => p.classList.toggle('on', p.contains(pe[i])));
        };
        if (!host.querySelector('.gm-play')) {   // ภาพนี้ไม่มีอะไรขยับ แสดงเป็นภาพนิ่ง
          const still = i => { show(i || 0); host.querySelector('.gm-svg').replaceChildren(stills[i || 0]); };
          seqs[key] = {still, pause() {}, pick: still}; still(0);
        } else {
          // ช่วงที่ใช้ภาพเดียวกันสองทาง ใช้รายการขั้นตอนร่วมกัน ให้ช่วงที่กำลังเล่นเป็นคนไฮไลต์
          seqs[key] = MOTION.attachSeq(host, parts.map((p, i) => ({d: F[i].d, key: `${p.sec}|${p.fig}`, n: (F[i].steps || []).length, alt: p.alt, way: p.way})), {
            part: show, steps: i => pe[i] === pe[lastPart[key]] && i !== lastPart[key] ? [] : lis[i], still: i => stills[i], play: solo});
          if (back && back < parts.length) seqs[key].still(back);
          const full = host.querySelector('[data-full]'), room = el.querySelector('.gm-seqb');
          if (full) full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : room.requestFullscreen();
        }
        chip.forEach((c, i) => c.onclick = () => { if (!busy()) seqs[key].pick(i); });
      });
      // เต็มจอ: เว้นวรรคเล่นหรือหยุด ลูกศรขวาทีละจังหวะ ลูกศรซ้ายย้อนไปต้นช่วงหรือช่วงก่อน
      document.onfullscreenchange = () => document.querySelectorAll('[data-full]').forEach(b => { b.textContent = document.fullscreenElement && document.fullscreenElement.contains(b) ? 'ออกจากเต็มจอ' : 'เต็มจอ'; });
      document.onkeydown = ev => {
        const r = document.fullscreenElement; if (!r || !r.classList.contains('gm-seqb')) return;
        const b = {' ': 'play', ArrowRight: 'step'}[ev.key], q = seqs[r.closest('.gm-seq').dataset.seq];
        if (b) { ev.preventDefault(); r.querySelector(`[data-m=${b}]`).click(); }
        else if (ev.key === 'ArrowLeft') { ev.preventDefault(); const p = q.S.parts[q.cur]; q.seek(q.T > p.t1 + .6 || !q.cur ? p.t1 : q.S.parts[q.cur - 1].t1); }
      };
      MOTION.seqs = seqs;

      // ── แก้ไข ──
      const reload = async () => { const y = window.scrollY; await page(app, h, key); window.scrollTo(0, y); };
      const changes = u => {
        const out = {};
        u.querySelectorAll('[data-p]').forEach(el => { const v = clean(el); if (v !== el.dataset.orig) out[el.dataset.p] = v; });
        return out;
      };
      const post = (k, body) => h.api('gamemodel/edit', {method: 'POST', body: Object.assign({key: k, draft}, body)});
      function setEditing(u, on) {
        u.classList.toggle('editing', on);
        if (on) Object.keys(players).forEach(id => { if (id.startsWith(u.dataset.key + '|')) players[id].toStill(); });
        const sq = u.closest('.gm-seq');
        if (sq) {
          sq.classList.toggle('busy', sq.classList.contains('editing') || !!sq.querySelector('.editing'));
          if (on) u.querySelectorAll('.gm-more').forEach(x => { x.open = true; });
          if (on) seqs[sq.dataset.seq].still();
        }
        u.querySelectorAll('[data-p]').forEach(el => {
          if (on) { el.dataset.orig = clean(el); el.contentEditable = 'true'; }
          else { el.removeAttribute('contenteditable'); }
        });
      }
      // ── ฉบับร่าง ──
      const say = (fn) => async ev => { try { await fn(ev); } catch (e) { h.toast && h.toast(e.message); } };
      const unsaved = () => app.querySelector('.editing') && !confirm('มีหัวข้อที่แก้ค้างอยู่ ยังไม่ได้บันทึก ไปต่อเลยไหม');
      app.querySelectorAll('[data-mode]').forEach(b => b.onclick = say(async () => {
        if (unsaved()) return;
        const on = b.dataset.mode === '1';
        if (on && !d.has_draft) { await h.api('gamemodel/draft', {method: 'POST', body: {op: 'start'}}); h.toast && h.toast('เริ่มฉบับร่างจากฉบับจริงแล้ว'); }
        localStorage.setItem(MODE, on ? '1' : '0'); await reload();
      }));
      app.querySelectorAll('[data-draft]').forEach(b => b.onclick = say(async () => {
        const op = b.dataset.draft;
        if (unsaved()) return;
        if (!confirm(op === 'publish' ? 'ใช้ร่างนี้เป็นฉบับจริง ทุกหมวดของเกมโมเดลจะเปลี่ยนตามร่าง' : 'ทิ้งร่างนี้ ทุกอย่างที่แก้ในร่างจะหายจากหน้าเว็บ ฉบับจริงไม่เปลี่ยน')) return;
        await h.api('gamemodel/draft', {method: 'POST', body: {op}});
        localStorage.setItem(MODE, '0'); h.toast && h.toast(op === 'publish' ? 'ใช้เป็นฉบับจริงแล้ว' : 'ทิ้งร่างแล้ว'); await reload();
      }));
      const lay = async (op, chap, k) => {
        const x = await h.api('gamemodel/layout', {method: 'POST', body: {m: key, op, chap, key: k}});
        await reload();
        const el = [...app.querySelectorAll('.gm-item')].find(e => e.dataset.item === x.key);
        if (el && op !== 'hide') el.scrollIntoView({block: op === 'show' || op === 'add' || op === 'copy' ? 'start' : 'nearest'});
        return el;
      };
      const chapOf = el => chaps[+el.closest('.gm-ch').id.slice(3)].key;
      app.querySelectorAll('[data-lay]').forEach(b => b.onclick = say(async () => {
        if (unsaved()) return;
        if (b.dataset.lay === 'remove' && !confirm('ลบหัวข้อนี้ออกจากร่าง')) return;
        await lay(b.dataset.lay, chapOf(b), b.closest('.gm-item').dataset.item);
      }));
      app.querySelectorAll('.gm-new').forEach(b => b.onclick = say(async () => {
        if (unsaved()) return;
        const el = await lay('add', b.dataset.chap); if (el) el.querySelector('[data-act=edit]').click();
      }));
      // ช่วงใหม่เริ่มจากตำแหน่งที่ช่วงก่อนจบ ต่อจากช่วงสุดท้ายของหัวข้อที่กำลังดูอยู่
      app.querySelectorAll('[data-addpart]').forEach(b => b.onclick = say(async () => {
        if (unsaved()) return;
        const el = b.closest('.gm-item').querySelector('.gm-seq'), sk = el.dataset.seq, parts = byKey[sk].parts || partsOf(byKey[sk]);
        const sec = parts[lastPart[sk] || 0].sec, at = parts.map(p => p.sec).lastIndexOf(sec), s = byKey[sec], S = seqs[sk].S, f = s.figs[parts[at].fig];
        const m = S ? S.parts[at].m : MOTION.sequence([{d: f.d, key: '', n: 0}]).parts[0].m;
        await post(sec, {patch: {[`figs.${s.figs.length}.d`]: MOTION.endOf(f.d, m)}});
        lastPart[sk] = at + 1; h.toast && h.toast('เพิ่มช่วงแล้ว กดแก้ไขเพื่อวาดลูกศรและใส่คำ'); await reload();
      }));
      app.querySelectorAll('[data-delfig]').forEach(b => b.onclick = say(async () => {
        if (!confirm('ลบช่วงนี้ออกจากวิดีโอ')) return;
        const u = b.closest('.gm-unit'); lastPart[b.closest('.gm-seq').dataset.seq] = 0;
        await post(u.dataset.key, {delfig: +b.dataset.delfig}); await reload();
      }));

      app.querySelectorAll('.gm-unit').forEach(u => {
        const k = u.dataset.key;
        u.querySelector('[data-act=edit]').onclick = () => {
          setEditing(u, true);
          const first = u.querySelector('[data-p]'); if (first) first.focus();
        };
        u.querySelector('[data-act=cancel]').onclick = () => reload();
        u.querySelector('[data-act=save]').onclick = async () => {
          const patch = changes(u);
          if (!Object.keys(patch).length) { setEditing(u, false); return; }
          try { await post(k, {patch}); h.toast && h.toast('บันทึกแล้ว'); await reload(); }
          catch (e) { h.toast && h.toast(e.message); }
        };
        const rs = u.querySelector('[data-act=reset]');
        if (rs) rs.onclick = async () => {
          if (!confirm(byKey[k].added ? 'คืนหัวข้อนี้กลับเป็นตอนที่เพิ่งเพิ่มเข้ามา' : 'คืนหัวข้อนี้กลับเป็นตามหนังสือ ทั้งข้อความและรูปที่แก้ไว้จะหายไป')) return;
          await post(k, {reset: true}); h.toast && h.toast('คืนค่าตามหนังสือแล้ว'); await reload();
        };
        u.querySelectorAll('[data-editfig]').forEach(b => b.onclick = () => {
          const i = +b.dataset.editfig, s = byKey[k], f = s.figs[i];
          GMEDIT.open(f.d, s.title.replace(/<[^>]+>/g, ''), async nd => {
            // เก็บข้อความที่พิมพ์ค้างไว้ไปพร้อมรูปด้วย จะได้ไม่หาย
            const patch = u.classList.contains('editing') ? changes(u) : {};
            patch[`figs.${i}.d`] = nd;
            await post(k, {patch}); h.toast && h.toast('บันทึกรูปแล้ว'); await reload();
          });
        });
        // Enter ในช่องหัวข้อสั้น ๆ ไม่ขึ้นบรรทัด แต่บันทึกเลย
        u.querySelectorAll('h2[data-p], h3 [data-p], h4 [data-p], .gm-ptitle [data-p], figcaption[data-p], th[data-p], .gm-pos[data-p]').forEach(el => el.onkeydown = ev => {
          if (ev.key === 'Enter') { ev.preventDefault(); u.querySelector('[data-act=save]').click(); }
        });
      });
    })();
  }

  window.MODEL = {page};
})();
