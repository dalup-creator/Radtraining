/* ================= Speicher und Stand ================= */
const DEFAULT_FTP = 228;
function fillST(s){
  s = Object.assign({v:1, ftp:null, ftpLog:[], done:{}, soft:{}, force:{}, waive:{}, ev:{}, rpe:{}, nov:{}, man:{}, link:{}, skip:{}, xact:{}, cut:{}, dismiss:[]}, s || {});
  ['done', 'soft', 'force', 'waive', 'ev', 'rpe', 'nov', 'man', 'link', 'skip', 'xact', 'cut'].forEach(k => { s[k] = Object.assign({}, s[k] || {}); });
  s.ftpLog = Array.isArray(s.ftpLog) ? s.ftpLog.slice() : []; s.dismiss = Array.isArray(s.dismiss) ? s.dismiss.slice() : [];
  if(!s.ftpLog.length) s.ftpLog = [{date:'2026-11-10', ftp:228, src:'FTP-Test: 20 Min. Ø 240 W'}];
  delete s.savedAt;
  return s;
}
function mergeMap(a, b){ const o = Object.assign({}, a || {}); for(const k in (b || {})){ const x = b[k]; if(x && (!o[k] || (x.t || 0) > (o[k].t || 0))) o[k] = x; } return o; }
function mergeST(a, b){
  const logs = {}; [...(a.ftpLog || []), ...(b.ftpLog || [])].forEach(e => { if(e && e.date) logs[`${e.date}|${e.ftp}`] = e; });
  const pick = (x, y) => !x ? (y || null) : !y ? x : ((y.t || 0) > (x.t || 0) ? y : x);
  return fillST({v:1, ftp:pick(a.ftp, b.ftp),
    ftpLog:Object.values(logs).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0),
    done:mergeMap(a.done, b.done), soft:mergeMap(a.soft, b.soft), force:mergeMap(a.force, b.force), waive:mergeMap(a.waive, b.waive),
    ev:mergeMap(a.ev, b.ev), rpe:mergeMap(a.rpe, b.rpe), nov:mergeMap(a.nov, b.nov), man:mergeMap(a.man, b.man), link:mergeMap(a.link, b.link), skip:mergeMap(a.skip, b.skip), xact:mergeMap(a.xact, b.xact), cut:mergeMap(a.cut, b.cut),
    dismiss:[...new Set([...(a.dismiss || []), ...(b.dismiss || [])])]});
}
let ST = fillST(store.get('st1', null));
let IMP = Object.assign({matched:[], zones:null, weight:null, at:0}, store.get('imp1', {}));
const ftpNow = () => ST.ftp && ST.ftp.v ? ST.ftp.v : DEFAULT_FTP;
const flagVal = (map, k) => (ST[map][k] && ST[map][k].v) || null;
function setFlag(map, k, v){ ST[map][String(k)] = {v, t:Date.now()}; if(map === 'done' && SV.acts.length) indexActs(); persist(); if(map === 'done') haPush(); }
function persist(){ evVer++; store.set('st1', ST); }

const state = {tab:'training', week:1, key:'di', ftp:ftpNow(), weight:IMP.weight || store.get('weight', 95), kraft:'A', banner:''};
const W = p => Math.round(p * state.ftp);
const range = s => s.hi >= 2 ? `über ${W(s.lo)}` : `${W(s.lo)}–${W(s.hi)}`;
const isSoft = w => !!flagVal('soft', String(w));
const isDoneManual = (w, k) => !!flagVal('done', `${w}-${k}`);
const isStrava = (w, k) => !!SV.match[`${w}-${k}`];
const isDone = (w, k) => isDoneManual(w, k);
const isSkipped = (w, k) => !isDone(w, k) && !!flagVal('skip', `${w}-${k}`);
function fmt(sec){ sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`; }
function fmtLen(sec){ const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} h` : `${m} Min.`; }
function fmtStep(sec){ return sec < 60 ? `${sec} s` : (sec % 60 ? fmt(sec) : `${sec/60} Min.`); }
const de1 = x => x.toFixed(1).replace('.', ',');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HR_FALLBACK = [{min:0,max:117},{min:118,max:146},{min:147,max:160},{min:161,max:175},{min:176}];
const hrZones = () => (Array.isArray(SV.zones) && SV.zones.length >= 5) ? SV.zones : (Array.isArray(IMP.zones) && IMP.zones.length >= 5) ? IMP.zones : HR_FALLBACK;
const hrTxt = i => { const z = hrZones()[i]; return z.max && z.max > 0 ? `${z.min}–${z.max}` : `über ${z.min}`; };

/* ================= Stand aus der Claude-Version übernehmen ================= */
function decodeCode(txt){
  let s = String(txt || '').trim();
  const m = s.match(/[#&]import=([A-Za-z0-9_\-+/=]+)/); if(m) s = m[1];
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'); while(s.length % 4) s += '=';
  const json = decodeURIComponent(escape(atob(s)));
  const o = JSON.parse(json);
  if(!o || !o.st) throw new Error('kein Trainingsstand');
  return o;
}
function applyImport(o){
  ST = mergeST(ST, fillST(o.st)); persist();
  IMP = {matched:Array.isArray(o.matched) ? o.matched.map(String) : [], zones:Array.isArray(o.zones) ? o.zones : IMP.zones,
    weight:o.weight > 30 ? o.weight : IMP.weight, at:o.at || Date.now()};
  store.set('imp1', IMP);
  state.ftp = ftpNow(); if(IMP.weight) state.weight = IMP.weight;
}
function importFromHash(){
  if(!/^#import=/.test(location.hash)) return;
  try{ applyImport(decodeCode(location.hash)); state.banner = 'Trainingsstand aus der Claude-Version übernommen.'; }
  catch(e){ state.banner = 'Der Stand aus dem Link konnte nicht gelesen werden (' + e.message + ').'; }
  try{ history.replaceState(null, '', location.pathname); }catch(e){ location.hash = ''; }
}
function openImport(){
  $('dlg').innerHTML = `<div class="dlg-box"><h3>Stand aus der Claude-Version holen</h3>
    <ol class="check"><li>Im Radklassiker Trainer auf claude.ai „Für Bluetooth-App kopieren“ antippen.</li><li>Hier ins Feld tippen und einfügen.</li></ol>
    <textarea id="impTxt" rows="4" placeholder="Link oder Code hier einfügen"></textarea>
    <div id="impMsg" class="muted small"></div>
    <div class="dlg-btns"><button class="ghostbtn" id="impNo">Abbrechen</button><button class="bigbtn" id="impGo">Übernehmen</button></div></div>`;
  $('dlg').hidden = false;
  $('impNo').onclick = () => { $('dlg').hidden = true; };
  $('impGo').onclick = () => {
    try{ applyImport(decodeCode($('impTxt').value)); $('dlg').hidden = true; state.banner = 'Trainingsstand übernommen.'; if(SV.acts.length) indexActs(); goToday(); render(); }
    catch(e){ $('impMsg').textContent = 'Das ließ sich nicht lesen: ' + e.message; }
  };
}

/* ================= Kopf, Sensoren, Navigation ================= */
function currentSession(){ const l = sessions(state.week); return l.find(s => s.key === state.key) || l[0]; }
/* Donnerstag weder erledigt noch bewusst ausgelassen? */
function missedThu(w){ const s = sessions(w).find(x => x.key === 'do'); return !!s && !s.camp && !isDone(w, 'do') && !isSkipped(w, 'do') && !isDone(w, 'lang'); }
/* Tageshinweis: nur auf der heutigen Woche im Training, richtet sich nach den Haken */
function dayBanner(){
  const now = new Date(), w = weekOfDate(now), dow = now.getDay();
  if(state.tab !== 'training' || w !== state.week || w < 1 || w > WEEKS || w === 9 || sameDay(now, RACE)) return '';
  if(w === 25) return dow === 5 ? 'Morgen ist Renntag. Heute frei.' : dow === 0 ? 'Das Rennen ist geschafft. Heute frei oder ganz locker ausrollen.' : '';
  const lang = isDone(w, 'lang');
  if(dow === 5 && missedThu(w)) return 'Donnerstag ausgefallen? Heute nachholen und die lange Ausfahrt auf Samstag oder Sonntag legen. Nach einem Infekt lieber auslassen.';
  if(dow === 6){
    if(!lang) return 'Die lange Ausfahrt ist noch offen: heute oder morgen. Bei Tennis heute passt morgen besser.';
    return sessions(w).some(x => x.bonus) ? 'Heute Tennis, frei oder die freiwillige Bonus-Einheit, wenn die Beine frisch sind.' : 'Heute Tennis oder frei. Die lange Ausfahrt ist für diese Woche schon erledigt.';
  }
  if(dow === 0) return lang ? 'Die lange Ausfahrt ist für diese Woche schon erledigt. Heute frei.' : 'Heute die lange Ausfahrt, falls du sie Freitag oder Samstag nicht gefahren bist.';
  if(dow === 1 || dow === 3){ const nx = sessions(w).find(x => x.key === (dow === 1 ? 'di' : 'do')); return nx ? `Heute ist Ruhetag. Morgen: ${nx.title}.` : ''; }
  return '';
}
function goToday(){
  const now = new Date(), w = weekOfDate(now), dow = now.getDay();
  if(w < 1){ state.week = 1; state.key = 'di'; return; }
  if(w > WEEKS){ state.week = WEEKS; state.key = 'rennen'; state.banner = 'Der Radklassiker ist vorbei. Glückwunsch zur langen Runde!'; return; }
  state.week = w;
  if(sameDay(now, RACE)){ state.key = 'rennen'; state.banner = 'Heute ist Renntag: Eschborn–Frankfurt. Ruhig anfangen, früh essen und trinken. Viel Erfolg!'; return; }
  if(w === 25 && dow === 5){ state.key = 'lang'; return; }
  const map = {2:'di', 4:'do', 5:'lang', 0:'lang'};
  if(dow === 5 && missedThu(w)){ state.key = 'do'; return; }
  if(map[dow]){ state.key = map[dow]; return; }
  const next = {1:'di', 3:'do', 6:'lang'}[dow];
  state.key = next;
  if(dow === 6 && isDone(w, 'lang') && sessions(w).some(x => x.bonus)) state.key = 'extra';
}
const BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>';
const ICO = {
  pm:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2L4 13.5h6.5L9.5 22 20 9.5h-6.5z"/></svg>',
  hr:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.5h2c.7-1.3 2.2-2.5 4.3-2.5 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>'
};
function sensorChip(s){
  const on = s.status === 'on';
  const v = s.key === 'pm' ? (on && LIVE.pw3 != null ? `${LIVE.pw3}<small>W</small>` : '') : (on && LIVE.hr != null ? `${LIVE.hr}<small>bpm</small>` : '');
  const sub = on ? s.text : s.status === 'off' ? (s.key === 'pm' ? 'Assioma' : 'Gurt oder Polar-Uhr') : s.text;
  const right = on ? `<span class="rv num">${v || '<small>–</small>'}</span>` : s.status === 'busy' ? '' : `<span class="act">Verbinden</span>`;
  const bg = s.key === 'pm' ? 'background:var(--accent)' : 'background:var(--bad)';
  return `<button class="row sens ${s.status}" data-sens="${s.key}"><span class="ico" style="${bg}">${ICO[s.key]}</span><span class="rt"><b>${s.label}</b><span><i class="dotst"></i>${esc(sub)}</span></span>${right}</button>`;
}
function timerSens(){
  if(!HAS_BT) return '';
  return ['pm', 'hr'].map(k => { const s = SENS[k], on = s.status === 'on';
    const v = on ? (k === 'pm' ? (LIVE.pw3 != null ? LIVE.pw3 + ' W' : '–') : (LIVE.hr ? LIVE.hr + ' bpm' : '–')) : '';
    return `<button class="tpill ${k} ${s.status}" data-sens="${k}">${ICO[k]}${on ? `<span class="num">${v}</span>` : s.status === 'busy' ? '<span>verbinde …</span>' : `<span class="act">${s.label} verbinden</span>`}</button>`; }).join('');
}
function renderSensors(){
  const html = HAS_BT ? sensorChip(SENS.pm) + sensorChip(SENS.hr) : '<div class="sens-off"><b>Bluetooth ist in diesem Browser nicht verfügbar.</b> Auf iPhone und iPad die Seite in Bluefy öffnen.</div>';
  document.querySelectorAll('.sensbar').forEach(el => { el.innerHTML = el.id === 'sensTimer' ? timerSens() : html; });
  document.querySelectorAll('[data-sens]').forEach(b => b.onclick = () => SENS[b.dataset.sens].toggle());
}
function renderHeader(){
  const w = state.week, ph = phaseOf(w);
  $('hWeek').textContent = `Woche ${w}`;
  const tags = [];
  if(RECOVERY.has(w)) tags.push('<span class="tag">Entlastung</span>');
  if(TESTS.has(w)) tags.push(testWaiver(w) ? '<span class="tag">Test entfällt</span>' : '<span class="tag">FTP-Test</span>');
  if(HOLIDAY[w]) tags.push(`<span class="tag">${HOLIDAY[w]}</span>`);
  if(isSoft(w)) tags.push('<span class="tag warn">Wiedereinstieg</span>');
  $('hMeta').innerHTML = `<span><i class="dot" style="background:${ph.color}"></i>${ph.name} · von ${WEEKS} · <span class="num">${fmtD(weekStart(w))}–${fmtD(addDays(weekStart(w), 6))}</span></span>${tags.join('')}`;
  const days = Math.ceil((RACE - today()) / DAY);
  $('countdown').innerHTML = days > 0 ? `${days}<small>Tage</small>` : days === 0 ? 'Heute' : 'Vorbei';
  $('ftpIn').value = state.ftp;
  $('prevW').disabled = w <= 1; $('nextW').disabled = w >= WEEKS;
  const b = $('banner'); const bt = state.banner || dayBanner(); b.hidden = !bt; b.textContent = bt;
  const frac = Math.max(0, Math.min(1, (Date.now() - START.getTime()) / (RACE.getTime() - START.getTime())));
  const rd = $('road'), dn = $('roadDone'), rider = $('rider');
  if(rd && rider && rd.getTotalLength){ const L = rd.getTotalLength(), pt = rd.getPointAtLength(L * frac);
    rider.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`); dn.setAttribute('stroke-dasharray', `${(L * frac).toFixed(1)} ${L}`); }
  $('seasonTxt').textContent = `Saison zu ${Math.round(frac * 100)} % geschafft`;
  $('ptFill').style.width = (frac * 100).toFixed(1) + '%'; $('ptDot').style.left = (frac * 100).toFixed(1) + '%';
  $('ptNow').textContent = `Woche ${Math.max(1, Math.min(WEEKS, weekOfDate(today())))} von ${WEEKS}`;
  $('impLine').innerHTML = svLine() + haLine();
  $('hints').innerHTML = svHints().map(h => `<div class="banner"><span style="flex:1">${h.txt}</span><button class="linkbtn" data-hint="${h.id}:yes">${h.yes}</button>${h.no ? `<button class="linkbtn" style="color:var(--l2)" data-hint="${h.id}:no">${h.no}</button>` : ''}</div>`).join('');
  bindSv();
  document.querySelectorAll('nav.tabs button').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === state.tab));
  renderSensors();
}

/* ================= Training ================= */
function chartSVG(steps, cursorSec){
  const tot = total(steps);
  if(!tot) return '';
  const Wd = 1000, H = 200, top = 12, bot = 26;
  const maxP = Math.max(1.3, ...steps.map(s => Math.min(s.hi, 1.9))) + .05;
  const y = p => top + (H - top - bot) * (1 - Math.min(p, maxP) / maxP);
  let x = 0, out = '';
  [0.5, 1.5].forEach(p => { if(p < maxP) out += `<line class="grid" x1="0" x2="${Wd}" y1="${y(p)}" y2="${y(p)}"/>`; });
  out += `<line class="ftp" x1="0" x2="${Wd}" y1="${y(1)}" y2="${y(1)}"/><text x="${Wd-4}" y="${y(1)-6}" text-anchor="end">FTP ${state.ftp} W</text>`;
  steps.forEach(s => {
    const w = s.d / tot * Wd, hp = Math.min(s.hi, 1.9);
    out += `<rect x="${x.toFixed(2)}" y="${y(hp).toFixed(2)}" width="${Math.max(w - .6, .6).toFixed(2)}" height="${(H - bot - y(hp)).toFixed(2)}" rx="1.5" style="fill:${zc(stepZone(s))}"/>`;
    x += w;
  });
  const mins = tot / 60, stepM = mins > 100 ? 20 : 10;
  for(let m = 0; m <= mins + .01; m += stepM){ const tx = m * 60 / tot * Wd; out += `<text x="${Math.min(Math.max(tx, 12), Wd - 14)}" y="${H - 6}" text-anchor="middle">${m}′</text>`; }
  if(cursorSec != null){
    out += `<polyline id="traceHr" class="trace hr" points=""/><text class="hrlab" id="hrLab" x="6" y="${top + 12}"></text>`;
    out += `<polyline id="trace" class="trace" points=""/>`;
    out += `<line class="cursor" id="cursor" x1="${cursorSec/tot*Wd}" x2="${cursorSec/tot*Wd}" y1="0" y2="${H-bot}"/>`;
  }
  return `<svg viewBox="0 0 ${Wd} ${H}" preserveAspectRatio="none" role="img" aria-label="Intensitätsprofil der Einheit" data-maxp="${maxP}" data-tot="${tot}">${out}</svg>`;
}
function displayRows(steps){
  const rows = []; let lastG = null;
  steps.forEach(s => {
    if(s.grp){
      if(s.grp === lastG){ const r = rows[rows.length - 1]; r.d += s.d; r.parts.push(s); return; }
      lastG = s.grp; rows.push({grp:true, label:s.grp, d:s.d, parts:[s]}); return;
    }
    lastG = null; rows.push(Object.assign({}, s));
  });
  return rows;
}
function adaptLine(s, w){
  if(!s.fam || w < ADAPT_FROM) return '';
  const parts = [];
  if(s.variant) parts.push(`<span class="pill">Variante ${s.vidx + 1}/${VARIANTS[s.fam].length}: ${s.variant.name}</span>`);
  if(s.lvl) parts.push(`<span class="pill ${s.lvl > 0 ? 'up' : 'down'}">${s.lvl > 0 ? '+' : '−'}${Math.abs(s.lvl)} angepasst</span>`);
  return parts.length ? `<div class="adapt">${parts.join('')}</div>` : '';
}
function goalCard(s){
  const g = s.goal; if(!g) return '';
  return `<div class="card"><h3>Ziel und Wirkung</h3><div class="goal">
    <div><h4>Ziel der Einheit</h4><p>${g.z}</p></div><div><h4>Was sich anpasst</h4><p>${g.a}</p></div>${g.t ? `<p class="when">${g.t}</p>` : ''}</div></div>`;
}
function longCard(s, w){
  if(s.key !== 'lang' || s.rest || s.camp || s.soft) return '';
  const blocked = RECOVERY.has(w) || phaseOf(w).n === 5, std = longExtra(w), one = manOf(w, 'lang');
  if(blocked) return `<div class="card"><h3>Länge indoor</h3><p class="muted" style="margin:0">In ${RECOVERY.has(w) ? 'Entlastungswochen' : 'den letzten zwei Wochen vor dem Rennen'} bleibt die lange Ausfahrt bewusst kurz.</p></div>`;
  return `<div class="card"><h3>Länge indoor</h3>
    <div class="manrow"><span>Standard für alle langen Ausfahrten:</span><button data-long="-15">−15</button><b class="num">${std > 0 ? '+' : ''}${std} Min.</b><button data-long="15">+15</button></div>
    <div class="manrow"><span>Nur diese Woche zusätzlich:</span><button data-longone="-15">−15</button><b class="num">${one > 0 ? '+' : ''}${one} Min.</b><button data-longone="15">+15</button></div>
    <p class="muted small" style="margin:8px 0 0">Länger locker fahren ist in Ordnung. Bleib dabei in der Grundlage (${W(.56)}–${W(.75)} W) und achte darauf, dass der Dienstag danach nicht leidet.</p></div>`;
}
function lvlCard(s, w){
  if(!s.fam || w < ADAPT_FROM) return '';
  const src = levelSources(s.fam, w, s.key).slice(-3), what = LVLTXT[s.fam] || 'eine Stufe';
  let txt = s.lvl ? `${Math.abs(s.lvl) === 1 ? 'Eine Stufe' : 'Zwei Stufen'} ${s.lvl > 0 ? 'mehr' : 'weniger'} als im Grundplan (eine Stufe = ${what}).` : 'Noch keine Anpassung: Die Einheit läuft wie im Grundplan.';
  if(src.length) txt += ' Grundlage: ' + src.map(x => `${FAMNAME[x.ev.fam]} Woche ${x.w} → ${x.d.verdict.toLowerCase()} (${x.d.delta > 0 ? '+1' : '−1'})`).join(', ') + '.';
  const vl = s.variant ? VARIANTS[s.fam].map(v => { const st = variantStats(v.id), off = !!flagVal('nov', v.id);
    return `<li><b>${v.name}</b>${v.id === s.variant.id ? ' · heute' : ''} <span class="muted small">${st.n ? `${st.n}× ausgewertet` : 'noch nicht gefahren'}</span>
      <button class="linkbtn small" data-nov="${v.id}">${off ? 'wieder einplanen' : 'seltener'}</button></li>`; }).join('') : '';
  const locked = !!(ST.ev[`${w}-${s.key}`] && ST.ev[`${w}-${s.key}`].v), man = s.man || 0;
  return `<div class="card"><h3>Anpassung und Varianten</h3><p style="margin:0 0 10px">${txt}</p>
    <div class="manrow"><span>Heute selbst anpassen:</span><button data-man="-1" ${locked ? 'disabled' : ''} aria-label="eine Stufe weniger">−</button><b class="num">${man > 0 ? '+' : man < 0 ? '−' : '±'}${Math.abs(man)}</b><button data-man="1" ${locked ? 'disabled' : ''} aria-label="eine Stufe mehr">+</button>
    <span class="muted small">${locked ? 'Schon ausgewertet.' : `eine Stufe = ${what}`}</span></div>
    ${vl ? `<ul class="vlist">${vl}</ul>` : ''}</div>`;
}
function renderTraining(){
  const w = state.week, list = sessions(w), s = currentSession();
  state.key = s.key;
  const dayShort = {di:'Di', do:'Do', lang:w === 25 ? 'Fr' : 'Fr–So', rennen:'Sa', extra:'Sa'};
  const dayName = {di:'Dienstag', do:'Donnerstag', lang:w === 25 ? 'Freitag' : 'Freitag, Samstag oder Sonntag', rennen:'Samstag', extra:'Samstag · freiwillig'};
  const chips = list.map(x => `<button class="chip${x.bonus ? ' opt' : ''}" data-key="${x.key}" aria-pressed="${x.key === s.key}">
      <small>${dayShort[x.key]} ${fmtD(sessDate(w, x.key))}${isDone(w, x.key) ? ' · ✓' : isSkipped(w, x.key) ? ' · ausgelassen' : ''}</small>${x.title.replace('Bonus · ', 'Bonus ')}</button>`).join('');
  const doneTxt = isDone(w, s.key) ? ` · <span class="done">${isStrava(w, s.key) ? '✓ in Strava' : '✓ erledigt'}</span>` : isSkipped(w, s.key) ? ' · <span style="color:var(--th)">bewusst ausgelassen</span>' : '';
  const head = `<div class="eyebrow">${dayName[s.key]} · ${fmtDL(sessDate(w, s.key))}${doneTxt}</div><div><h2>${s.title}</h2><div class="sub">${s.summary}</div></div>${adaptLine(s, w)}`;
  let html = `<div class="chips">${chips}</div>`;
  if(s.bonus) html += `<div class="hint warnline"><b>Freiwillig.</b> Nur wenn du dich frisch fühlst: am besten am Samstag nach der langen Ausfahrt, nie am Tag vor Dienstag oder Donnerstag. Kein Krafttraining danach.</div>`;
  if(s.race){ html += `<div class="hero">${head}<p style="margin:0">Feldberg ${W(.85)}–${W(.90)} W, Mammolshain ${W(.90)}–${W(1.0)} W. Ab Minute 20 essen, 60–90 g Kohlenhydrate pro Stunde.</p><button class="bigbtn" id="toRace">Pacing und Checkliste</button></div>`;
    $('view').innerHTML = html; bindTraining(); return; }
  if(s.camp){ html += `<div class="hero">${head}<p style="margin:0" class="muted">Vom 3. bis 8. Januar auf Fuerteventura. Den FTP-Test holst du am Dienstag, 12. Januar nach.</p><button class="bigbtn" id="toCamp">Trainingslager öffnen</button></div>`;
    $('view').innerHTML = html; bindTraining(); return; }
  if(s.rest){ html += `<div class="hero">${head}</div>`; $('view').innerHTML = html; bindTraining(); return; }
  const zt = {}; s.steps.forEach(x => { const z = stepZone(x); zt[z.k] = (zt[z.k] || 0) + x.d; });
  const dist = ZONES.filter(z => zt[z.k]).map(z => `<span style="flex:${zt[z.k]};background:${zc(z)}"></span>`).join('');
  const legend = ZONES.filter(z => zt[z.k]).map(z => `<span><i style="background:${zc(z)}"></i>${z.name} ${fmtLen(zt[z.k])}</span>`).join('');
  const work = s.steps.filter(x => x.lo >= .76).reduce((a, x) => a + x.d, 0);
  const hz = ZONES.filter(z => zt[z.k] && z.k !== 'z1').sort((a, b) => (b.k !== 'z2') - (a.k !== 'z2') || zt[b.k] - zt[a.k])[0] || ZONES[1];
  const tss = Math.round(s.steps.reduce((a, x) => { const p = (x.lo + Math.min(x.hi, 1.6)) / 2; return a + x.d * p * p; }, 0) / 36);
  const rows = displayRows(s.steps).map(r => {
    if(r.grp){ const hard = r.parts.reduce((m, p) => p.hi > m.hi ? p : m, r.parts[0]), easy = r.parts.reduce((m, p) => p.lo < m.lo ? p : m, r.parts[0]);
      return `<div class="row steprow"><span class="zb" style="background:${zc(stepZone(hard))}"></span><span class="rt"><b>${r.label}</b><span>hart ${range(hard)} W · ruhig ${range(easy)} W</span></span><span class="rd num">${fmtStep(r.d)}</span></div>`; }
    return `<div class="row steprow"><span class="zb" style="background:${zc(stepZone(r))}"></span><span class="rt"><b>${r.label}</b><span>${r.note}</span></span><span class="rv num">${range(r)}<small>W</small></span><span class="rd num">${fmtStep(r.d)}</span></div>`;
  }).join('');
  const sets = setsFor(w);
  const softOn = isSoft(w);
  const kraft = s.strength && sets ? `<button class="row plain" id="toKraft"><span class="rt"><b>Danach: ${STRENGTH[s.strength].title.replace(' · ', ', ')}</b><span>${kraftStrava(w, s.strength) ? 'in Strava: ' + esc(kraftStrava(w, s.strength).name) : `${sets} Sätze, 15–20 Min.`}</span></span><span class="${kraftDone(w, s.strength) ? 'done' : 'chev'}">${kraftDone(w, s.strength) ? '✓' : '›'}</span></button>` : '';
  const outdoor = s.outdoor ? `<div class="card"><h3>Draußen: ${s.outdoor}</h3>
      <div class="kv num"><span><b>${W(.56)}–${W(.75)} W</b>Grundlage</span><span><b>${hrTxt(1)}</b>Puls</span>${s.climb ? `<span><b>${W(.85)}–${W(.90)} W</b>Feldberg</span>` : `<span><b>max. ${W(.88)} W</b>am Berg</span>`}<span><b>60–90 g</b>KH pro Stunde</span></div>
      <p class="muted small" style="margin:0">Bei Mistwetter die Indoor-Version mit dem Timer fahren.</p></div>` : '';
  const waivedHint = s.waived ? `<div class="hint">Kein Test nötig: „${esc(s.waived.name)}“ am ${fmtD(isoToDate(s.waived.date))} mit 20 Min. Ø ${s.waived.p20} W zeigt deine FTP schon. <button class="linkbtn" id="forceTest">Trotzdem testen</button></div>` : '';
  const playIco = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>';
  html += `<div class="tgrid">
    <div class="hero" style="--hz:${zc(hz)}">${head}
      <div class="chart">${chartSVG(s.steps)}</div>
      <div class="dist">${dist}</div><div class="legend">${legend}</div>
      ${fuelSummary(s.steps) ? `<div class="fuelsum"><span class="lamp mini">${BULB}</span>Verpflegung: ${fuelSummary(s.steps)}. Die Lampe im Timer erinnert dich.</div>` : ''}
      <div class="hstats"><div><small>Dauer</small><b class="num">${fmtLen(total(s.steps))}</b></div><div><small>Ab Tempo</small><b class="num">${fmtLen(work)}</b></div><div><small>Belastung</small><b class="num">${tss}</b></div></div>
      ${isSkipped(w, s.key) ? `<div class="hint skipnote"><b>Bewusst ausgelassen.</b> Die Einheit zählt nicht als verpasst und wird nicht nachgeholt. <button class="linkbtn" id="skipBtn">Doch fahren</button></div>`
        : `${isDone(w, s.key) ? '' : '<div class="watchhint"><span class="wi">⌚</span><span><b>Polar-Uhr starten nicht vergessen</b>Erst auf der Uhr „Radfahren drinnen“ starten, dann hier Training starten.</span></div>'}<button class="bigbtn" id="startBtn">${playIco}${s.key === 'lang' ? 'Indoor-Version starten' : 'Training starten'}</button>
           <button class="ghostbtn hrbtn" id="startHrBtn">Training ohne Wattmeter (nach Puls)</button>${isDone(w, s.key) ? '' : '<button class="ghostbtn skipbtn" id="skipBtn">Einheit bewusst auslassen</button>'}`}
      ${waivedHint}
    </div>
    <div class="col">
      <div class="group">
        <button class="row plain" id="doneBtn"><span class="rt"><b>${isDone(w, s.key) ? 'Erledigt' : 'Als erledigt markieren'}</b>${isDone(w, s.key) ? '<span>Antippen nimmt den Haken zurück</span>' : ''}</span><span class="${isDone(w, s.key) ? 'done' : 'chev'}">${isDone(w, s.key) ? '✓' : '○'}</span></button>
        ${isDone(w, s.key) ? (flagVal('cut', `${w}-${s.key}`) ? `<button class="row plain" id="cutBtn"><span class="rt"><b style="color:var(--th)">Vorzeitig beendet</b><span>${cutTxt(flagVal('cut', `${w}-${s.key}`))} · ändern</span></span><span class="chev">›</span></button>` : '<button class="row plain" id="cutBtn"><span class="rt"><b>Vorzeitig abgebrochen?</b><span>Grund angeben, damit Auswertung und Plan stimmen</span></span><span class="chev">›</span></button>') : ''}
        ${rideRow(w, s.key)}
        ${svTok() && SV.acts.length ? (() => { const a = stravaMatch(w, s.key), none = ST.link[`${w}-${s.key}`] && ST.link[`${w}-${s.key}`].v === 'none';
          if(a) return `<button class="row plain" id="pickRide"><span class="rt"><b>Strava: ${esc(a.name)}</b><span>${fmtDL(actDate(a))} · ${fmtLen(a.summary.moving_time)} · andere Fahrt wählen</span></span><span class="chev">›</span></button>`;
          if(isDone(w, s.key)) return `<button class="row plain" id="pickRide"><span class="rt"><b>${none ? 'Ohne Strava-Fahrt' : 'Noch keine Fahrt in Strava'}</b><span>Fahrt zuordnen</span></span><span class="chev">›</span></button>`;
          return weekRides(w).length ? `<button class="row plain" id="pickRide"><span class="rt"><b>Strava-Fahrt zuordnen</b><span>Schon gefahren? Fahrt wählen und abhaken</span></span><span class="chev">›</span></button>` : ''; })() : ''}
        ${isDone(w, s.key) || stravaMatch(w, s.key) || (ST.ev[`${w}-${s.key}`] && ST.ev[`${w}-${s.key}`].v) ? `<button class="row plain" id="resetBtn"><span class="rt"><b style="color:var(--th)">${T.resetAsk === `${w}-${s.key}` ? 'Wirklich zurücksetzen? Nochmal antippen' : 'Einheit zurücksetzen'}</b><span>Abgebrochen? Haken, Strava-Zuordnung und Auswertung löschen und später neu fahren</span></span><span class="chev">↺</span></button>` : ''}
        <button class="row plain" id="softBtn"><span class="rt"><b style="${softOn ? 'color:var(--th)' : ''}">${softOn ? 'Wiedereinstieg ist an' : 'Krank gewesen? Woche sanft fahren'}</b></span><span class="chev">${softOn ? 'aus' : '›'}</span></button>
        ${kraft}
      </div>
      <div><div class="ghead"><h3>Ablauf</h3><span class="muted num">${displayRows(s.steps).length} Abschnitte</span></div><div class="group">${rows}</div></div>
    </div>
  </div>
  ${weekLine(w)}${stravaCard(w, s)}${outdoor}${goalCard(s)}${lvlCard(s, w)}${longCard(s, w)}`;
  $('view').innerHTML = html; bindTraining();
}
function bindTraining(){
  const on = (id, fn) => { const x = $(id); if(x) x.onclick = fn; };
  document.querySelectorAll('.chip').forEach(c => c.onclick = () => { state.key = c.dataset.key; state.banner = ''; render(); });
  on('startBtn', () => openTimer(false));
  on('startHrBtn', () => openTimer(true));
  on('resetBtn', () => { const id = `${state.week}-${state.key}`;
    if(T.resetAsk !== id){ T.resetAsk = id; render(); setTimeout(() => { if(T.resetAsk === id){ T.resetAsk = null; if(state.tab === 'training') render(); } }, 4000); return; }
    T.resetAsk = null; resetSession(state.week, state.key); render(); });
  on('skipBtn', () => { const id = `${state.week}-${state.key}`; setFlag('skip', id, !flagVal('skip', id)); render(); });
  on('doneBtn', () => { const nv = !isDoneManual(state.week, state.key); setFlag('done', `${state.week}-${state.key}`, nv); render(); if(nv && svTok() && rideFor(state.week, state.key)) stravaLoad(); else if(SV.acts.length) evalScan(); });
  bindRide();
  on('cutBtn', () => openCut(state.week, state.key, null, false));
  on('pickRide', () => openRidePicker(state.week, state.key));
  on('softBtn', () => { setFlag('soft', state.week, !isSoft(state.week)); render(); });
  on('forceTest', () => { setFlag('force', state.week, true); render(); });
  on('toKraft', () => { state.kraft = currentSession().strength; state.tab = 'kraft'; render(); });
  on('toCamp', () => { state.tab = 'camp'; render(); });
  on('toRace', () => { state.tab = 'rennen'; render(); });
  document.querySelectorAll('[data-nov]').forEach(b => b.onclick = () => { setFlag('nov', b.dataset.nov, !flagVal('nov', b.dataset.nov)); render(); });
  document.querySelectorAll('[data-man]').forEach(b => b.onclick = () => { setFlag('man', `${state.week}-${state.key}`, clamp3(manOf(state.week, state.key) + +b.dataset.man)); render(); });
  document.querySelectorAll('[data-long]').forEach(b => b.onclick = () => { const cw = Math.max(1, weekOfDate(today())), v = Math.max(-30, Math.min(120, longExtra(99) + +b.dataset.long)); setFlag('man', 'long', {min:v, from:cw}); render(); });
  document.querySelectorAll('[data-longone]').forEach(b => b.onclick = () => { setFlag('man', `${state.week}-lang`, Math.max(-30, Math.min(120, manOf(state.week, 'lang') + +b.dataset.longone))); render(); });
}

function render(){
  renderHeader();
  ({training:renderTraining, bilanz:renderBilanz, kraft:renderKraft, plan:renderPlan, zonen:renderZonen, camp:renderCamp, rennen:renderRennen})[state.tab]();
}
function setFtp(v, src){
  v = Math.round(+v);
  if(!(v >= 60 && v <= 500)){ $('ftpIn').value = state.ftp; return; }
  if(v === state.ftp && !src) return;
  state.ftp = v; ST.ftp = {v, t:Date.now()};
  if(src){ const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    ST.ftpLog = ST.ftpLog.filter(e => e.date !== iso); ST.ftpLog.push({date:iso, ftp:v, src}); }
  persist(); render();
}

/* ================= Verpflegung: Lampe für Essen und Trinken =================
   Wie im Rennen: ab Minute 10 alle 15 Min. trinken, bei Einheiten ab 75 Min. ab Minute 20 alle 25 Min. essen
   (je 20–30 g Kohlenhydrate, also 50–70 g pro Stunde), vor langen harten Blöcken noch einmal trinken bzw. ein Gel.
   Erinnerungen liegen in Pausen und ruhigen Abschnitten, trinken notfalls auch in gleichmäßigen Blöcken, nie in kurzen harten Intervallen. */
function fuelPlan(steps){
  const starts = []; let tot = 0; steps.forEach(x => { starts.push(tot); tot += x.d; });
  if(tot < 20 * 60) return [];
  const easy = i => steps[i].hi <= .76 && steps[i].lo < .7;
  const steady = i => !steps[i].grp && steps[i].d >= 180 && steps[i].hi <= .95;
  const cdS = (() => { let i = steps.length; while(i > 0 && /^Ausfahren/.test(steps[i - 1].label)) i--; return i < steps.length ? starts[i] + 120 : tot - 240; })();
  function place(t, allowSteady){
    let best = null;
    for(let i = 0; i < steps.length; i++){
      if(!(easy(i) || (allowSteady && steady(i)))) continue;
      const a = starts[i] + 20, b = Math.min(starts[i] + steps[i].d - 30, cdS);
      if(b < a) continue;
      const c = Math.min(Math.max(t, a), b);
      if(c < t - 420 || c > t + 600) continue;
      if(best === null || Math.abs(c - t) < Math.abs(best - t)) best = c;
    }
    return best;
  }
  const stepAt = t => { let i = 0; while(i < starts.length - 1 && t >= starts[i + 1]) i++; return i; };
  const long = tot >= 90 * 60, ev = [], near = (t, d) => ev.some(e => Math.abs(e.at - t) < d);
  if(long) for(let t = 1200; t < cdS; t += 1500){ const p = place(t, false); if(p !== null) ev.push({at:p, k:'eat'}); }
  if(long){ const i = steps.findIndex((x, j) => j > 0 && !x.grp && x.lo >= .85 && x.d >= 1200);
    if(i > 0){ const p = starts[i] - 75; if(p > 120 && easy(stepAt(p))){ for(let j = ev.length - 1; j >= 0; j--) if(Math.abs(ev[j].at - p) < 600) ev.splice(j, 1); ev.push({at:p, k:'gel', pre:steps[i].label}); } } }
  for(let t = 600, guard = 0; t < cdS && guard < 60; guard++){
    const hit = ev.filter(e => e.at <= t + 300 && e.at > t - 900).sort((a, b) => b.at - a.at)[0];
    if(hit){ t = hit.at + 900; continue; }
    let p = place(t, false); if(p === null) p = place(t, true);
    if(p === null){ t += 300; continue; }
    ev.push({at:p, k:'drink'}); t = p + 900;
  }
  ev.sort((a, b) => a.at - b.at);
  const out = [];
  for(const e of ev){ const l = out[out.length - 1];
    if(l && e.at - l.at < 240){ l.ks.add(e.k); if(e.pre){ l.pre = e.pre; l.at = Math.max(l.at, e.at); } continue; }
    out.push({at:e.at, ks:new Set([e.k]), pre:e.pre || ''}); }
  return out.map(e => {
    const eat = e.ks.has('eat') || e.ks.has('gel');
    const t = e.ks.has('gel') ? `Vor „${e.pre}“: Gel und trinken` : e.pre ? `Vor „${e.pre}“: noch trinken` : eat ? 'Essen und trinken' : 'Trinken';
    const d = e.ks.has('gel') ? 'Jetzt, nicht erst im Anstieg. Dazu ein paar Schlucke.' : eat ? '20–30 g Kohlenhydrate: ½ Riegel, ein Gel oder eine Banane, dazu ein paar Schlucke.' : 'Ein paar kräftige Schlucke, etwa 150–200 ml.';
    return {at:Math.round(e.at), eat, t, d};
  });
}
function fuelSummary(steps){ const f = fuelPlan(steps); if(!f.length) return ''; const e = f.filter(x => x.eat).length, d = f.length - e;
  return [d ? `${d}× trinken` : '', e ? `${e}× essen und trinken` : ''].filter(Boolean).join(', '); }
function updateFuel(e){
  const f = T.fuel || [], ack = T.fuelAck;
  const on = f.find(x => e >= x.at && e < x.at + 120 && !ack.has(x.at));
  const box = $('tFuel');
  if(on){
    box.className = 't-fuel on ' + (on.eat ? 'eat' : 'drink');
    $('tFuelT').textContent = on.t; $('tFuelS').textContent = on.d; $('tFuelOk').hidden = false;
    if(T.fuelLit !== on.at && T.running){ T.fuelLit = on.at; beep(523, .18); setTimeout(() => beep(784, .25), 220); }
  } else {
    const nx = f.find(x => x.at > e && !ack.has(x.at));
    box.className = 't-fuel';
    $('tFuelT').textContent = nx ? `${nx.eat ? 'Essen' : 'Trinken'} in ${fmt(nx.at - e)}` : f.length ? 'Verpflegung für heute erledigt' : 'Kurze Einheit: Wasser griffbereit';
    $('tFuelS').textContent = nx ? 'Die Lampe geht an, wenn es so weit ist.' : '';
    $('tFuelOk').hidden = true;
  }
}
$('tFuelOk').onclick = () => { const e = elapsed(), on = (T.fuel || []).find(x => e >= x.at && e < x.at + 120); if(on) T.fuelAck.add(on.at); updateTimer(); };

/* ================= Timer mit Live-Werten ================= */
const T = {steps:[], starts:[], total:0, addMin:0, addInt:0, test:false, acc:0, t0:0, running:false, iv:null, lastSec:-1, lastIdx:-1, ctx:null, done:false,
  rec:[], hrRec:[], recSec:-1, stepIdx:-1, stepSum:0, stepN:0, sumP:0, nP:0, sumH:0, nH:0};
function openTimer(hrMode){
  const s = currentSession();
  T.hrMode = hrMode === true; T.hrOff = T.hrMode ? hrOffset() : 0; T.hrIn = 0; T.hrTot = 0; T.hrSecs = [];
  $('timer').classList.toggle('hrmode', T.hrMode);
  T.sess = {w:state.week, key:s.key, title:s.title, fam:s.fam || null, man:s.man || 0, goal:s.goal || null, bonus:!!s.bonus, lang:s.key === 'lang'};
  T.steps = s.steps.map(x => Object.assign({}, x)); T.test = !!s.test; T.addMin = 0; T.addInt = 0; restart();
  T.acc = 0; T.running = false; T.lastSec = -1; T.lastIdx = -1; T.done = false; T.watchAsked = false;
  T.fuelAck = new Set(); T.fuelLit = null; T.fuel = fuelPlan(T.steps);
  T.rec = []; T.hrRec = []; T.recAt = new Map(); T.hrIdx = new Map(); T.recSec = -1; T.stepIdx = -1; T.stepSum = 0; T.stepN = 0; T.sumP = 0; T.nP = 0; T.sumH = 0; T.nH = 0;
  rideStart();
  $('tTitle').textContent = `${s.title} · Woche ${state.week}${T.hrMode ? ' · nach Puls' : ''}`;
  $('tDone').classList.remove('show');
  $('timer').classList.add('open'); document.body.style.overflow = 'hidden';
  $('tMsg').textContent = ''; JUMP.undo = null; JUMP.ask = null; resetJumpBtns();
  syncTimer(); clearInterval(T.iv); T.iv = setInterval(updateTimer, 250);
  keepAwake();
}
function elapsed(){ return Math.min(T.total, (T.acc + (T.running ? Date.now() - T.t0 : 0)) / 1000); }
function idxAt(e){ let i = 0; while(i < T.starts.length - 1 && e >= T.starts[i + 1]) i++; return i; }
function setElapsed(sec){ T.acc = Math.max(0, Math.min(T.total, sec)) * 1000; if(T.running) T.t0 = Date.now(); T.lastIdx = idxAt(sec); updateTimer(); }
function beep(freq, len){ if(!T.ctx) return; try{ const o = T.ctx.createOscillator(), g = T.ctx.createGain(); o.frequency.value = freq; o.connect(g); g.connect(T.ctx.destination);
  g.gain.setValueAtTime(.25, T.ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, T.ctx.currentTime + len); o.start(); o.stop(T.ctx.currentTime + len); }catch(e){} }
function recordSample(e, i){
  const sec = Math.floor(e);
  if(!T.running || sec === T.recSec) return;
  T.recSec = sec;
  const pmOn = SENS.pm.status === 'on' && LIVE.pw3 != null;
  if(i !== T.stepIdx){ T.stepIdx = i; T.stepSum = 0; T.stepN = 0; T.stepCad = 0; T.stepCadN = 0; }
  if(pmOn){ putRec(T.rec, T.recAt, {e:sec, p:LIVE.pw3, c:LIVE.cad || 0, i}, 'p'); T.stepSum += LIVE.pw3; T.stepN++; if(LIVE.cad > 0){ T.stepCad = (T.stepCad || 0) + LIVE.cad; T.stepCadN = (T.stepCadN || 0) + 1; } }
  const hrOn = SENS.hr.status === 'on' && LIVE.hr;
  if(pmOn || hrOn) rideSample(pmOn ? LIVE.pw3 : null, pmOn ? LIVE.cad : null, hrOn ? LIVE.hr : null);
  if(SENS.hr.status === 'on' && LIVE.hr){ putRec(T.hrRec, T.hrIdx, {e:sec, h:LIVE.hr}, 'h');
    if(T.hrMode){ const s = T.steps[i], hs = hrStatus(s, sec - T.starts[i], T.steps[i - 1]); if(hs.t && !hs.grace){ T.hrTot++; if(hs.cls === 'ok') T.hrIn++; T.hrSecs.push({i, h:LIVE.hr, ok:hs.cls === 'ok', e:sec}); } } }
  if(sec % 3 === 0) drawTrace();
}
/* Ein Wert pro Sekunde im Ablauf: Wer zurückspringt und eine Stelle neu fährt, ersetzt die alten Werte dort (keine Doppelungen in Grafik und Auswertung).
   Die eigene Aufzeichnung für Strava (ride.js) läuft davon unabhängig nach Uhrzeit weiter. */
function putRec(arr, at, r, k){
  const j = at.get(r.e);
  if(j != null){ const old = arr[j]; arr[j] = r; if(k === 'p'){ T.sumP += r.p - old.p; } else { T.sumH += r.h - old.h; } return; }
  if(arr.length && arr[arr.length - 1].e > r.e){ arr.push(r); arr.sort((a, b) => a.e - b.e); at.clear(); arr.forEach((x, n) => at.set(x.e, n)); }
  else { at.set(r.e, arr.length); arr.push(r); }
  if(k === 'p'){ T.sumP += r.p; T.nP++; } else { T.sumH += r.h; T.nH++; }
}
function drawTrace(){
  const svg = $('tChart').querySelector('svg'), pl = $('trace'); if(!svg || !pl) return;
  const maxP = +svg.dataset.maxp, tot = +svg.dataset.tot, H = 200, top = 12, bot = 26;
  const pts = T.rec.map(r => `${(r.e / tot * 1000).toFixed(1)},${(top + (H - top - bot) * (1 - Math.min(r.p / state.ftp, maxP) / maxP)).toFixed(1)}`);
  pl.setAttribute('points', pts.join(' '));
  /* Puls als rote Linie: eigene Skala, mindestens 90–180, wächst mit den gemessenen Werten */
  const ph = $('traceHr'); if(!ph) return;
  const hs = T.hrRec.map(r => r.h), lo = Math.min(90, ...hs) - 5, hi = Math.max(180, ...hs) + 5;
  ph.setAttribute('points', T.hrRec.map(r => `${(r.e / tot * 1000).toFixed(1)},${(top + (H - top - bot) * (1 - (r.h - lo) / (hi - lo))).toFixed(1)}`).join(' '));
  const lab = $('hrLab'); if(lab) lab.textContent = T.hrRec.length ? `Puls (${lo}–${hi})` : '';
}
/* Ziel-Trittfrequenz je Abschnitt: aus der Notiz des Plans, sonst ein Standardbereich */
function cadTarget(st){
  const n = st.note || '';
  if(!/darin/.test(n)){
    let m = n.match(/(\d{2,3})\s*[–-]\s*(\d{2,3})\s*U\/min/); if(m) return [+m[1], +m[2]];
    m = n.match(/(\d{2,3})\+\s*U\/min/); if(m) return [+m[1], +m[1] + 15];
  }
  if(st.lo >= 1.4) return null;            // Antritte und Sprints: frei
  if(st.lo >= .76) return [85, 95];         // Tempo, Sweet Spot, Schwelle, VO2max ohne eigene Vorgabe
  return [80, 95];                          // Einfahren, Grundlage, Pausen
}
function cadStatus(st){
  const t = cadTarget(st), c = LIVE.cad;
  if(!t) return {cls:'free', tgt:'frei', txt:'nach Gefühl'};
  const tgt = `${t[0]}–${t[1]}`;
  if(SENS.pm.status !== 'on' || c == null) return {cls:'', tgt, txt:''};
  if(c === 0) return {cls:'', tgt, txt:'kein Tritt'};
  if(c < t[0] - 1) return {cls:'low', tgt, txt:`${t[0] - c} U/min mehr`};
  if(c > t[1] + 1) return {cls:'high', tgt, txt:`${c - t[1]} U/min weniger`};
  return {cls:'ok', tgt, txt:'im Ziel'};
}
/* ================= Training ohne Wattmeter: nach Puls steuern =================
   Grundmodell aus Davids Strava-Fahrten (Stand 3.12.2026, FTP 228 W):
   Einfahren ~45 % FTP → ~97, lange Fahrt ~66 % → 118–133 (mit Drift), Kraftausdauer ~80 % → ~130,
   Sweet Spot ~91 % → 133–146, FTP-Test ~107 % → 150–172. Daraus: Puls ≈ 60 + 90 × (Anteil FTP).
   Die Höhe passt sich laufend an die ausgewerteten Intervalle an (Median der Abweichung, höchstens ±10). */
const HRM = {a:60, b:90};
function hrOffset(){
  const d = [];
  evDecisions().slice(-8).forEach(x => (x.ev.units || []).forEach(u => { if(u.len >= 180 && u.hrA && u.w && x.ev.ftp) d.push(u.hrA - (HRM.a + HRM.b * u.w / x.ev.ftp)); }));
  return d.length >= 3 ? Math.max(-10, Math.min(10, Math.round(median(d)))) : 0;
}
const hrAt = p => Math.round(HRM.a + HRM.b * p + (T.hrOff || 0));
/* Pulsziel eines Abschnitts. null = nach Gefühl (zu kurz oder zu hart, der Puls reagiert zu langsam) */
function hrTarget(st, inStep){
  if(st.d < 180 || st.lo >= 1.06) return null;
  let lo = hrAt(st.lo) - 3, hi = hrAt(Math.min(st.hi, 1.2)) + 3;
  if(st.d >= 1200) hi += Math.min(8, Math.floor((inStep || 0) / 600));   // Drift: auf langen Abschnitten darf der Puls langsam steigen
  return [lo, hi];
}
const FEEL = {z1:'ganz locker, 2 von 10', z2:'locker, Unterhaltung möglich, 3–4 von 10', z3:'zügig, kurze Sätze, 5–6 von 10', ss:'fordernd, aber lange haltbar, 6–7 von 10',
  th:'hart, nur noch einzelne Worte, 8 von 10', vo:'sehr hart, 9 von 10', an:'alles, was geht, 10 von 10'};
function hrStatus(st, inStep, prev){
  const t = hrTarget(st, inStep), h = SENS.hr.status === 'on' ? LIVE.hr : null, feel = FEEL[stepZone(st).k];
  if(!t) return {cls:'', tgt:'Gefühl', txt:`nach Gefühl: ${feel}`, t:null};
  const tgt = `${t[0]}–${t[1]}`;
  if(!h) return {cls:'none', tgt, txt:'Pulsgurt oben verbinden', t};
  const rising = prev && prev.lo < st.lo - .05 && inStep < 90, falling = prev && prev.lo > st.lo + .05 && inStep < 60;
  if(rising && h < t[0]) return {cls:'', tgt, txt:'Puls steigt noch – nach Gefühl treten', t, grace:true};
  if(falling && h > t[1]) return {cls:'', tgt, txt:'Puls sinkt noch – ruhig treten', t, grace:true};
  if(h < t[0]) return {cls:'low', tgt, txt:`etwas mehr Druck (${t[0] - h} Schläge drunter)`, t};
  if(h > t[1]) return {cls:'high', tgt, txt:`etwas rausnehmen (${h - t[1]} Schläge drüber)`, t};
  return {cls:'ok', tgt, txt:'im Ziel', t};
}
function liveStatus(st){
  if(SENS.pm.status !== 'on' || LIVE.pw3 == null) return {cls:'none', txt:''};
  const lo = st.lo * state.ftp, hi = st.hi >= 2 ? Infinity : st.hi * state.ftp, p = LIVE.pw3;
  if(p < lo - 3) return {cls:'low', txt:`${Math.round(lo - p)} W mehr`};
  if(p > hi + 3) return {cls:'high', txt:`${Math.round(p - hi)} W weniger`};
  return {cls:'ok', txt:'im Ziel'};
}
/* --- Widerstandshinweis fürs IC8: Kraft pro Kurbelumdrehung aus Ziel-Watt und Trittfrequenz --- */
function cadOf(st, pv){
  const n = /darin/.test(st.note || '') ? '' : st.note || '', m = n.match(/(\d+)\s*[–-]\s*(\d+)\s*U\/min/);
  if(m) return (+m[1] + +m[2]) / 2;
  const p = n.match(/(\d+)\+\s*U\/min/); if(p) return +p[1] + 5;
  const q = n.match(/(\d+)\s*U\/min/); if(q) return +q[1];
  // ohne Angabe (z. B. kurzer Wiegetritt im selben Block): Frequenz des Abschnitts davor übernehmen
  return pv && pv.grp != null && pv.grp === st.grp ? cadOf(pv) : 90;
}
const midW = st => state.ftp * (st.lo + Math.min(st.hi, 1.9)) / 2;
function resPct(a, b){ const r = (midW(b) / cadOf(b, a)) / (midW(a) / cadOf(a)); return Math.round((r - 1) * 20) * 5; }
function resTxt(pct){ return Math.abs(pct) < 5 ? 'Widerstand gleich lassen' : `Widerstand ${pct > 0 ? '+' : '−'}${Math.abs(pct)} %`; }
function resExample(pct){ if(Math.abs(pct) < 5) return ''; const to = Math.max(1, Math.min(100, Math.round(40 * (1 + pct / 100)))); return `z. B. Stufe 40 → ${to}, dann nach den Ist-Watt feinjustieren`; }
function drawCue(st, pv, nx, remain){
  $('tCueDo').innerHTML = `<small>So fahren</small>${esc(st.note || 'gleichmäßig')}`;
  const r = $('tCueRes'); r.hidden = !!T.hrMode;   // nach Puls gibt es keine Ziel-Watt
  if(!T.hrMode){
    if(pv){ const pc = resPct(pv, st); r.innerHTML = `<small>IC8 · gegenüber vorher</small>${resTxt(pc)}<span class="sub">${resExample(pc) || `Ziel ${range(st)} W bei etwa ${Math.round(cadOf(st, pv))} U/min`}</span>`; }
    else r.innerHTML = `<small>IC8</small>Widerstand für ${range(st)} W bei ${Math.round(cadOf(st, pv))} U/min`;
  }
  const soon = !!nx && remain <= 15 && st.d > 20, el = $('tNext'); el.classList.toggle('soon', soon);
  if(!nx){ el.innerHTML = '<div class="nx-head">Als Nächstes</div><div class="nx-title"><b>Fertig</b></div>'; return; }
  const ht = T.hrMode ? hrTarget(nx, 0) : null, pc = resPct(st, nx);
  el.innerHTML = `<div class="nx-head">${soon ? `Gleich geht’s los – in ${fmt(Math.ceil(remain - 0.001))}` : 'Als Nächstes'}</div>
    <div class="nx-title"><b>${nx.label}</b> · <span class="num">${fmtStep(nx.d)} · ${T.hrMode ? (ht ? `Puls ${ht[0]}–${ht[1]}` : 'nach Gefühl') : range(nx) + ' W'}</span></div>
    ${nx.note ? `<div class="muted">${esc(nx.note)}</div>` : ''}${T.hrMode ? '' : `<div class="nx-res">${resTxt(pc)}${Math.abs(pc) >= 5 ? ` · ${Math.round(cadOf(nx, st))} U/min` : ''}</div>`}`;
}
function updateTimer(){
  const e = elapsed(), i = idxAt(e), st = T.steps[i]; if(!st) return;
  recordSample(e, i);
  const remain = T.starts[i] + st.d - e, z = stepZone(st);
  $('tLabel').textContent = st.label;
  $('tWatts').innerHTML = `${range(st)}<small>W</small>`;
  $('tNote').textContent = z.name;
  $('tHero').style.setProperty('--zc', zc(z)); $('timer').style.setProperty('--zc', zc(z));
  if(T.hrMode){
    const hs = hrStatus(st, e - T.starts[i], T.steps[i - 1]), h = SENS.hr.status === 'on' ? LIVE.hr : null;
    $('tLiveBox').className = 't-live ' + (hs.cls === 'none' ? 'none' : hs.cls);
    $('tLive').innerHTML = h ? `${h}` : '<span class="na">--</span>';
    $('tLiveTxt').textContent = hs.txt;
    $('tWatts').innerHTML = hs.t ? `${hs.tgt}<small>bpm</small>` : 'Gefühl';
    $('tFeel').textContent = FEEL[z.k];
    $('tCadBox').style.display = SENS.pm.status === 'on' && LIVE.cad != null ? '' : 'none';
  } else {
  $('tCadBox').style.display = '';
  const ls = liveStatus(st);
  $('tLiveBox').className = 't-live ' + ls.cls;
  $('tLive').innerHTML = SENS.pm.status === 'on' && LIVE.pw3 != null ? `${LIVE.pw3}<small>W</small>` : '<span class="na">--</span>';
  $('tLiveTxt').textContent = SENS.pm.status === 'on' ? (ls.txt || 'warte auf Daten …') : 'Leistung oben verbinden';
  }
  $('tAvgStep').textContent = T.stepIdx === i && T.stepN ? Math.round(T.stepSum / T.stepN) : '--';
  $('tCad').textContent = T.stepIdx === i && T.stepCadN ? Math.round(T.stepCad / T.stepCadN) : '--';
  const cs = cadStatus(st);
  $('tCadBox').className = 't-cadrow ' + cs.cls;
  $('tCadNow').innerHTML = SENS.pm.status === 'on' && LIVE.cad != null ? `${LIVE.cad}<small>U/min</small>` : '--';
  $('tCadTgt').textContent = cs.tgt; $('tCadTxt').textContent = cs.txt; $('tCadTxt').hidden = !cs.txt;
  const hrOn = SENS.hr.status === 'on' && LIVE.hr, hb = $('tHrBig');
  hb.innerHTML = hrOn ? `${LIVE.hr}<small>bpm</small>` : '--'; hb.classList.toggle('na', !hrOn);
  $('tHr').textContent = T.nH ? Math.round(T.sumH / T.nH) : '--';
  $('tAvgAll').textContent = T.nP ? Math.round(T.sumP / T.nP) : '--';
  $('tRemain').textContent = fmt(Math.ceil(remain - 0.001));
  $('tBar').style.width = `${(1 - remain / st.d) * 100}%`;
  $('tStep').textContent = `${i + 1}/${T.steps.length}`;
  $('tElapsed').textContent = `${fmt(e)} / ${fmt(T.total)}`;
  const nx = T.steps[i + 1];
  drawCue(st, T.steps[i - 1], nx, remain);
  updateFuel(e);
  const cur = $('cursor'); if(cur){ const x = e / T.total * 1000; cur.setAttribute('x1', x); cur.setAttribute('x2', x); }
  $('tPlay').textContent = T.running ? 'Pause' : (e > 0 && e < T.total ? 'Weiter' : 'Start');
  if(T.running){
    const rs = Math.ceil(remain);
    if(rs <= 3 && rs >= 1 && rs !== T.lastSec && st.d > 8) beep(660, .12);
    T.lastSec = rs;
    if(T.lastIdx !== -1 && i !== T.lastIdx) beep(990, .35);
    T.lastIdx = i;
  }
  if(e >= T.total && !T.done){ T.done = true; T.running = false; T.acc = T.total * 1000; beep(1200, .6); showDone(); $('tPlay').textContent = 'Start'; }
}
function showDone(){
  rideFlush();
  let txt = 'Geschafft. Gut gemacht! Auf der Polar speichern, dann geht die Fahrt wie gewohnt zu Strava.';
  const parts = [];
  if(T.nP) parts.push(`Ø ${Math.round(T.sumP / T.nP)} W`);
  if(T.nH) parts.push(`Ø Puls ${Math.round(T.sumH / T.nH)}`);
  if(parts.length) txt += ` Heute: ${parts.join(' · ')}.`;
  let extra = '';
  if(T.test){ const ti = T.steps.findIndex(x => x.label === 'Test 20 Minuten'), r = T.rec.filter(x => x.i === ti);
    if(r.length > 600){ const avg = r.reduce((a, x) => a + x.p, 0) / r.length, nf = Math.round(avg * .95);
      extra = `<div class="result num">Test: Ø ${Math.round(avg)} W → FTP ${nf} W</div><button class="textbtn" id="tTakeFtp">FTP auf ${nf} W setzen</button>`;
      setTimeout(() => { const b = $('tTakeFtp'); if(b) b.onclick = () => { setFtp(nf, `FTP-Test (Live-Watt): 20 Min. Ø ${Math.round(avg)} W`); b.textContent = '✓ übernommen'; b.disabled = true; }; }, 0); } }
  let fb = ''; try{ fb = liveFeedback(); }catch(e){ fb = ''; }
  $('tDoneTxt').innerHTML = esc(txt) + extra + fb;
  $('tDone').classList.add('show');
}
/* ================= Einheit zurücksetzen (abgebrochen, später neu fahren) =================
   Löscht Haken, Strava-Zuordnung, Auswertung und Gefühl dieser Einheit. Die bisher zugeordnete Fahrt
   wird für die automatische Zuordnung gesperrt, damit beim nächsten Haken die neue Fahrt zählt.
   Gelöscht wird über Einträge mit v:null und Zeitstempel, damit der Abgleich zwischen den Geräten mitzieht. */
function resetSession(w, k){
  const id = `${w}-${k}`, now = Date.now(), a = stravaMatch(w, k);
  if(a) ST.xact[String(a.id)] = {v:true, t:now};
  ST.done[id] = {v:false, t:now}; ST.link[id] = {v:null, t:now}; ST.ev[id] = {v:null, t:now}; ST.rpe[id] = {v:null, t:now}; ST.skip[id] = {v:false, t:now}; ST.cut[id] = {v:null, t:now};
  persist(); if(SV.acts.length) indexActs(); haPush();
  if(typeof showToast === 'function') showToast('Einheit zurückgesetzt. Du kannst sie neu starten.');
}
/* ================= Rückmeldung direkt nach der Einheit ================= */
/* Gleiche Intervall-Erkennung wie bei der Strava-Auswertung, nur mit den Live-Werten.
   Vergleich mit früheren Einheiten über Watt pro Herzschlag im selben Bereich, Einordnung in Phase und Gesamtplan. */
function liveStream(){
  const N = Math.ceil(T.total) + 1, W = new Float32Array(N), H = new Float32Array(N), C = new Float32Array(N);
  T.rec.forEach(r => { if(r.e < N){ W[r.e] = r.p; C[r.e] = r.c || 0; } });
  (T.hrRec || []).forEach(r => { if(r.e < N) H[r.e] = r.h; });
  return {T:N, W, H, C, hasHr:(T.hrRec || []).length > 60};
}
const zKey = u => zoneOf((u.lo + Math.min(u.hi, 1.9)) / 2).k;
function zoneEff(units, k){
  const l = (units || []).filter(u => u.len >= 120 && u.hrA && !u.sprint && zKey(u) === k);
  const n = l.reduce((x, u) => x + u.len, 0); if(n < 300) return null;
  const w = l.reduce((x, u) => x + u.w * u.len, 0) / n, h = l.reduce((x, u) => x + u.hrA * u.len, 0) / n;
  return {w:Math.round(w), h:Math.round(h), ef:w / h, min:Math.round(n / 60)};
}
function phaseTally(w){
  const ph = phaseOf(w); let done = 0, plan = 0, all = 0, allPlan = 0, skip = 0;
  for(let x = 1; x <= w; x++) sessions(x).filter(s => !s.bonus && !s.race && !s.rest && !s.camp && (x < w || (KORD[s.key] || 0) <= (KORD[T.sess.key] || 0))).forEach(s => {
    const d = isDone(x, s.key) || isStrava(x, s.key) || (x === T.sess.w && s.key === T.sess.key);
    if(!d && isSkipped(x, s.key)){ if(x >= ph.from) skip++; return; }
    allPlan++; if(d) all++; if(x >= ph.from){ plan++; if(d) done++; } });
  return {ph, done, plan, all, allPlan, skip};
}
function hrFeedback(){
  const S0 = T.sess; if(!S0 || T.nH < 300) return '';
  let html = '<div class="fb"><h4>Heute (nach Puls)</h4><ul class="why">';
  if(T.hrTot) html += `<li>${Math.round(T.hrIn / T.hrTot * 100)} % der Zeit im Pulsziel (ohne die Anlaufphasen nach jedem Wechsel).</li>`;
  /* nur die eigentlichen Abschnitte: ab Tempo oder lange Grundlage; Stufen eines Intervalls zusammengefasst */
  const rows = [], by = new Map();
  T.hrSecs.forEach(r => { const s = T.steps[r.i]; if(!(s.lo >= .76 || s.d >= 1200)) return; const k = s.grp || s.label;
    if(!by.has(k)) by.set(k, {l:[], lo:Infinity, hi:0}); const g = by.get(k), t = hrTarget(s, 0); g.l.push(r); g.lo = Math.min(g.lo, t[0]); g.hi = Math.max(g.hi, t[1]); });
  by.forEach((g, k) => { if(g.l.length < 120) return;
    rows.push(`<tr><td>${esc(k)}</td><td class="num r">${g.lo}–${g.hi}</td><td class="num r"><b>${Math.round(g.l.reduce((x, r) => x + r.h, 0) / g.l.length)}</b></td><td class="num r">${Math.round(g.l.filter(r => r.ok).length / g.l.length * 100)} %</td></tr>`); });
  const g = T.hrSecs.filter(r => T.steps[r.i].d >= 1200);
  if(g.length >= 1200){ const h = Math.floor(g.length / 2), m1 = g.slice(0, h).reduce((x, r) => x + r.h, 0) / h, m2 = g.slice(h).reduce((x, r) => x + r.h, 0) / (g.length - h);
    html += `<li>Puls im langen Abschnitt: erste Hälfte Ø ${Math.round(m1)}, zweite Hälfte Ø ${Math.round(m2)}${m2 - m1 > 8 ? ' – deutlich gestiegen. Ohne Watt lässt sich nicht trennen, ob das Drift bei gleicher Leistung war oder ob du schneller geworden bist.' : '.'}</li>`; }
  html += `<li>Ohne Wattmeter ist das eine Schätzung: Die Pulsziele kommen aus deinen bisherigen Fahrten${T.hrOff ? ` (angepasst um ${T.hrOff > 0 ? '+' : ''}${T.hrOff})` : ''}. Strava wertet diese Fahrt nicht als Intervalle aus, und sie verändert den Plan nicht.</li></ul>`;
  if(rows.length) html += `<div class="scroll"><table><thead><tr><th>Abschnitt</th><th class="r">Ziel</th><th class="r">Ø Puls</th><th class="r">im Ziel</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  return html + '</div>';
}
function liveFeedback(){
  const S0 = T.sess; if(!S0) return '';
  if(T.hrMode && T.nP < 300){ const f = hrFeedback(); return f ? f.replace(/<\/div>$/, '') + placeFeedback(S0) + '</div>' : ''; }
  if(T.nP < 300) return '';
  const st = liveStream(), ftp = state.ftp, id = `${S0.w}-${S0.key}`;
  const famUse = S0.fam || (T.steps.some(s => s.lo >= .86 && s.lo < 1.5) ? 'ss' : T.steps.some(s => s.lo >= .76 && s.lo < 1.5) ? 'ka' : null);
  const units = famUse ? analyze(T.steps, famUse, st, ftp) : [];
  const found = units.filter(u => u.len);
  let html = '<div class="fb">';
  /* 1) Heute */
  if(found.length){
    const prior = S0.fam ? evDecisions().filter(x => x.ev.fam === S0.fam && x.id !== id && x.d.ef).map(x => x.d.ef) : [];
    const d = decide({units, ftp, fam:famUse, extra:units.extra || 0, man:S0.man}, null, prior);
    const rows = units.map(u => { const ok = u.len && u.w >= (u.sprint ? .9 : .97) * u.lo * ftp;
      return `<tr><td>${esc(u.label)}</td><td class="num r">${u.sprint ? 'über ' + Math.round(u.lo * ftp) : Math.round(u.lo * ftp) + '–' + Math.round(u.hi * ftp)}</td><td class="num r"><b>${u.len ? u.w : '–'}</b></td><td class="num r">${u.hrE || '–'}</td><td class="r">${!u.len ? '–' : ok ? '<span class="done">✓</span>' : '<span style="color:var(--th)">unter Ziel</span>'}</td></tr>`; }).join('');
    const why = d.why.filter(t => !/^Dein Gefühl|selbst um/.test(t));
    html += `<h4>Heute</h4><div class="evhead"><span class="pill" style="color:${({good:'var(--ok)', bad:'var(--th)', mid:'var(--warn)'})[d.cls] || 'var(--l2)'}">${S0.fam ? d.verdict : (d.cls === 'good' ? 'Sauber gefahren' : d.cls === 'mid' ? 'Ordentlich' : 'Heute zäh')}</span></div>
      <ul class="why">${why.map(t => `<li>${t}</li>`).join('')}</ul>
      <div class="scroll"><table><thead><tr><th>Abschnitt</th><th class="r">Ziel W</th><th class="r">Ist</th><th class="r">Puls Ende</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
    if(S0.fam && d.delta) html += `<p class="small">Vorläufig: nächstes Mal ${FAMNAME[S0.fam]} ${d.delta > 0 ? '+' : '−'} ${LVLTXT[S0.fam]}. Endgültig entscheidet die Auswertung, sobald die Fahrt in Strava ist.</p>`;
  } else if(S0.lang || !famUse){
    /* Grundlage: Anteil im Zielbereich und Entkopplung (Watt pro Herzschlag 1. gegen 2. Hälfte) */
    const rr = T.rec.filter(r => { const s = T.steps[r.i]; return s && s.label === 'Grundlage'; });
    if(rr.length >= 600){
      const s = T.steps[rr[0].i], inR = rr.filter(r => r.p >= s.lo * ftp - 3 && r.p <= s.hi * ftp + 3).length / rr.length;
      const hm = new Map((T.hrRec || []).map(r => [r.e, r.h])), half = Math.floor(rr.length / 2);
      const ef = l => { let w = 0, h = 0; l.forEach(r => { const x = hm.get(r.e); if(x){ w += r.p; h += x; } }); return h ? w / h : null; };
      const e1 = ef(rr.slice(0, half)), e2 = ef(rr.slice(half));
      html += `<h4>Heute</h4><ul class="why"><li>${Math.round(inR * 100)} % der Grundlage im Zielbereich (${Math.round(s.lo * ftp)}–${Math.round(s.hi * ftp)} W).</li>`;
      if(e1 && e2){ const dec = Math.round((1 - e2 / e1) * 1000) / 10;
        html += `<li>Entkopplung ${String(dec).replace('.', ',')} %: ${dec <= 5 ? 'Der Puls blieb bei gleicher Leistung stabil, deine Grundlage trägt diese Dauer gut.' : 'Der Puls ist in der zweiten Hälfte bei gleicher Leistung deutlich gestiegen. Für diese Dauer fehlt noch etwas Grundlage, oder Trinken, Wärme und Schlaf spielen mit.'}</li>`; }
      html += '</ul>';
    }
  }
  /* 2) Vergleich mit früheren Einheiten: Watt pro Herzschlag im selben Bereich */
  const zk = found.length ? [...new Set(found.filter(u => u.len >= 120 && !u.sprint).map(zKey))].sort((x, y) => found.filter(u => zKey(u) === y).reduce((a, u) => a + u.len, 0) - found.filter(u => zKey(u) === x).reduce((a, u) => a + u.len, 0))[0] : null;
  const now = zk ? zoneEff(found, zk) : null;
  if(now){
    const zn = ZONES.find(z => z.k === zk).name;
    const hist = evDecisions().filter(x => x.id !== id).map(x => ({x, e:zoneEff(x.ev.units, zk)})).filter(o => o.e).slice(-4);
    html += `<h4>Im Vergleich (${zn}-Abschnitte)</h4>`;
    if(hist.length){
      const med = median(hist.map(o => o.e.ef)), exp = Math.round(now.w / med), diff = now.h - exp;
      const rows = hist.map(o => `<tr><td>Woche ${o.x.w} · ${esc(FAMNAME[o.x.ev.fam] || '')}</td><td class="num r">${o.e.w} W</td><td class="num r">${o.e.h}</td><td class="num r">${o.e.ef.toFixed(2).replace('.', ',')}</td></tr>`).join('');
      html += `<div class="scroll"><table><thead><tr><th></th><th class="r">Ø Watt</th><th class="r">Ø Puls</th><th class="r">W pro Schlag</th></tr></thead><tbody>${rows}
        <tr class="today"><td><b>Heute</b></td><td class="num r"><b>${now.w} W</b></td><td class="num r"><b>${now.h}</b></td><td class="num r"><b>${now.ef.toFixed(2).replace('.', ',')}</b></td></tr></tbody></table></div>`;
      html += `<p class="small">${Math.abs(diff) < 5 ? `Dein Puls lag bei dieser Leistung im üblichen Bereich (erwartet etwa ${exp}).` : diff < 0 ? `Dein Puls lag ${-diff} Schläge unter dem, was du bei ${now.w} W sonst hattest. Das spricht für Fortschritt – oder für Müdigkeit, wenn es sich schwer angefühlt hat.` : `Dein Puls lag ${diff} Schläge über deinem üblichen Wert bei ${now.w} W. Oft sind das Wärme, wenig Schlaf, Stress oder ein beginnender Infekt, kein Formverlust.`} Eine einzelne Einheit schwankt, aussagekräftig ist der Trend über mehrere Wochen.</p>`;
    } else html += `<p class="small muted">Noch keine früheren ausgewerteten Einheiten mit diesem Bereich. Heute: ${now.w} W bei Puls ${now.h}.</p>`;
  }
  return html + placeFeedback(S0) + '</div>';
}
function placeFeedback(S0){
  /* Einordnung in Phase und Gesamtplan */
  let html = '';
  const t = phaseTally(S0.w), ph = t.ph, days = Math.ceil((RACE - today()) / DAY), rec = RECOVERY.has(S0.w);
  html += `<h4>Einordnung</h4><ul class="why">
    <li>Woche ${S0.w} von ${WEEKS} · Phase ${ph.n} „${ph.name}“ (Woche ${S0.w - ph.from + 1} von ${ph.to - ph.from + 1}): ${ph.focus}.</li>
    ${rec ? '<li>Entlastungswoche: Heute ging es ums Erhalten, nicht ums Steigern. Die Fitness aus den Vorwochen setzt sich jetzt fest.</li>' : ''}
    ${S0.goal ? `<li>Ziel der Einheit: ${S0.goal.z}</li>` : ''}
    <li>In dieser Phase ${t.done} von ${t.plan} Pflicht-Einheiten geschafft, im ganzen Plan ${t.all} von ${t.allPlan}${t.skip ? ` (${t.skip} bewusst ausgelassen, nicht mitgezählt)` : ''}.</li>
    <li>${days > 0 ? `Noch ${days} Tage bis Eschborn–Frankfurt.` : 'Renntag erreicht.'}${ph.n < 5 ? ` Danach kommt „${PHASES[ph.n].name}“: ${PHASES[ph.n].focus}.` : ''}</li></ul>`;
  return html;
}
/* Während des Trainings verlängern */
function restart(){ T.starts = []; let a = 0; T.steps.forEach(x => { T.starts.push(a); a += x.d; }); T.total = a; T.fuel = fuelPlan(T.steps); }
const NOWORK = /^(Einfahren|Vorbereiten|Ausfahren|Pause|Erholen|Grundlage|Verlängerung|locker|Abfahrt)/;
const isCD = x => /^Ausfahren/.test(x.label);
const cdStart = () => { let i = T.steps.length; while(i > 0 && isCD(T.steps[i - 1])) i--; return i; };
const isBase = x => !x.grp && !isCD(x) && !/^(Einfahren|Vorbereiten|Pause|Erholen)/.test(x.label) && x.d >= 300 && x.hi <= .76;
const pBase = l => (l || '').replace(/\d+\/\d+/g, '#').replace(/ \d+ ·/g, ' # ·');
function workUnitsT(){
  const u = []; let cur = null;
  T.steps.forEach((x, i) => {
    if(x.grp){ if(cur && cur.grp === x.grp && cur.b === i - 1){ cur.b = i; return; } cur = {a:i, b:i, grp:x.grp}; u.push(cur); return; }
    cur = null;
    if(x.lo >= .76 && !NOWORK.test(x.label) && !isCD(x)) u.push({a:i, b:i, grp:''});
  });
  u.forEach(x => x.key = x.grp ? pBase(x.grp) : pBase(T.steps[x.a].label));
  return u;
}
function intPlan(){
  if(T.test) return null;
  const all = workUnitsT(); if(!all.length) return null;
  const cnt = {}; all.forEach(x => cnt[x.key] = (cnt[x.key] || 0) + 1);
  const rep = all.filter(x => cnt[x.key] > 1), units = rep.length ? rep : all, last = units[units.length - 1];
  const same = units.filter(x => x.key === last.key);
  if(last.grp){ const parts = T.steps.slice(last.a, last.b + 1), st = parts.filter(x => /Stufe \d+/.test(x.label));
    if(st.length >= 2 && st.length === parts.length && st.every((x, i) => !i || x.lo > st[i - 1].lo)) return {mode:'stufe', last, parts:st}; }
  if(last.grp){ const parts = T.steps.slice(last.a, last.b + 1);
    if(parts.length >= 4 && parts.length % 2 === 0 && parts.every(x => x.d < 60)) return {mode:'wdh', last, parts}; }
  const prev = same.length > 1 ? same[same.length - 2] : null;
  let rest = prev ? T.steps.slice(prev.b + 1, last.a) : [];
  if(!rest.length || rest.some(x => x.lo >= .76)) rest = [EASY(3)];
  let step = 0;
  if(!last.grp && same.length >= 2){ const L = same.map(x => T.steps[x.a]); if(L.every((x, i) => !i || x.lo > L[i - 1].lo)) step = L[L.length - 1].lo - L[L.length - 2].lo; }
  return {mode:'unit', last, same, rest, step};
}
function relbl(l, k, N, nk, nN, copy){
  const p = l.split(' · '), re = new RegExp(`(^|\\D)${k}/${N}(?!\\d)`);
  if(re.test(p[0])) p[0] = p[0].replace(re, `$1${nk}/${nN}`);
  else if(copy && p.length > 1) p[0] = p[0].replace(new RegExp(` ${k}$`), ` ${nk}`);
  return p.join(' · ');
}
function addInterval(){
  const P = intPlan(); if(!P) return;
  const e = elapsed(); let at, ins;
  if(P.mode === 'wdh'){
    const ps = P.parts, n = ps.length / 2, re = new RegExp(`(\\D)(\\d+)/${n}$`);
    for(let i = P.last.a; i <= P.last.b; i++){ const x = T.steps[i]; x.label = x.label.replace(re, `$1$2/${n + 1}`); x.grp = x.grp.replace(new RegExp(`: ${n} ×`), `: ${n + 1} ×`); }
    ins = ps.slice(-2).map(x => Object.assign({}, x, {label:x.label.replace(/(\D)\d+\/\d+$/, `$1${n + 1}/${n + 1}`)}));
    at = P.last.b + 1;
  } else if(P.mode === 'stufe'){
    const l = P.parts[P.parts.length - 1], q = P.parts[P.parts.length - 2], dl = l.lo - q.lo, dh = l.hi - q.hi;
    const n = +(l.label.match(/Stufe (\d+)/) || [0, P.parts.length])[1] + 1;
    ins = [Object.assign({}, l, {lo:+(l.lo + dl).toFixed(3), hi:+(l.hi + dh).toFixed(3), label:l.label.replace(/Stufe \d+/, `Stufe ${n}`), note:'noch eine Stufe höher'})];
    at = P.last.b + 1;
  } else {
    const {last, same} = P, src = T.steps.slice(last.a, last.b + 1).map(x => Object.assign({}, x));
    const lbl0 = last.grp || src[0].label, m = lbl0.match(/(\d+)\/(\d+)/);
    if(m){ const k = +m[1], N = +m[2];
      if(k === N && same.length === N){
        same.forEach((u, j) => { for(let i = u.a; i <= u.b; i++){ const x = T.steps[i];
          if(x.grp) x.grp = x.grp.replace(new RegExp(`(^|\\D)${j + 1}/${N}(?!\\d)`), `$1${j + 1}/${N + 1}`);
          x.label = relbl(x.label, j + 1, N, j + 1, N + 1, false); } });
        src.forEach(x => { if(x.grp) x.grp = x.grp.replace(new RegExp(`(^|\\D)${k}/${N}(?!\\d)`), `$1${N + 1}/${N + 1}`);
          x.label = relbl(x.label, k, N, N + 1, N + 1, true); });
      }
    }
    if(P.step) src.forEach(x => { x.lo = +(x.lo + P.step).toFixed(3); x.hi = +(x.hi + P.step).toFixed(3); x.note = 'noch eine Stufe höher'; });
    ins = [...P.rest.map(x => Object.assign({}, x)), ...src];
    at = last.b + 1;
  }
  applyInsert(at, ins, e);
  T.addInt++; flashMsg(P.mode === 'wdh' ? 'Eine Wiederholung angehängt' : P.mode === 'stufe' ? 'Eine Stufe höher angehängt' : 'Ein Intervall angehängt');
}
function addTime(){
  const e = elapsed(), i = idxAt(e), cur = T.steps[i];
  if(cur && isBase(cur) && !T.done){ cur.d += 600; restart(); }
  else {
    let j = -1; for(let k = i + 1; k < cdStart(); k++) if(isBase(T.steps[k])){ j = k; break; }
    if(j >= 0){ T.steps[j].d += 600; restart(); }
    else applyInsert(cdStart(), [S(10, .62, .72, 'Grundlage', 'Verlängerung: ruhig weiterfahren')], e);
  }
  T.addMin += 10; flashMsg('10 Min. Grundlage dazu');
  syncTimer();
}
function applyInsert(at, ins, e){
  const ci = idxAt(e); let passed = T.done;
  if(!passed && at <= ci && e > T.starts[at]){ at = ci; passed = true; }
  T.steps.splice(at, 0, ...ins); restart();
  if(passed){ T.acc = T.starts[at] * 1000; if(T.running) T.t0 = Date.now(); }
  if(T.done){ T.done = false; $('tDone').classList.remove('show'); }
  syncTimer();
}
function syncTimer(){
  T.lastIdx = idxAt(elapsed());
  $('tChart').innerHTML = chartSVG(T.steps, elapsed());
  drawTrace();
  const P = intPlan();
  $('tAddInt').disabled = !P; $('tAddInt').textContent = P && P.mode === 'stufe' ? '+1 Stufe' : P && P.mode === 'wdh' ? '+1 Wiederholung' : '+1 Intervall';
  updateTimer();
}
function flashMsg(t){
  const ex = [T.addMin ? `+${T.addMin} Min.` : '', T.addInt ? `+${T.addInt} extra` : ''].filter(Boolean).join(' · ');
  $('tMsg').textContent = `${t}. Heute zusätzlich: ${ex}`;
}
$('tAddTime').onclick = addTime;
$('tAddInt').onclick = addInterval;
/* Vor dem ersten Start: Läuft die Polar-Uhr? */
function watchAsk(go){
  let el = $('watchAsk');
  if(!el){ el = document.createElement('div'); el.id = 'watchAsk'; el.className = 'watchask';
    el.innerHTML = '<div class="box"><span class="wi">⌚</span><h3>Polar-Uhr gestartet?</h3><p class="muted" style="margin:0">Auf der Uhr „Radfahren drinnen“ starten, damit die Fahrt wie gewohnt über Polar zu Strava geht.</p><button class="bigbtn" id="watchYes">Uhr läuft – los geht\'s</button><button class="ghostbtn" id="watchNo">Ohne Uhr fahren</button></div>';
    $('timer').appendChild(el); }
  el.hidden = false;
  const done = () => { el.hidden = true; T.watchAsked = true; go(); };
  $('watchYes').onclick = done;
  $('watchNo').onclick = () => { done(); $('tMsg').textContent = 'Ohne Uhr: Nach dem Abhaken die eigene Aufzeichnung zu Strava hochladen.'; };
}
$('tPlay').onclick = () => {
  if(!T.running && !T.watchAsked && elapsed() === 0){ watchAsk(() => $('tPlay').onclick()); return; }
  if(!T.ctx){ try{ T.ctx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} }
  if(T.ctx && T.ctx.state === 'suspended') T.ctx.resume().catch(() => {});
  if(T.running){ T.acc += Date.now() - T.t0; T.running = false; }
  else { if(elapsed() >= T.total){ T.acc = 0; T.done = false; $('tDone').classList.remove('show'); T.rec = []; T.hrRec = []; T.recAt = new Map(); T.hrIdx = new Map(); T.sumP = T.nP = T.sumH = T.nH = 0; rideStart(); } T.t0 = Date.now(); T.running = true; T.lastIdx = idxAt(elapsed()); keepAwake(); }
  updateTimer();
};
/* ================= Springen im Ablauf: nachfragen, rückgängig machen, in der Grafik schieben =================
   Weiter/Zurück fragen nach, sobald mehr als 20 s übersprungen oder mehr als 60 s wiederholt würden (zweimal tippen).
   Nach jedem Sprung steht 30 s lang „Rückgängig“ bereit: zurück genau an die Stelle vor dem Sprung.
   In der Grafik lässt sich die Position mit dem Finger verschieben (ziehen oder kurz halten, dann loslassen). */
const JUMP = {ask:null, askT:null, undo:null, undoT:null};
function jumpTo(sec, what){
  const from = elapsed(), to = Math.max(0, Math.min(T.total - 1, sec));
  if(Math.abs(to - from) < 1) return;
  if(T.done){ T.done = false; $('tDone').classList.remove('show'); }
  setElapsed(to);
  JUMP.undo = from; clearTimeout(JUMP.undoT);
  const st = T.steps[idxAt(to)];
  $('tMsg').innerHTML = `${esc(what || 'Gesprungen')}: ${esc(st ? st.label : '')} bei ${fmt(to)}. <button class="linkbtn" id="tUndo" style="color:var(--accent);margin-left:6px">↶ Rückgängig (zurück zu ${fmt(from)})</button>`;
  $('tUndo').onclick = () => { const u = JUMP.undo; if(u == null) return; JUMP.undo = null; clearTimeout(JUMP.undoT); setElapsed(u); $('tMsg').textContent = `Zurück bei ${fmt(u)}.`; };
  JUMP.undoT = setTimeout(() => { JUMP.undo = null; const b = $('tUndo'); if(b) $('tMsg').textContent = ''; }, 30000);
}
function askJump(btn, label, txt, go){
  if(JUMP.ask === btn){ clearTimeout(JUMP.askT); JUMP.ask = null; resetJumpBtns(); go(); return; }
  resetJumpBtns(); JUMP.ask = btn;
  $(btn).textContent = label; $(btn).classList.add('sure');
  $('tMsg').textContent = txt;
  clearTimeout(JUMP.askT); JUMP.askT = setTimeout(() => { JUMP.ask = null; resetJumpBtns(); if($('tMsg').textContent === txt) $('tMsg').textContent = ''; }, 4000);
}
function resetJumpBtns(){ $('tFwd').textContent = 'Überspringen ›'; $('tBack').textContent = '‹ Zurück'; $('tFwd').classList.remove('sure'); $('tBack').classList.remove('sure'); }
$('tFwd').onclick = () => {
  const e = elapsed(), i = idxAt(e); if(i >= T.steps.length - 1) return;
  const to = T.starts[i + 1], skip = to - e, nx = T.steps[i + 1];
  const go = () => jumpTo(to, 'Übersprungen');
  if(skip <= 20) return go();
  askJump('tFwd', 'Sicher?', `Noch ${fmt(skip)} „${T.steps[i].label}“ überspringen und zu „${nx.label}“ springen? Zum Bestätigen nochmal „Sicher?“ tippen.`, go);
};
$('tBack').onclick = () => {
  const e = elapsed(), i = idxAt(e), to = e - T.starts[i] > 3 || i === 0 ? T.starts[i] : T.starts[i - 1], back = e - to;
  const go = () => jumpTo(to, 'Zurückgesprungen');
  if(back <= 60) return go();
  askJump('tBack', 'Sicher?', `${fmt(back)} zurück an den Anfang von „${T.steps[idxAt(to)].label}“? Zum Bestätigen nochmal „Sicher?“ tippen.`, go);
};
/* Position in der Grafik verschieben */
(function chartDrag(){
  const box = $('tChart'); let d = null;
  const secAt = ev => { const svg = box.querySelector('svg'); if(!svg) return null; const r = svg.getBoundingClientRect(); if(!r.width) return null;
    let sec = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * T.total;
    const snap = T.total * .015; for(const a of T.starts) if(Math.abs(a - sec) < snap){ sec = a; break; }   // an Abschnittsanfänge einrasten
    return Math.min(sec, T.total - 1); };
  const ghost = sec => { const svg = box.querySelector('svg'); if(!svg) return; let g = svg.querySelector('#ghost'), t = svg.querySelector('#ghostLab');
    if(!g){ g = document.createElementNS('http://www.w3.org/2000/svg', 'line'); g.id = 'ghost'; g.setAttribute('y1', 0); g.setAttribute('y2', 174); g.setAttribute('class', 'ghost'); svg.appendChild(g);
      t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.id = 'ghostLab'; t.setAttribute('y', 26); t.setAttribute('class', 'ghostlab'); svg.appendChild(t); }
    const x = sec / T.total * 1000; g.setAttribute('x1', x); g.setAttribute('x2', x);
    t.setAttribute('x', Math.min(Math.max(x, 60), 940)); t.setAttribute('text-anchor', 'middle');
    const st = T.steps[idxAt(sec)]; t.textContent = `${fmt(sec)} · ${st ? st.label : ''}`;
    $('tMsg').textContent = `Loslassen, um bei ${fmt(sec)} („${st ? st.label : ''}“) weiterzumachen. Zum Abbrechen zurück auf den Cursor ziehen.`; };
  const clear = () => { const svg = box.querySelector('svg'); if(svg){ ['#ghost', '#ghostLab'].forEach(q => { const x = svg.querySelector(q); if(x) x.remove(); }); } };
  box.addEventListener('pointerdown', ev => { if(!T.total) return; const sec = secAt(ev); if(sec == null) return;
    d = {x0:ev.clientX, t0:Date.now(), sec, on:false, id:ev.pointerId};
    d.hold = setTimeout(() => { if(d){ d.on = true; ghost(d.sec); } }, 350); });
  box.addEventListener('pointermove', ev => { if(!d || ev.pointerId !== d.id) return; const sec = secAt(ev); if(sec == null) return; d.sec = sec;
    if(!d.on && Math.abs(ev.clientX - d.x0) > 10){ d.on = true; clearTimeout(d.hold); try{ box.setPointerCapture(ev.pointerId); }catch(e){} }
    if(d.on){ ev.preventDefault(); ghost(sec); } });
  const end = commit => ev => { if(!d) return; clearTimeout(d.hold); const x = d; d = null; clear();
    if(!commit || !x.on){ if(x.on) $('tMsg').textContent = ''; return; }
    if(Math.abs(x.sec - elapsed()) < 5){ $('tMsg').textContent = 'Position unverändert.'; return; }
    jumpTo(x.sec, 'Verschoben'); };
  box.addEventListener('pointerup', end(true));
  box.addEventListener('pointercancel', end(false));
})();
/* ================= Vorzeitig beenden: Grund festhalten, damit Zuordnung und Auswertung stimmen ================= */
const CUTOPT = [['zeit', 'Keine Zeit mehr', 'Gewertet wird nur bis hier. Der Plan wird nicht schwerer, aber auch nicht leichter.'],
  ['hart', 'Zu hart', 'Zählt als nicht geschafft: Diese Einheit wird nächstes Mal etwas leichter.'],
  ['krank', 'Fühle mich nicht gut', 'Gewertet wird nur bis hier, der Plan bleibt gleich.']];
function openCut(w, k, at, inTimer){
  const id = `${w}-${k}`, cur = flagVal('cut', id);
  $('dlg').innerHTML = `<div class="dlg-box"><h3>${inTimer ? 'Training vorzeitig beenden?' : 'Vorzeitig abgebrochen?'}</h3>
    <p class="muted small" style="margin:0">${inTimer ? `Nach ${fmt(at)}. ` : ''}Mit dem Grund findet die App die kürzere Fahrt in Strava und wertet sie richtig aus.</p>
    <div class="group">${CUTOPT.map(([v, t, d]) => `<button class="row plain" data-cut="${v}"><span class="rt"><b>${t}</b><span>${d}</span></span><span class="${cur && cur.why === v ? 'done' : 'chev'}">${cur && cur.why === v ? '✓' : '›'}</span></button>`).join('')}
      ${inTimer ? '<button class="row plain" data-cut="close"><span class="rt"><b>Nur schließen</b><span>Nicht abhaken, nichts werten (z. B. aus Versehen gestartet)</span></span></button>'
        : cur ? '<button class="row plain" data-cut="none"><span class="rt"><b>Doch vollständig gefahren</b><span>Abbruch-Vermerk löschen</span></span></button>' : ''}</div>
    <div class="dlg-btns"><button class="ghostbtn" id="cutNo">${inTimer ? 'Weiterfahren' : 'Schließen'}</button></div></div>`;
  $('dlg').hidden = false;
  $('cutNo').onclick = () => { $('dlg').hidden = true; };
  document.querySelectorAll('[data-cut]').forEach(b => b.onclick = () => {
    const v = b.dataset.cut; $('dlg').hidden = true;
    if(v === 'close'){ closeTimer(true); return; }
    if(v === 'none') setFlag('cut', id, null);
    else { setFlag('cut', id, {why:v, at:inTimer ? Math.round(at) : (cur && cur.at) || null}); if(!isDoneManual(w, k)) setFlag('done', id, true); }
    if(inTimer) closeTimer(true); else render();
    showToast(v === 'none' ? 'Abbruch-Vermerk gelöscht.' : 'Vermerkt. Die Auswertung berücksichtigt den Abbruch.');
    if(svTok()) stravaLoad(); else if(SV.acts.length) evalScan();
  });
}
const cutTxt = c => `${(CUTOPT.find(x => x[0] === c.why) || [, 'Abgebrochen'])[1]}${c.at ? ` · nach ${fmtLen(c.at)}` : ''}`;
function closeTimer(force){
  if(force !== true && elapsed() > 60 && !T.done){ if(T.running){ T.acc += Date.now() - T.t0; T.running = false; updateTimer(); } openCut(T.sess.w, T.sess.key, elapsed(), true); return; }
  $('tClose').dataset.sure = ''; $('tClose').textContent = 'Beenden';
  if(elapsed() > 0 || T.done || fanUsed) fanOff();
  rideFlush(); clearInterval(T.iv); T.running = false; $('timer').classList.remove('open'); document.body.style.overflow = ''; render();
}
$('tClose').onclick = () => closeTimer();
$('tMark').onclick = () => { setFlag('done', `${state.week}-${state.key}`, true); closeTimer(); if(svTok()) stravaLoad(); };
onLive(() => { renderSensors(); if($('timer').classList.contains('open')) updateTimer(); });

/* ================= Start ================= */
document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => { state.tab = b.dataset.tab; if(b.dataset.tab === 'kraft'){ const s = currentSession(); if(s.strength) state.kraft = s.strength; } render(); window.scrollTo(0, 0); });
$('prevW').onclick = () => { if(state.week > 1){ state.week--; state.banner = ''; render(); } };
$('nextW').onclick = () => { if(state.week < WEEKS){ state.week++; state.banner = ''; render(); } };
$('todayBtn').onclick = () => { goToday(); state.tab = 'training'; state.banner = ''; render(); };
$('ftpMinus').onclick = () => setFtp(state.ftp - 1);
$('ftpPlus').onclick = () => setFtp(state.ftp + 1);
$('ftpIn').onchange = e => setFtp(e.target.value);
$('logBtn').onclick = () => { $('dlg').innerHTML = `<div class="dlg-box"><h3>Bluetooth-Protokoll</h3><pre>${esc(BLOG.join('\n') || 'Noch keine Einträge.')}</pre><div class="dlg-btns"><button class="bigbtn" id="logClose">Schließen</button></div></div>`; $('dlg').hidden = false; $('logClose').onclick = () => { $('dlg').hidden = true; }; };

importFromHash();
if(SV.acts.length) indexActs();
goToday(); render();
svHandleRedirect().then(() => { goToday(); render(); stravaLoad(); });
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') rideFlush(); });
window.addEventListener('pagehide', rideFlush);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && svTok() && Date.now() - SV.storedAt > 10 * 60000 && !$('timer').classList.contains('open')) stravaLoad(); });
