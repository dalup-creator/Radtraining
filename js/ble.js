/* ================= Bluetooth: Assioma (Cycling Power) und Puls (Heart Rate) ================= */
const BT = navigator.bluetooth;
const HAS_BT = !!(BT && BT.requestDevice);
const uuid = n => '0000' + n.toString(16).padStart(4, '0') + '-0000-1000-8000-00805f9b34fb';
const LIVE = {pw:null, pw3:null, cad:null, hr:null, lastPm:0, lastCrank:0, lastHr:0, buf:[]};
const BLOG = [];
function blog(msg){ BLOG.unshift(`[${new Date().toLocaleTimeString('de-DE')}] ${msg}`); BLOG.length = Math.min(BLOG.length, 120); }
let liveListeners = [];
const onLive = fn => liveListeners.push(fn);
const emit = () => liveListeners.forEach(fn => { try{ fn(); }catch(e){} });

function makeSensor(o){
  const s = {key:o.key, label:o.label, dev:null, tries:0, manual:false, status:'off', text:'nicht verbunden'};
  const setS = (st, txt) => { s.status = st; s.text = txt; emit(); };
  async function start(){
    setS('busy', 'verbinde …');
    const srv = await s.dev.gatt.connect();
    const svc = await srv.getPrimaryService(uuid(o.service));
    const ch = await svc.getCharacteristic(uuid(o.char));
    ch.addEventListener('characteristicvaluechanged', e => { try{ o.onData(e.target.value); emit(); }catch(err){ blog(o.label + ' Lesefehler: ' + err.message); } });
    await ch.startNotifications();
    s.tries = 0; setS('on', s.dev.name || 'verbunden'); blog(o.label + ': Daten laufen (' + (s.dev.name || '') + ')');
  }
  async function reconnect(){
    if(s.manual) return;
    while(s.tries < 6){
      s.tries++; setS('busy', `Verbindung weg, Versuch ${s.tries}/6 …`); blog(o.label + ': getrennt, verbinde neu (' + s.tries + ')');
      await new Promise(r => setTimeout(r, 1200 * s.tries));
      try{ await start(); return; }catch(e){ blog(o.label + ': ' + e.message); }
    }
    setS('err', 'getrennt – antippen');
  }
  s.toggle = async () => {
    if(!HAS_BT) return;
    if(s.dev){ s.manual = true; s.dev.removeEventListener('gattserverdisconnected', reconnect);
      try{ if(s.dev.gatt.connected) s.dev.gatt.disconnect(); }catch(e){}
      blog(o.label + ': getrennt'); s.dev = null; o.onReset(); setS('off', 'nicht verbunden'); return; }
    s.manual = false; s.tries = 0;
    try{
      setS('busy', 'Gerät wählen …');
      s.dev = await BT.requestDevice({filters:[{services:[uuid(o.service)]}], optionalServices:[uuid(o.service)]});
      blog(o.label + ' gewählt: ' + (s.dev.name || '(ohne Name)'));
      s.dev.addEventListener('gattserverdisconnected', reconnect);
      await start();
      keepAwake();
    }catch(err){
      s.dev = null;
      blog(o.label + '-Fehler: ' + err.name + ' – ' + err.message);
      if(err.name === 'NotFoundError') setS('off', 'nichts gewählt');
      else setS('err', 'Fehler: ' + (err.message || err.name));
    }
  };
  return s;
}

/* Assioma: Cycling Power Measurement 0x1818 / 0x2A63 */
let crankPrev = null;
function onPower(dv){
  let o = 0; const f = dv.getUint16(o, true); o += 2;
  const p = Math.max(0, dv.getInt16(o, true)); o += 2;
  const now = Date.now(); LIVE.lastPm = now; LIVE.pw = p;
  if(f & 0x0001) o += 1;
  if(f & 0x0004) o += 2;
  if(f & 0x0010) o += 6;
  if(f & 0x0020){
    const revs = dv.getUint16(o, true), t = dv.getUint16(o + 2, true);
    if(crankPrev){
      const dr = (revs - crankPrev.revs + 65536) % 65536, dt = ((t - crankPrev.t + 65536) % 65536) / 1024;
      if(dr > 0 && dt > 0){ const c = dr / dt * 60; if(c < 250){ LIVE.cad = Math.round(c); LIVE.lastCrank = now; } }
    }
    crankPrev = {revs, t};
  }
  LIVE.buf.push({t:now, p}); while(LIVE.buf.length && now - LIVE.buf[0].t > 3000) LIVE.buf.shift();
  LIVE.pw3 = Math.round(LIVE.buf.reduce((a, x) => a + x.p, 0) / LIVE.buf.length);
}
/* Puls: Heart Rate Measurement 0x180D / 0x2A37 */
function onHr(dv){
  const f = dv.getUint8(0), v = (f & 1) ? dv.getUint16(1, true) : dv.getUint8(1);
  if(v > 0){ LIVE.hr = v; LIVE.lastHr = Date.now(); }
}
const SENS = {
  pm:makeSensor({key:'pm', label:'Leistung', service:0x1818, char:0x2a63, onData:onPower, onReset:() => { LIVE.pw = LIVE.pw3 = LIVE.cad = null; LIVE.buf = []; crankPrev = null; }}),
  hr:makeSensor({key:'hr', label:'Puls', service:0x180d, char:0x2a37, onData:onHr, onReset:() => { LIVE.hr = null; }})
};
/* Im Stillstand senden die Pedale nichts mehr: Werte auf 0 setzen */
setInterval(() => {
  const now = Date.now(); let ch = false;
  if(SENS.pm.status === 'on' && LIVE.lastPm && now - LIVE.lastPm > 3000 && LIVE.pw !== 0){ LIVE.pw = LIVE.pw3 = 0; LIVE.buf = []; ch = true; }
  if(SENS.pm.status === 'on' && LIVE.lastCrank && now - LIVE.lastCrank > 3000 && LIVE.cad !== 0){ LIVE.cad = 0; ch = true; }
  if(SENS.hr.status === 'on' && LIVE.lastHr && now - LIVE.lastHr > 6000 && LIVE.hr !== null){ LIVE.hr = null; ch = true; }
  if(ch) emit();
}, 1000);

/* Bildschirm wach halten, solange Sensoren verbunden sind oder der Timer läuft */
let wakeLock = null;
async function keepAwake(){
  try{ if('wakeLock' in navigator && !wakeLock){ wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } }catch(e){}
}
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && (SENS.pm.dev || SENS.hr.dev)) keepAwake(); });
