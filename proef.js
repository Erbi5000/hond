'use strict';
// De Zorgproef (v13, zoals bij Mijn Gekko): echte dagen goed zorgen, om aan papa en mama te laten zien. En het fotoboek.
// S.echt[dag] = {n:{taak:1}, d:{taak:1}}: wat er op die echte kalenderdag nodig was en wat er gedaan is.
// Doorklikken naar de volgende dag (S.geklikt) telt niet mee, tot de echte klok de hond weer heeft ingehaald.

const TAAK = {
  maal:['Alle maaltijden','🍖','eten'], water:['Vers water','💧','water'], buiten:['Vaak naar buiten','🌳','plas'],
  uit:['Een wandeling','🦮','uitlaat'], spel:['Spelen of trainen','🎾','spel'], zorg:['Aaien, borstelen of goed kijken','🪮','verzorg']
};
const dagIndex = () => TEST ? 30000 + S.dag : nu().dag;
function takenNu(){
  const td = S.td, al = td.al || {}, n = m() < 4 ? 4 : 3, k = x => (td[x]||0) - (al[x]||0);  // al = wat er tijdens het vooruit klikken al gedaan was
  return [['maal', (td.maal||0) >= maalNodig()], ['water', !!td.water], ['buiten', k('plas')+k('uit') >= n], ['uit', k('uit') >= 1], ['spel', k('spel')+k('train') >= 1], ['zorg', !!td.zorg]];
}
function proefBij(){
  S.echt = S.echt || {}; const i = dagIndex(), r = S.echt[i] = S.echt[i] || {n:{}, d:{}};
  if(S.geklikt && (S.voor||0) === 0){  // de echte klok heeft de hond ingehaald: wat gisteravond vooruit gedaan is, telt niet voor vandaag
    const {plas, uit, spel, train} = S.td; S.geklikt = false; S.td.al = {plas, uit, spel, train}; S.td.zorg = false; save(); }
  if(S.geklikt && !TEST) return r;
  takenNu().forEach(([id, klaar]) => { r.n[id] = 1; if(klaar) r.d[id] = 1; });
  const oud = Object.keys(S.echt); if(oud.length > 400) delete S.echt[oud[0]];
  return r;
}
const dagScore = r => { if(!r) return 0; const n = Object.keys(r.n), g = n.filter(k => r.d[k]).length; return !n.length || g===0 ? 0 : g===n.length ? 2 : 1; };  // 0 = gemist, 1 = half, 2 = goed
function proefStand(){
  const p = S.proef; if(!p) return null;
  const nu = dagIndex(), l = []; for(let i=p.start; i<=(p.af||nu); i++) l.push([i, dagScore(S.echt && S.echt[i])]);
  return {l, goed:l.filter(x=>x[1]===2).length, half:l.filter(x=>x[1]===1).length, mis:l.filter(x=>x[1]===0 && x[0]!==nu).length};
}
// na elke render: bijhouden, en de stand in het Vandaag-knopje laten zien
function proefBijwerken(){
  if(!S || !S.naam) return;
  proefBij(); const p = S.proef, st = p && proefStand();
  if(p && !p.af && st.goed >= p.doel){ p.af = dagIndex(); S.sterren = (S.sterren||0) + p.doel; save(); setTimeout(() => { if($('#dlg').hidden && !doeNu){ SFX.speel('tada'); confetti(); diploma(); } }, 900); }
  const b = $('#bDoelen'); if(b && p && !b.querySelector('.pr')) b.insertAdjacentHTML('beforeend', `<span class="pr">🏆 ${p.af ? '✓' : st.goed+'/'+p.doel}</span>`);
  fotoKijk();
}
const datum = i => TEST ? 'speeldag '+(i-30000) : new Date(i*864e5).toLocaleDateString('nl-NL', {day:'numeric', month:'long', timeZone:'UTC'});
function proef(){
  const r = proefBij(), p = S.proef, st = proefStand(); save();
  let h = `<h2>🏆 Zorgproef</h2><p><b>Dit heeft ${N()} vandaag nodig:</b></p><div class="taken">${Object.keys(TAAK).map(k => `<button data-taak="${k}" class="${r.d[k]?'ja':''}"><span class="em">${TAAK[k][1]}</span><span>${TAAK[k][0]}</span><i>${r.d[k]?'✓':''}</i></button>`).join('')}</div>`;
  if(S.geklikt && !TEST) h += expert(`Je bent vooruit geklikt naar een nieuwe dag. Dat mag, maar voor de Zorgproef tellen alleen echte dagen. Morgenochtend telt het weer mee.`);
  if(!p) h += expert(`Wil jij aan papa en mama laten zien dat je goed voor een hond kunt zorgen? Start de Zorgproef. Het gaat om echte dagen op de kalender: doorklikken telt niet mee.`) + `<div class="row"><button class="btn ghost" data-doel="14">14 goede dagen</button><button class="btn" data-doel="30">30 goede dagen</button></div>`;
  else {
    h += `<p><b>${p.af ? 'Gehaald!' : Math.min(st.goed,p.doel)+' van de '+p.doel+' goede dagen'}</b></p><span class="doevul breed"><i style="width:${Math.min(100, st.goed/p.doel*100)}%"></i></span>${stempels(st)}`;
    if(!p.af) h += `<p class="small">Een dag gemist? Dat mag, je proef gaat gewoon verder. Hij duurt dan alleen een dag langer.</p>`;
  }
  h += `<div class="row">${p&&p.af?'<button class="btn" data-dip="1">Mijn diploma</button>':''}<button class="btn ghost" data-ouders="1">Voor papa en mama</button><button class="btn ghost" data-foto="1">Fotoboek</button><button class="btn" onclick="sluit()">${p&&p.af?'Sluiten':'Verder'}</button></div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.doel){ S.proef = {doel:+b.dataset.doel, start:dagIndex()}; SFX.speel('pling'); save(); proef(); }
    if(b.dataset.dip) diploma();
    if(b.dataset.ouders) boek('ouders');
    if(b.dataset.foto) boek('foto');
    const k = b.dataset.taak; if(k){ $('#dlg').hidden = true; if(k==='zorg') openGroep('verzorg'); else if(k==='spel') openGroep('spelen'); else if(k==='buiten') openGroep('uitlaten'); else actie(TAAK[k][2]); }
  }});
}
function stempels(st){
  const nu = dagIndex(), l = st.l.slice(-42);
  return `<div class="stempels">${l.map(([i,s]) => `<i class="s${s}${i===nu?' nu':''}" title="${datum(i)}">${s===2?'✓':s===1?'½':i===nu?'':'·'}</i>`).join('')}</div>`;
}
// voor de ouders: eerlijke cijfers over echte dagen, en vragen om samen over te praten
function ouderProef(){
  const nu = dagIndex(), e = S.echt || {}, ks = Object.keys(e).map(Number), van = S.proef ? S.proef.start : Math.min(nu, ...(ks.length?ks:[nu])), tot = S.proef && S.proef.af || nu;
  let goed = 0, half = 0, mis = 0; const verg = {}, l = [];
  for(let i=van; i<=tot; i++){ const s = dagScore(e[i]); l.push([i,s]); if(i===nu && s<2) continue; s===2?goed++:s===1?half++:mis++; if(e[i]) Object.keys(e[i].n).forEach(k => { if(!e[i].d[k]) verg[k] = (verg[k]||0)+1; }); }
  const top = Object.entries(verg).sort((a,b)=>b[1]-a[1])[0], n = N();
  const V = [`Waarom moet een pup zo vaak naar buiten?`, `Wie laat ${n} uit als jij op school zit?`, `Wie zorgt er voor ${n} als we op vakantie gaan?`, `Wat vind je het leukst aan zorgen, en wat het minst?`,
    `Wat doe je als het regent en je geen zin hebt om te wandelen?`, `Wat kost een echte hond per maand, denk je? Kijk bij Kosten.`, `Wat doe je als een pup in huis plast? En wat juist niet?`, `Een ${R.kort} wordt ${R.leeftijd} oud. Hoe oud ben jij dan?`];
  return `<div class="card rapport"><b>Echt gezorgd sinds ${datum(van)}</b><div class="drie"><span class="s2"><b>${goed}</b>goede dagen</span><span class="s1"><b>${half}</b>half gedaan</span><span class="s0"><b>${mis}</b>gemist</span></div>
    ${stempels({l})}<p class="small">Dit zijn echte dagen op de kalender. Vooruit geklikte speeldagen tellen niet mee. Een goede dag = alle maaltijden, vers water, vaak naar buiten, een wandeling, spelen of trainen, en aandacht.${top ? ` Het vaakst vergeten: <b>${TAAK[top[0]][0].toLowerCase()}</b> (${top[1]} keer).` : ''}</p></div>
    <div class="card"><b>Om samen over te praten</b><ul>${[0,1,2].map(i => `<li>${V[(nu+i*3)%V.length]}</li>`).join('')}</ul></div>`;
}

// ---------- diploma ----------
function diploma(){
  if(!S.proef || !S.proef.af) return;
  if(!S.proef.kind) return dlg(`<h2>🏆 Je hebt de Zorgproef gehaald!</h2><p>Je hebt ${S.proef.doel} echte dagen goed voor ${N()} gezorgd. Daar horen een diploma en ${S.proef.doel} sterren bij.</p><p><b>Welke naam komt erop?</b></p>
    <input class="namein" id="dNaam" maxlength="24" autocomplete="off" enterkeyhint="done"><div class="row"><button class="btn" id="bDip">Maak mijn diploma</button></div>`,
    {onclick: e => { if(e.target.id!=='bDip') return; const v = $('#dNaam').value.trim(); if(!v) return $('#dNaam').focus(); S.proef.kind = v; save(); diploma(); }});
  dlg(`<h2>🏆 Diploma</h2><div id="dipl"><p>Even tekenen…</p></div><div class="row"><button class="btn ghost" id="bDeel">Opslaan of delen</button><button class="btn" onclick="sluit()">Klaar</button></div>`);
  tekenDiploma().then(cv => { const im = new Image(); im.src = cv.toDataURL('image/jpeg', .92); im.alt = 'Diploma'; const d = $('#dipl'); if(!d) return; d.replaceChildren(im);
    $('#bDeel').onclick = ev => { ev.stopPropagation(); cv.toBlob(async b => { const f = new File([b], 'zorgdiploma.jpg', {type:'image/jpeg'});
      try{ if(navigator.canShare && navigator.canShare({files:[f]})) return await navigator.share({files:[f]}); }catch(x){ if(x.name==='AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'zorgdiploma.jpg'; a.click(); toast('Je diploma is opgeslagen.'); }, 'image/jpeg', .92); };
  });
}
const laadPlaat = src => new Promise(r => { if(!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
async function tekenDiploma(){
  const W = 1000, H = 1400, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), st = proefStand(), p = S.proef;
  const fn = fotoNaam(S.ras, S.kleur, 'zit', pupF());
  const [hout, kamer, hond] = await Promise.all([laadPlaat('art/u_hout.webp'), laadPlaat('art/bg_kamer.webp'), laadPlaat(fn && `art/${fn}.webp`)]);
  if(document.fonts) await document.fonts.ready;
  if(hout) for(let x=0;x<W;x+=hout.width) for(let y=0;y<H;y+=hout.height) c.drawImage(hout, x, y); else { c.fillStyle = '#c98d52'; c.fillRect(0,0,W,H); }
  c.shadowColor = 'rgba(50,25,5,.5)'; c.shadowBlur = 26; c.fillStyle = '#fdf4e4'; c.fillRect(56,56,W-112,H-112); c.shadowBlur = 0; c.strokeStyle = '#c99a63'; c.lineWidth = 4; c.strokeRect(80,80,W-160,H-160);
  c.textAlign = 'center'; const f = (g,w=900) => c.font = `${w} ${g}px Nunito, sans-serif`;
  const schrijf = (t, y, g, k='#4a2d12', w=900) => { f(g,w); while(c.measureText(t).width > W-240 && g > 18) f(--g,w); c.fillStyle = k; c.fillText(t, W/2, y); };
  schrijf('Zorgdiploma', 196, 92, '#7a4a20'); schrijf('Dit diploma is van', 262, 32, '#80603f', 800); schrijf(p.kind, 348, 74, '#3f7326');
  const fx = 180, fy = 392, fw = 640, fh = 440, rr = (x,y,w,h) => { c.beginPath(); c.roundRect ? c.roundRect(x,y,w,h,26) : c.rect(x,y,w,h); };
  c.save(); rr(fx,fy,fw,fh); c.clip();
  if(kamer){ const s = Math.max(fw/kamer.width, fh/kamer.height); c.drawImage(kamer, fx+(fw-kamer.width*s)/2, fy+(fh-kamer.height*s)*.75, kamer.width*s, kamer.height*s); }
  if(hond){ const s = Math.min(fw*.62/hond.width, fh*.78/hond.height), w = hond.width*s, h = hond.height*s, x = fx+(fw-w)/2, y = fy+fh-h-24;
    c.fillStyle = 'rgba(20,8,0,.35)'; c.beginPath(); c.ellipse(x+w/2, y+h-8, w*.4, 16, 0, 0, 6.3); c.fill(); c.drawImage(hond, x, y, w, h); }
  c.restore(); c.strokeStyle = '#8d5a2b'; c.lineWidth = 7; rr(fx,fy,fw,fh); c.stroke();
  schrijf(`${S.naam}, ${R.naam.toLowerCase()}`, 894, 40); schrijf(`${p.doel} echte dagen goed verzorgd`, 962, 50, '#3f7326'); schrijf(TEST ? '' : `van ${datum(p.start)} tot en met ${datum(p.af)}`, 1010, 28, '#80603f', 800);
  schrijf('Eten, water, naar buiten, wandelen, spelen en aandacht.', 1068, 28, '#4a2d12', 800);
  if(st.mis || st.half) schrijf(`${st.half ? st.half+(st.half===1?' dag':' dagen')+' half gedaan' : ''}${st.half&&st.mis?', ':''}${st.mis ? st.mis+(st.mis===1?' dag':' dagen')+' gemist' : ''}. En toch doorgezet!`, 1108, 26, '#80603f', 800);
  c.strokeStyle = '#a07a50'; c.lineWidth = 2.5; [[150,430],[570,850]].forEach(([a,b]) => { c.beginPath(); c.moveTo(a,1240); c.lineTo(b,1240); c.stroke(); }); f(24,800); c.fillStyle = '#80603f'; c.fillText('Handtekening verzorger', 290, 1276); c.fillText('Handtekening papa of mama', 710, 1276);
  return cv;
}

// ---------- fotoboek ----------
// [id, titel, raadsel zolang je het niet hebt, wanneer, houding, achtergrond]
const MOMENT = [
  ['eerste','De eerste dag','', () => true, 'zit', 'kamer'],
  ['buiten','Buiten geplast!','Ga vaak met je pup naar de tuin', () => S.stats.plas >= 1, 'staan', 'park'],
  ['wandel','De eerste wandeling','Met de riem naar buiten', () => S.stats.wandel >= 1, 'ren', 'straat'],
  ['aai','Lekker geaaid','Rustig aaien, tien keer', () => (S.stats.aai||0) >= 10, 'lig', 'kamer'],
  ['borstel','Glanzende vacht','Pak de borstel', () => (S.stats.borstel||0) >= 1, 'staan', 'kamer'],
  ['vang','Gevangen!','Gooi een bal of frisbee', () => (S.stats.vang||0) >= 1, 'spring', 'park'],
  ['kunst','Het eerste kunstje','Elke dag even trainen', () => KUNST_IDS.some(id => (S.k[id]||0) >= 100), 'zit', 'kamer'],
  ['zind','Zindelijk!','Vaak naar buiten en belonen', () => !!S.mijl.zind, 'zit', 'kamer'],
  ['m3','Drie maanden oud','Gewoon goed blijven zorgen', () => S.lft >= 91, 'staan', 'park'],
  ['beter','Weer beter','Goed kijken en op tijd naar de dierenarts', () => S.stats.ziektes.length > 0 && !Object.keys(S.ziek).some(k => !S.ziek[k].beh), 'zit', 'kamer'],
  ['week','Zeven goede dagen','Echte dagen, met alles gedaan', () => Object.values(S.echt||{}).filter(r => dagScore(r)===2).length >= 7, 'zit', 'kamer'],
  ['proef','Zorgproef gehaald','Laat zien dat je het kunt', () => !!(S.proef && S.proef.af), 'zit', 'kamer']
];
const ACHTER = {kamer:'bg_kamer', park:'bg_park', straat:'bg_straat'};
function fotoKijk(){
  const eerst = !S.album, a = S.album = S.album || {}; let nieuw = null;
  MOMENT.forEach(([id, titel,, als, pose]) => { if(a[id]) return; let ja = false; try{ ja = als(); }catch(e){} if(!ja) return;
    a[id] = {dag: id==='eerste' ? 1 : S.dag, pose, pup: id==='eerste' ? 1 : pupF()}; nieuw = titel; });
  if(nieuw){ save(); if(!eerst) setTimeout(() => { if($('#toast').hidden && $('#dlg').hidden && !doeNu) toast(`📖 Nieuwe foto in je fotoboek: ${nieuw}`); }, 2900); }
}
function album(){
  fotoKijk(); const a = S.album;
  return `<p class="small">${Object.keys(a).length} van de ${MOMENT.length} momenten met ${N()}. De rest komt vanzelf, als je goed blijft zorgen.</p><div class="fotos">${MOMENT.map(([id,titel,raadsel,,,bg],n) => { const f = a[id], b = ACHTER[bg];
    return f ? `<figure style="rotate:${[-1.6,1.2,-.6,1.8][n%4]}deg"><div style="background-image:url(art/${ART.has(b)?b:'bg_kamer'}.webp)">${hondBeeld(S.ras, S.kleur, f.pose, f.pup, KLEUR_BAND[S.band])}</div><figcaption><b>${titel}</b>dag ${f.dag}</figcaption></figure>`
      : `<figure class="leeg"><div>?</div><figcaption>${raadsel}</figcaption></figure>`; }).join('')}</div>`;
}

// ---------- vastknopen ----------
const _render = render;
render = function(){ _render(); if(S && $('#sSpel').classList.contains('on')) proefBijwerken(); };
$('#bZorg').onclick = () => { if(S){ SFX.speel('klik'); proef(); } };
