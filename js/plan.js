/* ================= Plan: Eschborn–Frankfurt 2027 =================
   Inhalt unverändert aus dem Radklassiker Trainer (claude.ai) übernommen. */
const $ = id => document.getElementById(id);
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const DAY = 86400000;
const START = new Date(2026, 10, 9);   // Montag der Woche 1
const RACE = new Date(2027, 4, 1);     // Samstag
const WEEKS = 25;
const PHASES = [
  {n:1, name:'Grundlage',  from:1,  to:8,  color:'var(--z2)', focus:'Ausdauer, Kraftausdauer, Sweet Spot aufbauen'},
  {n:2, name:'Aufbau I',   from:9,  to:12, color:'var(--ss)', focus:'Lange Sweet-Spot-Blöcke, erste VO2max-Intervalle'},
  {n:3, name:'Aufbau II',  from:13, to:19, color:'var(--th)', focus:'Schwelle, Over-Under, längere VO2max-Intervalle'},
  {n:4, name:'Spezifisch', from:20, to:23, color:'var(--vo)', focus:'Feldberg-Simulation, Osterferien-Block, Generalprobe'},
  {n:5, name:'Tapering',   from:24, to:25, color:'var(--z3)', focus:'Frisch werden: kurze Reize, weniger Umfang'}
];
const RECOVERY = new Set([4, 8, 12, 16, 19, 22]);
const TESTS = new Set([1, 10, 17]);
const MINI_KRAFT = new Set([7, 8]);
const HOLIDAY = {7:'Weihnachtsferien', 8:'Weihnachtsferien', 9:'Weihnachtsferien', 20:'Osterferien', 21:'Osterferien'};
const ZONES = [
  {k:'z1', name:'Erholung',   lo:0,    hi:.55, txt:'unter 55 %', feel:'Ausrollen, Pausen'},
  {k:'z2', name:'Grundlage',  lo:.56,  hi:.75, txt:'56–75 %',   feel:'Unterhaltung locker möglich'},
  {k:'z3', name:'Tempo',      lo:.76,  hi:.87, txt:'76–87 %',   feel:'Zügig, kurze Sätze'},
  {k:'ss', name:'Sweet Spot', lo:.88,  hi:.94, txt:'88–94 %',   feel:'Fordernd, aber lange haltbar'},
  {k:'th', name:'Schwelle',   lo:.95,  hi:1.05,txt:'95–105 %',  feel:'Hart, 20–40 Min. am Stück'},
  {k:'vo', name:'VO2max',     lo:1.06, hi:1.20,txt:'106–120 %', feel:'Sehr hart, 3–6 Min.'},
  {k:'an', name:'Anaerob',    lo:1.21, hi:2.5, txt:'über 120 %',feel:'Antritte, Sekunden'}
];
function zoneOf(p){ if(p<.555)return ZONES[0]; if(p<.755)return ZONES[1]; if(p<.875)return ZONES[2]; if(p<.945)return ZONES[3]; if(p<1.055)return ZONES[4]; if(p<1.205)return ZONES[5]; return ZONES[6]; }
const zc = z => `var(--${z.k})`;
const stepZone = s => zoneOf((s.lo + Math.min(s.hi, 1.9)) / 2);

const phaseOf = w => PHASES.find(p => w >= p.from && w <= p.to);
function addDays(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
const weekStart = w => addDays(START, 7 * (w - 1));
function weekOfDate(d){ const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor(Math.round((t - START) / DAY) / 7) + 1; }
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const fmtD = d => d.toLocaleDateString('de-DE', {day:'numeric', month:'numeric'});
const fmtDL = d => d.toLocaleDateString('de-DE', {weekday:'short', day:'numeric', month:'numeric'});
const DAYOFF = {di:1, do:3, lang:4, rennen:5, extra:5};
const sessDate = (w, k) => addDays(weekStart(w), DAYOFF[k]);
const isoToDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

/* steps: d = Sekunden, lo/hi = Anteil FTP */
const S = (min, lo, hi, label, note, grp) => ({d:Math.round(min * 60), lo, hi, label, note:note || '', grp:grp || ''});
const WU = () => [S(5, .45, .55, 'Einfahren', 'locker kurbeln'), S(5, .56, .68, 'Einfahren', 'steigern, darin 3 × 20 s schnell kurbeln (100+ U/min)')];
const CD = () => [S(10, .40, .55, 'Ausfahren', 'ganz locker')];
const EASY = (min, note) => S(min, .45, .55, 'Pause', note || 'locker treten');
function reps(n, workMin, lo, hi, label, note, restMin){
  const a = [];
  for(let i = 1; i <= n; i++){ a.push(S(workMin, lo, hi, `${label} ${i}/${n}`, note)); if(i < n) a.push(EASY(restMin)); }
  return a;
}
function freq(n){ const a = []; for(let i = 1; i <= n; i++){ a.push(S(1, .60, .70, `Frequenz ${i}/${n}`, '100–110 U/min, locker, runder Tritt')); a.push(S(1, .50, .60, 'Pause', 'normal treten')); } return a; }
const mk = (key, title, steps, summary, strength, extra) => Object.assign({key, title, steps, summary, strength}, extra || {});
const total = steps => steps.reduce((a, s) => a + s.d, 0);
const testWaiver = w => (TESTS.has(w) && !flagVal('force', String(w))) ? flagVal('waive', String(w)) : null;

function tuesday(w){
  const p = phaseOf(w).n;
  const wv = testWaiver(w);
  if(wv){ const m = w === 17 ? [5, 4] : w === 10 ? [5, 3] : [4, 3];
    return mk('di', 'VO2max-Intervalle', [...WU(), S(5, .70, .80, 'Vorbereiten', 'zügig'), EASY(3),
      ...reps(m[0], m[1], 1.06, 1.15, 'VO2max', 'hart, 90+ U/min, gleichmäßig durchziehen', m[1] >= 4 ? 4 : 3), ...CD()],
      `${m[0]} × ${m[1]} Min. VO2max. Der Test entfällt: Am ${fmtD(isoToDate(wv.date))} bist du schon 20 Min. mit Ø ${wv.p20} W gefahren.`, 'A',
      {waived:wv, fam:'vo2', n:m[0], m:m[1], post:`. Der Test entfällt: Am ${fmtD(isoToDate(wv.date))} bist du schon 20 Min. mit Ø ${wv.p20} W gefahren.`}); }
  if(TESTS.has(w)) return mk('di', 'FTP-Test', [
    S(10, .45, .65, 'Einfahren', 'locker, langsam steigern'),
    S(5, .70, .80, 'Einfahren', 'zügig'),
    S(5, 1.10, 1.25, 'Vorbelastung', '5 Minuten richtig hart'),
    S(10, .45, .55, 'Erholen', 'ganz locker'),
    S(20, 1.00, 1.05, 'Test 20 Minuten', 'Bei FTP beginnen, nach 5 Min. nachjustieren, die letzten 3 Min. alles geben.'),
    ...CD()
  ], '20-Minuten-Test. Die App zeigt dir am Ende den Durchschnitt der 20 Testminuten.', null, {test:true});
  if(p === 1){
    if(w === 8) return mk('di', 'Locker mit Frequenz', [...WU(), ...freq(5), S(30, .60, .70, 'Grundlage', 'ruhig, 85–95 U/min'), ...CD()],
      'Entlastung: 60 Min. locker mit 5 × 1 Min. hoher Trittfrequenz', 'A');
    const m = {2:[4,6], 3:[4,8], 4:[3,6], 5:[5,8], 6:[4,10], 7:[3,12]}[w];
    return mk('di', 'Kraftausdauer', [...WU(), ...reps(m[0], m[1], .76, .85, 'Kraftausdauer', '60–70 U/min, im Sattel, Oberkörper ruhig', 4), ...CD()],
      `${m[0]} × ${m[1]} Min. mit niedriger Trittfrequenz`, 'A', {fam:RECOVERY.has(w) ? null : 'ka', n:m[0], m:m[1]});
  }
  const short = (n, min, note, baseMin) => [...WU(), ...reps(n, min, 1.06, 1.12, 'VO2max', note, 3), S(baseMin, .56, .68, 'Grundlage', 'locker'), ...CD()];
  if(w === 25) return mk('di', 'Kurze Reize', short(3, 2, 'kurz und knackig, nicht ausbelasten', 15), 'Rennwoche: 3 × 2 Min. zum Frischhalten', null);
  if(w === 24) return mk('di', 'Kurze VO2max-Reize', short(4, 3, 'kurz und knackig, nicht ausbelasten', 10), '4 × 3 Min. zum Frischhalten', 'A');
  if(RECOVERY.has(w)) return mk('di', 'Kurze VO2max-Reize', short(3, 3, 'nur antippen, nicht ausbelasten', 10), 'Entlastung: 3 × 3 Min.', 'A');
  if(p === 2 || p === 3){
    const m = {10:[5,3], 11:[6,3], 13:[5,4], 14:[4,5], 15:[5,5], 18:[6,4]}[w];
    return mk('di', 'VO2max-Intervalle', [...WU(), S(5, .70, .80, 'Vorbereiten', 'zügig'), EASY(3),
      ...reps(m[0], m[1], 1.06, 1.15, 'VO2max', 'hart, 90+ U/min, gleichmäßig durchziehen', m[1] >= 4 ? 4 : 3), ...CD()],
      `${m[0]} × ${m[1]} Min. VO2max`, 'A', {fam:'vo2', n:m[0], m:m[1]});
  }
  const m = {20:[20,30], 21:[25,40], 23:[30,45]}[w];
  return mk('di', 'Rennsimulation', [...WU(),
    S(m[0], .78, .85, 'Anfahrt Oberursel', 'Tempo wie in der Gruppe, 85–90 U/min'),
    S(m[1], .86, .91, 'Feldberg', 'gleichmäßig im Rennrhythmus, 70–80 U/min halten'),
    EASY(6, 'Abfahrt: trinken und essen'),
    S(4, 1.00, 1.05, 'Mammolshain 1/2', 'steil: hart, aber kontrolliert'), EASY(3),
    S(4, 1.00, 1.05, 'Mammolshain 2/2', 'noch einmal sauber hoch'),
    ...CD()], `${m[0]} Min. Tempo, ${m[1]} Min. „Feldberg“, 2 × 4 Min. „Mammolshain“. Heute kein Krafttraining.`, null);
}

function thursday(w){
  const ss = (n, min) => [...WU(), ...reps(n, min, .88, .93, 'Sweet Spot', 'gleichmäßig, 85–95 U/min', 5), ...CD()];
  const thr = (n, min) => [...WU(), ...reps(n, min, .95, 1.00, 'Schwelle', 'gleichmäßig, nicht überziehen', 5), ...CD()];
  const ou = (blocks, rounds) => { const a = [...WU()];
    for(let b = 1; b <= blocks; b++){ const g = `Block ${b}/${blocks}: ${rounds} × (2 Min. unter / 1 Min. über)`;
      for(let i = 1; i <= rounds; i++){
        a.push(S(2, .88, .92, `Block ${b} · unter ${i}/${rounds}`, 'knapp unter der Schwelle', g));
        a.push(S(1, 1.03, 1.08, `Block ${b} · über ${i}/${rounds}`, 'knapp über der Schwelle', g)); }
      if(b < blocks) a.push(EASY(5)); }
    a.push(...CD()); return a; };
  const ssA = (b, T) => { const g = `Sweet Spot ${b}/2 mit 3 Antritten`, seg = (T * 60 - 30) / 3 / 60, a = [];
    for(let i = 1; i <= 3; i++){ a.push(S(seg, .88, .93, `Sweet Spot ${b}/2`, i === 1 ? 'gleichmäßig' : 'zurück in den Rhythmus', g)); a.push(S(10/60, 1.60, 1.80, `Antritt ${i}/3`, '10 s aus dem Sattel', g)); }
    return a; };
  if(w === 25) return mk('do', 'Vorbelastung', [...WU(), S(15, .60, .70, 'Grundlage', 'locker'),
    S(2, .95, 1.00, 'Rennrhythmus 1/2', '2 Min. zügig'), EASY(3), S(2, .95, 1.00, 'Rennrhythmus 2/2', '2 Min. zügig'), EASY(3),
    S(.25, 1.40, 1.60, 'Antritt 1/3', '15 s zügig hochschalten'), EASY(2),
    S(.25, 1.40, 1.60, 'Antritt 2/3', '15 s zügig'), EASY(2),
    S(.25, 1.40, 1.60, 'Antritt 3/3', '15 s zügig'), ...CD()], 'Zwei Tage vor dem Rennen: locker mit kurzen Reizen', null);
  const SSM = {1:[3,10], 2:[3,12], 3:[3,15], 4:[2,10], 5:[2,20], 6:[3,15], 7:[2,20], 8:[2,10], 9:[3,15], 10:[2,20], 11:[3,20], 12:[2,12], 16:[2,12], 17:[2,25], 19:[2,12], 22:[2,12], 24:[2,12]};
  if(SSM[w]){ const [n, min] = SSM[w]; return mk('do', RECOVERY.has(w) ? 'Sweet Spot kurz' : 'Sweet Spot', ss(n, min), `${n} × ${min} Min. Sweet Spot`, 'B', {fam:RECOVERY.has(w) || w >= 24 ? null : 'ss', n, m:min}); }
  if(w === 13) return mk('do', 'Over-Under', ou(3, 4), '3 × 12 Min. Over-Under', 'B', {fam:'ou', rounds:4});
  if(w === 15 || w === 21) return mk('do', 'Over-Under', ou(3, 5), '3 × 15 Min. Over-Under', 'B', {fam:'ou', rounds:5});
  if(w === 14) return mk('do', 'Schwelle', thr(3, 10), '3 × 10 Min. Schwelle', 'B', {fam:'thr', n:3, m:10});
  if(w === 18) return mk('do', 'Schwelle', thr(3, 12), '3 × 12 Min. Schwelle', 'B', {fam:'thr', n:3, m:12});
  const bm = w === 20 ? 25 : 20;
  return mk('do', 'Sweet Spot mit Antritten', [...WU(), ...ssA(1, bm), EASY(6), ...ssA(2, bm), ...CD()], `2 × ${bm} Min. Sweet Spot mit je 3 Antritten`, 'B');
}

function longRide(w){
  if(w === 25) return mk('lang', 'Ruhetag vor dem Rennen', [], 'Freitag frei. Rad checken, Reifendruck, Startunterlagen, Verpflegung packen, früh schlafen.', null, {outdoor:'Kein Training', rest:true});
  const p = phaseOf(w).n, rec = RECOVERY.has(w);
  let out, inMin, blk = null, climb = false;
  if(rec){ out = p === 1 ? '1:30 h' : '2:00 h'; inMin = p === 1 ? 60 : 75; }
  else if(p === 1){ out = w === 7 ? '3:00 h' : (w <= 3 ? '2:00 h' : '2:00–2:30 h'); inMin = w === 7 ? 120 : 90; }
  else if(p === 2){ out = w === 9 ? '3:00 h' : '2:30–3:00 h'; inMin = 105; }
  else if(p === 3){ out = '3:00–3:30 h, in der letzten Stunde 20 Min. Tempo'; inMin = 120; blk = S(20, .78, .85, 'Tempo', 'zügig, aber kontrolliert'); }
  else if(p === 4){
    out = {20:'3:30–4:00 h mit dem Feldberg (Hohemark–Gipfel) im Renntempo', 21:'4:00–4:30 h Streckenbesichtigung: Feldberg und Mammolshain im Renntempo', 23:'3:30 h Generalprobe: Rennverpflegung, Feldberg im Renntempo'}[w];
    inMin = 120; blk = S(40, .85, .90, 'Feldberg', 'Renntempo, gleichmäßig, 70–80 U/min'); climb = true;
  }
  else { out = '2:30 h locker, darin 3 × 5 Min. Tempo'; inMin = 90; }
  const steps = [...WU()];
  if(w === 24){ steps.push(S(40, .62, .72, 'Grundlage', 'ruhig'));
    for(let i = 1; i <= 3; i++){ steps.push(S(5, .80, .87, `Tempo ${i}/3`, 'Renngefühl')); steps.push(S(i < 3 ? 3 : 12, .56, .68, 'Grundlage', 'locker')); } }
  else { steps.push(S(inMin - 20 - (blk ? blk.d / 60 : 0), .62, .72, 'Grundlage', 'ruhig, Fernsehen erlaubt. Trinken und essen üben.')); if(blk) steps.push(blk); }
  steps.push(...CD());
  return mk('lang', climb ? 'Lange Ausfahrt mit Feldberg' : 'Lange Ausfahrt', steps, `Draußen ${out} · Indoor ${fmtLen(total(steps))}`, null, {outdoor:out, climb});
}

/* ================= Bonus: optionale vierte Einheit ================= */
function bonusSkip(w){
  if(w === 9) return 'Trainingslager';
  if(w >= 23) return 'Rennnähe';
  if(RECOVERY.has(w)) return 'Entlastung';
  if(isSoft(w)) return 'Wiedereinstieg';
  return '';
}
function micro(sets, n, on, off, lo, hi, label, setRest, note){
  const a = [];
  for(let b = 1; b <= sets; b++){
    const g = `Satz ${b}/${sets}: ${n} × (${on} s hart / ${off} s locker)`;
    for(let i = 1; i <= n; i++){
      a.push(S(on / 60, lo, hi, `${label} ${b} · ${i}/${n}`, note, g));
      a.push(S(off / 60, .40, .55, `locker ${b} · ${i}/${n}`, 'locker weiterkurbeln, nicht stehen bleiben', g));
    }
    if(b < sets) a.push(EASY(setRest, 'Satzpause: ganz locker, trinken'));
  }
  return a;
}
function bonus(w){
  if(bonusSkip(w)) return null;
  const pre = [...WU(), S(3, .75, .85, 'Vorbereiten', 'zügig, Beine wach machen'), EASY(3)];
  const x = (g, title, steps, summary) => mk('extra', title, steps, `Optional: ${summary}. Nur wenn du dich frisch fühlst.`, null, {bonus:true, g, fam:g, lvl:levelFor(g, w, 'extra'), man:manOf(w, 'extra')});
  const L = g => clamp3(levelFor(g, w, 'extra') + manOf(w, 'extra'));
  if(w <= 3){ const n = Math.max(4, {1:6, 2:8, 3:10}[w] + 2 * L('b3030'));
    return x('b3030', 'Bonus · 30/30 Auspowern', [...pre, ...micro(2, n, 30, 30, 1.25, 1.40, '30 s hart', 6, 'so hart, dass die letzte Wiederholung gerade noch geht'), ...CD()], `2 × ${n} × 30 s hart / 30 s locker`); }
  if(w <= 7){ const n = Math.max(4, {5:6, 6:8, 7:8}[w] + L('bsprint')), fin = {5:6, 6:8, 7:10}[w];
    const a = [...pre];
    for(let i = 1; i <= n; i++){ a.push(S(.5, 1.60, 2.5, `Antritt ${i}/${n}`, 'alles, was geht: aus dem Sattel, großer Gang')); a.push(EASY(i < n ? 4.5 : 6, 'ganz locker erholen')); }
    a.push(S(fin, 1.00, 1.08, 'Finale', 'so hart du es gleichmäßig durchhältst – am Ende ist nichts mehr übrig'), ...CD());
    return x('bsprint', 'Bonus · Antritte und Finale', a, `${n} × 30 s Antritt, danach ${fin} Min. an der Schwelle`); }
  if(w <= 12){ const n = Math.max(5, {10:8, 11:10}[w] + 2 * L('b4020'));
    return x('b4020', 'Bonus · 40/20 Auspowern', [...pre, ...micro(3, n, 40, 20, 1.20, 1.30, '40 s hart', 5, 'gleichmäßig hart, 95+ U/min'), ...CD()], `3 × ${n} × 40 s hart / 20 s locker`); }
  if(w === 14 || w === 18){ const n = Math.max(3, (w === 14 ? 5 : 6) + L('bthrmax'));
    return x('bthrmax', 'Bonus · Schwelle bis an die Grenze', [...pre, S(20, .98, 1.03, 'Schwelle', 'gleichmäßig, nicht überziehen'), EASY(5),
      ...reps(n, 1, 1.25, 1.40, 'Vollgas', 'eine Minute alles, was gleichmäßig geht', 2), ...CD()], `20 Min. Schwelle, dann ${n} × 1 Min. Vollgas`); }
  if(w <= 19){ const n = Math.max(7, {13:10, 15:12, 17:13}[w] + 2 * L('b3015'));
    return x('b3015', 'Bonus · 30/15 Auspowern', [...pre, ...micro(3, n, 30, 15, 1.20, 1.35, '30 s hart', 3, 'hart, 95+ U/min, gleichmäßig über alle Wiederholungen'), ...CD()], `3 × ${n} × 30 s hart / 15 s locker`); }
  const m = Math.max(15, (w === 20 ? 25 : 30) + 5 * L('bfeld'));
  const a = [...pre, S(m, .92, .97, 'Feldberg härter', 'über Renntempo, 70–80 U/min'), EASY(5),
    ...reps(3, 3, 1.10, 1.20, 'Mammolshain-Attacke', 'hart, gleichmäßig bis oben', 3), EASY(4)];
  for(let i = 1; i <= 4; i++){ a.push(S(.25, 1.60, 2.5, `Sprint ${i}/4`, '15 s Vollgas wie im Zielsprint')); if(i < 4) a.push(EASY(1.75)); }
  a.push(...CD());
  return x('bfeld', 'Bonus · Feldberg-Finale', a, `${m} Min. über Renntempo, 3 × 3 Min. Attacke, 4 Sprints`);
}

/* ================= Varianten und Anpassung an die Ergebnisse ================= */
const ADAPT_FROM = 3;
const KORD = {di:1, do:3, lang:4, rennen:5, extra:6};
const HRFAM = new Set(['ka', 'vo2', 'ss', 'thr', 'ou', 'bthrmax', 'bfeld']);
const VARIANTS = {
  ka:[{id:'ka_low', name:'Niedrige Frequenz', g:'ka'}, {id:'ka_wechsel', name:'Frequenzwechsel', g:'ka_wechsel'}, {id:'ka_berg', name:'Bergsimulation', g:'ka_berg'}],
  vo2:[{id:'vo2_klassisch', name:'Klassisch', g:'vo2'}, {id:'vo2_pyr', name:'Pyramide', g:'vo2_pyr'}, {id:'vo2_dec', name:'Hart anfahren', g:'vo2_dec'}],
  ss:[{id:'ss_konstant', name:'Konstant', g:'ss'}, {id:'ss_wellen', name:'Mit Wellen', g:'ss_wellen'}, {id:'ss_steigernd', name:'Steigernd', g:'ss_steigernd'}],
  thr:[{id:'thr_konstant', name:'Konstant', g:'thr'}, {id:'thr_antritt', name:'Mit Antritt', g:'thr_antritt'}],
  ou:[{id:'ou_21', name:'2/1-Wechsel', g:'ou'}, {id:'ou_11', name:'1/1-Wechsel', g:'ou_11'}]
};
const FAMNAME = {ka:'Kraftausdauer', vo2:'VO2max-Intervalle', ss:'Sweet Spot', thr:'Schwelle', ou:'Over-Under',
  b3030:'Bonus 30/30', bsprint:'Bonus Antritte', b4020:'Bonus 40/20', b3015:'Bonus 30/15', bthrmax:'Bonus Schwelle bis an die Grenze', bfeld:'Bonus Feldberg-Finale'};
const LVLTXT = {ka:'ein Intervall', vo2:'ein Intervall', ss:'ein Intervall bzw. 2 Min. pro Intervall', thr:'2 Min. pro Intervall', ou:'eine Runde pro Block',
  b3030:'zwei Wiederholungen pro Satz', bsprint:'ein Antritt', b4020:'zwei Wiederholungen pro Satz', b3015:'zwei Wiederholungen pro Satz', bthrmax:'eine Vollgas-Minute', bfeld:'5 Min. Feldberg'};
const sk = (w, k) => w * 10 + (KORD[k] || 0);

/* Auswertungen (aus der Claude-Version übernommen) in zeitlicher Reihenfolge entscheiden */
let evVer = 0, evCache = {ver:-1, list:[]};
function evDecisions(){
  if(evCache.ver === evVer) return evCache.list;
  const items = Object.keys(ST.ev || {}).map(id => { const [w, k] = id.split('-'); return {id, w:+w, k, ev:ST.ev[id].v}; })
    .filter(x => x.ev && x.ev.fam && !x.ev.none).sort((a, b) => sk(a.w, a.k) - sk(b.w, b.k));
  const out = [];
  for(const x of items){
    const prior = out.filter(o => o.ev.fam === x.ev.fam && o.d.ef);
    x.d = decide(x.ev, flagVal('rpe', x.id), prior.map(o => o.d.ef));
    out.push(x);
  }
  evCache = {ver:evVer, list:out};
  return out;
}
const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
function levelFor(fam, w, k){
  if(w < ADAPT_FROM) return 0;
  const lim = sk(w, k); let l = 0;
  for(const x of evDecisions()) if(x.ev.fam === fam && x.w >= ADAPT_FROM - 1 && sk(x.w, x.k) < lim) l = Math.max(-2, Math.min(2, l + x.d.delta));
  return l;
}
function levelSources(fam, w, k){ const lim = sk(w, k); return evDecisions().filter(x => x.ev.fam === fam && x.w >= ADAPT_FROM - 1 && sk(x.w, x.k) < lim && x.d.delta); }
function rawFam(w, k){ try{ const s = k === 'di' ? tuesday(w) : k === 'do' ? thursday(w) : null; return s && s.fam; }catch(e){ return null; } }
function variantStats(id, w, k){ const lim = w ? sk(w, k) : Infinity; const l = evDecisions().filter(x => x.ev.variant === id && sk(x.w, x.k) < lim);
  return {n:l.length, sum:l.reduce((a, x) => a + x.d.delta, 0), up:l.filter(x => x.d.delta > 0).length, down:l.filter(x => x.d.delta < 0).length}; }
function chooseVariant(fam, w, k){
  const list = VARIANTS[fam];
  if(!list || w < ADAPT_FROM) return {v:list ? list[0] : null, idx:0, skipped:[]};
  let occ = 0; for(let x = ADAPT_FROM; x < w; x++) if(rawFam(x, k) === fam) occ++;
  const cw = weekOfDate(today()), skipped = [];
  for(let i = 0; i < list.length; i++){
    const v = list[(occ + i) % list.length];
    const off = w >= cw && flagVal('nov', v.id);
    const st = variantStats(v.id, w, k), bad = st.n >= 2 && st.sum / st.n <= -.5;
    if(off || bad){ skipped.push({v, why:off ? 'abgewählt' : 'zweimal nicht gelungen'}); continue; }
    return {v, idx:(occ + i) % list.length, skipped};
  }
  return {v:list[occ % list.length], idx:occ % list.length, skipped};
}
function grpReps(n, restMin, build){ const a = []; for(let i = 1; i <= n; i++){ a.push(...build(i)); if(i < n) a.push(EASY(restMin)); } return a; }
function buildVariant(id, p, lvl){
  const vo2Pre = () => [...WU(), S(5, .70, .80, 'Vorbereiten', 'zügig'), EASY(3)];
  if(id.startsWith('ka_')){
    const n = Math.max(2, p.n + lvl), m = p.m;
    if(id === 'ka_low') return {steps:[...WU(), ...reps(n, m, .76, .85, 'Kraftausdauer', '60–70 U/min, im Sattel, Oberkörper ruhig', 4), ...CD()], sum:`${n} × ${m} Min. mit niedriger Trittfrequenz`};
    if(id === 'ka_wechsel') return {steps:[...WU(), ...grpReps(n, 4, i => { const g = `Kraftausdauer ${i}/${n}: 2 Min. langsam / 1 Min. schnell`, a = [];
      for(let t = 0; t < m; t += 3){ a.push(S(Math.min(2, m - t), .76, .85, `Kraftausdauer ${i}/${n}`, '60–65 U/min, im Sattel', g)); if(m - t > 2) a.push(S(Math.min(1, m - t - 2), .76, .85, `Kraftausdauer ${i}/${n} · schnell`, '95–100 U/min bei gleichen Watt', g)); }
      return a; }), ...CD()], sum:`${n} × ${m} Min. Kraftausdauer mit Frequenzwechsel`};
    return {steps:[...WU(), ...grpReps(n, 4, i => { const g = `Kraftausdauer ${i}/${n}: Bergsimulation`, a = [];
      for(let t = 0; t < m; t += 3){ a.push(S(Math.min(2.5, m - t), .76, .85, `Kraftausdauer ${i}/${n}`, '60–70 U/min, im Sattel', g)); if(m - t > 2.5) a.push(S(Math.min(.5, m - t - 2.5), .80, .88, `Kraftausdauer ${i}/${n} · Wiegetritt`, '30 s aus dem Sattel, gleiche Watt', g)); }
      return a; }), ...CD()], sum:`${n} × ${m} Min. Kraftausdauer als Bergsimulation`};
  }
  if(id.startsWith('vo2_')){
    const n = Math.max(2, p.n + lvl), m = p.m, rest = m >= 4 ? 4 : 3;
    if(id === 'vo2_klassisch') return {steps:[...vo2Pre(), ...reps(n, m, 1.06, 1.15, 'VO2max', 'hart, 90+ U/min, gleichmäßig durchziehen', rest), ...CD()], sum:`${n} × ${m} Min. VO2max`};
    if(id === 'vo2_pyr'){
      const T = n * m, P = [[2,3,4,3,2], [2,3,4,4,3,2], [3,4,5,4,3], [2,3,4,5,4,3,2], [3,4,5,5,4,3], [2,3,4,5,5,4,3,2], [3,4,5,5,5,4,3]];
      const pat = P.reduce((b, x) => Math.abs(x.reduce((a, y) => a + y, 0) - T) < Math.abs(b.reduce((a, y) => a + y, 0) - T) ? x : b, P[0]);
      const a = [...vo2Pre()];
      pat.forEach((d, i) => { a.push(S(d, 1.06, 1.15, `Pyramide ${i + 1}/${pat.length}`, d >= 4 ? 'gleichmäßig, nicht zu schnell angehen' : 'hart, 90+ U/min')); if(i < pat.length - 1) a.push(EASY(Math.min(4, Math.max(2, d)))); });
      return {steps:[...a, ...CD()], sum:`Pyramide ${pat.join('-')} Min. VO2max`};
    }
    return {steps:[...vo2Pre(), ...grpReps(n, rest, i => { const g = `VO2max ${i}/${n}: 1 Min. hart anfahren, dann halten`;
      return [S(1, 1.20, 1.30, `VO2max ${i}/${n} · Start`, 'erste Minute über VO2max', g), S(m - 1, 1.02, 1.08, `VO2max ${i}/${n} · halten`, 'Watt runter, aber hart weiter', g)]; }), ...CD()],
      sum:`${n} × ${m} Min. VO2max, jeweils hart anfahren`};
  }
  if(id.startsWith('ss_')){
    let n = p.n, m = p.m; if(m >= 15) m = Math.max(8, m + 2 * lvl); else n = Math.max(2, n + lvl);
    if(id === 'ss_konstant') return {steps:[...WU(), ...reps(n, m, .88, .93, 'Sweet Spot', 'gleichmäßig, 85–95 U/min', 5), ...CD()], sum:`${n} × ${m} Min. Sweet Spot`};
    if(id === 'ss_wellen') return {steps:[...WU(), ...grpReps(n, 5, i => { const g = `Sweet Spot ${i}/${n}: mit Wellen`, a = [];
      for(let t = 0; t < m; t += 5){ a.push(S(Math.min(4, m - t), .88, .92, `Sweet Spot ${i}/${n}`, 'gleichmäßig', g)); if(m - t > 4) a.push(S(Math.min(1, m - t - 4), .96, 1.00, `Sweet Spot ${i}/${n} · Welle`, '1 Min. etwas drüber, dann zurück', g)); }
      return a; }), ...CD()], sum:`${n} × ${m} Min. Sweet Spot mit Wellen`};
    return {steps:[...WU(), ...grpReps(n, 5, i => { const g = `Sweet Spot ${i}/${n}: steigernd`;
      return [S(m / 3, .86, .89, `Sweet Spot ${i}/${n} · Stufe 1`, 'ruhig beginnen', g), S(m / 3, .89, .92, `Sweet Spot ${i}/${n} · Stufe 2`, 'eine Stufe hoch', g), S(m / 3, .92, .95, `Sweet Spot ${i}/${n} · Stufe 3`, 'oberes Ende, aber kontrolliert', g)]; }), ...CD()],
      sum:`${n} × ${m} Min. Sweet Spot, in drei Stufen steigernd`};
  }
  if(id.startsWith('thr_')){
    const n = p.n, m = Math.max(6, p.m + 2 * lvl);
    if(id === 'thr_konstant') return {steps:[...WU(), ...reps(n, m, .95, 1.00, 'Schwelle', 'gleichmäßig, nicht überziehen', 5), ...CD()], sum:`${n} × ${m} Min. Schwelle`};
    return {steps:[...WU(), ...grpReps(n, 5, i => { const g = `Schwelle ${i}/${n}: mit Antritt`;
      return [S(.25, 1.50, 1.80, `Schwelle ${i}/${n} · Antritt`, '15 s aus dem Sattel', g), S(m - .25, .95, 1.00, `Schwelle ${i}/${n}`, 'sofort zurück auf Schwellenwatt', g)]; }), ...CD()], sum:`${n} × ${m} Min. Schwelle, jeweils mit Antritt`};
  }
  if(id.startsWith('ou_')){
    const bm = Math.max(9, p.rounds * 3 + 3 * lvl), a = [...WU()];
    const r = id === 'ou_21' ? Math.round(bm / 3) : Math.floor(bm / 2), un = id === 'ou_21' ? 2 : 1;
    for(let b = 1; b <= 3; b++){ const g = `Block ${b}/3: ${r} × (${un} Min. unter / 1 Min. über)`;
      for(let i = 1; i <= r; i++){ a.push(S(un, .88, .92, `Block ${b} · unter ${i}/${r}`, 'knapp unter der Schwelle', g)); a.push(S(1, 1.03, 1.08, `Block ${b} · über ${i}/${r}`, 'knapp über der Schwelle', g)); }
      if(b < 3) a.push(EASY(5)); }
    return {steps:[...a, ...CD()], sum:`3 × ${r * (un + 1)} Min. Over-Under (${un}/1)`};
  }
  return null;
}
const manOf = (w, k) => { const x = ST.man[`${w}-${k}`]; return x && typeof x.v === 'number' ? x.v : 0; };
const clamp3 = x => Math.max(-3, Math.min(3, x));
function longExtra(w){ const x = ST.man.long; return x && x.v && x.v.min && w >= x.v.from ? x.v.min : 0; }
function adapt(s, w){
  if(s.key === 'lang' && !s.rest){
    const ex = (RECOVERY.has(w) || phaseOf(w).n === 5) ? 0 : longExtra(w) + manOf(w, 'lang');
    if(!ex) return s;
    const steps = s.steps.map(x => Object.assign({}, x)), g = steps.find(x => x.label === 'Grundlage');
    if(!g) return s;
    g.d = Math.max(20 * 60, g.d + ex * 60);
    return Object.assign(s, {steps, longEx:ex, summary:`Draußen ${s.outdoor} · Indoor ${fmtLen(total(steps))} (${ex > 0 ? '+' : '−'}${Math.abs(ex)} Min. selbst eingestellt)`});
  }
  if(!s.fam || w < ADAPT_FROM) return s;
  const man = manOf(w, s.key), ch = chooseVariant(s.fam, w, s.key), lvl = levelFor(s.fam, w, s.key), b = ch.v && buildVariant(ch.v.id, s, clamp3(lvl + man));
  if(!b) return s;
  return Object.assign(s, {steps:b.steps, summary:b.sum + (s.post || ''), variant:ch.v, vidx:ch.idx, skipped:ch.skipped, lvl, man, g:ch.v.g});
}
function decide(ev, rpe, priorEf){
  const U = ev.units || [], ftp = ev.ftp, planned = U.length, det = U.filter(u => u.len);
  const hit = u => u.len && u.w >= (u.sprint ? .9 : .97) * u.lo * ftp;
  const hits = U.filter(hit).length, missed = planned - hits;
  const sus = det.filter(u => u.dur >= 180 && u.hrA), hrFam = HRFAM.has(ev.fam);
  const sl = sus.reduce((a, u) => a + u.len, 0);
  const ef = hrFam && sl ? sus.reduce((a, u) => a + u.w * u.len, 0) / sus.reduce((a, u) => a + u.hrA * u.len, 0) : null;
  let hrDiff = null, efBase = null;
  if(ef && priorEf.length >= 2){ efBase = median(priorEf); const wW = sus.reduce((a, u) => a + u.w * u.len, 0) / sl; const hrWork = sus.reduce((a, u) => a + u.hrA * u.len, 0) / sl; hrDiff = Math.round(hrWork - wW / efBase); }
  const hrLow = hrDiff !== null && hrDiff <= -6, hrHigh = hrDiff !== null && hrDiff >= 6;
  let drift = null;
  if(sus.length >= 2){ const f = sus[0], l = sus[sus.length - 1]; if(f.hrE && l.hrE) drift = (l.hrE / l.w) / (f.hrE / f.w) - 1; }
  const same = det.length >= 2 && det.every(u => !u.grp && Math.abs(u.lo - det[0].lo) < .01);
  const fadeAcross = same ? det[det.length - 1].w / det[0].w : null;
  const inFade = det.some(u => u.fade && u.fade < .93);
  const overN = det.filter(u => !u.sprint && u.w > 1.05 * u.hi * ftp).length, over = det.length >= 2 && overN >= Math.ceil(det.length / 2);
  const why = [];
  const CUTTXT = {zeit:'aus Zeitgründen', hart:'weil es zu hart war', krank:'weil du dich nicht gut gefühlt hast'};
  const cutWhy = ev.cut ? String(ev.cut).split('@')[0] : null;
  if(cutWhy && cutWhy !== 'hart' && !det.length) return {delta:0, verdict:'Abgebrochen', cls:'mid', why:[`Vorzeitig beendet ${CUTTXT[cutWhy] || ''}, bevor das erste Intervall fertig war. Die Einheit ändert den Plan nicht.`], ef:null, hits, planned};
  if(!det.length) return {delta:0, verdict:'Nicht erkannt', cls:'na', why:['In der Fahrt waren keine Intervalle zu finden, die zum Plan passen. War das die geplante Einheit?'], ef:null, hits, planned};
  const struggle = missed >= 2 || hits / planned < .75;
  const shaky = missed === 1 || (fadeAcross !== null && fadeAcross < .95) || inFade || (drift !== null && drift > .07);
  why.push(`${hits} von ${planned} ${planned === 1 ? 'Abschnitt' : 'Abschnitten'} im Zielbereich${missed ? '' : ' – alles geschafft'}.`);
  if(fadeAcross !== null && fadeAcross < .95) why.push(`Die Watt sind vom ersten zum letzten Intervall um ${Math.round((1 - fadeAcross) * 100)} % gefallen.`);
  if(inFade) why.push('In mindestens einem Intervall sind die Watt in der zweiten Hälfte deutlich eingebrochen.');
  if(drift !== null) why.push(drift > .07 ? `Der Puls ist bei gleicher Leistung vom ersten zum letzten Intervall um ${Math.round(drift * 100)} % gestiegen.` : `Der Puls blieb über die Intervalle stabil (Anstieg ${Math.max(0, Math.round(drift * 100))} %).`);
  if(hrLow) why.push(`Dein Puls lag ${-hrDiff} Schläge unter dem, was du bei dieser Leistung sonst hattest.`);
  if(hrHigh) why.push(`Dein Puls lag ${hrDiff} Schläge über deinem üblichen Wert bei dieser Leistung (Hitze, Schlaf, beginnender Infekt?).`);
  if(over) why.push('Du bist meist über dem Zielbereich gefahren.');
  if(ev.extra) why.push(`Du bist freiwillig ${ev.extra === 1 ? 'ein Intervall' : ev.extra + ' Intervalle'} mehr gefahren als geplant.`);
  if(rpe) why.push(`Dein Gefühl: ${rpe} von 10.`);
  const fatigue = (hrLow && (rpe >= 8 || struggle || shaky)) || (rpe >= 9 && struggle) || (hrHigh && struggle);
  let delta, verdict, cls;
  if(fatigue){ delta = -1; verdict = 'Ermüdung?'; cls = 'bad'; }
  else if(struggle){ delta = -1; verdict = 'Zurücknehmen'; cls = 'bad'; }
  else if(shaky || rpe >= 9){ delta = 0; verdict = 'Halten'; cls = 'mid'; }
  else { delta = 1; verdict = 'Steigern'; cls = 'good'; }
  if(cutWhy === 'hart'){ delta = -1; verdict = 'Zurücknehmen'; cls = 'bad'; why.unshift('Vorzeitig beendet, weil es zu hart war. Die fehlenden Abschnitte zählen als nicht geschafft.'); }
  else if(cutWhy === 'krank'){ delta = 0; verdict = 'Gewertet bis zum Abbruch'; cls = 'mid'; why.unshift('Vorzeitig beendet, weil du dich nicht gut gefühlt hast. Gewertet sind nur die Abschnitte bis zum Abbruch, der Plan bleibt gleich. Wenn du krank wirst: Woche sanft fahren.'); }
  else if(cutWhy === 'zeit'){ why.unshift('Vorzeitig beendet aus Zeitgründen. Gewertet sind nur die Abschnitte bis zum Abbruch.');
    if(delta > 0){ delta = 0; verdict = 'Halten'; cls = 'mid'; why.push('Gesteigert wird erst nach einer vollständigen Einheit.'); } }
  const fit = !cutWhy && !fatigue && !struggle && (hrLow || over) && !(rpe >= 8);
  return {delta, verdict, cls, why, ef, hrDiff, efBase, drift, hits, planned, fit, fatigue, struggle, over};
}

/* ================= Ziel und Wirkung je Einheit ================= */
const GOALS = {
  test:{z:'Deine aktuelle FTP bestimmen, damit alle Wattvorgaben im Plan stimmen.', a:'Keine Trainingsanpassung, das ist eine Messung. Der Vergleich mit dem letzten Test zeigt, ob der Plan wirkt.', t:'Vor dem Test zwei Tage ohne harte Einheit, sonst misst du Müdigkeit statt Form.'},
  vo2:{z:'Die maximale Sauerstoffaufnahme (VO2max) anheben – die Obergrenze deines Motors.', a:'Das Herz pumpt mehr Blut pro Schlag, das Blutvolumen steigt, die Muskeln nehmen mehr Sauerstoff auf. Damit hat auch die FTP mehr Luft nach oben, und Antritte am Berg kosten weniger.', t:'Spürbar meist nach 4–6 Wochen mit ein bis zwei solchen Einheiten pro Woche.'},
  ka:{z:'Ausdauer der Beinmuskulatur bei hoher Kraft pro Pedaltritt, als Vorbereitung auf lange Anstiege.', a:'Vor allem ein Tempo-Ausdauerreiz: mehr Mitochondrien und Kapillaren, Gewöhnung an hohe Kraft pro Tritt. Ehrlich gesagt: Studien finden keinen klaren Vorteil der niedrigen Trittfrequenz gegenüber normaler Frequenz bei gleicher Leistung. Die Muskelkraft selbst baust du eher im Krafttraining auf.', t:'Wirkt über Wochen zusammen mit Sweet Spot und Krafttraining.'},
  freq:{z:'Erholung in der Entlastungswoche und ein runder, lockerer Tritt.', a:'Keine neue Fitness, sondern Erholung: Die Anpassungen der Vorwochen setzen sich jetzt fest. Die Frequenzübungen verbessern die Koordination, damit dir 70–80 U/min am Berg leichter fallen.', t:'Das Ergebnis merkst du in der Woche danach: frischere Beine.'},
  recvo2:{z:'Den Reiz für die VO2max halten, ohne dich zu ermüden.', a:'Erhalt statt Aufbau. Die eigentliche Anpassung passiert in dieser Woche durch die Erholung.', t:''},
  taper:{z:'Spritzig bleiben, während der Umfang sinkt.', a:'Keine neue Fitness mehr. Kurze harte Reize halten die Spannung, die Müdigkeit baut sich ab, die Form kommt hoch.', t:'Am Renntag sollst du dich frisch und „hungrig“ fühlen.'},
  sim:{z:'Den Rennverlauf am Stück üben: Anfahrt, gut 30–45 Min. Feldberg-Tempo, danach noch zwei harte Rampen.', a:'Ermüdungsresistenz: Leistung auch nach langer Belastung abrufen. Dazu Pacing-Gefühl für den Feldberg und Gewöhnung des Magens an Essen unter Last.', t:'Die Rennspezifik wirkt kurzfristig, nach 2–3 Einheiten.'},
  opener:{z:'Beine öffnen, zwei Tage vor dem Rennen.', a:'Keine Anpassung, nur Frische und Spannung. Bloß nicht mehr machen als geplant.', t:''},
  ss:{z:'Die FTP anheben: viel Zeit knapp unter der Schwelle, bei überschaubarer Ermüdung.', a:'Die Laktatschwelle steigt, die Beine bilden mehr Mitochondrien und Kapillaren, du verbrennst bei Tempo mehr Fett und sparst Glykogen. Das Feldberg-Tempo fühlt sich dadurch leichter an.', t:'Spürbar nach etwa 4–8 Wochen, gemessen beim nächsten FTP-Test.'},
  recss:{z:'Den Sweet-Spot-Reiz in der Entlastungswoche kurz antippen.', a:'Erhalt statt Aufbau. Wichtig ist hier die Erholung.', t:''},
  ou:{z:'Lernen, an der Schwelle Tempowechsel wegzustecken.', a:'Die Muskeln bauen Laktat besser ab, während du weiterfährst. Steile Rampen, Tempoverschärfungen in der Gruppe und das Zurückfinden in den Rhythmus fallen leichter.', t:'Spürbar nach 3–4 Einheiten, vor allem im Gefühl am Berg.'},
  thr:{z:'Direkt an der FTP arbeiten und die Zeit verlängern, die du dort fahren kannst.', a:'Höhere FTP und längeres Durchhalten an der Schwelle – genau das, was ein knapp einstündiger Feldberg verlangt.', t:'Spürbar nach etwa 4–6 Wochen.'},
  ssa:{z:'Nach Antritten schnell zurück in den Rennrhythmus finden.', a:'Bessere Erholung unter Last: Du verkraftest kurze Spitzen, ohne danach einzubrechen. Rennspezifisch für Gruppe und Rampen.', t:''},
  rest:{z:'Frisch an den Start gehen.', a:'Erholung. Fitness gewinnst du jetzt nicht mehr, du kannst sie nur noch durch zu viel Training verlieren.', t:''},
  long:{z:'Grundlagenausdauer: lange, ruhig und gleichmäßig fahren.', a:'Mehr Mitochondrien und Kapillaren, besserer Fettstoffwechsel (du sparst Glykogen für den Feldberg), dazu Sitzfleisch und Verpflegung üben. Das ist das Fundament, auf dem die harten Einheiten aufbauen.', t:'Wirkt langsam, aber sehr stabil: über Wochen und Monate.'},
  longrec:{z:'Locker bewegen in der Entlastungswoche.', a:'Durchblutung und Erholung, Grundlage erhalten.', t:''},
  longtempo:{z:'Grundlage plus Tempo am Ende, wenn du schon müde bist.', a:'Ermüdungsresistenz: Leistung nach 2–3 Stunden noch halten können – im Rennen kommen der Feldberg und Mammolshain auch nicht frisch.', t:'Spürbar nach einigen Wochen, vor allem in der letzten Rennstunde.'},
  longclimb:{z:'Die Rennbelastung im Gelände üben: lange fahren und den Feldberg im Renntempo.', a:'Rennspezifische Ausdauer, Pacing am echten Anstieg und Verpflegung unter Rennbedingungen.', t:''},
  longtaper:{z:'Locker bleiben mit kurzem Renngefühl.', a:'Erhalt und Frische, keine neue Anpassung.', t:''},
  camp:{z:'Im Trainingslager Umfang sammeln.', a:'Viele Stunden Grundlage in kurzer Zeit: Ausdauer und Fettstoffwechsel. Die Wirkung kommt erst nach der Erholung in der Woche danach.', t:''},
  soft:{z:'Nach Krankheit oder Pause wieder in den Rhythmus kommen.', a:'Keine neue Anpassung geplant. Ziel ist, die Fitness zu halten, ohne einen Rückfall zu riskieren.', t:'Die harten Einheiten kommen nächste Woche zurück.'},
  ka_wechsel:{z:'Kraft pro Tritt bei niedriger Frequenz, im Wechsel mit schnellem Treten bei gleichen Watt.', a:'Tempo-Ausdauer wie bei der klassischen Variante, dazu die Fähigkeit, am Berg zwischen Kraft- und Frequenztreten zu wechseln, ohne Leistung zu verlieren. Hilft dir, am Feldberg mit höherer Frequenz zu fahren.', t:''},
  ka_berg:{z:'Einen langen Anstieg simulieren: im Sattel mit niedriger Frequenz, regelmäßig kurz aus dem Sattel.', a:'Tempo-Ausdauer, Gewöhnung an den Wiegetritt unter Last und Entlastung von Gesäß und Rücken auf langen Anstiegen.', t:''},
  vo2_pyr:{z:'VO2max mit wechselnden Intervalllängen – gleiche Gesamtzeit, aber abwechslungsreicher.', a:'Wie bei den klassischen VO2max-Intervallen: Herzleistung und Sauerstoffaufnahme. Die kurzen Stufen sind leichter, die langen in der Mitte fordern am meisten.', t:'Spürbar meist nach 4–6 Wochen.'},
  vo2_dec:{z:'Schnell in den VO2max-Bereich kommen: erst eine Minute sehr hart, dann hart halten.', a:'Durch den harten Start steigt die Sauerstoffaufnahme früher an, du verbringst mehr Zeit nahe der VO2max als bei gleichmäßigen Intervallen. Studien an trainierten Radfahrern sprechen dafür, es sind aber nur wenige.', t:''},
  ss_wellen:{z:'FTP anheben wie beim Sweet Spot, mit kurzen Wellen knapp unter der Schwelle.', a:'Wie bei konstantem Sweet Spot, dazu lernst du, nach kleinen Tempoverschärfungen wieder ruhig in den Rhythmus zu kommen.', t:''},
  ss_steigernd:{z:'FTP anheben und Pacing üben: jedes Intervall in drei Stufen steigern.', a:'Wie beim konstanten Sweet Spot. Zusätzlich trainierst du, kontrolliert anzufangen und am Ende zuzulegen – genau das Pacing, das am Feldberg funktioniert.', t:''},
  thr_antritt:{z:'Schwelle fahren, nachdem du kurz über das Limit gegangen bist.', a:'FTP und die Fähigkeit, nach einer Spitze an der Schwelle zu bleiben, statt einzubrechen – wie nach einer Attacke in der Gruppe.', t:''},
  ou_11:{z:'Schnellere Wechsel um die Schwelle: 1 Min. unter, 1 Min. über.', a:'Laktatabbau während der Fahrt, mit häufigeren Spitzen als beim 2/1-Wechsel. Fühlt sich unruhiger an, verlangt mehr Konzentration.', t:''},
  b3030:{z:'Auspowern mit vielen kurzen Spitzen: möglichst viel Zeit nahe der VO2max sammeln.', a:'VO2max und die Fähigkeit, hohe Laktatwerte zu ertragen. Durch die kurzen Pausen hältst du mehr Gesamtzeit auf sehr hohem Niveau als bei langen Intervallen.', t:'Zusätzlich zu Dienstag: der Effekt summiert sich über die Wochen.'},
  bsprint:{z:'Spitzenleistung und echtes Auspowern: kurze Vollgas-Antritte, danach ein hartes Finale mit müden Beinen.', a:'Mehr Spitzenwatt und schnellere Ansteuerung der Muskulatur. Das Finale trainiert, mit Laktat in den Beinen noch hohe Leistung zu bringen.', t:'Spitzenleistung reagiert schnell, nach wenigen Wochen.'},
  b4020:{z:'Auspowern im VO2max-Bereich mit sehr kurzen Pausen.', a:'VO2max und Laktattoleranz. Die 20 s Pause reichen nicht ganz zur Erholung, deshalb steigt die Belastung von Wiederholung zu Wiederholung.', t:''},
  b3015:{z:'Auspowern mit 30/15-Intervallen nach dem norwegischen Muster (Rønnestad).', a:'VO2max und Leistung an der Schwelle. In Studien mit trainierten Radfahrern brachten diese kurzen Intervalle mehr als gleich lange 5-Minuten-Intervalle – das ist allerdings ein Ergebnis aus wenigen, kleinen Studien.', t:'Spürbar nach etwa 4–6 Wochen.'},
  bthrmax:{z:'Erst 20 Minuten Schwelle, dann mit müden Beinen noch Vollgas – bis nichts mehr geht.', a:'FTP, Laktattoleranz und Durchhaltevermögen unter Ermüdung. Auch eine mentale Einheit: Du lernst, wie hart „hart“ wirklich ist.', t:''},
  bfeld:{z:'Den Rennschluss härter fahren als im Rennen nötig: Feldberg über Renntempo, dann Attacken und Sprints.', a:'Rennspezifische Härte: Wenn du das im Training schaffst, fühlt sich der echte Feldberg kontrollierbar an.', t:''}
};
function goalKey(s, w){
  if(s.g) return s.g;
  if(s.soft) return 'soft';
  if(s.camp) return 'camp';
  const p = phaseOf(w).n;
  return ({'FTP-Test':'test', 'VO2max-Intervalle':'vo2', 'Kraftausdauer':'ka', 'Locker mit Frequenz':'freq', 'Kurze VO2max-Reize':w >= 24 ? 'taper' : 'recvo2', 'Kurze Reize':'taper',
    'Rennsimulation':'sim', 'Vorbelastung':'opener', 'Sweet Spot':'ss', 'Sweet Spot kurz':'recss', 'Over-Under':'ou', 'Schwelle':'thr', 'Sweet Spot mit Antritten':'ssa',
    'Ruhetag vor dem Rennen':'rest', 'Lange Ausfahrt mit Feldberg':'longclimb',
    'Lange Ausfahrt':RECOVERY.has(w) ? 'longrec' : p === 5 ? 'longtaper' : p === 3 ? 'longtempo' : 'long'})[s.title] || '';
}

function raceSession(){ return mk('rennen', 'Eschborn–Frankfurt', [], 'Samstag, 1. Mai 2027 · lange Runde. Pacing und Checkliste im Bereich „Renntag“.', null, {race:true}); }
function softify(s){
  if(s.rest || s.race) return s;
  const steps = s.steps.map(x => x.lo >= .86 ? Object.assign({}, x, {lo:.76, hi:.84, note:'Wiedereinstieg: nur zügig, nicht hart'}) : x);
  if(s.key === 'lang'){
    const g = steps.find(x => x.label === 'Grundlage');
    if(g){ const i = steps.indexOf(g); steps[i] = Object.assign({}, g, {d:Math.round(g.d * .6 / 60) * 60}); }
    return Object.assign({}, s, {steps, soft:true, climb:false, title:'Lockere Ausfahrt', outdoor:'höchstens 2:00 h ganz locker', summary:`Wiedereinstieg: draußen höchstens 2:00 h · Indoor ${fmtLen(total(steps))}`});
  }
  if(s.test) return Object.assign({}, s, {steps, soft:true, test:false, title:'Tempo statt Test', summary:'Wiedereinstieg: Test auf die nächste Woche verschieben. Heute nur zügig fahren.'});
  return Object.assign({}, s, {steps, soft:true, title:s.title + ' · sanft', summary:'Wiedereinstieg: alle harten Abschnitte nur im Tempobereich. Plan: ' + s.summary});
}
function campSessions(){
  return [
    mk('di', 'Trainingslager: Sweet Spot', [], 'Fuerteventura: 2 × 15 Min. Sweet Spot, ca. 1:45 h', null, {camp:true, outdoor:'Fuerteventura, ca. 1:45 h'}),
    mk('do', 'Trainingslager: Berglange Runde', [], 'Fuerteventura: ca. 3:00 h Grundlage mit Anstiegen', null, {camp:true, outdoor:'Fuerteventura, ca. 3:00 h'}),
    mk('lang', 'Trainingslager: Ausrollen', [], 'Fuerteventura: 1:00 h locker, Rad zurückgeben', null, {camp:true, outdoor:'Fuerteventura, ca. 1:00 h'})
  ];
}
function sessions(w){
  if(w === 9) return campSessions().map(s => Object.assign(s, {goal:GOALS.camp}));
  let list = [tuesday(w), thursday(w), longRide(w)].map(s => adapt(s, w));
  if(w === 25) list.push(raceSession());
  if(isSoft(w)) list = list.map(softify);
  const b = bonus(w); if(b) list.push(b);
  return list.map(s => Object.assign(s, {goal:GOALS[goalKey(s, w)] || null}));
}
function setsFor(w){ if(w === 25) return 0; if(w === 24) return '1–2'; if(isSoft(w) || w <= 2 || RECOVERY.has(w) || phaseOf(w).n === 4) return 2; return 3; }
