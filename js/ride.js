/* ================= Eigene Aufzeichnung: speichern, als Datei sichern, zu Strava hochladen =================
   Jede Sekunde im Timer: Uhrzeit, Watt, Trittfrequenz, Puls. Die letzten 8 Fahrten bleiben auf diesem Gerät.
   Nach dem Abhaken prüft die App, ob in Strava eine Fahrt aus derselben Zeit liegt (z. B. von der Polar).
   Fehlt sie, kann die eigene Aufzeichnung als TCX-Datei gesichert oder direkt zu Strava hochgeladen werden. */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function showToast(msg){
  let el = document.getElementById('toast');
  if(!el){ el = document.createElement('div'); el.id = 'toast';
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:90vw;padding:10px 16px;border-radius:12px;background:rgba(20,20,20,.9);color:#fff;font-size:15px;z-index:9999;transition:opacity .4s';
    document.body.appendChild(el); }
  el.textContent = msg; el.style.opacity = '1'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, 5000);
}
const RIDES_KEY = 'rides1', RIDES_MAX = 8;
const R = {cur:null, saveAt:0, busy:{}};
const ridesAll = () => store.get(RIDES_KEY, []);
function ridesSave(list){ store.set(RIDES_KEY, list.slice(-RIDES_MAX)); }
/* neueste Aufzeichnung einer Einheit (mindestens 5 Min.) */
function rideFor(w, k){ const id = `${w}-${k}`; return ridesAll().filter(r => r.sid === id && r.s.length >= 300).pop() || null; }
function rideStart(){ R.cur = null; }
function rideSample(p, c, h){
  const now = Date.now();
  if(!R.cur){ R.cur = {rid:`${T.sess.w}-${T.sess.key}@${now}`, sid:`${T.sess.w}-${T.sess.key}`, title:T.sess.title, w:T.sess.w, start:now, s:[], up:null};
    const l = ridesAll(); l.push(R.cur); ridesSave(l); }
  R.cur.s.push([Math.round((now - R.cur.start) / 1000), p == null ? null : Math.round(p), c ? Math.round(c) : null, h ? Math.round(h) : null]);
  if(now - R.saveAt > 20000) rideFlush();
}
function rideFlush(){
  if(!R.cur) return; R.saveAt = Date.now();
  const l = ridesAll(), i = l.findIndex(r => r.rid === R.cur.rid);
  if(i >= 0) l[i] = R.cur; else l.push(R.cur);
  ridesSave(l);
}
function rideUpdate(rid, patch){ const l = ridesAll(), r = l.find(x => x.rid === rid); if(!r) return null; Object.assign(r, patch); ridesSave(l); if(R.cur && R.cur.rid === rid) Object.assign(R.cur, patch); return r; }
const rideEnd = r => r.start + ((r.s.length ? r.s[r.s.length - 1][0] : 0) + 1) * 1000;
const rideSecs = r => r.s.length ? r.s[r.s.length - 1][0] + 1 : 0;

/* ---------- TCX ---------- */
function rideTCX(r){
  const iso = ms => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const ws = r.s.map(x => x[1]).filter(x => x != null), hs = r.s.map(x => x[3]).filter(x => x);
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const secs = rideSecs(r), kj = Math.round(avg(ws) * ws.length / 1000);
  const pts = r.s.map(([t, p, c, h]) => `<Trackpoint><Time>${iso(r.start + t * 1000)}</Time>${h ? `<HeartRateBpm><Value>${h}</Value></HeartRateBpm>` : ''}${c != null ? `<Cadence>${c}</Cadence>` : ''}${p != null ? `<Extensions><ns3:TPX><ns3:Watts>${p}</ns3:Watts></ns3:TPX></Extensions>` : ''}</Trackpoint>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:ns3="http://www.garmin.com/xmlschemas/ActivityExtension/v2">
<Activities><Activity Sport="Biking"><Id>${iso(r.start)}</Id>
<Lap StartTime="${iso(r.start)}"><TotalTimeSeconds>${secs}</TotalTimeSeconds><DistanceMeters>0</DistanceMeters><Calories>${kj}</Calories>${hs.length ? `<AverageHeartRateBpm><Value>${Math.round(avg(hs))}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${Math.max(...hs)}</Value></MaximumHeartRateBpm>` : ''}<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod>
<Track>
${pts}
</Track></Lap>
<Creator xsi:type="Device_t" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><Name>Radklassiker Trainer</Name></Creator>
</Activity></Activities></TrainingCenterDatabase>`;
}
const rideFileName = r => { const d = new Date(r.start), p = n => String(n).padStart(2, '0');
  return `Radtraining ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}-${p(d.getMinutes())} ${String(r.title || '').replace(/[^\wäöüÄÖÜß .-]/g, '').trim()}.tcx`; };

/* Datei sichern: auf iPhone/iPad über das Teilen-Menü („In Dateien sichern“), sonst als Download */
async function rideDownload(r){
  const name = rideFileName(r), txt = rideTCX(r), blob = new Blob([txt], {type:'application/vnd.garmin.tcx+xml'});
  try{
    const f = new File([blob], name, {type:'application/vnd.garmin.tcx+xml'});
    if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:name}); return 'share'; }
  }catch(e){ if(e && e.name === 'AbortError') return 'abort'; }
  try{
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return 'download';
  }catch(e){}
  window.open('data:application/octet-stream;charset=utf-8,' + encodeURIComponent(txt)); return 'open';
}

/* ---------- Strava: Fahrt vorhanden? hochladen ---------- */
/* Eine Strava-Fahrt zählt als dieselbe, wenn sie sich mindestens 10 Min. mit der Aufzeichnung überschneidet. */
function rideInStrava(r){
  if(r.up && r.up.act) return SV.acts.find(a => String(a.id) === String(r.up.act)) || {id:r.up.act, name:'hochgeladen'};
  const s = r.start, e = rideEnd(r);
  return SV.acts.find(a => { if(!RIDE.has(a.sport_type)) return false; const as = actStart(a), ae = as + ((a.summary && (a.summary.elapsed_time || a.summary.moving_time)) || 0) * 1000;
    return Math.min(e, ae) - Math.max(s, as) >= 600000; }) || null;
}
const svCanWrite = () => /activity:write/.test(store.get('sv_scope', ''));
async function rideUpload(r){
  let t = svTok(); if(!t) throw Object.assign(new Error('Strava ist nicht verbunden'), {code:'auth'});
  if(!svCanWrite()) throw Object.assign(new Error('Strava hat noch kein Schreibrecht'), {code:'scope'});
  if(t.exp * 1000 < Date.now() + 60000) t = await svToken({grant_type:'refresh_token', refresh_token:t.refresh});
  const fd = new FormData();
  fd.append('file', new Blob([rideTCX(r)], {type:'application/xml'}), rideFileName(r));
  fd.append('data_type', 'tcx'); fd.append('name', r.title || 'Radtraining'); fd.append('trainer', '1');
  fd.append('description', 'Aufgezeichnet mit dem Radklassiker Trainer (Assioma + Puls), Uhr nicht gestartet.');
  fd.append('external_id', 'radtraining-' + r.rid.replace(/[^\w-]/g, '-'));
  let res = await fetch('https://www.strava.com/api/v3/uploads', {method:'POST', headers:{Authorization:'Bearer ' + t.access}, body:fd});
  if(res.status === 401 || res.status === 403){ store.set('sv_scope', ''); throw Object.assign(new Error('Strava verlangt eine neue Freigabe mit Schreibrecht'), {code:'scope'}); }
  let j = await res.json().catch(() => ({}));
  if(!res.ok) throw new Error((j && (j.error || j.message)) || ('HTTP ' + res.status));
  for(let i = 0; i < 30 && !j.activity_id && !j.error; i++){
    await sleep(2000);
    const q = await fetch('https://www.strava.com/api/v3/uploads/' + j.id, {headers:{Authorization:'Bearer ' + t.access}});
    j = await q.json().catch(() => j);
  }
  if(j.error){ const dup = /duplicate/i.test(j.error), m = /activities\/(\d+)/.exec(j.error);
    if(dup){ rideUpdate(r.rid, {up:{act:m ? m[1] : null, at:Date.now(), dup:true}}); return {dup:true, act:m ? m[1] : null}; }
    throw new Error(j.error); }
  if(!j.activity_id) throw new Error('Strava verarbeitet die Datei noch. In ein paar Minuten nachsehen.');
  rideUpdate(r.rid, {up:{act:String(j.activity_id), at:Date.now()}});
  return {act:String(j.activity_id)};
}
function svAuthorizeWrite(){ store.set('sv_wantwrite', true); svAuthorize(); }

/* ---------- Anzeige in der Einheit ---------- */
function rideRow(w, k){
  const r = rideFor(w, k); if(!r) return '';
  const len = fmtLen(rideSecs(r)), when = `${fmtDL(new Date(r.start))}, ${new Date(r.start).toTimeString().slice(0, 5)} Uhr`;
  const busy = R.busy[r.rid];
  if(busy) return `<div class="row plain"><span class="rt"><b>${esc(busy)}</b><span>Eigene Aufzeichnung · ${when} · ${len}</span></span></div>`;
  const msg = R.msg && R.msg.rid === r.rid ? `<span style="color:var(--th)">${esc(R.msg.t)}</span>` : '';
  const files = `<button class="row plain" data-ride="dl"><span class="rt"><b>Aufzeichnung als Datei sichern</b><span>TCX mit Watt, Puls und Trittfrequenz · ${when} · ${len}</span>${msg}</span><span class="chev">↓</span></button>`;
  if(r.up && r.up.act) return `<a class="row plain" href="https://www.strava.com/activities/${encodeURIComponent(r.up.act)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="rt"><b>Aufzeichnung ist in Strava</b><span>${r.up.dup ? 'War schon vorhanden' : 'Von der App hochgeladen'} · öffnen</span></span><span class="done">✓</span></a>${files}`;
  if(!isDoneManual(w, k)) return files;
  if(!svTok()) return `<div class="row plain"><span class="rt"><b>Strava-Abgleich nicht möglich</b><span>Strava ist auf diesem Gerät nicht verbunden. Datei sichern und auf strava.com/upload hochladen.</span></span></div>${files}`;
  if(SV.status === 'loading') return `<div class="row plain"><span class="rt"><b>Prüfe, ob die Fahrt in Strava ist …</b></span></div>${files}`;
  if(SV.status !== 'ready') return files;
  if(rideInStrava(r)) return files;
  const up = svCanWrite() ? `<button class="row plain" data-ride="up"><span class="rt"><b>Eigene Aufzeichnung zu Strava hochladen</b><span>Als Indoor-Fahrt „${esc(r.title)}“</span>${msg}</span><span class="chev">↑</span></button>`
    : `<button class="row plain" data-ride="auth"><span class="rt"><b>Hochladen erlauben</b><span>Einmalig: Strava fragt, ob die App Fahrten anlegen darf</span>${msg}</span><span class="chev">›</span></button>`;
  return `<div class="row plain"><span class="rt"><b style="color:var(--th)">Diese Fahrt fehlt in Strava</b><span>Keine Strava-Fahrt aus der Zeit ${when.split(', ')[1]} gefunden. Uhr nicht gestartet? Falls die Polar noch synchronisiert: <button class="linkbtn" data-ride="check">nochmal prüfen</button></span></span></div>${up}${files}`;
}
function bindRide(){
  document.querySelectorAll('[data-ride]').forEach(b => b.onclick = async ev => {
    ev.preventDefault();
    const r = rideFor(state.week, state.key); if(!r) return;
    const what = b.dataset.ride; R.msg = null;
    if(what === 'check'){ stravaLoad(); return; }
    if(what === 'auth'){ svAuthorizeWrite(); return; }
    if(what === 'dl'){ await rideDownload(r); return; }
    if(what === 'up'){
      R.busy[r.rid] = 'Lade zu Strava hoch …'; render();
      try{ const x = await rideUpload(r); delete R.busy[r.rid];
        if(typeof showToast === 'function') showToast(x.dup ? 'Die Fahrt war schon in Strava.' : 'Hochgeladen. Strava wertet sie gleich aus.');
        await stravaLoad();
      }catch(e){ delete R.busy[r.rid]; R.msg = {rid:r.rid, t:e.message}; if(e.code === 'scope') store.set('sv_scope', ''); }
      render();
    }
  });
}
