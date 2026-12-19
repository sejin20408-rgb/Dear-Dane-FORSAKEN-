const fs = require('fs');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

const MAX = 24, MIN = 5;
const MODES = ['FORSAKEN', '환장의 콤비', '3대장', '산나비', '둠스 데이', '레이드', '덤 앤 더머', '개판5분전', '라그나로크'];
const MDESC = {
  'FORSAKEN': '킬러 1명이 생존자를 쫓습니다. 킬러는 킬러끼리만, 생존자는 생존자끼리만 대화할 수 있습니다.',
  '환장의 콤비': '킬러 2명이 한 팀이 되어 생존자를 쫓습니다.',
  '3대장': '킬러 3명이 한 팀이 되어 생존자를 쫓습니다.',
  '산나비': '서로의 능력을 모르는 마피아 게임. 투표 없이 직접 추리하고 제거하며, 모두 대화할 수 있습니다.',
  '둠스 데이': '단 한 명의 생존자를 제외한 모두가 킬러입니다. 혼자 남아 버티세요.',
  '레이드': '보스 나기 한 명을 상대합니다. 나기는 3번 터치당하면 죽습니다.',
  '덤 앤 더머': '둘씩 짝지은 팀 중 한 팀이 킬러가 됩니다. (인원이 홀수면 킬러는 1명)',
  '개판5분전': '셋씩 짝지은 팀 중 한 팀이 킬러가 됩니다. (인원이 홀수면 킬러는 1명)',
  '라그나로크': '인원을 반으로 나눠 한 팀 전원이 킬러가 됩니다.',
};
const SURV = { // p: 모두에게 직업 공개
  '투타임': { d: '[리스폰] 한번 숨으면 움직일 수 없습니다. 사망하면 죽은 자리에 표식이 남고 30초 뒤에 부활하며, 부활하면 뛸 수 있습니다. 스폰이 죽으면 같이 죽습니다.' },
  '아키': { p: 1, d: '[미래의 악마] 직업을 모두에게 공개해야 합니다. 시작 직후 킬러가 누구인지 모르는 상태에서 킬러라고 생각하는 사람을 한 명 고릅니다. 맞히면 "미라이 사이쿄"와 함께 이번 판은 뛸 수 있고, 틀리면 계약이 파기되어 강누리가 됩니다.' },
  '뮬': { d: '[497-k8df] 자신을 얼려 무적이 되지만 움직일 수 없고, 안지혁만 녹일 수 있습니다. (안지혁이 없으면 강누리)' },
  '스폰': { p: 1, d: '[거짓된 신의 위엄] 직업을 모두에게 공개해야 합니다. 뛸 수 있지만 킬러처럼 스피커로 노래를 틀고 다녀야 합니다. 스폰이 죽으면 투타임과 아주르도 같이 죽습니다.' },
  '아주르': { d: '[거짓된 신앙심] 스폰이 살아 있으면 뛸 수 있고, 스폰이 사망하면 같이 죽습니다. (스폰이 없으면 강누리)' },
  '메르시': { d: '[영웅은 쓰러지지 않아요] 사망하면 부활 능력이 활성화되어, 죽은 사람 중 한 명을 부활시킬 수 있습니다.' },
  '안지혁': { d: '[구원] 뮬를 녹일 수 있고, 뮬가 사망하면 같이 죽습니다. (뮬가 없으면 강누리)' },
  '최은혁': { p: 1, d: '[Hide and run] 직업을 모두에게 공개해야 합니다. 모든 생존자의 능력을 없애지만 모두가 뛸 수 있습니다.' },
  '김솔음': { d: '[소원권] 라운드 끝까지 살아남아 최후의 생존자가 된다면, 소원권을 사용하여 게임에서 즉시 승리할 수 있습니다.' },
  '딘': { d: '[해치웠나?] 최후의 생존자가 되면 생존자의 패배로 즉시 끝납니다.' },
  '강철의 연금술사': { d: '[등가교환] 가장 먼저 사망하면 자동으로 킬러가 죽고 연금술사가 부활하여 생존자가 승리합니다. ("정답이다 연금술사")' },
  '토모츠키 쇼타': { d: '[배신 또는 죽음뿐] 사망하면 "배신 또는 죽음" 선택지가 뜹니다. 죽음을 고르면 그대로 죽고, 배신을 고르면 뛰지 못하는 킬러가 됩니다.' },
  '군기반장': { d: '[아가리 봉쇄] 시작할 때부터 마이크가 꺼져 있어 말을 할 수 없습니다.' },
  '하야테': { d: '[무지성 댄스 증후군] 숨지 못하고 시작할 때 킬러의 눈앞에서 시작합니다. 하지만 뛸 수 있습니다.' },
  '강누리': { d: '[갓반인] 무능력이며 걸어 다녀야 합니다.' },
  '강한솔': { d: '[호구] 사망하면 킬러가 생존자들의 캐릭터를 모두 볼 수 있게 됩니다.' },
  '저기': { d: '[천사의 난] 뛸 수 있습니다. 킬러가 무기를 들고 있다면 죽창을 사용해 방어할 수 있습니다.' },
  'L': { d: '[달빛 수사] L이 있으면 킬러 중 한 명은 100% 키라가 됩니다. 5명을 수사할 수 있고, 키라가 데스노트에 적은 사람을 모두 맞히면 살릴 수 있습니다. 키라를 수사해 찾아내면 데스노트로 죽은 전원이 부활합니다. (참가자 10명 이상일 때만 등장)' },
  '나오야': { d: '[투사주법] 킬러를 터치하면 그 순간부터 킬러는 뛸 수 없고 나오야는 뛸 수 있습니다. 나오야가 죽으면 정상화됩니다.' },
  '아이소': { d: '[청부 계약] 킬러에게 "1대1로 겨루자"라고 말하면 킬러는 다른 생존자를 잡을 수 없고 아이소는 뛸 수 있습니다. 그동안 다른 모든 인원은 영향을 줄 수 없고, 킬러는 아이소의 위치를 볼 수 있습니다. 단 한 번, 1분간 지속됩니다.' },
  '마키마': { d: '[지배의 악마] 목숨이 3개이고 뛸 수 있습니다. 게임 중 단 한 번 10초 동안 누군가를 가만히 있게 만들 수 있습니다. 마키마가 사망하면 시간이 3분 늘어납니다.' },
};
const KD = {
  '체육괴물': '[마이볼] 마이볼을 던져 생존자를 아웃시킬 수 있습니다. 공을 쓰지 않아도 됩니다.',
  '제이슨': '[13일의 금요일] 무능력입니다.',
  '파스티스': '[승부사의 장난] 생존자를 어떤 방법으로든 패배시키고 자신이 이기면 모든 생존자의 능력이 없어집니다.',
  '심판관': '생존자와 파스티스의 대결을 심판하고 판정합니다. 파스티스의 승리가 인정되면 생존자들에게 능력 무효를 알립니다.',
  '셰들': '[증오의 창조자] 검을 사용할 수 있고, 원하면 1X4에게 검을 줄 수 있습니다.',
  '1X4': '[증오의 창조물] 검을 사용할 수 없지만, 원하면 셰들에게서 검을 받을 수 있습니다.',
  '김태원': '파스티스와 셰들의 능력을 복사해 심판관과 1X4를 부릴 수 있습니다. 단, 검은 반드시 1X4에게 넘겨야 합니다.',
  '임채완': '[가열검] 모든 생존자의 능력을 없애고, 자신은 검을 사용할 수 있습니다.',
  '통깡이': '[신세 한탄] 무능력입니다.', '이지현': '[신세 한탄] 무능력입니다.',
  '나기': '[절대영역, 개열검] 모든 생존자의 능력을 없애고 검을 쓸 수 있지만 뛸 수 없습니다. 필드가 절대영역이 되어 생존자도 나기를 죽일 수 있고, 생존자는 뛸 수 있습니다. 총 3번 터치당하면 죽으며 제한 시간 안에 버텨야 합니다.',
  '재판관': '[3심 제도] 모든 생존자의 능력을 없애고, 생존자를 2번 잡으면 3번째로 발각된 생존자는 죽일 수 없게 됩니다.',
  '아서': '마이볼, 1X4, 검, 심판관, 레이드, 무능력 등을 마음대로 사용할 수 있습니다.',
  '감제이': '[영혼 수확자] 3명을 죽이고 나면 1명을 아무 조건 없이 죽일 수 있습니다. 수확한 영혼은 시간이 늘어나지 않습니다. 낫을 사용합니다.',
  '키라': '[데스노트] 생존자 중 L이 있으면 킬러 중 한 명은 100% 키라가 됩니다. 시작할 때 3명을 데스노트에 적어 아무 조건 없이 죽일 수 있습니다.',
  '류크': '[사신의 눈] 일반 킬러와 같습니다. 키라가 원하면 사신의 눈으로 생존자의 위치를 볼 수 있지만 제한 시간의 절반을 바쳐야 합니다. (제한 시간은 아무리 줄어도 3분)',
  '백사헌': '[만년필] 시작하기 전 한 명을 죽이고 시작합니다. 죽일 사람의 직업은 볼 수 없고, 김솔음을 죽이면 킬러의 패배로 끝납니다.',
  '큐타로': '[지옥] 일반 킬러와 능력이 같습니다.',
  '다키': '[천국] 생존자를 죽일 수 없습니다. 대신 생존자의 영향을 전혀 받지 않습니다. 다키에게 터치당한 생존자는 능력을 잃고 강누리가 되며, 위치가 킬러들에게 노출되고 화면이 검게 변해 소통도 이동도 할 수 없는 산송장 상태가 됩니다.',
  '나근': '[이클립스 사이클롭스] 나근이 킬러일 때 생존자 중 한 명에게 이클립스가 랜덤으로 귀속됩니다. 이클립스를 가진 생존자는 독 상태에 걸려 능력을 사용할 수 없는 강누리가 됩니다. 능력은 일반 킬러이고, 이클립스를 가진 생존자를 죽이면 시간이 1분 30초 늘어납니다.',
};
const KILL = { // 모드별 킬러 세트(하나가 무작위로 나옴)
  'FORSAKEN': [['체육괴물'], ['제이슨'], ['재판관'], ['아서'], ['임채완'], ['감제이'], ['키라'], ['백사헌'], ['나근']],
  '환장의 콤비': [['파스티스', '심판관'], ['셰들', '1X4'], ['임채완', '통깡이'], ['큐타로', '다키']],
  '3대장': [['김태원', '심판관', '1X4'], ['임채완', '통깡이', '이지현']],
  '레이드': [['나기']],
};

const INFO = Object.assign({}, KD, Object.fromEntries(Object.entries(SURV).map(([k, v]) => [k, v.d])), {
  '산나비': '마피아입니다. 정체를 숨기고 생존자를 직접 제거하세요. 산나비가 죽으면 생존자의 승리입니다.',
  '금준장': '평범한 생존자지만 뛸 수 있습니다.',
  '금마리': '생존자지만 킬러의 위치를 볼 수 있습니다. (미니맵)',
  '송소령': '산나비를 죽일 수 있습니다. 하지만 틀리면 자신이 죽습니다. (능력 사용 버튼)',
  '백대령': '모두를 단 한 번만 죽일 수 있습니다. 틀려도 멀쩡하지만 같은 팀을 죽이면 손해입니다. (능력 사용 버튼)',
});
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 킬러:생존자 = 1:5 기준 (생존자 수 S에 대해 k는 floor(S/5) 이상 ceil(S/5) 이하)
const okRatio = (N, k) => N - k >= 2; // 킬러 비율 제한 없음 (생존자 최소 2명만 필요)

function deal(mode, ids, wts = {}) {
  const N = ids.length;
  const a = ids.map((id) => [-Math.log(Math.random() || 1e-9) / (wts[id] || 1), id]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); // 악의가 높을수록 앞쪽(킬러)
  const role = {};
  const set = (n, kt) => a.forEach((id, i) => { role[id] = i < n ? { k: 1, t: kt } : { k: 0, t: '생존자' }; });
  const K = { 'FORSAKEN': 1, '환장의 콤비': 2, '3대장': 3 }[mode];
  if (K) { if (!okRatio(N, K)) return null; set(K, '제이슨'); }
  else if (mode === '산나비') {
    if (N < 5) return null; set(1, '산나비');
    ['금준장', '금마리', '송소령', '백대령'].forEach((t, i) => { role[a[i + 1]].t = t; });
    a.slice(5).forEach((id) => { role[id].t = '강누리'; });
    return role;
  }
  else if (mode === '둠스 데이') { if (N < 3) return null; set(N - 1, '제이슨'); }
  else if (mode === '레이드') { if (N < 2) return null; set(1, '나기'); }
  else if (mode === '라그나로크') { if (N < 4) return null; set(Math.floor(N / 2), '제이슨'); }
  else { const t = mode === '덤 앤 더머' ? 2 : 3; if (N < 2 * t - 1) return null; set(N % 2 ? 1 : t, '제이슨'); }
  const ch = KILL[mode];
  if (ch) { // 임채완 계열(히든)은 5% 낮은 확률
    const w = ch.map((c) => (['임채완', '나근'].includes(c[0]) ? 0.95 : 1)); let x = Math.random() * w.reduce((p, q) => p + q, 0), i = 0;
    while (i < ch.length - 1 && (x -= w[i]) > 0) i++;
    ch[i].forEach((t, j) => { role[a[j]].t = t; });
  }
  if (mode !== '레이드' && Math.random() < 0.08) role[a[0]].t = '아서'; // 아서는 모든 모드 가능
  const pool = shuffle(Object.keys(SURV).filter((k) => k !== 'L' || N >= 10)), sv = a.filter((id) => !role[id].k);
  sv.forEach((id, i) => { role[id].t = pool[i] || '강누리'; });
  const ts = new Set(sv.map((id) => role[id].t));
  sv.forEach((id) => { const r = role[id]; if ((r.t === '뮬' && !ts.has('안지혁')) || (r.t === '안지혁' && !ts.has('뮬')) || (r.t === '아주르' && !ts.has('스폰'))) r.t = '강누리'; });
  if (sv.some((id) => role[id].t === 'L') && !a.some((id) => role[id].t === '키라')) { // L이 있으면 킬러 중 한 명은 100% 키라
    const ks = a.filter((id) => role[id].k); role[ks[Math.random() * ks.length | 0]].t = '키라';
  }
  return role;
}

/* ---------------- 기록 (악의, 승리, 킬) : 실명+닉네임으로 불러옴 ---------------- */
const FILE = (process.env.DATA_DIR || '.') + '/accounts.json'; // 계정(실명) 단위 기록
const DEVS = ['이세진']; // 개발자 권한 계정
const TITLE_GRANTS = { // 이 실명으로 로그인하면 칭호 지급 (여러 개 보유 가능, 하나는 반드시 장착)
  '임채완': ['버림받은'], '안지민': ['안지혁', '김모잉', '왕자림'], '조하경': ['뮬'], '서민재': ['두부'], '최은서': ['최은혁', '공주영'],
  '안지성': ['무지성 게이'], '장은서': ['아가씨', '똥멍청이'], '전채원': ['도련님', '다이엘'], '강한솔': ['호구', 'no.1'], '김동연': ['흑형'], '장형준': ['가오 찐따'],
};
const DEV_KEY = 'claude'; // 개발자 키 (고정)
let stats = {}, dirty = false;
try { stats = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
setInterval(() => { if (dirty) { dirty = false; try { fs.writeFileSync(FILE, JSON.stringify(stats)); } catch {} } }, 5000);
const st = (p) => { dirty = true; const k = String(p.real || '').toLowerCase(); return stats[k] || (stats[k] = { real: p.real, evil: 0, sw: 0, kw: 0, kills: 0, sec: 0, titles: [], title: '' }); };
const cmp = (a, b) => (b.kw + b.sw) - (a.kw + a.sw) || b.kills - a.kills || b.kw - a.kw; // 승리 합계 > 킬 > 킬러 승
const rank = () => Object.values(stats).sort(cmp).slice(0, 30).map((x) => ({ real: x.real, kw: x.kw, sw: x.sw, kills: x.kills }));

/* ---------------- 방 관리 (권한 검사와 역할 배정은 모두 서버에서) ---------------- */
const rooms = new Map();
const newCode = () => { let c; do { c = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); } while (rooms.has(c)); return c; };
const clean = (s, n) => String(s || '').trim().slice(0, n);
const killersOf = (r) => Object.keys(r.roles).filter((id) => r.roles[id].k && r.players.has(id));
const note = (r, t) => io.to(r.code).emit('notice', t);

function view(r) {
  const open = r.started && r.mode !== '산나비'; // 산나비만 킬러 비공개
  const seen = new Set(), kinfo = [];
  if (open) killersOf(r).forEach((id) => { const t = r.roles[id].t; if (!seen.has(t)) { seen.add(t); kinfo.push({ t, d: INFO[t] || '' }); } });
  return {
    code: r.code, host: r.host, eye: !!r.eye, max: MAX, started: r.started, mode: r.mode, md: MDESC[r.mode] || '', modes: MODES, go: r.go, S: r.S, now: Date.now(), marks: r.marks || [], fence: r.fence || null,
    ks: open ? killersOf(r) : [], kinfo,
    players: [...r.players].map(([id, p]) => ({ id, name: p.name, real: p.real, dead: p.dead, tb: p.tb, zb: p.zb, sx: activeSx(p), pub: p.pub, hm: p.hm, bot: p.bot, e: p.key && stats[p.key] ? stats[p.key].evil : 0 })),
  };
}
const push = (r) => io.to(r.code).emit('room', view(r));

function sendRole(r, id) {
  const ro = r.roles[id], open = r.mode !== '산나비', ks = Object.keys(r.roles).filter((i) => r.roles[i].k);
  const m = { t: ro.t, k: ro.k, d: INFO[ro.t] || '', ks: !open && !ro.k ? [] : ks };
  if (open && !ro.k) m.sj = Object.fromEntries(Object.entries(r.roles).filter(([, x]) => !x.k).map(([i, x]) => [i, x.t])); // 생존자끼리는 직업을 앎
  if (open && ro.k) m.jobs = shuffle(Object.values(r.roles).filter((x) => !x.k).map((x) => x.t)); // 킬러는 존재하는 직업 이름만 앎
  io.to(id).emit('role', m);
}

function end(r, side, only) { // only: 지정하면 그 사람들만 승리 (빈 배열이면 승자 없음)
  if (!r.started) return;
  const winners = [...r.players].filter(([id, p]) => { const ro = r.roles[id]; if (!ro) return false; if (only) return only.includes(id); return side === 'k' ? !!ro.k : !ro.k && !p.dead; }).map(([id]) => id);
  winners.forEach((id) => { const p = r.players.get(id); if (!p.key) return; const x = st(p); x.evil += 0.5; if (r.roles[id].k) x.kw++; else x.sw++; }); // 승리 시 악의 +0.5
  r.players.forEach((p, id) => { if (p.key && r.roles[id]) st(p).sec += Math.round((Date.now() - r.go) / 1000); }); // 플레이 시간
  const names = winners.map((id) => r.players.get(id).name);
  Object.assign(r, { started: false, mode: null, roles: {}, go: 0, S: 0, marks: [] });
  r.players.forEach((p) => { p.dead = false; p.pub = null; p.used = false; p.zb = false; p.tb = null; p.pr = null; p.n = 0; p.ecl = false; p.sx = {}; });
  io.to(r.code).emit('ended', { side, names });
  push(r);
}
function check(r) {
  const alive = [...r.players].filter(([id, p]) => r.roles[id] && !r.roles[id].k && !p.dead).map(([id]) => id);
  if (!alive.length) return end(r, 'k');
  if (alive.length === 1 && r.roles[alive[0]].t === '김솔음') { note(r, '김솔음이 소원권을 사용했습니다!'); return end(r, 's', alive); }
}
function kill(r, id, why) {
  const p = r.players.get(id), ro = r.roles[id]; if (!r.started || !p || !ro || p.dead) return;
  const first = !r.anyDead; r.anyDead = true;
  p.dead = true; note(r, p.name + ' 사망' + (why ? ' (' + why + ')' : ''));
  p.tb = ro.t === '마키마' ? 180 : p.ecl ? 90 : why === '영혼 수확' ? 0 : 30;
  if (!ro.k && why !== '영혼 수확') killersOf(r).forEach((kid) => { const q = r.players.get(kid); if (r.roles[kid].t === '감제이') q.n = (q.n || 0) + 1; });
  if (!ro.k) killersOf(r).forEach((kid) => { const q = r.players.get(kid); if (q.key) st(q).kills++; if (r.mode !== '산나비') io.to(kid).emit('card', { from: id, t: ro.t }); });
  else if (r.mode === '레이드' || r.mode === '산나비') return end(r, 's'); // 나기/산나비가 죽으면 생존자 승리
  if (!ro.k) {
    if (ro.t === '강철의 연금술사' && first) { // 가장 먼저 죽으면 등가교환: 킬러 사망, 연금술사 부활, 생존자 승리
      note(r, '등가교환! 정답이다 연금술사');
      killersOf(r).forEach((kid) => { r.players.get(kid).dead = true; }); p.dead = false;
      return end(r, 's');
    }
    if (ro.t === '나오야' && p.used) { killersOf(r).forEach((k) => { const q = r.players.get(k); if (q.sx) delete q.sx.slow; }); if (p.sx) delete p.sx.haste; note(r, '나오야가 쓰러져 킬러가 다시 뛸 수 있습니다.'); } // 정상화
    if (ro.t === '스폰') r.players.forEach((q, i) => { const t = r.roles[i] && r.roles[i].t; if ((t === '아주르' || t === '투타임') && !q.dead) kill(r, i, '스폰과 함께'); });
    if (ro.t === '투타임') { // 죽은 자리에 표식, 30초 뒤 리스폰
      if (p.loc) (r.marks = r.marks || []).push({ id, la: p.loc.la, lo: p.loc.lo });
      const go = r.go;
      setTimeout(() => { const q = r.players.get(id); if (r.started && r.go === go && q && q.dead) { revive(r, id); note(r, '스폰님께서 자비를…'); push(r); } }, 30000);
    }
    if (ro.t === '메르시') { p.rez = true; io.to(id).emit('rezopen'); } // 사망하면 부활 능력 활성화
    if (ro.t === '토모츠키 쇼타') io.to(id).emit('choice'); // 배신 또는 죽음
    if (ro.t === '강한솔') { // 킬러가 생존자들의 캐릭터를 모두 볼 수 있게 됨
      const all = Object.fromEntries(Object.entries(r.roles).filter(([, x]) => !x.k).map(([i, x]) => [i, x.t]));
      killersOf(r).forEach((kid) => io.to(kid).emit('reveal', all)); note(r, '강한솔이 쓰러졌습니다. 킬러가 생존자들의 캐릭터를 모두 볼 수 있습니다.');
    }
  }
  if (r.mode === '산나비' && (ro.t === '송소령' || ro.t === '백대령')) { // 강누리 중 한 명이 능력을 이어받음
    const c = [...r.players].filter(([i, q]) => !q.dead && r.roles[i].t === '강누리');
    if (c.length) { const ni = c[Math.random() * c.length | 0][0]; r.roles[ni].t = ro.t; sendRole(r, ni); note(r, '누군가가 ' + ro.t + '의 능력을 이어받았습니다.'); }
  }
  if (r.started) check(r);
  push(r);
}
const base = (r) => 30 + r.S * 30 + 30 + [...r.players.values()].reduce((x, p) => x + (p.dead ? (p.tb == null ? 30 : p.tb) : 0), 0); // 사망자마다 +30초 (마키마 +180, 이클립스 +90, 영혼 수확 +0)
const limit = (r) => (r.eye ? Math.max(180, Math.floor(base(r) / 2)) : base(r)); // 사신의 눈: 제한 시간 절반 (최소 3분)
function revive(r, id) { const q = r.players.get(id); if (q && q.dead) { q.dead = false; q.tb = null; r.marks = (r.marks || []).filter((m) => m.id !== id); note(r, q.name + ' 부활'); } }
const SNAME = { poison: '독', slow: '감속', haste: '쾌속' };
const activeSx = (p) => Object.fromEntries(Object.entries(p.sx || {}).filter(([, u]) => u === -1 || u > Date.now()));
const hasSt = (p, k) => !!activeSx(p)[k];
const poisoned = (p, s) => hasSt(p, 'poison') && (s.emit('toast', '독 상태에서는 능력을 사용할 수 없습니다.'), true);
const SDESC = { poison: '능력 사용 불가', slow: '뛸 수 없음', haste: '뛸 수 있음' }; // 감속: 뛸 수 있던 캐릭터가 못 뛰게 됨 / 쾌속: 못 뛰던 캐릭터가 뛸 수 있게 됨
function applyStatus(r, id, k, sec, quiet) { const p = r.players.get(id); if (!p) return; (p.sx = p.sx || {})[k] = sec > 0 ? Date.now() + sec * 1000 : -1; if (!quiet) { note(r, p.name + ' ' + SNAME[k] + ' 상태(' + SDESC[k] + ')' + (sec > 0 ? ' ' + sec + '초' : '')); push(r); } }
function leave(s) {
  const code = s.data.room; if (!code) return;
  s.leave(code); s.data.room = null;
  const r = rooms.get(code); if (!r) return;
  const lp = r.players.get(s.id); if (r.started && lp && lp.key && r.roles[s.id]) st(lp).sec += Math.round((Date.now() - r.go) / 1000);
  r.players.delete(s.id);
  const humans = [...r.players].filter(([, p]) => !p.bot);
  if (!humans.length) return void rooms.delete(code);
  if (r.host === s.id) r.host = humans[0][0]; // 방장 자동 위임
  push(r);
}
setInterval(() => rooms.forEach((r) => { // 시간 종료: 살아남은 생존자 승리 (사망자 1명당 +30초)
  if (!r.started) return;
  if ((Date.now() - r.go) / 1000 >= limit(r)) end(r, 's');
}), 1000);

io.on('connection', (s) => {
  const mine = () => rooms.get(s.data.room);
  const asHost = () => { const r = mine(); return r && (r.host === s.id || s.data.dev) ? r : null; }; // 방장 또는 개발자
  const devRoom = () => { const r = mine(); return r && s.data.dev ? r : null; }; // 개발자 전용
  const authed = (ack) => { if (s.data.acct) return true; ack({ ok: false, error: '로그인이 필요합니다.' }); return false; };
  s.on('auth', (d, ack) => { if (typeof ack !== 'function') return;  // 로그인 / 회원가입 (실명). 개발자 계정은 개발자 키 필요
    d = d || {}; const real = clean(d.real, 10), k = real.toLowerCase();
    if (!real) return ack({ ok: false, error: '실명을 입력하세요.' });
    const dev = DEVS.includes(real);
    if (dev && d.key !== DEV_KEY) return ack({ ok: false, needKey: true, error: '개발자 계정입니다. 개발자 키를 입력하세요.' });
    if (d.mode === 'signup') { if (stats[k]) return ack({ ok: false, error: '이미 가입된 실명입니다. 로그인을 눌러주세요.' }); }
    else if (!stats[k]) return ack({ ok: false, error: '가입되지 않은 실명입니다. 회원가입을 해주세요.' });
    const x = st({ real }); s.data.acct = { real }; s.data.dev = dev;
    x.titles = [...new Set([...(x.titles || []), ...(TITLE_GRANTS[real] || [])])]; // 칭호 지급
    if (x.titles.length && !x.titles.includes(x.title)) x.title = x.titles[0]; // 칭호가 있으면 반드시 하나는 장착
    ack({ ok: true, acct: { real, dev, title: x.title || '', titles: x.titles } });
  });
  s.on('logout', () => { leave(s); s.data.acct = null; s.data.dev = false; });
  s.on('peek', (code, ack) => { if (typeof ack !== 'function') return;  const r = rooms.get(String(code || '')); ack(!r ? { ok: false, error: '존재하지 않는 방 코드입니다.' } : r.started ? { ok: false, error: '게임이 진행 중인 방입니다.' } : r.players.size >= MAX ? { ok: false, error: '방이 가득 찼습니다.' } : { ok: true }); });
  s.on('mystats', (ack) => { if (typeof ack !== 'function') return; const a = s.data.acct; if (!a) return ack(null); const me = st(a), all = Object.values(stats).sort(cmp); ack({ real: me.real, sec: me.sec || 0, kw: me.kw, sw: me.sw, kills: me.kills, rank: all.indexOf(me) + 1, total: all.length, titles: me.titles || [], title: me.title || '' }); });
  s.on('devaccts', (ack) => { if (typeof ack === 'function' && s.data.dev) ack(Object.values(stats).map((x) => ({ real: x.real, titles: x.titles || [], title: x.title || '' }))); });
  s.on('devgive', (d, ack) => { // 개발자: 칭호를 직접 만들어 계정에 부여
    if (typeof ack !== 'function') return; if (!s.data.dev) return ack({ ok: false, error: '권한이 없습니다.' });
    d = d || {}; const t = clean(d.title, 12).replace(/[()]/g, ''), x = stats[String(d.real || '').toLowerCase()];
    if (!x || !t) return ack({ ok: false, error: '대상 계정이나 칭호가 올바르지 않습니다.' });
    x.titles = [...new Set([...(x.titles || []), t])]; if (!x.title) x.title = t; dirty = true; ack({ ok: true });
  });
  s.on('devtake', (d, ack) => { // 개발자: 칭호 회수 (장착 중이면 다른 칭호로, 없으면 해제)
    if (typeof ack !== 'function') return; if (!s.data.dev) return ack({ ok: false });
    d = d || {}; const x = stats[String(d.real || '').toLowerCase()]; if (!x) return ack({ ok: false });
    x.titles = (x.titles || []).filter((t) => t !== d.title); if (x.title === d.title) x.title = x.titles[0] || ''; dirty = true; ack({ ok: true });
  });
  s.on('settitle', (t, ack) => { if (typeof ack !== 'function') return; const a = s.data.acct; if (!a) return; const me = st(a); if (!(me.titles || []).includes(t)) return ack({ ok: false }); me.title = t; ack({ ok: true, title: t }); });
  s.on('chat', (text) => { // 음성과 같은 규칙: 킬러↔킬러, 생존자↔생존자, 산나비는 전원, 사망자는 사망자끼리(사망자는 모두 열람)
    const r = mine(), p = r && r.players.get(s.id); text = clean(text, 200);
    if (!r || !p || !text || p.hm || p.zb) return;
    const now = Date.now(); if (now - (p.lc || 0) < 500) return; p.lc = now;
    const ro = r.started && r.roles[s.id];
    r.players.forEach((q, id) => {
      if (q.bot) return;
      const qr = r.roles[id];
      const ok = !r.started || q.dead || (!p.dead && (r.mode === '산나비' || (qr && ro && qr.k === ro.k)));
      if (ok) io.to(id).emit('chat', { n: p.name, t: text, d: p.dead ? 1 : 0 });
    });
  });
  s.on('gps', (d) => { const r = mine(), p = r && r.players.get(s.id); if (p && d && isFinite(d.la) && isFinite(d.lo)) p.loc = { la: +d.la, lo: +d.lo }; });
  s.on('eye', () => { // 키라: 사신의 눈 (생존자 위치 공개, 제한 시간 절반)
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id);
    if (!r || !r.started || r.eye || r.mode === '산나비' || !ro || ro.t !== '키라' || p.dead || poisoned(p, s)) return;
    r.eye = true; note(r, '키라가 사신의 눈을 사용했습니다! 킬러가 생존자의 위치를 볼 수 있지만 제한 시간이 절반이 됩니다. (최소 3분)'); push(r);
  });
  const enter = (r, d) => {
    const real = s.data.acct.real, tt = st({ real }).title, name = (clean(d.name, 12) || '플레이어') + (tt ? '(' + tt + ')' : ''); // 닉네임(칭호)
    r.players.set(s.id, { name, real, key: real.toLowerCase(), dead: false, pub: null, hm: false, used: false });
    s.join(r.code); s.data.room = s.data.room = r.code; st(r.players.get(s.id)); // 같은 실명+닉네임이면 이전 기록 불러옴
  };
  s.on('rank', (ack) => { if (typeof ack === 'function') ack(rank()); });
  s.on('list', (ack) => typeof ack === 'function' && ack([...rooms.values()].map((r) => ({ host: r.players.get(r.host).name, n: r.players.size, started: r.started }))));
  s.on('create', (d, ack) => { if (typeof ack !== 'function') return; 
    if (!authed(ack)) return;
    leave(s);
    const r = { code: newCode(), host: s.id, players: new Map(), started: false, mode: null, roles: {}, go: 0, S: 0 };
    rooms.set(r.code, r); enter(r, d || {}); ack({ ok: true, you: s.id, peers: [] }); push(r);
  });
  s.on('join', (d, ack) => { if (typeof ack !== 'function') return; 
    d = d || {}; if (!authed(ack)) return;
    const r = rooms.get(String(d.code || ''));
    if (!r) return ack({ ok: false, error: '존재하지 않는 방 코드입니다.' });
    if (r.started) return ack({ ok: false, error: '게임이 진행 중인 방에는 들어갈 수 없습니다.' });
    if (r.players.size >= MAX) return ack({ ok: false, error: '방이 가득 찼습니다. (최대 24명)' });
    leave(s);
    const peers = [...r.players].filter(([, p]) => !p.bot).map(([id]) => id);
    enter(r, d); ack({ ok: true, you: s.id, peers }); push(r);
  });

  // 방장(개발자 권한) 전용
  s.on('kick', (id) => {
    const r = asHost(); if (!r || id === s.id || !r.players.has(id)) return;
    if (r.players.get(id).bot) { r.players.delete(id); return push(r); }
    const t = io.sockets.sockets.get(id); if (t) { t.emit('kicked'); leave(t); }
  });
  s.on('transfer', (id) => { const r = asHost(); if (r && r.players.has(id) && !r.players.get(id).bot) { r.host = id; push(r); } });
  s.on('hmute', (id) => { const r = asHost(); if (r && r.players.has(id)) { r.players.get(id).hm = !r.players.get(id).hm; push(r); } });
  s.on('addbot', () => { const r = devRoom(); if (!r || r.started || r.players.size >= MAX) return; const n = ++r.bots || (r.bots = 1); r.players.set('bot' + n, { name: 'AI봇' + n, real: '(봇)', bot: true, dead: false, pub: null, hm: false }); push(r); });
  s.on('rmbot', () => { const r = devRoom(); if (!r || r.started) return; [...r.players].forEach(([id, p]) => p.bot && r.players.delete(id)); push(r); });
  s.on('devkill', (id) => { const r = devRoom(); if (r) kill(r, id, '개발자'); });
  s.on('devstatus', (d) => { // 개발자: 독 / 감속 / 쾌속 부여·해제
    const r = devRoom(); d = d || {}; if (!r || !r.players.has(d.id)) return;
    if (d.kind === 'clear') { r.players.get(d.id).sx = {}; return push(r); }
    if (SNAME[d.kind]) applyStatus(r, d.id, d.kind, Math.min(600, Math.max(0, +d.sec || 0)));
  });
  s.on('start', (pick) => {
    const r = asHost(); if (!r) return;
    if (r.started) return end(r, null, []); // 중지: 승자 기록 없음
    const ids = [...r.players.keys()];
    if (ids.length < MIN && !s.data.dev) return s.emit('toast', '최소 ' + MIN + '명이 필요합니다. (현재 ' + ids.length + '명)');
    const ok = MODES.filter((m) => deal(m, ids));
    const mode = MODES.includes(pick) ? pick : ok[Math.random() * ok.length | 0];
    if (!ok.includes(mode)) return s.emit('toast', mode + ' 모드는 현재 인원(' + ids.length + '명)으로 시작할 수 없습니다.');
    const wts = {}; r.players.forEach((p, id) => { wts[id] = 1 + (p.key ? st(p).evil : 0); }); // 악의가 높을수록 킬러 확률 증가
    const roles = deal(mode, ids, wts);
    Object.assign(r, { started: true, mode, roles, go: Date.now(), S: ids.filter((id) => !roles[id].k).length });
    r.players.forEach((p, id) => {
      const t = roles[id].t; p.dead = false; p.used = false; p.tb = null; p.zb = false; p.n = 0; p.pr = null; p.ecl = false; p.sx = {}; p.rez = false; p.chose = false; p.caughtAt = 0; p.dieAt = 0; p.lives = t === '마키마' ? 3 : 1; p.pub = SURV[t] && SURV[t].p ? t : null; // 공개 직업
      if (roles[id].k && p.key) st(p).evil = 0; // 킬러가 되면 악의 초기화
    });
    ids.forEach((id) => sendRole(r, id));
    r.nb = []; r.eye = false; r.duel = null; r.marks = []; r.anyDead = false;
    const oh = ids.find((id) => roles[id].t === '나근'), cand = ids.filter((id) => !roles[id].k);
    if (oh && cand.length) { // 이클립스: 대상은 독 상태(능력 사용 불가 강누리)
      const e = cand[Math.random() * cand.length | 0], ep = r.players.get(e);
      ep.ecl = true; ep.sx = { poison: -1 }; roles[e].t = '강누리'; ep.pub = null; ids.forEach((id) => sendRole(r, id));
      io.to(oh).emit('toast', '이클립스를 가진 생존자: ' + ep.name + ' (독 상태)'); io.to(e).emit('toast', '독 상태에 걸렸습니다. 능력을 사용할 수 없는 강누리가 됩니다.');
    }
    if (mode === '레이드') ids.forEach((id) => applyStatus(r, id, roles[id].k ? 'slow' : 'haste', 0, true)); // 나기는 못 뛰고 생존자는 뛸 수 있음
    push(r);
  });
  const confirmDeath = (r, id) => { const p = r.players.get(id); p.caughtAt = p.dieAt = 0; if (p.lives > 1) { p.lives--; return note(r, p.name + '의 목숨이 줄었습니다. (남은 목숨 ' + p.lives + ')'); } kill(r, id); };
  s.on('die', () => { // 생존자가 사망 버튼 + 킬러가 '잡았다' 둘 다 눌러야 사망 처리 (30초 안에)
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id);
    if (!r || !r.started || !ro || !p || p.dead) return;
    if (ro.k) { if (r.mode === '레이드') kill(r, s.id, '격파'); return; } // 레이드 보스(나기)는 본인 버튼
    p.dieAt = Date.now();
    if (p.caughtAt && Date.now() - p.caughtAt < 30000) return confirmDeath(r, s.id);
    s.emit('toast', '킬러가 "잡았다"를 확인해야 사망 처리됩니다. (30초 안에)');
  });
  s.on('catch', (to) => {
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id), t = r && r.players.get(to), tr = r && r.roles[to];
    if (!r || !r.started || !ro || !ro.k || !p || p.dead || !t || t.dead || !tr || tr.k) return;
    t.caughtAt = Date.now(); s.emit('toast', t.name + ' 잡음 — 상대가 사망 버튼을 누르면 확정됩니다.'); io.to(to).emit('toast', '킬러가 당신을 잡았다고 표시했습니다. 사망 버튼을 눌러 확정하세요.');
    if (t.dieAt && Date.now() - t.dieAt < 30000) confirmDeath(r, to);
  });
  s.on('betray', (yes) => { // 토모츠키 쇼타: 배신 또는 죽음
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id);
    if (!r || !r.started || !ro || !p || !p.dead || ro.t !== '토모츠키 쇼타' || p.chose) return;
    p.chose = true;
    if (yes) { p.dead = false; p.tb = null; ro.k = 1; Object.keys(r.roles).forEach((i) => sendRole(r, i)); note(r, '토모츠키 쇼타가 배신했습니다! 뛰지 못하는 킬러가 되었습니다.'); push(r); }
  });
  s.on('rez', (to) => { // 메르시: 죽은 사람 한 명 부활
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id), t = r && r.players.get(to), tr = r && r.roles[to];
    if (!r || !r.started || !ro || !p || !p.dead || ro.t !== '메르시' || !p.rez || !t || !t.dead || to === s.id || !tr || tr.k || poisoned(p, s)) return;
    p.rez = false; revive(r, to); note(r, '영웅은 쓰러지지 않아요 — ' + t.name + ' 부활'); push(r);
  });
  s.on('fence', (m) => { // 놀이 구역 경계선 (방장 현재 위치 중심, 반경 m)
    const r = asHost(), p = r && r.players.get(s.id); m = +m; if (!r || !p || !p.loc) return;
    r.fence = m > 0 ? { la: p.loc.la, lo: p.loc.lo, m: Math.min(2000, m) } : null; push(r);
  });
  s.on('power', (to) => { // 산나비 모드: 송소령 / 백대령
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id), t = r && r.players.get(to);
    if (!r || r.mode !== '산나비' || !r.started || !ro || !p || p.dead || !t || t.dead || to === s.id || poisoned(p, s)) return;
    if (ro.t === '송소령') { if (r.roles[to].t === '산나비') kill(r, to, '송소령'); else kill(r, s.id, '송소령이 틀렸습니다'); }
    else if (ro.t === '백대령' && !p.used) { p.used = true; kill(r, to, '백대령'); }
  });
  s.on('ab', (to) => { // 새 직업 능력 (산나비 모드 제외)
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id);
    if (!r || r.mode === '산나비' || !r.started || !ro || !p || p.dead || p.zb || poisoned(p, s)) return;
    const t = r.players.get(to), tr = r.roles[to], tgt = !!(t && tr && !t.dead && to !== s.id);
    switch (ro.t) {
      case '키라':
        if (!tgt || tr.k || (r.nb || []).length >= 3) return;
        r.nb.push(to); kill(r, to, '데스노트'); break;
      case 'L': {
        if (r.players.size < 10 || !tgt) return;
        p.pr = p.pr || new Set(); if (p.pr.size >= 5 || p.pr.has(to)) return;
        p.pr.add(to); s.emit('toast', '수사 ' + p.pr.size + '/5: ' + t.name);
        const kira = Object.keys(r.roles).find((i) => r.roles[i].t === '키라'), nb = r.nb || [];
        if (to === kira || (nb.length && nb.every((i) => p.pr.has(i)))) {
          nb.forEach((i) => revive(r, i)); r.nb = [];
          note(r, to === kira ? 'L이 키라의 정체를 밝혀냈습니다! 데스노트의 희생자가 모두 부활합니다.' : 'L이 데스노트의 희생자를 모두 맞혔습니다! 희생자가 부활합니다.');
          const c = [...r.players].filter(([i, q]) => !q.dead && r.roles[i] && !r.roles[i].k && i !== s.id);
          if (c.length) { r.roles[c[Math.random() * c.length | 0][0]] = { k: 1, t: '류크' }; Object.keys(r.roles).forEach((i) => sendRole(r, i)); note(r, '누군가가 류크가 되었습니다.'); }
          push(r);
        }
        break;
      }
      case '아키': // 미래의 악마: 준비 시간 안에 킬러라고 생각하는 사람을 한 명 고름
        if (!tgt || p.used || Date.now() - r.go > 30000) return;
        p.used = true;
        if (tr.k) { note(r, '미라이 사이쿄'); applyStatus(r, s.id, 'haste', 0, true); push(r); }
        else { note(r, '미래의 악마와의 계약이 파기되었다'); ro.t = '강누리'; p.pub = null; sendRole(r, s.id); push(r); }
        break;
      case '감제이': if (!tgt || tr.k || p.used || (p.n || 0) < 3) return; p.used = true; kill(r, to, '영혼 수확'); break;
      case '백사헌':
        if (!tgt || tr.k || p.used || Date.now() - r.go > 30000) return; // 준비 시간 안에만
        p.used = true;
        if (tr.t === '김솔음') { note(r, '백사헌이 김솔음을 죽였습니다! 킬러의 패배'); return end(r, 's'); }
        kill(r, to, '만년필'); break;
      case '다키':
        if (!tgt || tr.k || t.zb) return;
        t.zb = true; tr.t = '강누리'; t.pub = null; sendRole(r, to); note(r, t.name + '이(가) 다키에게 잡혀 산송장이 되었습니다.'); push(r); break;
      case '나오야': if (p.used) return; p.used = true; killersOf(r).forEach((k) => applyStatus(r, k, 'slow', 0, true)); applyStatus(r, s.id, 'haste', 0, true); note(r, '나오야가 킬러를 터치했습니다! 킬러는 달릴 수 없습니다. (킬러 감속 · 나오야 쾌속)'); push(r); break;
      case '아이소': if (p.used) return; p.used = true; r.duel = { id: s.id, until: Date.now() + 60000 }; applyStatus(r, s.id, 'haste', 60, true); push(r); note(r, '아이소가 1대1을 신청했습니다! (1분) 다른 사람은 영향을 줄 수 없습니다.'); break;
      case '마키마': if (p.used) return; p.used = true; note(r, '마키마의 지배! ' + (tgt ? t.name + '이(가)' : '누군가가') + ' 10초간 멈춥니다.'); break;
    }
  });
  s.on('signal', ({ to, data }) => { const t = io.sockets.sockets.get(to); if (t && t.data.room && t.data.room === s.data.room) t.emit('signal', { from: s.id, data }); });
  s.on('leave', () => leave(s));
  s.on('disconnect', () => leave(s));
});

setInterval(() => rooms.forEach((r) => { // 위치 공유: 같은 팀끼리만 (사망자는 전체, 산나비는 금마리만 킬러 위치)
  if (!r.started) return;
  const sn = r.mode === '산나비', now = Date.now();
  r.players.forEach((q, id) => {
    const ro = r.roles[id]; if (q.bot || !ro) return;
    const out = [];
    r.players.forEach((p, pid) => {
      const pr = r.roles[pid]; if (!p.loc || !pr || p.bot) return;
      let see = pid === id || q.dead;
      if (!see && !sn) see = pr.k === ro.k;
      if (!see && sn) see = ro.t === '금마리' && !!pr.k && !p.dead;
      if (!see && !sn && ro.k) see = !!p.zb || (r.eye && !pr.k) || !!(r.duel && r.duel.id === pid && now < r.duel.until); // 다키 / 사신의 눈 / 아이소
      if (see) out.push({ id: pid, la: p.loc.la, lo: p.loc.lo, k: pr.k });
    });
    if (r.fence && q.loc && now - (q.wn || 0) > 10000) { // 경계선 이탈 경고
      const dx = (q.loc.lo - r.fence.lo) * 111320 * Math.cos((r.fence.la * Math.PI) / 180), dy = (q.loc.la - r.fence.la) * 110540;
      if (Math.hypot(dx, dy) > r.fence.m) { q.wn = now; io.to(id).emit('toast', '경계선을 벗어났습니다! 놀이 구역 안으로 돌아오세요.'); }
    }
    io.to(id).emit('locs', out);
  });
}), 1000);

setInterval(() => rooms.forEach((r) => { // 상태 이상 만료
  let ch = false;
  r.players.forEach((p) => { for (const k in p.sx || {}) if (p.sx[k] !== -1 && p.sx[k] <= Date.now()) { delete p.sx[k]; ch = true; note(r, p.name + ' ' + SNAME[k] + ' 해제'); } });
  if (ch) push(r);
}), 1000);
process.on('uncaughtException', (e) => console.error('uncaught', e)); // 잘못된 요청 하나로 서버가 꺼지지 않게
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('http://localhost:' + PORT));
