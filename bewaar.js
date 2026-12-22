// ---------- bewaren, reservekopie en puppycode ----------
// Op een iPhone heeft de app op het beginscherm een eigen geheugen, los van Safari. Daarom kan een puppy mee met een code.
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ALS_APP = navigator.standalone === true || ['standalone','fullscreen'].some(d => matchMedia(`(display-mode:${d})`).matches);
// In een venster van een andere site (de Claude-link) kan iOS het geheugen wissen zodra je afsluit.
const LOS_ZAND = IS_IOS && (self !== top || /claude/.test(location.hostname));
const VASTE_APP = 'erbi5000.github.io/hond';
const RESERVE = {
  open(){ return this.p = this.p || new Promise((ja, nee) => {
    const q = indexedDB.open('hond', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('puppy');
    q.onsuccess = () => { q.result.onclose = () => { this.p = null; }; ja(q.result); };
    q.onerror = q.onblocked = () => { this.p = null; nee(q.error); };
  }); },
  async doe(mode, werk){
    try{
      const db = await this.open();
      return await new Promise((ja, nee) => { const t = db.transaction('puppy', mode), r = werk(t.objectStore('puppy')); t.oncomplete = () => ja(r.result); t.onabort = t.onerror = () => nee(t.error); });
    }catch(_){ this.p = null; return undefined; }
  },
  zet(k, v){ return this.doe('readwrite', s => s.put(v, k)); },
  weg(k){ return this.doe('readwrite', s => s.delete(k)); },
  pak(k){ return this.doe('readonly', s => s.get(k)); }
};
let bewaardOk = true, bewaarMelding = false;
save = function(){
  const k = keyVan(S.ras), j = JSON.stringify(S);
  try{ localStorage.setItem(k, j); localStorage.setItem('hond.actief', S.ras); bewaardOk = localStorage.getItem(k) === j; }catch(_){ bewaardOk = false; }
  RESERVE.zet(k, j);
  if(!bewaardOk && !bewaarMelding){ bewaarMelding = true; setTimeout(() => toast('⚠️ Bewaren lukt niet op dit toestel. Maak een puppycode bij Instellingen.'), 600); }
};
function wisHond(ras){ localStorage.removeItem(keyVan(ras)); RESERVE.weg(keyVan(ras)); }
// Is een puppy uit het gewone geheugen verdwenen, dan komt hij terug uit de reservekopie.
async function herstel(){
  let terug = null;
  for(const ras of ALLE_IDS){
    if(load(ras)){ RESERVE.zet(keyVan(ras), localStorage.getItem(keyVan(ras))); continue; }
    const j = await RESERVE.pak(keyVan(ras)); if(!j || load(ras) || (S && S.ras === ras)) continue;
    try{ localStorage.setItem(keyVan(ras), j); terug = load(ras) || terug; }catch(_){}
  }
  if(terug && $('#sStart').classList.contains('on') && $('#dlg').hidden){ initStart(); toast(`${esc(terug.naam)} is weer terug!`); }
}

// ---------- puppycode ----------
const naarTekst = u => { let s = ''; u.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
const naarBytes = t => Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
const pers = async (u, Soort) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new Soort('deflate'))).arrayBuffer());
async function maakCode(g){
  const u = new TextEncoder().encode(JSON.stringify(g));
  try{ return 'PUPPY1.' + naarTekst(await pers(u, CompressionStream)); }catch(_){ return 'PUPPY0.' + naarTekst(u); }
}
async function leesCode(tekst){
  const r = /PUPPY([01])\.([\w-]+)/.exec(tekst.replace(/\s+/g,'')); if(!r) return null;
  try{
    let u = naarBytes(r[2]); if(r[1] === '1') u = await pers(u, DecompressionStream);
    const g = JSON.parse(new TextDecoder().decode(u));
    if(!g || g.v !== 1 || !ALLE_IDS.includes(g.ras) || !RASSEN[g.ras].kleuren[g.kleur] || typeof g.naam !== 'string' || !g.naam.trim() || !(g.dag >= 1)) return null;
    g.naam = g.naam.slice(0, 14);
    // een code is tekst van buiten: geen html toelaten (de naam en het kind op het diploma worden bij het tonen al veilig gemaakt)
    if(/[<>]/.test(JSON.stringify({...g, naam:'', proef:g.proef && {...g.proef, kind:''}}))) return null;
    return {...nieuweStaat(g.ras), ...g};
  }catch(_){ return null; }
}
function meeDlg(){
  const lijst = ALLE_IDS.map(load).filter(Boolean), dicht = () => { $('#dlg').hidden = true; if($('#sSpel').classList.contains('on')) sluit(); };
  dlg(`<h2>Puppy meenemen</h2><p>Elke plek heeft een eigen geheugen: Safari, de app op je beginscherm en een ander toestel. Met een puppycode neem je je puppy mee. Bewaar de code ook als reserve, bijvoorbeeld in Notities.</p>
    ${lijst.map(g => `<button class="choice" data-mee="${g.ras}"><span class="rondje">${portretHtml(g)}</span><div><b>Code van ${esc(g.naam)} maken</b><span>${RASSEN[g.ras].naam}, dag ${g.dag}</span></div></button>`).join('')}
    <div id="codeUit"></div>
    <div class="card"><b>Heb je een code?</b><textarea class="codevak" id="codeIn" rows="3" placeholder="Plak hier je puppycode" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><div id="codeMeld"></div><div class="row"><button class="btn" id="bHaal">Haal mijn puppy op</button></div></div>
    <div class="row"><button class="btn ghost" id="bMeeDicht">Terug</button></div>`, {onclick: async e => {
    const b = e.target.closest('[data-mee]');
    if(b){
      if(S && S.ras === b.dataset.mee && S.naam) save();
      const g = load(b.dataset.mee), code = await maakCode(g), tekst = `Puppycode van ${g.naam}:\n${code}`;
      $('#codeUit').innerHTML = `<div class="card"><b>De code van ${esc(g.naam)}</b><textarea class="codevak" id="codeVak" rows="3" readonly></textarea><div class="row"><button class="btn" id="bKopie">Kopieer</button>${navigator.share ? '<button class="btn ghost" id="bDeel">Deel</button>' : ''}</div><p class="small">Open daarna de app op de nieuwe plek, tik op "Puppy meenemen" en plak de code.</p></div>`;
      $('#codeVak').value = code;
      $('#bKopie').onclick = async ev => { ev.stopPropagation(); let ok = false;
        try{ await navigator.clipboard.writeText(code); ok = true; }catch(_){ const v = $('#codeVak'); v.focus(); v.setSelectionRange(0, code.length); try{ ok = document.execCommand('copy'); }catch(_){} }
        toast(ok ? 'Code gekopieerd!' : 'Houd de code ingedrukt en kies Kopieer.'); };
      if(navigator.share) $('#bDeel').onclick = ev => { ev.stopPropagation(); navigator.share({text:tekst}).catch(()=>{}); };
      $('#codeUit').scrollIntoView({behavior:'smooth', block:'nearest'});
      return;
    }
    if(e.target.id === 'bMeeDicht') return dicht();
    if(e.target.id === 'bHaal' || e.target.id === 'bVervang'){
      const g = await leesCode($('#codeIn').value);
      if(!g){ $('#codeMeld').innerHTML = expert('Deze code klopt niet helemaal. Kopieer hem nog een keer, van het begin tot het eind.','bad'); return; }
      const oud = load(g.ras);
      if(oud && e.target.id !== 'bVervang'){
        $('#codeMeld').innerHTML = expert(`Hier woont al een ${RASSEN[g.ras].naam}: ${esc(oud.naam)} (dag ${oud.dag}). In de code zit ${esc(g.naam)} (dag ${g.dag}). Er past er maar één van elk ras.`,'bad') + `<div class="row"><button class="btn alt" id="bVervang">Vervang ${esc(oud.naam)} door ${esc(g.naam)}</button></div>`; return; }
      S = g; zetRas(); save(); if(!bewaardOk) return;
      openHond(g.ras); toast(`${esc(g.naam)} is er weer!`);
    }
  }});
}
const startZonderTip = initStart;
initStart = function(){
  startZonderTip();
  const lijst = ALLE_IDS.map(load).filter(Boolean), g = lijst[0]; let t = '';
  if(LOS_ZAND) t = `<b>Let op:</b> op een iPhone of iPad kan deze versie je puppy vergeten als je afsluit. Speel in de vaste app: <a href="https://${VASTE_APP}/" target="_blank" rel="noopener">${VASTE_APP}</a>${g ? `. Neem ${esc(g.naam)} mee met een puppycode.` : ''}`;
  else if(IS_IOS && !ALS_APP) t = g
    ? `Speel je liever met het icoon op je beginscherm? Neem ${lijst.length > 1 ? 'je puppy\'s' : esc(g.naam)} dan mee met een puppycode.`
    : 'Zet de app eerst op je beginscherm (deelknop, dan "Zet op beginscherm") en kies dáár je puppy. Die app heeft een eigen geheugen.';
  else if(IS_IOS && ALS_APP && !g) t = 'Had je al een puppy in Safari? Maak daar een puppycode en haal hem hierheen.';
  $('#startTip').innerHTML = t; $('#startTip').hidden = !t;
};
$('#bMee').onclick = meeDlg;
if($('#sStart').classList.contains('on')) initStart();
herstel();
if(navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(()=>{});
