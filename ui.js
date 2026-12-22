'use strict';
// Bediening (v12, in de stijl van Mijn Gekko): naamkaart, ronde meters, vijf gekleurde knoppen, balk onderaan en het startscherm.

const uiImg = (n, cls='') => `<img class="${cls}" src="art/ui_${n}.webp" alt="">`;
const portretHtml = (g) => hondBeeld(g.ras, g.kleur, 'zit', 1, null);

// ---------- naamkaart ----------
function naamkaart(){
  const dd = DAGDELEN[DD[S.dd]], r = S.reeks || 0;
  $('#cNaam').innerHTML = `<span class="rondje">${hondPic('zit')}</span><span class="kn"><b>${esc(S.naam)}</b>
    <small><span>${dd.em} ${dd.naam} · ${leeftijdTxt()}</span></small>
    <small class="pillen"><span>${uiImg('u_ster')} ${S.topdagen||0} topdagen</span><span>${uiImg('u_vuur')} ${r} ${r===1?'dag':'dagen'}</span></small></span>`;
}

// ---------- ronde meters ----------
const BOOG = [135, 270];
function boogPad(f0, f1, r=38){
  const p = f => { const a = (BOOG[0]+BOOG[1]*f)*Math.PI/180; return [(50+r*Math.cos(a)).toFixed(2), (50+r*Math.sin(a)).toFixed(2)]; };
  return `M${p(f0)}A${r} ${r} 0 ${(f1-f0)*BOOG[1]>180?1:0} 1 ${p(f1)}`;
}
function rondMeter(id, titel, v, kleur, ic, onder, klas){
  const svg = `<path d="${boogPad(0,1)}" class="b0"/>${v>2?`<path d="${boogPad(0,clamp(v,4,100)/100)}" class="${kleur}"/>`:''}`;
  return `<button class="wijzer ${klas}" data-m="${id}"><div class="boog"><svg viewBox="8 8 84 74" aria-hidden="true">${svg}</svg><div class="mid">${uiImg(ic)}</div></div><b>${titel}</b><small>${onder}</small></button>`;
}
const blijNu = () => clamp(Math.round(.55*(100 - S.druk) + .45*S.bandje + 10), 0, 100);
METER_UITLEG.blij = 'Hoe blij en ontspannen je hond is. Te druk? Dan heeft hij beweging en hersenwerk nodig. Samen dingen doen maakt jullie band sterker.';
function renderMeters(){
  const e = S.energie, b = blijNu(), k = S.buik, p = S.blaas;
  let h = '';
  h += rondMeter('fit', 'Energie', e, e<20?'brood':e<35?'boranje':'bgroen', 'm_energie', e<20?'doodmoe':e<35?'wordt moe':e<75?'fit':'vol energie', e<20?'bad':e<35?'warn':'');
  h += rondMeter('blij', 'Blij', b, b<30?'brood':b<50?'boranje':'broze', 'm_blij', S.druk>=75?'te druk':b<30?'niet blij':b<50?'verveelt zich':b<80?'blij':'heel blij', b<30||S.druk>=75?'bad':b<50?'warn':'');
  h += rondMeter('buik', 'Buik', k, k<25?'brood':k<45?'boranje':'bgroen', 'm_honger', k>=75?'buikje vol':k>=45?'genoeg':k>=25?'heeft trek':'grote honger', k<25?'bad':k<45?'warn':'');
  h += rondMeter('plas', 'Plassen', Math.min(100, p), p>=85?'brood':p>=60?'boranje':'bblauw', 'm_blaas', p>=85?'moet nu!':p>=60?'moet zo':'nog goed', p>=85?'bad':p>=60?'warn':'');
  $('#meters').innerHTML = h;
  $('#meters').onclick = e => { const b = e.target.closest('[data-m]'); if(b) toast(METER_UITLEG[b.dataset.m]); };
}

// ---------- vijf knoppen ----------
const GROEP = {
  voeren:{naam:'Voeren', ic:'g_voeren', acts:['eten','water']},
  uitlaten:{naam:'Uitlaten', ic:'g_uitlaten', acts:['plas','uitlaat']},
  spelen:{naam:'Spelen', ic:'g_spelen', acts:['spel','train']},
  verzorg:{naam:'Verzorgen', ic:'g_verzorg', acts:['verzorg','slaap']},
  checken:{naam:'Checken', ic:'g_checken', acts:['kijk','vet']}
};
const ACT_INFO = {
  eten:['Eten geven','🍖','Een afgewogen maaltijd, op vaste tijden.'], water:['Vers water','💧','Elke dag een schone bak met vers water.'],
  plas:['Plassen in de tuin','🌳','Even kort naar buiten. Een pup moet heel vaak!'], uitlaat:['Wandelen','🦮','Over straat of door het park.'],
  spel:['Samen spelen','🎾','Gooien, zoeken of touwtrekken.'], train:['Trainen','🎓','Korte lesjes: zit, af, kom en netjes aan de lijn.'],
  verzorg:['Borstelen en verzorgen','🪮','Vacht, nagels, oren en tanden.'], slaap:['Slapen','😴','Een dutje in de mand of de bench.'],
  kijk:['Goed kijken','🔍','Hoe gaat het met hem? Gewicht, band en zindelijkheid.'], vet:['Dierenarts','🩺','Entingen, ontwormen, en als hij ziek is.']
};
function actStaat(){
  const done = {plas:S.t.plas, uitlaat:S.t.uitlaat, eten:!magEten(), water:S.td.water, spel:S.t.spel, train:S.t.train, slaap:S.t.slaap, verzorg:S.t.verzorg, kijk:S.t.kijk};
  const let_ = {plas:S.blaas>=60, eten:S.buik<40 && S.dd!==3, water:!S.td.water, slaap:S.energie<30, spel:S.druk>=65, vet:aandachtVet()};
  return {done, let_};
}
function renderActs(){
  const {let_} = actStaat();
  $('#acts').innerHTML = Object.entries(GROEP).map(([g,x]) => `<button class="groep g-${g} ${x.acts.some(a=>let_[a])?'nodig':''}" data-g="${g}"><span>${uiImg(x.ic)}<b>${x.naam}</b></span></button>`).join('');
}
function openGroep(g){
  if(!S) return;
  const {done, let_} = actStaat(), x = GROEP[g];
  dlg(`<h2 class="gt g-${g}">${uiImg(x.ic)}${x.naam}</h2><div class="choices">${x.acts.map(a => { const [naam, em, wat] = ACT_INFO[a];
      return `<button class="choice act2 ${done[a]?'done':''} ${let_[a]?'nodig':''}" data-a="${a}"><div class="em">${em}</div><div><b>${naam}</b><span>${wat}</span></div></button>`; }).join('')}</div>
    <div class="row"><button class="btn ghost" onclick="sluit()">Terug</button></div>`, {onclick: e => { const b = e.target.closest('.act2'); if(b){ $('#dlg').hidden = true; actie(b.dataset.a); } }});
}
$('#acts').addEventListener('click', e => { const b = e.target.closest('.groep'); if(b){ SFX.speel('klik'); openGroep(b.dataset.g); } });

// ---------- goed kijken: hoe gaat het met je hond? ----------
function kijken(){
  S.t.kijk = true; S.td.zorg = true; save();
  const z = Object.keys(S.ziek).filter(k => !S.ziek[k].beh), n = N(), et = entingNodig(), w = wormNodig();
  const regel = (em, t, v, k='') => `<div class="kijkr ${k}"><span class="em">${em}</span><b>${t}</b><span>${v}</span></div>`;
  dlg(`<h2>🔍 Goed kijken naar ${n}</h2><div class="kijk">${hondPic('staan')}</div>
    <div class="kijklijst">
      ${regel('⚖️','Gewicht', `${S.kg.toFixed(1)} kilo (wordt ±${R.volw})`)}
      ${regel('🎂','Leeftijd', leeftijdTxt())}
      ${regel('💛','Jullie band', `${Math.round(S.bandje)}%`, S.bandje<30?'warn':'')}
      ${regel('🏠','Zindelijk', `${Math.round(S.zind)}%`, S.zind<50?'warn':'')}
      ${regel('🤒','Gezond?', z.length ? ZIEKTES[z[0]].teken : 'Ogen helder, neus vochtig, vacht glanzend', z.length?'bad':'')}
      ${regel('💉','Entingen', et ? 'Er is een enting nodig' : 'Op tijd', et?'warn':'')}
      ${regel('🐛','Ontwormen', w ? 'Tijd om te ontwormen' : 'Op tijd', w?'warn':'')}
    </div>
    ${expert(z.length || et || w ? `Ga met ${n} naar de dierenarts (🩺).` : `Goed gedaan! Elke dag even goed kijken is belangrijk: zo zie je het snel als ${hij()} ziek wordt.`, z.length?'bad':'good')}
    <div class="row">${z.length||et||w?`<button class="btn alt" id="bNaarVet">Naar de dierenarts</button>`:''}<button class="btn" onclick="sluit()">Oké</button></div>`);
  const v = $('#bNaarVet'); if(v) v.onclick = ev => { ev.stopPropagation(); $('#dlg').hidden = true; actie('vet'); };
  render();
}
const _actie = actie;
actie = function(a){ if(a==='kijk') return kijken(); return _actie(a); };

// ---------- balk onderaan ----------
function naarKamer(){ if(S && S.naam) save(); $('#dlg').hidden = true; show('sStart'); initStart(); }
$('#bKamer').onclick = naarKamer;
$('#bZorg').onclick = () => doelenDlg();
$('#bSpullen').onclick = () => actie('regel');

// ---------- afsluiten ----------
// Een webapp mag zichzelf niet op elk toestel sluiten. Lukt het niet, dan blijft een rustig afscheidsscherm staan.
function afsluiten(){
  if(S && S.naam) save();
  if(SFX.ctx){ SFX.ctx.close().catch(()=>{}); SFX.ctx = null; }
  const actief = ALLE_IDS.map(load).filter(Boolean).find(g => g.ras === localStorage.getItem('hond.actief')) || ALLE_IDS.map(load).find(Boolean);
  const d = document.createElement('div'); d.id = 'dag';
  d.innerHTML = `${actief ? hondBeeld(actief.ras, actief.kleur, 'slaap', 1, null) : ''}<h2>Tot straks!</h2>
    <p>${actief ? LOS_ZAND ? `Op een iPhone kan deze versie ${esc(actief.naam)} vergeten. Maak eerst een puppycode bij "Puppy meenemen".` : bewaardOk ? `Alles is bewaard. ${esc(actief.naam)} gaat lekker rusten.` : 'Let op: bewaren lukt niet op dit toestel. Maak eerst een puppycode.' : 'Tot de volgende keer.'}</p><p class="small" hidden>Je kunt de app nu wegvegen.</p><button class="btn" hidden>Toch nog even spelen</button>`;
  document.body.append(d);
  const terug = () => { document.removeEventListener('visibilitychange', weer); d.remove(); };
  const weer = () => { if(!document.hidden) terug(); };   // later weer geopend: gewoon verder
  document.addEventListener('visibilitychange', weer);
  d.querySelector('button').onclick = terug;
  const vol = document.fullscreenElement || document.webkitFullscreenElement;
  if(vol) try{ Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(()=>{}); }catch(_){}
  setTimeout(() => { window.close(); setTimeout(() => d.querySelectorAll('[hidden]').forEach(x => x.hidden = false), 500); }, 900);
}
$('#bStop').onclick = afsluiten;

// ---------- startscherm ----------
function toestand(g){
  const s0 = S; S = g; zetRas();
  try{
    if(S._winkel) return ['Wacht op de boodschappen','warn'];
    if(Object.keys(S.ziek).some(k=>!S.ziek[k].beh)) return ['Voelt zich niet goed','bad'];
    if(S.blaas >= 85) return ['Moet nodig plassen!','bad'];
    if(S.buik < 30) return ['Heeft honger','warn'];
    if(!S.td.water) return ['Wil vers water','warn'];
    if(S.druk >= 75) return ['Wil spelen en rennen','warn'];
    return [S.dd===3 ? 'Slaapt lekker' : 'Kwispelt, alles goed','goed'];
  } finally { S = s0; if(S) zetRas(); }
}
initStart = function(){
  const lijst = ALLE_IDS.map(load).filter(Boolean), laatst = localStorage.getItem('hond.actief');
  lijst.sort((a,b) => (b.ras===laatst)-(a.ras===laatst));
  $('#startTekst').textContent = lijst.length ? (lijst.length>1 ? 'Bij wie ga je kijken?' : 'Fijn dat je er weer bent!') : 'Kies een pup, geef hem een naam en zorg ervoor. Uitlaten, spelen, trainen en zindelijk maken. Net als echt!';
  const held = lijst[0] || {ras:'golden', kleur:'lg'};
  $('#hero').innerHTML = hondBeeld(held.ras, held.kleur, 'zit', lijst[0] ? 1 : 1, null);
  seizoenHeld();
  LEEF.toon($('#hero'), fotoNaam(held.ras, held.kleur, 'zit', 1), null, {hard:true});
  $('#gLijst').innerHTML = lijst.map(g => { const [t,k] = toestand(g);
    return `<button class="dierkaart" data-ga="${g.ras}"><span class="rondje">${portretHtml(g)}</span><span class="dk"><b>${esc(g.naam)}</b><small>${RASSEN[g.ras].naam} · dag ${g.dag}</small><em class="${k}">${t}</em></span><i class="pijl"></i></button>`; }).join('');
  $('#gLijst').onclick = e => { const b = e.target.closest('[data-ga]'); if(b) openHond(b.dataset.ga, !!(S && S.ras!==b.dataset.ga)); };
  const vrij = RAS_IDS.filter(k => !lijst.find(g=>g.ras===k));
  $('#bNieuw').hidden = !vrij.length;
  $('#bNieuw').className = lijst.length ? 'btn ghost' : 'btn big';
  $('#bNieuw').textContent = lijst.length ? 'Nog een puppy erbij' : 'Kies je puppy';
  $('#bNieuw').onclick = () => stapRas(vrij, lijst.length>0);
};
initStart();
(function(){ const a = localStorage.getItem('hond.actief'); if(a && load(a) && !TEST) openHond(a); })();
