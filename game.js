'use strict';
// ---------- hulpjes ----------
const $ = s => document.querySelector(s);
const rnd = (a,b) => a + Math.random()*(b-a);
const kans = p => Math.random() < p;
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pick = a => a[Math.floor(Math.random()*a.length)];
const keyVan = ras => `hond.${ras}.v1`;
const TEST = /[?&]test\b/.test(location.search);
let S = null, R = RASSEN.herder;

const KLEUR_BAND = {rood:'#d23b3b', roze:'#ef7fb1', paars:'#8a55c9', blauw:'#3a78d4', turkoois:'#2bb3a8', groen:'#3e9a46', geel:'#f2c230', oranje:'#ee8530', zwart:'#2a2a2a', bruin:'#8a5a32'};

function nieuweStaat(ras){
  const r = RASSEN[ras];
  return {
    v:1, ras, kleur:Object.keys(r.kleuren)[0], naam:'', sex:'reu', band:'rood', mandKl:'blauw',
    lft:56, dag:1, dd:0, kg:r.start, dik:0, groeiTekort:0,
    blaas:60, poep:1, buik:70, energie:70, druk:30, bandje:20, zind:5, soc:10, bijt:30, vacht:90, tanden:100, nagels:0, oren:0, gewricht:0,
    k:{}, spullen:{}, plassen:[], poepjes:[], bezit:{},
    t:{}, td:{maal:0, snoep:0, wandel:0, water:false},
    ent:{e6:-14}, worm:-2, vlo:-30, chip:false, cursus:null, verz:false, slaapt:false, nacht:null,
    ziek:{}, weetjes:{}, stats:{plas:0, ongeluk:0, wandel:0, km:0, spel:0, train:0, vet:0, ziektes:[], vang:0, nachtGoed:0}, kosten:{}, sterren:0, log:[], voor:0, realPos:null, mijl:{}
  };
}
const m = () => S.lft / 30.4;            // leeftijd in maanden
const wk = () => Math.floor(S.lft / 7);  // leeftijd in weken
const pupF = () => clamp(1 - (S.lft - 56) / 300, 0, 1); // 1 = jonge pup, 0 = volwassen (uiterlijk)
const hij = () => S.sex==='teef' ? 'zij' : 'hij';
const Hij = () => S.sex==='teef' ? 'Zij' : 'Hij';
const hem = () => S.sex==='teef' ? 'haar' : 'hem';
const zijn = () => S.sex==='teef' ? 'haar' : 'zijn';
const Zijn = () => S.sex==='teef' ? 'Haar' : 'Zijn';
const N = () => esc(S.naam);
const E = k => R.e[k];
const maalNodig = () => S.lft < 91 ? 4 : S.lft < 183 ? 3 : 2;
// een jonge pup eet 4 keer: 's ochtends, 's middags, 's avonds en nog een keertje voor het slapen
const magEten = () => !S.t.eten || (S.dd===2 && maalNodig()===4 && S.t.eten !== 2);
const maxWandel = () => Math.max(10, Math.round(m() * 10 / 5) * 5);
const ingeent = () => !!S.ent.e12 && S.lft - S.ent.e12 >= 14;
const heeft = id => !!S.spullen[id];
const leeftijdTxt = () => S.lft < 112 ? `${wk()} weken` : S.lft < 730 ? `${Math.floor(m())} maanden` : `${Math.floor(S.lft/365)} jaar`;

function save(){ try{ localStorage.setItem(keyVan(S.ras), JSON.stringify(S)); localStorage.setItem('hond.actief', S.ras); }catch(e){} }
function load(ras){ try{ const s = JSON.parse(localStorage.getItem(keyVan(ras))); if(s && s.v===1 && s.naam) return s; }catch(e){} return null; }
function zetRas(){ R = RASSEN[S.ras]; }
function betaal(post, bedrag){ S.kosten[post] = (S.kosten[post]||0) + bedrag; }

function dlg(html, opts={}){
  const box = $('#dlgbox'); box.innerHTML = html; $('#dlg').hidden = false; box.scrollTop = 0; $('#toast').hidden = true;
  box.onclick = opts.onclick || null;
}
function sluit(){ $('#dlg').hidden = true; $('#dlgbox').onclick = null; render(); if(naarBak.straks){ naarBak.straks = false; naarBak(); } }
let toastT;
function toast(t){ const el=$('#toast'); el.innerHTML=t; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>el.hidden=true, 3000); }
function expert(t, soort=''){ return `<div class="expert ${soort}"><div class="av">🐶</div><div>${t}</div></div>`; }
function oordeelHtml(v, t){ return expert(`<b>${v==='goed'?'Goed!':v==='kan'?'Kan, maar...':'Niet doen!'}</b> ${t}`, v==='goed'?'good':v==='fout'?'bad':''); }
function leer(id){
  const W = WEETJES[id];
  if(!W || (W[2] && !W[2].includes(S.ras))) return '';
  if(!S.weetjes[id]){ S.weetjes[id]=S.dag; save(); return `<div class="expert good"><div class="av">📖</div><div><b>Nieuw weetje: ${W[0]}</b><br>${W[1]}</div></div>`; }
  return '';
}
function show(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on', s.id===id)); }
const ok = (t='Oké') => `<div class="row"><button class="btn" onclick="sluit()">${t}</button></div>`;
const hondPic = (pose='staan', pup=pupF(), ras=S.ras, kleur=S.kleur, band=S && KLEUR_BAND[S.band]) => hondBeeld(ras, kleur, pose, pup, band);
// Foto's (Gemini) komen later; dan kiest hondBeeld een plaatje. Tot die tijd: tekening.
function fotoNaam(ras, kleur, pose, pup){
  const p = pup > .68;
  const map = p ? {staan:'p_staan', zit:'p_zit', lig:['p_lig','p_zit'], slaap:'p_slaap', ren:'p_ren', spring:'p_ren'}
                : {staan:'v_staan', zit:['v_zit','v_staan'], lig:'v_lig', slaap:['v_slaap','v_lig'], ren:'v_ren', spring:'v_spring'};
  for(const v of [].concat(map[pose]||map.staan)){ const n = `${ras}_${kleur}_${v}`; if(ART.has(n)) return n; }
  return null;
}
// beeld met gekleurde halsband (masker) of mand
// breedte t.o.v. staan voor beelden van een ander vel (prompt 13)
// Elke foto is op de hond zelf afgesneden, dus even breed is niet even groot. Deze maten (gemeten aan de kop, staan = 1)
// zorgen dat dezelfde hond in elke houding even groot blijft: [zit, lig] per ras en leeftijd (p = pup, v = volwassen).
const FOTO_F = {herder_p:[.9,1.08], herder_v:[.79,1.21], husky_p:[.82,1.18], husky_v:[.72,1.11], golden_p:[.91,1.02], golden_v:[.75,1.0], aussie_p:[.87,1.08], aussie_v:[.81,1.15], tekkel_p:[.88,.86], tekkel_v:[.75,1.09], berner_p:[.85,1.11], berner_v:[.79,1.05]};
const fotoF = n => { const [ras, , maat, houding] = n.split('_'), f = FOTO_F[ras + '_' + maat] || [.87, 1.08]; return houding === 'zit' ? f[0] : houding === 'lig' ? f[1] : houding === 'slaap' ? .86 : 1; };
function kleurBeeld(n, kleur, cls=''){
  const m = kleur && ART.has(n + '_m') ? `<i style="-webkit-mask-image:url(art/${n}_m.webp);mask-image:url(art/${n}_m.webp);background:${kleur}"></i>` : '';
  const f = cls ? 1 : fotoF(n), st = f !== 1 ? ` style="--f:${f}"` : '';
  return `<span class="foto ${cls}"${st}><img src="art/${n}.webp" alt="" draggable="false">${m}</span>`;
}
function hondBeeld(ras, kleur, pose, pup, band){
  const n = fotoNaam(ras, kleur, pose, pup);
  return n ? kleurBeeld(n, band) : svgHond(ras, kleur, pose, pup, band);
}
const ITEM_ART = {bench:'i_bench', mand:'i_mand', bakken:'i_voerbak', voer:'i_voer', tuig:'i_tuig', speel:'i_bot', borstel:'i_borstel', zakjes:'i_zakjes', snoep:'i_snoep', hekje:'i_hekje', slipketting:'i_slip',
  trek:'i_touw', puzzel:'i_kong', apport:'i_bal', gooi:'i_frisbee', snuffel:'i_snoep'};
function itemPic(id, kleur){ const n = ITEM_ART[id]; return n && ART.has(n) ? kleurBeeld(n, kleur, 'it') : null; }

// ---------- start ----------
function initStart(){
  const lijst = ALLE_IDS.map(load).filter(Boolean);
  $('#gLijst').innerHTML = lijst.map(g => `<button class="btn big" style="flex-direction:column;gap:0" data-ga="${g.ras}">Verder met ${esc(g.naam)}<small>${RASSEN[g.ras].naam}, dag ${g.dag}</small></button>`).join('');
  $('#gLijst').onclick = e => { const b = e.target.closest('[data-ga]'); if(b) openHond(b.dataset.ga); };
  const vrij = RAS_IDS.filter(k => !lijst.find(g=>g.ras===k));
  $('#bNieuw').hidden = !vrij.length;
  $('#bNieuw').textContent = lijst.length ? 'Nog een puppy' : 'Kies je puppy';
  $('#bNieuw').onclick = () => stapRas(vrij, lijst.length>0);
}
function openHond(ras, wissel){
  S = load(ras); zetRas(); try{ localStorage.setItem('hond.actief', ras); }catch(_){}
  if(S._winkel){ show('sStart'); return stapSpullen(true); }   // was nog boodschappen aan het doen
  show('sSpel'); $('#dlg').hidden = true; pos = null;
  const voor = S.dag*4 + S.dd;
  tick(); render();
  if(voor === S.dag*4 + S.dd) toast(wissel ? `Je bent nu bij ${N()}` : `${N()} kwispelt: je bent er weer!`);
}
const sterren = n => '●'.repeat(n) + '○'.repeat(5-n);
function rasKaart(k){
  const r = RASSEN[k];
  return `<button class="choice ras" data-k="${k}"><div class="pv">${hondBeeld(k, Object.keys(r.kleuren)[0], 'zit', 1, null)}</div><div><b>${r.naam}</b><span>${r.over}</span>
    <span class="eig">Energie ${sterren(r.e.energie)} · Slim ${sterren(r.e.leer)} · Eigenwijs ${sterren(r.e.koppig)}</span></div></button>`;
}
function stapRas(vrij, extra){
  let h = `<h2>Welke puppy kies je?</h2><p>Elk ras is anders. Lees goed wat bij jou past!</p>`;
  if(extra) h += expert('Twee honden is twee keer zoveel werk: twee keer uitlaten, trainen en naar de dierenarts.');
  h += `<div class="choices">${vrij.map(rasKaart).join('')}</div>`;
  h += `<div id="uitleg"></div><div class="row"><button class="btn ghost" onclick="$('#dlg').hidden=true">Terug</button></div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('.ras'); if(!b) return;
    const k = b.dataset.k, r = RASSEN[k];
    document.querySelectorAll('.ras').forEach(c=>c.classList.toggle('sel', c===b));
    $('#uitleg').innerHTML = `<div class="card"><b>${r.naam}: let op</b><ul class="let">${r.let.map(x=>`<li>${x}</li>`).join('')}</ul><p class="small">Wordt ${r.volw} kilo en ${r.leeftijd} oud.</p></div><div class="row"><button class="btn" id="bDoor">Deze puppy kies ik</button></div>`;
    $('#bDoor').onclick = ev => { ev.stopPropagation(); S = nieuweStaat(k); zetRas(); stapUiterlijk(); };
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}
function stapUiterlijk(){
  const kl = Object.entries(R.kleuren);
  let h = `<h2>Je ${R.naam.toLowerCase()}-pup</h2><div class="groot" id="pvGroot">${hondPic('staan', 1)}</div>`;
  h += `<p><b>Kleur</b></p><div class="kleuren">${kl.map(([k,v])=>`<button class="kl ${k===S.kleur?'sel':''}" data-kl="${k}">${hondBeeld(S.ras,k,'zit',1,null)}<small>${v.naam}</small></button>`).join('')}</div>`;
  h += `<p><b>Jongen of meisje?</b></p><div class="seg" id="sex"><button data-s="reu" class="${S.sex==='reu'?'on':''}">Reu (jongen)</button><button data-s="teef" class="${S.sex==='teef'?'on':''}">Teef (meisje)</button></div>`;
  h += `<p><b>Halsband</b></p><div class="bolletjes" id="band">${Object.entries(KLEUR_BAND).map(([k,c])=>`<button data-b="${k}" class="${S.band===k?'on':''}" style="background:${c}" title="${k}"></button>`).join('')}</div>`;
  h += `<p><b>Naam</b></p><input class="namein" id="naam" maxlength="14" placeholder="Hoe heet je pup?" autocomplete="off" value="${esc(S.naam)}">`;
  h += `<div id="uitleg"></div><div class="row"><button class="btn" id="bVerder">Verder</button></div>`;
  dlg(h, {onclick: e => {
    const k = e.target.closest('.kl'), sx = e.target.closest('[data-s]'), bd = e.target.closest('[data-b]');
    if(k) S.kleur = k.dataset.kl;
    if(sx) S.sex = sx.dataset.s;
    if(bd) S.band = bd.dataset.b;
    if(k||sx||bd){
      document.querySelectorAll('.kl').forEach(x=>x.classList.toggle('sel', x.dataset.kl===S.kleur));
      document.querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('on', x.dataset.s===S.sex));
      document.querySelectorAll('[data-b]').forEach(x=>x.classList.toggle('on', x.dataset.b===S.band));
      $('#pvGroot').innerHTML = hondPic('staan', 1);
    }
    if(e.target.id==='bVerder'){
      const n = $('#naam').value.trim();
      if(!n){ $('#uitleg').innerHTML = expert('Geef je pup een naam.','bad'); return; }
      S.naam = n; S._winkel = true; save(); stapSpullen(true);
    }
  }});
}
function stapSpullen(eerste){
  let h = `<h2>${eerste?'Boodschappen voor je pup':'🛒 Winkel'}</h2><p>${eerste?'Wat heb je nodig voordat de pup komt? Tik om in je mandje te doen.':'Tik om te kopen.'}</p><div class="grid3">`;
  SPUL_IDS.forEach(id => { const it = SPULLEN[id]; h += `<button class="item ${heeft(id)?'on':''}" data-i="${id}">${itemPic(id, id==='mand'?KLEUR_BAND[S.mandKl]:id==='tuig'?KLEUR_BAND[S.band]:null) || `<span class="em itemem">${it.em}</span>`}${it.naam}<span class="v">€ ${it.prijs}</span></button>`; });
  h += `</div><div id="uitleg"></div>`;
  h += `<p><b>Kleur van de mand</b></p><div class="bolletjes" id="mandkl">${Object.entries(KLEUR_BAND).map(([k,c])=>`<button data-mk="${k}" class="${S.mandKl===k?'on':''}" style="background:${c}"></button>`).join('')}</div>`;
  h += `<div class="row"><button class="btn" id="bKlaar">${eerste?'Klaar: de pup mag komen!':'Klaar'}</button></div>`;
  dlg(h, {onclick: e => {
    const mk = e.target.closest('[data-mk]');
    if(mk){ S.mandKl = mk.dataset.mk; return stapSpullen(eerste); }
    if(e.target.id==='bKlaar'){
      if(eerste){
        const mist = SPUL_IDS.filter(id => SPULLEN[id].nodig && !heeft(id));
        if(mist.length && !S._waarsch){ S._waarsch = true; $('#uitleg').innerHTML = expert(`Je mist nog iets belangrijks: <b>${mist.map(id=>SPULLEN[id].naam.toLowerCase()).join(', ')}</b>. Toch verder? Tik nog een keer.`,'bad'); return; }
        delete S._waarsch;
        return start();
      }
      save(); return sluit();
    }
    const b = e.target.closest('.item'); if(!b) return;
    const id = b.dataset.i, it = SPULLEN[id];
    if(heeft(id)){ if(!eerste) return toast('Dat heb je al.'); delete S.spullen[id]; }
    else { S.spullen[id] = true; if(!eerste) betaal('Spullen', it.prijs); }
    b.classList.toggle('on', heeft(id)); if(eerste) save();
    $('#uitleg').innerHTML = `<p><b>${it.em} ${it.naam}</b></p>` + oordeelHtml(it.fout?'fout':it.nodig?'goed':'kan', it.uitleg);
  }});
}
function start(){
  delete S._winkel;
  betaal('Pup (bij de fokker)', R.prijs);
  betaal('Spullen', Object.keys(S.spullen).reduce((a,id)=>a+SPULLEN[id].prijs,0));
  const n = nu(); S.realPos = n.pos; S.dd = n.dd; S.dagStart = n.dag;
  S.log = [{dag:1, kg:S.kg}];
  if(heeft('slipketting')) S.slip = true;
  save(); show('sSpel'); pos = null; render(); welkom();
}
function welkom(){
  let h = `<h2>Welkom thuis, ${N()}! ${R.em}</h2><div class="groot">${hondPic('zit')}</div>`;
  h += `<p>${N()} is ${wk()} weken oud en komt net bij ${zijn()} moeder en broertjes en zusjes vandaan. Spannend!</p>`;
  h += expert(`<b>Eerst naar buiten!</b> Laat ${hem()} als eerste in de tuin plassen (🌳). Daarna mag ${hij()} rustig snuffelen in huis. Laat nog geen bezoek komen: eerst wennen.`);
  h += expert(`Van de fokker kreeg je een <b>dierenpaspoort</b>: de eerste enting (6 weken) is gedaan, ${hij()} is ontwormd en heeft een <b>chip</b>. Zet die chip binnen 14 dagen op jouw naam (📋).`);
  h += leer('zindelijk');
  h += `<p class="small">De echte klok loopt mee: ochtend, middag, avond en nacht. Wil je sneller? Gebruik de knop onderaan.</p>`;
  dlg(h + ok('Kom maar, ' + N() + '!'));
}

// ---------- scène ----------
let pos = null;
// vloer: x 0..100, diepte 0 (achter) .. 1 (voor) → top% van 64 tot 94
// kamerfoto (v12): achterwand bij 57%, voorkant onderaan; dingen achterin zijn kleiner
// de hond zelf krimpt achterin maar een beetje: anders lijkt hij steeds een andere maat te hebben
const hondSchaal = d => .82 + .26*(d - .57);
const vloer = (x, d) => ({l:x, t:57 + d*37, s:.52 + .53*d});
// v14: mand, bakken en speeltjes komen uit dezelfde foto als de kamer, dus licht, kijkhoek en schaduw kloppen.
// [links, boven, breedte] in % van de kamer
const LAAG = {bench:[57.5,45,25.8], mand:[9.25,64.46,86.58], water:[3.42,79.73,19.83], voer:[17.25,84.21,20.17], speel:[65.42,80.94,31.33]};
// een ongelukje ligt op de vloer achter de grote mand, waar je het goed ziet
const vrijePlek = ([x, d]) => heeft('mand') ? [24 + (x-30)*.45, .1 + d*.1] : [x, d];
const PLEK = {bench:[71,.13], mand:[53,.56], bakken:[22,.86], deur:[31,0]};
// slaapt hij in de bench, dan is de bench groot genoeg voor deze hond en kijken we van dichtbij mee (benchCamera)
const BENCH = {x:70.4, y:63.5, hoog:.698, hond:.58, hondX:.51, hondY:.775};
function benchGroot(){ const b = clamp(hondBreedte()*vloer(0, PLEK.bench[1]).s/.5, 40, 60), l = Math.min(BENCH.x - b/2, 97 - b); return {b, l, t:BENCH.y - b*BENCH.hoog*.925}; }
function inBench(){ return ART.has('k_mand') && plekken().in === 'bench'; }
function hondBreedte(){ return 1.55*clamp(13 + 26*Math.cbrt(S.kg/34) * Math.sqrt(R.vorm.lijf), 12, 40); }
function huidigePose(){
  if(S.dd===3 || S.slaapt) return 'slaap';
  return null;
}
// de hond loopt op het bed, of op de vloer erachter; nooit half over de rand
const hondDiep = x => !heeft('mand') ? rnd(.3,.95) : x < 58 && kans(.3) ? rnd(.1,.16) : rnd(.48,.66) - Math.abs(x-52)*.004;
function plekken(){
  const p = huidigePose();
  if(p==='slaap') return heeft('bench') && (S.dd===3 || S.slaaptIn==='bench') ? {x:PLEK.bench[0]+1.5, d:PLEK.bench[1], pose:'slaap', flip:false, in:'bench'} : {x:PLEK.mand[0], d:PLEK.mand[1], pose:'slaap', flip:false};
  return pos && !pos.in && pos.pose!=='slaap' ? pos : (x => ({x, d:hondDiep(x), pose:'staan', flip:kans(.5)}))(rnd(32,70));
}
function beweeg(){
  if(!S || !$('#dlg').hidden || document.hidden || !$('#sSpel').classList.contains('on') || (typeof doeNu!=='undefined' && doeNu)) return;
  if(huidigePose()==='slaap') return;
  pos = pos || plekken();
  if(LEEF.kan() && ART.has('k_mand')) return wandel();
  if(kans(.35)) return;
  const r = Math.random();
  const pose = r < .55 ? 'staan' : r < .8 ? 'zit' : 'lig';
  const x = clamp(pos.x + rnd(-30,30), 26, 80);
  pos = {x, d:hondDiep(x), pose, flip: x < pos.x};
  renderHond(true);
}
setInterval(beweeg, 3200);
// ---------- echt lopen door de kamer (levend.js) ----------
// Een hond doet niet elke drie seconden iets anders: hij kiest een plek, loopt erheen en blijft daar even.
let loopNaar = null, rustTot = 0;
function wandel(naar){
  if(loopNaar || (!naar && performance.now() < rustTot)) return;
  const x = naar ? naar.x : clamp(pos.x + rnd(14, 38)*(pos.x > 66 ? -1 : pos.x < 36 ? 1 : kans(.5) ? 1 : -1), 26, 80), d = naar && naar.d !== undefined ? naar.d : hondDiep(x);
  if(Math.abs(x - pos.x) < 5){ rustTot = performance.now() + 2500; return; }
  const moe = S.energie < 35, vol = S.blaas >= 85, r = Math.random();
  loopNaar = {x0:pos.x, d0:pos.d, x, d, f:0, daarna:naar && naar.pose || (vol ? 'staan' : r < (moe ? .15 : .4) ? 'staan' : r < (moe ? .4 : .75) ? 'zit' : 'lig'), snel:vol ? 1.25 : moe ? .55 : clamp(.62 + S.druk/200, .62, 1.1), klaar:naar && naar.klaar, wacht:pos.pose === 'staan' ? .05 : .35};
  pos.pose = 'staan'; pos.flip = x < pos.x; renderHond(true);
}
LEEF.stap = dt => {
  if(!loopNaar) return; const h = document.querySelector('#hondLaag .hond'), w = loopNaar;
  if(!S || !h || !pos || huidigePose() === 'slaap' || pos.in){ loopNaar = null; LEEF.loopt(false); return; }
  if((w.wacht -= dt) > 0) return;
  const b = hondBreedte()*hondSchaal(pos.d), dx = w.x - w.x0, dd = w.d - w.d0, lang = Math.max(1, Math.hypot(dx, dd*30)), stap = w.snel*b*dt*Math.min(1, .35 + w.f*lang/b*2, .3 + (1 - w.f)*lang/b*1.6);   // rustig op gang en weer tot stilstand
  LEEF.loopt(w.f*lang < lang - b*.12); LEEF.stapje(stap/b); w.f = Math.min(1, w.f + stap/lang); pos.x = w.x0 + dx*w.f; pos.d = w.d0 + dd*w.f; zetHond(h);
  if(w.f >= 1){ loopNaar = null; LEEF.loopt(false); rustTot = performance.now() + (S.blaas >= 85 ? 700 : rnd(3500, 9000)); const p = w.daarna; if(p !== 'staan') setTimeout(() => { if(!loopNaar && pos && !pos.in && pos.pose === 'staan' && (typeof doeNu === 'undefined' || !doeNu)){ pos.pose = p; renderHond(true); } }, 260); if(w.klaar) w.klaar(); }
};
function zetHond(h){ const q = vloer(pos.x, pos.d), w = hondBreedte()*hondSchaal(pos.d)*SCF, l = clamp(50 + (q.l - 50)*SCF, KANT + w*.45, 100 - KANT - w*.45); h.style.left = l + '%'; h.style.top = q.t + '%'; h.style.width = w + '%'; h.style.zIndex = Math.round(q.t*10); }
// hoe voelt hij zich? Dat zie je aan staart, kop, ogen en adem.
function gemoed(){
  const g = LEEF.gemoed, ziek = Object.keys(S.ziek).some(k => !S.ziek[k].beh), sip = ziek ? 1 : S.buik < 20 || S.energie < 18 ? .6 : 0;
  g.sip = sip; g.blij = sip ? .05 : clamp(.12 + S.bandje/260 + S.druk/400, .1, .6); g.druk = clamp(S.druk/100, 0, 1); g.hijg = !sip && S.druk > 80; LEEF.licht = S.dd === 2 ? .94 : 1;
}
// kijk je vinger (of muis) na
let kijkT = 0; const kijkNa = e => { const t = performance.now(); if(t - kijkT < 60 || !S || !$('#sSpel').classList.contains('on')) return; kijkT = t; LEEF.kijk(e.clientX, e.clientY); };
$('#scenebox').addEventListener('pointermove', kijkNa); $('#scenebox').addEventListener('pointerdown', kijkNa);
function renderHond(anim){
  const laag = $('#hondLaag'); if(!laag) return;
  pos = pos && !huidigePose() && !pos.in && pos.pose !== 'slaap' ? pos : plekken(); gemoed();
  if(pos.in && ART.has('k_mand')) return hondInBench(laag);
  const q = vloer(pos.x, pos.d), w = pos.in ? Math.min(16, hondBreedte()*q.s) : hondBreedte()*hondSchaal(pos.d)*SCF, wn = wens();
  const l = clamp(50 + (q.l - 50)*SCF, KANT + w*.45, 100 - KANT - w*.45), fn = fotoNaam(S.ras, S.kleur, pos.pose, pupF());
  const schaduw = fn ? `<span class="foto slag" style="--f:${fotoF(fn)};--sk:${pos.flip?-48:48}deg"><img src="art/${fn}.webp" alt=""></span><i class="grond ${pos.pose}"></i>` : '';
  if(renderHond.vorig !== pos) loopNaar = null; renderHond.vorig = pos;
  laag.innerHTML = `<div class="hond ${LEEF.kan()?'echt':anim&&pos.pose==='staan'?'loopt':''}" style="left:${l}%;top:${q.t}%;width:${w}%;z-index:${Math.round(q.t*10)}"><div class="lijf${pos.flip?' omgedraaid':''}" style="transform:scaleX(${pos.flip?-1:1})">${schaduw}${hondPic(pos.pose)}</div>${pos.pose==='slaap'?'<span class="zzz">z z z</span>':''}${wn?`<button class="wens" data-wens="${wn[0]}">${wn[1]}</button>`:''}</div>`;
  LEEF.toon(laag.querySelector('.lijf'), fn, KLEUR_BAND[S.band], {schaduw:pos.flip ? -1 : 1});
}
function hondInBench(laag){
  const g = benchGroot(), wn = wens();
  laag.innerHTML = `<div class="hond inbench" style="left:${g.l + g.b*BENCH.hondX}%;top:${g.t + g.b*BENCH.hoog*BENCH.hondY}%;width:${g.b*BENCH.hond}%;z-index:600"><div class="lijf omgedraaid" style="transform:scaleX(-1)"><i class="grond slaap"></i>${hondPic('slaap')}</div><span class="zzz">z z z</span>${wn?`<button class="wens" data-wens="${wn[0]}">${wn[1]}</button>`:''}</div>`;
  LEEF.toon(laag.querySelector('.lijf'), fotoNaam(S.ras, S.kleur, 'slaap', pupF()), KLEUR_BAND[S.band]);
}
// de camera rijdt naar de bench toe als de hond daar slaapt, en weer terug als hij wakker is
function benchCamera(){
  const sc = $('#scene'), box = $('#scenebox').getBoundingClientRect(), aan = inBench();
  if(!aan){ sc.style.transform = ''; sc.classList.remove('dichtbij'); return; }
  const g = benchGroot(), VW = 100 - 2*KANT, VH = Math.min(100, box.height/parseFloat(sc.style.height)*100), hoog = g.b*BENCH.hoog;
  const z = Math.max(1, Math.min(VW*.94/g.b, VH*.68/hoog, 2.4)), cx = g.l + g.b*.5, cy = g.t + hoog*.5;
  const tx = clamp(50 - z*cx, 100 - KANT - 100*z, KANT), ty = clamp(100 - VH + VH*.64 - z*cy, 100 - 100*z, 100 - VH);
  sc.classList.add('dichtbij'); sc.style.transform = `translate(${tx.toFixed(2)}%,${ty.toFixed(2)}%) scale(${z.toFixed(3)})`;
}
function mandSvg(){
  const c = KLEUR_BAND[S.mandKl], d = shade(c, -.28);
  return `<svg viewBox="0 0 120 50"><ellipse cx="60" cy="34" rx="58" ry="15" fill="${d}"/><ellipse cx="60" cy="30" rx="56" ry="13" fill="${c}"/><ellipse cx="60" cy="31" rx="44" ry="8" fill="${shade(c,.35)}"/></svg>`;
}
function benchSvg(){
  let s = `<svg viewBox="0 0 120 90"><rect x="4" y="80" width="112" height="6" rx="2" fill="#555"/>`;
  for(let i=0;i<=12;i++) s += `<line x1="${6+i*9}" y1="10" x2="${6+i*9}" y2="82" stroke="#3a3a3a" stroke-width="1.6"/>`;
  for(let j=0;j<5;j++) s += `<line x1="5" y1="${10+j*18}" x2="115" y2="${10+j*18}" stroke="#3a3a3a" stroke-width="1.6"/>`;
  s += `<rect x="5" y="9" width="110" height="74" fill="none" stroke="#2a2a2a" stroke-width="3" rx="3"/><rect x="10" y="70" width="100" height="10" rx="3" fill="#d8cdb8"/></svg>`;
  return s;
}
function render(){
  if(!S) return;
  const dd = DD[S.dd], nacht = S.dd===3, avond = S.dd===2;
  const sc = $('#scene');
  const foto = ART.has('bg_kamer');
  fitScene();
  sc.classList.toggle('foto', foto);
  let h = foto ? `<img class="bgfoto" src="art/bg_kamer.webp" alt="">${avond?'<div class="avondlicht"></div>':''}` : `<div class="wand"></div><div class="raam ${nacht?'nacht':avond?'avond':''}"><i></i></div><div class="deur ${nacht?'nacht':''}"></div><div class="vloer"></div><div class="kleed"></div>`;
  const zet = (id, html, w, extra='') => { const [x,d] = PLEK[id]; const q = vloer(x,d), ww = w*q.s*SCF, l = clamp(50 + (q.l-50)*SCF, KANT + 1 + ww*.5, 99 - KANT - ww*.5); return `<div class="ding ${extra}" style="left:${l}%;top:${q.t}%;width:${ww}%;z-index:${Math.round(q.t*10)}">${html}</div>`; };
  const lg = (id, src, z, dx=0, kl='') => { const [l,t,b] = LAAG[id]; return `<img class="lg" src="art/${src}.webp" alt="" style="left:${l+dx}%;top:${t}%;width:${b}%;z-index:${z}">` + (kl ? `<i class="lg stof" style="left:${l+dx}%;top:${t}%;width:${b}%;z-index:${z};background:${kl}"></i>` : ''); };
  if(ART.has('k_mand')){
    const dx = Math.max(0, KANT - 4.2);  // smal scherm: de bakken iets naar binnen
    if(heeft('bench')){
      if(inBench()){ const g = benchGroot(), st = `left:${g.l}%;top:${g.t}%;width:${g.b}%`, kl = sc.classList.contains('dichtbij') ? '' : ' groei';
        h += `<img class="lg${kl}" src="art/k_bench.webp" alt="" style="${st};z-index:570"><img class="lg${kl}" src="art/k_bench_voor.webp" alt="" style="${st};z-index:630">`;
      } else h += lg('bench','k_bench',570) + lg('bench','k_bench_voor',630);
    }
    if(heeft('mand')) h += lg('mand','k_mand',560, 0, KLEUR_BAND[S.mandKl]);
    if(heeft('speel')) h += lg('speel','k_speel',561);
    if(heeft('bakken')) h += `<div class="bakken los">${lg('voer','k_voer',1001,dx)}${lg('water', S.td.water?'k_water':'k_water_oud',1000,dx)}</div>`;
  } else {
  if(heeft('bench')) h += zet('bench', itemPic('bench') || benchSvg(), 38);
  if(heeft('mand')) h += zet('mand', itemPic('mand', KLEUR_BAND[S.mandKl]) || mandSvg(), 50);
  if(heeft('bakken')) h += zet('bakken', ART.has('i_voerbak') ? `<div class="bakken f"><img src="art/i_voerbak_leeg.webp" alt=""><img src="art/i_waterbak${S.td.water?'_vol':''}.webp" alt=""></div>` : `<div class="bakken"><span class="bak">${S.t.eten?'':'<i></i>'}</span><span class="bak water ${S.td.water?'':'oud'}"></span></div>`, 30);
  }
  S.plassen.forEach((p,i) => { const q = vloer(...vrijePlek(p)); h += `<div class="plas" data-plas="${i}" style="left:${clamp(50+(q.l-50)*SCF, KANT+8, 92-KANT)}%;top:${q.t}%"></div>`; });
  S.poepjes.forEach((p,i) => { const q = vloer(...vrijePlek(p)); h += `<div class="drol" data-plas="p${i}" style="left:${clamp(50+(q.l-50)*SCF, KANT+8, 92-KANT)}%;top:${q.t}%"></div>`; });
  if(S.kapot) h += `<div class="ding" style="left:60%;top:88%;width:9%;z-index:900"><span class="em" style="font-size:clamp(18px,6cqw,40px)">👟</span></div>`;
  h += `<div id="hondLaag"></div>`;
  if(nacht) h += `<div class="nacht"></div>`;
  sc.innerHTML = h;
  if(foto) seizoenKamer(sc, nacht ? 'nacht' : avond ? 'avond' : '');
  fitScene();
  renderHond(false); benchCamera();
  naamkaart(); $('#hint').innerHTML = hint();
  renderMeters(); renderActs(); renderDoelen(); if($('#dlg').hidden) checkStickers();
  const volg = {0:'☀️ Naar de middag', 1:'🌆 Naar de avond', 2:'🌙 Naar bed', 3:`🌅 Goedemorgen!`}[S.dd];
  $('#bVolgende').textContent = volg;
  // door de meters en knoppen is het vak nu pas op maat: zo nodig alles opnieuw neerzetten
  if(!render.weer && fitScene()){ render.weer = true; try{ render(); } finally { render.weer = false; } }
}
const METER_UITLEG = {
  plas:'Hoe vol de blaas is. Vol = snel naar buiten (🌳), anders een ongelukje.',
  buik:'Honger. Geef op vaste tijden een afgewogen maaltijd (🍖).',
  fit:'Energie. Een pup slaapt 18 tot 20 uur per dag. Moe = dutje (😴).',
  druk:'Hoe druk je hond is. Te druk = beweging en hersenwerk: uitlaten, spelen, trainen.',
  band:'Jullie band. Groeit door samen dingen te doen, aaien en belonen.',
  zind:'Hoe zindelijk je hond is. Vaak naar buiten en belonen als hij buiten plast!'
};
function renderMeters(){
  const mt = (id, em, naam, v, cls) => `<button class="meter ${cls}" data-m="${id}"><span class="mi">${em}</span><span class="mb"><b>${naam}</b><i><u style="width:${clamp(Math.round(v),0,100)}%"></u></i></span></button>`;
  let h = '';
  h += mt('plas','🚽','Plas', S.blaas, S.blaas>=85?'bad':S.blaas>=60?'warn':'');
  h += mt('buik','🍖','Buik', S.buik, S.buik<25?'bad':S.buik<45?'warn':'ok');
  h += mt('fit','⚡','Fit', S.energie, S.energie<20?'bad':S.energie<35?'warn':'ok');
  h += mt('druk','🎾','Druk', S.druk, S.druk>=75?'bad':S.druk>=55?'warn':'');
  h += mt('band','💛','Band', S.bandje, 'band');
  h += mt('zind','🏠','Zindelijk', S.zind, S.zind>=100?'ok':'zind');
  $('#meters').innerHTML = h;
  $('#meters').onclick = e => { const b = e.target.closest('[data-m]'); if(b) toast(METER_UITLEG[b.dataset.m]); };
}
const ACTS = [
  ['plas','Plassen','🌳'], ['uitlaat','Uitlaten','🦮'], ['eten','Eten','🍖'], ['water','Water','💧'], ['spel','Spelen','🎾'],
  ['train','Trainen','🎓'], ['slaap','Slapen','😴'], ['verzorg','Verzorgen','🪮'], ['vet','Dierenarts','🩺'], ['regel','Regelen','📋']
];
function renderActs(){
  const done = {plas:S.t.plas, uitlaat:S.t.uitlaat, eten:S.t.eten, water:S.td.water, spel:S.t.spel, train:S.t.train, slaap:S.t.slaap, verzorg:S.t.verzorg};
  const let_ = {plas:S.blaas>=60, eten:S.buik<40 && S.dd!==3, water:!S.td.water, slaap:S.energie<30, spel:S.druk>=65, regel:!S.chip, vet:aandachtVet()};
  $('#acts').innerHTML = ACTS.map(([id,naam,ic]) => `<button class="act ${done[id]?'done':''} ${let_[id]?'let':''}" data-a="${id}"><span class="em">${ic}</span><span>${naam}</span></button>`).join('');
}
function aandachtVet(){ return !!entingNodig() || Object.keys(S.ziek).some(k=>!S.ziek[k].beh) || wormNodig(); }
function hint(){
  const n = N();
  if(S.plassen.length || S.poepjes.length) return `Oei, een ongelukje op de vloer. Tik erop om het op te ruimen.`;
  const z = Object.keys(S.ziek).filter(k=>!S.ziek[k].beh);
  if(z.length) return `${n}: ${ZIEKTES[z[0]].teken} Ga naar de dierenarts (🩺).`;
  if(S.dd===3) return S.nacht ? `${n} slaapt. Welterusten!` : `Het is nacht. Tik op "Goedemorgen" als je wakker bent.`;
  if(S.slaapt) return `${n} slaapt. Een pup slaapt 18 tot 20 uur per dag! Als ${hij()} wakker wordt: meteen naar buiten.`;
  if(S.blaas >= 85) return `${n} snuffelt rondjes over de vloer... ${Hij()} moet plassen! Snel naar buiten (🌳)!`;
  if(S.buik < 30) return `${n} kijkt naar ${zijn()} lege bak. Etenstijd?`;
  if(!S.td.water) return 'Het water is van gisteren. Even verversen?';
  if(S.energie < 25) return `${n} is moe en wordt een beetje bijterig. Tijd voor een dutje in ${zijn()} ${heeft('bench')?'bench':'mand'}.`;
  if(S.druk >= 75) return `${n} rent als een gek door de kamer en pakt alles wat ${hij()} ziet. ${Hij()} heeft beweging en hersenwerk nodig!`;
  if(!S.chip && S.dag >= 3) return `Denk aan de chipregistratie (📋). Je hebt nog ${Math.max(0, 15 - S.dag)} dagen.`;
  if(entingNodig()) return `Tijd voor een enting bij de dierenarts (🩺).`;
  if(S.blaas >= 60) return `Even naar buiten om te plassen is een goed idee.`;
  return pick([`${n} kauwt op ${zijn()} speeltje.`, `${n} kijkt je aan met ${zijn()} kop scheef. Tik op ${hem()} voor een knuffel.`, `Tik op ❓ voor een vraag.`, `${n} snuffelt aan je sokken.`]);
}
let SCF = 1, KANT = 0;  // KANT = hoeveel procent van de kamer links en rechts buiten beeld valt
function fitScene(){
  // de kamerfoto vult het hele vak (zoals een camera in de kamer); bij een smal vak vallen de zijkanten weg, bij een laag vak het plafond
  const box = $('#scenebox'), sc = $('#scene'); if(!box) return;
  const r = box.getBoundingClientRect(); if(!r.height) return;
  const A = 1200/1317; let w = r.width, h = w/A;
  if(h < r.height){ h = r.height; w = h*A; }
  sc.style.width = Math.ceil(w)+'px'; sc.style.height = Math.ceil(h)+'px'; SCF = 1;
  const k = Math.max(0, (w - r.width)/2/w*100), anders = Math.abs(k - KANT) > .5; KANT = k; return anders;
}
let rsT; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(()=>S && render(), 120); });

// ---------- blaas en ongelukjes ----------
const blaasF = () => 3 / (m() + 1);
function wakker(){ if(S.slaapt){ S.slaapt = false; S.blaas = clamp(S.blaas + 35*blaasF(), 0, 130); } }
function vulBlaas(n, opties={}){
  S.blaas = clamp(S.blaas + n*blaasF(), 0, 130);
  if(S.blaas >= 100) return ongeluk(opties.stil);
  return '';
}
function ongeluk(stil){
  const p = clamp(.92 - S.zind*.0085, .06, .92);
  if(!kans(p)){
    if(S.zind > 35) toast(`🚪 ${N()} staat bij de deur te piepen. ${Hij()} moet nodig!`);
    S.blaas = Math.min(S.blaas, 100);
    return '';
  }
  S.plassen.push([rnd(30,85), rnd(.2,.95)]);
  if(S.poep >= 2 && kans(.5)){ S.poepjes.push([rnd(30,85), rnd(.2,.95)]); S.poep = 0; }
  S.blaas = 0; S.zind = clamp(S.zind - 2, 0, 100); S.stats.ongeluk++;
  pos = null;
  if(!stil) setTimeout(()=>{ if($('#dlg').hidden) toast(`💦 Oeps! ${N()} heeft op de vloer geplast.`); }, 300);
  return `💦 ${N()} kon het niet meer ophouden en plaste op de vloer.`;
}
$('#scene').onclick = e => {
  const w = e.target.closest('[data-wens]'); if(w){ SFX.speel('klik'); return actie(w.dataset.wens); }
  // ook als de hond er net voor staat
  if(document.elementsFromPoint(e.clientX, e.clientY).some(x => x.dataset && x.dataset.plas)) return opruimen();
  const d = e.target.closest('.hond'); if(d) return knuffel();
  kom(e);
};
// tik op de vloer: je roept je hond naar je toe (een eigenwijze hond denkt er soms even over na)
function kom(e){
  if(!LEEF.kan() || !pos || pos.in || huidigePose() === 'slaap' || (typeof doeNu !== 'undefined' && doeNu)) return;
  const r = $('#scene').getBoundingClientRect(), x = (e.clientX - r.left)/r.width*100, y = (e.clientY - r.top)/r.height*100; if(y < 56) return;
  SFX.speel('fluit'); LEEF.scheef();
  if(!S.stats.kom || kans(.06*E('koppig')*(1 - S.bandje/140)) === false){
    const eerst = !S.stats.kom; S.stats.kom = (S.stats.kom||0) + 1;
    loopNaar = null; rustTot = 0; const nx = clamp(x, 26, 80), nd = heeft('mand') ? clamp((y - 57)/37, .1, .66) : clamp((y - 57)/37, .1, .95);
    if(Math.abs(nx - pos.x) >= 5) wandel({x:nx, d:heeft('mand') && nd > .16 && nd < .46 ? .48 : nd, pose:'zit', klaar:() => LEEF.blij(.6)}); else LEEF.blij(.5);
    if(eerst) toast(`Tik op de vloer en ${N()} komt naar je toe.`);
  } else toast(pick([`${N()} kijkt je aan en denkt er nog even over na.`, `${N()} heeft net iets heel interessants geroken. Roep nog eens.`]));
}
// na het vullen loopt hij naar zijn bak en eet of drinkt met zijn kop omlaag
function naarBak(){
  if(!LEEF.kan() || !heeft('bakken') || !pos || pos.in || huidigePose() === 'slaap') return;
  loopNaar = null; const eet = () => { let n = 0; const k = setInterval(() => { if(++n > 9 || loopNaar || !pos || pos.pose !== 'staan'){ clearInterval(k); return; } LEEF.v.dx = -.1; LEEF.v.dy = n % 2 ? 1.25 : 1.05; LEEF.v.dt = .22; LEEF.v.volg = .7; if(n % 2) klank('brok'); }, 360); };
  pos.x = Math.max(pos.x, 46); wandel({x:heeft('mand') ? 37 : 34, d:.6, pose:'staan', klaar:eet});
}
function opruimen(){
  const ops = [
    ['rustig','Rustig opruimen met keukenpapier en geurverwijderaar','goed', `Goed zo. Zonder geur ruikt ${hij()} de plek niet meer en plast ${hij()} daar niet nog eens.`, ()=>{}],
    ['boos',`${Zijn()} neus erin duwen en boos zijn`,'fout', `Niet doen! Een pup snapt niet waarom je boos bent. ${Hij()} leert alleen dat plassen waar jij bij bent eng is, en gaat dan stiekem plassen achter de bank.`, ()=>{ S.bandje = clamp(S.bandje-8,0,100); S.zind = clamp(S.zind-3,0,100); S.straf = (S.straf||0)+1; }],
    ['water','Opruimen met alleen water','kan', 'Het ziet er schoon uit, maar je pup ruikt het nog. Grote kans dat hij er nog eens plast.', ()=>{ S.geurtje = 2; }]
  ];
  dlg(`<h2>🧽 Opruimen</h2><p>Er ligt een ongelukje op de vloer. Wat doe je?</p><div class="choices">${ops.map(o=>`<button class="choice" data-o="${o[0]}"><div><b>${o[1]}</b></div></button>`).join('')}</div><div id="uitleg"></div>`, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
    const o = ops.find(x=>x[0]===b.dataset.o); b.classList.add('sel');
    const af = () => { o[4](); S.plassen = []; S.poepjes = []; betaal('Schoonmaakspul', .5); };
    const uit = () => oordeelHtml(o[2], o[3]) + (o[0]==='rustig' && !heeft('kleed') ? expert('Tip: koop geurverwijderaar en kleedjes in de winkel (📋).') : '') + leer('ongeluk') + ok();
    if(o[0]!=='boos' && kanDoen()) return doeOpruimen(klaar => { if(!klaar) return render(); af(); save(); render(); dlg(`<h2>🧽 Opruimen</h2>${uit()}`); });
    af();
    $('#uitleg').innerHTML = uit();
    save();
  }});
}
function knuffel(){
  if(S.dd===3 || S.slaapt){ toast(`${N()} slaapt. Laat ${hem()} lekker liggen.`); return; }
  if(S.energie < 25 && kans(.6)){ S.bijt = clamp(S.bijt+2,0,100); return bijtMoment(); }
  if(kanDoen()){ if(Date.now() < (knuffel.wacht||0)) return; return doeAai(gelukt => { knuffel.wacht = Date.now()+1500; if(gelukt) knuffelKlaar(); else render(); }); }
  knuffelKlaar();
}
function knuffelKlaar(){
  S.bandje = clamp(S.bandje + (kanDoen() ? 3 : 2), 0, 100); S.td.zorg = true; S.stats.aai = (S.stats.aai||0) + 1;
  render(); hartjes(); SFX.speel(kans(.4) ? 'blaf' : 'hart');
  toast(pick([`${N()} likt je hand. 💛`, `${N()} rolt op ${zijn()} rug: buikje kriebelen!`, `${N()} kwispelt zo hard dat ${zijn()} hele achterkant meewiebelt.`, `${N()} geeft een pootje. 🐾`]));
  save(); renderMeters();
}
function bijtMoment(){
  const ops = [
    ['stop','Stoppen, even niks doen, en een kauwspeeltje geven','goed', `Zo leert ${hij()}: tanden in handen = het spel stopt. En kauwen mag op speelgoed.`, ()=>{ S.bijt = clamp(S.bijt-8,0,100); }],
    ['au','Hard "AU!" roepen en lekker doorspelen','kan', 'Soms helpt het, maar vaak denkt een pup dat je meedoet met het spel.', ()=>{ S.bijt = clamp(S.bijt+2,0,100); }],
    ['tik',`${Hem()} een tik op ${zijn()} neus geven`,'fout', `Niet doen! Dan wordt ${hij()} bang voor handen, en bange honden gaan juist bijten.`, ()=>{ S.bandje = clamp(S.bandje-10,0,100); S.bijt = clamp(S.bijt+5,0,100); }]
  ];
  keuze(`🦷 Au!`, `${N()} bijt in je hand met ${zijn()} vlijmscherpe puppytandjes. ${S.energie<25?`${Hij()} is ook erg moe...`:''}`, ops, 'bijten');
}
const Hem = () => S.sex==='teef' ? 'Haar' : 'Hem';
// algemene keuzevraag: ops = [[id, tekst, oordeel, uitleg, effect]]
function keuze(titel, tekst, ops, weetje, na){
  dlg(`<h2>${titel}</h2><p>${tekst}</p><div class="choices">${ops.map(o=>`<button class="choice" data-o="${o[0]}"><div><b>${o[1]}</b></div></button>`).join('')}</div><div id="uitleg"></div>`, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
    const o = ops.find(x=>x[0]===b.dataset.o); b.classList.add('sel');
    const extra = o[4]() || '';
    save();
    $('#uitleg').innerHTML = oordeelHtml(o[2], o[3]) + extra + (weetje ? leer(weetje) : '') + `<div class="row"><button class="btn" id="bOk">Oké</button></div>`;
    $('#bOk').onclick = ev => { ev.stopPropagation(); if(na) na(); else sluit(); };
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}

// ---------- acties ----------
$('#acts').onclick = e => { const b = e.target.closest('[data-a]'); if(b) actie(b.dataset.a); };
function actie(a){
  if(S.dd===3 && !['plas','vet','regel'].includes(a)){ toast('Het is nacht. Iedereen slaapt! Tik op "Goedemorgen".'); return; }
  if(a!=='slaap' && a!=='regel' && a!=='vet') wakker();
  ({plas:plassen, uitlaat:uitlaten, eten, water, spel:spelen, train:trainen, slaap:slapen, verzorg:verzorgen, vet:dierenarts, regel:regelen})[a]();
}
function plassen(){
  S.t.plas = true; tel('plas');
  const nodig = S.blaas >= 30, poep = S.poep >= 1 && kans(.7);
  let h = `<h2>🌳 Naar buiten</h2><div class="groot">${hondPic('staan')}</div>`;
  if(S.dd===3){
    h += `<p>Midden in de nacht loop je met ${N()} de tuin in. Rustig, geen lampen aan, niet spelen.</p>`;
  }
  if(nodig){
    S.stats.plas++;
    const goedeTiming = S.blaas >= 55;
    const groei = (goedeTiming ? 6 : 3) * (1.3 - E('koppig')*.12) * (S.geurtje ? .7 : 1);
    S.zind = clamp(S.zind + groei, 0, 100); S.blaas = 0;
    h += `<p><b>${N()} plast in het gras!</b> ${poep ? `En ${hij()} poept ook. Jij ruimt het op met een zakje.` : ''}</p>`;
    h += expert(`Meteen belonen: een snoepje en een blij "Goed zo!". Zo leert ${hij()}: buiten plassen is top. ${goedeTiming ? 'Precies op tijd!' : ''}`, 'good');
    if(S.zind >= 100 && !S.mijl.zind){ S.mijl.zind = true; h += expert(`🎉 <b>${N()} is zindelijk!</b> ${Hij()} laat nu zelf weten dat ${hij()} naar buiten moet.`, 'good'); }
  } else {
    h += `<p>${N()} snuffelt wat rond, maar hoeft nu niet. Ook goed: het was even oefenen.</p>`;
    S.blaas = Math.max(0, S.blaas - 10);
  }
  if(poep){ S.poep = 0; betaal('Poepzakjes', .05); }
  h += leer(S.stats.plas>3 ? 'poep' : 'zindelijk');
  S.energie = clamp(S.energie - 2, 0, 100);
  save(); dlg(h + ok());
}
function eten(){
  if(!heeft('voer')){ dlg(`<h2>🍖 Eten</h2>${expert('Je hebt geen puppyvoer! Koop het in de winkel (📋 → Winkel).','bad')}${ok()}`); return; }
  const n = maalNodig();
  let h = `<h2>🍖 Eten</h2><p>${N()} is ${leeftijdTxt()} en eet <b>${n} keer per dag</b>. Vandaag gehad: <b>${S.td.maal}</b>.</p>`;
  if(S.t.eten && magEten()) h += expert(`Tijd voor de laatste maaltijd, voor het slapen. Een jonge pup eet 4 keer per dag.`);
  else if(S.t.eten) h += expert(`${N()} heeft deze ${DAGDELEN[DD[S.dd]].naam.toLowerCase()} al gegeten.${E('eetlust')>=4?` Maar ${hij()} kijkt je aan alsof ${hij()} al dagen niks heeft gehad. Typisch ${R.kort}!`:''}`);
  h += `<div class="choices">
    <button class="choice" data-o="maal"><div class="em">🥣</div><div><b>Een maaltijd puppyvoer</b><span>Afgewogen, zoals op de zak staat.</span></div></button>
    <button class="choice" data-o="veel"><div class="em">🍲</div><div><b>Een grote maaltijd</b><span>Hij heeft zo'n honger...</span></div></button>
    <button class="choice" data-o="snoep"><div class="em">🍪</div><div><b>Een hondensnoepje</b><span>Zomaar, omdat hij lief kijkt.</span></div></button>
    <button class="choice" data-o="tafel"><div class="em">🍽️</div><div><b>Een restje van je bord</b><span>Een stukje worst of kaas.</span></div></button>
  </div><div id="uitleg"></div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
    const o = b.dataset.o;
    if(o==='maal' && magEten() && kanDoen()){
      return doeBak('voer', r => { if(!r){ render(); return; } const uit = etenKies(r==='te' ? 'veel' : 'maal', true); save(); render(); dlg(`<h2>🍖 Eten</h2>${uit}${ok()}`); naarBak.straks = true; });
    }
    b.classList.add('sel');
    $('#uitleg').innerHTML = etenKies(o) + ok(); save();
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}
function etenKies(o, zelf){
    let uit = '';
    if(o==='maal' || o==='veel'){
      if(!magEten()){ uit = oordeelHtml('fout', `Twee maaltijden in één dagdeel is te veel. ${N()} wordt te dik, en dat is slecht voor ${zijn()} gewrichten.`); S.dik += 1.5; S.buik = clamp(S.buik+15,0,100); }
      else {
        S.t.eten = S.t.eten ? 2 : true; S.td.maal++; SFX.speel('knor'); S.buik = clamp(S.buik + (o==='veel'?60:45), 0, 100); S.poep += 1; S.etenOm = true;
        betaal('Voer', R.voerMaand / 30 / maalNodig() * (o==='veel'?1.5:1));
        if(o==='veel'){ S.dik += 1; uit = oordeelHtml('kan', `${zelf ? 'Je schepte te veel voer in de bak. ' : ''}Lekker voor ${hem()}, maar ${hij()} wordt te dik. Weeg het voer af: dan weet je precies hoeveel ${hij()} krijgt.`); }
        else uit = oordeelHtml('goed', `${zelf ? 'Precies afgewogen! ' : ''}Smakelijk! ${N()} schrokt alles op.`);
        if(S.td.maal > maalNodig()) { uit += expert(`Dit is al maaltijd ${S.td.maal} vandaag. ${Hij()} heeft er maar ${maalNodig()} nodig.`,'bad'); S.dik += 1; }
        if(E('groot')>=4) uit += leer('maag');
        uit += leer('eten');
        const o2 = vulBlaas(40, {stil:true}); if(o2) uit += expert(o2,'bad');
        else uit += expert(`Na het eten moet een pup vaak plassen. Ga zo even naar buiten!`);
      }
    }
    if(o==='snoep'){ S.td.snoep++; S.buik = clamp(S.buik+4,0,100); S.dik += .25; uit = S.td.snoep > 6 ? oordeelHtml('fout', 'Dat zijn veel snoepjes vandaag. Tel snoepjes mee bij zijn eten!') : oordeelHtml('kan', `Een snoepje mag, maar het is beter om het te bewaren voor als ${hij()} iets goed doet. Dan leert ${hij()} er iets van.`) + leer('belonen'); betaal('Snoepjes', .1); }
    if(o==='tafel'){ S.dik += .5; S.bedel = (S.bedel||0) + 1; uit = oordeelHtml('fout', `Zo leer je ${hem()} bedelen aan tafel. En worst en kaas zijn te zout en te vet voor honden.`); if(kans(.25)) { S.ziek.diarree = {dag:S.dag}; uit += expert(`Oei, ${N()} krijgt er diarree van.`,'bad'); } }
    return uit;
}
function water(){
  if(!heeft('bakken')){ dlg(`<h2>💧 Water</h2>${expert('Je hebt geen waterbak! Koop er een in de winkel (📋).','bad')}${ok()}`); return; }
  if(S.td.water){ toast('Het water is al vers.'); return; }
  doeBak('water', r => {
    if(!r) return render();
    S.td.water = true; vulBlaas(10, {}); SFX.speel('slurp');
    toast(r==='te' ? `💧 Vers water, maar er ging ook wat naast. Even de vloer droog maken, anders glijdt ${N()} uit.` : `💧 Vers water. ${N()} slobbert meteen de halve bak leeg.`);
    save(); render();
  });
}
function slapen(){
  if(S.slaapt){ toast(`${N()} slaapt al.`); return; }
  const plek = heeft('bench') ? 'bench' : heeft('mand') ? 'mand' : 'vloer';
  if(S.energie > 80 && S.druk > 60){ toast(`${N()} is helemaal niet moe en wil spelen!`); return; }
  let h = `<h2>😴 Dutje</h2><div class="groot">${hondPic('slaap')}</div>`;
  if(S.blaas >= 50) h += expert(`Laat ${hem()} eerst even plassen voor het slapen! Anders plast ${hij()} ${plek==='bench'?'in de bench':'in huis'} of wordt ${hij()} zo weer wakker.`, 'bad');
  h += `<p>${N()} kruipt in ${zijn()} ${plek==='bench'?'bench (deurtje open)':plek} en valt meteen in slaap.</p>`;
  if(plek==='vloer') h += expert('Je hebt geen bench of mand. Een pup heeft een eigen rustige plek nodig!','bad');
  h += leer(S.stats.dutje ? (heeft('bench') ? 'bench' : 'slapen') : 'slapen');
  S.stats.dutje = (S.stats.dutje||0)+1;
  if(S.blaas >= 85){ S.blaas = 0; S.zind = clamp(S.zind-3,0,100); S.stats.ongeluk++; h += expert(`Oei... ${N()} heeft in ${zijn()} ${plek} geplast. ${plek==='bench'?'Een pup vindt dat zelf ook vies. Ga voortaan eerst naar buiten.':''}`,'bad'); }
  S.slaapt = true; S.slaaptIn = plek; S.t.slaap = true;
  S.energie = clamp(S.energie + 45, 0, 100); S.druk = clamp(S.druk - 10, 0, 100);
  pos = null; save(); dlg(h + ok());
}

// ---------- uitlaten ----------
function uitlaten(){
  if(!heeft('tuig') && !S.slip){ dlg(`<h2>🦮 Uitlaten</h2>${expert('Je hebt geen tuigje en lijn! Koop ze in de winkel (📋 → Winkel).','bad')}${ok()}`); return; }
  if(S.energie < 15){ dlg(`<h2>🦮 Uitlaten</h2>${expert(`${N()} is te moe. Laat ${hem()} eerst slapen. Voor nu: even in de tuin plassen is genoeg.`,'bad')}${ok()}`); return; }
  const mx = maxWandel();
  const duur = [5,10,15,20,30,45,60,90];
  let h = `<h2>🦮 Uitlaten</h2><p>${N()} is ${leeftijdTxt()}. Een pup mag ongeveer <b>10 minuten per maand</b> dat hij oud is wandelen: nu dus zo'n <b>${mx} minuten</b> per keer.</p>`;
  if(!ingeent()) h += expert(`${N()} heeft nog niet alle entingen (de laatste is rond 12 weken, en daarna nog 2 weken wachten). Ga nog niet naar plekken met heel veel honden.`);
  h += `<p><b>Waar ga je heen?</b></p><div class="seg" id="route"><button data-r="straat" class="on">🏘️ Straat</button><button data-r="park">🌳 Park</button><button data-r="veld">🐕 Losloopveld</button></div>`;
  h += `<p><b>Hoe lang?</b></p><div class="seg wrap" id="duur">${duur.map(d=>`<button data-d="${d}" class="${d===Math.min(mx,20)?'on':''} ${d>mx?'te':''}">${d} min</button>`).join('')}</div>`;
  h += `<div id="uitleg"></div><div class="row"><button class="btn ghost" id="bSnel">Gewoon lopen</button><button class="btn" id="bSpel">Zelf uitlaten</button></div>`;
  let route = 'straat', min = Math.min(mx,20);
  const info = () => {
    let t = '';
    if(min > mx) t += oordeelHtml('fout', `${min} minuten is te lang voor een pup van ${leeftijdTxt()}. Dat is slecht voor ${zijn()} ${E('groot')>=4?'heupen en ellebogen (groot ras!)':'gewrichten'}.`);
    if(route==='veld' && !ingeent()) t += oordeelHtml('fout', 'Nog niet volledig ingeënt: op een losloopveld komen veel honden. Daar kan hij ziektes als parvo oppikken.');
    if(route==='veld' && R.kort==='husky') t += expert('Een husky los laten lopen? Hij rent weg en komt niet terug. Hou hem aan de lijn!','bad');
    if(route==='park' && seizoenTeek()) t += expert('In het park is hoog gras: kijk daarna even of er teken in de vacht zitten.');
    $('#uitleg').innerHTML = t;
  };
  dlg(h, {onclick: e => {
    const r = e.target.closest('[data-r]'), d = e.target.closest('[data-d]');
    if(r){ route = r.dataset.r; document.querySelectorAll('[data-r]').forEach(x=>x.classList.toggle('on',x===r)); info(); }
    if(d){ min = +d.dataset.d; document.querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('on',x===d)); info(); }
    if(e.target.id==='bSnel') wandelKlaar({route, min, spel:false});
    if(e.target.id==='bSpel'){ $('#dlg').hidden = true; startLoop({kg:S.kg, min, route, ras:S.ras, kleur:S.kleur, pup:pupF(), band:KLEUR_BAND[S.band], naam:S.naam, poep:S.poep>=1, blaas:S.blaas, jacht:E('jacht'), trek:E('energie'), avond:S.dd>=2, lijn:R.kort==='husky'}, res => wandelKlaar({route, min, spel:true, res})); }
  }});
  info();
}
const seizoenTeek = () => { const mnd = vandaag().getMonth(); return mnd>=2 && mnd<=9; };
function wandelKlaar({route, min, spel, res}){
  show('sSpel');
  S.t.uitlaat = true; S.stats.wandel++; tel('uit'); S.td.wandel += min; S.stats.km += min*.07;
  const mx = maxWandel(), te = min - mx;
  S.blaas = 0; S.poep = 0; S.zind = clamp(S.zind + 2, 0, 100);
  S.druk = clamp(S.druk - min*1.4 / (E('energie')/3), 0, 100);
  S.energie = clamp(S.energie - min*.7 - (te>0?te*.6:0), 0, 100);
  S.bandje = clamp(S.bandje + 3, 0, 100);
  S.soc = clamp(S.soc + (S.lft<112?6:3) + (route==='veld'?4:route==='straat'?2:0), 0, 100);
  S.k.lijn = clamp((S.k.lijn||0) + 1.5, 0, 100);
  if(te > 0) S.gewricht += te * (E('groot')/3) * .25;
  if(S.slip) S.gewricht += 1;
  let h = `<h2>🦮 Thuis!</h2><div class="groot">${hondPic('lig')}</div><p>Jullie hebben ${min} minuten gewandeld${route==='park'?' in het park':route==='veld'?' op het losloopveld':' door de straat'}.</p>`;
  if(spel && res){
    h += `<div class="card"><b>Jouw wandeling ${'⭐'.repeat(res.sterren||0)}</b><br>${res.plas?'✅ Geplast<br>':''}${res.poep?(res.opgeruimd?'✅ Poep opgeruimd met een zakje<br>':'❌ Poep laten liggen! Dat mag niet.<br>'):''}${res.momenten?`🧠 ${res.goed} van ${res.momenten} slimme keuzes onderweg<br>`:''}🦴 ${res.snoep} botjes · 🏁 ${res.afstand} meter</div>`;
    S.k.lijn = clamp((S.k.lijn||0) + (res.goed||0)*.6, 0, 100); S.bandje = clamp(S.bandje + (res.goed||0)*.5, 0, 100); zetSter('uit', res.sterren);
    if(res.weer==='regen') h += expert(`Het regende! Wrijf ${N()} thuis droog met een handdoek, ook zijn poten.`);
    if(res.weer==='sneeuw') h += expert(`Wat een sneeuw! Spoel de poten van ${N()} thuis af met lauw water en droog ze goed. Strooizout prikt, en sneeuwklontjes tussen de tenen doen pijn.`);
    S.td.snoep += Math.floor(res.snoep/4); S.stats.botjes = (S.stats.botjes||0) + res.snoep;
    if(res.poep && !res.opgeruimd) h += leer('poep');
  } else h += `<p>${N()} heeft lekker gesnuffeld, geplast en gepoept. Jij hebt de poep opgeruimd.</p>`;
  if(te > 0) h += oordeelHtml('fout', `Dat was ${te} minuten te lang voor ${zijn()} leeftijd. ${N()} is doodmoe.`);
  else h += expert(`Lekker! ${E('energie')>=5 && m()>=6 ? `Maar een ${R.kort} heeft veel energie: ${hij()} kan wel een tweede wandeling gebruiken.` : ''}`, 'good');
  if(S.slip) h += expert('Je gebruikt een slipketting. Die trekt zijn keel dicht! Koop liever een tuigje.','bad');
  if(route==='veld' && !ingeent() && kans(.25)){ S.ziek.diarree = {dag:S.dag}; h += expert(`Oei. ${N()} heeft daar iets opgepikt en krijgt diarree.`,'bad'); }
  if(route==='veld' && R.kort==='husky' && kans(.6)){ h += expert(`${N()} zag een konijn en rende weg! Na een halfuur zoeken vond je ${hem()} terug. Husky's: altijd aan de lijn of in een omheind veld.`,'bad'); S.bandje = clamp(S.bandje-4,0,100); }
  if(route==='park' && seizoenTeek() && kans(.3)) S.teek = true;
  h += ontmoeting();
  h += leer(S.stats.wandel>2 ? 'socialisatie' : 'wandel');
  pos = null; save(); dlg(h + ok());
}
function ontmoeting(){
  const o = pick(ONTMOETINGEN);
  return `<div class="card" style="margin-top:8px"><b>Onderweg</b>${o.t} ${(o.ras && o.ras[S.ras]) || o.ok}</div>`;
}

// ---------- spelen ----------
function spelen(){
  if(S.energie < 15){ dlg(`<h2>🎾 Spelen</h2>${expert(`${N()} is te moe om te spelen. Moe = bijterig. Laat ${hem()} eerst slapen.`,'bad')}${ok()}`); return; }
  const lijst = ['gooi', ...Object.keys(SPELLEN)], keur = spelVandaag();
  const sterren = k => S.ster && S.ster[k] ? `<em class="bestester">${'★'.repeat(S.ster[k])}${'☆'.repeat(3 - S.ster[k])}</em>` : '';
  let h = `<h2>🎾 Spelen</h2><p>Wat gaan jullie doen?</p><div class="choices">`;
  for(const k of [keur, ...lijst.filter(x => x !== keur)]){
    const v = k === 'gooi' ? {naam:'Gooien en vangen', em:'🥏', uitleg:`Gooi een ${m()>=12?'frisbee':'zacht speeltje'} met een boog, of door de hoepel.`} : SPELLEN[k];
    h += `<button class="choice" data-o="${k}">${itemPic(k, KLEUR_BAND[S.band]) || `<div class="em">${v.em}</div>`}<div><b>${v.naam}</b>${k === keur ? '<em class="keurspel">Spel van vandaag</em>' : ''}<span>${v.uitleg}</span>${sterren(k)}</div></button>`;
  }
  h += `</div><div id="uitleg"></div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
    const o = b.dataset.o;
    if(o==='gooi'){ $('#dlg').hidden = true; return startGooi(spelInfo(), gooiKlaar); }
    if(KORTSPEL[o] && !SNEL){ $('#dlg').hidden = true; return KORTSPEL[o](spelInfo(), res => { show('sSpel'); render(); if(res.afgebroken) return; zetSter(o, res.sterren); spelKlaar(o, res); }); }
    b.classList.add('sel'); $('#uitleg').innerHTML = spelGevolg(o) + ok();
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}
// elke dag een ander spel in het zonnetje, zodat niet altijd hetzelfde gekozen wordt
const spelVandaag = () => { const l = ['gooi','snuffel','trek','apport','puzzel']; return l[S.dag % l.length]; };
const spelInfo = () => ({kg:S.kg, ras:S.ras, kleur:S.kleur, pup:pupF(), band:KLEUR_BAND[S.band], naam:S.naam, volw:m()>=12, snel:E('energie'), kracht:E('groot'), leer:E('leer'), apport:SPELLEN.apport.leuk[S.ras], koppig:E('koppig')});
function zetSter(k, n){ S.ster = S.ster || {}; if((n||0) > (S.ster[k]||0)) S.ster[k] = n; }
function spelKlaar(o, res){
  const v = SPELLEN[o]; let h = `<h2>${v.em} ${v.naam}</h2><div class="groot">${hondPic(v.hoofd ? 'lig' : 'zit')}</div>`;
  if(res.sterren) S.bandje = clamp(S.bandje + res.sterren, 0, 100);
  if(o === spelVandaag()){ S.bandje = clamp(S.bandje + 2, 0, 100); h += expert('Dit was het spel van vandaag: jullie band groeit extra!', 'good'); }
  h += spelGevolg(o); render(); dlg(h + ok());
}
// wat het spel met de hond doet (moe, blij, plassen, te wild na het eten...)
function spelGevolg(o){
  const v = SPELLEN[o], leuk = v.leuk[S.ras];
  S.t.spel = true; S.stats.spel++; tel('spel');
  S.druk = clamp(S.druk - leuk*5 - (v.hoofd ? E('hoofd')*3 : 0), 0, 100);
  S.energie = clamp(S.energie - v.druk*3, 0, 100);
  S.bandje = clamp(S.bandje + leuk, 0, 100);
  let uit = '';
  const vlak = S.etenOm && v.druk >= 3;
  if(v.fout){ S.bijt = clamp(S.bijt+10,0,100); uit += oordeelHtml('fout', v.uitleg) + leer('bijten'); }
  else uit += oordeelHtml(leuk>=4?'goed':'kan', `${N()} vindt dit ${['','niet zo','een beetje','best','heel','SUPER'][leuk]} leuk. ${leuk<=2?`Een ${R.kort} houdt meer van iets anders.`:''}`);
  if(o==='apport' && R.kort==='golden') uit += leer('apport');
  if(o==='ren' && S.lft < 180) { S.gewricht += E('groot')*.6; uit += expert('Wild rennen is voor een pup niet zo goed voor de gewrichten. Kort houden!'); }
  if(vlak && E('groot')>=3){ uit += expert(`Let op: ${N()} heeft net gegeten. Wild spelen vlak na het eten is gevaarlijk voor grote honden (maagtorsie).`,'bad') + leer('maag'); if(kans(.08*E('groot'))) S.ziek.maag = {dag:S.dag}; }
  uit += vulBlaas(25, {stil:true}) ? expert(`💦 Van de pret plast ${N()} op de vloer! Na het spelen: meteen naar buiten.`,'bad') : '';
  save(); return uit;
}
function gooiKlaar(res){
  S.t.spel = true; S.stats.spel++; tel('spel'); S.stats.vang = (S.stats.vang||0) + res.gevangen;
  const n = res.worpen;
  S.druk = clamp(S.druk - n*4 - res.gevangen*2, 0, 100);
  S.energie = clamp(S.energie - n*3, 0, 100);
  S.bandje = clamp(S.bandje + 3 + res.gevangen, 0, 100);
  S.k.los = clamp((S.k.los||0) + res.terug + (res.los||0)*1.2, 0, 100); S.k.blijf = clamp((S.k.blijf||0) + (res.gewacht||0)*.6, 0, 100); zetSter('gooi', res.sterren);
  let h = `<h2>🥏 Goed gespeeld!</h2><div class="groot">${hondPic('zit')}</div><div class="card"><b>${'⭐'.repeat(res.sterren||0)} ${res.punten} punten</b><br>🎯 ${res.worpen} keer gegooid · 🐶 ${res.gevangen} keer gepakt · 🔁 ${res.terug} keer teruggebracht${res.record?`<br>🏆 Nieuw record: ${res.record} punten!`:''}</div>`;
  if(R.kort==='husky') h += expert('Een husky brengt niet graag terug: hij vindt het leuker om er zelf mee rond te rennen.');
  if(R.kort==='golden') h += expert('Een golden retriever brengt alles terug. Daar is hij voor gefokt!','good');
  if(R.kort==='tekkel') h += expert('Een tekkel snuffelt liever dan dat hij rent. En met die korte pootjes...');
  if(S.lft < 365) h += expert('Pups mogen nog niet hoog springen. Pas als hij volwassen is mag hij de frisbee in de lucht vangen.');
  const pl = vulBlaas(25, {stil:true});
  if(pl) h += expert(`💦 Van de pret plast ${N()} op de vloer! Na het spelen: meteen naar buiten.`,'bad');
  save(); show('sSpel'); render(); dlg(h + ok());
}

// ---------- trainen ----------
function beschikbareKunstjes(){
  return KUNST_IDS.filter(id => KUNSTJES[id].moeilijk <= 1 || (S.k.zit||0) >= 40 && KUNSTJES[id].moeilijk <= 2 || (S.k.zit||0) >= 70 && (S.k.naam||0) >= 60 && KUNSTJES[id].moeilijk <= 3 || m() >= 4 && (S.k.hier||0) >= 50);
}
function trainen(){
  if(S.energie < 15){ dlg(`<h2>🎓 Trainen</h2>${expert(`${N()} is te moe. Moe leren lukt niet. Eerst een dutje.`,'bad')}${ok()}`); return; }
  const lijst = beschikbareKunstjes();
  let h = `<h2>🎓 Trainen</h2><p>Kies wat je gaat oefenen. Houd het kort: een paar minuten!</p><div class="choices">`;
  for(const id of KUNST_IDS){
    const k = KUNSTJES[id], v = Math.round(S.k[id]||0), open = lijst.includes(id);
    h += `<button class="choice ${open?'':'dicht'}" data-k="${id}" ${open?'':'disabled'}><div class="em">${open?k.em:'🔒'}</div><div><b>${k.naam}</b><span>${open?k.nut:'Eerst de makkelijkere kunstjes leren.'}</span><div class="balk"><i style="width:${v}%"></i></div></div></button>`;
  }
  h += `</div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b || b.disabled) return;
    trainBeloning(b.dataset.k);
  }});
}
function trainBeloning(id){
  const k = KUNSTJES[id];
  const ops = [
    ['snoep','Met een klein snoepje en "Goed zo!"','goed', '', 1.25],
    ['stem','Met een blije stem en aaien','goed', '', 1.0],
    ['boos','Boos worden als het niet lukt','fout', '', .3]
  ];
  dlg(`<h2>${k.em} ${k.naam}</h2><p>Hoe beloon je ${N()} als het lukt?</p><div class="choices">${ops.map(o=>`<button class="choice" data-o="${o[0]}"><div><b>${o[1]}</b></div></button>`).join('')}</div><div id="uitleg"></div>`, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
    const o = ops.find(x=>x[0]===b.dataset.o);
    // zelf trainen met gebaren; boos worden levert meteen de les op
    if(o[0] !== 'boos' && !SNEL){ $('#dlg').hidden = true; return spelTrain({...spelInfo(), kunst:id, kan:S.k[id]||0}, res => { show('sSpel'); render(); if(res.afgebroken) return; zetSter('train', res.sterren); const uit = trainGevolg(id, o, .6 + .9*res.deel); render(); dlg(`<h2>${k.em} ${k.naam} ${'⭐'.repeat(res.sterren)}</h2>` + uit); }); }
    b.classList.add('sel'); $('#uitleg').innerHTML = trainGevolg(id, o);
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}
function trainGevolg(id, o, maal){
    const k = KUNSTJES[id];
    const al = S.t.train;
    let g = (8 + E('leer')*4 - E('koppig')*1.4) * o[4] * (maal||1) / k.moeilijk * 1.6;
    if(S.energie < 30) g *= .5;
    if(S.druk > 75) g *= .6;
    if(al) g *= .3;
    if(S.cursus) g *= 1.15;
    const voor = S.k[id]||0;
    S.k[id] = clamp(voor + g, 0, 100);
    S.t.train = true; S.stats.train++; tel('train');
    S.druk = clamp(S.druk - 6 - E('hoofd')*2, 0, 100); S.energie = clamp(S.energie - 6, 0, 100);
    let uit = '';
    if(o[0]==='snoep'){ S.td.snoep++; S.dik += .1; betaal('Snoepjes', .1); }
    if(o[0]==='boos'){ S.bandje = clamp(S.bandje-6,0,100); uit += oordeelHtml('fout', `${N()} wordt onzeker en durft niks meer te proberen. Honden leren het best met belonen.`); }
    const nu = S.k[id];
    const proc = Math.round(nu);
    uit += `<div class="groot">${hondPic(id==='af'||id==='rol'?'lig':id==='zit'||id==='poot'||id==='blijf'?'zit':'staan')}</div>`;
    uit += expert(`${proc>=100?'🏆 ':'' }<b>${k.naam}: ${proc}%</b>. ${proc>=100?`${N()} kan het! Ook als jij het niet verwacht.`:g>=12?`${N()} snapt het snel.`:`Het gaat langzaam. ${E('koppig')>=4?`Een ${R.kort} is eigenwijs: veel geduld!`:''}`}`, proc>=100?'good':'');
    if(al) uit += expert(`Jullie hebben deze ${DAGDELEN[DD[S.dd]].naam.toLowerCase()} al getraind. ${N()} let niet meer op.`,'bad') + leer('kunstje');
    if(voor < 100 && nu >= 100){ S.mijl['k_'+id] = S.dag; }
    vulBlaas(10, {stil:true});
    save();
    return uit + `<div class="row"><button class="btn ghost" onclick="trainen()">Nog iets oefenen</button><button class="btn" onclick="sluit()">Klaar</button></div>`;
}

// ---------- verzorgen ----------
function verzorgen(){
  const ops = [
    ['borstel','🪮','Borstelen', `Vacht ${Math.round(S.vacht)}%. ${E('vacht')>=4?`Een ${R.kort} verhaart veel: vaak borstelen!`:'Korte vacht: af en toe is genoeg.'}`],
    ['tand','🪥','Tanden poetsen', 'Met hondentandpasta.'],
    ['nagel','✂️','Nagels knippen', 'Een heel klein stukje.'],
    ['oor','👂','Oren nakijken', R.vorm.oor==='hang'||R.vorm.oor==='lang' ? 'Hangoren: elke week kijken!' : 'Even kijken of ze schoon zijn.'],
    ['teek','🔎','Vacht nakijken op teken', 'Vooral na het park.'],
    ['wennen','✋','Wennen aan aanraken', 'Pootjes, oren, bek en staart. Handig voor de dierenarts.']
  ];
  dlg(`<h2>🪮 Verzorgen</h2><div class="choices">${ops.map(o=>`<button class="choice" data-o="${o[0]}"><div class="em">${o[1]}</div><div><b>${o[2]}</b><span>${o[3]}</span></div></button>`).join('')}</div><div id="uitleg"></div>`, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b) return;
    const o = b.dataset.o; let uit = '';
    S.t.verzorg = true; S.td.zorg = true;
    if(o==='borstel' && heeft('borstel') && kanDoen()) return doeBorstel((gedaan, hap) => { if(!gedaan) return render(); S.t.verzorg = true; S.td.zorg = true; S.stats.borstel = (S.stats.borstel||0)+1; S.vacht = 100; S.bandje = clamp(S.bandje+3,0,100); save(); render();
      dlg(`<h2>🪮 Borstelen</h2>${oordeelHtml('goed', `${E('vacht')>=4?'Kijk eens hoeveel haar eruit kwam!':'Zo, mooi glanzend.'} ${hap?`En goed dat je even stopte toen ${N()} in de borstel beet. Belonen als ${hij()} stilstaat!`:''}`)}${leer('vacht')}${ok()}`); });
    if(o==='borstel'){ if(!heeft('borstel')) uit = expert('Je hebt geen borstel. Koop er een (📋).','bad'); else { S.vacht = 100; S.bandje = clamp(S.bandje+2,0,100); uit = oordeelHtml('goed', `${E('vacht')>=4?'Er komen hele plukken haar uit!':'Zo, mooi glanzend.'} ${S.lft<120?`${N()} probeert in de borstel te bijten. Rustig blijven en belonen als ${hij()} stilstaat.`:''}`); } }
    if(o==='tand'){ if(!heeft('tand')) uit = oordeelHtml('fout', 'Je hebt geen hondentandpasta. Gewone tandpasta is NIET goed voor honden. Koop hondentandpasta (📋).'); else { S.tanden = 100; uit = oordeelHtml('goed', 'Schone tanden. Doe dit het liefst elke dag, maar een paar keer per week helpt ook al.') + (S.lft>=120&&S.lft<=185?leer('tanden'):''); } }
    if(o==='nagel'){ if(S.nagels < 15) uit = expert('De nagels zijn nog kort genoeg. Ongeveer om de 3 tot 4 weken knippen.'); else { S.nagels = 0; uit = oordeelHtml('goed', `Knip, knip. Een klein stukje en dan een snoepje. ${(S.k.poot||0)>=60?`Handig dat ${N()} pootje kan geven!`:''}`); } }
    if(o==='oor'){ S.oren = 0; uit = S.ziek.oor && !S.ziek.oor.beh ? expert('Het oor is rood en ruikt vies. Naar de dierenarts!','bad') : oordeelHtml('goed','Schoon en roze. Prima!'); }
    if(o==='teek'){ if(S.teek){ S.teek = false; uit = oordeelHtml('goed', 'Je vond een teek! Met een tekentang draai je hem er voorzichtig uit. Goed opgelet.') ; S.stats.teek = (S.stats.teek||0)+1; } else uit = expert(seizoenTeek() ? 'Geen teken gevonden. Mooi!' : 'Geen teken. In de winter zijn er bijna geen teken.'); }
    if(o==='wennen'){ S.soc = clamp(S.soc+2,0,100); S.bandje = clamp(S.bandje+3,0,100); S.gewend = (S.gewend||0)+1; uit = oordeelHtml('goed', `Je raakt rustig ${zijn()} pootjes, oren en staart aan en geeft een snoepje. Zo vindt ${hij()} het later niet eng bij de dierenarts.`); }
    save();
    $('#uitleg').innerHTML = uit + `<div class="row"><button class="btn" onclick="sluit()">Klaar</button></div>`;
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}

// ---------- dierenarts ----------
function entingNodig(){ return ENTINGEN.find(e => !S.ent[e.id] && S.lft >= e.wk*7 - 3) || (S.ent.e64 && S.lft - S.ent.e64 >= 365 ? {id:'weil'+Math.floor(S.lft/365), naam:'Jaarlijkse enting', tegen:'de ziekte van Weil'} : null); }
function wormNodig(){ const tussen = S.lft < 183 ? 30 : 91; return S.dag - S.worm >= tussen; }
function dierenarts(){
  if(S.dd===3){
    const spoed = Object.keys(S.ziek).find(k=>!S.ziek[k].beh && (k==='maag'||k==='vergif'));
    if(!spoed){ toast('De dierenarts is \'s nachts alleen open voor spoed.'); return; }
  }
  const en = entingNodig();
  const ziek = Object.keys(S.ziek).filter(k=>!S.ziek[k].beh);
  let h = `<h2>🩺 Dierenarts</h2><div class="vetbg ${ART.has('bg_vet')?'f':''}"><div class="vd">${hondPic('staan')}</div></div>`;
  h += `<div class="choices">`;
  if(ziek.length) h += `<button class="choice" data-o="ziek"><div class="em">🤒</div><div><b>${N()} is niet lekker</b><span>${ZIEKTES[ziek[0]].teken}</span></div></button>`;
  if(en) h += `<button class="choice" data-o="ent"><div class="em">💉</div><div><b>${en.naam}</b><span>Tegen ${en.tegen}.</span></div></button>`;
  h += `<button class="choice" data-o="worm"><div class="em">💊</div><div><b>Ontwormen</b><span>${wormNodig()?'Het is weer tijd!':`Laatst: ${S.dag - S.worm} dagen geleden.`}</span></div></button>`;
  h += `<button class="choice" data-o="vlo"><div class="em">🐜</div><div><b>Vlooien- en tekenmiddel</b><span>Ongeveer elke maand.</span></div></button>`;
  h += `<button class="choice" data-o="weeg"><div class="em">⚖️</div><div><b>Wegen en nakijken</b><span>Groeit ${hij()} goed?</span></div></button>`;
  h += `<button class="choice" data-o="kennis"><div class="em">🍪</div><div><b>Even gezellig langs</b><span>Zodat ${hij()} de dierenarts leuk vindt.</span></div></button>`;
  h += `</div><div id="uitleg"></div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b) return;
    const o = b.dataset.o; let uit = '';
    S.stats.vet++;
    if(o==='ent'){
      S.ent[en.id] = S.lft; betaal('Dierenarts', 55);
      uit = oordeelHtml('goed', `Prik! ${N()} ${E('koppig')>=4?'piept even en kijkt je beledigd aan':'merkt er bijna niks van'}. Het staat in ${zijn()} paspoort. ${en.id==='e12'?'Over 2 weken is hij goed beschermd. Dan mag hij overal heen.':''}`) + leer('enten');
      if(R.kort==='aussie') uit += leer('mdr1');
    }
    if(o==='worm'){
      if(!wormNodig()) uit = expert(`Dat is nog niet nodig. ${S.lft<183?'Pups elke maand':'Volwassen honden 4 keer per jaar'}.`);
      else { S.worm = S.dag; betaal('Dierenarts', 12); if(S.ziek.wormen) S.ziek.wormen.beh = true; uit = oordeelHtml('goed', `Een tabletje in een stukje worst. Weg ermee!${R.kort==='aussie'?' De dierenarts kiest een middel dat veilig is voor aussies (MDR1).':''}`) + leer('wormen'); }
    }
    if(o==='vlo'){ S.vlo = S.dag; betaal('Dierenarts', 18); if(S.ziek.vlooien) S.ziek.vlooien.beh = true; uit = oordeelHtml('goed', 'Een middel in de nek. Beschermt ongeveer een maand tegen vlooien en teken.'); }
    if(o==='weeg'){
      S.log.push({dag:S.dag, kg:S.kg}); betaal('Dierenarts', 0);
      const dik = S.dik > 6 ? 'te dik' : S.dik < -6 ? 'te mager' : 'precies goed';
      uit = expert(`${N()} weegt <b>${S.kg.toFixed(1).replace('.',',')} kilo</b>. Volwassen wordt ${hij()} zo'n ${R.volw} kilo. ${Hij()} is <b>${dik}</b>. ${dik==='te dik'?'Minder snoepjes en voer afwegen!':dik==='te mager'?`Geef ${hem()} genoeg maaltijden per dag.`:'Je ziet ' + zijn() + ' middel en voelt ' + zijn() + ' ribben.'}`, dik==='precies goed'?'good':'bad');
      if(S.gewricht > 25) uit += expert(`De dierenarts voelt aan ${zijn()} poten: ${hij()} is wat stijf. Rustig aan met wandelen en springen!`,'bad');
    }
    if(o==='kennis'){ S.soc = clamp(S.soc+3,0,100); S.vetLeuk = (S.vetLeuk||0)+1; uit = oordeelHtml('goed', `${N()} krijgt een koekje van de assistent en mag op de weegschaal staan. Zo is de dierenarts niet eng.`); }
    if(o==='ziek'){
      const z = ziek[0], Z = ZIEKTES[z];
      S.ziek[z].beh = true; betaal('Dierenarts', Z.kosten); if(!S.stats.ziektes.includes(Z.naam)) S.stats.ziektes.push(Z.naam);
      uit = `<div class="card"><b>${Z.naam}</b><p><b>Hoe komt het?</b> ${Z.oorzaak}</p><p><b>Wat helpt?</b> ${Z.beh}</p><p class="small">Kosten: € ${Z.kosten}</p></div>`;
      if(z==='vergif') uit += leer('gif'); if(z==='maag') uit += leer('maag'); if(z==='rug') uit += leer('rug'); if(z==='gewricht'){ S.gewricht = Math.max(0, S.gewricht-15); uit += leer('wandel'); }
      if(z==='dik') S.dik = Math.max(0, S.dik - 2);
    }
    save();
    $('#uitleg').innerHTML = uit + `<div class="row"><button class="btn" onclick="sluit()">Klaar</button></div>`;
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}

// ---------- regelen ----------
function regelen(){
  const dagenOver = 15 - S.dag;
  let h = `<h2>📋 Regelen</h2><div class="choices">`;
  h += `<button class="choice" data-o="chip"><div class="em">📟</div><div><b>Chip op jouw naam zetten</b><span>${S.chip?'✅ Geregeld':dagenOver>0?`Nog ${dagenOver} dagen de tijd.`:'Te laat! Snel doen.'}</span></div></button>`;
  h += `<button class="choice" data-o="cursus"><div class="em">🏫</div><div><b>Puppycursus</b><span>${S.cursus?'✅ Je zit op puppycursus (elke week les)':'Eén keer per week les met andere pups.'}</span></div></button>`;
  h += `<button class="choice" data-o="winkel"><div class="em">🛒</div><div><b>Winkel</b><span>Spullen kopen, kleur van mand en halsband.</span></div></button>`;
  h += `<button class="choice" data-o="belasting"><div class="em">🏛️</div><div><b>Hondenbelasting</b><span>Bij de gemeente.</span></div></button>`;
  h += `<button class="choice" data-o="oppas"><div class="em">👵</div><div><b>Oppas regelen</b><span>Voor als jullie een dag weg zijn.</span></div></button>`;
  h += `</div><div id="uitleg"></div>`;
  dlg(h, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b) return;
    const o = b.dataset.o; let uit = '';
    if(o==='winkel') return stapSpullen(false);
    if(o==='chip'){ if(!S.chip){ S.chip = true; betaal('Chipregistratie', 0); uit = oordeelHtml('goed', `Samen met papa of mama zet je het chipnummer op jouw naam. Raakt ${N()} ooit kwijt, dan weet iedereen bij wie ${hij()} hoort.`) + leer('chip'); } else uit = expert('Dit is al geregeld.'); }
    if(o==='cursus'){ if(!S.cursus){ S.cursus = S.dag; betaal('Puppycursus', 120); uit = oordeelHtml('goed', `Ingeschreven! Elke week leren jullie samen nieuwe dingen, en ${N()} speelt met andere pups. Goed voor ${zijn()} socialisatie.`) + leer('socialisatie'); } else uit = expert('Je zit al op puppycursus. Volgende les: over ' + (7 - ((S.dag - S.cursus) % 7)) + ' dagen.'); }
    if(o==='belasting'){ uit = expert('In veel gemeenten betaal je hondenbelasting, ongeveer € 50 tot € 150 per jaar. Papa of mama meldt de hond aan bij de gemeente.') + leer('hond2'); if(!S.belast){ S.belast = true; betaal('Hondenbelasting', 90); } }
    if(o==='oppas'){ S.oppas = true; uit = expert(`Goed geregeld! Opa en oma passen op als jullie een dag weg zijn. Een ${S.lft<180?'pup':'hond'} kan ${S.lft<180?'maar heel kort':'hooguit 4 tot 6 uur'} alleen zijn.`) + leer('alleen'); }
    save();
    $('#uitleg').innerHTML = uit + `<div class="row"><button class="btn" onclick="sluit()">Klaar</button></div>`;
    $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
  }});
}

// ---------- gebeurtenissen ----------
function gebeurtenissen(){
  const n = N(), L = [];
  const add = (w, titel, tekst, ops, weetje) => L.push({w, titel, tekst, ops, weetje});
  if(S.druk >= 55 || (S.lft>=120 && S.lft<=190)) add(2 + S.druk/30, '👟 Wie heeft dat gedaan?', `${n} ligt heerlijk te kauwen... op jouw schoen!`, [
    ['ruil','Ruilen: schoen pakken en een kauwbot geven','goed', `Zo leert ${hij()} wat wél mag. En zet je schoenen voortaan weg.`, ()=>{ S.druk -= 5; }],
    ['schreeuw','Heel hard schreeuwen','fout', `${Hij()} schrikt, maar snapt niet waarom. Volgende keer kauwt ${hij()} stiekem.`, ()=>{ S.bandje -= 5; }],
    ['laat','Laten liggen, het is maar een oude schoen','kan', `Dan leert ${hij()} dat schoenen speelgoed zijn. Ook je nieuwe schoenen...`, ()=>{ S.kapot = true; }]
  ], S.lft>=120&&S.lft<=190 ? 'tanden' : null);
  if(S.bijt >= 35 || S.energie < 30) add(2, '🦷 Puppytandjes', `${n} rent achter je aan en hangt aan je broekspijp!`, [
    ['stil','Stilstaan, saai doen, en een speeltje aanbieden','goed', `Bewegen is spannend, stilstaan is saai. Zo stopt ${hij()} vanzelf.`, ()=>{ S.bijt -= 6; }],
    ['ren','Wegrennen en gillen','fout', `Dat is voor ${hem()} het leukste spel ooit!`, ()=>{ S.bijt += 6; }],
    ['bench',`${Hem()} even in de bench met een kauwbot`,'kan', `Een time-out kan helpen, vooral als ${hij()} gewoon moe is. Maar de bench mag geen straf worden.`, ()=>{ S.energie += 15; S.bijt -= 3; }]
  ], 'bijten');
  if(E('eetlust') >= 4 && S.dd >= 1) add(1.5 + E('eetlust')/3, '🍽️ Smekende ogen', `Jullie eten. ${n} zit naast je stoel en kijkt je aan met de zieligste ogen van de wereld. ${Hij()} kwijlt zelfs.`, [
    ['mand',`${Hem()} naar ${zijn()} mand sturen en niks geven`,'goed', `Moeilijk, maar goed. Bedelen leer je zo af. ${(S.k.mand||0)>=60?`Handig dat ${hij()} "in je mand" al kent!`:''}`, ()=>{ S.bedel = Math.max(0,(S.bedel||0)-1); S.k.mand = clamp((S.k.mand||0)+3,0,100); }],
    ['stukje','Eén klein stukje kip geven','fout', `Nu weet ${hij()}: bedelen werkt. Morgen zit ${hij()} er weer. ${R.kort==='golden'||R.kort==='corgi'||R.kort==='berner'?`En een ${R.kort} wordt heel makkelijk te dik.`:''}`, ()=>{ S.bedel = (S.bedel||0)+1; S.dik += .5; }],
    ['negeer','Negeren','kan', 'Goed, zolang iedereen aan tafel het doet. Als één iemand iets geeft, blijft hij bedelen.', ()=>{}]
  ]);
  if(['tekkel','corgi'].includes(S.ras)) add(2.5, '🛋️ Hoog!', `${n} staat op de bank en wil eraf springen!`, [
    ['til',`${Hem()} optillen, met een hand onder ${zijn()} borst en een onder ${zijn()} billen`,'goed', `Precies. Met die lange rug en korte pootjes is springen gevaarlijk.`, ()=>{}],
    ['spring','Laten springen, het is niet zo hoog','fout', `Au! Springen is slecht voor ${zijn()} lange rug.`, ()=>{ if(kans(.35)) S.ziek.rug = {dag:S.dag}; S.gewricht += 3; }],
    ['nooit','Voortaan niet meer op de bank laten','goed', 'Dan hoeft hij er ook niet af te springen. Een trapje kan ook.', ()=>{}]
  ], 'rug');
  if(['aussie','corgi'].includes(S.ras) && S.druk >= 40) add(3, '🐑 Hoeden', `Je zus rent door de tuin en ${n} hapt in haar hielen! ${Hij()} probeert haar bij elkaar te drijven, als een schaap.`, [
    ['stop','Stoppen met rennen, roepen en belonen als hij naar jou komt','goed', 'Zo leert hij dat jij leuker bent dan hielen. Geef hem ander werk: zoekspelletjes, trucjes.', ()=>{ S.k.hier = clamp((S.k.hier||0)+4,0,100); S.druk -= 10; }],
    ['harder','Nog harder rennen','fout', `Haha, dat vindt ${hij()} geweldig. Maar happen in hielen moet ${hij()} juist afleren.`, ()=>{ S.druk += 5; }],
    ['schaap','Een cursus "treibball" opzoeken (honden duwen grote ballen)','goed', 'Leuk idee! Zo mag hij zijn hoedwerk ergens anders kwijt.', ()=>{ S.druk -= 15; }]
  ], 'hoeden');
  if(R.kort==='husky') add(2 + S.druk/40, '🕳️ Gat in de tuin', `${n} heeft een enorm gat gegraven onder het hek door. Bijna ontsnapt!`, [
    ['hek','Het hek ingraven en meer beweging geven','goed', `Husky's graven als ze zich vervelen. Meer rennen en het hek dieper ingraven helpt.`, ()=>{ S.druk -= 10; }],
    ['straf','Mopperen bij het gat','fout', `${Hij()} snapt niet waarom. Morgen graaft ${hij()} gewoon verder.`, ()=>{}],
    ['zandbak','Een eigen graafbak maken','goed', 'Slim! Graven mag, maar dan alleen daar.', ()=>{ S.druk -= 8; }]
  ], 'ontsnap');
  if(R.kort==='berner'){
    const mnd = vandaag().getMonth();
    if(mnd >= 4 && mnd <= 8 && S.dd===1) add(3, '☀️ Wat is het warm!', `Het is 28 graden. ${n} ligt hijgend op de koele tegels in de gang.`, [
      ['laat',`Pas vanavond laat wandelen, en nu een natte handdoek en vers water`,'goed', `Precies. Een berner met zijn dikke vacht kan heel slecht tegen hitte.`, ()=>{ S.energie += 5; }],
      ['nu',`Nu een flinke wandeling maken, dan is ${hij()} lekker moe`,'fout', `Gevaarlijk! In de middaghitte kan ${hij()} oververhit raken. Wandel vroeg of laat.`, ()=>{ S.energie -= 15; S.bandje -= 3; }],
      ['scheer',`${Zijn()} vacht helemaal kort laten scheren`,'kan', `Liever niet: de vacht beschermt ${hem()} ook tegen de zon. Wel goed borstelen, zodat losse haren eruit zijn.`, ()=>{}]
    ], 'hitte');
    add(1.6, '🛒 Karretje', `${n} trekt aan de lijn alsof ${hij()} een kar moet trekken. Zo sterk al!`, [
      ['oefen','Rustig oefenen met "netjes aan de lijn" en belonen als de lijn slap hangt','goed', `Een berner wordt 45 kilo. Leer ${hem()} nu al netjes lopen, anders trekt ${hij()} jou straks omver.`, ()=>{ S.k.lijn = clamp((S.k.lijn||0)+4,0,100); }],
      ['kar',`Meteen een echt karretje voor ${hem()} kopen`,'fout', `Nog niet! Trekken mag pas als ${hij()} volgroeid is (rond 2 jaar). Anders beschadigen ${zijn()} gewrichten.`, ()=>{}]
    ], 'berner');
  }
  if(R.kort==='husky' && S.dd===2) add(1.5, '🐺 Auuuuuuu', `${n} gaat op ${zijn()} kont zitten en begint te huilen als een wolf. De buren kijken over de schutting.`, [
    ['lach','Lachen en een rondje gaan rennen','goed', 'Husky\'s blaffen weinig maar "praten" en huilen graag. Vaak omdat ze zich vervelen.', ()=>{ S.druk -= 6; }],
    ['mee','Meehuilen!','kan', 'Grappig, maar nu denkt hij dat jij ook een wolf bent...', ()=>{ S.bandje += 3; }]
  ]);
  if(E('blaf') >= 4) add(2, '🔔 Ding dong!', `De bel gaat. ${n} rent blaffend naar de deur: WAF WAF WAF!`, [
    ['plek',`${Hem()} naar ${zijn()} mand sturen en belonen als ${hij()} stil is`,'goed', 'Zo leert hij: bel = naar mijn mand = snoepje.', ()=>{ S.k.mand = clamp((S.k.mand||0)+4,0,100); }],
    ['schreeuw','"STIL!" schreeuwen','fout', 'Nu denkt hij dat je meeblaft!', ()=>{}],
    ['laat','Niks doen','kan', `Een ${R.kort} blijft dan blaffen. Dat is vervelend voor de buren.`, ()=>{}]
  ]);
  if(R.kort==='golden' || E('eetlust')>=5) add(1.5, '🧈 Weg is de boter', `${n} staat met ${zijn()} voorpoten op het aanrecht en eet ${S.lft>150?'een heel brood':'een boterham'} op!`, [
    ['weg','Voortaan niks op het aanrecht laten liggen','goed', 'De makkelijkste oplossing: als er niks ligt, valt er niks te stelen.', ()=>{}],
    ['los',`"Los!" zeggen (${Math.round(S.k.los||0)}% geleerd)`,(S.k.los||0)>=60?'goed':'kan', (S.k.los||0)>=60?'Hij laat het meteen los. Goed getraind!':'Hij kent "los" nog niet goed. Oefen het met spelen.', ()=>{}],
  ]);
  if(kans(.4)) add(1, '🍫 Wat ligt daar?', `Er ligt chocolade op de lage salontafel. ${n} snuffelt eraan...`, [
    ['pak','Snel pakken en hoog wegzetten','goed', 'Chocolade is giftig voor honden. Net op tijd!', ()=>{}],
    ['los',`"Los!" roepen (${Math.round(S.k.los||0)}% geleerd)`,(S.k.los||0)>=60?'goed':'kan', (S.k.los||0)>=60?'Hij laat het meteen los. Goed getraind!':'Te laat... hij heeft al een stukje op.', ()=>{ if((S.k.los||0)<60) S.ziek.vergif = {dag:S.dag}; }],
    ['klein','Een klein stukje kan geen kwaad','fout', 'Wel! Chocolade is giftig voor honden. Spoed naar de dierenarts.', ()=>{ S.ziek.vergif = {dag:S.dag}; }]
  ], 'gif');
  if(S.lft < 140 && S.soc < 60) add(2, '🌪️ Het monster', `Mama zet de stofzuiger aan. ${n} schrikt zich rot en kruipt weg.`, [
    ['afstand','Op afstand rustig laten kijken, met iets lekkers','goed', 'Zo went hij langzaam. Dat heet socialiseren.', ()=>{ S.soc += 6; }],
    ['dichtbij','Hem er vlak naast zetten, dan went hij snel','fout', 'Te eng! Nu is hij nog banger.', ()=>{ S.soc -= 5; S.bandje -= 3; }],
    ['nooit','Nooit meer stofzuigen als hij er is','kan', 'Kan even, maar dan blijft hij altijd bang.', ()=>{}]
  ], 'socialisatie');
  if(S.lft < 200) add(1.2, '👋 Bezoek', `Je vriendin komt spelen en wil ${n} heel graag zien.`, [
    ['rustig',`Rustig laten snuffelen, aaien als ${hij()} zelf komt`,'goed', 'Prima voor zijn socialisatie.', ()=>{ S.soc += 5; }],
    ['spring',`${Hem()} laten opspringen, dat is schattig`,'kan', `Nu nog wel. Maar als ${hij()} ${R.volw} kilo is, niet meer! ${R.volw>=20?'Dan duwt hij iemand omver.':''}`, ()=>{ S.spring = (S.spring||0)+1; }],
    ['iedereen','Alle vriendinnen tegelijk uitnodigen','fout', 'Veel te druk voor een pup. Eén voor één.', ()=>{ S.soc -= 2; S.energie -= 15; }]
  ]);
  if(SEIZOEN.vuurwerk()) add(5, '🎆 Knal!', `Buiten knalt vuurwerk. ${n} trilt en kruipt onder de bank.`, [
    ['hol',`Gordijnen dicht, muziek aan, en ${zijn()} bench afdekken als veilig hol`,'goed', 'Goed! Laat hem zelf kiezen waar hij zich veilig voelt. Je mag hem rustig troosten.', ()=>{ S.bandje += 4; }],
    ['buiten',`Lekker buiten kijken naar het vuurwerk, dan went ${hij()} eraan`,'fout', 'Veel te eng! Rond oud en nieuw alleen kort uitlaten, aan de lijn.', ()=>{ S.soc -= 8; }],
    ['negeer','Hem met rust laten onder de bank','kan', 'Mag. Hij zoekt zelf een veilige plek.', ()=>{}]
  ], 'vuurwerk');
  if(S.lft >= 60 && S.lft < 120 && !S.alleenGeoefend) add(1.5, '🛒 Boodschappen', 'Jullie moeten allemaal even weg. Wat doe je met de pup?', [
    ['kort','Eerst oefenen: 5 minuutjes weg, en het langzaam opbouwen','goed', 'Zo leert hij dat jullie altijd terugkomen.', ()=>{ S.alleenGeoefend = true; }],
    ['lang','Gewoon 3 uur gaan, hij slaapt toch','fout', 'Te lang voor een pup! Hij jankt, slooopt iets of plast in huis.', ()=>{ S.plassen.push([rnd(30,80), rnd(.3,.9)]); S.bandje -= 5; }],
    ['oppas','Opa vragen om op te passen','goed', 'Prima oplossing.', ()=>{}]
  ], 'alleen');
  if(!L.length) return null;
  const tot = L.reduce((a,x)=>a+x.w,0); let r = Math.random()*tot;
  for(const x of L){ r -= x.w; if(r<=0) return x; }
  return L[0];
}

// ---------- tijd: dagdelen ----------
function nu(d = new Date()){
  const x = new Date(d.getTime() - 7*3600e3);
  const dag = Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())/864e5);
  const h = d.getHours(), dd = h>=7&&h<12 ? 0 : h>=12&&h<17 ? 1 : h>=17&&h<22 ? 2 : 3;
  return {dag, dd, pos: dag*4 + dd};
}
// sluit het huidige dagdeel af en ga naar het volgende. gemist = niemand heeft gespeeld (familie deed de basis).
function volgendDagdeel(gemist){
  const v = [];
  const nacht = S.dd===3;
  if(nacht){ v.push(...nachtAfsluiten(gemist)); }
  else if(gemist){
    // familie: eten en plassen, verder niks
    if(S.td.maal < maalNodig()){ S.td.maal += S.dd===2 && maalNodig()===4 && S.td.maal < 3 ? 2 : 1; S.buik = clamp(S.buik+40,0,100); }
    S.blaas = 15; S.poep = 0; S.druk = clamp(S.druk + 12 + E('energie')*2, 0, 100); S.bandje = clamp(S.bandje - 1.5, 0, 100);
    S.energie = clamp(S.energie + 25, 0, 100); S.slaapt = false;
    S.gemist = (S.gemist||0) + 1;
  } else {
    S.blaas = clamp(S.blaas + 45*blaasF(), 0, 130);
    if(S.blaas >= 100){ const o = ongeluk(true); if(o) v.push(o); }
    S.buik = clamp(S.buik - 28, 0, 100);
    if(!S.t.slaap && S.lft < 180) S.energie = clamp(S.energie - 18, 0, 100);
    else S.energie = clamp(S.energie + 8, 0, 100);
    S.druk = clamp(S.druk + E('energie')*3 + E('hoofd')*2 - (S.t.uitlaat?6:0) - (S.t.spel?4:0) - (S.t.train?4:0), 0, 100);
  }
  S.t = {}; S.etenOm = false; S.slaapt = false;
  S.dd = (S.dd + 1) % 4;
  if(S.dd === 0) v.push(...nieuweDag());
  return v;
}
function nachtPlan(klaar){
  const jong = S.lft < 112;
  const plekken = [
    ['naast', heeft('bench') ? 'In de bench naast mijn bed' : 'In de mand naast mijn bed', jong?'goed':'goed', `Dan voelt ${hij()} zich niet alleen, en hoor je het als ${hij()} moet plassen.`],
    ['beneden', heeft('bench') ? 'In de bench, beneden in de kamer' : 'In de mand, beneden in de kamer', jong?'fout':'goed', jong?`De eerste weken niet doen: ${hij()} is helemaal alleen en jankt de hele nacht.`:`Nu ${hij()} wat ouder is, kan dat prima. Rustig opgebouwd.`],
    ['bed', 'Bij mij in bed', 'kan', `Gezellig, maar wil je dat ook als ${hij()} ${R.volw} kilo is? ${['tekkel','corgi'].includes(S.ras)?'En van het bed springen is slecht voor zijn rug!':''}`]
  ];
  let h = `<h2>🌙 Bedtijd</h2><div class="groot">${hondPic('slaap')}</div>`;
  if(S.blaas >= 30) h += expert(`${N()} heeft nog niet geplast. Laat ${hem()} eerst nog even buiten plassen (🌳)!`, 'bad') + `<div class="row"><button class="btn alt" id="bPlasEerst">🌳 Eerst nog plassen</button></div>`;
  h += `<p><b>Waar slaapt ${N()}?</b></p><div class="choices">${plekken.map(p=>`<button class="choice" data-p="${p[0]}"><div><b>${p[1]}</b></div></button>`).join('')}</div>`;
  if(jong) h += `<p><b>Wekker zetten?</b></p><div class="seg" id="wek"><button data-w="0" class="on">Geen wekker</button><button data-w="1">Om 3 uur</button></div>`;
  h += `<div id="uitleg"></div>`;
  let plek = null, wek = 0;
  dlg(h, {onclick: e => {
    if(e.target.id==='bPlasEerst'){ S.blaas = 0; S.stats.plas++; S.zind = clamp(S.zind+3,0,100); toast(`${N()} plast in het gras. Goed zo! 💛`); return nachtPlan(klaar); }
    const p = e.target.closest('[data-p]'), w = e.target.closest('[data-w]');
    if(w){ wek = +w.dataset.w; document.querySelectorAll('[data-w]').forEach(x=>x.classList.toggle('on',x===w)); return; }
    if(p){
      plek = p.dataset.p; document.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('sel',x===p));
      const P = plekken.find(x=>x[0]===plek);
      $('#uitleg').innerHTML = oordeelHtml(P[2], P[3]) + (jong ? leer('nacht') : '') + `<div class="row"><button class="btn" id="bSlaap">Welterusten!</button></div>`;
      $('#bSlaap').onclick = ev => { ev.stopPropagation(); S.nacht = {plek, wek, blaas:S.blaas}; save(); klaar(); };
      $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
    }
  }});
}
function nachtAfsluiten(gemist){
  const v = [], plan = S.nacht || {plek:'naast', wek:0, blaas:S.blaas, auto:true};
  const cap = (m()+1)*2.2, nodig = Math.max(0, Math.ceil(9/cap) - 1);
  let plas = plan.blaas >= 50 ? 1 : 0;
  const totaal = nodig + plas;
  let opgelost = plan.wek;
  S.nachtVraag = null;
  if(totaal > 0 && plan.plek==='naast' && opgelost < totaal && !gemist) S.nachtVraag = true; // pup piept: keuze in de ochtend
  if(plan.plek==='naast' && (gemist || plan.auto) && opgelost < totaal) opgelost = totaal; // familie hoorde het
  const tekort = totaal - opgelost;
  if(S.nachtVraag){ /* wordt in de ochtend afgehandeld */ }
  else if(tekort > 0){
    if(plan.plek==='beneden'){ v.push(`Vannacht heeft ${N()} gejankt en in ${heeft('bench')?'de bench':'de kamer'} geplast. ${S.lft<112?'Alleen beneden is nog te eng en te lang.':''}`); if(!heeft('bench')) S.plassen.push([rnd(30,80), rnd(.3,.9)]); S.zind = clamp(S.zind-3,0,100); S.bandje = clamp(S.bandje-3,0,100); S.energie = 60; }
    else if(plan.plek==='bed'){ v.push(`Bah! ${N()} heeft in je bed geplast. Wassen maar.`); S.zind = clamp(S.zind-2,0,100); S.energie = 80; }
    else { v.push(`${N()} heeft vannacht in ${zijn()} ${heeft('bench')?'bench':'mand'} geplast. ${Hij()} had nog niet genoeg geplast voor het slapen.`); S.zind = clamp(S.zind-2,0,100); S.energie = 80; }
  } else {
    S.stats.nachtGoed++; S.zind = clamp(S.zind + 3, 0, 100); S.energie = 100;
    if(plan.wek && totaal) v.push(`Om 3 uur ging de wekker. Even naar buiten, plassen, en weer slapen. Droog de nacht door! 💛`);
    else if(!plan.auto) v.push(`${N()} heeft de hele nacht doorgeslapen. Droog!`);
  }
  if(plan.plek==='bed' && ['tekkel','corgi'].includes(S.ras) && kans(.2)){ S.ziek.rug = {dag:S.dag}; v.push(`${N()} is vannacht van het bed gesprongen.`); }
  S.blaas = S.nachtVraag ? 90 : 70; S.buik = clamp(S.buik - 35, 0, 100);
  S.slaapt = false; S.nacht = null;
  return v;
}
function nieuweDag(){
  const v = [];
  // eten
  const tekort = maalNodig() - S.td.maal;
  if(tekort > 0){ S.groeiTekort += tekort; S.dik -= tekort*.8; v.push(`${N()} kreeg gisteren ${S.td.maal} van de ${maalNodig()} maaltijden.`); }
  if(S.td.snoep > 8) S.dik += .5;
  if(tekort <= 0 && S.dik < 0) S.dik = Math.min(0, S.dik + 1.2);
  if(S.td.maal <= maalNodig() && S.td.snoep <= 4 && S.dik > 0) S.dik = Math.max(0, S.dik - .3);
  // beweging
  const nodigBeweeg = Math.min(maxWandel()*2, E('energie')*15);
  if(S.td.wandel >= nodigBeweeg*.6) S.dik -= .4;
  else if(m() >= 4) S.dik += .2;
  S.dik = clamp(S.dik, -12, 15);
  // groei
  const tau = 40 + (R.volw/34)*110;
  const doel = R.volw - (R.volw - R.start) * Math.exp(-(S.lft+1-56)/tau);
  const f = clamp(1 - S.groeiTekort*.03, .6, 1);
  S.groeiTekort = Math.max(0, S.groeiTekort - 1);
  S.kg = clamp(doel*f + S.dik*R.volw*.008, R.start*.9, R.volw*1.3);
  // verzorging
  S.vacht = clamp(S.vacht - E('vacht')*3.5, 0, 100);
  S.tanden = clamp(S.tanden - 4, 0, 100);
  S.nagels += 1; S.oren += 1; S.gewricht = Math.max(0, S.gewricht - 1.5);
  S.bijt = clamp(S.bijt - (S.lft>150?1.5:.5), 0, 100);
  if(S.geurtje) S.geurtje--;
  // ziek worden
  const ziek = k => { if(!S.ziek[k] || S.ziek[k].beh) { S.ziek[k] = {dag:S.dag}; v.push(`🤒 ${ZIEKTES[k].teken}`); } };
  if(S.lft < 183 ? S.dag - S.worm > 40 : S.dag - S.worm > 110) { if(kans(.25)) ziek('wormen'); }
  if(S.dag - S.vlo > 40 && seizoenTeek() && kans(.12)) ziek('vlooien');
  if((R.vorm.oor==='hang'||R.vorm.oor==='lang') && S.oren > 14 && kans(.15)) ziek('oor');
  if(S.gewricht > 30 && kans(.3)) ziek('gewricht');
  if(S.dik > 8 && kans(.2)) ziek('dik');
  if(S.vacht < 15 && E('vacht')>=4) v.push(`${Zijn()} vacht zit vol klitten en overal in huis liggen haren. Borstelen!`);
  if(S.teek){ v.push(`Je ziet ${N()} krabben achter ${zijn()} oor... Kijk ${zijn()} vacht eens na (🪮).`); }
  // genezen na behandeling
  for(const k of Object.keys(S.ziek)) if(S.ziek[k].beh && S.dag - S.ziek[k].dag >= 2) delete S.ziek[k];
  if(S.ziek.diarree && !S.ziek.diarree.beh && S.dag - S.ziek.diarree.dag >= 2) delete S.ziek.diarree;
  // chip
  if(!S.chip && S.dag === 15){ betaal('Boete chip', 0); v.push('📟 De 14 dagen voor de chipregistratie zijn voorbij! Regel het snel (📋).'); }
  // cursus
  if(S.cursus && (S.dag - S.cursus) % 7 === 0){
    const ks = beschikbareKunstjes().filter(id => (S.k[id]||0) < 100).slice(0,2);
    ks.forEach(id => S.k[id] = clamp((S.k[id]||0) + 12, 0, 100));
    S.soc = clamp(S.soc + 6, 0, 100);
    v.push(`🏫 Puppycursus! ${N()} speelde met andere pups en oefende ${ks.map(id=>KUNSTJES[id].naam.toLowerCase()).join(' en ') || 'van alles'}.`);
  }
  // leeftijd
  const topdag = dagAfsluiten();
  S.lft++; S.dag++;
  S.td = {maal:0, snoep:0, wandel:0, water:false};
  if(topdag) v.push(`⭐ Gisteren was een topdag! Reeks: ${S.reeks} 🔥`);
  else if(S.reeksWas) v.push('Gisteren was geen topdag, je reeks begint opnieuw. Kijk bij "Vandaag" wat er elke dag moet.');
  S.reeksWas = S.reeks;
  if(S.lft % 7 === 0) S.log.push({dag:S.dag, kg:S.kg, auto:true});
  // mijlpalen
  const mijl = (id, tekst) => { if(!S.mijl[id]){ S.mijl[id] = S.dag; v.push(tekst); } };
  if(S.lft >= 91) mijl('m3', `🎂 ${N()} is 3 maanden! Vanaf nu ${hij()} 3 keer per dag eten in plaats van 4.`);
  if(S.lft >= 120) mijl('tand', `🦷 ${N()} begint ${zijn()} melktanden te wisselen. Nu wil ${hij()} nóg meer kauwen.`);
  if(S.lft >= 135 && R.kort==='herder') mijl('oor', `👂 De oren van ${N()} gaan rechtop staan! Nog een beetje wiebelig.`);
  if(S.lft >= 183) mijl('m6', `🎂 ${N()} is een half jaar! Nu nog 2 maaltijden per dag. En misschien wordt ${hij()} een beetje puberaal...`);
  if(S.lft >= 365) mijl('j1', `🎉 ${N()} is 1 jaar! Tijd voor de herhaling van de entingen. ${E('groot')>=4?'Grote honden zijn pas rond 2 jaar helemaal volgroeid.':''}`);
  const en = entingNodig(); if(en && S.lft - en.wk*7 === 14) v.push(`💉 De ${en.naam.toLowerCase()} is al 2 weken te laat!`);
  return v;
}
function volgende(){
  if(S.dd === 2){ return nachtPlan(() => { S.voor++; const v = volgendDagdeel(false); naDagdeel(v); }); }
  S.voor++;
  if(S.dd === 3) S.geklikt = true;
  const v = volgendDagdeel(false);
  naDagdeel(v);
}
function naDagdeel(v, gemistDagen=0){
  pos = null; save(); render();
  if(S.dd === 0 || v.length || gemistDagen) return ochtend(v, gemistDagen);
  const g = seizoenGebeurtenis() || (kans(.55) ? gebeurtenissen() : null);
  if(g) return toonGebeurtenis(g);
  sluit();
}
function toonGebeurtenis(g){
  const ops = g.ops.map(o => [o[0], o[1], o[2], o[3], () => { o[4](); for(const k of ['druk','bandje','bijt','soc','energie']) S[k] = clamp(S[k],0,100); }]);
  keuze(g.titel, g.tekst, ops, g.weetje);
}
function ochtend(v, gemistDagen){
  const titel = S.dd===0 ? `🌅 Goedemorgen! Dag ${S.dag}` : `${DAGDELEN[DD[S.dd]].em} ${DAGDELEN[DD[S.dd]].naam}`;
  let h = `<h2>${titel}</h2>`;
  if(S.dd===0) h += `<div class="groot">${hondPic('staan')}</div><p>${N()} is nu ${leeftijdTxt()} oud${S.lft%7===0?` en weegt ${S.kg.toFixed(1).replace('.',',')} kilo`:''}. ${Hij()} kwispelt je wakker!</p>`;
  if(gemistDagen) h += expert(`Je bent ${gemistDagen} ${gemistDagen===1?'dag':'dagen'} niet geweest. Iemand uit je familie heeft voor ${N()} gezorgd. Maar ${hij()} heeft je gemist! Een echte hond kan nooit een dag zonder verzorging.`);
  else if(S.gemist){ h += `<p class="small">Terwijl jij weg was (school?), heeft iemand uit je familie ${N()} eten gegeven en laten plassen.</p>`; }
  S.gemist = 0;
  if(v.length) h += `<div class="card">${v.map(x=>`<p>${x}</p>`).join('')}</div>`;
  if(S.nachtVraag){
    S.nachtVraag = false;
    const ops = [
      ['uit','Opstaan, kort naar buiten om te plassen, en meteen weer slapen','goed', `Precies goed. Niet spelen, geen feestje: plassen en weer slapen. Zo leert ${hij()} dat de nacht voor slapen is.`, ()=>{ S.zind = clamp(S.zind+4,0,100); S.stats.nachtGoed++; S.bandje = clamp(S.bandje+3,0,100); S.blaas = 70; }],
      ['negeer','Negeren en doorslapen','fout', `${N()} kon het niet ophouden en plaste in ${zijn()} ${heeft('bench')?'bench':'mand'}. Een jonge pup kan dat nog niet de hele nacht.`, ()=>{ S.zind = clamp(S.zind-3,0,100); S.blaas = 70; }],
      ['spel',`${Hem()} eruit halen en lekker gaan spelen`,'fout', `Nu weet ${hij()}: 's nachts piepen = feest! Morgen piept ${hij()} drie keer.`, ()=>{ S.zind = clamp(S.zind+1,0,100); S.energie = 50; }]
    ];
    h += `<div class="card"><b>🌙 Vannacht om 3 uur...</b> hoorde je ${N()} zachtjes piepen in ${zijn()} ${heeft('bench')?'bench':'mand'} naast je bed. Wat deed je?</div>`;
    h += `<div class="choices">${ops.map(o=>`<button class="choice" data-o="${o[0]}"><div><b>${o[1]}</b></div></button>`).join('')}</div><div id="uitleg"></div>`;
    dlg(h, {onclick: e => {
      const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
      const o = ops.find(x=>x[0]===b.dataset.o); b.classList.add('sel'); o[4](); save();
      $('#uitleg').innerHTML = oordeelHtml(o[2], o[3]) + leer('nacht') + ok('Goedemorgen!');
      $('#uitleg').scrollIntoView({behavior:'smooth', block:'nearest'});
    }});
    return;
  }
  if(S.dd===0 && kans(.3)){ const w = Object.keys(WEETJES).find(k => !S.weetjes[k] && (!WEETJES[k][2] || WEETJES[k][2].includes(S.ras))); if(w) h += leer(w); }
  dlg(h + ok());
}
function tick(){
  if(!S || TEST || !S.naam) return;
  const n = nu();
  if(S.realPos == null){ S.realPos = n.pos; return; }
  const diff = n.pos - S.realPos;
  if(diff <= 0) return;
  S.realPos = n.pos;
  let stappen = diff - S.voor; S.voor = Math.max(0, S.voor - diff);
  if(stappen <= 0){ save(); return; }
  const v = []; let gemistDagen = 0;
  if(stappen > 8){ gemistDagen = Math.floor((stappen - 4) / 4); }
  stappen = Math.min(stappen, 28);
  for(let i=0; i<stappen; i++){
    const actief = i===0 && Object.keys(S.t).length > 0;
    v.push(...volgendDagdeel(!actief));
  }
  naDagdeel([...new Set(v)].slice(-8), gemistDagen);
}
setInterval(tick, 30000);
document.addEventListener('visibilitychange', () => { if(!document.hidden) tick(); });
$('#bVolgende').onclick = () => volgende();

// ---------- vragen ----------
function vraag(){
  const i = Math.floor(Math.random()*VRAGEN.length), [q, as, goed, uitleg] = VRAGEN[i];
  dlg(`<h2>❓ Weet jij het?</h2><p><b>${q}</b></p><div class="choices">${as.map((a,j)=>`<button class="choice" data-j="${j}"><div><b>${a}</b></div></button>`).join('')}</div><div id="uitleg"></div><p class="small">Je hebt ${S.sterren||0} ⭐</p>`,
    {onclick: e => {
      const b = e.target.closest('.choice'); if(!b || document.querySelector('.choice.sel')) return;
      const j = +b.dataset.j; b.classList.add('sel');
      if(j===goed){ S.sterren = (S.sterren||0)+1; save(); }
      $('#uitleg').innerHTML = expert(`${j===goed?'⭐ Goed!':'Helaas. Het antwoord is: <b>'+as[goed]+'</b>.'} ${uitleg}`, j===goed?'good':'bad') + `<div class="row"><button class="btn ghost" onclick="vraag()">Nog een</button><button class="btn" onclick="sluit()">Klaar</button></div>`;
    }});
}
$('#bVraag').onclick = vraag;

// ---------- boek ----------
function boek(tab='weetjes'){
  const tabs = [['stickers','Stickers'],['weetjes','Weetjes'],['rassen','Rassen'],['kunst','Kunstjes'],['gezond','Paspoort'],['kosten','Kosten'],['ik','Verslag'],['foto','Fotoboek'],['ouders','Papa & mama']];
  let h = `<h2>📖 Hondenboek</h2><div class="tabs">${tabs.map(([k,n])=>`<button class="${k===tab?'on':''}" data-t="${k}">${n}</button>`).join('')}</div>`;
  if(tab==='stickers') h += stickersHtml();
  if(tab==='foto') h += album();
  if(tab==='ouders') h += ouderProef() + `<div class="row"><button class="btn ghost" onclick="proef()">🏆 Zorgproef</button></div>`;
  if(tab==='weetjes'){
    const ids = Object.keys(WEETJES).filter(id => !WEETJES[id][2] || WEETJES[id][2].includes(S.ras));
    const n = ids.filter(id => S.weetjes[id]).length;
    h += `<p class="small">Je kent ${n} van de ${ids.length} weetjes. Ontdek de rest door goed te zorgen.</p><div class="cards">`;
    ids.forEach(id => h += S.weetjes[id] ? `<div class="card"><b>${WEETJES[id][0]}</b>${WEETJES[id][1]}</div>` : `<div class="card locked">?</div>`);
    h += `</div>`;
  }
  if(tab==='rassen'){
    const rij = (lab, key) => `<tr><td>${lab}</td>${RAS_IDS.map(r=>`<td>${'●'.repeat(RASSEN[r].e[key])}</td>`).join('')}</tr>`;
    h += `<div class="tabel"><table class="shop ras"><tr><td></td>${RAS_IDS.map(r=>`<td><b>${RASSEN[r].kort}</b></td>`).join('')}</tr>
      ${rij('Energie','energie')}${rij('Hersenwerk','hoofd')}${rij('Leert snel','leer')}${rij('Eigenwijs','koppig')}${rij('Verharen','vacht')}${rij('Eetlust','eetlust')}${rij('Blaffen','blaf')}${rij('Jagen','jacht')}
      <tr><td>Gewicht</td>${RAS_IDS.map(r=>`<td>${RASSEN[r].volw} kg</td>`).join('')}</tr></table></div>`;
    h += `<div class="card" style="margin-top:8px"><b>${R.naam}</b><ul class="let">${R.let.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
  }
  if(tab==='kunst'){
    h += `<div class="cards" style="grid-template-columns:1fr">${KUNST_IDS.map(id=>{ const v = Math.round(S.k[id]||0); return `<div class="card"><b>${KUNSTJES[id].em} ${KUNSTJES[id].naam} ${v>=100?'🏆':''}</b><div class="balk"><i style="width:${v}%"></i></div><span class="small">${KUNSTJES[id].nut}</span></div>`; }).join('')}</div>`;
  }
  if(tab==='gezond'){
    h += `<div class="card"><b>🐾 Dierenpaspoort van ${N()}</b><p>${R.naam}, ${S.sex==='teef'?'teefje':'reutje'}, ${R.kleuren[S.kleur].naam.toLowerCase()}. Chip: ${S.chip?'✅ op jouw naam':'⚠️ nog niet op jouw naam'}.</p>
      ${ENTINGEN.map(e=>`<p>${S.ent[e.id]!=null?'✅':'⬜'} <b>${e.naam}</b> (${e.wk<60?e.wk+' weken':'1 jaar'}): ${e.tegen}${e.bij?' (bij de fokker)':''}</p>`).join('')}
      <p>💊 Laatst ontwormd: ${S.worm<=0?'bij de fokker':'dag '+S.worm}. 🐜 Vlooienmiddel: ${S.vlo<=0?'nog niet':'dag '+S.vlo}.</p></div>` + groeiSvg();
  }
  if(tab==='kosten'){
    const tot = Object.values(S.kosten).reduce((a,b)=>a+b,0);
    h += `<table class="shop">${Object.entries(S.kosten).filter(([,b])=>b>0).map(([k,b])=>`<tr><td>${k}</td><td style="text-align:right">€ ${b.toFixed(2).replace('.',',')}</td></tr>`).join('')}<tr><td><b>Totaal</b></td><td style="text-align:right"><b>€ ${tot.toFixed(2).replace('.',',')}</b></td></tr></table>`;
    h += expert(`Een ${R.kort} eet volwassen voor ongeveer <b>€ ${R.voerMaand} per maand</b>. Daarbij komen de dierenarts, hondenbelasting, cursussen en misschien een verzekering. Een hond leeft ${R.leeftijd}!`);
  }
  if(tab==='ik'){
    const ks = KUNST_IDS.filter(id => (S.k[id]||0) >= 100);
    h += `<div class="card" style="font-size:17px"><p>Ik zorg al <b>${S.dag} dagen</b> voor ${N()}, mijn ${R.naam.toLowerCase()}. ${Hij()} is nu ${leeftijdTxt()} en weegt ${S.kg.toFixed(1).replace('.',',')} kilo.</p>
      <p>We hebben ${S.stats.wandel} keer gewandeld (zo'n ${S.stats.km.toFixed(1).replace('.',',')} km), ${S.stats.spel} keer gespeeld en ${S.stats.train} keer getraind. ${S.stats.vang?`${N()} heeft ${S.stats.vang} keer iets gevangen.`:''}</p>
      <p>${N()} is voor <b>${Math.round(S.zind)}%</b> zindelijk. ${S.stats.ongeluk} ongelukjes, ${S.stats.nachtGoed} droge nachten.</p>
      <p>${ks.length ? `${N()} kan: <b>${ks.map(id=>KUNSTJES[id].naam.toLowerCase()).join(', ')}</b>.` : 'Nog geen kunstjes helemaal geleerd.'}</p>
      <p>${S.stats.ziektes.length ? 'Ziektes die ik heb leren herkennen: <b>'+S.stats.ziektes.join(', ')+'</b>.' : 'Nog nooit ziek geweest.'}</p>
      <p>Band: ${Math.round(S.bandje)}%. Socialisatie: ${Math.round(S.soc)}%. ${S.sterren||0} ⭐ bij Weet jij het?</p></div>`;
  }
  h += `<div class="row"><button class="btn" onclick="sluit()">Sluiten</button></div>`;
  dlg(h, {onclick: e => { const t = e.target.dataset.t; if(t) boek(t); }});
}
$('#bBoek').onclick = () => boek();
function groeiSvg(){
  const L = S.log.length ? S.log : [{dag:1, kg:S.kg}], W = 560, H = 280, p = 46;
  const maxD = Math.max(30, S.dag), maxG = Math.ceil(R.volw*1.15/5)*5, stap = maxG > 30 ? 10 : 2;
  const x = d => p + (d-1)/(maxD-1)*(W-p-14), y = g => H-p - g/maxG*(H-p-14);
  let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;background:#fff;border-radius:12px;margin-top:8px">`;
  for(let g=0; g<=maxG; g+=stap) s += `<line x1="${p}" x2="${W-14}" y1="${y(g)}" y2="${y(g)}" stroke="#eee3d0"/><text x="${p-6}" y="${y(g)+5}" text-anchor="end" font-size="13" fill="#777">${g}</text>`;
  s += `<line x1="${p}" x2="${W-14}" y1="${y(R.volw)}" y2="${y(R.volw)}" stroke="#c0577a" stroke-dasharray="6 5"/><text x="${W-18}" y="${y(R.volw)-6}" text-anchor="end" font-size="13" fill="#c0577a">volwassen ±${R.volw} kg</text>`;
  s += `<text x="${p}" y="${H-14}" font-size="13" fill="#777">dag 1</text><text x="${W-14}" y="${H-14}" font-size="13" fill="#777" text-anchor="end">dag ${maxD}</text>`;
  if(L.length>1) s += `<polyline fill="none" stroke="#7a5bb0" stroke-width="3.5" stroke-linejoin="round" points="${L.map(o=>x(o.dag)+','+y(o.kg)).join(' ')}"/>`;
  L.forEach(o => s += `<circle cx="${x(o.dag)}" cy="${y(o.kg)}" r="4" fill="#7a5bb0"/>`);
  return s + `</svg><p class="small">Gewicht in kilo. Elke week een punt.</p>`;
}

// ---------- menu ----------
$('#bMenu').onclick = () => {
  dlg(`<h2>☰ Menu</h2><div class="choices">
    <button class="choice" data-m="start"><div class="em">🏠</div><div><b>Naar het beginscherm</b><span>Andere honden</span></div></button>
    <button class="choice" data-m="loop"><div class="em">🎮</div><div><b>Uitlaten oefenen</b><span>Zonder dat het telt</span></div></button>
    <button class="choice" data-m="gooi"><div class="em">🥏</div><div><b>Gooispel oefenen</b><span>Zonder dat het telt</span></div></button>
    <button class="choice" data-m="geluid"><div class="em">${SFX.aan()?'🔊':'🔇'}</div><div><b>Geluid ${SFX.aan()?'uit':'aan'}zetten</b><span>Blaffen, slurpen en plingen</span></div></button>
    <button class="choice" data-m="mee"><div class="em">🎒</div><div><b>Puppy meenemen</b><span>Code maken voor een ander toestel of als reserve</span></div></button>
    <button class="choice" data-m="opnieuw"><div class="em">🔄</div><div><b>Opnieuw beginnen</b><span>${N()} gaat naar een nieuw baasje</span></div></button>
  </div><div id="uitleg"></div><div class="row"><button class="btn ghost" onclick="sluit()">Terug</button></div>`, {onclick: e => {
    const b = e.target.closest('.choice'); if(!b) return;
    const k = b.dataset.m;
    if(k==='geluid'){ SFX.zet(!SFX.aan()); SFX.speel('pling'); $('#bMenu').onclick(); return; }
    if(k==='mee') return meeDlg();
    if(k==='start'){ save(); $('#dlg').hidden = true; initStart(); show('sStart'); }
    if(k==='loop'){ $('#dlg').hidden = true; startLoop({kg:S.kg, min:15, route:pick(['straat','park','veld']), ras:S.ras, kleur:S.kleur, pup:pupF(), band:KLEUR_BAND[S.band], naam:S.naam, poep:true, blaas:80, jacht:E('jacht'), trek:E('energie'), oefen:true}, () => { show('sSpel'); render(); }); }
    if(k==='gooi'){ $('#dlg').hidden = true; startGooi({kg:S.kg, ras:S.ras, kleur:S.kleur, pup:pupF(), band:KLEUR_BAND[S.band], naam:S.naam, volw:m()>=12, snel:E('energie'), apport:SPELLEN.apport.leuk[S.ras], koppig:E('koppig'), oefen:true}, () => { show('sSpel'); render(); }); }
    if(k==='opnieuw'){
      $('#uitleg').innerHTML = expert(`Een hond ruil je niet zomaar in. ${N()} is aan jou gewend. Als je echt niet meer voor een hond kunt zorgen, zoek je samen met je ouders een goed nieuw thuis.`,'bad')
        + `<p>Typ <b>${N()}</b> om te bevestigen:</p><input class="namein" id="bev" autocomplete="off"><div class="row"><button class="btn alt" id="bWeg">Opnieuw beginnen</button></div>`;
      $('#bWeg').onclick = ev => { ev.stopPropagation(); if($('#bev').value.trim().toLowerCase() !== S.naam.toLowerCase()) return toast('Typ de naam precies over.'); wisHond(S.ras); S = null; $('#dlg').hidden = true; initStart(); show('sStart'); };
    }
  }});
};
document.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => {
  const d = document, el = d.documentElement;
  if(d.fullscreenElement || d.webkitFullscreenElement){ (d.exitFullscreen||d.webkitExitFullscreen).call(d); return; }
  const f = el.requestFullscreen || el.webkitRequestFullscreen;
  if(f) f.call(el).catch(()=>{}); else toast('Op de iPhone: deel-knop → "Zet op beginscherm" voor volledig scherm.');
});

// ---------- begin ----------
// (het beginscherm en het openen van de laatste hond staan in ui.js)
