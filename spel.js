'use strict';
// ===== KORTE SPELLETJES (v15) =====
// Snoepjes zoeken, touwtrekken, een bal rollen, volg het bekertje en trainen met gebaren.
// Elk spel krijgt o = {ras, kleur, pup, band, naam, kg, ...} en roept klaar({sterren, regels}) aan.
// Ze gebruiken de hulpjes uit mini.js (miniOpen, hondImg, tekenBeeld, FX, eindScherm).

const miniKeuze = { // vraag onderaan met knoppen; roept cb(uitkomst) aan
  zet(titel, keuzes, cb, klein){ const k = $('#mKnop'); k.classList.add('keuze'); k.innerHTML = (titel ? `<div class="mvraag">${titel}</div>` : '') + keuzes.map(([t, u, kl]) => `<button class="btn ${kl || 'blauw'}" data-u="${u}">${t}</button>`).join('');
    k.onpointerdown = e => { e.stopPropagation(); const b = e.target.closest('[data-u]'); if(b){ SFX.speel('klik'); cb(b.dataset.u, b); } }; },
  weg(){ const k = $('#mKnop'); k.innerHTML = ''; k.classList.remove('keuze'); k.onpointerdown = null; }
};
const hussel = l => { l = [...l]; for(let i=l.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [l[i],l[j]] = [l[j],l[i]]; } return l; };
// geraamte van een spel: opent het scherm, laat de lus lopen en ruimt netjes op
function spelBasis(titel, klaar, stap){
  const M = miniOpen(titel); fxReset(); let last = 0, uit = false;
  const G = {...M, t:0, straks:[],
    punt: e => { const r = M.cv.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; },
    na(s, f){ G.straks.push({t:G.t + s, f}); },                       // iets doen na s seconden speltijd
    score(h){ if(G.sc !== h){ G.sc = h; $('#mScore').innerHTML = h; } },
    stop(res, regels, kop){ if(uit) return; uit = true; miniStop(); M.weg(); miniKeuze.weg(); if(res.afgebroken) return klaar(res); eindScherm(kop || 'Klaar!', res.sterren, regels, () => klaar(res)); }};
  $('#mStop').onclick = () => G.stop({afgebroken:true, sterren:0});
  const lus = n => { if(uit) return; const dt = Math.min(.05, (n - (last||n))/1000); last = n; G.t += dt; const nu = G.straks.filter(x => x.t <= G.t); G.straks = G.straks.filter(x => x.t > G.t); nu.forEach(x => !uit && x.f()); if(uit) return; stap(G, dt); if(uit) return; tekenFX(M.ctx, dt); MINI.raf = requestAnimationFrame(lus); };
  MINI.raf = requestAnimationFrame(lus);
  if(TEST) window.spelNu = G;
  return G;
}
function achtergrond(G, b, vy, op){ // foto schermvullend; punt vy van de foto op hoogte op
  const {ctx} = G, W = G.W(), H = G.H(); if(!b.ok){ ctx.fillStyle = '#e8dcc6'; ctx.fillRect(0, 0, W, H); return; }
  const s = Math.max(W/b.w, op*H/(vy*b.h), (1-op)*H/((1-vy)*b.h)); ctx.drawImage(b.el, W/2 - b.w*s/2, op*H - vy*b.h*s, b.w*s, b.h*s);
}
function grondvlek(ctx, x, y, r, a=.4){ if(!(r > 0)) return; ctx.save(); ctx.translate(x, y); ctx.scale(1, .22); const g = ctx.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0, `rgba(20,14,8,${a})`); g.addColorStop(.6, `rgba(20,14,8,${a*.5})`); g.addColorStop(1, 'rgba(20,14,8,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0,0,r,0,7); ctx.fill(); ctx.restore(); }
const hondMaat = o => (.78 + .32*Math.cbrt((o.kg||20)/34));
const tekst = (ctx, t, x, y, px, kleur='#fff', rand='rgba(0,0,0,.6)') => { ctx.font = `900 ${px}px Nunito, system-ui`; ctx.textAlign = 'center'; ctx.lineWidth = px/4.5; ctx.strokeStyle = rand; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); ctx.fillStyle = kleur; ctx.fillText(t, x, y); ctx.textAlign = 'left'; };

// ---------- 1. snoepjes zoeken ----------
// Je kunt niet zien waar de snoepjes liggen. De hond wel: hij ruikt ze. Kijk naar zijn staart en neus.
function spelZoek(o, klaar){
  const bg = laadArt('bg_loop_veld'), ren = hondImg(o, 'ren'), staan = hondImg(o, 'staan'), bot = laadArt('lo_snoep');
  const PL = {gras:laadArt('lo_gras'), blad:laadArt('lo_blad'), heg:laadArt('lo_heg')}, MAAT = {gras:1, blad:.92, heg:1};
  const RONDE = [{r:3, k:3, n:1, neus:4}, {r:4, k:3, n:2, neus:7}, {r:4, k:4, n:3, neus:9}];
  let ronde = -1, plek = [], neus = 0, over = 0, gevonden = 0, dicht = false, dog = {x:0, y:0, doel:null, bezig:0, links:false, staart:0};
  const xy = p => { const W = G.W(), H = G.H(), R = RONDE[ronde], u = R.r > 1 ? p.rij/(R.r - 1) : 0, d = .62 + .38*u; return {x: W/2 + (p.kol - (R.k-1)/2) * W*(.92/R.k) * d, y: H*(.53 + .33*u), s:d*W*(.8/R.k)}; };
  function volgende(){
    ronde++; if(ronde >= 3){ const st = gevonden >= 6 ? 3 : gevonden >= 4 ? 2 : gevonden >= 2 ? 1 : 0; return G.stop({sterren:st, gevonden}, [`${gevonden} van de 6 snoepjes gevonden`, '<span class="eindtip"><b>Onthoud:</b> snuffelen is hard werken voor zijn hersens. Daar wordt hij rustig en lekker moe van.</span>'], 'Alles afgezocht!'); }
    const R = RONDE[ronde]; plek = []; for(let i=0;i<R.r;i++) for(let j=0;j<R.k;j++) plek.push({rij:i, kol:j, b:pick(['gras','gras','blad','heg'])});
    hussel(plek).slice(0, R.n).forEach(p => p.snoep = true); neus = R.neus; over = R.n; dicht = false;
    dog = {x:G.W()/2, y:G.H()*.95, doel:null, bezig:0, links:false, staart:0};
    if(ronde) miniMsg(`Ronde ${ronde + 1}: ${R.n === 1 ? 'er ligt 1 snoepje' : `er liggen ${R.n} snoepjes`} verstopt.`, 1900);
  }
  const afstand = p => Math.min(...plek.filter(q => q.snoep && !q.open).map(q => Math.max(Math.abs(q.rij - p.rij), Math.abs(q.kol - p.kol))));
  function ruik(p){
    p.open = true; neus--;
    const q = xy(p);
    if(p.snoep){ gevonden++; over--; p.geur = 0; pop(q.x, q.y - q.s*.6, 'Gevonden!', '#ffe066'); sterretjes(q.x, q.y - q.s*.3); SFX.speel('hap'); setTimeout(() => SFX.speel('pling'), 150); tril(30); }
    else { p.geur = afstand(p); klank('veeg'); pop(q.x, q.y - q.s*.6, p.geur === 1 ? 'Heel dichtbij!' : p.geur === 2 ? 'Hij ruikt iets' : 'Niets', p.geur === 1 ? '#ffb27a' : p.geur === 2 ? '#ffe9a0' : '#d5e6f2'); }
    dog.staart = p.snoep || p.geur === 1 ? 1 : p.geur === 2 ? .4 : 0;
    if(!over){ dicht = true; miniMsg('Alles gevonden!', 1300); G.na(1.5, volgende); }
    else if(neus <= 0){ dicht = true; plek.forEach(q => { if(q.snoep && !q.open) q.toon = true; }); miniMsg('Zijn neus is moe. Hier lag het nog.', 1900); G.na(2.2, volgende); }
  }
  const G = spelBasis(`Zoeken met ${esc(o.naam)}`, klaar, (G, dt) => {
    const {ctx} = G, W = G.W(), H = G.H(); achtergrond(G, bg, .484, .40);
    if(ronde < 0) return;
    // hond loopt naar de plek
    if(dog.doel){ const q = xy(dog.doel), dx = q.x - dog.x, dy = q.y + 4 - dog.y, a = Math.hypot(dx, dy);
      if(a > 6){ const v = Math.min(a, W*1.5*dt); dog.x += dx/a*v; dog.y += dy/a*v; if(Math.abs(dx) > 4) dog.links = dx < 0; }
      else if(!dog.bezig){ dog.bezig = .55; }
      if(dog.bezig){ dog.bezig -= dt; if(dog.bezig <= 0){ dog.bezig = 0; const p = dog.doel; dog.doel = null; ruik(p); } } }
    const loopt = dog.doel && !dog.bezig;
    const tekenHond = () => { const d = clamp((dog.y/H - .53)/.33, 0, 1.3), w = W*.34*(.62 + .38*d)*hondMaat(o); grondvlek(ctx, dog.x, dog.y + 2, w*.42);
      ctx.save(); ctx.translate(dog.x, dog.y + (loopt ? Math.sin(G.t*20)*3 : 0)); if(dog.links) ctx.scale(-1, 1); if(dog.bezig) ctx.rotate(.09 + Math.sin(G.t*26)*.015); else if(dog.staart) ctx.rotate(Math.sin(G.t*(dog.staart > .8 ? 24 : 11))*.02*dog.staart*2); tekenBeeld(ctx, loopt ? ren : staan, 0, 0, w); ctx.restore(); };
    let hondAf = false;
    for(const p of plek){ const q = xy(p); if(!hondAf && dog.y < q.y - 2){ tekenHond(); hondAf = true; }
      const b = PL[p.b], sch = dog.bezig && dog.doel === p ? Math.sin(G.t*40)*2 : 0;
      grondvlek(ctx, q.x, q.y, q.s*.5, .35);
      ctx.globalAlpha = p.open ? .55 : 1; tekenBeeld(ctx, b, q.x + sch, q.y, q.s*.82*MAAT[p.b]); ctx.globalAlpha = 1;
      if(p.open && p.snoep || p.toon) tekenBeeld(ctx, bot, q.x, q.y - q.s*.12, q.s*.62);
      if(p.open && !p.snoep){ const kl = p.geur === 1 ? '#f0803c' : p.geur === 2 ? '#f0c848' : '#8fb4d0', r = q.s*.19; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(q.x, q.y - q.s*.26 + 2, r + 2, 0, 7); ctx.fill(); ctx.fillStyle = kl; ctx.beginPath(); ctx.arc(q.x, q.y - q.s*.26, r, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; const n = p.geur === 1 ? 3 : p.geur === 2 ? 2 : 0; for(let i=0;i<n;i++){ const x = q.x + (i - (n-1)/2)*r*.5, y = q.y - q.s*.26; ctx.beginPath(); ctx.moveTo(x, y + r*.45); ctx.bezierCurveTo(x + r*.25, y + r*.1, x - r*.25, y - r*.1, x, y - r*.45); ctx.stroke(); } if(!n){ ctx.beginPath(); ctx.moveTo(q.x - r*.4, q.y - q.s*.26); ctx.lineTo(q.x + r*.4, q.y - q.s*.26); ctx.stroke(); } }
    }
    if(!hondAf) tekenHond();
    G.score(`<span class="pil">Neus ${neus}x</span><span class="pil">Nog ${over}</span>`);
    if(ronde === 0 && plek.every(p => !p.open)) uitlegKaart(ctx, W, H*.17, [`Tik waar ${o.naam} mag snuffelen.`, 'Oranje: het ligt er vlak naast!', 'Geel: twee stappen weg. Blauw: verder.']);
  });
  G.cv.onpointerdown = e => { if(dicht || dog.doel || ronde < 0) return; const a = G.punt(e); let best = null, bd = 1e9; for(const p of plek){ if(p.open) continue; const q = xy(p), d = Math.hypot(a.x - q.x, (a.y - (q.y - q.s*.22))); if(d < bd){ bd = d; best = p; } } if(best && bd < xy(best).s*.75){ dog.doel = best; SFX.speel('klik'); } };
  if(TEST) G.kijk = () => ({plek, xy, ronde, dog, dicht, neus});
  volgende();
}

// ---------- 2. touwtrekken ----------
// Vasthouden = trekken, loslaten = meegeven. Blijf in het groen: niet te slap, niet te hard.
function spelTrek(o, klaar){
  const bg = laadArt('bg_kamer'), staan = hondImg(o, 'staan'), touw = laadArt('i_touw', o.band), hand = laadArt('ic_vuist');
  let hou = false, u = .4, v = 0, kracht = 0, wissel = 0, wild = 0, ronde = 1, rt = 0, groen = 0, tot = 0, wijs = 0, vraag = false, wijd = .17, midden = .5;
  const VRAAG = [
    ['Hij wil het touw niet loslaten', [['Ruilen voor een snoepje','goed'],['Het touw uit zijn bek trekken','fout']], 'Hij laat meteen los. Zo leert hij: loslaten is fijn.', 'Nu klemt hij juist harder vast.'],
    ['Hij wordt heel wild en gromt hard', [['Even stoppen en rustig worden','goed'],['Nog harder trekken','fout']], 'Goed gezien. Na een korte pauze is hij weer rustig.', 'Te wild! Zo leert hij niet om rustig te spelen.'],
    ['Hij trekt het touw bijna uit je hand', [['Laat hem ook eens winnen','goed'],['Ik moet altijd winnen','kan']], 'Trots loopt hij rond met zijn touw!', 'Altijd verliezen is ook voor een hond niet leuk.']
  ];
  const G = spelBasis(`Touwtrekken met ${esc(o.naam)}`, klaar, (G, dt) => {
    const {ctx} = G, W = G.W(), H = G.H(); achtergrond(G, bg, .6, .6);
    if(!vraag && G.t > 2.6){
      rt += dt; tot += dt; wissel -= dt;
      if(wissel <= 0){ wild = kans(.25 + ronde*.14) ? 1 : 0; kracht = rnd(.35, .75) + wild*(.45 + ronde*.12) + (o.kracht||3)*.03; wissel = wild ? rnd(.5, .9) : rnd(.7, 1.5); if(wild) knorren(); }
      v += ((hou ? 1.75 : -.35) - kracht*(hou ? .75 : 1.1)) * dt * 1.5; v *= Math.pow(.12, dt); u = clamp(u + v*dt, 0, 1); if(u <= 0 || u >= 1) v = 0;
      const goedZo = Math.abs(u - midden) < wijd; if(goedZo) groen += dt;
      if(u > .93) tril(15);
      if(rt > 9){ vraag = true; hou = false; const q = VRAAG[ronde - 1]; miniKeuze.zet(q[0], hussel(q[1]), k => { miniKeuze.weg(); if(k === 'goed') wijs++; SFX.speel(k === 'goed' ? 'pling' : 'bonk'); if(k === 'goed') sterretjes(W*.35, H*.6); miniMsg(k === 'goed' ? q[2] : q[3], 2300); G.na(2.4, () => { ronde++; if(ronde > 3){ const deel = groen/tot, st = Math.min(3, (deel > .45 ? 1 : 0) + (deel > .65 ? 1 : 0) + (wijs >= 3 ? 1 : 0)); return G.stop({sterren:st}, [`${Math.round(deel*100)}% van de tijd precies goed getrokken`, `${wijs} van 3 slimme keuzes`, '<span class="eindtip"><b>Onthoud:</b> trek nooit hard omhoog of heen en weer. Dat is slecht voor zijn tanden en nek.</span>'], 'Goed getrokken!'); } rt = 0; u = .4; v = 0; wijd = .17 - (ronde-1)*.025; midden = ronde === 2 ? .56 : .48; vraag = false; }); }); }
    }
    // hond links, jouw hand rechts; het touw ertussen schuift mee
    const w = Math.min(W*.62, 330)*hondMaat(o), sch = (u - .4)*W*.22 + (wild && !vraag ? Math.sin(G.t*38)*4 : 0), hx = W*.34 + sch, hy = H*.74, b = staan, bw = w*(b.f||1), bh = b.ok ? bw*b.h/b.w : w*.7;
    grondvlek(ctx, hx, hy, w*.5); ctx.save(); ctx.translate(hx, hy); ctx.rotate(-.05 - (wild ? .05 : 0) + (u - .4)*.12); tekenBeeld(ctx, b, 0, 0, w); ctx.restore();
    const mx = hx + bw*.43, my = hy - bh*.8, hnd = {x: W*.84 + (hou ? 8 : -6) , y: my + 26};
    if(touw.ok){ const dx = hnd.x - mx + 20, dy = hnd.y - my, L = Math.hypot(dx, dy), hk = Math.atan2(dy, dx), dik = Math.min(60, W*.13);
      // het touw staat schuin op de foto (van linksonder naar rechtsboven): recht leggen en uitrekken
      ctx.save(); ctx.translate((mx + hnd.x)/2, (my + hnd.y)/2); ctx.rotate(hk); const kx = L*1.16; ctx.scale(kx/Math.hypot(touw.w, touw.h), dik*2.2/touw.h); ctx.rotate(Math.atan2(touw.h, touw.w)); ctx.drawImage(touw.el, -touw.w/2, -touw.h/2); ctx.restore(); }
    if(hand.ok){ const s = Math.min(W*.26, 124); ctx.save(); ctx.translate(hnd.x + 6, hnd.y); ctx.rotate(-1.35); ctx.drawImage(hand.el, -s/2, -s*.3, s, s*hand.h/hand.w); ctx.restore(); }
    if(wild && !vraag) tekst(ctx, 'Grrr!', hx + bw*.2, hy - bh - 14, 22, '#ffd9b0');
    // meter
    const mw = Math.min(W - 48, 420), x0 = W/2 - mw/2, y0 = H*.2; ctx.fillStyle = 'rgba(20,20,30,.55)'; roundRect(ctx, x0 - 8, y0 - 8, mw + 16, 42, 21); ctx.fill();
    ctx.save(); roundRect(ctx, x0, y0, mw, 26, 13); ctx.clip(); ctx.fillStyle = '#8fb4d0'; ctx.fillRect(x0, y0, mw, 26); ctx.fillStyle = '#e0533e'; ctx.fillRect(x0 + mw*(midden + wijd), y0, mw, 26); ctx.fillStyle = '#7cc45a'; ctx.fillRect(x0 + mw*(midden - wijd), y0, mw*wijd*2, 26); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x0, y0, mw, 9); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x0 + mw*u, y0 + 13, 17, 0, 7); ctx.fill(); ctx.stroke();
    tekst(ctx, u < midden - wijd ? 'Te slap' : u > midden + wijd ? 'Te hard!' : 'Precies goed', W/2, y0 + 62, 20, u < midden - wijd ? '#d5e6f2' : u > midden + wijd ? '#ffb0a0' : '#c8f7a0');
    G.score(`<span class="pil">Ronde ${Math.min(3, ronde)}/3</span><span class="pil">${tot ? Math.round(groen/tot*100) : 0}% goed</span>`);
    if(G.t < 4) uitlegKaart(ctx, W, H*.31, ['Houd je vinger op het scherm om te trekken.', 'Laat los om mee te geven.', 'Blijf in het groen!']);
  });
  function knorren(){ if(!SFX.aan()) return; const c = SFX.ac(); if(c) try{ for(let i=0;i<6;i++) SFX.toon(c, c.currentTime + i*.07, 95 + Math.random()*25, 75, .07, 'sawtooth', .08); }catch(_){} }
  G.cv.onpointerdown = e => { if(!vraag) hou = true; try{ G.cv.setPointerCapture(e.pointerId); }catch(_){} };
  G.cv.onpointerup = G.cv.onpointercancel = () => hou = false;
  if(TEST) G.kijk = () => ({u, midden, vraag, zet:x => hou = x});
}

// ---------- 3. bal rollen ----------
// Veeg omhoog: lengte = hoe ver, richting = waarheen. Als curling: zo dicht mogelijk bij de ring.
function spelRol(o, klaar){
  const bg = laadArt('bg_loop_veld'), balB = laadArt('lo_bal'), hegB = laadArt('lo_heg'), plasB = laadArt('lo_plas');
  const ren = hondImg(o, 'ren'), zit = hondImg(o, 'zit'), A = [1,2].map(i => achterNaam(o, i)).map(n => n ? laadArt(n, o.band) : null);
  const D = 3.2, MAX = 6; let worp = 0, punten = 0, fase = 'mik', veeg = null, bal, doel, blok = [], hond, prijs = 0;
  const pr = (X, z) => { const W = G.W(), H = G.H(), hy = H*.40, fy = H*.86, s = D/(z + D), m = Math.min(W*.36, 210); return {x:W/2 + X*m*s, y:hy + (fy - hy)*s, s:m*s}; };
  function nieuw(){
    if(worp >= MAX){ const st = punten >= 13 ? 3 : punten >= 8 ? 2 : punten >= 4 ? 1 : 0; return G.stop({sterren:st, punten}, [`${punten} van ${MAX*3} punten`, '<span class="eindtip"><b>Onthoud:</b> rol de bal over de grond. Van stuiteren gaat een pup springen, en dat is slecht voor zijn gewrichten.</span>'], 'Goed gerold!'); }
    const n = worp; doel = {X:rnd(-1.1, 1.1)*(n ? 1.4 : .4), z:rnd(5, n < 2 ? 7.5 : 12)}; blok = [];
    if(n >= 2){ blok.push({k:'heg', X:doel.X*.5 + pick([-.55, .55])*(n > 3 ? .6 : 1), z:doel.z*.5}); } if(n >= 4) blok.push({k:'plas', X:clamp(doel.X + pick([-1.3, 1.3]), -2.3, 2.3), z:doel.z*.75});
    bal = {X:.25, z:-.5, vX:0, vz:0, rol:0}; hond = {X:-.75, z:-.35, st:'zit', links:false}; fase = 'mik'; veeg = null;
  }
  // kracht en richting van de veeg -> waar de bal stil komt te liggen
  const mik = () => { if(!veeg) return null; const dy = veeg.a.y - veeg.b.y, dx = veeg.b.x - veeg.a.x; if(dy < 24) return null; const f = clamp(dy/(G.H()*.38), 0, 1.15), ver = 1.2 + Math.pow(f, 1.25)*13.5; return {f, X:bal.X + dx/dy*ver*.62, z:bal.z + ver}; };
  const G = spelBasis(`Bal rollen met ${esc(o.naam)}`, klaar, (G, dt) => {
    const {ctx} = G, W = G.W(), H = G.H(); achtergrond(G, bg, .484, .40); if(!bal) return;
    const R = 1.5; // wrijving
    if(fase === 'rol'){
      const vx0 = bal.X, vz0 = bal.z; bal.X += bal.vX*dt; bal.z += bal.vz*dt; let k = Math.exp(-R*dt);
      for(const b of blok){ if(b.k === 'heg' && Math.abs(bal.X - b.X) < .62 && vz0 <= b.z && bal.z >= b.z){ bal.X = vx0; bal.z = vz0; bal.vz *= -.28; bal.vX *= .3; const q = pr(bal.X, bal.z); stof(q.x, q.y, 10, '#6f9a3e'); SFX.speel('bonk'); miniMsg('Boem, in de heg!', 1000); }
        if(b.k === 'plas' && Math.hypot(bal.X - b.X, (bal.z - b.z)*.6) < .5){ k *= Math.exp(-5*dt); if(!b.nat){ b.nat = true; const q = pr(bal.X, bal.z); stof(q.x, q.y, 14, '#a9c4d8'); SFX.speel('slurp'); } } }
      bal.vX *= k; bal.vz *= k; bal.rol += bal.vz*dt*4;
      if(Math.hypot(bal.vX, bal.vz) < .22){ const a = Math.hypot(bal.X - doel.X, (bal.z - doel.z)*.75), pt = a < .55 ? 3 : a < 1.2 ? 2 : a < 2.2 ? 1 : 0, q = pr(bal.X, bal.z); punten += pt; prijs = pt; pop(q.x, q.y - 34, ['Mis','+1 In de buurt','+2 Dichtbij!','+3 Precies!'][pt], ['#ddd','#fff','#fff','#ffe066'][pt]); if(pt){ SFX.speel('pling'); if(pt === 3) sterretjes(q.x, q.y); } fase = 'haal'; hond.st = 'heen'; SFX.speel('blaf'); }
    }
    if(fase === 'haal'){
      const snel = 5.5 + (o.snel||3)*.5;
      if(hond.st === 'heen'){ const dx = bal.X - hond.X, dz = bal.z - .1 - hond.z, a = Math.hypot(dx, dz), v = Math.min(a, snel*dt); if(a > .12){ hond.X += dx/a*v; hond.z += dz/a*v; } else { hond.st = 'terug'; hond.t = 0; SFX.speel('hap'); } }
      else if(hond.st === 'terug'){ hond.t += dt; const dx = -.5 - hond.X, dz = -.35 - hond.z, a = Math.hypot(dx, dz), v = Math.min(a, snel*.85*dt); hond.links = Math.sin(hond.t*2.2) < 0; if(a > .15){ hond.X += dx/a*v + Math.cos(hond.t*2.2)*.9*dt; hond.z += dz/a*v; } else { hond.st = 'bij'; miniKeuze.zet('', [['Los! Goed zo!','los','']], () => { miniKeuze.weg(); SFX.speel('pling'); const q = pr(hond.X, hond.z); pop(q.x, q.y - 120, 'Braaf!', '#c8f7a0'); worp++; fase = 'wacht'; G.na(.7, nieuw); }); } bal.X = hond.X; bal.z = hond.z; }
    }
    // ring
    for(const [r, kl] of [[2.2,'rgba(255,255,255,.35)'],[1.2,'rgba(255,255,255,.6)'],[.55,'rgba(255,214,60,.95)']]){ const q = pr(doel.X, doel.z), v = pr(doel.X, Math.max(-2, doel.z - r/.75)), a = pr(doel.X, doel.z + r/.75); ctx.strokeStyle = kl; ctx.lineWidth = Math.max(1.5, q.s*.05); ctx.beginPath(); ctx.ellipse(q.x, (v.y + a.y)/2, q.s*r, (v.y - a.y)/2, 0, 0, 7); ctx.stroke(); }
    const dingen = blok.map(b => ({z:b.z, f:() => { const q = pr(b.X, b.z); if(b.k === 'heg'){ grondvlek(ctx, q.x, q.y, q.s*.7); tekenBeeld(ctx, hegB, q.x, q.y, q.s*1.2); } else tekenBeeld(ctx, plasB, q.x, q.y + q.s*.1, q.s*1.1); }}));
    if(hond.st !== 'terug') dingen.push({z:bal.z, f:() => { const q = pr(bal.X, bal.z), s = q.s*.26; if(hond.st === 'bij') return; grondvlek(ctx, q.x, q.y, s*.7, .5); if(balB.ok){ ctx.save(); ctx.translate(q.x, q.y - s*.45); ctx.rotate(bal.rol); ctx.drawImage(balB.el, -s/2, -s/2, s, s); ctx.restore(); } }});
    dingen.push({z:hond.z + (hond.st === 'zit' ? .1 : 0), f:() => { const q = pr(hond.X, hond.z), w = q.s*.92*hondMaat(o), stap = Math.sin(G.t*20); grondvlek(ctx, q.x, q.y, w*.45);
      if(hond.st === 'heen'){ const b = A[Math.floor(G.t*9)%2] || A[0]; if(b && b.ok) tekenBeeld(ctx, b, q.x, q.y - Math.abs(stap)*4, w*.6); else tekenAchter(ctx, o, q.x, q.y, w*.7, G.t*20, 0); }
      else { const lp = hond.st === 'terug', b = lp ? ren : zit; ctx.save(); ctx.translate(q.x, q.y + (lp ? stap*3 : 0)); if(hond.links && lp) ctx.scale(-1, 1); tekenBeeld(ctx, b, 0, 0, w*(lp ? 1.25 : .9)); if((lp || hond.st === 'bij') && balB.ok){ const s = q.s*.2, bw = w*(lp ? 1.25 : .9)*(b.f||1); ctx.drawImage(balB.el, bw*(lp ? .4 : .55) - s/2, lp ? -bw*(b.h/b.w)*.72 - s/2 : -s*.8, s, s); } ctx.restore(); } }});
    dingen.sort((a,b) => b.z - a.z).forEach(d => d.f());
    if(fase === 'mik'){ const m = mik(); if(m){ // korte pijl: laat richting en kracht zien, niet waar hij stopt
        const L = 1.4 + m.f*1.6, dir = Math.atan2(m.X - bal.X, m.z - bal.z); for(let i=1;i<=6;i++){ const q = pr(bal.X + Math.sin(dir)*L*i/6, bal.z + Math.cos(dir)*L*i/6); ctx.fillStyle = `rgba(255,255,255,${1 - i*.1})`; ctx.beginPath(); ctx.arc(q.x, q.y, 7 - i*.6, 0, 7); ctx.fill(); }
        const bh = H*.3, y0 = H*.42; ctx.fillStyle = 'rgba(0,0,0,.4)'; roundRect(ctx, 14, y0, 18, bh, 9); ctx.fill(); ctx.fillStyle = m.f > .85 ? '#e0703a' : m.f > .45 ? '#ffd34d' : '#9be07a'; const vh = Math.max(16, bh*Math.min(1, m.f/1.15)); roundRect(ctx, 14, y0 + bh - vh, 18, vh, 9); ctx.fill(); }
      const q = pr(doel.X, doel.z); tekst(ctx, `${Math.round(doel.z)} m`, q.x, q.y - 14 - q.s*.5, 16); }
    G.score(`<span class="pil">Bal ${Math.min(MAX, worp + 1)}/${MAX}</span><span class="pil">★ ${punten}</span>`);
    if(worp === 0 && fase === 'mik' && !veeg) uitlegKaart(ctx, W, H*.16, ['Veeg omhoog om de bal te rollen.', 'Langer vegen = verder.', 'Probeer in de gele ring te komen.']);
  });
  G.cv.onpointerdown = e => { if(fase === 'mik'){ veeg = {a:G.punt(e), b:G.punt(e)}; try{ G.cv.setPointerCapture(e.pointerId); }catch(_){} } };
  G.cv.onpointermove = e => { if(veeg) veeg.b = G.punt(e); };
  G.cv.onpointerup = () => { if(fase !== 'mik' || !veeg) return; const m = mik(); veeg = null; if(!m) return miniMsg('Veeg omhoog om te rollen.', 1000); bal.vX = (m.X - bal.X)*1.5; bal.vz = (m.z - bal.z)*1.5; fase = 'rol'; SFX.speel('woosh'); };
  if(TEST) G.kijk = () => ({doel, bal, fase, worp, punten, blok});
  nieuw();
}

// ---------- 4. volg het bekertje ----------
function spelBeker(o, klaar){
  const bg = laadArt('bg_kamer'), zit = hondImg(o, 'zit'), bot = laadArt('lo_snoep');
  const RONDE = [[3,3,.62],[3,5,.5],[3,7,.4],[4,6,.42],[4,8,.34]]; let ronde = -1, bek = [], snoep = 0, fase = 'toon', ruil = null, nog = 0, goed = 0, keus = -1, til = 0;
  const px = p => { const n = bek.length, W = Math.min(G.W(), 560); return G.W()/2 + (p - (n-1)/2) * W*.92/n; };
  function volgende(){
    ronde++; if(ronde >= 5) return G.stop({sterren: goed >= 5 ? 3 : goed >= 4 ? 2 : goed >= 2 ? 1 : 0, goed}, [`${goed} van de 5 keer goed`, '<span class="eindtip"><b>Onthoud:</b> laat hem ook thuis eens zoeken naar zijn eten. Hersenwerk maakt moe en blij.</span>'], 'Knap gevolgd!');
    const [n, s] = RONDE[ronde]; bek = Array.from({length:n}, (_, i) => ({p:i, y:0})); snoep = Math.floor(Math.random()*n); nog = s; keus = -1; ruil = null; fase = 'toon'; til = 1; G.na(1.5, () => { til = 0; G.na(.5, () => { fase = 'ruil'; }); });
  }
  const G = spelBasis(`Volg het bekertje`, klaar, (G, dt) => {
    const {ctx} = G, W = G.W(), H = G.H(); achtergrond(G, bg, .6, .6); if(ronde < 0) return;
    if(fase === 'ruil'){
      if(!ruil){ if(nog <= 0) fase = 'kies'; else { nog--; const a = Math.floor(Math.random()*bek.length); let b = Math.floor(Math.random()*(bek.length - 1)); if(b >= a) b++; ruil = {a, b, pa:bek[a].p, pb:bek[b].p, u:0}; klank('veeg'); } }
      if(ruil){ ruil.u += dt/RONDE[ronde][2]; const u = Math.min(1, ruil.u), e = u*u*(3 - 2*u); bek[ruil.a].p = ruil.pa + (ruil.pb - ruil.pa)*e; bek[ruil.b].p = ruil.pb + (ruil.pa - ruil.pb)*e; bek[ruil.a].y = Math.sin(u*Math.PI); bek[ruil.b].y = -Math.sin(u*Math.PI); if(u >= 1){ bek[ruil.a].p = ruil.pb; bek[ruil.b].p = ruil.pa; bek[ruil.a].y = bek[ruil.b].y = 0; ruil = null; } }
    }
    bek.forEach((b, i) => { const wil = (fase === 'toon' && i === snoep && til) || fase === 'open' && (i === keus || i === snoep) ? 1 : 0; b.til = (b.til||0) + (wil - (b.til||0))*Math.min(1, dt*9); });
    // de hond kijkt mee
    const dx = bek[snoep] && fase !== 'kies' ? (px(bek[snoep].p) - W/2)*.12 : 0, w = Math.min(W*.5, 260)*hondMaat(o), hy = H*.63; grondvlek(ctx, W/2 + dx, hy, w*.42); ctx.save(); ctx.translate(W/2 + dx, hy); ctx.rotate(dx*.0012); tekenBeeld(ctx, zit, 0, 0, w*.9); ctx.restore();
    const cw = Math.min(W, 560)*.72/Math.max(3.2, bek.length), ch = cw*1.12, gy = H*.8;
    [...bek.keys()].sort((a, b) => bek[a].y - bek[b].y).forEach(i => { const b = bek[i], x = px(b.p), y = gy + b.y*22, s = 1 + b.y*.07; grondvlek(ctx, x, y, cw*.72*s, .5 - b.til*.2); if(i === snoep && b.til > .04) tekenBeeld(ctx, bot, x, y - 2, cw*.8);
      ctx.save(); ctx.translate(x, y - b.til*ch*.75); ctx.rotate(-b.til*.22); ctx.scale(s, s); const g = ctx.createLinearGradient(-cw/2, 0, cw/2, 0); g.addColorStop(0, '#7c3226'); g.addColorStop(.22, '#d9654c'); g.addColorStop(.4, '#f08a6d'); g.addColorStop(.7, '#c44f39'); g.addColorStop(1, '#6f2a1f');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-cw*.5, -4); ctx.lineTo(-cw*.36, -ch); ctx.quadraticCurveTo(0, -ch*1.1, cw*.36, -ch); ctx.lineTo(cw*.5, -4); ctx.quadraticCurveTo(0, ch*.14, -cw*.5, -4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.ellipse(0, -ch, cw*.35, ch*.06, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(60,15,8,.35)'; ctx.lineWidth = cw*.03; for(const h of [.2, .3]){ const r = cw*(.5 - .14*h); ctx.beginPath(); ctx.moveTo(-r, -ch*h); ctx.quadraticCurveTo(0, -ch*h + ch*.13, r, -ch*h); ctx.stroke(); } ctx.restore(); });
    tekst(ctx, fase === 'toon' ? 'Onthoud waar het snoepje ligt' : fase === 'ruil' ? 'Blijf kijken...' : fase === 'kies' ? 'Waar ligt het? Tik!' : keus === snoep ? 'Ja!' : 'Helaas, daar lag het', W/2, H*.16, 22, fase === 'kies' ? '#ffe066' : '#fff');
    G.score(`<span class="pil">Ronde ${Math.min(5, ronde + 1)}/5</span><span class="pil">★ ${goed}</span>`);
  });
  G.cv.onpointerdown = e => { if(fase !== 'kies') return; const a = G.punt(e); let i = 0; bek.forEach((b, j) => { if(Math.abs(px(b.p) - a.x) < Math.abs(px(bek[i].p) - a.x)) i = j; }); if(a.y < G.H()*.55) return; keus = i; fase = 'open';
    if(i === snoep){ goed++; SFX.speel('pling'); setTimeout(() => SFX.speel('hap'), 300); sterretjes(px(bek[i].p), G.H()*.75); } else SFX.speel('bonk'); G.na(1.6, volgende); };
  if(TEST) G.kijk = () => ({fase, x:bek[snoep] && px(bek[snoep].p), ronde});
  volgende();
}

// ---------- 5. trainen met gebaren ----------
// Maak het gebaar, kijk wat hij doet en beloon op het goede moment (binnen een seconde). Doet hij iets anders? Dan niets zeggen.
const GEBAAR = {
  naam:['tik','Tik op zijn neus: "Kijk eens!"'], zit:['op','Veeg omhoog'], hier:['neer','Veeg naar je toe'], af:['neer','Veeg omlaag'], mand:['zij','Veeg opzij'],
  lijn:['zij','Veeg opzij'], blijf:['hou','Houd je hand stil op het scherm'], los:['tik','Tik met je open hand'], poot:['tik','Tik met je open hand'], rol:['rond','Maak een rondje']
};
function spelTrain(o, klaar){
  const id = o.kunst, K = KUNSTJES[id], [geb, gebTxt] = GEBAAR[id], bg = laadArt('bg_kamer'), B = {}; for(const p of ['staan','zit','lig','ren']) B[p] = hondImg(o, p);
  const hand = laadArt('ic_hand'), palm = laadArt('ic_palm'), BEURT = 6;
  const start = ['naam','los','poot'].includes(id) ? 'lig' : id === 'blijf' ? 'zit' : 'staan', doelP = {naam:'zit', zit:'zit', hier:'staan', af:'lig', mand:'staan', lijn:'staan', blijf:'zit', los:'zit', poot:'zit', rol:'lig'}[id];
  const beweegt = ['hier','mand','lijn'].includes(id);
  let beurt = 0, punten = 0, fase = 'wacht', spoor = null, pose = start, tDoe = 0, juist = false, perfect = 0, ver = beweegt ? 1 : 0, klaarAf = 0, houT = 0, ring = 0, fout = 0;
  const slim = clamp(.5 + (o.kan||0)/100*.38 + (o.leer||3)*.03 - (o.koppig||3)*.015, .45, .94);
  function nieuw(){ if(beurt >= BEURT){ const d = punten/(BEURT*3), st = d >= .8 ? 3 : d >= .55 ? 2 : d >= .3 ? 1 : 0; return G.stop({sterren:st, deel:d}, [`${perfect} keer precies op tijd beloond`, fout ? `${fout} keer een verkeerd kunstje beloond` : 'Nooit het verkeerde beloond', '<span class="eindtip"><b>Onthoud:</b> beloon binnen een seconde. Anders weet hij niet waarvoor het was.</span>'], 'Goed getraind!'); }
    fase = 'gebaar'; pose = start; ver = beweegt ? 1 : 0; houT = 0; }
  function gedaan(){ fase = 'denkt'; SFX.speel('klik'); G.na(rnd(.5, 1.5), () => { juist = kans(slim) || beurt === 0; fase = 'doet'; tDoe = 0; pose = juist ? doelP : pick(['staan','zit','lig'].filter(p => p !== doelP && p !== start).concat('staan')); if(!juist && pose === start) pose = start === 'staan' ? (doelP === 'lig' ? 'zit' : 'lig') : 'staan'; if(juist && !beweegt) klank('veeg'); }); }
  function klik(){ // de knop "Goed zo!"
    if(fase === 'denkt' || fase === 'gebaar'){ if(fase === 'denkt'){ miniMsg('Te vroeg! Hij heeft nog niks gedaan.', 1200); punten = Math.max(0, punten - 1); SFX.speel('bonk'); } return; }
    if(fase !== 'doet') return; const W = G.W(), H = G.H();
    if(!juist){ fout++; SFX.speel('bonk'); miniMsg(`Oeps! Dat was geen "${K.naam.toLowerCase()}". Nu leert hij het verkeerde.`, 1900); }
    else { const p = tDoe < .75 ? 3 : tDoe < 1.3 ? 2 : 1; punten += p; if(p === 3) perfect++; pop(W/2, H*.42, ['','Beetje laat','Goed!','Precies op tijd!'][p], ['','#fff','#c8f7a0','#ffe066'][p]); SFX.speel('pling'); setTimeout(() => SFX.speel('hap'), 250); if(p === 3) sterretjes(W/2, H*.5); }
    beurt++; fase = 'wacht'; G.na(juist ? 1.1 : 1.9, nieuw);
  }
  const G = spelBasis(`${K.naam}`, klaar, (G, dt) => {
    const {ctx} = G, W = G.W(), H = G.H(); achtergrond(G, bg, .6, .6);
    if(fase === 'doet'){ tDoe += dt; if(beweegt && juist) ver = Math.max(0, ver - dt*2.2);
      if(tDoe > 2.1){ beurt++; fase = 'wacht'; if(juist){ miniMsg('Te laat! Hij weet niet meer waarvoor.', 1300); } else { punten += 3; pop(W/2, H*.4, 'Goed gewacht!', '#c8f7a0'); SFX.speel('pling'); miniMsg('Hij deed iets anders. Niet belonen, gewoon nog eens proberen.', 1700); } G.na(1.6, nieuw); } }
    if(fase === 'gebaar' && geb === 'hou' && spoor){ houT += dt; if(houT > 1){ spoor = null; gedaan(); } }
    const w = Math.min(W*.74, 400)*hondMaat(o)*(1 - ver*.34), hx = W/2 + (id === 'mand' || id === 'lijn' ? -ver*W*.2 : 0), hy = H*(.735 - ver*.1), b = B[beweegt && juist && fase === 'doet' && ver > 0 ? 'ren' : pose];
    grondvlek(ctx, hx, hy, w*.46); ctx.save(); ctx.translate(hx, hy); const denk = fase === 'denkt' ? Math.sin(G.t*5)*.02 : 0; if(id === 'rol' && fase === 'doet' && juist){ ctx.translate(0, -w*.22); ctx.rotate(Math.min(1, tDoe/.7)*Math.PI*2); ctx.translate(0, w*.22); } ctx.rotate(denk); tekenBeeld(ctx, b, 0, 0, w*(pose === 'zit' && b === B.zit ? .82 : 1)); ctx.restore();
    if(id === 'poot' && fase === 'doet' && juist && palm.ok) ctx.drawImage(palm.el, hx + w*.2, hy - w*.34, w*.3, w*.3*palm.h/palm.w);
    // gebaar voordoen
    if(fase === 'gebaar'){ tekst(ctx, gebTxt, W/2, H*.2, 21, '#ffe066'); if(hand.ok && !spoor){ const u = (G.t*.75)%1, s = Math.min(W*.27, 124), e = u*u*(3-2*u); let x = W*.78, y = H*.5; if(geb === 'op') y += (0.5 - e)*H*.2; if(geb === 'neer') y += (e - .5)*H*.2; if(geb === 'zij') x += (e - .5)*W*.3 - W*.08; if(geb === 'rond'){ x += Math.cos(u*6.28)*W*.1 - W*.06; y += Math.sin(u*6.28)*W*.1; } const k = geb === 'tik' ? 1 - .12*Math.abs(Math.sin(u*6.28)) : 1; ctx.globalAlpha = geb === 'hou' || geb === 'tik' ? .95 : Math.min(1, 4*u, 4*(1-u)); ctx.drawImage(hand.el, x - s/2*k, y - s*.7*k, s*k, s*k*hand.h/hand.w); ctx.globalAlpha = 1; } }
    if(spoor && spoor.p.length > 1){ ctx.strokeStyle = 'rgba(255,240,170,.85)'; ctx.lineWidth = 9; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); spoor.p.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
    if(spoor && geb === 'hou' && fase === 'gebaar'){ const q = spoor.p[0]; ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(q.x, q.y, 46, -1.57, -1.57 + 6.28*Math.min(1, houT)); ctx.stroke(); }
    if(fase === 'denkt') tekst(ctx, 'Kijk goed wat hij doet...', W/2, H*.2, 21);
    if(fase === 'doet') tekst(ctx, `Is dit "${K.naam.toLowerCase()}"?`, W/2, H*.2, 21, '#ffe066');
    G.score(`<span class="pil">Beurt ${Math.min(BEURT, beurt + 1)}/${BEURT}</span><span class="pil">★ ${punten}</span>`);
    if(beurt === 0 && fase === 'gebaar') uitlegKaart(ctx, W, H*.24, ['1. Maak het gebaar.', '2. Doet hij het? Tik snel "Goed zo!"', '3. Doet hij iets anders? Niets doen.']);
  });
  G.cv.onpointerdown = e => { if(fase !== 'gebaar') return; spoor = {p:[G.punt(e)]}; houT = 0; try{ G.cv.setPointerCapture(e.pointerId); }catch(_){} };
  G.cv.onpointermove = e => { if(spoor){ spoor.p.push(G.punt(e)); if(geb === 'hou' && Math.hypot(spoor.p.at(-1).x - spoor.p[0].x, spoor.p.at(-1).y - spoor.p[0].y) > 40){ spoor = null; miniMsg('Houd je hand stil.', 900); } } };
  G.cv.onpointerup = () => { if(!spoor) return; const p = spoor.p, a = p[0], z = p.at(-1), dx = z.x - a.x, dy = z.y - a.y; spoor = null; if(fase !== 'gebaar') return;
    let lang = 0; for(let i=1;i<p.length;i++) lang += Math.hypot(p[i].x - p[i-1].x, p[i].y - p[i-1].y);
    const ok = geb === 'tik' ? lang < 30 : geb === 'op' ? dy < -45 && Math.abs(dy) > Math.abs(dx) : geb === 'neer' ? dy > 45 && dy > Math.abs(dx) : geb === 'zij' ? Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) : geb === 'rond' ? lang > 200 && Math.hypot(dx, dy) < lang*.35 : false;
    if(ok) gedaan(); else miniMsg(gebTxt + '.', 1100); };
  const kn = $('#mKnop'); kn.innerHTML = '<button class="btn goedzo">Goed zo!</button>'; kn.onpointerdown = e => { e.stopPropagation(); if(e.target.closest('.goedzo')) klik(); };
  if(TEST) G.kijk = () => ({fase, juist, geb, tDoe, beurt, klik});
  nieuw();
}
const KORTSPEL = {snuffel:spelZoek, trek:spelTrek, apport:spelRol, puzzel:spelBeker, ren:(o, k) => startLoop({...o, route:'veld', tik:true, min:5, poep:false, blaas:30, jacht:0, trek:3, weer:'droog', oefen:true}, r => k({...r, afgebroken:!r.sterren && !r.snoep}))};
