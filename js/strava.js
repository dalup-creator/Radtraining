/* ================= Strava direkt (ohne Claude) =================
   Einmalig: eigene Strava-API-Anwendung anlegen, Client-ID und Secret eintragen, verbinden.
   Schlüssel und Zugangsdaten bleiben nur auf diesem Gerät (localStorage). */
const SV = {status:'off', err:'', acts:[], match:{}, week:{}, zones:null, profile:null, busy:false, evalBusy:false, lastRide:null, ftpHint:null, storedAt:0};
const SVK = {cfg:'sv_cfg', tok:'sv_tok', perf:'sv_perf', acts:'sv_acts'};
const svCfg = () => store.get(SVK.cfg, null);
const svTok = () => store.get(SVK.tok, null);
const SV_PERF = store.get(SVK.perf, {});   // je Aktivität: {p20, p60}
const RIDE = new Set(['Ride', 'VirtualRide', 'GravelRide', 'MountainBikeRide', 'EBikeRide']);
const APP_URL = location.origin + location.pathname;

function svAuthorize(){
  const c = svCfg(); if(!c) return;
  const st = Math.random().toString(36).slice(2); store.set('sv_state', st);
  location.href = 'https://www.strava.com/oauth/authorize?' + new URLSearchParams({client_id:c.id, redirect_uri:APP_URL, response_type:'code',
    approval_prompt:'auto', scope:'read,activity:read_all,profile:read_all', state:st});
}
async function svToken(body){
  const c = svCfg();
  const r = await fetch('https://www.strava.com/oauth/token', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams(Object.assign({client_id:c.id, client_secret:c.secret}, body))});
  const j = await r.json().catch(() => ({}));
  if(!r.ok || !j.access_token) throw new Error((j && (j.message || (j.errors && j.errors[0] && j.errors[0].field))) || ('HTTP ' + r.status));
  const t = {access:j.access_token, refresh:j.refresh_token, exp:j.expires_at, athlete:j.athlete || (svTok() || {}).athlete || null};
  store.set(SVK.tok, t); return t;
}
/* Rückkehr von Strava: ?code=… gegen Zugangsdaten tauschen */
async function svHandleRedirect(){
  const q = new URLSearchParams(location.search);
  if(!q.has('code') && !q.has('error')) return;
  try{ history.replaceState(null, '', location.pathname); }catch(e){}
  if(q.get('error')){ state.banner = 'Strava-Verbindung abgebrochen.'; return; }
  if(q.get('state') !== store.get('sv_state', '')){ state.banner = 'Strava-Antwort passt nicht zur Anfrage. Bitte noch einmal verbinden.'; return; }
  try{ await svToken({code:q.get('code'), grant_type:'authorization_code'}); state.banner = 'Strava ist verbunden.'; }
  catch(e){ SV.status = 'error'; SV.err = e.message; state.banner = 'Strava-Anmeldung fehlgeschlagen: ' + e.message; }
}
async function svApi(path){
  let t = svTok(); if(!t) throw Object.assign(new Error('nicht verbunden'), {code:'auth'});
  if(t.exp * 1000 < Date.now() + 60000) t = await svToken({grant_type:'refresh_token', refresh_token:t.refresh});
  const r = await fetch('https://www.strava.com/api/v3' + path, {headers:{Authorization:'Bearer ' + t.access}});
  if(r.status === 401){ store.set(SVK.tok, null); throw Object.assign(new Error('Zugang abgelaufen'), {code:'auth'}); }
  if(r.status === 429) throw Object.assign(new Error('Strava-Limit erreicht, später erneut'), {code:'limit'});
  if(!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const normAct = a => ({id:String(a.id), name:a.name || 'Fahrt', sport_type:a.sport_type || a.type, start_local:String(a.start_date_local || '').replace('Z', ''),
  summary:{moving_time:a.moving_time || 0, elapsed_time:a.elapsed_time || 0}, avgW:a.device_watts ? a.average_watts : null, avgHr:a.average_heartrate || null,
  avgCad:a.average_cadence || null, devW:!!a.device_watts, effort:a.suffer_score || null});

async function stravaLoad(){
  if(!svTok() || SV.busy) { if(!svTok()) SV.status = svCfg() ? 'needauth' : 'setup'; return; }
  SV.busy = true; SV.status = 'loading'; renderHeader();
  try{
    const after = Math.floor(new Date(2026, 10, 9).getTime() / 1000);
    let acts = [];
    for(let page = 1; page <= 5; page++){
      const l = await svApi(`/athlete/activities?after=${after}&per_page=100&page=${page}`);
      acts = acts.concat(l.map(normAct));
      if(l.length < 100) break;
    }
    SV.acts = acts; SV.storedAt = Date.now(); store.set(SVK.acts, {at:SV.storedAt, acts});
    try{ const z = await svApi('/athlete/zones'); const hz = z && z.heart_rate && z.heart_rate.zones;
      if(Array.isArray(hz) && hz.length >= 5) SV.zones = hz.map(x => ({min:x.min, max:x.max > 0 ? x.max : null})); store.set('sv_zones', SV.zones); }catch(e){}
    try{ SV.profile = await svApi('/athlete'); if(SV.profile && SV.profile.weight > 30){ state.weight = Math.round(SV.profile.weight * 10) / 10; store.set('weight', state.weight); } }catch(e){}
    indexActs(); SV.status = 'ready';
  }catch(e){ SV.status = e.code === 'auth' ? 'needauth' : 'error'; SV.err = e.message; }
  SV.busy = false; render();
  if(SV.status === 'ready'){ await scanPerf(); await evalScan(); }
}
/* gespeicherten Stand sofort zeigen, bevor Strava antwortet */
(function(){ const c = store.get(SVK.acts, null); if(c && Array.isArray(c.acts)){ SV.acts = c.acts; SV.storedAt = c.at; } SV.zones = store.get('sv_zones', null); })();

/* ---------- Zuordnung Fahrt → Einheit (wie in der Claude-Version) ---------- */
function actDate(a){ const [y, m, d] = String(a.start_local || '').slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
function actStart(a){ const [d, t] = String(a.start_local || '').split('T'); const [y, m, dd] = (d || '').split('-').map(Number); const [h, mi, s] = (t || '0:0:0').split(':').map(Number);
  return new Date(y, (m || 1) - 1, dd || 1, h || 0, mi || 0, s || 0).getTime(); }
function matchKey(d, w){ const dow = d.getDay(); if(w === 25 && dow === 6) return 'rennen'; return {1:'di', 2:'di', 3:'do', 4:'do', 5:'lang', 6:'lang', 0:'lang'}[dow]; }
const normName = s => String(s || '').toLowerCase().replace(/[^a-z0-9äöü]/g, '');
function nameFits(a, w, k){ let t = ''; try{ const s = k === 'di' ? tuesday(w) : k === 'do' ? thursday(w) : null; t = s ? s.title : ''; }catch(e){}
  const tt = normName(t).slice(0, 8); return !!tt && normName(a.name).includes(tt); }
function indexActs(){
  SV.match = {}; SV.week = {}; SV.lastRide = null; const lang = {}, cand = [], used = new Set();
  for(const a of SV.acts){
    const d = actDate(a), w = weekOfDate(d), mv = (a.summary && a.summary.moving_time) || 0, ride = RIDE.has(a.sport_type);
    if(ride && mv >= 900 && (!SV.lastRide || d > SV.lastRide)) SV.lastRide = d;
    if(w < 1 || w > WEEKS) continue;
    const wk = SV.week[w] || (SV.week[w] = {ride:0, all:0, rides:0, n:0});
    wk.all += mv; wk.n++; if(ride){ wk.ride += mv; wk.rides++; }
    if(!ride || mv < 1200) continue;
    a._win = false; cand.push(a);
  }
  const put = (k, a) => { SV.match[k] = a; used.add(String(a.id)); };
  Object.keys(ST.done || {}).map(k => ({k, m:/^(\d+)-(di|do|lang|rennen|extra)$/.exec(k), e:ST.done[k]}))
    .filter(x => x.m && x.e && x.e.v && x.e.t > 1e12).sort((x, y) => x.e.t - y.e.t)
    .forEach(({k, m, e}) => {
      const w = +m[1], td = new Date(e.t), d0 = new Date(td.getFullYear(), td.getMonth(), td.getDate()), d1 = addDays(d0, -1);
      const c = cand.filter(a => !used.has(String(a.id)) && weekOfDate(actDate(a)) === w && actStart(a) <= e.t && (sameDay(actDate(a), d0) || sameDay(actDate(a), d1)))
        .sort((x, y) => actStart(y) - actStart(x))[0];
      if(c) put(k, c);
    });
  for(const a of cand){
    if(used.has(String(a.id))) continue;
    const d = actDate(a), w = weekOfDate(d);
    for(const k of ['do', 'di']){ if(SV.match[`${w}-${k}`] || d <= sessDate(w, k) || !nameFits(a, w, k)) continue; put(`${w}-${k}`, a); break; }
  }
  for(const a of cand){
    if(used.has(String(a.id))) continue;
    const d = actDate(a), w = weekOfDate(d), id = `${w}-${matchKey(d, w)}`;
    if(id.endsWith('-lang')) (lang[w] || (lang[w] = [])).push(a);
    const cur = SV.match[id];
    if(cur && used.has(String(cur.id)) && !cur._win) continue;
    if(!cur || a.summary.moving_time > cur.summary.moving_time){ a._win = true; SV.match[id] = a; }
  }
  for(const w in lang){
    if(lang[w].length < 2 || bonusSkip(+w)) continue;
    const best = SV.match[`${w}-lang`];
    const sat = lang[w].filter(a => a !== best && actDate(a).getDay() === 6).sort((x, y) => y.summary.moving_time - x.summary.moving_time)[0];
    if(sat) SV.match[`${w}-extra`] = sat;
  }
}
const stravaMatch = (w, k) => SV.match[`${w}-${k}`] || null;

/* ---------- Sekundenwerte holen und auswerten ---------- */
async function getStreams(id){
  const s = await svApi(`/activities/${id}/streams?keys=time,watts,heartrate,cadence&key_by_type=true`);
  const g = k => s && s[k] && Array.isArray(s[k].data) ? s[k].data : null;
  return {time:g('time'), watts:g('watts'), heart_rate:g('heartrate'), cadence:g('cadence')};
}
function streamsOf(p){
  const t = p.time, w = p.watts; if(!t || !w || t.length !== w.length || t.length < 10) return null;
  const hr = p.heart_rate, cad = p.cadence, T = Math.round(t[t.length - 1]) + 1;
  const Wv = new Float32Array(T), H = new Float32Array(T), C = new Float32Array(T);
  for(let i = 0; i < t.length; i++){ const a = Math.round(t[i]), b = i + 1 < t.length ? Math.round(t[i + 1]) : a + 1, gap = b - a > 8;
    for(let s = a; s < b && s < T; s++){ Wv[s] = gap && s > a ? 0 : (w[i] || 0); H[s] = hr && !(gap && s > a) ? (hr[i] || 0) : 0; C[s] = cad && !(gap && s > a) ? (cad[i] || 0) : 0; } }
  return {T, W:Wv, H, C, hasHr:!!hr && hr.some(x => x > 40)};
}
function bestAvg(A, win){ if(A.length < win) return 0; let s = 0, best = 0; for(let i = 0; i < A.length; i++){ s += A[i]; if(i >= win) s -= A[i - win]; if(i >= win - 1 && s > best) best = s; } return best / win; }
function smooth(A, win){ const n = A.length, P = new Float64Array(n + 1); for(let i = 0; i < n; i++) P[i + 1] = P[i] + A[i];
  const h = Math.max(1, Math.round(win / 2)), out = new Float32Array(n);
  for(let i = 0; i < n; i++){ const a = Math.max(0, i - h), b = Math.min(n, i + h + 1); out[i] = (P[b] - P[a]) / (b - a); } return out; }
const avgOf = (A, a, b, skip0) => { let s = 0, c = 0; for(let i = a; i < b; i++){ if(skip0 && !(A[i] > 0)) continue; s += A[i]; c++; } return c ? s / c : 0; };
function workUnits(steps, fam){
  const wmin = fam === 'ka' ? .76 : .86, units = []; let cur = null;
  for(const s of steps){
    if(s.grp){ if(cur && cur.label === s.grp){ cur.parts.push(s); continue; } cur = {label:s.grp, grp:true, parts:[s]}; units.push(cur); continue; }
    cur = null;
    if(s.lo >= wmin && !/^(Vorbereiten|Einfahren|Ausfahren|Pause|locker|Erholen)/.test(s.label)) units.push({label:s.label, grp:false, parts:[s]});
  }
  return units.map(u => { const d = u.parts.reduce((a, x) => a + x.d, 0);
    return {label:u.label, grp:u.grp, dur:d, lo:u.parts.reduce((a, x) => a + x.lo * x.d, 0) / d, hi:u.parts.reduce((a, x) => a + Math.min(x.hi, 1.9) * x.d, 0) / d, sprint:!u.grp && u.parts[0].lo >= 1.5}; });
}
function analyze(steps, fam, st, ftp){
  const units = workUnits(steps, fam), cache = {};
  const sm = win => cache[win] || (cache[win] = smooth(st.W, win));
  let cur = 0;
  for(const u of units){
    const win = u.grp ? Math.round(Math.min(60, Math.max(20, u.dur / 6))) : Math.round(Math.max(3, Math.min(30, u.dur * .1)));
    const S2 = sm(win), thr = ftp * ((u.grp ? .45 : .5) + u.lo) / 2, gapOk = Math.max(5, Math.min(20, u.dur * .1));
    const limit = cur === 0 ? st.T : Math.min(st.T, cur + 1200 + 2 * u.dur); let t = cur, found = null;
    while(t < limit && !found){
      while(t < limit && S2[t] < thr) t++;
      if(t >= limit) break;
      let a = t, b = t;
      while(b < st.T){ if(S2[b] >= thr){ b++; continue; } let g = b; while(g < st.T && g - b <= gapOk && S2[g] < thr) g++; if(g < st.T && S2[g] >= thr && g - b <= gapOk) b = g; else break; }
      let len = b - a;
      if(len >= Math.max(3, .5 * u.dur)){
        if(len > 1.5 * u.dur){ b = a + Math.round(u.dur * 1.05); len = b - a; }
        const w = avgOf(st.W, a, b);
        if(w >= .85 * u.lo * ftp){ found = {a, b, w}; break; }
      }
      t = b + 1;
    }
    if(!found) continue;
    const {a, b, w} = found, len = b - a, half = a + Math.floor(len / 2), endN = Math.max(5, Math.min(30, Math.round(len * .25)));
    u.len = len; u.w = Math.round(w);
    u.hrA = st.hasHr ? Math.round(avgOf(st.H, half, b, true)) || null : null;
    u.hrE = st.hasHr ? Math.round(avgOf(st.H, b - endN, b, true)) || null : null;
    u.cad = Math.round(avgOf(st.C, a, b, true)) || null;
    if(len >= 120 && !u.grp){ const f1 = avgOf(st.W, a + Math.round(len * .1), half), f2 = avgOf(st.W, half, b); u.fade = f1 ? Math.round(f2 / f1 * 1000) / 1000 : null; }
    cur = b;
  }
  const last = [...units].reverse().find(u => u.len && !u.grp && !u.sprint);
  let extra = 0;
  if(last && units[units.length - 1].len){
    const win = Math.round(Math.max(3, Math.min(30, last.dur * .1))), S2 = sm(win), thr = ftp * (.5 + last.lo) / 2;
    let t = cur;
    while(t < st.T && extra < 6){
      while(t < st.T && S2[t] < thr) t++;
      let b = t; while(b < st.T && S2[b] >= thr) b++;
      if(b - t >= .7 * last.dur && avgOf(st.W, t, b) >= .9 * last.lo * ftp) extra++;
      else if(b >= st.T) break;
      t = b + 1;
    }
  }
  units.extra = extra;
  return units;
}
/* Bestwerte (20 Min., 60 Min.) der Fahrten der letzten 6 Wochen für FTP-Hinweise und den Test-Verzicht */
async function scanPerf(){
  const cutoff = addDays(today(), -42);
  for(const a of SV.acts){
    if(!RIDE.has(a.sport_type) || !a.devW || a.summary.moving_time < 1200 || actDate(a) < cutoff || SV_PERF[a.id]) continue;
    try{ const st = streamsOf(await getStreams(a.id)); SV_PERF[a.id] = st ? {p20:Math.round(bestAvg(st.W, 1200)), p60:Math.round(bestAvg(st.W, 3600))} : {p20:0, p60:0}; store.set(SVK.perf, SV_PERF); }
    catch(e){ if(e.code) break; }
  }
  evalFtp(); evalTests(); render();
}
function evalFtp(){
  const last = ST.ftpLog.length ? ST.ftpLog[ST.ftpLog.length - 1].date : '2000-01-01', lastD = isoToDate(last);
  let best = null;
  for(const a of SV.acts){
    const pf = SV_PERF[a.id]; if(!pf || actDate(a) <= lastD || ST.dismiss.includes(String(a.id))) continue;
    const c = [{est:Math.round(pf.p20 * .95), how:`20 Minuten mit Ø ${pf.p20} W`}, {est:pf.p60, how:`eine Stunde mit Ø ${pf.p60} W`}].filter(x => x.est > 0).sort((x, y) => y.est - x.est)[0];
    if(c && (!best || c.est > best.est)) best = Object.assign({a}, c);
  }
  SV.ftpHint = best && best.est >= state.ftp + 3 ? best : null;
}
function evalTests(){
  let changed = false;
  for(const w of TESTS){
    if(flagVal('waive', String(w))) continue;
    const td = sessDate(w, 'di'), from = addDays(td, -21);
    if(today() < from) continue;
    let best = null;
    for(const a of SV.acts){ const d = actDate(a); if(d < from || d >= td) continue; const pf = SV_PERF[a.id]; if(!pf) continue;
      if(pf.p20 >= state.ftp && (!best || pf.p20 > best.p20)) best = {id:String(a.id), name:a.name, date:String(a.start_local).slice(0, 10), p20:pf.p20}; }
    if(best){ ST.waive[String(w)] = {v:best, t:Date.now()}; changed = true; }
  }
  if(changed) persist();
}
async function evalScan(){
  if(SV.evalBusy) return;
  SV.evalBusy = true; let changed = false;
  const ids = Object.keys(SV.match).map(id => { const [w, k] = id.split('-'); return {id, w:+w, k}; }).sort((a, b) => sk(a.w, a.k) - sk(b.w, b.k));
  for(const {id, w, k} of ids){
    const a = SV.match[id], old = ST.ev[id] && ST.ev[id].v;
    if(old && old.act === String(a.id)) continue;
    const s = sessions(w).find(x => x.key === k);
    if(!s || !s.fam || s.soft) continue;
    let st;
    try{ st = streamsOf(await getStreams(a.id)); }catch(e){ if(e.code) break; continue; }
    const base = {fam:s.fam, variant:s.variant ? s.variant.id : null, act:String(a.id), ftp:state.ftp, date:String(a.start_local || '').slice(0, 10)};
    const un = st ? analyze(s.steps, s.fam, st, state.ftp) : null;
    ST.ev[id] = {v:st ? Object.assign(base, {units:un, extra:un.extra || 0, man:s.man || 0, hr:st.hasHr}) : Object.assign(base, {none:true}), t:Date.now()};
    changed = true;
  }
  SV.evalBusy = false;
  if(changed){ persist(); render(); }
}

/* ---------- Anzeige ---------- */
const RPEOPT = [[5, 'locker'], [7, 'fordernd'], [8, 'hart'], [9, 'sehr hart'], [10, 'am Limit']];
function evalCard(w, s){
  const id = `${w}-${s.key}`, e = ST.ev[id] && ST.ev[id].v;
  if(!e) return '';
  if(e.none) return '<p class="muted small" style="margin:0">Diese Fahrt hat keine Wattdaten, deshalb gibt es keine Auswertung der Intervalle.</p>';
  const x = evDecisions().find(o => o.id === id); if(!x) return '';
  const d = x.d, rpe = flagVal('rpe', id), F = e.ftp;
  const rows = e.units.map(u => { const ok = u.len && u.w >= (u.sprint ? .9 : .97) * u.lo * F;
    return `<tr><td>${esc(u.label)}</td><td class="num r">${u.sprint ? `über ${Math.round(u.lo * F)}` : `${Math.round(u.lo * F)}–${Math.round(u.hi * F)}`}</td>
      <td class="w num r">${u.len ? u.w + ' W' : '–'}</td><td class="num r">${u.hrE || '–'}</td><td class="r">${!u.len ? '<span class="muted">fehlt</span>' : ok ? '<span class="done">✓</span>' : '<span style="color:var(--th)">unter Ziel</span>'}</td></tr>`; }).join('');
  const next = d.delta > 0 ? `Nächstes Mal ${FAMNAME[e.fam]}: + ${LVLTXT[e.fam]}.` : d.delta < 0 ? `Nächstes Mal ${FAMNAME[e.fam]}: − ${LVLTXT[e.fam]}.` : `Nächstes Mal ${FAMNAME[e.fam]}: gleiche Stufe.`;
  const col = {good:'var(--ok)', bad:'var(--th)', mid:'var(--warn)'}[d.cls] || 'var(--l2)';
  return `<div class="evhead"><span class="pill" style="color:${col}">${d.verdict}</span><span class="small">${next}</span></div>
    <ul class="why">${(d.why || []).map(t => `<li>${t}</li>`).join('')}</ul>
    <div class="rpe"><span class="muted small">Wie hart war's?</span>${RPEOPT.map(([v, t]) => `<button data-rpe="${v}" aria-pressed="${rpe === v}">${t}</button>`).join('')}</div>
    <div class="scroll"><table><thead><tr><th>Abschnitt</th><th class="r">Ziel W</th><th class="r">Ist</th><th class="r">Puls</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function stravaCard(w, s){
  if(s.rest || s.camp) return '';
  const a = stravaMatch(w, s.key);
  if(!a) return '';
  const kv = [`<span><b>${fmtLen(a.summary.moving_time)}</b>Fahrzeit</span>`];
  if(a.avgW) kv.push(`<span><b>${Math.round(a.avgW)} W</b>Ø (${Math.round(a.avgW / state.ftp * 100)} % FTP)</span>`);
  if(a.avgHr) kv.push(`<span><b>${Math.round(a.avgHr)}</b>Ø Puls</span>`);
  if(a.avgCad) kv.push(`<span><b>${Math.round(a.avgCad)}</b>U/min</span>`);
  const ev = s.fam ? (evalCard(w, s) || (SV.evalBusy ? '<p class="muted small" style="margin:0">Intervalle werden ausgewertet …</p>' : '')) : '';
  return `<div class="card"><div class="sv-head"><h3>Ist-Werte aus Strava</h3><a class="small" href="https://www.strava.com/activities/${encodeURIComponent(a.id)}" target="_blank" rel="noopener">${esc(a.name)} ›</a></div>
    <div class="kv num">${kv.join('')}</div>${ev}</div>`;
}
function svHints(){
  const out = [];
  const h = SV.ftpHint;
  if(h) out.push({id:'ftp', txt:`Am ${fmtDL(actDate(h.a))} bist du ${h.how} gefahren. Das spricht für eine FTP von etwa <b>${h.est} W</b>.`, yes:`Auf ${h.est} W`, no:'Ignorieren'});
  const t = today(), cw = weekOfDate(t);
  if(SV.status === 'ready' && SV.lastRide && cw >= 1 && cw <= WEEKS && !isSoft(cw)){ const gap = Math.round((t - SV.lastRide) / DAY);
    if(gap >= 10) out.push({id:'soft', txt:`Seit ${gap} Tagen keine Radfahrt in Strava. Krank oder unterwegs gewesen? Dann diese Woche sanft einsteigen.`, yes:'Sanft einsteigen'}); }
  return out;
}
function svLine(){
  const c = svCfg(), t = svTok();
  if(!c || !t) return `<b>Strava ist noch nicht verbunden.</b> <button class="linkbtn" id="svSetup">Einrichten</button>`;
  const when = SV.storedAt ? new Date(SV.storedAt).toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'}) : '';
  const txt = {loading:'Strava lädt …', ready:`Strava · Stand ${when}`, error:`Strava-Fehler: ${esc(SV.err)}`, needauth:'Strava neu anmelden'}[SV.status] || `Strava · Stand ${when}`;
  return `${txt}${SV.evalBusy ? ' · werte aus …' : ''} · <button class="linkbtn" id="svRefresh">${SV.status === 'needauth' ? 'Anmelden' : 'Aktualisieren'}</button> · <button class="linkbtn" id="svSetup">Einstellungen</button>`;
}
function bindSv(){
  const on = (id, fn) => { const x = $(id); if(x) x.onclick = fn; };
  on('svSetup', openStravaSetup);
  on('svRefresh', () => { if(SV.status === 'needauth') svAuthorize(); else stravaLoad(); });
  document.querySelectorAll('[data-hint]').forEach(b => b.onclick = () => {
    const [id, ans] = b.dataset.hint.split(':');
    if(id === 'ftp'){ const h = SV.ftpHint; SV.ftpHint = null; if(ans === 'yes') setFtp(h.est, `aus dem Training: ${h.how} am ${fmtD(actDate(h.a))}`); else { ST.dismiss.push(String(h.a.id)); persist(); render(); } }
    if(id === 'soft'){ setFlag('soft', weekOfDate(today()), true); render(); }
  });
  document.querySelectorAll('[data-rpe]').forEach(b => b.onclick = () => { const id = `${state.week}-${state.key}`, v = +b.dataset.rpe; setFlag('rpe', id, flagVal('rpe', id) === v ? null : v); render(); });
}
function openStravaSetup(){
  const c = svCfg() || {id:'', secret:''};
  $('dlg').innerHTML = `<div class="dlg-box"><h3>Strava verbinden</h3>
    <p class="small muted" style="margin:0">Einmalig pro Gerät, etwa 5 Minuten. Die Schlüssel bleiben nur auf diesem Gerät gespeichert.</p>
    <ol class="check small">
      <li>Öffne <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener">strava.com/settings/api</a> und melde dich an.</li>
      <li>Lege eine Anwendung an: Name <b>Radtraining</b>, Kategorie <b>Training</b>, Website <b>${esc(APP_URL)}</b>, Autorisierungs-Callback-Domain <b>${esc(location.host)}</b>. Verlangt Strava ein Logo, lade irgendein Bild hoch.</li>
      <li>Kopiere <b>Client-ID</b> und <b>Client-Secret</b> hier hinein.</li>
    </ol>
    <input id="svId" inputmode="numeric" placeholder="Client-ID" value="${esc(c.id)}" class="field">
    <input id="svSecret" placeholder="Client-Secret" value="${esc(c.secret)}" class="field" autocomplete="off">
    <div id="svMsg" class="muted small"></div>
    <div class="dlg-btns"><button class="ghostbtn" id="svNo">Abbrechen</button><button class="bigbtn" id="svGo">Verbinden</button></div>
    <details class="small"><summary class="muted">Alten Stand aus der Claude-Version übernehmen</summary><p class="muted">Einmalig, damit bisherige Auswertungen und Einstellungen erhalten bleiben: im Radklassiker Trainer auf claude.ai „Für Bluetooth-App kopieren“, dann hier <button class="linkbtn" id="svImp">einfügen</button>.</p></details>
    ${svTok() ? '<button class="linkbtn small" id="svOff" style="align-self:flex-start;color:var(--bad)">Strava auf diesem Gerät trennen</button>' : ''}</div>`;
  $('dlg').hidden = false;
  $('svNo').onclick = () => { $('dlg').hidden = true; };
  $('svImp').onclick = openImport;
  const off = $('svOff'); if(off) off.onclick = () => { store.set(SVK.tok, null); SV.status = 'needauth'; $('dlg').hidden = true; render(); };
  $('svGo').onclick = () => {
    const id = $('svId').value.trim(), secret = $('svSecret').value.trim();
    if(!/^\d+$/.test(id) || secret.length < 20){ $('svMsg').textContent = 'Bitte Client-ID (nur Ziffern) und das vollständige Client-Secret eintragen.'; return; }
    store.set(SVK.cfg, {id, secret}); svAuthorize();
  };
}
