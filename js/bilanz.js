/* ================= Krafteinheiten aus Strava ================= */
const KRAFT_TYPES = new Set(['WeightTraining', 'Workout', 'Crossfit', 'HighIntensityIntervalTraining']);
SV.kraft = {};
function indexKraft(){
  SV.kraft = {};
  const acts = SV.acts.filter(a => KRAFT_TYPES.has(a.sport_type) && a.summary.moving_time >= 300);
  const used = new Set();
  for(let w = 1; w <= WEEKS; w++){
    const from = addDays(weekStart(w), -1).getTime(), to = addDays(weekStart(w), 8).getTime();
    const pool = acts.filter(a => !used.has(a.id) && actStart(a) >= from && actStart(a) < to);
    if(!pool.length) continue;
    const pick = (K, day) => {
      const named = pool.find(a => !used.has(a.id) && new RegExp(`kraft\\s*${K}\\b|\\b${K}\\b`, 'i').test(a.name));
      const ref = sessDate(w, day).getTime() + 18 * 3600000;
      const a = named || pool.filter(x => !used.has(x.id)).sort((x, y) => Math.abs(actStart(x) - ref) - Math.abs(actStart(y) - ref))[0];
      if(a && Math.abs(actStart(a) - ref) < 4 * DAY){ SV.kraft[`${w}-${K}`] = a; used.add(a.id); }
    };
    pick('A', 'di'); pick('B', 'do');
  }
}
const kraftStrava = (w, K) => SV.kraft[`${w}-${K}`] || null;
function kraftDone(w, K){
  if(kraftStrava(w, K)) return true;
  const n = STRENGTH[K].ex.length; let d = 0;
  for(let i = 0; i < n; i++) if(flagVal('done', `k${w}-${K}-${i}`)) d++;
  return d === n;
}

/* ================= Auswertung ================= */
const CH = {a:'#f26d10', b:'#3aa8e0'};
function bilanzData(){
  const t = today(), cw = Math.max(1, Math.min(WEEKS, weekOfDate(t)));
  const weeks = [];
  let plan = 0, done = 0, kPlan = 0, kDone = 0, streak = 0, hours = 0;
  for(let w = 1; w <= WEEKS; w++){
    const ss = w === 9 ? [] : sessions(w).filter(s => !s.bonus && !s.rest && !s.race && sessDate(w, s.key) <= t && !isSkipped(w, s.key));
    const d = ss.filter(s => isDone(w, s.key)).length;
    const ks = w > cw ? [] : ['A', 'B'].filter(K => setsFor(w) && ((K === 'A' && tuesday(w).strength) || (K === 'B' && thursday(w).strength)) && sessDate(w, K === 'A' ? 'di' : 'do') <= t);
    const kd = ks.filter(K => kraftDone(w, K)).length;
    const wk = SV.week[w] || {ride:0, rides:0};
    weeks.push({w, plan:ss.length, done:d, kPlan:ks.length, kDone:kd, ride:wk.ride / 3600, past:w <= cw, cur:w === cw,
      planH:w === 9 ? 0 : sessions(w).filter(s => !s.bonus && !s.race).reduce((a, s) => a + total(s.steps), 0) / 3600});
    if(w <= cw){ plan += ss.length; done += d; kPlan += ks.length; kDone += kd; hours += wk.ride / 3600; }
  }
  for(let w = cw; w >= 1; w--){ const x = weeks[w - 1]; if(x.plan && x.done === x.plan) streak++; else if(x.plan && w < cw) break; }
  const ftp = ST.ftpLog.map(e => ({d:isoToDate(e.date), v:e.ftp, src:e.src}));
  const est = SV.acts.filter(a => SV_PERF[a.id] && SV_PERF[a.id].p20 > 0).map(a => ({d:actDate(a), v:Math.round(SV_PERF[a.id].p20 * .95), name:a.name}));
  const ev = evDecisions();
  const ef = ev.filter(x => x.d.ef && HRFAM.has(x.ev.fam)).map(x => ({d:isoToDate(x.ev.date || '2026-11-09'), v:x.d.ef, fam:x.ev.fam, w:x.w}));
  return {cw, weeks, plan, done, kPlan, kDone, streak, hours, ftp, est, ev, ef};
}
function verdictText(D){
  const out = [];
  const q = D.plan ? D.done / D.plan : null, kq = D.kPlan ? D.kDone / D.kPlan : null;
  if(q === null) out.push('Noch keine Einheiten fällig. Die Bewertung beginnt mit der ersten Woche.');
  else if(q >= .9) out.push(`<b>Sehr konsequent:</b> ${D.done} von ${D.plan} geplanten Radeinheiten erledigt (${Math.round(q * 100)} %). Genau das ist laut deiner Strava-Historie der größte Hebel.`);
  else if(q >= .75) out.push(`<b>Gut dabei:</b> ${D.done} von ${D.plan} Radeinheiten erledigt (${Math.round(q * 100)} %). Wenn eine ausfällt, lieber die harte Einheit nachholen als die lange.`);
  else out.push(`<b>Hier ist Luft:</b> ${D.done} von ${D.plan} Radeinheiten erledigt (${Math.round(q * 100)} %). Dranbleiben bringt mehr als jede Detailoptimierung, letzten Winter fehlten ganze Wochen.`);
  if(kq !== null) out.push(kq >= .8 ? `<b>Kraft:</b> ${D.kDone} von ${D.kPlan} Einheiten, das trägt am Feldberg.` : `<b>Kraft:</b> erst ${D.kDone} von ${D.kPlan} Einheiten. Schon 15 Minuten direkt nach dem Rad zählen.`);
  const last = D.ftp[D.ftp.length - 1], first = D.ftp[0];
  if(last && first && last.v !== first.v) out.push(`<b>FTP:</b> von ${first.v} auf ${last.v} W (${last.v > first.v ? '+' : ''}${last.v - first.v} W).`);
  const bestEst = D.est.filter(x => x.d > (last ? last.d : START)).sort((a, b) => b.v - a.v)[0];
  if(bestEst && last && bestEst.v >= last.v + 3) out.push(`<b>Mehr drin:</b> Deine beste 20-Minuten-Leistung seit dem letzten Test spricht für etwa ${bestEst.v} W FTP.`);
  if(D.ef.length >= 4){
    const h = Math.floor(D.ef.length / 2), a = D.ef.slice(0, h).reduce((s, x) => s + x.v, 0) / h, b = D.ef.slice(h).reduce((s, x) => s + x.v, 0) / (D.ef.length - h), ch = (b / a - 1) * 100;
    out.push(ch >= 2 ? `<b>Ausdauer wächst:</b> In den Intervallen trittst du pro Herzschlag ${Math.round(ch)} % mehr Watt als zu Beginn. Gleiche Leistung kostet dich weniger Puls.` :
      ch <= -3 ? `<b>Achtung:</b> Pro Herzschlag kommen zuletzt ${Math.round(-ch)} % weniger Watt an als zu Beginn. Das kann Müdigkeit, Wärme oder ein Infekt sein. Eine ruhigere Woche hilft oft.` :
      '<b>Ausdauer stabil:</b> Watt pro Herzschlag in den Intervallen sind etwa gleich geblieben. Normal in der Grundlagenphase, der Effekt kommt mit den Wochen.');
  } else out.push('<b>Puls-Effizienz:</b> Für einen Trend braucht die App mindestens vier ausgewertete Intervall-Einheiten mit Puls.');
  const v = D.ev.reduce((o, x) => (o[x.d.cls] = (o[x.d.cls] || 0) + 1, o), {});
  if(D.ev.length) out.push(`<b>Intervalle:</b> ${D.ev.length} ausgewertet: ${v.good || 0}× gesteigert, ${v.mid || 0}× gehalten, ${v.bad || 0}× zurückgenommen.`);
  return out;
}
function renderBilanz(){
  const D = bilanzData(), q = D.plan ? Math.round(D.done / D.plan * 100) : 0;
  const famRows = Object.keys(FAMNAME).filter(f => D.ev.some(x => x.ev.fam === f)).map(f => {
    const l = levelFor(f, D.cw + 1, 'di'), n = D.ev.filter(x => x.ev.fam === f).length;
    return `<div class="row plain"><span class="rt"><b>${FAMNAME[f]}</b><span>${n}× ausgewertet</span></span><span class="pill ${l > 0 ? 'up' : l < 0 ? 'down' : ''}">${l > 0 ? '+' + l : l < 0 ? '−' + (-l) : '±0'} Stufen</span></div>`; }).join('');
  const evRows = D.ev.slice().reverse().map(x => { const s = sessions(x.w).find(y => y.key === x.k);
    const col = {good:'var(--ok)', bad:'var(--th)', mid:'var(--warn)'}[x.d.cls] || 'var(--l2)';
    return `<button class="row plain" data-go="${x.w}-${x.k}"><span class="rt"><b>${s ? esc(s.title) : FAMNAME[x.ev.fam]}</b><span>Woche ${x.w} · ${x.d.hits}/${x.d.planned} im Ziel${x.d.ef ? ` · ${de1(x.d.ef)} W pro Schlag` : ''}</span></span><span class="pill" style="color:${col}">${x.d.verdict}</span><span class="chev">›</span></button>`; }).join('');
  const noSv = !svTok() ? `<div class="hint">Die Werte aus Strava (Radstunden, Bestwerte, Auswertungen) erscheinen, sobald Strava verbunden ist. <button class="linkbtn" id="biSv">Strava einrichten</button></div>` : '';
  $('view').innerHTML = `<div><h2 class="h2">Auswertung</h2><div class="muted">Stand ${fmtDL(today())} · Woche ${D.cw} von ${WEEKS}</div></div>${noSv}
    <div class="kgrid">
      <div class="kpi2"><small>Radeinheiten</small><b class="num">${D.done}<small>/${D.plan}</small></b><span>${q} % erledigt</span></div>
      <div class="kpi2"><small>Kraft</small><b class="num">${D.kDone}<small>/${D.kPlan}</small></b><span>Einheiten</span></div>
      <div class="kpi2"><small>Rad seit Start</small><b class="num">${de1(D.hours)}<small> h</small></b><span>laut Strava</span></div>
      <div class="kpi2"><small>Serie</small><b class="num">${D.streak}<small> ${D.streak === 1 ? 'Woche' : 'Wochen'}</small></b><span>alles erledigt</span></div>
    </div>
    <div class="card"><h3>Bewertung</h3><ul class="assess">${verdictText(D).map(x => `<li>${x}</li>`).join('')}</ul>
      <p class="muted small" style="margin:8px 0 0">Berechnet aus deinen Haken und den Strava-Daten. Die FTP-Schätzung ist 95 % der besten 20 Minuten, kein Test.</p></div>
    <div class="card"><div class="sv-head"><h3>Radstunden pro Woche</h3><span class="muted small">Balken = gefahren · Strich = Plan indoor</span></div><div class="fig" id="figWeeks"></div></div>
    <div class="card"><div class="sv-head"><h3>FTP</h3><span class="legend"><span><i style="background:${CH.a}"></i>FTP im Plan</span><span><i style="background:${CH.b}"></i>Schätzung aus Fahrten</span></span></div><div class="fig" id="figFtp"></div></div>
    <div class="card"><div class="sv-head"><h3>Watt pro Herzschlag</h3><span class="muted small">in Intervall-Einheiten, höher ist besser</span></div><div class="fig" id="figEf"></div></div>
    ${famRows ? `<div><div class="ghead"><h3>Stand je Trainingsart</h3></div><div class="group">${famRows}</div></div>` : ''}
    ${evRows ? `<div><div class="ghead"><h3>Alle Auswertungen</h3><span class="muted">${D.ev.length}</span></div><div class="group">${evRows}</div></div>` : ''}`;
  const on = (id, fn) => { const x = $(id); if(x) x.onclick = fn; };
  on('biSv', openStravaSetup);
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [w, k] = b.dataset.go.split('-'); state.week = +w; state.key = k; state.tab = 'training'; render(); window.scrollTo(0, 0); });
  drawBilanz(D);
}
/* Diagramme in echter Pixelgröße zeichnen und bei Größenänderung neu */
let biRO = null;
function drawBilanz(D){
  const draws = [['figWeeks', el => figWeeks(el, D)], ['figFtp', el => figFtp(el, D)], ['figEf', el => figEf(el, D)]];
  if(biRO) biRO.disconnect();
  biRO = new ResizeObserver(() => draws.forEach(([id, f]) => { const el = $(id); if(el) f(el); }));
  draws.forEach(([id]) => { const el = $(id); if(el) biRO.observe(el); });
}
function axisY(Wd, H, pad, lo, hi, ticks, fmtv){
  return ticks.map(v => { const y = pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo)); return `<line class="g" x1="${pad.l}" x2="${Wd - pad.r}" y1="${y}" y2="${y}"/><text x="${pad.l - 6}" y="${y + 4}" text-anchor="end">${fmtv(v)}</text>`; }).join('');
}
function figWeeks(el, D){
  const Wd = el.clientWidth, H = 200, pad = {l:30, r:6, t:12, b:24}, n = WEEKS;
  const hi = Math.max(3, Math.ceil(Math.max(...D.weeks.map(x => Math.max(x.ride, x.planH))) + .5));
  const bw = (Wd - pad.l - pad.r) / n, y = v => pad.t + (H - pad.t - pad.b) * (1 - v / hi);
  let s = axisY(Wd, H, pad, 0, hi, [0, Math.round(hi / 2), hi], v => v + ' h');
  D.weeks.forEach((x, i) => {
    const cx = pad.l + i * bw, w = Math.max(2, bw - 3);
    if(x.past && x.ride > 0){ const yy = y(x.ride), h = y(0) - yy; s += `<path d="M${cx + 1.5} ${y(0)} V${yy + Math.min(4, h)} q0 -4 4 -4 h${w - 8} q4 0 4 4 V${y(0)}z" fill="${CH.a}" opacity="${x.cur ? 1 : .85}"><title>Woche ${x.w}: ${de1(x.ride)} h Rad, ${x.done}/${x.plan} Einheiten</title></path>`; }
    if(x.planH) s += `<line x1="${cx + 1.5}" x2="${cx + 1.5 + w}" y1="${y(x.planH)}" y2="${y(x.planH)}" stroke="#fff" stroke-opacity="${x.past ? .7 : .3}" stroke-width="2"><title>Woche ${x.w}: Plan indoor ${de1(x.planH)} h</title></line>`;
    if(x.cur) s += `<text x="${cx + bw / 2}" y="${H - 6}" text-anchor="middle" class="cur">${x.w}</text>`;
    else if(x.w === 1 || x.w % (Wd < 520 ? 6 : 4) === 0) s += `<text x="${cx + bw / 2}" y="${H - 6}" text-anchor="middle">${x.w}</text>`;
  });
  el.innerHTML = `<svg width="${Wd}" height="${H}" role="img" aria-label="Radstunden pro Woche">${s}</svg>`;
}
function timeFig(el, series, unit, label){
  const Wd = el.clientWidth, H = 200, pad = {l:40, r:56, t:14, b:24};
  const pts = series.flatMap(s => s.pts);
  if(pts.length < 2){ el.innerHTML = `<p class="muted small" style="margin:0">${label}</p>`; return; }
  const t0 = START.getTime(), t1 = Math.max(today().getTime(), ...pts.map(p => p.d.getTime())) + 3 * DAY;
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); const sp = Math.max(hi - lo, unit === 'W' ? 20 : .2); lo -= sp * .25; hi += sp * .25;
  const x = d => pad.l + (Wd - pad.l - pad.r) * (d.getTime() - t0) / (t1 - t0), y = v => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo));
  const f = v => unit === 'W' ? Math.round(v) + '' : de1(v);
  let s = axisY(Wd, H, pad, lo, hi, [lo + (hi - lo) * .1, (lo + hi) / 2, hi - (hi - lo) * .1], f);
  for(let m = 0; m < 7; m++){ const d = new Date(2026, 10 + m, 1); if(d.getTime() < t0 || d.getTime() > t1) continue; s += `<text x="${x(d)}" y="${H - 6}" text-anchor="middle">${d.toLocaleDateString('de-DE', {month:'short'})}</text>`; }
  series.forEach(se => {
    const P = se.pts.slice().sort((a, b) => a.d - b.d);
    if(se.step && P.length){ let d = `M${x(P[0].d)} ${y(P[0].v)}`; P.slice(1).forEach(p => { d += ` H${x(p.d)} V${y(p.v)}`; }); d += ` H${x(today())}`; s += `<path d="${d}" fill="none" stroke="${se.c}" stroke-width="2"/>`; }
    else if(se.line && P.length > 1) s += `<polyline points="${P.map(p => `${x(p.d)},${y(p.v)}`).join(' ')}" fill="none" stroke="${se.c}" stroke-width="2"/>`;
    P.forEach(p => { s += `<circle cx="${x(p.d)}" cy="${y(p.v)}" r="4.5" fill="${se.c}" stroke="#1c1c1e" stroke-width="2"><title>${fmtDL(p.d)}: ${f(p.v)} ${unit}${p.t ? ' · ' + esc(p.t) : ''}</title></circle><circle cx="${x(p.d)}" cy="${y(p.v)}" r="12" fill="transparent"><title>${fmtDL(p.d)}: ${f(p.v)} ${unit}${p.t ? ' · ' + esc(p.t) : ''}</title></circle>`; });
    const L = P[P.length - 1]; if(L) s += `<text x="${Math.min(se.step ? x(today()) : x(L.d), Wd - pad.r) + 6}" y="${y(L.v) + 4}" class="lab">${f(L.v)} ${unit}</text>`;
  });
  el.innerHTML = `<svg width="${Wd}" height="${H}" role="img" aria-label="${label}">${s}</svg>`;
}
function figFtp(el, D){ timeFig(el, [{c:CH.b, pts:D.est.map(p => ({d:p.d, v:p.v, t:p.name}))}, {c:CH.a, step:true, pts:D.ftp.map(p => ({d:p.d, v:p.v, t:p.src}))}], 'W', 'Noch zu wenig Daten für einen Verlauf.'); }
function figEf(el, D){ timeFig(el, [{c:CH.a, line:true, pts:D.ef.map(p => ({d:p.d, v:p.v, t:FAMNAME[p.fam] + ', Woche ' + p.w}))}], 'W/Schlag', 'Der Verlauf erscheint ab zwei ausgewerteten Intervall-Einheiten mit Puls.'); }
