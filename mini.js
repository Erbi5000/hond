'use strict';
// ---------- minispellen: loopspel (uitlaten) en gooispel (spelen) ----------
const MINI = {raf:0, klaar:null};
// Een beeld voor canvas: foto (met gekleurde halsband) of tekening.
function laadArt(n, kleur){
  const uit = {ok:false, el:null, w:1, h:1};
  const base = new Image(); base.src = `art/${n}.webp`;
  const mk = kleur && ART.has(n+'_m') ? Object.assign(new Image(), {src:`art/${n}_m.webp`}) : null;
  const klaar = () => {
    if(!base.complete || (mk && !mk.complete)) return;
    const c = document.createElement('canvas'); c.width = base.naturalWidth; c.height = base.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(base, 0, 0);
    if(mk){
      const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d');
      y.drawImage(mk, 0, 0, c.width, c.height); y.globalCompositeOperation = 'source-in'; y.fillStyle = kleur; y.fillRect(0,0,c.width,c.height);
      x.globalCompositeOperation = 'multiply'; x.drawImage(t, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(base, 0, 0);
    }
    uit.el = c; uit.w = c.width; uit.h = c.height; uit.ok = true;
  };
  base.onload = klaar; if(mk) mk.onload = klaar;
  return uit;
}
function hondImg(o, pose){
  const n = fotoNaam(o.ras, o.kleur, pose, o.pup);
  if(n) return Object.assign(laadArt(n, o.band), {f: fotoF(n)});
  const s = svgHond(o.ras, o.kleur, pose==='ren'||pose==='spring'?'staan':pose, o.pup, o.band).replace('<svg ', '<svg width="400" height="280" ');
  const im = new Image(), uit = {ok:false, el:im, w:400, h:280, svg:true}; im.onload = () => uit.ok = true; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); return uit;
}
// tekent een beeld met de voeten op (x, y), breedte w
function tekenBeeld(ctx, b, x, y, w){
  if(!b || !b.ok) return;
  w *= b.f || 1;
  const h = w * b.h / b.w;
  ctx.drawImage(b.el, x - w/2, y - h + (b.svg ? h*.06 : 2), w, h);
}
// ---------- effecten: zwevende tekst, stofjes, sterretjes, trillen ----------
const FX = {pops:[], dl:[]};
function fxReset(){ FX.pops = []; FX.dl = []; }
function pop(x, y, t, kleur='#fff'){ FX.pops.push({x, y, t, kleur, l:1}); }
function stof(x, y, n, kleur){ for(let i=0;i<n;i++) FX.dl.push({x, y, vx:rnd(-60,60), vy:rnd(-120,-30), l:1, r:rnd(2,5), kleur}); }
function sterretjes(x, y){ for(let i=0;i<14;i++){ const a = Math.random()*7, s = rnd(80,220); FX.dl.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s - 60, l:1, r:rnd(3,6), kleur:pick(['#ffe066','#fff','#ffb3d1']), ster:true}); } }
function tekenFX(ctx, dt){
  for(const d of FX.dl){ d.l -= dt*1.4; d.vy += 300*dt; d.x += d.vx*dt; d.y += d.vy*dt; ctx.globalAlpha = Math.max(0, d.l); ctx.fillStyle = d.kleur; ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(0, d.r*(d.ster ? d.l : 1)), 0, 7); ctx.fill(); }
  ctx.textAlign = 'center';
  for(const p of FX.pops){ p.l -= dt*.8; p.y -= 40*dt; ctx.globalAlpha = Math.max(0, Math.min(1, p.l*2)); ctx.font = `900 ${Math.round(20 + (1-p.l)*4)}px Nunito, system-ui`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(p.t, p.x, p.y); ctx.fillStyle = p.kleur; ctx.fillText(p.t, p.x, p.y); }
  ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  FX.dl = FX.dl.filter(d => d.l > 0); FX.pops = FX.pops.filter(p => p.l > 0);
}
function tril(ms){ try{ if(SFX.aan() && navigator.vibrate) navigator.vibrate(ms); }catch(_){} }
function roundRect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath(); }
function uitlegKaart(ctx, W, y, regels){
  regels = regels.filter(Boolean); const h = 22 + regels.length*24;
  ctx.fillStyle = 'rgba(20,20,30,.62)'; roundRect(ctx, W/2-170, y, 340, h, 16); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 16px Nunito, system-ui'; ctx.textAlign = 'center';
  regels.forEach((r,i) => ctx.fillText(r, W/2, y + 30 + i*24)); ctx.textAlign = 'left';
}
// eindscherm met sterren
function eindScherm(titel, sterren, regels, verder){
  const sec = $('#sMini'), el = document.createElement('div'); el.className = 'eind';
  el.innerHTML = `<div class="eindkaart"><h2>${titel}</h2><div class="sterren">${[1,2,3].map(i => `<span class="${i<=sterren?'aan':''}" style="animation-delay:${.25+i*.25}s">★</span>`).join('')}</div>
    <p class="eindtxt">${['Volgende keer beter!','Goed gedaan!','Super!','Fantastisch!'][sterren]}</p>${regels.map(r => `<p>${r}</p>`).join('')}<button class="btn wide" id="bEind">Verder</button></div>`;
  sec.appendChild(el); $('#mKnop').innerHTML = '';
  if(sterren) setTimeout(() => { SFX.speel(sterren === 3 ? 'tada' : 'pling'); if(sterren === 3) confetti(); }, 500);
  $('#bEind').onclick = () => { el.remove(); verder(); };
}
function miniOpen(titel){
  const sec = $('#sMini'); show('sMini');
  sec.innerHTML = `<canvas id="mc"></canvas><div class="mhud"><span id="mTitel">${titel}</span><span class="sp"></span><span id="mScore"></span><button class="ib" id="mStop">✕</button></div><div class="mknoppen" id="mKnop"></div><div class="mmsg" id="mMsg" hidden></div>`;
  const cv = $('#mc'), ctx = cv.getContext('2d');
  const maat = () => { const d = Math.min(2, devicePixelRatio||1); cv.width = innerWidth*d; cv.height = innerHeight*d; cv.style.width = innerWidth+'px'; cv.style.height = innerHeight+'px'; ctx.setTransform(d,0,0,d,0,0); };
  maat(); addEventListener('resize', maat);
  return {cv, ctx, W:()=>innerWidth, H:()=>innerHeight, weg:()=>removeEventListener('resize', maat)};
}
function miniMsg(t, ms=1600){ const el = $('#mMsg'); el.innerHTML = t; el.hidden = false; clearTimeout(miniMsg.t); miniMsg.t = setTimeout(()=>el.hidden=true, ms); }
function miniStop(){ cancelAnimationFrame(MINI.raf); MINI.raf = 0; }

// ===== LOOPSPEL (van achteren, 3 stroken) =====
// Beelden (Gemini, later): {ras}_{kleur}_{p|v}_achter1/2, bg_loop_straat, bg_loop_park, lo_* (dingen van voren).
// Zonder beelden tekent het spel alles zelf.
function achterNaam(o, i){ const n = `${o.ras}_${o.kleur}_${o.pup > .68 ? 'p' : 'v'}_achter${i}`; return ART.has(n) ? n : null; }
// tijdelijke hond van achteren
function tekenAchter(ctx, o, x, y, w, fase, sprong){
  const R = RASSEN[o.ras], c = R.kleuren[o.kleur].c, v = R.vorm, pupO = o.pup > .68;
  const basis = c.basis, rug = c.zadel || c.vlek || basis, poot = c.poten || basis;
  const lang = v.poot || 1, kort = R.kort === 'tekkel' || R.kort === 'corgi';
  const pl = w * (kort ? .14 : .26) * lang, sw = Math.sin(fase) * w * .05;
  ctx.save(); ctx.translate(x, y);
  // schaduw
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 2 + (sprong||0), w*.42, w*.07, 0, 0, 7); ctx.fill();
  // achterpoten
  ctx.fillStyle = poot;
  for(const s of [-1, 1]){ const op = s * Math.sin(fase) * w*.04; ctx.fillRect(s*w*.17 - w*.07, -pl - w*.04 - op, w*.14, pl + w*.04 + op); }
  const by = -pl - w*.2;
  // kop (achter het lijf, hoger)
  const ky = by - w*.36;
  const oor = pupO ? (v.pupOor || v.oor) : v.oor, staand = ['groot','staand'].includes(oor);
  ctx.fillStyle = basis;
  if(staand){ for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(s*w*.06, ky - w*.08); ctx.lineTo(s*w*.2, ky - w*.32); ctx.lineTo(s*w*.21, ky - w*.02); ctx.fill(); } }
  ctx.beginPath(); ctx.ellipse(0, ky, w*.17, w*.15, 0, 0, 7); ctx.fill();
  if(!staand){ ctx.fillStyle = c.zadel || (R.kort==='aussie' ? c.vlek : shade(basis, -.12)); for(const s of [-1,1]){ ctx.beginPath(); ctx.ellipse(s*w*.17, ky + w*.04, w*.06, w*.13, s*.25, 0, 7); ctx.fill(); } }
  // halsband
  ctx.strokeStyle = o.band || '#d23b3b'; ctx.lineWidth = w*.045; ctx.beginPath(); ctx.ellipse(0, ky + w*.13, w*.13, w*.04, 0, 0, Math.PI); ctx.stroke();
  // lijf
  ctx.fillStyle = basis; ctx.beginPath(); ctx.ellipse(sw*.3, by, w*.3, w*.25, 0, 0, 7); ctx.fill();
  if(rug !== basis){ ctx.fillStyle = rug; ctx.beginPath(); ctx.ellipse(sw*.3, by - w*.1, w*.22, w*.14, 0, 0, 7); ctx.fill(); }
  if(c.patroon === 'merle'){ ctx.fillStyle = c.vlek; for(let i=0;i<5;i++){ ctx.beginPath(); ctx.arc(((i*37)%50-25)/100*w, by + ((i*23)%30-15)/100*w, w*.035, 0, 7); ctx.fill(); } }
  // staart
  const st = v.staart, kwis = Math.sin(fase*2) * .5;
  ctx.strokeStyle = c.staart || (st==='krul' ? basis : rug === basis ? basis : rug); ctx.lineCap = 'round';
  ctx.lineWidth = w * (st==='pluim' || st==='krul' ? .1 : st==='dun' ? .045 : .07);
  ctx.beginPath(); ctx.moveTo(sw*.3, by - w*.12);
  if(st === 'kort') ctx.lineTo(sw*.3 + kwis*w*.04, by - w*.2);
  else if(st === 'krul') ctx.quadraticCurveTo(w*.18, by - w*.45, kwis*w*.08, by - w*.3);
  else ctx.quadraticCurveTo(kwis*w*.25, by - w*.05, kwis*w*.18, by - w*.38);
  ctx.stroke();
  ctx.restore();
}
function startLoop(o, klaar){
  const M = miniOpen(`🦮 Uitlaten met ${esc(o.naam)}`), {ctx, cv} = M;
  fxReset();
  const park = o.route === 'park' || o.route === 'veld';
  const bgN = park ? 'bg_loop_park' : 'bg_loop_straat', bg = ART.has(bgN) ? laadArt(bgN) : null;
  // ijking van de foto: verdwijnpunt (vx, vy als deel van de foto), padbreedte per pixel onder de horizon, scheefte van het midden
  const IJK = park ? {vx:.5, vy:.52, k:.62, skew:0} : {vx:.535, vy:.475, k:.88, skew:-.19};
  const hondA = [1,2].map(i => achterNaam(o, i)).map(n => n ? laadArt(n, o.band) : null);
  const zitB = hondImg(o, 'zit');
  const LO = {}; for(const k of ['plas','tak','zak','fiets','duif','kat','blad','snoep','paal','boom','lamp','heg','bak','bal','bank','gras']) if(ART.has('lo_'+k)) LO[k] = laadArt('lo_'+k);
  const hondM = (o.pup > .68 ? .5 : .55) + .45*Math.cbrt(o.kg/34);   // breedte van de hond in meters
  const duur = clamp(o.min*2.2, 22, 70);
  const v0 = (o.pup > .68 ? 5.5 : 6.5) + o.trek*.35;                    // meter per seconde
  let t = 0, last = performance.now(), afstand = 0, einde = false;
  const h = {lane:0, x:0, y:0, vy:0, fase:0};
  let dingen = [], volgend = 1.4, decor = 0, snoep = 0, bots = 0, schud = 0, flits = 0, combo = 0, struikel = 0, ballen = 0;
  let stopT = 0, stopSoort = null, plas = false, poep = false, opgeruimd = false, wachtZak = 0;
  const moetPoepStart = o.poep;
  let blaas = clamp(o.blaas, 20, 100), moetPoep = o.poep, plasPlek = null, poepPlek = null, kat = null;
  // ---- besturing: vegen links/rechts, tik of veeg omhoog = springen
  let start = null;
  const springen = () => { if(h.y <= 0 && stopT <= 0){ h.vy = 4.6; h.y = .001; } };
  const opzij = d => { if(stopT > 0) return; h.lane = clamp(h.lane + d, -1, 1); };
  cv.onpointerdown = e => { start = {x:e.clientX, y:e.clientY, t:performance.now()}; };
  cv.onpointerup = e => {
    if(!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; start = null;
    if(Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) opzij(Math.sign(dx));
    else springen();
  };
  const toets = e => { if(e.key==='ArrowLeft') opzij(-1); if(e.key==='ArrowRight') opzij(1); if(e.key==='ArrowUp' || e.key===' ') springen(); };
  addEventListener('keydown', toets);
  const knop = $('#mKnop');
  const dichtbij = p => p && p.z < 9 && p.z > -1.5;
  const zetKnoppen = () => {
    let s = '';
    if(dichtbij(plasPlek) && !plas) s += `<button class="btn" data-k="plas">🚽 Plasstop!</button>`;
    if(dichtbij(poepPlek) && !poep) s += `<button class="btn alt" data-k="poep">💩 Poepstop!</button>`;
    if(wachtZak > 0) s += `<button class="btn" data-k="zak">🛍️ Opruimen!</button>`;
    if(kat && kat.z < 12 && !kat.ok && !kat.trek) s += `<button class="btn alt" data-k="kat">✋ Rustig!</button>`;
    if(knop.dataset.h !== s){ knop.innerHTML = s; knop.dataset.h = s; }
  };
  knop.onpointerdown = e => {
    e.stopPropagation();
    const b = e.target.closest('[data-k]'); if(!b) return;
    const k = b.dataset.k;
    if(k==='plas' && dichtbij(plasPlek)){ stopT = 1.6; stopSoort = 'plas'; plas = true; blaas = 0; h.lane = 1; miniMsg(`💦 ${esc(o.naam)} plast tegen de ${plasPlek.soort==='boom'?'boom':'paal'}. Goed zo!`); }
    if(k==='poep' && dichtbij(poepPlek)){ stopT = 99; stopSoort = 'poep'; poep = true; moetPoep = false; wachtZak = 3.4; h.lane = -1; miniMsg('💩 Op het gras. Nu opruimen!'); }
    if(k==='zak' && wachtZak > 0){ opgeruimd = true; wachtZak = 0; stopT = .5; miniMsg('🛍️ Netjes opgeruimd!'); }
    if(k==='kat' && kat){ kat.ok = true; snoep++; miniMsg(`${esc(o.naam)} kijkt naar jou in plaats van naar de kat. Snoepje!`); }
    zetKnoppen();
  };
  $('#mStop').onclick = () => eind(true);
  // ---- soorten (maten in meters; laag = je kunt eroverheen springen)
  const SOORT = [
    {id:'plas', w:1.0, hh:.12, laag:true},
    {id:'tak',  w:1.0, hh:.3,  laag:true},
    {id:'blad', w:.8,  hh:.3,  laag:true},
    {id:'zak',  w:.65, hh:.7},
    {id:'fiets',w:.7,  hh:1.1, alleenStraat:true},
    {id:'bak',  w:.65, hh:1.1, alleenStraat:true},
    {id:'duif', w:.35, hh:.35, duif:true},
    {id:'bank', w:1.1, hh:.9, alleenPark:true}
  ].filter(s => park ? !s.alleenStraat : !s.alleenPark);
  function eind(afgebroken){
    if(einde) return; einde = true; miniStop(); M.weg(); removeEventListener('keydown', toets);
    const res = {plas, poep, opgeruimd, snoep, bots, afstand:Math.round(afstand)};
    if(afgebroken && (o.oefen || !plas && !poep)) return klaar(res);
    // sterren: plassen gelukt, poep netjes opgeruimd, weinig gebotst, botjes gevonden
    let st = 0; if(plas) st++; if(!poep || opgeruimd) st++; if(bots <= 1 && snoep >= 5) st++; if(bots > 4) st = Math.max(0, st-1);
    res.sterren = st;
    const rec = +(localStorage.getItem('hond.looprecord') || 0); if(snoep > rec && !o.oefen) try{ localStorage.setItem('hond.looprecord', snoep); }catch(_){}
    eindScherm('🏁 Weer thuis!', st, [
      `${plas ? '✅' : '❌'} Geplast bij een ${park ? 'boom' : 'paal'}`,
      moetPoepStart ? `${poep ? (opgeruimd ? '✅ Poep opgeruimd' : '❌ Poep laten liggen!') : '❌ Niet gepoept'}` : '',
      `🦴 ${snoep} botjes${snoep > rec && !o.oefen ? ' · 🏆 record!' : rec ? ` · record ${rec}` : ''}`,
      `💥 ${bots} keer gebotst · 🏁 ${Math.round(afstand)} meter`
    ].filter(Boolean), () => klaar(res));
  }
  function plaats(z){ // vrije strook voor een nieuw ding
    const bezet = new Set(dingen.filter(d => Math.abs(d.z - z) < 4 && !d.zij).map(d => d.lane));
    const vrij = [-1,0,1].filter(l => !bezet.has(l));
    return vrij.length > 1 ? pick(vrij) : null;
  }
  function stap(now){
    const dt = Math.min(.05, (now-last)/1000); last = now; t += dt;
    if(stopT > 0){ stopT -= dt; }
    if(wachtZak > 0){ wachtZak -= dt; if(wachtZak <= 0){ stopT = 0; if(!opgeruimd) miniMsg('Oei, de poep is blijven liggen...', 1500); } }
    const v = stopT > 0 ? 0 : v0 * (1 + t/duur*.4);
    const dz = v*dt; afstand += dz;
    h.fase += dz * 4.2;
    h.x += (h.lane - h.x) * Math.min(1, dt*12);
    if(h.y > 0){ h.vy -= 13*dt; h.y += h.vy*dt; if(h.y <= 0){ h.y = 0; h.vy = 0; } }
    // nieuwe dingen
    volgend -= dz / v0;
    if(volgend <= 0 && t < duur - 2.5){
      const s = pick(SOORT), z = 42, l = plaats(z);
      if(l !== null){ dingen.push({...s, z, lane:l}); if(kans(.6)){ const l2 = plaats(z+3); if(l2 !== null){ const bal = park && kans(.2); dingen.push({id: bal ? 'bal' : 'snoep', w: bal ? .4 : .38, hh:.3, z:z+3, lane:l2, hoog: kans(.35) ? .9 : .25}); } } }
      volgend = rnd(.7, 1.4) / (1 + t/duur*.4);
    }
    decor -= dz;
    if(decor <= 0){
      const W2 = {boom:1.8, lamp:.45, heg:1.5, paal:.25}, H2 = {boom:3.6, lamp:4, heg:.9, paal:.8};
      const zet = (k, X) => dingen.push({id:k, zij:true, z:44 + rnd(0,2), X, w:W2[k], hh:H2[k]});
      if(park){ if(kans(.7)) zet(pick(['boom','boom','lamp']), -2.9); if(kans(.7)) zet(pick(['boom','boom','lamp']), 2.9); }
      else { if(kans(.6)) zet('heg', -2.5); if(kans(.7)) zet(pick(['boom','lamp','paal']), 2.7); }
      decor = rnd(2.5, 4.5);
    }
    blaas += dt * 2.2;
    if(!plas && !plasPlek && blaas > 40 && t > 3) plasPlek = {z:44, soort: park ? 'boom' : 'paal'};
    if(moetPoep && !poepPlek && t > duur*.45) poepPlek = {z:44};
    if(!kat && !park && o.jacht >= 2 && t > duur*.3 && kans(.004*o.jacht)) kat = {z:44, ok:false};
    for(const d of dingen){ d.z -= dz; if(d.duif && d.z < 7 && !d.weg){ d.weg = Math.abs(h.lane - d.lane) < .5 && kans(.5) ? 0 : 1; } if(d.weg === 1) d.vlieg = (d.vlieg||0) + dt; }
    if(plasPlek){ plasPlek.z -= dz; if(plasPlek.z < -2){ plasPlek = null; if(!plas) miniMsg(`${park?'Boom':'Paal'} gemist! Er komt er nog een.`, 1200); } }
    if(poepPlek){ poepPlek.z -= dz; if(poepPlek.z < -2) poepPlek = null; }
    if(kat){ kat.z -= dz; if(kat.z < 1.5 && !kat.ok && !kat.trek){ kat.trek = true; schud = .6; bots++; h.lane = -1; miniMsg(o.jacht >= 4 ? `${esc(o.naam)} sleurt je bijna mee achter de kat aan!` : `${esc(o.naam)} trekt aan de lijn naar de kat.`, 1500); } if(kat.z < -2) kat = null; }
    // botsen
    for(const d of dingen){
      if(d.raak || d.zij || d.vlieg) continue;
      if(d.z < .45 && d.z > -.35 && Math.abs(h.x - d.lane) < .55){
        if(d.id === 'snoep' || d.id === 'bal'){ if(Math.abs(h.y + .25 - d.hoog) < .55){ d.raak = true; combo++; const n = d.id==='bal' ? 3 : combo >= 5 ? 2 : 1; snoep += n; if(d.id==='bal') ballen++; flits = .15; SFX.speel('bot'); const pp = proj(h.x, 0, .9); pop(pp.x, pp.y, d.id==='bal' ? '+3 Bal!' : n > 1 ? `+2 combo x${combo}` : '+1', d.id==='bal' ? '#ff8f8f' : '#ffe066'); if(combo % 5 === 0) sterretjes(pp.x, pp.y); } continue; }
        if(d.laag && h.y > d.hh*.8){ if(!d.over){ d.over = true; const pp = proj(h.x, 0, 1); pop(pp.x, pp.y, 'Hop!', '#fff'); } continue; }
        d.raak = true; bots++; schud = .35; combo = 0; struikel = .45; SFX.speel('bonk'); tril(70);
        if(d.id==='plas') miniMsg('Plons! Natte poten.', 900);
        else if(d.id==='duif') miniMsg('Fladder! De duif vliegt weg.', 900);
        else if(!d.laag) miniMsg('Au! Opzij gaan, de volgende keer.', 900);
      }
    }
    dingen = dingen.filter(d => d.z > -3 && !(d.raak && (d.id==='snoep' || d.id==='bal')));
    if(struikel > 0) struikel -= dt;
    if(schud > 0) schud -= dt; if(flits > 0) flits -= dt;
    zetKnoppen();
    teken();
    $('#mScore').innerHTML = `<span class="pil">🦴 ${snoep}</span><span class="pil">${Math.round(afstand)} m</span>`;
    if(t >= duur && stopT <= 0) return eind(false);
    MINI.raf = requestAnimationFrame(stap);
  }
  // ---- tekenen
  let P;
  function proj(X, z, y=0){ const s = P.D/(z + P.D), gy = P.hy + (P.fy - P.hy)*s; return {x: P.cx + P.skew*(gy - P.hy) + X*P.ppm*s, y: gy - y*P.ppm*s, s}; }
  function beeld(b, X, z, w, y=0, emo){
    const p = proj(X, z, y), pw = w*P.ppm*p.s;
    if(b && b.ok){ tekenBeeld(ctx, b, p.x, p.y, pw); return; }
    if(emo){ ctx.font = `${Math.round(pw)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(emo, p.x, p.y); ctx.textAlign = 'left'; }
  }
  function tekenDing(d0){ let d = d0;
    const b = LO[d.id], X = d.zij ? d.X : d.lane;
    const FW = {bal:.4, plas:1, tak:1, zak:.6, fiets:.55, duif:.35, kat:.45, blad:.75, snoep:.4, paal:.22, boom:1.7, lamp:.5, heg:1.5, bak:.6, bank:1.3, gras:1.6};
    if(b && b.ok && FW[d.id]) d = {...d, w: FW[d.id]};
    if(b && b.ok){ const p = proj(X, d.z, d.id==='snoep' || d.id==='bal' ? d.hoog + Math.sin(t*5 + d.z)*.05 : d.vlieg ? d.vlieg*3 : 0); tekenBeeld(ctx, b, p.x + (d.vlieg ? d.vlieg*80 : 0), p.y, d.w*P.ppm*p.s); return; }
    const p = proj(X, d.z), s = P.ppm*p.s, w = d.w*s;
    switch(d.id){
      case 'plas': ctx.fillStyle = 'rgba(110,150,190,.75)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, w/2, w*.12, 0, 0, 7); ctx.fill(); break;
      case 'tak': ctx.fillStyle = '#6b4a2b'; ctx.save(); ctx.translate(p.x, p.y - w*.06); ctx.rotate(-.06); ctx.fillRect(-w/2, -w*.05, w, w*.1); ctx.fillRect(w*.1, -w*.16, w*.25, w*.05); ctx.restore(); break;
      case 'zak': ctx.fillStyle = '#1d1d1f'; ctx.beginPath(); ctx.ellipse(p.x, p.y - w*.5, w*.5, w*.55, 0, 0, 7); ctx.fill(); ctx.fillRect(p.x - w*.08, p.y - w*1.15, w*.16, w*.18); break;
      case 'heg': ctx.fillStyle = '#3f6e2e'; ctx.fillRect(p.x - w/2, p.y - d.hh*s, w, d.hh*s); break;
      case 'paal': ctx.fillStyle = '#7a7f86'; ctx.fillRect(p.x - w/2, p.y - d.hh*s, w, d.hh*s); ctx.fillStyle = '#d23b3b'; ctx.fillRect(p.x - w/2, p.y - d.hh*s*.8, w, d.hh*s*.12); break;
      case 'lamp': ctx.fillStyle = '#2f3338'; ctx.fillRect(p.x - w*.12, p.y - d.hh*s, w*.24, d.hh*s); ctx.fillRect(p.x - w*.5, p.y - d.hh*s, w, w*.25); break;
      case 'bank': ctx.fillStyle = '#8a5a32'; ctx.fillRect(p.x - w/2, p.y - d.hh*s*.55, w, d.hh*s*.12); ctx.fillRect(p.x - w/2, p.y - d.hh*s, w, d.hh*s*.25); ctx.fillStyle = '#333'; ctx.fillRect(p.x - w*.45, p.y - d.hh*s*.5, w*.06, d.hh*s*.5); ctx.fillRect(p.x + w*.39, p.y - d.hh*s*.5, w*.06, d.hh*s*.5); break;
      case 'snoep': beeld(null, X, d.z, d.w, d.hoog, '🦴'); break;
      case 'bal': beeld(null, X, d.z, d.w, d.hoog, '🔴'); break;
      default: beeld(null, X, d.z, d.w, d.vlieg ? d.vlieg*3 : 0, {fiets:'🚲', bak:'🗑️', duif:'🐦', blad:'🍂', boom:'🌳', kat:'🐈'}[d.id] || '❓');
    }
  }
  // ---- bewegende omgeving: de foto als 'gang' (grond + twee wanden), herhaald in de diepte.
  // Elke pixel wordt opnieuw geprojecteerd met de afgelegde afstand, zodat stoep, heggen, huizen en bomen echt langs je heen schuiven.
  const GANG = park ? {wl:2.25, wr:2.25, Lg:1.4, Lw:14, Zf:34, Hw:0, geenWand:true} : {wl:1.95, wr:3.4, Lg:1.25, Lw:14, Zf:30, Hw:4.5};
  function tekenGang(W, H){
    const {cx, hy, fy, D, ppm, skew, x0, y0, sc, bw, bh} = P, img = bg.el, F = fy - hy;
    const S = z => D/(z + D), Z = s => D/s - D, den = X => skew*F + X*ppm;
    const {wl, wr, Lg, Lw, Zf, Hw} = GANG, CF = .15;   // CF: deel van de herhaling waarin we zacht overvloeien (geen naad)
    // banden in de foto waaruit we 'knippen': dichtbij, scherp en binnen de foto
    const zOnder = Z((y0 + bh - 2 - hy)/F), zg1 = Math.max(zOnder + .15, -.6);
    const zL = Z((x0 + 4 - cx)/den(-wl)), zR = Z((x0 + bw - 4 - cx)/den(wr));
    const zw = [Math.max(zL, zg1) + .3, Math.max(zR, zg1) + .3];
    const fade = z => clamp((Zf - z)/8, 0, 1);
    // wanden, kolom voor kolom (tot Hw meter hoog; daarboven blijft de lucht van de foto staan)
    const st = 2;
    const kolom = (x, s, z, d, zs, a) => {
      const ss = S(zs), r = ss/s, gy = hy + F*s, gys = hy + F*ss, xs = cx + ss*d, sw = st*r/sc;
      a *= clamp((r - .3)/.25, 0, 1);   // te sterk vergroot wordt vaag: dan blijft de foto staan
      // van onder naar boven in plakjes; bovenaan zacht uitlopend in de (stilstaande) foto
      const plak = (h0, h1, al) => {
        let top = Math.max(0, gy - h1*ppm*s), bot = gy - h0*ppm*s; if(bot <= top) return;
        let tops = gys - (gy - top)*r; const bots = gys - (gy - bot)*r;
        if(bots <= y0) return; if(tops < y0){ tops = y0; top = gy - (gys - y0)/r; }
        ctx.globalAlpha = al;
        ctx.drawImage(img, (xs - x0)/sc - sw/2, (tops - y0)/sc, sw, (bots - tops)/sc + .5, x, top, st + .8, bot - top + .5);
      };
      plak(0, Hw, a); plak(Hw, Hw + .6, a*.7); plak(Hw + .6, Hw + 1.2, a*.4); plak(Hw + 1.2, Hw + 1.8, a*.15);
    };
    if(!GANG.geenWand) [[-wl, 0], [wr, 1]].forEach(([X, i]) => {
      const d = den(X), a0 = zw[i];
      for(let x = i ? Math.floor(cx) : 0; i ? x < W : x < cx; x += st){
        const s = (x + st/2 - cx)/d; if(s <= 0) continue;
        const z = Z(s); if(z > Zf || z < -2.8) continue;
        const u = (((z + afstand - a0) % Lw) + Lw) % Lw, zs = a0 + u, f = fade(z);
        kolom(x, s, z, d, zs, f);
        if(u < Lw*CF) kolom(x, s, z, d, zs + Lw, f*(1 - u/(Lw*CF)));
      }
    });
    // grond, rij voor rij
    const rh = 1;
    const rij = (y, s, zs, a) => {
      const ss = S(zs), r = ss/s, gys = hy + F*ss;
      // niet buiten de foto knippen (dat geeft kartelranden): rand van de foto omrekenen naar meters
      const Xmax = Math.min(wr, ((x0 + bw - 1 - cx)/ss - skew*F)/ppm), Xmin = Math.max(-wl, ((x0 + 1 - cx)/ss - skew*F)/ppm);
      const xl = cx + s*den(Xmin), xr = cx + s*den(Xmax), xls = cx + ss*den(Xmin), xrs = cx + ss*den(Xmax), sh = Math.max(.6, rh*r*r/sc);
      ctx.globalAlpha = a;
      ctx.drawImage(img, (xls - x0)/sc, (gys - y0)/sc - sh/2, (xrs - xls)/sc, sh, xl, y, xr - xl, rh + .4);
    };
    for(let y = Math.ceil(hy + 2); y < H; y += rh){
      const s = (y + rh/2 - hy)/F, z = Z(s); if(z > Zf) continue;
      const u = (((z + afstand - zg1) % Lg) + Lg) % Lg, zs = zg1 + u, f = fade(z);
      rij(y, s, zs, f);
      if(u < Lg*CF) rij(y, s, zs + Lg, f*(1 - u/(Lg*CF)));
    }
    ctx.globalAlpha = 1;
  }
  function teken(){
    const W = M.W(), H = M.H();
    ctx.save(); if(schud > 0) ctx.translate(rnd(-3,3), 0);
    // achtergrond
    if(bg && bg.ok){
      const sc = Math.max(W/bg.w, H/bg.h), bw = bg.w*sc, bh = bg.h*sc;
      const x0 = clamp(W/2 - IJK.vx*bw, W - bw, 0), y0 = clamp(H*.47 - IJK.vy*bh, H - bh, 0);
      const hy = y0 + IJK.vy*bh, fy = hy + .74*(H - hy);
      P = {cx: x0 + IJK.vx*bw, hy, fy, D: 3.2, ppm: IJK.k*(fy - hy)/1.75, skew: IJK.skew, foto: true, x0, y0, sc, bw, bh};
      ctx.drawImage(bg.el, x0, y0, bw, bh);
      tekenGang(W, H);
    } else {
      P = {cx: W/2, hy: H*.40, fy: H*.86, D: 3.2, ppm: Math.min(W*.3, H*.16), skew: 0};
      const lg = ctx.createLinearGradient(0, 0, 0, P.hy); lg.addColorStop(0, '#9cc8ec'); lg.addColorStop(1, '#e3eef4');
      ctx.fillStyle = lg; ctx.fillRect(-5, 0, W+10, P.hy);
      ctx.fillStyle = park ? '#6fa24a' : '#7cab52'; ctx.fillRect(-5, P.hy, W+10, H);
      if(!park){ // huizen links in de verte
        ctx.fillStyle = '#9a4f3a'; ctx.beginPath(); ctx.moveTo(-5, P.hy - H*.25); ctx.lineTo(P.cx - 8, P.hy - 6); ctx.lineTo(P.cx - 8, P.hy); ctx.lineTo(-5, P.hy + H*.1); ctx.fill();
        ctx.fillStyle = '#6a6f75'; ctx.beginPath(); ctx.moveTo(P.cx + 8, P.hy); ctx.lineTo(W+5, P.hy + H*.08); ctx.lineTo(W+5, P.hy + H*.2); ctx.fill();
      } else { ctx.fillStyle = '#4f7f3a'; ctx.fillRect(-5, P.hy - 16, W+10, 16); }
      const a = proj(-1.75, 60), b = proj(1.75, 60), c = proj(1.75, -3.1), d = proj(-1.75, -3.1);
      ctx.fillStyle = park ? '#d8c9a8' : '#b9a089'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
    }
    // tegelnaden / sporen: geven vaart
    ctx.strokeStyle = park ? 'rgba(90,70,40,.1)' : P.foto ? 'rgba(50,30,25,.12)' : 'rgba(60,40,30,.16)'; ctx.lineWidth = 1.5;
    const ns = park ? 2.2 : 1.2;
    if(!P.foto) for(let z = ns - (afstand % ns) - 3; z < 40; z += ns){ if(z < -3) continue; const l = proj(-1.6, z), r = proj(1.6, z); ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke(); }
    // plekken
    const ver = [...dingen.filter(d => d.z > .2)].sort((a,b) => b.z - a.z);
    const dicht = dingen.filter(d => d.z <= .2).sort((a,b) => b.z - a.z);
    if(poepPlek){ const a = proj(-2.4, poepPlek.z + 3), b = proj(-1.2, poepPlek.z + 3), c = proj(-1.2, poepPlek.z - 1), d = proj(-2.4, poepPlek.z - 1);
      if(LO.gras && LO.gras.ok) beeld(LO.gras, -1.8, poepPlek.z, 1.6); else { ctx.fillStyle = '#5f9a3a'; ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.fill(); }
      if(!poep){ const p = proj(-1.8, poepPlek.z, 1.3); ctx.font = `${Math.round(28*Math.min(1.6, p.s*2))}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('💩', p.x, p.y); ctx.textAlign = 'left'; } }
    for(const d of ver){ ctx.globalAlpha = clamp((46 - d.z)/9, 0, 1); tekenDing(d); } ctx.globalAlpha = 1;
    if(plasPlek){ const X = 1.85, z = plasPlek.z;
      if(plasPlek.soort==='boom') { if(LO.boom && LO.boom.ok) beeld(LO.boom, X, z, 1.8); else tekenDing({id:'boom', zij:true, X, z, w:1.8, hh:3.6}); }
      else { if(LO.paal && LO.paal.ok) beeld(LO.paal, X, z, .3); else tekenDing({id:'paal', zij:true, X, z, w:.3, hh:.9}); }
      if(!plas){ const p = proj(X, z, plasPlek.soort==='boom' ? 3.9 : 1.3); ctx.font = `${Math.round(28*Math.min(1.6, p.s*2))}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('🚽', p.x, p.y); ctx.textAlign = 'left'; } }
    if(kat){ const p = proj(-2.1, kat.z); if(LO.kat && LO.kat.ok) beeld(LO.kat, -2.1, kat.z, .55); else beeld(null, -2.1, kat.z, .6, 0, '🐈'); }
    // hond
    const hp = proj(h.x, 0), hw = hondM*P.ppm*hp.s;
    const lift = h.y*P.ppm*hp.s, bob = stopT>0 || h.y>0 ? 0 : Math.abs(Math.sin(h.fase))*hw*.03;
    let nek;
    if(stopT > 0 && stopSoort === 'poep' && zitB && zitB.ok){ tekenBeeld(ctx, zitB, hp.x, hp.y, hw*1.2); nek = {x:hp.x, y:hp.y - hw*.9}; }
    else {
      const b = hondA[(Math.floor(h.fase/Math.PI) % 2 + 2) % 2] || hondA[0];
      if(b && b.ok){ ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(hp.x, hp.y, hw*.4, hw*.07, 0, 0, 7); ctx.fill(); const bw = hw*.72;
        const kantel = (h.lane - h.x)*.35 + (struikel > 0 ? Math.sin(struikel*30)*.12 : 0);
        ctx.save(); ctx.translate(hp.x, hp.y - lift - bob); ctx.rotate(kantel); tekenBeeld(ctx, b, 0, 0, bw); ctx.restore(); nek = {x:hp.x, y:hp.y - lift - b.h/b.w*bw*.8}; }
      else { tekenAchter(ctx, o, hp.x, hp.y - lift - bob, hw, h.fase, lift); nek = {x:hp.x, y:hp.y - lift - hw*.9}; }
    }
    if(stopT > 0 && stopSoort === 'plas'){ ctx.fillStyle = 'rgba(230,200,60,.6)'; ctx.beginPath(); ctx.ellipse(hp.x + hw*.25, hp.y + 4, hw*.25*(1.8 - stopT), hw*.06, 0, 0, 7); ctx.fill(); }
    if(wachtZak > 0 && !opgeruimd){ ctx.font = `${Math.round(hw*.25)}px system-ui`; ctx.fillText('💩', hp.x - hw*.45, hp.y); }
    for(const d of dicht) tekenDing(d);
    // riem naar jou
    ctx.strokeStyle = o.band || '#d23b3b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W*.55, H + 10); ctx.quadraticCurveTo(W*.55 + (nek.x - W*.55)*.3, (H + nek.y)/2 + 30, nek.x, nek.y); ctx.stroke();
    ctx.restore();
    if(flits > 0){ ctx.fillStyle = `rgba(255,240,150,${flits})`; ctx.fillRect(0, 0, W, H); }
    tekenFX(ctx, 1/60);
    // blaasmeter + voortgang
    ctx.fillStyle = 'rgba(0,0,0,.4)'; roundRect(ctx, 12, 64, 150, 24, 12); ctx.fill();
    ctx.fillStyle = blaas>85?'#e0533e':'#f2c230'; roundRect(ctx, 40, 70, 114*clamp(blaas,0,100)/100 + .1, 12, 6); ctx.fill();
    ctx.font = '15px system-ui'; ctx.fillText('🚽', 17, 82);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; roundRect(ctx, W-112, 64, 100, 24, 12); ctx.fill();
    ctx.fillStyle = '#9be07a'; roundRect(ctx, W-106, 70, 88*clamp(t/duur,0,1) + .1, 12, 6); ctx.fill();
    ctx.font = '15px system-ui'; ctx.fillText('🏠', W-30, 82);
    if(combo >= 3){ ctx.fillStyle = '#ffe066'; ctx.font = '900 18px Nunito, system-ui'; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 4; ctx.strokeText(`🦴 combo x${combo}`, W/2, 112); ctx.fillText(`🦴 combo x${combo}`, W/2, 112); ctx.textAlign = 'left'; }
    if(t < 4.5) uitlegKaart(ctx, W, H*.18, ['Veeg opzij om te ontwijken.', 'Tik om te springen.', 'Pak botjes!', `Stop bij een ${park ? 'boom' : 'paal'} om te plassen.`]);
  }
  MINI.raf = requestAnimationFrame(n => { last = n; stap(n); });
}

// ===== GOOISPEL (doelgooien in het park) =====
// Elke worp heeft een doel (vlag met ring). Gooi zo dicht mogelijk bij het doel.
// Volwassen hond: tik op het goede moment, dan springt hij en vangt hij in de lucht.
function startGooi(o, klaar){
  const M = miniOpen(`🥏 Gooien met ${esc(o.naam)}`), {ctx, cv} = M;
  fxReset();
  const imgStaan = hondImg(o, 'staan'), imgZit = hondImg(o, 'zit'), imgRen = hondImg(o, 'ren'), imgSpring = hondImg(o, 'spring');
  const ding = o.volw ? '🥏' : '🧸';
  const dingB = ART.has(o.volw?'i_frisbee':'i_touw') ? laadArt(o.volw?'i_frisbee':'i_touw', o.band) : null;
  const bgP = ART.has('bg_park') ? laadArt('bg_park') : null;
  const HW = (o.volw ? 150 : 115) * (.75 + .35*Math.cbrt((o.kg||20)/34));
  const MAX = 8, PM = 40;   // pixels per meter
  let worpen = 0, gevangen = 0, terug = 0, punten = 0, lucht = 0, raak = 0;
  let fase = 'mik';
  let doelFlits = 0, landX = null, slow = 1, wind = 0, aim = null, p = null, hond = {}, last = performance.now(), t = 0, cam = 0, zm = 1, doelX = 0, spring = null;
  const scr = (x, y) => ({x: (x - cam)*zm, y: grondY() + (y - grondY())*zm});
  const snel = (230 + o.snel*50) * (o.volw ? 1 : .8);
  const kanSpringen = o.volw;
  const record = +(localStorage.getItem('hond.gooirecord.' + o.ras) || 0);
  const grondY = () => M.H()*.8;
  const startX = 60, werpX = startX + 105;   // hond zit links, jij gooit vanaf werpX
  const knop = $('#mKnop');
  function nieuweWorp(){
    fase = 'mik'; p = null; aim = null; spring = null;
    wind = worpen < 2 ? 0 : Math.round(rnd(-3, 3));
    doelX = startX + PM * Math.round(rnd(7, worpen < 3 ? 14 : 22));
    hond = {x:startX-10, vx:0, y:0, vy:0, sprong:false, heeft:false, dwaal:0, zit:true}; landX = null; slow = 1;
    knop.innerHTML = '';
  }
  nieuweWorp();
  const punt = e => { const r = cv.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };
  cv.onpointerdown = e => {
    if(fase === 'mik'){ aim = {a:punt(e), b:punt(e)}; cv.setPointerCapture(e.pointerId); return; }
    // tikken tijdens de vlucht = springen
    if(fase === 'vlucht' && kanSpringen && !hond.sprong && !hond.heeft && hond.y === 0){
      hond.sprong = true; SFX.speel('klik');
      const kopY0 = grondY() - HW*.5, hoog = clamp(kopY0 - p.y, 40, 260);
      hond.vy = -Math.sqrt(2*1500*hoog) * (spring ? 1 : .8);
      if(!spring) miniMsg('Te vroeg of te laat gesprongen!', 800);
    }
  };
  cv.onpointermove = e => { if(aim) aim.b = punt(e); };
  cv.onpointerup = e => {
    if(!aim || fase!=='mik') return;
    const dx = aim.a.x - aim.b.x, dy = aim.a.y - aim.b.y, kracht = Math.hypot(dx,dy);
    aim = null;
    if(kracht < 20){ miniMsg('Sleep naar achteren en laat los om te gooien!', 1400); return; }
    const k = Math.min(kracht, 220) * 4.2, ang = Math.atan2(dy, dx);
    p = {x:werpX, y:grondY()-80, vx:Math.max(60, Math.cos(ang)*k), vy:Math.sin(ang)*k, rot:0, land:false, t:0};
    fase = 'vlucht'; worpen++; SFX.speel('woosh'); landX = landingsX(); p.gescoord = false;
    const reactie = o.koppig >= 5 && kans(.25) ? 1.1 : .3;
    hond.wacht = reactie; hond.zit = false;
    if(reactie > 1) miniMsg(`${esc(o.naam)} kijkt even de andere kant op...`, 1100);
  };
  $('#mStop').onclick = () => eind(true);
  function eind(afgebroken){
    miniStop(); M.weg();
    const res = {worpen, gevangen, terug, punten, lucht, raak, record: punten > record && !o.oefen ? punten : 0};
    res.sterren = punten >= 32 ? 3 : punten >= 20 ? 2 : punten >= 8 ? 1 : 0;
    if(res.record) try{ localStorage.setItem('hond.gooirecord.' + o.ras, punten); }catch(_){}
    if(afgebroken && worpen === 0) return klaar(res);
    eindScherm('🥏 Klaar met gooien!', res.sterren, [
      `⭐ <b>${punten}</b> punten${res.record ? ' · 🏆 nieuw record!' : record ? ` · record ${record}` : ''}`,
      `🎯 ${raak} keer dichtbij het doel`, `🐶 ${gevangen} keer gepakt${kanSpringen ? `, ${lucht} keer in de lucht` : ''}`, `🔁 ${terug} keer teruggebracht`
    ], () => klaar(res));
  }
  function landingsX(){
    let x = p.x, y = p.y, vx = p.vx, vy = p.vy;
    for(let i=0;i<600;i++){ vx += wind*14*.016; vy += 900*.016; if(o.volw && vy>0) vy -= 260*.016; x += vx*.016; y += vy*.016; if(y >= grondY()-10) break; }
    return x;
  }
  function scoor(x, y, tekst){
    const m = Math.abs(x - doelX) / PM;
    const pt = m <= 1.2 ? 3 : m <= 2.5 ? 2 : m <= 4.5 ? 1 : 0;
    const s = scr(x, y); doelFlits = pt ? 1 : 0;
    if(pt){ punten += pt; raak++; pop(s.x, s.y - 40, `+${pt} ${pt===3?'Precies!':pt===2?'Dichtbij!':'Raak'}`, pt===3?'#ffe066':'#fff'); SFX.speel('pling'); if(pt===3) sterretjes(s.x, grondY()); }
    else pop(s.x, s.y - 40, `${Math.round(m)} m naast het doel`, '#ddd');
    if(tekst) setTimeout(() => pop(s.x, s.y - 80, tekst, '#ffb3d1'), 250);
  }
  function stap(now){
    const echt = Math.min(.04, (now-last)/1000); last = now;
    const W = M.W(), H = M.H(), gy = grondY();
    slow += ((spring && !hond.sprong ? .38 : 1) - slow) * Math.min(1, echt*10);   // vertraagd beeld zolang je mag tikken
    const dt = echt*slow; t += dt;
    spring = null;
    if(fase==='vlucht'){
      if(p && !p.land){
        p.t += dt; p.vx += wind*14*dt; p.vy += 900*dt; if(o.volw && p.vy > 0) p.vy -= 260*dt;
        p.x += p.vx*dt; p.y += p.vy*dt; p.rot += dt*10;
        if(p.y >= gy-10){ p.y = gy-10; p.land = true; p.vx = 0; const s = scr(p.x, gy); stof(s.x, gy, 8, '#b9a57a'); SFX.speel('klik'); if(!p.gescoord){ p.gescoord = true; scoor(p.x, gy - 20); } }
      }
      if(hond.wacht > 0) hond.wacht -= dt;
      else if(!hond.heeft){
        const doel = (p.land ? p.x : landX) - HW*.42;
        const d = doel - hond.x;
        hond.vx = Math.sign(d) * Math.min(Math.abs(d)*4, snel);
        hond.x += hond.vx*dt;
        if(Math.abs(hond.vx) > 120 && kans(dt*12)) stof(scr(hond.x, gy).x, gy, 1, '#9fb86f');
      }
      // springkans: het ding komt omlaag, vlak bij de kop
      const kopX = hond.x + HW*.42;
      if(kanSpringen && !p.land && !hond.heeft && p.vy > 0 && Math.abs(p.x - kopX) < 150 && p.y > gy - HW*.5 - 260 && p.y < gy - HW*.5 - 25) spring = {x:p.x, y:p.y};
      if(hond.sprong){ hond.vy += 1500*dt; hond.y += hond.vy*dt; if(hond.y >= 0){ hond.y = 0; hond.vy = 0; hond.sprong = false; } }
      // vangen
      const kopY = gy + hond.y - HW*.5;
      const mag = p.t > .45 && p.x > startX + 90;
      if(!hond.heeft && mag && (p.land ? Math.abs(p.x - kopX) < 40 : Math.abs(p.x - kopX) < (hond.sprong ? 75 : 50) && Math.abs(p.y - kopY) < (hond.sprong ? 85 : 60))){
        hond.heeft = true; gevangen++; SFX.speel('hap'); tril(40);
        const inLucht = !p.land && hond.y < -20;
        if(inLucht){ lucht++; punten += 2; const s = scr(p.x, p.y); sterretjes(s.x, s.y); }
        if(!p.gescoord){ p.gescoord = true; scoor(landX, gy - 20); }
        const s2 = scr(p.x, p.y); if(inLucht || !p.land) setTimeout(() => pop(s2.x, s2.y - 60, inLucht ? '+2 In de lucht! 🤩' : 'Gevangen!', '#ffb3d1'), 300);
        fase = 'terug';
        const brengt = kans(clamp(o.apport/5 + .05 - (o.koppig>=5 ? .35 : 0), .1, 1));
        hond.brengt = brengt; hond.dwaal = brengt ? 0 : 2.4;
        if(!brengt) setTimeout(()=>miniMsg(`${esc(o.naam)} rent er trots mee rondjes. Niet terugbrengen!`, 1600), 700);
      }
    } else if(fase==='terug'){
      if(hond.y < 0){ hond.vy += 1500*dt; hond.y = Math.min(0, hond.y + hond.vy*dt); }
      if(hond.dwaal > 0){ hond.dwaal -= dt; hond.x += Math.sin(t*3)*snel*dt*1.2; }
      else {
        const d = (startX-10) - hond.x;
        hond.vx = Math.sign(d) * Math.min(Math.abs(d)*4, snel*.8); hond.x += hond.vx*dt;
        if(Math.abs(d) < 8){
          if(hond.brengt){ terug++; punten += 1; const s = scr(hond.x + 40, gy - HW*.8); pop(s.x, s.y, '+1 Teruggebracht', '#fff'); SFX.speel('blaf'); }
          else miniMsg('Uiteindelijk laat hij hem toch vallen. Pff.', 1100);
          fase = 'wacht'; hond.wachtT = 1.1;
        }
      }
      p.x = hond.x + (hond.vx < -5 ? -1 : 1)*HW*.42; p.y = gy + hond.y - HW*.35; p.land = true;
    } else if(fase==='wacht'){
      hond.wachtT -= dt; hond.zit = true;
      if(hond.wachtT <= 0){ if(worpen >= MAX) return eind(false); nieuweWorp(); }
    }
    // camera: volgt ding en hond (bij het mikken staat hij stil; een pijl wijst naar het doel)
    // camera: houd alles wat telt in beeld (hond, ding, doel), zacht in- en uitzoomen
    let lo, hi;
    if(fase==='mik'){ lo = startX - 95; hi = doelX + 90; }
    else if(fase==='vlucht'){ lo = Math.min(hond.x - HW*.6, p.x - 60); hi = Math.max(p.x + 90, hond.x + HW*.7, p.land ? 0 : Math.min(landX, p.x + 500) + 60); }
    else { lo = Math.min(hond.x - HW*.7, startX - 60); hi = Math.max(hond.x + HW*.8, werpX + 60); }
    const doelZm = clamp((W - 24)/Math.max(1, hi - lo), .45, 1);
    zm += (doelZm - zm) * Math.min(1, echt*2.2);
    const doelCam = (lo + hi)/2 - W/zm/2;
    cam += (doelCam - cam) * Math.min(1, echt*3.2);
    if(doelFlits > 0) doelFlits -= echt*1.5;
    teken(W, H, gy, dt);
    $('#mScore').innerHTML = `<span class="pil">🎯 ${worpen}/${MAX}</span><span class="pil">⭐ ${punten}</span>${record?`<span class="pil">🏆 ${record}</span>`:''}`;
    MINI.raf = requestAnimationFrame(stap);
  }
  function teken(W, H, gy, dt){
    if(bgP && bgP.ok){
      const lg = ctx.createLinearGradient(0, gy, 0, H); lg.addColorStop(0, '#6f9a3e'); lg.addColorStop(1, '#4f7a2c');
      ctx.fillStyle = lg; ctx.fillRect(0,0,W,H);
      // horizon van de foto (62% hoogte) op 52% van het scherm, en de foto loopt door tot onderaan
      const hor = H*.52, Hd = Math.max((H - hor)/.38, hor/.62) * 1.02, Wd = Hd * bgP.w / bgP.h, y0 = hor - .62*Hd, off = ((cam*zm*.35) % (Wd*2) + Wd*2) % (Wd*2);
      for(let i=0; i*Wd - off < W; i++){
        const x = i*Wd - off; if(x + Wd < 0) continue;
        ctx.save(); if(i%2===1){ ctx.translate(x + Wd, y0); ctx.scale(-1, 1); ctx.drawImage(bgP.el, 0, 0, Wd, Hd); } else ctx.drawImage(bgP.el, x, y0, Wd, Hd); ctx.restore();
      }
      const sch = ctx.createLinearGradient(0, gy - 40, 0, H); sch.addColorStop(0, 'rgba(40,70,20,0)'); sch.addColorStop(1, 'rgba(40,70,20,.25)'); ctx.fillStyle = sch; ctx.fillRect(0, gy - 40, W, H);
    } else {
      const lg = ctx.createLinearGradient(0,0,0,gy); lg.addColorStop(0,'#86bfe9'); lg.addColorStop(1,'#e3f0f6');
      ctx.fillStyle = lg; ctx.fillRect(0,0,W,H);
      ctx.fillStyle = '#7fb257'; ctx.fillRect(0, gy, W, H-gy);
    }
    ctx.save(); ctx.translate(0, gy*(1-zm)); ctx.scale(zm, zm); ctx.translate(-cam, 0);
    // meters op de grond
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '800 13px Nunito, system-ui'; ctx.textAlign = 'center';
    for(let m=5; m<40; m+=5){ const x = startX + m*PM; ctx.fillRect(x-1, gy+4, 2, 10); ctx.fillText(m+' m', x, gy+30); }
    // doel: ringen + vlag
    const ring = (r, kl) => { ctx.strokeStyle = kl; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(doelX, gy+2, r*PM, r*PM*.16, 0, 0, 7); ctx.stroke(); };
    if(doelFlits > 0){ ctx.fillStyle = `rgba(255,224,102,${doelFlits*.45})`; ctx.beginPath(); ctx.ellipse(doelX, gy+2, 2.5*PM*(1.4 - doelFlits*.4), 2.5*PM*.16*(1.4 - doelFlits*.4), 0, 0, 7); ctx.fill(); }
    ring(4.5, 'rgba(255,255,255,.35)'); ring(2.5, 'rgba(255,255,255,.65)'); ring(1.2, '#ffd34d');
    if(landX && fase !== 'mik' && p && !p.land && !kanSpringen){ ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.setLineDash([6,6]); ctx.beginPath(); ctx.ellipse(landX, gy+2, 18, 4, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = '#5b4a3a'; ctx.fillRect(doelX-2, gy-90, 4, 92);
    const wap = Math.sin(t*6)*4 + wind*3;
    ctx.fillStyle = '#e0703a'; ctx.beginPath(); ctx.moveTo(doelX+2, gy-90); ctx.quadraticCurveTo(doelX+22, gy-86+wap*.3, doelX+40 + wap, gy-78); ctx.lineTo(doelX+2, gy-64); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 15px Nunito, system-ui'; ctx.fillText(`${Math.round((doelX-startX)/PM)} m`, doelX, gy-98);
    ctx.textAlign = 'left';
    // werpplek
    const pul = 1 + Math.sin(t*4)*.08;
    if(fase === 'mik'){ ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(werpX, gy-80, 34*pul, 0, 7); ctx.fill(); }
    // hond
    const loopt = Math.abs(hond.vx) > 20, im = hond.sprong ? imgSpring : loopt ? imgRen : hond.zit ? imgZit : imgStaan;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(hond.x + HW*.05, gy+3, HW*.38*(1 + hond.y/600), 6, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(hond.x, gy + hond.y + (loopt&&!hond.sprong ? Math.sin(t*20)*3 : 0)); if(hond.vx < -5) ctx.scale(-1,1); if(hond.sprong && im.svg) ctx.rotate(-.35);
    tekenBeeld(ctx, im, HW*.05, 4, HW);
    ctx.restore();
    // ding
    const tekDing = (x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); if(dingB && dingB.ok){ const w = o.volw ? 42 : 48, h = w*dingB.h/dingB.w; ctx.drawImage(dingB.el, -w/2, -h/2, w, h); } else { ctx.font = '30px system-ui'; ctx.textAlign = 'center'; ctx.fillText(ding, 0, 10); ctx.textAlign = 'left'; } ctx.restore(); };
    if(p){
      if(!p.land){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(p.x, gy+2, 14, 4, 0, 0, 7); ctx.fill(); }
      tekDing(p.x, p.y, !p.land && !o.volw ? p.rot : 0);
    }
    else if(fase==='mik'){
      const a = aim ? {x:clamp(aim.b.x - aim.a.x, -60, 60)*.4, y:clamp(aim.b.y - aim.a.y, -60, 60)*.4} : {x:0, y:Math.sin(t*3)*3};
      tekDing(werpX + a.x, gy-80 + a.y, 0);
    }
    // springring
    if(spring){ const r = 34 + Math.sin(t*14)*5; ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(spring.x, spring.y, r, 0, 7); ctx.stroke(); ctx.fillStyle = '#ffe066'; ctx.font = '900 18px Nunito, system-ui'; ctx.textAlign = 'center'; ctx.fillText('TIK!', spring.x, spring.y - r - 8); ctx.textAlign = 'left'; }
    ctx.restore();
    // mikken: kracht en baan
    if(aim && fase==='mik'){
      const dx = aim.a.x - aim.b.x, dy = aim.a.y - aim.b.y, kr = Math.min(Math.hypot(dx,dy), 220), k = kr * 4.2, ang = Math.atan2(dy, dx);
      let x = werpX, y = gy-80, vx = Math.max(60, Math.cos(ang)*k), vy = Math.sin(ang)*k;
      for(let i=0;i<30;i++){ for(let j=0;j<3;j++){ vx += wind*14*.016; vy += 900*.016; if(o.volw && vy>0) vy -= 260*.016; x += vx*.016; y += vy*.016; } if(y > gy) break; const s = scr(x, y); ctx.fillStyle = `rgba(255,255,255,${.95 - i*.025})`; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5 - i*.09, 0, 7); ctx.fill(); }
      // krachtbalk
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(16, H*.5 - 80, 14, 160);
      const f = kr/220; ctx.fillStyle = f > .85 ? '#e0703a' : f > .5 ? '#ffd34d' : '#9be07a'; ctx.fillRect(16, H*.5 + 80 - 160*f, 14, 160*f);
    }
    // doel buiten beeld: pijl
    if(scr(doelX, gy).x > W - 20){ ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, W-112, gy-120, 100, 34, 17); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 16px Nunito, system-ui'; ctx.textAlign = 'center'; ctx.fillText(`🚩 ${Math.round((doelX-startX)/PM)} m →`, W-62, gy-97); ctx.textAlign = 'left'; }
    tekenFX(ctx, dt);
    // wind
    ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, W/2-72, 62, 144, 30, 15); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 15px Nunito, system-ui'; ctx.textAlign = 'center';
    ctx.fillText(wind===0 ? '🍃 geen wind' : `🍃 wind ${wind<0?'←'.repeat(-wind):'→'.repeat(wind)}`, W/2, 82); ctx.textAlign = 'left';
    if(worpen===0 && fase==='mik' && !aim) uitlegKaart(ctx, W, H*.24, ['Sleep naar achteren en laat los.', 'Gooi zo dicht mogelijk bij de vlag!', kanSpringen ? 'Zie je "TIK!"? Tik, dan springt hij!' : '']);
  }
  MINI.raf = requestAnimationFrame(n => { last = n; stap(n); });
}
