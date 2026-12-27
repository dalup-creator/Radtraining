/* ================= Haken an Home Assistant melden =================
   Beim Abhaken schickt die App den Stand der aktuellen Woche an einen Webhook in
   Home Assistant (Automation „Rad: Haken aus der Trainings-App“). Die Karte
   „Wochenstand“ auf der Rad-Seite zeigt ihn an, bevor Strava die Fahrt kennt.
   Die Webhook-Adresse bleibt nur auf diesem Gerät gespeichert. */
const HAK = 'ha_hook1';
const HA = {last:store.get('ha_last1', null), timer:0};
const haUrl = () => store.get(HAK, '') || '';
const HA_DAY = {di:'Di', do:'Do', lang:'Lang', rennen:'Rennen', extra:'Bonus'};

function haPayload(){
  const w = Math.max(1, Math.min(WEEKS, weekOfDate(today())));
  const list = sessions(w), main = list.filter(s => s.key !== 'extra');
  const shown = list.filter(s => s.key !== 'extra' || isDoneManual(w, s.key));
  const t = shown.map(s => `${HA_DAY[s.key] || s.key} ${s.title} ${isDoneManual(w, s.key) ? '✓' : '○'}`).join(' · ');
  return {w, n:main.filter(s => isDoneManual(w, s.key)).length, of:main.length, t};
}

async function haSend(){
  const url = haUrl(); if(!url) return false;
  const p = haPayload();
  try{
    // Formulardaten ohne eigene Header: kein CORS-Vorabcheck nötig, Home Assistant liest sie als trigger.data
    await fetch(url, {method:'POST', mode:'no-cors', keepalive:true, body:new URLSearchParams({w:p.w, n:p.n, of:p.of, t:p.t})});
    HA.last = {ok:true, at:Date.now(), w:p.w, n:p.n, of:p.of};
  }catch(e){ HA.last = {ok:false, at:Date.now(), err:e.message}; }
  store.set('ha_last1', HA.last);
  return HA.last.ok;
}
/* kurz gebündelt, falls mehrere Haken schnell hintereinander kommen */
function haPush(){ if(!haUrl()) return; clearTimeout(HA.timer); HA.timer = setTimeout(haSend, 400); }

function haLine(){
  const bad = haUrl() && HA.last && !HA.last.ok;
  return ` · <button class="linkbtn" id="haSetup"${bad ? ' style="color:var(--bad)"' : ''}>${bad ? 'Home Assistant nicht erreicht' : 'Home Assistant'}</button>`;
}

function openHaSetup(){
  const l = HA.last;
  const st = !l ? 'Noch nichts gesendet.' : l.ok ? `Zuletzt gesendet ${new Date(l.at).toLocaleString('de-DE', {day:'numeric', month:'numeric', hour:'2-digit', minute:'2-digit'})}: Woche ${l.w}, ${l.n} von ${l.of} abgehakt.` : `Letzter Versuch fehlgeschlagen: ${esc(l.err)}`;
  $('dlg').innerHTML = `<div class="dlg-box"><h3>Home Assistant</h3>
    <p class="small muted" style="margin:0">Jeder Haken bei „Als erledigt markieren“ geht sofort an die Rad-Seite in Home Assistant. Die Adresse bleibt nur auf diesem Gerät gespeichert.</p>
    <input id="haUrl" placeholder="https://….ui.nabu.casa/api/webhook/…" value="${esc(haUrl())}" class="field" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div id="haMsg" class="muted small">${haUrl() ? st : ''}</div>
    <div class="dlg-btns"><button class="ghostbtn" id="haNo">Abbrechen</button><button class="bigbtn" id="haGo">Speichern und senden</button></div>
    ${haUrl() ? '<button class="linkbtn small" id="haOff" style="align-self:flex-start;color:var(--bad)">Home Assistant auf diesem Gerät trennen</button>' : ''}</div>`;
  $('dlg').hidden = false;
  $('haNo').onclick = () => { $('dlg').hidden = true; };
  const off = $('haOff'); if(off) off.onclick = () => { store.set(HAK, ''); store.set('ha_last1', null); HA.last = null; $('dlg').hidden = true; render(); };
  $('haGo').onclick = async () => {
    const u = $('haUrl').value.trim();
    if(!/^https:\/\/[^\s/]+\/api\/webhook\/[A-Za-z0-9_-]+$/.test(u)){ $('haMsg').textContent = 'Bitte die vollständige Webhook-Adresse eintragen (https://…/api/webhook/…).'; return; }
    store.set(HAK, u); $('haMsg').textContent = 'Sende …';
    const ok = await haSend();
    $('haMsg').textContent = ok ? `Gesendet: Woche ${HA.last.w}, ${HA.last.n} von ${HA.last.of} abgehakt. In Home Assistant auf der Rad-Seite unter „Wochenstand“ nachsehen.` : `Nicht erreicht: ${HA.last.err}`;
    render();
  };
}

/* ================= Windmaschine =================
   Schaltet den Stecker über denselben Webhook um. Die Antwort ist für die App nicht lesbar (no-cors),
   deshalb wird umgeschaltet statt an/aus gesendet und kein Zustand behauptet. */
let fanUsed = false;
async function fanToggle(){
  if(!haUrl()){ openHaSetup(); return; }
  const b = $('tFan'), t = $('tFanTxt');
  b.disabled = true; t.textContent = 'Schalte …';
  let ok = true; fanUsed = true;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try{ await fetch(haUrl(), {method:'POST', mode:'no-cors', signal:ctl.signal, body:new URLSearchParams({fan:'toggle'})}); }catch(e){ ok = false; }
  clearTimeout(to);
  t.textContent = ok ? 'Gesendet' : 'Nicht erreicht';
  setTimeout(() => { b.disabled = false; t.textContent = 'Windmaschine'; }, 2000);
}
$('tFan').onclick = fanToggle;
/* Beim Beenden des Trainings ausdrücklich „aus“ (nie umschalten) */
async function fanOff(){
  if(!haUrl()) return;
  fanUsed = false;
  try{ await fetch(haUrl(), {method:'POST', mode:'no-cors', keepalive:true, body:new URLSearchParams({fan:'off'})}); }
  catch(e){ showToast('Windmaschine nicht erreicht. Bitte von Hand ausschalten.'); }
}
