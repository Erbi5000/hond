'use strict';
// Zelf doen (v13, zoals bij Mijn Gekko): verzorgen met je vinger in plaats van met een knop.
// Aaien, borstelen, de voerbak vullen, vers water schenken en een ongelukje opruimen.
// In de test (?test&snel) worden de vingerspelletjes overgeslagen.

let SNEL = /[?&]snel\b/.test(location.search);
const kanDoen = () => !SNEL && $('#sSpel').classList.contains('on') && !!document.querySelector('#scene .hond');

// ---------- geluid erbij ----------
function klank(k){
  if(!SFX.aan()) return; const c = SFX.ac(); if(!c) return; const t = c.currentTime;
  try{
    const ruis = (type, f0, f1, duur, vol, q=1) => { const s = SFX.ruis(c, duur+.05), f = c.createBiquadFilter(), g = c.createGain();
      f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t+duur);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t+duur*.15); g.gain.exponentialRampToValueAtTime(.0001, t+duur);
      s.connect(f).connect(g).connect(c.destination); s.start(t); };
    if(k==='water'){ ruis('bandpass', 700, 1100, .22, .12, 1.4); SFX.toon(c, t, 420+Math.random()*320, 820, .09, 'sine', .04); }
    if(k==='brok') for(let i=0;i<3;i++) SFX.toon(c, t+i*.03+Math.random()*.02, 2200+Math.random()*900, 1500, .025, 'square', .03);
    if(k==='borstel') ruis('bandpass', 2400, 3400, .16, .08, .9);
    if(k==='veeg') ruis('bandpass', 1300, 1900, .14, .08, .8);
    if(k==='pluk') SFX.toon(c, t, 300, 170, .09, 'triangle', .10);
    if(k==='ster') [659, 880, 1175].forEach((f,i) => SFX.toon(c, t+i*.09, f, f, .3, 'sine', .07));
  }catch(e){}
}

// ---------- de laag over de kamer ----------
let doeNu = null;
function doeStart(o){
  doeStop(true); $('#dlg').hidden = true; $('#dlgbox').onclick = null; $('#toast').hidden = true;
  const el = document.createElement('div'); el.id = 'doe';
  el.innerHTML = `<canvas></canvas><div class="gereed ${o.klas||''}">${o.tool}</div><div class="doebalk"><b>${o.tekst}</b><span class="doevul"><i></i></span></div><button class="btn ghost doestop">${o.stop||'Stoppen'}</button>`;
  $('#scene').style.transition = 'none';   // staat de camera nog te rijden, dan meteen op zijn plek
  $('#scenebox').append(el); $('#sSpel').classList.add('doend');
  const sc = $('#scene').getBoundingClientRect(), box = el.getBoundingClientRect(), cv = el.querySelector('canvas'), r = Math.min(devicePixelRatio||1, 2);
  cv.width = box.width*r; cv.height = box.height*r;
  const c = cv.getContext('2d'); c.scale(r, r);
  const tool = el.querySelector('.gereed'), d = doeNu = {o, el, c, tool, box, sc, neer:false, x:box.width*.62, y:box.height*.6, t0:Date.now(), klaar:false, deel:[]};
  const kant = () => tool.classList.toggle('om', d.x > box.width*.66);  // rechts het gereedschap spiegelen, dan blijft het in beeld
  const zet = e => { d.x = e.clientX-box.left; d.y = e.clientY-box.top; kant(); tool.style.left = d.x+'px'; tool.style.top = d.y+'px'; };
  tool.style.left = d.x+'px'; tool.style.top = d.y+'px';
  el.onpointerdown = e => { if(e.target.closest('.doestop')) return; e.preventDefault(); try{ el.setPointerCapture(e.pointerId); }catch(x){} zet(e); d.neer = true; if(!d.klaar && o.neer) o.neer(d); };
  el.onpointermove = e => { const x = d.x, y = d.y; zet(e); if(!d.klaar && o.beweeg) o.beweeg(d, d.x-x, d.y-y); };
  el.onpointerup = el.onpointercancel = () => { if(d.neer && !d.klaar && o.op) o.op(d); d.neer = false; };
  el.querySelector('.doestop').onclick = () => { doeStop(); if(o.gestopt) o.gestopt(); };
  d.klok = setInterval(() => { if(!d.klaar && o.tik) o.tik(d); deeltjes(d); }, 40);
  if(o.begin) o.begin(d);
  return d;
}
function doeStop(stil){
  if(!doeNu) return; clearInterval(doeNu.klok); doeNu.el.remove(); doeNu = null; $('#scene').style.transition = ''; $('#sSpel').classList.remove('doend'); if(!stil) render();
}
const doeVul = (d, f, kleur) => { const i = d.el.querySelector('.doevul i'); i.style.width = clamp(f,0,1)*100+'%'; if(kleur!==undefined) i.style.background = kleur; };
const doeZeg = (d, t) => { const b = d.el.querySelector('.doebalk b'); if(b.dataset.t !== t){ b.dataset.t = t; b.textContent = t; } };
function doeKlaar(d, wacht=600){ if(d.klaar) return; d.klaar = true; doeVul(d, 1, ''); klank('ster'); setTimeout(() => { if(doeNu===d){ doeStop(true); d.o.klaar(); } }, wacht); }
function wijsAan(d, x, y, r){ const e = document.createElement('i'); e.className = 'wijs'; e.style.cssText = `left:${x}px;top:${y}px;width:${r*2}px;height:${r*2}px`; d.el.prepend(e); return e; }
const midden = (d, el) => { const r = el.getBoundingClientRect(); return {x:r.left+r.width/2-d.box.left, y:r.top+r.height/2-d.box.top, w:r.width, h:r.height, l:r.left-d.box.left, t:r.top-d.box.top, el}; };
// de hond zelf: het plaatje, niet het hele vak eromheen
const hondPlek = d => { const e = document.querySelector('#scene .hond .foto:not(.slag) img') || document.querySelector('#scene .hond svg') || document.querySelector('#scene .hond'); return e ? midden(d, e) : null; };
const opHond = (d, g, marge=.06) => g && d.x > g.l + g.w*marge && d.x < g.l + g.w*(1-marge) && d.y > g.t + g.h*.12 && d.y < g.t + g.h*.8;

// Deeltjes op het doek: haren, brokjes, druppels. Ze vallen tot hun eigen bodem.
function deeltjes(d){
  const c = d.c, W = d.box.width, H = d.box.height; c.clearRect(0, 0, W, H);
  d.deel = d.deel.filter(p => p.leef-- > 0);
  for(const p of d.deel){
    if(p.y < p.bodem){ p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .97; if(p.y > p.bodem){ p.y = p.bodem; if(p.weg) p.leef = 0; } }
    c.globalAlpha = Math.min(1, p.leef/12);
    if(p.soort==='haar'){ c.strokeStyle = p.k; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x+p.a*5, p.y-4, p.x+p.a*9, p.y+p.b*3); c.stroke(); }
    else if(p.soort==='brok'){ c.fillStyle = p.k; c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r*.75, p.a, 0, 6.3); c.fill(); }
    else { c.fillStyle = 'rgba(140,200,235,.85)'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.3); c.fill(); }
  }
  c.globalAlpha = 1;
}

// Een venster gaat altijd voor: dan stopt het vingerspel.
const _dlg = dlg;
dlg = function(html, opts){ if(doeNu) doeStop(true); return _dlg(html, opts); };
// De hond even stil laten staan, mooi in beeld, voor aaien en borstelen.
function hondKlaarzetten(pose){ if(typeof pos==='undefined') return; const p = pos || plekken(); pos = {x:clamp(p.x, 44, 60), d:heeft('mand') ? .58 : Math.max(p.d, .84), pose: pose || (p.pose==='lig' ? 'lig' : p.pose), flip:p.flip}; renderHond(false); }

// ---------- aaien ----------
// Rustig over de rug strelen. Te wild en te snel: dan wordt een pup druk (en bijt hij in je hand).
function doeAai(klaar){
  let v = 0, wild = 0, sinds = 0;
  hondKlaarzetten();
  doeStart({tool:`<img class="hand" src="art/ic_hand.webp" alt="">`, klas:'aai', tekst:`Aai ${N()} rustig over ${zijn()} rug`, klaar:() => klaar(true), gestopt:() => klaar(false),
    beweeg:(d, dx, dy) => { if(!d.neer) return; const g = hondPlek(d), a = Math.hypot(dx, dy);
      if(!opHond(d, g)) return doeZeg(d, `Aai over ${N()} heen`);
      wild = wild*.8 + a*.2;
      if(wild > 34){ if(Date.now()-sinds > 900){ sinds = Date.now(); S.druk = clamp(S.druk+2, 0, 100); const h = document.querySelector('#scene .hond'); if(h){ h.classList.remove('blij'); void h.offsetWidth; h.classList.add('blij'); LEEF.blij(.7); } } return doeZeg(d, `Rustiger! Zo wordt ${hij()} wild.`); }
      v += a/(g.w*5); doeVul(d, v); LEEF.aai(a/40);
      doeZeg(d, v < .4 ? 'Lekker zo…' : v < .8 ? `${N()} doet ${zijn()} ogen dicht` : 'Nog heel even…');
      if(Math.random() < a/90) hartjeOp(d);
      if(v >= 1){ doeKlaar(d, 900); }
    }});
}
function hartjeOp(d){ const e = document.createElement('i'); e.className = 'doehart'; e.textContent = pick(['💛','💖','🧡']); e.style.left = d.x+'px'; e.style.top = d.y+'px'; d.el.append(e); setTimeout(() => e.remove(), 1300); }

// ---------- borstelen ----------
// Borstel met de haren mee: van kop naar staart. Er komen plukken haar uit. Jonge pups bijten graag in de borstel.
function doeBorstel(klaar){
  const k = (R.kleuren[S.kleur] && R.kleuren[S.kleur].c.basis) || '#a8733f', veel = E('vacht'), nodig = .7 + (100-S.vacht)/100*.8;
  let v = 0, rust = 0, happen = 0;
  hondKlaarzetten('staan');
  doeStart({tool:`<img src="art/i_borstel.webp" alt="">`, klas:'borstel', tekst:'Borstel in lange halen over de vacht', klaar:() => klaar(true, happen), gestopt:() => klaar(false),
    beweeg:(d, dx, dy) => { if(!d.neer || Date.now() < rust) return; const g = hondPlek(d), a = Math.hypot(dx, dy);
      if(!opHond(d, g, .1)) return doeZeg(d, 'Borstel over de vacht');
      if(Math.abs(dy) > Math.abs(dx)*1.4) return doeZeg(d, 'Met de haren mee: in lange halen opzij');
      v += a/(g.w*6*nodig); doeVul(d, v);
      if(Math.random() < a/40) klank('borstel');
      for(let i=0; i<Math.round(a/6*veel/3); i++) d.deel.push({soort:'haar', k: Math.random()<.3 ? '#e9dcc4' : k, x:d.x+Math.random()*20-10, y:d.y+Math.random()*10, vx:-dx*.05+Math.random()-.5, vy:-Math.random()*1.5, g:.12, bodem:g.t+g.h*(.85+Math.random()*.15), leef:120+Math.random()*60, a:Math.random()*2-1, b:Math.random()*2-1});
      if(S.lft < 130 && !happen && v > .35 && Math.random() < .03){ happen++; rust = Date.now()+1600; const h = document.querySelector('#scene .hond'); if(h){ h.classList.remove('blij'); void h.offsetWidth; h.classList.add('blij'); }
        klank('pluk'); return doeZeg(d, `Hap! ${N()} bijt in de borstel. Even stoppen en wachten tot ${hij()} rustig is…`); }
      doeZeg(d, v < .5 ? (veel >= 4 ? 'Wat een haren!' : 'Mooi zo…') : v < .9 ? 'De vacht gaat glanzen' : 'Bijna klaar');
      if(v >= 1) doeKlaar(d, 900);
    }});
}

// ---------- voerbak en waterbak vullen ----------
// Hou je vinger op de bak. Laat los bij het groene stuk: dat is precies genoeg. Te lang: te veel (of over de rand).
const bakEl = welk => { const l = document.querySelectorAll('#scene .bakken > *'); return l[welk==='water' ? l.length-1 : 0]; };
const KAN = `<svg viewBox="0 0 120 150"><defs><linearGradient id="kanh" x1="0" x2="1"><stop offset="0" stop-color="#dff1fa" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#9cc3d8" stop-opacity=".85"/></linearGradient></defs><g transform="rotate(-8 60 75)"><path d="M14 28 L4 14 L30 22Z" fill="#cfe6f2" stroke="#6f97ad" stroke-width="2"/><rect x="24" y="20" width="74" height="112" rx="14" fill="url(#kanh)" stroke="#6f97ad" stroke-width="3"/><rect x="30" y="64" width="62" height="62" rx="9" fill="#7fc0e6" opacity=".55"/><path d="M98 44 q22 6 18 36 q-4 22 -18 26" fill="none" stroke="#6f97ad" stroke-width="7"/></g></svg>`;
function doeBak(welk, klaar){
  const doel = bakEl(welk); if(!doel || !kanDoen()) return klaar('goed');
  const water = welk==='water'; let v = 0;
  doeStart({tool: water ? KAN : `<img src="art/${ART.has('i_voer') ? 'i_voer' : 'i_voerbak'}.webp" alt="">`, klas: water ? 'kan' : 'zak',
    tekst: water ? 'Hou je vinger op de waterbak. Laat los bij het groene stuk' : 'Hou je vinger op de voerbak. Laat los bij het groene stuk: dat is afgewogen',
    begin:d => { const m = midden(d, doel); d.bx = m.x; d.by = m.y; d.br = Math.max(38, m.w*.7); d.x = m.x; d.y = m.y - m.h*.3; d.tool.style.left = d.x+'px'; d.tool.style.top = d.y+'px'; d.tool.classList.toggle('om', d.x > d.box.width*.66); d.wijs = wijsAan(d, m.x, m.y, d.br); d.el.querySelector('.doevul').classList.add('schenk');
      if(doel.tagName==='IMG'){ d.vol = new Image(); d.vol.src = `art/${ART.has('k_mand') ? (water ? 'k_water' : 'k_voer_vol') : water ? 'i_waterbak_vol' : 'i_voerbak'}.webp`; d.vol.style.cssText = `position:absolute;left:${m.l}px;top:${m.t}px;width:${m.w}px;height:${m.h}px;opacity:0;pointer-events:none`; d.el.prepend(d.vol); } },
    tik:d => {
      if(d.vol) d.vol.style.opacity = clamp(v*1.5, 0, 1);
      const raak = d.neer && Math.hypot(d.x-d.bx, d.y-d.by) < d.br*1.4; d.tool.classList.toggle('giet', !!raak);
      if(!raak){ if(d.neer) doeZeg(d, water ? 'Iets dichter bij de waterbak' : 'Iets dichter bij de voerbak'); return; }
      if(d.wijs){ d.wijs.remove(); d.wijs = null; }
      v += .02; if(Math.round(v/.02) % 3 === 0) klank(water ? 'water' : 'brok');
      const om = d.tool.classList.contains('om') ? -1 : 1;
      for(let i=0;i<(water?2:1);i++) d.deel.push(water ? {soort:'drup', x:d.bx+om*(Math.random()*6-3), y:d.by-d.br*.9, vx:0, vy:1, g:.5, bodem:d.by, r:1.5+Math.random()*1.5, leef:30, weg:true}
        : {soort:'brok', k:pick(['#8a5a2b','#a8703a','#6e4420']), x:d.bx+Math.random()*8-4, y:d.by-d.br*.9, vx:Math.random()*1.4-.7, vy:1, g:.45, bodem:d.by-2+Math.random()*d.br*.25, r:2.4+Math.random()*1.4, leef:400, a:Math.random()*3});
      doeZeg(d, v < .62 ? (water ? 'Nog even doorschenken…' : 'Nog even…') : v < .86 ? 'Nu loslaten!' : 'Stop, stop!'); doeVul(d, v, v < .62 ? (water ? '#58a9d8' : '#c48a4a') : v < .86 ? '#74b43f' : '#dc5138');
      if(v >= 1){ doeZeg(d, water ? 'Oeps, over de rand! De vloer is nat.' : 'Oei, dat is veel te veel voer!'); d.o.klaar = () => klaar('te'); doeKlaar(d, 1000); }
    },
    op:d => { if(v >= .62) doeKlaar(d, 500); else if(v > 0) doeZeg(d, 'Nog niet genoeg. Hou nog eens vast'); },
    klaar:() => klaar('goed'), gestopt:() => klaar(null)});
}

// ---------- een ongelukje opruimen ----------
// Wrijf met de doek over elke plas en poep tot hij weg is.
function doeOpruimen(klaar){
  const vies = () => [...document.querySelectorAll('#scene .plas, #scene .drol')].filter(e => !e.dataset.weg);
  const begin = vies().length; if(!begin || !kanDoen()) return klaar(true);
  vies().forEach(e => e.dataset.vuil = 1);
  doeStart({tool:`<img src="art/ic_spons.webp" alt="">`, klas:'doek', tekst:'Wrijf met de doek over het ongelukje', klaar:() => klaar(true), gestopt:() => klaar(false),
    beweeg:(d, dx, dy) => { if(!d.neer) return; const a = Math.hypot(dx, dy); let raak = false;
      vies().forEach(e => { const m = midden(d, e); if(Math.hypot((m.x-d.x)/Math.max(m.w*.7, 26), (m.y-d.y)/Math.max(m.h*1.4, 22)) > 1) return;
        raak = true; const u = Math.max(0, +e.dataset.vuil - a/260); e.dataset.vuil = u; e.style.opacity = .15 + u*.85; e.style.scale = .5 + u*.5;
        if(u <= 0){ e.dataset.weg = 1; e.style.transition = 'opacity .3s'; e.style.opacity = 0; klank('pluk'); } });
      if(raak && Math.random() < a/50) klank('veeg');
      const los = vies(), rest = los.reduce((s,e) => s + +e.dataset.vuil, 0); doeVul(d, 1 - rest/begin);
      if(raak) doeZeg(d, los.length ? 'Goed zo, blijven wrijven…' : 'Helemaal schoon!');
      if(!los.length) doeKlaar(d, 600);
    },
    tik:d => { if(d.wijs || Date.now()-d.t0 < 4000) return; const e = vies()[0]; if(!e) return; const m = midden(d, e); d.wijs = wijsAan(d, m.x, m.y, Math.max(26, m.w*.6)); }});
}
