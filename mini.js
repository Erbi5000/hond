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
function pop(x, y, t, kleur='#fff'){ const r = 8 + t.length*6; x = Math.max(r, Math.min(innerWidth - r, x)); FX.pops.push({x, y, t, kleur, l:1}); }
function stof(x, y, n, kleur){ for(let i=0;i<n;i++) FX.dl.push({x, y, vx:rnd(-60,60), vy:rnd(-70,-14), l:1, r:rnd(5,10), kleur, wolk:true}); }
function sterretjes(x, y){ for(let i=0;i<14;i++){ const a = Math.random()*7, s = rnd(80,220); FX.dl.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s - 60, l:1, r:rnd(3,6), kleur:pick(['#ffe066','#fff','#ffb3d1']), ster:true}); } }
function tekenFX(ctx, dt){
  for(const d of FX.dl){ d.l -= dt*1.4;
    if(d.wolk){ // zacht stofwolkje dat groter en dunner wordt
      d.vx *= 1 - dt*2; d.x += d.vx*dt; d.y += d.vy*dt; const s = Math.max(1, d.r*(1 + (1 - d.l)*1.6)), g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, s); g.addColorStop(0, d.kleur); g.addColorStop(1, d.kleur + '00');
      ctx.globalAlpha = Math.max(0, d.l)*.55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, s, 0, 7); ctx.fill(); continue; }
    d.vy += 300*dt; d.x += d.vx*dt; d.y += d.vy*dt; ctx.globalAlpha = Math.max(0, d.l); ctx.fillStyle = d.kleur; ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(0, d.r*(d.ster ? d.l : 1)), 0, 7); ctx.fill(); }
  ctx.textAlign = 'center';
  for(const p of FX.pops){ p.l -= dt*.8; p.y -= 40*dt; ctx.globalAlpha = Math.max(0, Math.min(1, p.l*2)); ctx.font = `900 ${Math.round(20 + (1-p.l)*4)}px Nunito, system-ui`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(p.t, p.x, p.y); ctx.fillStyle = p.kleur; ctx.fillText(p.t, p.x, p.y); }
  ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  FX.dl = FX.dl.filter(d => d.l > 0); FX.pops = FX.pops.filter(p => p.l > 0);
}
function tril(ms){ try{ if(SFX.aan() && navigator.vibrate) navigator.vibrate(ms); }catch(_){} }
function roundRect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath(); }
function uitlegKaart(ctx, W, y, regels){
  regels = regels.filter(Boolean); const h = 22 + regels.length*24;
  ctx.fillStyle = 'rgba(20,20,30,.62)'; { const b = Math.min(340, W - 20); roundRect(ctx, W/2 - b/2, y, b, h, 16); }; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; let px = 16; do ctx.font = `800 ${px}px Nunito, system-ui`; while(px-- > 12 && regels.some(r => ctx.measureText(r).width > Math.min(320, W - 40)));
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
// ===== GOOISPEL (doelgooien in het park) =====
// Elke worp heeft een doel (vlag met ring). Gooi zo dicht mogelijk bij het doel.
// Volwassen hond: tik op het goede moment, dan springt hij en vangt hij in de lucht.
function startGooi(o, klaar){
  const M = miniOpen(`Gooien met ${esc(o.naam)}`), {ctx, cv} = M;
  fxReset();
  const imgStaan = hondImg(o, 'staan'), imgZit = hondImg(o, 'zit'), imgRen = hondImg(o, 'ren'), imgSpring = hondImg(o, 'spring');
  const ding = o.volw ? '🥏' : '🧸';
  const dingB = ART.has(o.volw?'i_frisbee':'i_touw') ? laadArt(o.volw?'i_frisbee':'i_touw', o.band) : null;
  const bgP = ART.has('bg_park') ? laadArt('bg_park') : null;
  const HW = (o.volw ? 205 : 178) * (.75 + .35*Math.cbrt((o.kg||20)/34));
  const MAX = 8, PM = 34;   // pixels per meter
  let worpen = 0, gevangen = 0, terug = 0, punten = 0, lucht = 0, raak = 0;
  let fase = 'mik';
  // waar je naartoe gooit wisselt per worp: vlag, vlag met een plas ernaast, of door de hoepel
  const RONDES = ['vlag','vlag','hoepel','plas','vlag','hoepel','plas','hoepel'];
  let soort = 'vlag', hoepel = null, plasX = null, los = 0, gewacht = 0, wachtKnop = 0;
  const plasB = ART.has('lo_plas') ? laadArt('lo_plas') : null;
  let doelFlits = 0, landX = null, slow = 1, wind = 0, aim = null, p = null, hond = {}, last = performance.now(), t = 0, cam = 0, zm = 1, doelX = 0, spring = null;
  const scr = (x, y) => ({x: (x - cam)*zm, y: grondY() + (y - grondY())*zm});
  const snel = (230 + o.snel*50) * (o.volw ? 1 : .8);
  const kanSpringen = o.volw;
  const record = +(localStorage.getItem('hond.gooirecord.' + o.ras) || 0);
  const grondY = () => M.H()*.8;
  const startX = 85, werpX = startX + 135;   // hond zit links, jij gooit vanaf werpX
  const knop = $('#mKnop');
  function nieuweWorp(){
    fase = 'mik'; p = null; aim = null; spring = null;
    wind = worpen < 2 ? 0 : Math.round(rnd(-3, 3));
    doelX = startX + PM * Math.round(rnd(worpen < 2 ? 9 : 10, worpen < 3 ? 13 : 20));
    soort = RONDES[worpen] || 'vlag';
    hoepel = soort === 'hoepel' ? {x: werpX + (doelX - werpX)*rnd(.45, .62), y: rnd(170, 230), r: 46, raak: false} : null;
    plasX = soort === 'plas' ? doelX - PM*rnd(2.6, 3.4) : null; wachtKnop = 0;
    if(worpen === 2) miniMsg('Nieuw: gooi door de hoepel voor 2 extra punten!', 2200);
    if(worpen === 3) miniMsg('Pas op voor de plas: gooi er niet in!', 2000);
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
    if(!kanSpringen){ hond.wacht = 99; hond.zit = true; wachtKnop = 1; knop.innerHTML = `<button class="btn" data-g="pak">Pak hem!</button>`; if(worpen === 1) miniMsg('Laat hem wachten tot het speeltje ligt. Zeg dan: pak hem!', 2400); }
    else if(reactie > 1) miniMsg(`${esc(o.naam)} kijkt even de andere kant op...`, 1100);
  };
  // wachten en loslaten: twee dingen die elke hond bij het gooien leert
  const pakHem = zelf => { if(!wachtKnop) return; const netjes = p && p.land; wachtKnop = 0; knop.innerHTML = ''; hond.wacht = .1; hond.zit = false; SFX.speel('klik');
    if(zelf === true) {} else if(netjes){ gewacht++; punten++; const s = scr(hond.x, grondY() - HW*.8); pop(s.x, s.y, '+1 Netjes gewacht', '#c8f7a0'); } else miniMsg('Iets te vroeg: laat hem wachten tot het ligt.', 1300); };
  const geefLos = () => { if(hond.losT > 0){ hond.losT = 0; los++; punten++; knop.innerHTML = ''; hond.wachtT = .8; SFX.speel('pling'); const s = scr(hond.x, grondY() - HW*.8); pop(s.x, s.y, '+1 Goed los!', '#c8f7a0'); } };
  knop.onpointerdown = e => { e.stopPropagation(); const b = e.target.closest('[data-g]'); if(!b) return; if(b.dataset.g === 'pak') pakHem(); else geefLos(); };
  $('#mStop').onclick = () => eind(true);
  function eind(afgebroken){
    miniStop(); M.weg(); knop.onpointerdown = null;
    const res = {los, gewacht, worpen, gevangen, terug, punten, lucht, raak, record: punten > record && !o.oefen ? punten : 0};
    res.sterren = punten >= 34 ? 3 : punten >= 22 ? 2 : punten >= 9 ? 1 : 0;
    if(res.record) try{ localStorage.setItem('hond.gooirecord.' + o.ras, punten); }catch(_){}
    if(afgebroken && worpen === 0) return klaar(res);
    eindScherm('Klaar met gooien!', res.sterren, [
      `<b>${punten}</b> punten${res.record ? ' · nieuw record!' : record ? ` · record ${record}` : ''}`,
      `${raak} keer dichtbij het doel · ${gevangen} keer gepakt${kanSpringen ? `, ${lucht} keer in de lucht` : ''}`,
      `${kanSpringen ? '' : `${gewacht} keer netjes gewacht · `}${los} keer losgelaten`,
      '<span class="eindtip"><b>Onthoud:</b> ruil het speeltje voor iets lekkers. Trek het nooit uit zijn bek.</span>'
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
        const vx0 = p.x; p.x += p.vx*dt; p.y += p.vy*dt; p.rot += dt*10;
        if(hoepel && !hoepel.raak && vx0 < hoepel.x && p.x >= hoepel.x && Math.abs((gy - p.y) - hoepel.y) < hoepel.r){ hoepel.raak = true; punten += 2; const s = scr(hoepel.x, gy - hoepel.y); pop(s.x, s.y - 50, '+2 Door de hoepel!', '#ffe066'); sterretjes(s.x, s.y); SFX.speel('tada'); }
        if(p.y >= gy-10){ p.y = gy-10; p.land = true; p.vx = 0; const s = scr(p.x, gy); stof(s.x, gy, 8, '#b9a57a'); SFX.speel('klik'); if(plasX !== null && Math.abs(p.x - plasX) < 44){ p.gescoord = true; const s = scr(p.x, gy); stof(s.x, gy, 20, '#a9c4d8'); SFX.speel('slurp'); pop(s.x, s.y - 40, 'Plons! 0 punten', '#bfe0ff'); } if(!p.gescoord){ p.gescoord = true; scoor(p.x, gy - 20); } }
      }
      if(wachtKnop && p.land){ wachtKnop += dt; if(wachtKnop > 3.2) pakHem(true); }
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
        hond.vx = Math.sign(d) * Math.min(Math.abs(d)*4 + 30, snel*1.1); hond.x += hond.vx*dt;
        if(Math.abs(d) < 8){
          if(hond.brengt){ terug++; const s = scr(hond.x + 40, gy - HW*.8); pop(s.x, s.y, 'Teruggebracht!', '#fff'); SFX.speel('blaf'); }
          else miniMsg('Uiteindelijk laat hij hem toch vallen. Pff.', 1100);
          fase = 'wacht'; hond.wachtT = 2.4; hond.losT = hond.brengt ? 2.2 : 0; if(hond.brengt) knop.innerHTML = '<button class="btn" data-g="los">Los! (ruilen voor een snoepje)</button>';
        }
      }
      p.x = hond.x + (hond.vx < -5 ? -1 : 1)*HW*.42; p.y = gy + hond.y - HW*.35; p.land = true;
    } else if(fase==='wacht'){
      hond.wachtT -= dt; hond.zit = true; hond.vx = 0; p.x += (hond.x + HW*.5 - p.x)*Math.min(1, dt*12); p.y += (gy - 8 - p.y)*Math.min(1, dt*12); if(hond.losT > 0){ hond.losT -= dt; if(hond.losT <= 0) knop.innerHTML = ''; }
      if(hond.wachtT <= 0){ if(worpen >= MAX) return eind(false); nieuweWorp(); }
    }
    // camera: volgt ding en hond (bij het mikken staat hij stil; een pijl wijst naar het doel)
    // camera: houd alles wat telt in beeld (hond, ding, doel), zacht in- en uitzoomen
    let lo, hi;
    if(fase==='mik'){ lo = startX - 100; hi = doelX + 70; }
    else if(fase==='vlucht'){ lo = Math.min(hond.x - HW*.6, p.x - 60); hi = Math.max(p.x + 90, hond.x + HW*.7, p.land ? 0 : Math.min(landX, p.x + 500) + 60); }
    else { lo = Math.min(hond.x - HW*.7, startX - 60); hi = Math.max(hond.x + HW*.8, werpX + 60); }
    const doelZm = clamp((W - 16)/Math.max(1, hi - lo), .5, 1.15);
    zm += (doelZm - zm) * Math.min(1, echt*2.2);
    const doelCam = (lo + hi)/2 - W/zm/2;
    cam += (doelCam - cam) * Math.min(1, echt*3.2);
    if(doelFlits > 0) doelFlits -= echt*1.5;
    teken(W, H, gy, dt);
    $('#mScore').innerHTML = `<span class="pil">Worp ${Math.min(MAX, worpen + (fase==='mik' ? 1 : 0))}/${MAX}</span><span class="pil">★ ${punten}</span>`;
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
    if(plasX !== null && plasB && plasB.ok) ctx.drawImage(plasB.el, plasX - 52, gy - 16, 104, 38);
    if(hoepel){ const hy = gy - hoepel.y; ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hoepel.x, gy + 3); ctx.lineTo(hoepel.x, hy + hoepel.r); ctx.stroke();
      for(const [lw, kl] of [[13, '#a82f22'], [9, hoepel.raak ? '#ffe066' : '#e5533d'], [3, 'rgba(255,255,255,.5)']]){ ctx.strokeStyle = kl; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(hoepel.x, hy, 17, hoepel.r, 0, 0, 7); ctx.stroke(); } }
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
      for(let i=0; i < (worpen < 2 ? 13 : 8); i++){ for(let j=0;j<3;j++){ vx += wind*14*.016; vy += 900*.016; if(o.volw && vy>0) vy -= 260*.016; x += vx*.016; y += vy*.016; } if(y > gy) break; const s = scr(x, y); ctx.fillStyle = `rgba(255,255,255,${.95 - i*.025})`; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5 - i*.09, 0, 7); ctx.fill(); }
      // krachtbalk
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(16, H*.5 - 80, 14, 160);
      const f = kr/220; ctx.fillStyle = f > .85 ? '#e0703a' : f > .5 ? '#ffd34d' : '#9be07a'; ctx.fillRect(16, H*.5 + 80 - 160*f, 14, 160*f);
    }
    // doel buiten beeld: pijl
    if(fase === 'mik' && scr(doelX, gy).x > W - 20){ ctx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ctx, W-112, gy-120, 100, 34, 17); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 16px Nunito, system-ui'; ctx.textAlign = 'center'; ctx.fillText(`Vlag ${Math.round((doelX-startX)/PM)} m →`, W-62, gy-97); ctx.textAlign = 'left'; }
    tekenFX(ctx, dt);
    // wind
    ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, W/2-72, 62, 144, 30, 15); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 15px Nunito, system-ui'; ctx.textAlign = 'center';
    ctx.fillText(wind===0 ? 'Geen wind' : `Wind ${wind<0?'←'.repeat(-wind):'→'.repeat(wind)}`, W/2, 82); ctx.textAlign = 'left';
    if(worpen===0 && fase==='mik' && !aim) uitlegKaart(ctx, W, H*.24, ['Sleep naar achteren en laat los.', 'Gooi zo dicht mogelijk bij de vlag!', kanSpringen ? 'Zie je "TIK!"? Tik, dan springt hij!' : 'Laat hem wachten tot je "Pak hem!" zegt.']);
  }
  MINI.raf = requestAnimationFrame(n => { last = n; stap(n); });
  if(TEST) startGooi.kijk = () => ({fase, worpen, punten, p, hond, doelX, werpX, wind, hoepel, zm, cam, spring});
}
