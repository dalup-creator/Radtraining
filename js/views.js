/* ================= Kraft, Plan, Zonen, Trainingslager, Renntag ================= */
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const STRENGTH = {
  A: {title:'Kraft A · Ganzkörper, Schwerpunkt Kniebeuge', day:'Dienstag', ex:[
    {n:'Bulgarian Split Squat', r:'8–12 pro Bein', s:['Mit dem Rücken zum Sofa stellen, einen großen Schritt nach vorn gehen.', 'Den Fußrücken des hinteren Beins auf die Sitzfläche legen.', 'Senkrecht nach unten sinken, bis das hintere Knie fast den Boden berührt.', 'Über die Ferse des vorderen Fußes wieder hochdrücken.'], c:'Vorderes Knie zeigt über die Fußmitte, Oberkörper leicht nach vorn.', f:'Zu nah am Sofa: Die vordere Ferse hebt ab und das Knie schiebt weit über die Zehen.', h:'Je eine Hantel (2 kg) in die Hände nehmen. Das ist nur ein kleiner Zusatz. Die Last steigerst du besser über das Tempo (3 Sekunden absenken, unten 1 Sekunde halten) und weniger Wiederholungen (6–8) nahe an der Grenze.', q:'bulgarian split squat richtig ausführen'},
    {n:'Einbeinige Glute Bridge', r:'10–12 pro Bein', s:['Auf den Rücken legen, ein Fuß aufgestellt, das andere Bein gestreckt in der Luft.', 'Über die Ferse das Becken hochdrücken, bis Knie, Hüfte und Schulter eine Linie bilden.', 'Oben eine Sekunde halten, langsam absenken.'], c:'Das Becken bleibt waagerecht und kippt nicht zur Seite.', f:'Ins Hohlkreuz drücken statt mit dem Gesäß zu arbeiten.', q:'single leg glute bridge form'},
    {n:'Liegestütz', r:'8–15', s:['Hände etwas breiter als schulterbreit.', 'Körper als Brett anspannen und langsam absenken.', 'Kraftvoll hochdrücken.'], c:'Ellbogen etwa 45 Grad vom Körper weg.', f:'Durchhängende Hüfte. Notfalls auf den Knien oder mit Händen auf dem Sofa.', q:'push up richtige ausführung'},
    {n:'Rudern mit Band', r:'12–15', s:['Band um einen festen Gegenstand oder um die Füße legen.', 'Aufrecht, Schultern tief.', 'Ellbogen nah am Körper nach hinten ziehen.'], c:'Am Ende die Schulterblätter zusammenführen.', f:'Mit dem Oberkörper zurücklehnen.', h:'Einarmig vorgebeugt: Knie und eine Hand aufs Sofa, in der anderen Hand 2 kg, Ellbogen eng am Körper nach oben ziehen, oben 1 Sekunde halten. Bei 12–15 Wiederholungen ist 2 kg wahrscheinlich zu leicht, das Band bleibt hier die bessere Wahl.', q:'resistance band seated row form'},
    {n:'Wadenheben einbeinig', r:'12–15 pro Bein', s:['Mit dem Fußballen auf eine Stufe oder den Yogablock stellen.', 'Leicht an der Wand festhalten.', 'Ganz hoch auf die Zehenspitzen, dann langsam tief absenken.'], c:'Ablassen dauert etwa drei Sekunden.', f:'Federn und Schwung holen.', h:'Eine Hand an der Wand, in der anderen Hand 2 kg. Das ist gegenüber dem Körpergewicht nur ein kleiner Zusatz, besser ist ein langsames Tempo (3 Sekunden ablassen, 1 Sekunde oben halten).', q:'single leg calf raise on step form'},
    {n:'Dead Bug', r:'8–10 pro Seite', s:['Rückenlage, Arme nach oben, Knie im rechten Winkel über der Hüfte.', 'Gegenüberliegenden Arm und Bein langsam strecken.', 'Zurückführen und Seite wechseln.'], c:'Der untere Rücken bleibt die ganze Zeit am Boden.', f:'Zu schnell werden und ins Hohlkreuz gehen.', h:'In jeder Hand 1 kg (später 1,5 kg), die Arme zeigen zur Decke und gehen mit nach hinten. Das verlängert den Hebel und macht die Übung wirklich schwerer.', q:'dead bug exercise proper form'},
    {n:'Seitstütz', r:'30–45 s pro Seite', s:['Auf den Unterarm stützen, Ellbogen unter der Schulter.', 'Becken anheben, bis der Körper eine Linie bildet.', 'Ruhig weiteratmen und halten.'], c:'Kopf, Hüfte und Füße in einer Linie.', f:'Becken nach hinten schieben oder absinken lassen.', q:'side plank proper form'},
    {n:'Y-T-W in Bauchlage', r:'8 pro Buchstabe', s:['Bauchlage, Stirn auf dem Yogablock.', 'Arme als Y, dann T, dann W anheben.', 'Oben kurz halten, langsam ablegen.'], c:'Daumen zeigen nach oben, Schulterblätter arbeiten.', f:'Mit Schwung aus dem unteren Rücken.', h:'Je 1 kg (später 1,5 kg) in die Hände. Das ist hier die passende Last, 2 kg ist meist schon zu viel.', q:'prone Y T W exercise'}
  ]},
  B: {title:'Kraft B · Ganzkörper, Schwerpunkt Hüftbeuge', day:'Donnerstag', ex:[
    {n:'Einbeiniges Kreuzheben mit Band', r:'8–10 pro Bein', s:['Mit einem Fuß auf das Band stellen, Enden in den Händen.', 'Die Hüfte nach hinten schieben, das freie Bein geht als Gegengewicht nach hinten.', 'Bis zur Waagerechten neigen, dann über das Gesäß aufrichten.'], c:'Rücken gerade, Standbein leicht gebeugt.', f:'Den Rücken rund machen oder das Becken aufdrehen.', h:'Statt Band je eine Hantel (2 × 2 kg), die Hanteln gleiten nah am Standbein nach unten. Die Last ist gering, die Übung bleibt vor allem Gleichgewicht und Hüftbeugung. Ob Band oder Hanteln: bei diesem Gewicht lohnt sich langsames Tempo.', q:'single leg romanian deadlift resistance band'},
    {n:'Seitliches Gehen mit Band', r:'12 Schritte je Richtung', s:['Miniband knapp über die Knie legen.', 'Leicht in die Hocke gehen, Füße hüftbreit.', 'Seitliche Schritte machen, ohne dass die Füße zusammenkommen.'], c:'Spannung im Band bleibt immer erhalten.', f:'Aufrichten oder mit dem Oberkörper schaukeln.', q:'banded lateral walk form'},
    {n:'Copenhagen Plank (kurz)', r:'15–30 s pro Seite', s:['Seitlich liegen, oberes Knie auf dem Sofa ablegen.', 'Auf den Unterarm stützen und das Becken anheben.', 'Halten, das untere Bein hängt locker oder hebt mit an.'], c:'Mit gebeugtem Knie beginnen, später mit gestrecktem Bein.', f:'Die Hüfte sackt durch.', q:'copenhagen plank beginner short lever'},
    {n:'Band Pull-Apart', r:'15', s:['Band schulterbreit vor der Brust greifen, Arme gestreckt.', 'Band auseinanderziehen, bis es die Brust berührt.', 'Langsam zurückführen.'], c:'Schultern bleiben unten, weg von den Ohren.', f:'Ellbogen stark beugen und mit Schwung arbeiten.', h:'Statt Band: vorgebeugt mit 1,5–2 kg „Schmetterling umgekehrt“, Arme leicht gebeugt seitlich anheben. Passt gut, weil die Schultern wenig Gewicht brauchen.', q:'band pull apart form'},
    {n:'Unterarmstütz mit Schultertippen', r:'10 pro Seite', s:['Hoher Stütz auf den Händen, Füße etwas breiter.', 'Abwechselnd mit einer Hand die gegenüberliegende Schulter antippen.', 'Langsam und kontrolliert.'], c:'Die Hüfte kippt nicht zur Seite.', f:'Hektisch werden und das Becken schaukeln lassen.', q:'plank shoulder taps proper form'},
    {n:'Pallof Press', r:'10 pro Seite', s:['Band seitlich auf Brusthöhe befestigen.', 'Seitlich dazu stehen, Griff vor der Brust.', 'Arme gerade nach vorn drücken, zwei Sekunden halten, zurück.'], c:'Der Rumpf lässt sich nicht zum Band hin verdrehen.', f:'Zu nah am Befestigungspunkt stehen, dann fehlt die Spannung.', q:'pallof press resistance band'},
    {n:'Holzhacker mit Hantel', r:'10 pro Seite', s:['Eine Hantel (2 kg) mit beiden Händen halten, schulterbreit stehen.', 'Die Hantel diagonal über eine Schulter nach oben führen.', 'Mit Drehung aus Hüfte und Rumpf diagonal nach unten zur anderen Hüfte ziehen.', 'Kontrolliert zurückführen, dann die Seite wechseln.'], c:'Die Drehung kommt aus Hüfte und Rumpf, die Arme bleiben fast gestreckt.', f:'Nur mit den Armen schwingen und die Drehung weglassen.', q:'dumbbell wood chop form'},
    {n:'Bird Dog', r:'8–10 pro Seite', s:['Vierfüßlerstand, Hände unter den Schultern.', 'Gegenüberliegenden Arm und Bein lang ausstrecken.', 'Zwei Sekunden halten, zurück, Seite wechseln.'], c:'Becken bleibt ruhig und waagerecht.', f:'Bein zu hoch heben und ins Hohlkreuz gehen.', h:'1 kg in die Hand des ausgestreckten Arms. Etwas langsamer arbeiten, Becken ruhig halten.', q:'bird dog exercise proper form'}
  ]}
};

function renderKraft(){
  const k = STRENGTH[state.kraft], sets = setsFor(state.week);
  const info = sets ? `Woche ${state.week}: <b>${sets} Sätze</b> pro Übung · 45–60 s Pause · direkt nach dem Rad, 15–20 Min.` : 'Rennwoche: kein Krafttraining.';
  const play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
  const mini = MINI_KRAFT.has(state.week) ? `<div class="card" style="margin:0 0 16px"><h3>Ferien: Mini-Kraft als dritte Einheit (optional)</h3>
      <p style="margin:0 0 8px">Nur in dieser Ferienwoche, wenn Zeit und Beine mitmachen: 12 Min., 2 Sätze pro Übung, am Samstag oder Sonntag und nicht direkt vor einer harten Radeinheit.</p>
      <ol class="check"><li>Bulgarian Split Squat (aus Kraft A), 6–8 pro Bein</li><li>Einbeiniges Kreuzheben (aus Kraft B)</li><li>Liegestütz (aus Kraft A)</li><li>Seitstütz (aus Kraft A)</li></ol></div>` : '';
  const exId = i => `k${state.week}-${state.kraft}-${i}`, exDone = i => !!flagVal('done', exId(i));
  const nDone = k.ex.filter((_, i) => exDone(i)).length;
  const cards = k.ex.map((e, i) => `<article class="card ex${exDone(i) ? ' isdone' : ''}">
      <div class="ex-top"><div><div class="nr">${String(i + 1).padStart(2, '0')}</div><h3>${e.n}</h3></div><span class="reps">${e.r}</span></div>
      <ol>${e.s.map(x => `<li>${x}</li>`).join('')}</ol>
      <div class="cue"><span>Achten auf</span><span>${e.c}</span><span>Fehler</span><span>${e.f}</span>${e.h ? `<span>Mit Kurzhantel</span><span>${e.h}</span>` : ''}</div>
      <a class="video" href="${yt(e.q)}" target="_blank" rel="noopener">${play}Video auf YouTube</a>
      <button class="ghostbtn ${exDone(i) ? 'on' : ''}" data-exdone="${i}" aria-pressed="${exDone(i)}">${exDone(i) ? '✓ Erledigt' : 'Erledigt abhaken'}</button>
    </article>`).join('');
  const ka = typeof kraftStrava === 'function' ? kraftStrava(state.week, state.kraft) : null;
  const svK = ka ? `<div class="group"><div class="row plain"><span class="rt"><b>In Strava erledigt: ${esc(ka.name)}</b><span>${fmtDL(actDate(ka))} · ${fmtLen(ka.summary.moving_time)}${ka.avgHr ? ` · Ø Puls ${Math.round(ka.avgHr)}` : ''}</span></span><span class="done">✓</span></div></div>`
    : (typeof svTok === 'function' && svTok() ? '<p class="muted small" style="margin:0 0 12px">Noch keine Krafteinheit in Strava für diese Woche. Zeichnest du sie mit der Polar als Krafttraining auf, erscheint sie hier automatisch, sonst einfach die Übungen abhaken.</p>' : '');
  $('view').innerHTML = `${svK}<div class="kraft-head"><div><h2 class="h2">${k.title}</h2><div class="muted">${k.day} · ${info}${sets ? `<span class="exprog num">${nDone}/${k.ex.length} erledigt${nDone === k.ex.length ? ' ✓' : ''}</span>` : ''}</div></div>
    <div class="seg"><button data-k="A" aria-pressed="${state.kraft === 'A'}">A · Dienstag</button><button data-k="B" aria-pressed="${state.kraft === 'B'}">B · Donnerstag</button></div></div>
    <p class="muted" style="margin:10px 0 16px">Ausrüstung: Widerstandsbänder, Yogamatte, Yogablock, optional Kurzhanteln (1, 1,5 und 2 kg). Steigern: erst mehr Wiederholungen, dann stärkeres Band oder langsameres Tempo. Kurzhanteln: Für Schultern, Rücken und Rumpf (Y-T-W, Dead Bug, Holzhacker) reichen 1–2 kg. Für die Beinübungen sind sie bei deinem Körpergewicht zu leicht, dort steigerst du über langsames Tempo und Pausen. Zu leicht ist ein Gewicht, wenn du nach dem Satz noch mehr als 5 Wiederholungen übrig hättest. Die ersten zwei Wochen nur 2 Sätze, damit der Muskelkater die Radeinheiten nicht stört. Beide Tage sind Ganzkörper (Beine, Zug und Druck, Rumpf), damit jede Muskelgruppe zweimal pro Woche drankommt. In der Rennsimulation (Woche 20, 21, 23) entfällt Kraft A.</p>
    ${mini}<div class="ex-grid">${cards}</div>`;
  document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { state.kraft = b.dataset.k; render(); });
  document.querySelectorAll('[data-exdone]').forEach(b => b.onclick = () => { const id = exId(+b.dataset.exdone); setFlag('done', id, !flagVal('done', id)); render(); });
}

const fmtH = sec => { const m = Math.round(sec / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
function weekIst(w){
  if(!SV.acts.length) return '–';
  const wk = SV.week[w];
  if(!wk) return weekStart(w) <= today() ? '0:00 h' : '';
  return `${fmtH(wk.ride)}<div class="muted small">${wk.rides} Rad · ges. ${fmtH(wk.all)}</div>`;
}
function weekLine(w){
  const wk = SV.week[w]; if(!SV.acts.length || weekStart(w) > today()) return '';
  return `<p class="muted small num" style="margin:0">${wk ? `Woche laut Strava: ${fmtH(wk.ride)} Rad (${wk.rides} ${wk.rides === 1 ? 'Fahrt' : 'Fahrten'}) · alle Sportarten ${fmtH(wk.all)}` : 'Diese Woche laut Strava: noch keine Aktivität.'}</p>`;
}
function renderPlan(){
  const tl = Array.from({length:WEEKS}, (_, i) => { const w = i + 1, ph = phaseOf(w);
    return `<button data-w="${w}" class="${w === state.week ? 'cur' : ''} ${RECOVERY.has(w) ? 'rec' : ''} ${HOLIDAY[w] ? 'hol' : ''}" style="background:${ph.color}" aria-label="Woche ${w}">${w}</button>`; }).join('');
  const legend = PHASES.map(p => `<span><i style="background:${p.color}"></i>${p.n} ${p.name} (W ${p.from}–${p.to}): ${p.focus}</span>`).join('');
  const rows = Array.from({length:WEEKS}, (_, i) => { const w = i + 1, ph = phaseOf(w), ls = sessions(w), [a, b, c] = ls, bx = ls.find(x => x.bonus);
    const cell = x => `${x.title}${isDone(w, x.key) ? ' <span class="tick">✓</span>' : isSkipped(w, x.key) ? ' <span class="muted small">ausgelassen</span>' : ''}<div class="muted small">${x.key === 'lang' ? (x.rest ? 'Ruhetag, Samstag Rennen' : x.outdoor) : x.summary}</div>`;
    const bd = (RECOVERY.has(w) ? '<span class="badge">Entlastung</span>' : '') + (TESTS.has(w) ? `<span class="badge">${testWaiver(w) ? 'Test entfällt' : 'Test'}</span>` : '') + (HOLIDAY[w] ? '<span class="badge">Ferien</span>' : '') + (isSoft(w) ? '<span class="badge">sanft</span>' : '');
    return `<tr data-w="${w}" class="${w === state.week ? 'cur' : ''}"><td><span class="wk num">${w}</span>${bd}<div class="muted small num">${fmtD(weekStart(w))}</div></td>
      <td><span class="pill"><i style="background:${ph.color}"></i>${ph.name}</span></td><td>${cell(a)}</td><td>${cell(b)}</td><td>${cell(c)}</td><td>${bx ? `${bx.title.replace('Bonus · ', '')}${isDone(w, 'extra') ? ' <span class="tick">✓</span>' : ''}<div class="muted small">${bx.summary.replace('Optional: ', '').replace('. Nur wenn du dich frisch fühlst.', '')}</div>` : `<span class="muted">– ${bonusSkip(w)}</span>`}</td><td class="num">${weekIst(w)}</td></tr>`; }).join('');
  $('view').innerHTML = `
    <div class="card"><h3>Was deine Strava-Daten für den Plan bedeuten</h3>
      <ol class="find">
        <li><b>FTP 228 W statt 148 W.</b> Dein Test am 10.11. (20 Min. Ø 240 W, Ø Puls 148) ergibt 228 W. Mit 95 kg sind das ${de1(228 / 95)} W/kg.</li>
        <li><b>Der Feldberg entscheidet.</b> 2026 hast du für den Anstieg ab Hohemark (13,3 km) 54:34 Min. gebraucht, 2025 waren es 59:46 Min., beide Male mit Ø Puls 153–157. Deshalb ab Woche 9 lange Sweet-Spot- und Schwellenblöcke und ab Woche 20 eine Feldberg-Simulation.</li>
        <li><b>Niedrige Trittfrequenz am Berg.</b> Im Rennen 2025 lag sie am Feldberg bei rund 57 U/min, 2026 bei rund 65. Die App gibt am Berg 70–80 U/min vor.</li>
        <li><b>Dranbleiben ist der größte Hebel.</b> Letzten Winter gab es im Dezember nur drei Radfahrten und vom 7. bis 26. Februar keine.</li>
        <li><b>Ferien nutzen.</b> Weihnachtsferien (Woche 7–9) und Osterferien (Woche 20–21): dort liegen die längsten Ausfahrten.</li>
      </ol>
      <p class="muted small" style="margin:12px 0 0">Ausgewertet: Strava-Aktivitäten seit Februar 2017, Rennen 2024–2026, letzter Winter. Stand 11.11.2026.</p>
    </div>
    <div class="card"><h3>Saison auf einen Blick</h3><div class="timeline">${tl}</div><div class="phases">${legend}</div>
    <p class="muted small" style="margin:10px 0 0">Schraffiert = Entlastungswoche. Strich darunter = Schulferien. FTP-Tests in Woche 1, 10 und 17. Tippe auf eine Woche, um sie zu öffnen.</p></div>
    <div class="card scroll"><table class="weeks"><thead><tr><th>Woche</th><th>Phase</th><th>Di · Intervalle</th><th>Do · Sweet Spot/Schwelle</th><th>Fr–So · Lang</th><th>Sa · Bonus</th><th>Ist (Strava)</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  document.querySelectorAll('[data-w]').forEach(el => el.onclick = () => { state.week = +el.dataset.w; state.tab = 'training'; state.banner = ''; render(); window.scrollTo(0, 0); });
}

function renderZonen(){
  const rows = ZONES.map(z => `<tr><td class="zbar"><span style="background:${zc(z)}"></span></td><td><b>${z.name}</b><div class="muted small">${z.feel}</div></td><td class="num">${z.txt}</td>
    <td class="w num r">${z.k === 'z1' ? 'unter ' + W(.55) : z.k === 'an' ? 'über ' + W(1.2) : W(z.lo) + '–' + W(z.hi)} W</td></tr>`).join('');
  const hrNames = ['Erholung', 'Grundlage', 'Tempo', 'Schwelle', 'Anaerob'];
  const hrRows = hrZones().map((z, i) => `<tr><td>Z${i + 1} · ${hrNames[i]}</td><td class="w num r">${hrTxt(i)}</td></tr>`).join('');
  const log = ST.ftpLog.slice().reverse().map(e => `<tr><td class="num">${isoToDate(e.date).toLocaleDateString('de-DE')}</td><td class="w num">${e.ftp} W</td><td class="muted small">${esc(e.src)}</td></tr>`).join('');
  $('view').innerHTML = `<div class="zgrid">
    <div class="col">
      <div class="card"><h3>Deine Wattbereiche bei FTP ${state.ftp} W</h3><table class="ztab"><thead><tr><th></th><th>Bereich</th><th>% FTP</th><th class="r">Watt</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="card"><h3>Pulsbereiche</h3><table class="ztab"><tbody>${hrRows}</tbody></table>
        <p class="muted small" style="margin:8px 0 0">Aus Strava, Stand ${IMP.at ? new Date(IMP.at).toLocaleDateString('de-DE') : '11.11.2026'}. Puls reagiert langsam: Bei Intervallen zählen die Watt.</p></div>
    </div>
    <div class="col">
      <div class="card"><h3>FTP-Test auswerten</h3>
        <p class="muted" style="margin:0">Durchschnitt der 20 Testminuten eintragen. Die neue FTP ist 95 % davon. Fährst du den Test mit dieser App, steht der Wert am Ende im Timer.</p>
        <div class="calc"><label for="avg20" class="muted">Ø 20 Min.</label><input id="avg20" type="number" inputmode="numeric" class="num" placeholder="z. B. 245"><span>W</span></div>
        <div id="calcOut" class="muted">Noch kein Wert eingetragen.</div>
      </div>
      <div class="card"><h3>FTP-Verlauf</h3><table><tbody>${log}</tbody></table></div>
      <div class="card"><h3>Grundregeln</h3><ol class="rules">
        <li>Entlastungswochen (4, 8, 12, 16, 19, 22): gleiche Einheiten, kürzer und leichter.</li>
        <li>Krank, vor allem bei Fieber oder Nebenhöhlen: nicht trainieren und nichts nachholen. Danach „Woche sanft fahren“ einschalten.</li>
        <li>Dienstag oder Donnerstag verpasst? Am Freitag nachholen und die lange Ausfahrt auf Samstag oder Sonntag legen. Nie zwei harte Tage direkt hintereinander.</li>
        <li>FTP ohne Test: Fährst du 20 Min. über 105 % deiner FTP oder eine Stunde über deiner FTP, schlägt die App eine höhere FTP vor. Sie ändert sie nie von selbst. Einen Rückgang erkennt nur ein Test.</li>
        <li>In den Ferien darf eine zusätzliche lockere Ausfahrt dazu. Die harten Einheiten bleiben gleich.</li>
        <li>Die Live-Watt kommen direkt von den Assioma, der Puls vom Gurt oder der Polar. Aufgezeichnet wird weiter auf der Polar-Uhr, Strava bekommt die Fahrt wie gewohnt.</li>
      </ol></div>
    </div></div>`;
  $('avg20').oninput = e => {
    const v = parseFloat(e.target.value), out = $('calcOut');
    if(!v || v < 60 || v > 600){ out.className = 'muted'; out.textContent = 'Bitte einen Wert zwischen 60 und 600 W eintragen.'; return; }
    const nf = Math.round(v * .95);
    out.className = ''; out.innerHTML = `<div class="result num">Neue FTP: ${nf} W</div><div class="muted">${nf > state.ftp ? '+' : ''}${nf - state.ftp} W gegenüber jetzt</div><button class="bigbtn" id="takeFtp">Als neue FTP übernehmen</button>`;
    $('takeFtp').onclick = () => setFtp(nf, `FTP-Test: 20 Min. Ø ${Math.round(v)} W`);
  };
}

const CAMP_START = new Date(2027, 0, 3);
function campDays(){
  const z2 = `${W(.56)}–${W(.75)} W`, z1 = `${W(.45)}–${W(.55)} W`, hrE = hrZones()[1].max, hrT = hrZones()[2].max;
  return [
    {t:'Einrollen', min:60, d:'ca. 25–30 km flach', key:false, rows:[
      ['Watt', `${W(.45)}–${W(.65)} W`], ['Puls', `unter ${hrE}`], ['Gefühl', 'Unterhalten ist locker möglich (2–3 von 10)']],
      steps:['Rad am Vormittag im Cycle Centre abholen (8–12 Uhr). Sitzhöhe und Vorbaulänge wie auf dem IC8 einstellen, Bremsen und Schaltung testen.',
        'Etwa 45–60 Min. ruhig an der Küste rollen, z. B. auf dem Radweg Richtung Gran Tarajal.',
        'Wind einschätzen: erst gegen den Wind hinaus, mit Rückenwind zurück.',
        'Zum Schluss 3 × 20 s schnell kurbeln (100+ U/min).'],
      cut:'Keine Kürzung nötig. Das ist ohnehin der leichte Tag.'},
    {t:'Grundlage mit Wellen', min:120, d:'ca. 45–50 km, leicht wellig', key:false, rows:[
      ['Watt', `${z2}, an Anstiegen bis ${W(.80)} W`], ['Puls', `${hrTxt(1)}, an Anstiegen bis ${hrT}`], ['Gefühl', 'Gleichmäßig, du kannst in ganzen Sätzen sprechen (3–4 von 10)']],
      steps:['Richtung Pozo Negro oder eine andere wellige Runde, die das Cycle Centre empfiehlt.',
        'Umkehrpunkt nach 1:00 h, egal wo du bist.',
        'Anstiege im Sitzen und mit 80–90 U/min, nicht aus dem Sattel antreten.',
        'Ab Minute 30 alle 20–30 Min. essen und trinken.'],
      cut:'Müde Beine: Nach 45 Min. umkehren, insgesamt 1:30 h.'},
    {t:'Sweet Spot 2 × 15 Min.', min:105, d:'ca. 40 km', key:true, rows:[
      ['Einfahren', `30 Min. ${z2}, davon 3 × 20 s schnell kurbeln`],
      ['2 × 15 Min. Sweet Spot', `${W(.88)}–${W(.94)} W`, `Puls ${hrTxt(2)}`, 'Kontrolliert hart (6–7 von 10), nur kurze Sätze möglich'],
      ['Pause dazwischen', `8 Min. locker, ${z1}`],
      ['Ausfahren', `ca. 35 Min. ${z2}`]],
      steps:['Ersetzt den FTP-Test und die Sweet-Spot-Einheit aus Woche 9.',
        'Ein gleichmäßiges Stück ohne Kreuzungen suchen, z. B. die Küstenstraße Richtung Gran Tarajal. Das Cycle Centre kennt geeignete Abschnitte.',
        'Bei starkem Wind zählt das Gefühl mehr als die Watt: Bei Gegenwind sind die Watt-Werte schwer zu halten, bei Rückenwind zu leicht. Fahr beide Blöcke möglichst in dieselbe Richtung.',
        'Der Puls steigt in der Wärme von selbst. Wenn er über ' + hrT + ' klettert, nimm ein paar Watt heraus.'],
      cut:'Nur ein Block (1 × 15 Min.) und Ausfahren verkürzen, ca. 1:15 h.'},
    {t:'Frei', min:0, d:'', key:false, free:true, rows:[
      ['Optional', `45 Min. ganz locker, ${z1}, Puls unter ${hrZones()[0].max}`]],
      steps:['Pool, Spaziergang, Dehnen oder 10 Min. Mobilisation. Kein Kraftprogramm in dieser Woche.',
        'Wenn du fahren willst: Kaffeerunde ohne Anstiege und ohne Ehrgeiz.',
        'Rad über Nacht abschließen.'],
      cut:''},
    {t:'Berglange Runde', min:180, d:'ca. 55–70 km, ca. 700–1.000 Hm (Schätzung)', key:true, rows:[
      ['Watt', `${z2}, an Anstiegen höchstens ${W(.80)} W`], ['Puls', `${hrTxt(1)}, an Anstiegen höchstens ${hrT}`], ['Gefühl', 'Ruhig und gleichmäßig (3–5 von 10)'], ['Verpflegung', '60–90 g Kohlenhydrate pro Stunde, 2 Flaschen']],
      steps:['Früh starten (8–9 Uhr), damit du bei Tageslicht und vor 18 Uhr zurück bist.',
        'Runde im Cycle Centre erfragen: Richtung Betancuria oder Pájara im Landesinneren gibt dir die langen Anstiege. Die genauen Zahlen hängen von der Runde ab.',
        'Umkehrpunkt nach 1:30 h, egal wo du bist.',
        'Optional, nur bei guten Beinen: ein Anstieg von 10–15 Min. im Feldberg-Tempo (' + W(.85) + '–' + W(.90) + ' W). Sonst alles locker.',
        'Das ist die längste Fahrt seit Wochen. Lieber zu locker als zu hart.'],
      cut:'Müde Beine: flache Runde, 2:00 h, ohne lange Anstiege.'},
    {t:'Ausrollen und Rückgabe', min:60, d:'ca. 25 km', key:false, rows:[
      ['Watt', `${W(.45)}–${W(.65)} W`], ['Puls', `unter ${hrE}`], ['Gefühl', 'Beine lockern (2–3 von 10)']],
      steps:['1 h ganz locker, zum Schluss 3 × 20 s schnell kurbeln.',
        'Rad vor Schließung des Cycle Centres zurückgeben (15–18 Uhr). Eigene Pedale und Schuhe vorher abbauen.',
        'Kleidung und Koffer für morgen packen.'],
      cut:'Wenn du schlapp bist: 30 Min. reichen.'}
  ];
}
function renderCamp(){
  const days = campDays(), tot = days.reduce((a, x) => a + x.min, 0);
  const fm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`;
  const list = days.map((x, i) => {
    const dt = addDays(CAMP_START, i), done = !!flagVal('done', 'camp-' + i);
    const rows = x.rows.map(r => `<tr><td class="muted">${r[0]}</td><td>${r.slice(1).join(' · ')}</td></tr>`).join('');
    return `<div class="card"><div class="sv-head"><h3>${dt.toLocaleDateString('de-DE', {weekday:'long', day:'numeric', month:'numeric'})} · ${x.t}${x.key ? ' <span class="badge">Hauptprogramm</span>' : ''}</h3>
      <span class="muted num">${x.min ? fm(x.min) : 'frei'}${x.d ? ' · ' + x.d : ''}</span></div>
      <div class="scroll"><table><tbody>${rows}</tbody></table></div>
      <ul class="check" style="list-style:disc">${x.steps.map(t => `<li>${t}</li>`).join('')}</ul>
      ${x.cut ? `<p class="muted small" style="margin:10px 0 0"><b class="ink">Wenn es nicht läuft:</b> ${x.cut}</p>` : ''}
      <button class="ghostbtn ${done ? 'on' : ''}" data-camp="${i}">${done ? '✓ Erledigt' : 'Als erledigt markieren'}</button></div>`;
  }).join('');
  $('view').innerHTML = `<div class="sess-head"><div><h2 class="h2">Trainingslager Fuerteventura</h2>
    <div class="sub">Sonntag, 3. bis Freitag, 8. Januar 2027 · Club Playitas · Anreise (2.) und Abreise (9.) ohne Rad</div></div></div>
    <div class="race-grid"><div class="col">
      <div class="card"><div class="stats"><div class="stat"><small>Radzeit gesamt</small><b class="num">${fm(tot)}</b></div><div class="stat"><small>Radtage</small><b class="num">5 von 6</b></div></div>
        <p style="margin:12px 0 0">Ziel ist Grundlage bei gutem Wetter, nicht Leistung. Zwei Hauptprogramm-Tage (Dienstag und Donnerstag), alles andere ist locker. Eine Einheit zu kürzen ist besser als alles durchzuziehen. Kein Krafttraining in dieser Woche.</p></div>
      ${list}</div>
    <div class="col">
      <div class="card"><h3>Mit Watt oder nach Puls?</h3><ol class="check">
        <li>Frag per E-Mail an bike@playitas.net, ob deine Assioma-Pedale montiert werden dürfen. Dann gelten die Watt-Werte (FTP ${state.ftp} W).</li>
        <li>Ohne Pedale: Puls und Gefühl. Bei Wärme und Wind liegt der Puls oft etwas höher als sonst.</li>
        <li>Pedalschlüssel mitnehmen und nach dem Montieren die Kurbellänge in der Favero-App prüfen.</li></ol></div>
      <div class="card"><h3>Rad und Ausrüstung</h3><ol class="check">
        <li>Leihrad nur für Hotelgäste. Vorab buchen per E-Mail oder Vorbuchungsformular 2027.</li>
        <li>Öffnungszeiten laut Cycle Centre: täglich 8–12 und 15–18 Uhr.</li>
        <li>Eigene Schuhe und Pedale mitbringen, die Kompatibilität mit den Leihrädern ist nicht garantiert.</li>
        <li>Helm (außerhalb von Ortschaften Pflicht), Licht, Windjacke, Sonnencreme, 2 Flaschen, Riegel, Ladekabel.</li>
        <li>Im Januar tagsüber etwa 21 °C, nachts etwa 15 °C. Der Passatwind ist oft stark: erst gegen den Wind hinaus, zurück mit Rückenwind.</li>
        <li>Die Zeit auf der Insel ist 1 h hinter Deutschland, Sonnenuntergang gegen 18:15 Uhr. Bei Anbruch der Dunkelheit zurück sein.</li></ol></div>
      <div class="card"><h3>Zurück im Plan</h3><ol class="check">
        <li>Samstag 9.1. Heimreise, Sonntag 10.1. und Montag 11.1. frei.</li>
        <li>Dienstag 12.1.: FTP-Test (aus Woche 9 verschoben). Bist du noch müde, auf Donnerstag schieben.</li>
        <li>Krafttraining A und B laufen ab Woche 10 wieder wie im Plan.</li></ol></div>
    </div></div>`;
  document.querySelectorAll('[data-camp]').forEach(b => b.onclick = () => { const k = 'camp-' + b.dataset.camp; setFlag('done', k, !flagVal('done', k)); render(); });
}

function renderRennen(){
  const pace = [
    {n:'Start bis Oberursel', d:'ca. 30 km, flach bis wellig', lo:.65, hi:.80, p:'Gruppe nutzen, nicht im Wind fahren. Antritte kurz mitgehen, nicht selbst führen. 2026: Ø Puls 150 in der ersten Stunde.'},
    {n:'Feldberg (Hohemark–Gipfel)', d:'13,3 km, ca. 620 Hm', lo:.85, hi:.90, p:'Erste 10 Min. nicht über ' + W(.92) + ' W. Früh leicht schalten, 70–80 U/min. 2026: 54:34 Min. bei Ø Puls 153.'},
    {n:'Abfahrt und Wellen', d:'Feldberg bis Mammolshain, ca. 35–40 km', lo:.65, hi:.80, p:'Hier essen und trinken. In der Gruppe bleiben.'},
    {n:'Mammolshain', d:'2,3 km, ca. 180 Hm, sehr steil', lo:.90, hi:1.00, p:'Kleinster Gang. Am Steinbruch nicht überziehen. 2026: 14:36 Min.'},
    {n:'Königstein bis Frankfurt', d:'ca. 20 km, meist bergab und flach', lo:.75, hi:.90, p:'Gruppe suchen, Windschatten. Erst auf den letzten 2 km alles geben.'}
  ];
  const rows = pace.map(x => `<tr><td><b>${x.n}</b><div class="muted small">${x.d}</div></td><td class="w num">${W(x.lo)}–${W(x.hi)} W</td><td class="num">${Math.round(x.lo*100)}–${Math.round(x.hi*100)} %</td><td class="small">${x.p}</td></tr>`).join('');
  const hist = [
    ['2024', '103,7 km', '1.490 Hm', '3:55:30', '26,4', '–', '–', '–'],
    ['2025', '103,8 km', '1.490 Hm', '4:11:32', '24,8', '146', '59:46', '16:05'],
    ['2026', '96,4 km', '1.313 Hm', '3:29:37', '27,6', '142', '54:34', '14:36']
  ].map(r => `<tr>${r.map((c, i) => `<td class="num ${i ? 'r' : ''}">${i ? c : `<b>${c}</b>`}</td>`).join('')}</tr>`).join('');
  $('view').innerHTML = `<div class="race-grid">
    <div class="col">
      <div class="card"><h3>Pacing bei FTP ${state.ftp} W</h3>
        <div class="scroll"><table class="pace"><thead><tr><th>Abschnitt</th><th>Ziel</th><th>% FTP</th><th>Hinweis</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="muted small" style="margin:10px 0 0">Die Strecke 2027 ist noch nicht veröffentlicht. Die Abschnitte folgen der Strecke von 2026.</p></div>
      <div class="card"><h3>Deine Rennen laut Strava</h3>
        <div class="scroll"><table><thead><tr><th>Jahr</th><th class="r">Strecke</th><th class="r">Höhe</th><th class="r">Fahrzeit</th><th class="r">km/h</th><th class="r">Ø Puls</th><th class="r">Feldberg</th><th class="r">Mammolshain</th></tr></thead><tbody>${hist}</tbody></table></div>
        <p class="muted small" style="margin:10px 0 0">2026 war die Strecke rund 7 km kürzer, die Gesamtzeiten sind deshalb nicht direkt vergleichbar, die Anstiege schon.</p></div>
    </div>
    <div class="col">
      <div class="card"><h3>Verpflegung</h3><ol class="check">
        <li>Ab Minute 20 essen, dann alle 20–30 Min.: 60–90 g Kohlenhydrate pro Stunde.</li>
        <li>Zwei Flaschen, eine davon mit Kohlenhydraten. Am Fuß des Feldbergs ein Gel.</li>
        <li>Nur essen, was du in den langen Ausfahrten getestet hast.</li>
        <li>Frühstück etwa 3 Stunden vor dem Start.</li></ol></div>
      <div class="card"><h3>Checkliste Vortag</h3><ol class="check">
        <li>Rad: Reifendruck, Kette, Di2-Akku, Bremsen.</li>
        <li>Assioma-Pedale laden, Polar laden.</li>
        <li>Startnummer, Transponder, Ausweis, Kleidung nach Wetter.</li>
        <li>Flaschen, Gels, Riegel, Anfahrt und Startblock klären.</li>
        <li>Früh schlafen.</li></ol></div>
      <div class="card"><h3>Puls als Kontrolle</h3><p class="muted" style="margin:0">Feldberg 2026: Ø 153. Liegt dein Puls in der ersten halben Stunde am Berg deutlich darüber, bist du zu schnell angegangen. Pulsbereich Schwelle: ${hrTxt(3)}.</p></div>
    </div></div>`;
}
