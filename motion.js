/* เกมโมเดลแบบขยับได้
   หลักเดียว: ขยับตามลูกศรในภาพเท่านั้น คนที่ไม่มีลูกศรยืนนิ่ง ไม่แต่งการวิ่งเพิ่ม
   หน่วยสนาม 10 หน่วย = 1 เมตร ความเร็วคนกับบอลจึงคิดจากระยะจริง
   compile() แปลงภาพเป็นเส้นเวลา ไม่ยุ่งกับหน้าเว็บ ทดสอบได้ด้วย node tests/motion.test.js */
(function (root) {
  const V = {run: 62, dribble: 52, ball: 150, long: 210};   // หน่วยต่อวินาที (6.2, 5.2, 15, 21 เมตรต่อวินาที)
  const HOLD = .7, GAP = .2, HEAD = .5, TURN = .55;                   // รับแล้วตั้งตัว, พักระหว่างจังหวะ, คนวิ่งออกก่อนบอล

  // จังหวะของภาพที่ดูจากเลขอย่างเดียวไม่ได้ กำหนดตามคำอธิบายในหนังสือ
  // sig = ชนิดลูกศรเรียงกัน ถ้าโค้ชเพิ่มหรือลบลูกศร จะกลับไปเรียงตามเลขให้เอง
  // do = ลูกศรลำดับที่ (เริ่ม 0), w = เริ่มหลังจังหวะก่อนหน้าเริ่มไปแล้วกี่วินาที, s = ขั้นใต้ภาพที่ตรงกัน
  // one = ชุดบอลจังหวะเดียว ส่งแรงขึ้น ไม่หยุดตั้งตัว ไม่พักระหว่างจังหวะ (เลขน้อยกว่า 1 = วินาทีที่บอลติดเท้า ใช้ตอนเปลี่ยนมุมเยอะ)
  // late = ป้ายที่จริงตอนจบจังหวะแล้วเท่านั้น (show = ให้ขึ้นเมื่อจังหวะนั้นจบ ไม่ต้องรอจบทั้งภาพ), cut = จังหวะที่เริ่มเห็นกากบาทปิดทางส่ง
  // bg = คู่แข่งขยับทั้งทีมเป็นฉากหลังตลอดช่วงส่งบอล ไม่นับเป็นจังหวะ, d = ใช้เวลาอย่างน้อยกี่วินาที
  const SPEC = {
    // ครองบอล: ส่งวน 6 ลูก คู่แข่งโล้ตามบอลไปขวา แล้วเจอ CAM ซ้ายฟรี
    'attack|สไตล์การเล่นเกมรุก|1|0': {sig: 'pppppppoooooo', beats: [{do: [0], s: [1]}, {do: [1], s: [1]}, {do: [2], s: [2]},
      {do: [3, [7, .1], [8, .1], [9, .1], [10, .1], [11, .1], [12, .1]], s: [2]}, {do: [4], w: 1.1, s: [2]}, {do: [5], s: [2]}, {do: [6], s: [3]}]},
    'attack|สไตล์การเล่นเกมรุก|1|1': [{sig: 'drrrr', beats: [{do: [0, 1, 2, 3, 4], s: [1]}], tail: []},
      {sig: 'drrrrrroooo', beats: [{do: [0], s: [1]}, {do: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], w: .45, s: [2]}], tail: []}],
    'attack|ซัพพอร์ตใกล้หรือไกล|1|0': {sig: 'orrp', beats: [{do: [0], s: [1]}, {do: [1, 2], w: .5, s: [2]}, {do: [3], s: [3]}]},
    'attack|ซัพพอร์ตใกล้หรือไกล|1|1': {sig: 'rrrrp', beats: [{do: [0, 1], s: [1, 2]}, {do: [2, 3], w: 1, s: [3]}, {do: [4], s: [4]}]},
    // คู่แข่ง 3 คนปิด LW, CM และ LCB ก่อน เว้นให้เห็นว่า CAM ฟรี แล้วค่อยส่ง
    'attack|สร้างไดมอนด์|1|0': [{sig: 'pp', beats: [{do: [0], s: [1]}, {do: [1], s: [2]}]},
      {sig: 'ooop', beats: [{do: [0, 1, 2], s: [1]}, {do: [3], w: 3.4, s: [2, 3]}], late: ['rings', 'labels'], show: 0}],
    'attack|ชนะไลน์แรก แล้วเปลี่ยนสปีด|1|0': {sig: 'p', late: ['labels']},
    'attack|ชนะไลน์แรก แล้วเปลี่ยนสปีด|1|1': {sig: 'drrrrr', beats: [{do: [0, 1, 2, 3, 4, 5], s: [1, 2]}]},
    // บอลมาซ้าย คู่แข่งโล้ตามทั้งทีม แล้วคืนหลังเปลี่ยนแกนไปขวา
    'attack|เมื่อชนะไลน์เพรสไม่ได้|1|0': {sig: 'pppooooooo', beats: [{do: [0, [3, .1], [4, .1], [5, .1], [6, .1], [7, .1], [8, .1], [9, .1]], s: [1]}, {do: [1], s: [2]}, {do: [2], s: [3]}]},
    'attack|เมื่อชนะไลน์เพรสไม่ได้|1|1': {sig: 'rprr', beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2, 3], w: .5, s: [3]}]},
    // ตีบอลรูปตัว U: รับแล้วส่งต่อเลย คู่แข่งวิ่งตามระหว่างที่บอลเคลื่อน
    'attack|ตีบอลแนวกว้าง|1|0': [{sig: 'pppo', beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2], s: [3]}, {do: [3], w: .5, s: [4]}]},
      {sig: 'ppppoooo', one: .41, beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2, 4, 5, 6, 7], w: .3, s: [2]}, {do: [3], w: .3, s: [3]}]},
      {sig: 'ppppoooooooooo', one: .41, beats: [{do: [[4, 0.5], [5, 0.5], [6, 0.5], [7, 0.5], [8, 0.5], [9, 0.5], [10, 0.5], [11, 0.5], [12, 0.5], [13, 0.5]], s: [], bg: 1, d: 6}, {do: [0], w: 0, s: [1]}, {do: [1], w: 0.05, s: [2]}, {do: [2], w: 0.05, s: [2]}, {do: [3], w: 0.05, s: [3]}]}],
    'attack|ตีบอลแนวกว้าง|1|1': [{sig: 'ppppoooo', one: .41, beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2, 4, 5, 6, 7], w: .3, s: [2]}, {do: [3], w: .3, s: [3]}]},
      {sig: 'ppppoooooooooo', one: .41, beats: [{do: [[4, 0.5], [5, 0.5], [6, 0.5], [7, 0.5], [8, 0.5], [9, 0.5], [10, 0.5], [11, 0.5], [12, 0.5], [13, 0.5]], s: [], bg: 1, d: 6}, {do: [0], w: 0, s: [1]}, {do: [1], w: 0.05, s: [2]}, {do: [2], w: 0.05, s: [2]}, {do: [3], w: 0.05, s: [3]}]}],
    'attack|เพิ่มจำนวนตรงกลาง|1|0': [{sig: 'oo'}, {sig: 'orp', beats: [{do: [0], s: [1]}, {do: [1], w: .8, s: [2]}, {do: [2], s: [3]}]}],
    'attack|หาตัวฟรีแมน|1|0': [{sig: 'pp'}, {sig: 'ppppoooooo', one: .41, beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2, 4, 5, 6, 7, 8, 9], w: .3, s: [2]}, {do: [3], w: .3, s: [3]}]},
      {sig: 'pppoooooooooo', one: .41, beats: [{do: [[3, 0.5], [4, 0.5], [5, 0.5], [6, 0.5], [7, 0.5], [8, 0.5], [9, 0.5], [10, 0.5], [11, 0.5], [12, 0.5]], s: [], bg: 1, d: 4.4}, {do: [0], w: 0, s: [1]}, {do: [1], w: 0.05, s: [2]}, {do: [2], w: 0.05, s: [3]}]}],
    'attack|หาตัวฟรีแมน|1|1': [{sig: 'pd'}, {sig: 'prp', one: .24, beats: [{do: [0], s: [1]}, {do: [1], w: .5, s: [2]}, {do: [2], s: [3]}]},
      {sig: 'pprpoooooooooo', one: .46, beats: [{do: [[4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0], [13, 0]], s: [], bg: 1, d: 2.2}, {do: [0], w: 0, s: [1]}, {do: [1], w: .05, s: [2]}, {do: [2], w: 1, s: [3]}, {do: [3], w: .05, s: [3]}]}],
    'attack|หาตัวฟรีแมน|1|2': {sig: 'oporp', beats: [{do: [0], s: [1]}, {do: [1], w: .4, s: [2]}, {do: [2], w: .8, s: [3]}, {do: [3], s: [4]}, {do: [4], s: [5]}]},
    'attack|โจมตีริมเส้น เพิ่มคนในกรอบ|1|0': [{sig: 'drrrrr', beats: [{do: [0, 1, 2, 3, 4, 5], s: [1, 2, 3, 4, 5]}]},
      {sig: 'drrrrrpp', beats: [{do: [0, 1, 2, 3, 4], s: [1, 2, 3, 4]}, {do: [5, 6], s: [5]}, {do: [7], s: [5]}]}],   // คนเข้ากรอบก่อน แล้ว CAM ฝั่งไกลมายิงคัทแบ็ค
    'attack|โจมตีตรงกลาง|1|0': {sig: 'rpprp', ways: [
      [{do: [0, 1], s: [1]}, {do: [2], s: [2]}], [{do: [0, 1], s: [1]}, {do: [3, 4], s: [3]}]]},
    'attack|โจมตีตรงกลาง|1|1': {sig: 'pprp', ways: [
      [{do: [0], s: [1]}, {do: [1], s: [2]}], [{do: [0], s: [1]}, {do: [2, 3], s: [3]}]]},
    'def_tr|วางตัวป้องกันไว้ก่อน|1|0': {sig: 'orr', beats: [{do: [0], s: [1]}, {do: [1, 2], w: .4, s: [2]}]},
    'def_tr|เคาน์เตอร์เพรสซิ่ง|1|0': {sig: 'rrr', beats: [{do: [0, 1, 2], s: [1, 2, 3]}]},
    'defence|รอให้ทริกเกอร์เกิดก่อนเท่านั้น|1|0': {sig: 'q', late: ['rings', 'labels']},
    'defence|รอให้ทริกเกอร์เกิดก่อนเท่านั้น|1|1': {sig: 'qr', beats: [{do: [0, [1, .25]], s: [1]}], late: ['rings', 'labels']},
    'defence|CAM ใกล้บอลบังทางส่ง DM|1|0': {sig: 'qr', beats: [{do: [0], s: [1]}, {do: [1], w: .3, s: [2]}]},
    'defence|CM ไกลบอลบังทางส่ง AM|1|0': {sig: 'orr', beats: [{do: [0], s: [1]}, {do: [1, 2], w: .35, s: [2]}]},
    'defence|ข้อยกเว้น ปีกคู่แข่งลงไปรับต่ำ|1|0': {sig: 'or', beats: [{do: [0], s: [1]}, {do: [1], w: .35, s: [2]}]},
    'defence|แนวหลังโล้ซ้าย RW ลงมาต่อไลน์|1|0': {sig: 'rrro', beats: [{do: [0, 1, 2, 3], s: [1, 2]}]},
    'defence|ST ปิดแนวลึก พร้อมเพรส|1|0': {sig: 'qr', beats: [{do: [0], s: [1]}, {do: [1], w: .3, s: [2]}]},
    'defence|เมื่อเพรสไม่สำเร็จ|1|0': {sig: 'qrrr', beats: [{do: [0], s: []}, {do: [1, 2], s: [1]}, {do: [3], w: .3, s: [2]}]},
    'defence|เมื่อเพรสไม่สำเร็จ|1|1': {sig: 'qrrrr', beats: [{do: [0], s: []}, {do: [1, 2], w: .4, s: [1]}, {do: [3, 4], w: .3, s: [2]}]},
    'defence|เมื่อเพรสไม่สำเร็จ|1|2': {sig: 'qrrrrrrr', beats: [{do: [0], s: []}, {do: [1, 2, 3, 4, 5, 6, 7], w: .4, s: [1]}]},
    'defence|คู่แข่งส่งคืนหลัง ดันไลน์ทันที|1|0': {sig: 'qrrrrr', beats: [{do: [0], s: [1]}, {do: [1, 2, 3, 4, 5], w: .3, s: [2]}], late: ['rings', 'labels', 'lines']},
    'defence|คู่แข่งส่งขวางสนาม ดันไลน์เช็คล้ำหน้า|1|0': {sig: 'q', late: ['rings', 'labels']},
    'defence|หัวใจสำคัญ ดันแล้วดรอปกลับทันที|1|0': {sig: 'qrrrr', beats: [{do: [0], s: [1]}, {do: [1, 2, 3, 4], w: .3, s: [2]}], late: ['lines']},
    'defence|หัวใจสำคัญ ดันแล้วดรอปกลับทันที|1|1': {sig: 'orrr', beats: [{do: [0], s: [1]}, {do: [1, 2, 3], w: .35, s: [2]}]},
    'defence|จังหวะที่ห้ามดันไลน์เด็ดขาด|1|0': {sig: 'rrr', beats: [{do: [0, 1, 2], s: [1, 2]}]},
    'defence|จังหวะที่ห้ามดันไลน์เด็ดขาด|1|1': {sig: 'oorrrrr', beats: [{do: [0, 1, 2, 3, 4, 5, 6], s: [1, 2]}]},
    'defence|ตำแหน่งและการบล็อกครอส|1|1': {sig: 'rr', beats: [{do: [0], s: [1, 2]}, {do: [1], w: .3, s: [3]}]},
    // CM ซ้าย ชน ST คืน CM ขวา แล้วแทงให้ CAM ที่ออกวิ่งตอน ST คืนบอล
    'attack|เล่นร่วมกัน วิ่งเป็นตัวที่สาม|1|0': [{sig: 'ppr'}, {sig: 'pprp', one: 1, beats: [{do: [0], s: [1]}, {do: [1, [2, .25]], s: [2]}, {do: [3], s: [3]}]}],
    // แบบร่างเรียงลูกศรเป็น ppr จึงไม่กระทบฉบับจริงที่เป็น prp
    'attack|เล่นร่วมกัน วิ่งเป็นตัวที่สาม|1|1': [{sig: 'prp'}, {sig: 'ppr', one: 1, beats: [{do: [0], s: [1]}, {do: [2], w: .65, s: [2]}, {do: [1], s: [3]}]}],
    // หัวข้อที่เพิ่มจากภาพตัวอย่างของโค้ช 14 ธ.ค.
    'attack|newthird|1|0': {sig: 'oppd', one: .24, beats: [{do: [0], s: [1]}, {do: [1], w: .9, s: [2]}, {do: [2], s: [3]}, {do: [3], s: [4]}]},
    'attack|newcam|1|1': {sig: 'porp', beats: [{do: [0], s: [1]}, {do: [1, [2, .2]], w: .6, s: [2]}, {do: [3], s: [3]}]},
    // ST ลงมา CM ชน ST คืน CM อีกคน แล้วแทงให้ CAM ที่ออกวิ่งตอนบอลเข้าเท้า ST
    'attack|newlink|1|0': [{sig: 'rpp', beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2], s: [3]}]},
      {sig: 'ropprrop', one: .24, beats: [{do: [0, [1, .25]], s: [1]}, {do: [2, [4, .6], [5, .6], [6, .85]], s: [2]}, {do: [3], w: .3, s: [3]}, {do: [7], w: .6, s: [4]}]}],
    'attack|newlink|1|1': {sig: 'rorp', beats: [{do: [0, [1, .3]], s: [1]}, {do: [2], w: .9, s: [2]}, {do: [3], s: [3]}]},
    'attack|newlink|1|2': {sig: 'rrop', beats: [{do: [0], s: [1]}, {do: [1, [2, .25]], w: .6, s: [2]}, {do: [3], s: [3]}]},
    'attack|newpair|1|0': {sig: 'rpp', one: .24, beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2], s: [3]}]},
    'attack|newdecoy|1|0': {sig: 'rorp', beats: [{do: [0, [1, .2]], s: [1]}, {do: [2], w: 1, s: [2]}, {do: [3], s: [3]}], late: ['rings'], show: 0},
    'att_tr|แดนกลาง จ่ายสั้น 1 ครั้ง แล้วสวนทันที|1|0': {sig: 'qooprprr', beats: [{do: [0], s: [1]}, {do: [1, 2], s: [1]}, {do: [3], w: .3, s: [2]}, {do: [4, 5, 6, 7], s: [3]}]},
    'att_tr|แดนล่าง จ่ายสั้นก่อน แล้วดูว่าสวนได้ไหม|1|0': {sig: 'oprpr', beats: [{do: [0], s: [1]}, {do: [1], w: .3, s: [1]}, {do: [2, 3, 4], s: [2]}]},
    'att_tr|แดนล่าง จ่ายสั้นก่อน แล้วดูว่าสวนได้ไหม|1|1': {sig: 'opop', beats: [{do: [0], s: [1]}, {do: [1], w: .3, s: [1]}, {do: [2], s: [2]}, {do: [3], w: .5, s: [2]}], cut: 2},
    'roles|ในแดนบน|1|0': [{sig: 'dpr', beats: [{do: [0, 2], s: [1, 3]}, {do: [1], s: [2]}]},
      {sig: 'drrrrrpp', beats: [{do: [0, 1, 2, 3, 4], s: [1, 2, 3]}, {do: [5, 6], s: [4]}, {do: [7], s: [4]}]}],
    'roles|ระหว่างไลน์และฮาล์ฟสเปซ|1|0': {sig: 'pdr', beats: [{do: [0], s: [1]}, {do: [1], s: [2]}, {do: [2], w: .4, s: [3]}]},
    'roles|สลับตำแหน่งกับปีก|1|0': {sig: 'rorp', beats: [{do: [0], s: [1]}, {do: [1], w: .5, s: [2]}, {do: [2], s: [3]}, {do: [3], s: [4]}]},
    'roles|กองหน้า|1|1': {sig: 'rorp', beats: [{do: [0, [1, .4]], s: [1]}, {do: [2], s: [2]}, {do: [3], s: [3]}]},
  };

  const TOUCH = 40;                                         // ใกล้กว่านี้คือหมุดทับกัน
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  // ออกตัว วิ่งความเร็วคงที่ แล้วเบรก (ช่วงเร่งและเบรกอย่างละ ACC ของทาง)
  const ACC = .28, ease = k => k <= 0 ? 0 : k >= 1 ? 1 : (k < ACC ? k * k / (2 * ACC) : k > 1 - ACC ? 1 - ACC - (1 - k) ** 2 / (2 * ACC) : k - ACC / 2) / (1 - ACC);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const ours = id => id.startsWith('pl:');
  const letter = a => a[0] === 'op' ? 'q' : a[0];
  const sigOf = d => (d.arrows || []).map(letter).join('');
  const can = d => !!(d && (d.arrows || []).length);

  // ── ลูกศรแต่ละเส้นเป็นของใคร เริ่มตรงไหน จบตรงไหน ──
  function resolve(d, warn) {
    const P = d.players || {}, O = d.opp || [];
    const pos = {};
    for (const k in P) pos['pl:' + k] = [P[k][1], P[k][2]];
    O.forEach((o, i) => { pos['opp:' + i] = [o[0], o[1]]; });
    const xy = p => typeof p === 'string' ? pos['pl:' + p] : [p[0], p[1]];
    const near = (p, side, max) => {
      let best = null, bd = max;
      for (const id in pos) if (ours(id) === (side === 'us')) { const r = dist(pos[id], p); if (r <= bd) { bd = r; best = id; } }
      return best;
    };
    const items = (d.arrows || []).map((ar, i) => {
      const [k, a, b] = ar, n = ar[3] || null, A = xy(a), B = xy(b);
      const it = {i, k, n, a: A, b: B};
      if (!A || !B) return Object.assign(it, {type: 'none'});
      if (k === 'p') return Object.assign(it, {type: 'ball', side: 'us', from: typeof a === 'string' ? 'pl:' + a : null, to: typeof b === 'string' ? 'pl:' + b : null});
      const oa = near(A, 'op', 12), ob = near(B, 'op', 12);
      if (k === 'op' || (k === 'o' && oa && ob && oa !== ob))
        return Object.assign(it, {type: 'ball', side: 'op', from: oa || near(A, 'op', 60), to: typeof b === 'string' ? 'pl:' + b : ob});
      // วิ่ง/พาบอล/คู่แข่งขยับ: ตัวในภาพอยู่ต้นลูกศรหรือปลายลูกศรก็ได้ ดูว่าปลายไหนตรงกับตัว
      let id = null, atEnd = false;
      if (k === 'o') {
        const ea = near(A, 'op', 60), eb = near(B, 'op', 60);
        const ra = ea ? dist(pos[ea], A) : 1e9, rb = eb ? dist(pos[eb], B) : 1e9;
        if (ea || eb) { atEnd = rb < ra; id = atEnd ? eb : ea; }
      } else if (typeof a === 'string') id = 'pl:' + a;
      else if (typeof b === 'string') { id = 'pl:' + b; atEnd = true; }
      else {
        const ea = near(A, 'us', 45), eb = near(B, 'us', 45);
        const ra = ea ? dist(pos[ea], A) : 1e9, rb = eb ? dist(pos[eb], B) : 1e9;
        if (ea || eb) { atEnd = rb < ra; id = atEnd ? eb : ea; }
      }
      if (!id) { warn.push(`ลูกศร ${i} ไม่ติดกับใคร`); return Object.assign(it, {type: 'none'}); }
      // วิ่งไปหาเพื่อนที่ยืนอยู่: หยุดข้าง ๆ ไม่ทับตัว
      if (!atEnd && typeof b === 'string') { const L = dist(A, B) || 1; it.b = mix(A, B, Math.max(0, (L - 50) / L)); }
      return Object.assign(it, {type: k === 'd' ? 'dribble' : 'run', id, atEnd});
    });
    // ตัวที่ภาพวาดไว้ปลายลูกศร ตอนเริ่มต้องอยู่ต้นลูกศร
    const start = Object.assign({}, pos), seen = {};
    items.forEach(it => { if (it.id && !seen[it.id]) { seen[it.id] = 1; if (it.atEnd) { start[it.id] = it.a; it.b = pos[it.id]; } else it.a = pos[it.id]; } });
    const clear = (p, id, set) => Math.min(99, ...Object.keys(set).filter(q => q !== id).map(q => dist(set[q], p)));
    // ต้นทางที่วาดลูกศรออกมาจากใต้ตัวคนอื่น (ยืนประกบกันอยู่): ขยับออกมาตามแนวลูกศรให้ยืนติดกันแทน
    items.forEach(it => {
      if (!it.atEnd) return;
      const L = dist(it.a, it.b);
      for (let g = 0; g < 50 && g < L && clear(start[it.id], it.id, start) < TOUCH; g += 2) start[it.id] = mix(it.a, it.b, g / L);
      it.a = start[it.id];
    });
    // ปลายทางที่ชี้ไปทับตัวคนอื่น: หยุดก่อนถึงตัว
    const fin = Object.assign({}, start); items.forEach(it => { if (it.id) fin[it.id] = it.b; });
    items.forEach(it => {
      if (!it.id || it.atEnd) return;
      const L = dist(it.a, it.b), b0 = it.b;
      let q = b0, g = 0;
      for (; g < 50 && g < L * .6 && clear(q, it.id, fin) < TOUCH; g += 2) q = mix(b0, it.a, g / L);
      if (clear(q, it.id, fin) >= TOUCH) { it.b = q; fin[it.id] = q; }
    });
    return {items, pos, start};
  }

  // เรียงตามเลขในภาพ: เลขเดียวกันหรือไม่มีเลขไปพร้อมเส้นก่อนหน้า
  function autoBeats(items) {
    const g = [], lineN = {};
    const back = ['pl:lcb', 'pl:cb', 'pl:rcb'];
    items.forEach(it => { if (it.n && back.includes(it.id)) lineN[it.n] = 1; });
    let prev = null;
    items.forEach((it, i) => {
      if (it.type === 'none') return;
      let n = it.n;
      if (!n && it.type !== 'ball') {
        const p = items.find(q => q.type === 'ball' && q.n && !q.to && dist(q.b, it.b) < 45);  // วิ่งไปรับลูกไหน ไปพร้อมลูกนั้น
        if (p) n = p.n;
        else if (back.includes(it.id) && Object.keys(lineN).length) n = +Object.keys(lineN)[0];  // แนวหลังขยับทั้งแผง
      }
      if (!n) n = prev != null ? prev : (it.type === 'ball' ? 0 : (items.find(q => q.n) || {n: 1}).n);
      prev = n;
      let b = g.find(x => x.n === n);
      if (!b) g.push(b = {n, do: []});
      b.do.push(i);
    });
    g.sort((a, b) => a.n - b.n);
    for (let i = 0; i + 1 < g.length; i++) {
      const ps = g[i].do.map(x => items[x]).filter(q => q.type === 'ball' && !q.to);
      if (ps.length && g[i + 1].do.every(x => items[x].type === 'run') && g[i + 1].do.some(x => ps.some(q => dist(q.b, items[x].b) < 45))) {
        g[i].do.push(...g[i + 1].do); g[i].more = (g[i].more || [g[i].n]).concat(g[i + 1].n); g.splice(i + 1, 1); i--;
      }
    }
    const any = items.some(i => i.n);
    return g.map(b => ({do: b.do, s: any ? (b.more || (b.n ? [b.n] : [])) : null}));
  }

  function build(d, beats, R, warn, one) {
    const hold = one ? (one < 1 ? one : .12) : HOLD, gapT = one ? 0 : GAP, pace = one ? 1.35 : 1;
    const {items} = R, seg = [], balls = [], last = {}, beatT = [];
    const posAt = (id, t) => {
      let p = R.start[id];
      for (const s of seg) if (s.id === id && t >= s.t0) {
        const k = ease((t - s.t0) / (s.t1 - s.t0)); p = mix(s.a, s.b, k);
        if (s.bow) { const L = dist(s.a, s.b) || 1, w = 4 * k * (1 - k) * s.bow; p = [p[0] - (s.b[1] - s.a[1]) / L * w, p[1] + (s.b[0] - s.a[0]) / L * w]; }
      }
      return p;
    };
    const natural = it => Math.max(.5, dist(it.a, it.b) / (it.type === 'dribble' ? V.dribble : V.run));
    const flight = r => Math.max(.4, r / (r > 300 ? V.long : V.ball) / pace);
    // ใครถือบอลตอนเริ่ม: คนส่งคนแรกของลำดับ ถ้าไม่มีการส่งก็ดูจากลูกบอลในภาพ
    const order = beats.flatMap(b => b.do.map(x => Array.isArray(x) ? x[0] : x));
    const first = order.map(i => items[i]).find(it => it && (it.type === 'ball' || it.type === 'dribble'));
    let holder = first ? (first.type === 'ball' ? first.from : first.id) : null;
    const bd = d.ball;
    if (!holder && bd != null) {
      if (typeof bd === 'string') holder = 'pl:' + bd;
      else { let m = 48; for (const id in R.pos) { const r = dist(R.pos[id], bd); if (r < m) { m = r; holder = id; } } }
    }
    const firstHolder = holder;
    let freeAt = .6, t = .6, prevStart = .6;

    const runs = [];   // วิ่งที่รอบอลมาถึง
    beats.forEach((b, bi) => {
      let T = b.w != null && bi ? prevStart + b.w : t;
      const list = b.do.map(x => Array.isArray(x) ? {it: items[x[0]], dl: x[1]} : {it: items[x], dl: 0}).filter(x => x.it && x.it.type !== 'none');
      const ball = list.filter(x => x.it.type === 'ball'), move = list.filter(x => x.it.type !== 'ball');
      // บอลจ่ายเข้าที่ว่าง หาว่าใครวิ่งไปรับ
      const meets = it => {
        if (it.to) return null;
        const all = order.map(i => items[i]).filter(m => m && (m.type === 'run') && ours(m.id) === (it.side === 'us') && dist(m.b, it.b) < 60);
        return all.sort((p, q) => dist(p.b, it.b) - dist(q.b, it.b))[0] || null;
      };
      let end = T;
      // ถ้าจังหวะนี้เป็นบอลเข้าทางวิ่งของคนที่เพิ่งออกตัวในจังหวะก่อน ให้จ่ายระหว่างที่เขาวิ่ง
      const lead = ball.map(x => meets(x.it)).find(m => m && seg.some(s => s.it === m));
      if (lead && b.w == null) T = Math.max(seg.find(s => s.it === lead).t0 + HEAD, freeAt);
      const dur = Math.max(0, ...move.filter(x => !ball.some(q => meets(q.it) === x.it)).map(x => natural(x.it)));
      move.forEach(x => {
        const before = seg.filter(s => s.id === x.it.id).pop();
        const t0 = Math.max(T + x.dl, before ? before.t1 : 0, x.it.type === 'dribble' ? freeAt : 0);
        const s = {id: x.it.id, it: x.it, t0, t1: t0 + (x.it.type === 'dribble' ? natural(x.it) : Math.max(.5, b.d || 0, dur || natural(x.it))), a: before ? before.b : x.it.a, b: x.it.b};
        seg.push(s); end = Math.max(end, s.t1);
        if (x.it.type === 'dribble') { holder = x.it.id; freeAt = s.t1 + .15; balls.push({kind: 'dribble', id: x.it.id, t0: s.t0, t1: s.t1, dir: ang(s.a, s.b)}); }
      });
      ball.forEach(x => {
        const it = x.it, t0 = Math.max(T + x.dl, freeAt);
        const from = it.from || holder;
        if (holder && from !== holder) warn.push(`ลูกศร ${it.i} ส่งจาก ${from} แต่บอลอยู่ที่ ${holder}`);
        const m = meets(it), sm = m && seg.find(s => s.it === m);
        let to = it.to, r0 = t0;
        const at = to ? posAt(to, 1e9) : m ? m.b : it.b;
        let t1 = r0 + flight(dist(it.a, at));
        if (sm) {
          // คนวิ่งกับบอลถึงจุดนัดพร้อมกัน และคนรับต้องไม่ล้ำหน้าตอนบอลออกจากเท้า
          to = m.id;
          const fl = flight(dist(it.a, at));
          t1 = Math.max(t0 + fl, sm.t0 + natural(m)); sm.t1 = t1; r0 = t1 - fl;
          const off = () => { const p = posAt(to, r0); return it.side === 'us' && p[1] < 0 && p[1] < secondLast(r0) - 12 && p[1] < posAt(from, r0)[1] - 12; };
          while (off() && r0 > t0) r0 = Math.max(t0, r0 - .05);
          if (off() && R.start[to][1] >= secondLast(r0) - 12) {
            for (let g = 0; g < 40 && off(); g++) sm.t0 += .05;   // ออกตัวช้าลงให้พอดีไลน์
            t1 = Math.max(t1, sm.t0 + natural(m) * .85); sm.t1 = t1;
          }
          it.offside = off();
        } else if (to && ours(to) && it.side === 'us') {
          const p = posAt(to, r0), line = secondLast(r0);
          it.offside = p[1] < 0 && p[1] < line - 12 && p[1] < posAt(from, r0)[1] - 12;
        }
        balls.push({kind: 'fly', from, to, it, t0: r0, t1, end: to ? null : it.b});
        holder = to; freeAt = t1 + hold; end = Math.max(end, t1);
      });
      beatT.push({t0: Math.min(...(beats[0].bg && !move.length ? [] : [T]), ...list.map(x => { const s = seg.find(q => q.it === x.it) || balls.find(q => q.it === x.it); return s ? s.t0 : T; })), t1: end, s: b.s, bg: b.bg});
      prevStart = T; t = Math.max(t, end) + gapT;
    });
    function secondLast(tm) {
      // แนวล้ำหน้า: คู่แข่งตัวต่ำสุดที่ไม่ใช่ประตู (ภาพส่วนใหญ่ไม่ได้วาดประตู)
      const ys = (d.opp || []).map((o, i) => o[2] === 'GK' ? 1e9 : posAt('opp:' + i, tm)[1]);
      return ys.length ? Math.min(...ys) : -1e9;
    }
    const moveEnd = Math.max(...beatT.map(b => b.t1), 0);
    // ไม่มีใครวิ่งทะลุตัวคนอื่น: ถ้าเส้นตรงชนหมุด ให้อ้อมน้อยที่สุดที่พ้น ต้นทางกับปลายทางเท่าเดิม
    const ids = Object.keys(R.start);
    const gap = sg => {
      let worst = 99;
      for (const id of ids) if (id !== sg.id) {
        const d0 = dist(posAt(sg.id, sg.t0), posAt(id, sg.t0)), d1 = dist(posAt(sg.id, sg.t1), posAt(id, sg.t1));
        const need = Math.min(TOUCH, d0, d1); let m = 99;
        for (let q = sg.t0; q <= sg.t1; q += (sg.t1 - sg.t0) / 30) m = Math.min(m, dist(posAt(sg.id, q), posAt(id, q)));
        worst = Math.min(worst, m - need);
      }
      return worst;
    };
    for (let pass = 0; pass < 2; pass++) seg.forEach(sg => {
      if (sg.it.type === 'dribble' || gap(sg) >= -1) return;
      let best = [gap(sg), sg.bow || 0];
      for (let w = 8; w <= 72; w += 8) { for (const q of [w, -w]) { sg.bow = q; const g = gap(sg); if (g > best[0] + .5) best = [g, q]; } if (best[0] >= -1) break; }
      sg.bow = best[1];
    });

    // ── ลูกบอล ──
    const off = id => ours(id) ? 31 : 27;
    const goal = id => ours(id) ? [340, -525] : [340, 525];
    const flies = balls.filter(b => b.kind === 'fly').sort((a, b) => a.t0 - b.t0);
    const acts = balls.slice().sort((a, b) => a.t0 - b.t0);
    const aimOf = x => x.kind === 'dribble' ? x.dir : ang(posAt(x.from, x.t0), x.to ? posAt(x.to, x.t1) : x.end);
    function carried(id, t, since, a0) {
      // หันหาเป้าก่อนเล่นต่อ ไม่มีอะไรให้ทำแล้วก็หันหาประตู
      const next = acts.filter(x => x.t0 >= since - 1e-6 && (x.kind === 'dribble' ? x.id : x.from) === id);
      const stop = flies.find(f => f.t0 >= since - 1e-6); // ช่วงถือบอลนี้จบเมื่อส่ง
      let a = a0;
      for (const x of next) {
        if (stop && x.t0 > stop.t0) break;
        const w = Math.min(TURN, Math.max(.05, x.t0 - since)); a = turn(a, aimOf(x), ease((t - (x.t0 - w)) / w));
      }
      if (!next.length && since > 0) a = turn(a, ang(posAt(id, t), goal(id)), ease((t - since - .1) / .7));
      const p = posAt(id, t);
      return [p[0] + Math.cos(a) * off(id), p[1] + Math.sin(a) * off(id)];
    }
    let a0 = 0;
    if (firstHolder) {
      const f = acts[0], hp = R.start[firstHolder];
      const drawn = bd != null && typeof bd !== 'string' && dist(R.pos[firstHolder], bd) < 48;
      a0 = drawn && !(f && f.kind === 'dribble') ? ang(R.pos[firstHolder], bd) : f ? aimOf(f) : ang(hp, goal(firstHolder));
    }
    // คิดจุดปล่อยกับจุดรับไว้ก่อน
    let since = 0, h = firstHolder, a = a0;
    flies.forEach(f => {
      f.p0 = h ? carried(h, f.t0, since, a) : (f.it.a);
      if (f.to) { const q = posAt(f.to, f.t1), back = ang(q, f.p0); f.p1 = [q[0] + Math.cos(back) * off(f.to), q[1] + Math.sin(back) * off(f.to)]; f.ain = back; }
      else f.p1 = f.end;
      f.prev = {h, since, a}; h = f.to; since = f.t1; a = f.ain || 0;
    });
    const ballAt = t => {
      const f = flies.filter(x => x.t0 <= t).pop();
      if (!f) return firstHolder ? carried(firstHolder, t, 0, a0) : (Array.isArray(bd) ? bd : null);
      if (t < f.t1) { const k = (t - f.t0) / (f.t1 - f.t0); return mix(f.p0, f.p1, k + .25 * k * (1 - k)); }
      return f.to ? carried(f.to, t, f.t1, f.ain) : f.p1;
    };
    return {dur: moveEnd + .9, moveEnd, beats: beatT, seg, flies, firstHolder, posAt, ballAt, start: R.start, warn,
      trail: items.filter(it => order.includes(it.i) && it.type !== 'none').map(it => {
        const s = seg.find(q => q.it === it), f = flies.find(q => q.it === it);
        return s ? {k: it.k, a: s.a, t0: s.t0, t1: s.t1, id: s.id} : f ? {k: it.side === 'op' ? 'op' : 'p', a: f.p0, b: f.p1, t0: f.t0, t1: f.t1} : null;
      }).filter(Boolean)};
  }

  // ภาพหนึ่งภาพอาจมีหลายทางเลือก (หนังสือเขียนว่า "หรือ") คืนเป็นรายการ
  // prev = {at: {id: ตำแหน่งตอนจบภาพก่อน}, holder} ลูกศรที่ภาพก่อนเล่นจบไปแล้วจะไม่เล่นซ้ำ
  function skipDone(R, prev) {
    const seen = {};
    R.items.forEach(it => {
      if (!it.id || seen[it.id]) return;
      seen[it.id] = 1;
      const p = prev.at[it.id];
      if (p && dist(it.a, it.b) > 20 && dist(p, it.b) <= 14) { R.start[it.id] = it.b; it.type = 'none'; }
    });
    const b = R.items.filter(it => it.type === 'ball').sort((x, y) => (x.n || 0) - (y.n || 0))[0];
    if (b && b.to && prev.holder === b.to && prev.giver === b.from) b.type = 'none';   // ลูกเดียวกับที่เพิ่งส่งไป
  }

  function compile(d, key, nSteps, prev) {
    const sp = [].concat(SPEC[key] || []).find(x => x.sig === sigOf(d)) || null;   // หนึ่งภาพมีได้หลายแบบ (ฉบับจริงกับร่าง)
    const ways = sp && sp.ways ? sp.ways : [sp && sp.beats ? sp.beats : null];
    return ways.map(w => {
      const warn = [], R = resolve(d, warn);
      if (prev) skipDone(R, prev);
      let beats = w || autoBeats(R.items), lost = [];
      const live = x => R.items[Array.isArray(x) ? x[0] : x].type !== 'none';
      if (prev) beats = beats.filter(b => b.do.some(live) || (lost.push(...(b.s || [])), false)).map(b => Object.assign({}, b));
      if (lost.length && beats.length && beats[0].s) beats[0].s = [...new Set(lost.concat(beats[0].s))];
      const m = build(d, beats, R, warn, sp && sp.one);
      const all = Array.from({length: nSteps || 0}, (_, i) => i + 1);
      m.beats.forEach(b => { if (!b.s) b.s = all; });
      // ขั้นท้าย ๆ ที่ไม่มีลูกศร คือสิ่งที่เห็นตอนจบ
      const max = Math.max(0, ...m.beats.flatMap(b => b.s));
      m.tail = sp && sp.ways ? [] : sp && sp.tail ? sp.tail : all.filter(n => n > max);
      m.late = (sp && sp.late) || []; m.lateAt = sp && sp.show != null && m.beats[sp.show] ? m.beats[sp.show].t1 : m.moveEnd; m.cutAt = sp && sp.cut != null && m.beats[sp.cut] ? m.beats[sp.cut].t0 : m.moveEnd;
      if (!m.beats.length) { m.hold = true; m.dur = 3.4; m.beats = [{s: all, t0: 0, t1: m.dur}]; m.tail = []; }
      m.spec = !!sp; return m;
    });
  }

  // ── ตัวเล่น ──
  const NS = 'http://www.w3.org/2000/svg';
  const LINE = {p: ['#fff', 3.5, ''], op: ['#c3cadf', 3.5, ''], o: ['#c3cadf', 3, '4 7'], d: ['#7fa6ff', 3.5, '9 7'], r: ['#d6dae0', 2.5, '3 7']};

  // ขั้นตอนไหนกำลังเกิดขึ้นที่เวลา t
  function stepsAt(m, t) {
    const now = new Set(m.beats.filter(x => t >= x.t0 && t < x.t1).flatMap(x => x.s));
    if (t >= m.moveEnd && !m.hold) m.tail.forEach(n => now.add(n));
    if (!now.size && t >= m.beats[0].t0) { const x = m.beats.filter(x => t >= x.t0).pop(); (m.tail.length && t >= m.moveEnd ? [] : x.s).forEach(n => now.add(n)); }
    return now;
  }

  // ฉากหนึ่งภาพ: pose(t) จัดทุกตัวให้อยู่ตามเวลา หรือ pose(0, {at, ball}) จัดตามตำแหน่งที่สั่ง (ใช้ตอนต่อภาพ)
  function scene(d, m) {
    const d0 = JSON.parse(JSON.stringify(d));
    for (const k in d0.players) { const p = m.start['pl:' + k]; d0.players[k][1] = p[0]; d0.players[k][2] = p[1]; }
    (d0.opp || []).forEach((o, i) => { const p = m.start['opp:' + i]; o[0] = p[0]; o[1] = p[1]; });
    d0.arrows = []; d0.ball = m.ballAt(0);
    const tmp = document.createElement('div'); tmp.innerHTML = root.GMEDIT.render(d0, null);
    const svg = tmp.querySelector('svg');
    // คนวิ่งเลยขอบภาพ: เลื่อนกรอบตามเท่าที่จำเป็น โดยคนอีกฝั่งยังอยู่ในภาพ
    const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
    const ys = Object.keys(m.start).flatMap(id => [m.start[id][1], ...m.seg.filter(q => q.id === id).map(q => q.b[1])]).concat(m.flies.filter(q => !q.to).map(q => q.end[1]));
    const inside = ys.filter(y => y > vy && y < vy + vh);
    const up = Math.min(0, Math.min(...ys) - 34 - vy), dn = Math.max(0, Math.max(...ys) + 34 - vy - vh);
    const shift = up < 0 && Math.max(...inside) + 26 <= vy + vh + up ? up : dn > 0 && Math.min(...inside) - 26 >= vy + dn ? dn : 0;
    const view = y => svg.setAttribute('viewBox', [vx, y, vw, vh].join(' '));
    view(vy + shift);
    const bg = svg.querySelector('[data-h="bg"]'); bg.setAttribute('y', vy - 400); bg.setAttribute('height', vh + 800);
    const nodes = {}, layer = {};
    svg.querySelectorAll('[data-h^="pl:"],[data-h^="opp:"]').forEach(g => { nodes[g.dataset.h] = g; });
    const ball = svg.querySelector('[data-h="ball"]');
    // เงา หัวแหลมบอกทิศที่หัน วงคนมีบอล และหางบอล เป็นแค่การแสดงผล ไม่เปลี่ยนตำแหน่งใคร
    const mk = (tag, attr) => { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); return e; };
    const looks = {};
    for (const id in nodes) {
      const c = nodes[id].querySelector('circle'), x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), r = +c.getAttribute('r');
      const shade = mk('ellipse', {cx: x + 6, cy: y + 9, rx: r, ry: r * .8, fill: '#000', 'fill-opacity': .28});
      const nose = mk('path', {d: `M${x + r * .66} ${y - r * .75}L${x + r + 12} ${y}L${x + r * .66} ${y + r * .75}`, fill: c.getAttribute('fill'), stroke: ours(id) ? '#24272c' : 'none', 'stroke-width': 3, 'stroke-linejoin': 'round'});
      const ring = mk('circle', {cx: x, cy: y, r: r + 6, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0});
      nodes[id].prepend(shade, ring); c.after(nose); looks[id] = {nose, ring, x, y};
    }
    const tail = Array.from({length: 8}, (_, i) => mk('line', {stroke: '#fff', 'stroke-width': 3 + i * 1.4, 'stroke-opacity': .06 + i * .05, 'stroke-linecap': 'round'}));
    if (ball) ball.before(...tail);
    // ทิศที่หัน คิดจากเวลาล้วน ๆ จึงเลื่อนแถบเวลาไปมาได้ผลเหมือนเดิม: วิ่งก็หันตามทาง ยืนก็หันหาบอล เฉลี่ยช่วงสั้น ๆ ให้หมุนนุ่ม
    const SM = [0, .06, .12, .18, .24, .3];
    function facing(id, t, balls) {
      let x = 0, y = 0;
      SM.forEach((dt, i) => {
        const u = Math.max(0, t - dt), p = m.posAt(id, u), q = m.posAt(id, u + .04), v = dist(p, q) / .04, w = Math.min(1, Math.max(0, (v - 12) / 25)), b = balls[i];
        if (v > 1) { x += (q[0] - p[0]) / (v * .04) * w; y += (q[1] - p[1]) / (v * .04) * w; }
        const L = b ? dist(p, b) : 0; if (L > 1) { x += (b[0] - p[0]) / L * (1 - w); y += (b[1] - p[1]) / L * (1 - w); }
      });
      return Math.hypot(x, y) < .01 ? Math.atan2(ours(id) ? -1 : 1, 0) : Math.atan2(y, x);
    }
    const carrier = t => { const f = m.flies.filter(q => q.t0 <= t).sort((a, b) => a.t0 - b.t0).pop(); return f ? (t < f.t1 ? null : f.to) : m.firstHolder; };
    ['cut', 'rings', 'lines', 'labels'].forEach(k => { layer[k] = svg.querySelector(`[data-l="${k}"]`); if (layer[k]) layer[k].style.transition = 'opacity .35s'; });
    const tris = (d0.tri || []).map((t, i) => [svg.querySelector(`[data-h="tri:${i}"]`), t]).filter(x => x[0]);
    const firstTok = svg.querySelector('[data-l="cut"]') || svg.querySelector('.gx-tok');
    const trails = m.trail.map(tr => {
      const l = document.createElementNS(NS, 'path'), [c, wd, dash] = LINE[tr.k] || LINE.r;
      l.setAttribute('stroke', c); l.setAttribute('stroke-width', wd); l.setAttribute('stroke-linecap', 'round');
      if (dash) l.setAttribute('stroke-dasharray', dash);
      l.setAttribute('fill', 'none');
      firstTok.parentNode.insertBefore(l, firstTok); return l;
    });
    function pose(t, ov) {
      const at = id => ov ? ov.at[id] : m.posAt(id, t);
      for (const id in nodes) {
        const p = at(id), s = m.start[id]; nodes[id].setAttribute('transform', `translate(${(p[0] - s[0]).toFixed(2)} ${(p[1] - s[1]).toFixed(2)})`);
        nodes[id].style.opacity = ov && ov.fresh[id] ? ov.k : 1;
      }
      tris.forEach(([el, t3]) => el.setAttribute('points', t3.map(k => at('pl:' + k).map(v => v.toFixed(1)).join(',')).join(' ')));
      const b = ov ? ov.ball : m.ballAt(t);
      const seen = ov ? [] : SM.map(dt => m.ballAt(Math.max(0, t - dt)));
      const near = ov && b ? Object.keys(nodes).filter(id => at(id) && dist(at(id), b) < 36).sort((p, q) => dist(at(p), b) - dist(at(q), b))[0] : null;
      const who = ov ? near : carrier(t);
      for (const id in looks) {
        const l = looks[id], a = !ov ? facing(id, t, seen) : b ? ang(at(id), b) : 0;
        l.nose.setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(1)} ${l.x} ${l.y})`);
        l.ring.setAttribute('opacity', id === who ? .9 : 0);
      }
      const fly = !ov && b && m.flies.some(f => t > f.t0 && t < f.t1 + .25);
      tail.forEach((l, i) => {
        l.style.opacity = fly ? 1 : 0; if (!fly) return;
        const p = m.ballAt(Math.max(0, t - (8 - i) * .035)), q = m.ballAt(Math.max(0, t - (7 - i) * .035));
        l.setAttribute('x1', p[0].toFixed(1)); l.setAttribute('y1', p[1].toFixed(1)); l.setAttribute('x2', q[0].toFixed(1)); l.setAttribute('y2', q[1].toFixed(1));
      });
      if (ball && b) { ball.setAttribute('cx', b[0].toFixed(2)); ball.setAttribute('cy', b[1].toFixed(2)); }
      m.trail.forEach((tr, i) => {
        const on = !ov && t > tr.t0, e = Math.min(t, tr.t1);
        trails[i].style.opacity = on ? (t < tr.t1 ? .9 : .4) : 0;
        if (!on) return;
        const pts = tr.id ? Array.from({length: 13}, (_, k) => m.posAt(tr.id, tr.t0 + (e - tr.t0) * k / 12)) : [tr.a, t < tr.t1 ? b : tr.b];
        trails[i].setAttribute('d', 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'));
      });
      if (layer.cut) layer.cut.style.opacity = !ov && t >= m.cutAt ? 1 : 0;
      ['rings', 'lines', 'labels'].forEach(k => { if (layer[k]) layer[k].style.opacity = ov || (m.late.includes(k) && t < m.lateAt) ? 0 : 1; });
    }
    return {svg, pose, view, nodes, y: vy + shift, h: vh};
  }

  // ── ต่อหลายภาพเป็นวิดีโอเดียว ──
  // จับคู่ว่าคู่แข่งคนไหนในภาพก่อนคือคนไหนในภาพนี้ ให้ระยะเดินรวมน้อยที่สุด
  function match(prev, next, la, lb) {
    const A = Object.keys(prev), B = Object.keys(next), n = Math.max(A.length, B.length);
    const cost = (i, j) => {
      if (i >= A.length || j >= B.length) return 0;
      if ((la[A[i]] || '') !== (lb[B[j]] || '')) return 1e7;   // คนละตำแหน่ง ห้ามจับคู่กัน
      const p = prev[A[i]], [s, e] = next[B[j]];
      return e && dist(p, e) <= 14 ? dist(p, e) ** 2 : dist(p, s) ** 2;   // ยืนที่ปลายลูกศรแล้ว คือวิ่งเสร็จในภาพก่อน
    };
    const to = Array.from({length: n}, (_, i) => i);
    for (let pass = 0, ch = true; ch && pass < 60; pass++) { ch = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
        if (cost(i, to[j]) + cost(j, to[i]) < cost(i, to[i]) + cost(j, to[j]) - 1e-6) { [to[i], to[j]] = [to[j], to[i]]; ch = true; } }
    const out = {}; to.forEach((j, i) => { if (i < A.length && j < B.length && cost(i, j) < 200 ** 2) out[B[j]] = A[i]; });   // ไกลเกิน 20 เมตรถือว่าเป็นคนละคน
    return out;   // คนในภาพนี้ -> คนในภาพก่อน
  }
  const holderEnd = m => {
    const last = m.trail.length && m.flies.slice().sort((a, b) => a.t1 - b.t1).pop();
    return last ? last.to : m.firstHolder;
  };
  const holderNow = d => {
    if (typeof d.ball === 'string') return 'pl:' + d.ball;
    if (!d.ball) return null;
    let best = null, bd = 48;
    for (const k in d.players) { const r = dist(d.players[k].slice(1, 3), d.ball); if (r < bd) { bd = r; best = 'pl:' + k; } }
    (d.opp || []).forEach((o, i) => { const r = dist(o, d.ball); if (r < bd) { bd = r; best = 'opp:' + i; } });
    return best;
  };

  // parts = [{d, key, n: จำนวนขั้น, alt: เป็นทางเลือก, way: ทางที่เท่าไรของภาพที่มีหลายทาง, solo: คนละสถานการณ์ ตัดภาพเสมอ}] คืนเส้นเวลารวม
  // join: 'flow' คนเดินจากตำแหน่งจบภาพก่อนไปตำแหน่งเริ่มภาพนี้, 'cut' ตัดภาพ (บอลไม่ได้อยู่กับคนเดิม หรือเป็นอีกทางเลือก)
  const SIZE = d => ({box: 1, low: 2})[d.window] || 0;   // กรอบขนาดเดียวกันถึงจะเลื่อนกล้องต่อกันได้
  function sequence(parts) {
    const out = []; let T = 0;
    parts.forEach((p, i) => {
      const pv = out[i - 1]; let prev = null, map = {}, at = {};
      if (pv && !p.solo && !(p.alt && parts[i - 1].alt) && SIZE(pv.p.d) === SIZE(p.d)) {
        const R = resolve(p.d, []), A = {}, B = {};
        Object.keys(pv.m.start).filter(id => !ours(id)).forEach(id => { A[id] = pv.m.posAt(id, pv.m.dur); });
        Object.keys(R.start).filter(id => !ours(id)).forEach(id => { const it = R.items.find(q => q.id === id); B[id] = it ? [R.start[id], it.b] : [R.start[id]]; });
        const labs = d => Object.fromEntries((d.opp || []).map((o, j) => ['opp:' + j, o[2]]));
        map = match(A, B, labs(pv.p.d), labs(p.d));
        Object.keys(R.start).filter(ours).forEach(id => { if (pv.m.start[id]) map[id] = id; });
        for (const id in map) at[id] = pv.m.posAt(map[id], pv.m.dur);
        const h = holderEnd(pv.m);
        const lf = pv.m.flies.slice().sort((a, b) => a.t1 - b.t1).pop(), who = x => Object.keys(map).find(id => map[id] === x) || null;
        prev = {at, holder: who(h), giver: lf ? who(lf.from) : null};
      }
      let m = compile(p.d, p.key, p.n, prev)[p.way || 0];
      const flow = !!prev && prev.holder && prev.holder === (m.firstHolder || holderNow(p.d));
      if (!flow && prev) m = compile(p.d, p.key, p.n)[p.way || 0];
      let tr = 0, from = null;
      if (flow) {
        const far = Math.max(0, ...Object.keys(at).map(id => dist(at[id], m.start[id])));
        tr = Math.max(far < 4 ? .25 : Math.max(.8, far / V.run), pv.p.d.window === p.d.window ? 0 : 1); from = at;   // คนละแดน กล้องเลื่อนตาม
        const b0 = pv.m.ballAt(pv.m.dur), b1 = m.ballAt(0); if (b0 && b1 && far < 4) tr = Math.max(tr, dist(b0, b1) / 110);   // คนถือบอลหมุนตัว ไม่ให้บอลวูบ
      }
      const t0 = T, t1 = t0 + tr, t2 = t1 + m.dur + (m.hold ? 0 : .5);
      out.push({p, m, join: i ? (flow ? 'flow' : 'cut') : 'first', t0, t1, t2, from, holder: prev && prev.holder, map}); T = t2;
    });
    return {parts: out, dur: T};
  }
  // ตำแหน่งระหว่างต่อภาพ
  function between(q, pq, T) {
    const k = ease((T - q.t0) / (q.t1 - q.t0)), at = {}, fresh = {};
    for (const id in q.m.start) { if (q.from[id]) at[id] = mix(q.from[id], q.m.start[id], k); else { at[id] = q.m.start[id]; fresh[id] = 1; } }
    const b0 = pq.m.ballAt(pq.m.dur), b1 = q.m.ballAt(0), h = q.holder;
    let ball = b0 && b1 ? mix(b0, b1, k) : b1;
    if (h && b0 && b1) {
      const p0 = q.from[h], p1 = q.m.start[h], a = turn(ang(p0, b0), ang(p1, b1), k), r = dist(p0, b0) + (dist(p1, b1) - dist(p0, b0)) * k;
      ball = [at[h][0] + Math.cos(a) * r, at[h][1] + Math.sin(a) * r];
    }
    const used = Object.values(q.map), gone = Object.keys(pq.m.start).filter(id => !used.includes(id));   // คนที่ไม่มีในภาพนี้ ค่อย ๆ จางไป
    return {at, fresh, ball, k, gone};
  }

  // ตัวเล่นของวิดีโอหลายช่วง host มี .gm-svg, ปุ่ม data-m และแถบเลื่อน data-m=seek
  // ui = {part(i): เปลี่ยนช่วง, steps(i): รายการ <li> ของช่วง, still(i): svg ภาพนิ่งของช่วง, play(api)}
  function attachSeq(host, parts, ui) {
    const S = sequence(parts), box = host.querySelector('.gm-svg'), $ = a => host.querySelector(`[data-m=${a}]`), seek = $('seek');
    const scenes = [];
    let T = 0, cur = -1, raf = 0, slow = false, stopAt = null, lastT = 0, shown = null;
    const stops = S.parts.flatMap(q => q.m.hold ? [q.t2 - .01] : q.m.beats.filter(b => !b.bg).map(b => b.t1).filter((e, i) => !q.m.beats.filter(b => !b.bg).some((x, j) => j !== i && x.t0 < e - 1e-6 && x.t1 > e + 1e-6)).map(e => q.t1 + e)).sort((a, b) => a - b);
    const idx = t => { let i = 0; S.parts.forEach((q, j) => { if (t >= q.t0 - 1e-6) i = j; }); return i; };
    const put = el => { if (shown !== el) { box.replaceChildren(el); shown = el; } };
    function part(i) { if (i !== cur) { cur = i; ui.part(i); } }
    function paint() {
      const i = idx(T), q = S.parts[i], pq = S.parts[i - 1], nx = S.parts[i + 1];
      const sc = scenes[i] || (scenes[i] = scene(q.p.d, q.m));
      part(i); put(sc.svg);
      let o = 1;
      if (q.join === 'cut') o = Math.min(o, Math.max(0, (T - q.t0) / .35));
      if (nx && nx.join === 'cut') o = Math.min(o, Math.max(0, (q.t2 - T) / .3));
      sc.svg.style.opacity = o;
      if (T < q.t1 && q.from) {
        const b = between(q, pq, T); sc.pose(0, b);
        const s0 = scenes[i - 1] || (scenes[i - 1] = scene(pq.p.d, pq.m));
        if (!sc.ghosts) { s0.pose(pq.m.dur); sc.ghosts = b.gone.map(id => { const g = s0.nodes[id].cloneNode(true); g.removeAttribute('data-h'); sc.nodes[Object.keys(sc.nodes)[0]].before(g); return g; }); }
        sc.ghosts.forEach(g => { g.style.opacity = 1 - b.k; });
        sc.view(s0.y + (sc.y - s0.y) * b.k);
      } else { (sc.ghosts || []).forEach(g => { g.style.opacity = 0; }); sc.view(sc.y); sc.pose(Math.min(q.m.dur, T - q.t1)); }
      const now = T < q.t1 ? new Set() : stepsAt(q.m, Math.min(q.m.dur, T - q.t1));
      S.parts.forEach((_, j) => ui.steps(j).forEach((li, n) => li.classList.toggle('now', j === i && now.has(n + 1))));
      seek.value = Math.round(T / S.dur * 1000); moving = true; label();
    }
    let moving = false;
    function label() {
      $('play').textContent = raf ? 'หยุด' : !moving ? 'เล่น' : T >= S.dur - .01 ? 'เล่นอีกครั้ง' : 'เล่นต่อ';
      $('still').hidden = !moving; $('slow').setAttribute('aria-pressed', slow); $('slow').classList.toggle('on', slow);
      host.classList.toggle('moving', moving);
    }
    function frame(now) {
      if (!host.isConnected) { raf = 0; return; }
      const dt = Math.max(0, Math.min(.1, (now - lastT) / 1000)); lastT = now; T += dt * (slow ? .5 : 1);
      if (stopAt != null && T >= stopAt) { T = stopAt; stopAt = null; raf = 0; paint(); return; }
      if (T >= S.dur) { T = S.dur; raf = 0; paint(); return; }
      raf = requestAnimationFrame(frame); paint();
    }
    const pause = () => { cancelAnimationFrame(raf); raf = 0; stopAt = null; label(); };
    function go() {
      if (ui.play) ui.play(api);
      if (T >= S.dur - .01) T = 0;
      cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(frame); paint();
    }
    // ภาพนิ่งมีลูกศรของช่วงที่เลือก
    function still(i) {
      cancelAnimationFrame(raf); raf = 0; stopAt = null; if (i == null) i = Math.max(0, cur);
      T = i ? S.parts[i].t1 : 0; part(i); put(ui.still(i)); moving = false; seek.value = Math.round(T / S.dur * 1000);
      S.parts.forEach((_, j) => ui.steps(j).forEach(li => li.classList.remove('now'))); label();
    }
    $('play').onclick = () => { if (raf) pause(); else { stopAt = null; go(); } };
    $('step').onclick = () => { if (T >= S.dur - .01) T = 0; stopAt = stops.find(e => e > T + .02) || null; go(); };
    $('slow').onclick = () => { slow = !slow; label(); };
    $('still').onclick = () => still();
    seek.oninput = () => { pause(); T = seek.value / 1000 * S.dur; paint(); };
    box.onclick = () => $('play').click();
    const api = {pause, play: go, still, toStill: still, seek: x => { pause(); T = x; paint(); },
      pick: i => { T = S.parts[i].t1; stopAt = null; go(); }, get T() { return T; }, get cur() { return cur; }, S};
    still(0); return api;
  }

  function attach(fig, f, key, stepEls, onPlay) {
    const box = fig.querySelector('.gm-svg'), bar = fig.querySelector('.gm-play');
    if (!box || !bar) return null;
    const still = box.querySelector('svg'), $ = a => bar.querySelector(`[data-m=${a}]`);
    const ways = compile(f.d, key, (f.steps || []).length);
    let w = 0, m = ways[0], svg = null, t = 0, raf = 0, slow = false, stopAt = null, lastT = 0;

    let sc = null;
    function mount() {
      m = ways[w];
      if (svg) svg.remove();
      sc = scene(f.d, m); svg = sc.svg; still.style.display = 'none'; box.insertBefore(svg, still);
    }
    function paint() {
      sc.pose(t);
      const now = stepsAt(m, t);
      stepEls.forEach((li, i) => li.classList.toggle('now', now.has(i + 1)));
      $('way').textContent = ways.length > 1 ? `ทางเลือกที่ ${w + 1} จาก ${ways.length}` : '';
    }
    function label() {
      $('play').textContent = raf ? 'หยุด' : !svg ? 'เล่น' : t >= m.dur && w === ways.length - 1 ? 'เล่นอีกครั้ง' : 'เล่นต่อ';
      $('still').hidden = !svg; $('slow').setAttribute('aria-pressed', slow); $('slow').classList.toggle('on', slow);
      fig.classList.toggle('moving', !!svg);
    }
    function frame(now) {
      if (!fig.isConnected) { raf = 0; return; }
      const dt = Math.max(0, Math.min(.1, (now - lastT) / 1000)); lastT = now;
      t += dt * (slow ? .5 : 1);
      if (stopAt != null && t >= stopAt) { t = stopAt; stopAt = null; paint(); raf = 0; label(); return; }
      if (t >= m.dur) {
        t = m.dur; paint();
        if (w < ways.length - 1) { w++; t = 0; mount(); paint(); raf = requestAnimationFrame(frame); return; }
        raf = 0; label(); return;
      }
      paint(); raf = requestAnimationFrame(frame);
    }
    const pause = () => { cancelAnimationFrame(raf); raf = 0; label(); };
    function go() {
      if (onPlay) onPlay(api);
      if (!svg || (t >= m.dur - 1e-6 && w === ways.length - 1)) { w = 0; t = 0; mount(); }
      else if (t >= m.dur - 1e-6) { w++; t = 0; mount(); }
      cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(frame); label();
    }
    function toStill() {
      cancelAnimationFrame(raf); raf = 0; stopAt = null; t = 0; w = 0;
      if (svg) { svg.remove(); svg = null; } still.style.display = '';
      stepEls.forEach(li => li.classList.remove('now')); $('way').textContent = ''; label();
    }
    $('play').onclick = () => { if (raf) pause(); else { stopAt = null; go(); } };
    $('step').onclick = () => {
      // เล่นไปจนจบจังหวะถัดไปแล้วหยุด ไว้ใช้ตอนประชุม
      if (!svg || t >= m.dur - 1e-6 || (t >= m.moveEnd - 1e-6)) { if (svg && t < m.dur) t = m.dur; go(); }
      const ends = m.beats.filter(b => !b.bg).map(b => b.t1).filter((e, i) => !m.beats.filter(b => !b.bg).some((x, j) => j !== i && x.t0 < e - 1e-6 && x.t1 > e + 1e-6)).sort((p, q) => p - q);
      stopAt = ends.find(e => e > t + .02) || null;
      if (!raf) go();
    };
    $('slow').onclick = () => { slow = !slow; label(); };
    $('still').onclick = toStill;
    box.addEventListener('click', e => { if (!e.target.closest('button') && !fig.closest('.editing')) $('play').click(); });
    const api = {pause, toStill, play: go, seek: x => { if (!svg) { w = 0; mount(); } pause(); t = x; paint(); label(); }, get m() { return m; }, ways};
    label(); return api;
  }

  // ภาพตั้งต้นของช่วงถัดไป: ทุกคนยืนตรงที่ช่วงนี้จบ ลูกศรและเครื่องหมายว่าง
  function endOf(d, m) {
    const o = JSON.parse(JSON.stringify(d)), at = id => m.posAt(id, m.dur).map(Math.round), b = m.ballAt(m.dur);
    for (const k in o.players) [o.players[k][1], o.players[k][2]] = at('pl:' + k);
    (o.opp || []).forEach((p, i) => { [p[0], p[1]] = at('opp:' + i); });
    ['arrows', 'hl', 'tri', 'net', 'rings', 'labels', 'lines', 'zone', 'cut'].forEach(k => { o[k] = []; });
    o.ball = b ? b.map(Math.round) : null;
    const h = holderNow(o); if (h && ours(h)) o.ball = h.slice(3);
    return o;
  }

  const MOTION = {SPEC, endOf, can, compile, attach, sigOf, sequence, between, attachSeq};
  if (typeof module !== 'undefined' && module.exports) module.exports = MOTION; else root.MOTION = MOTION;
})(typeof window !== 'undefined' ? window : globalThis);
