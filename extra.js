'use strict';
// ---------- extra: geluid, dagdoelen, stickers, wolkje, hartjes ----------

// Geluid: alles wordt in de browser gemaakt (geen bestanden nodig).
const SFX = {
  ctx: null,
  aan(){ return localStorage.getItem('hond.geluid') !== '0'; },
  zet(v){ localStorage.setItem('hond.geluid', v ? '1' : '0'); },
  ac(){ if(!this.ctx){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return null; this.ctx = new C(); } if(this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  ruis(c, dur){ const b = c.createBuffer(1, Math.ceil(c.sampleRate*dur), c.sampleRate), d = b.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1; const s = c.createBufferSource(); s.buffer = b; return s; },
  toon(c, t0, f0, f1, dur, type='sine', vol=.2){
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0+dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0+.015); g.gain.exponentialRampToValueAtTime(.001, t0+dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0+dur+.02);
  },
  speel(k){
    if(!this.aan()) return; const c = this.ac(); if(!c) return; const t = c.currentTime;
    try{
      if(k==='blaf'){ // korte waf: zaagtand met dalende toon + ruis door een filter
        const groot = S && R ? R.e.groot : 3, f = 520 - groot*55;
        for(const d of [0, .2]){ if(d && Math.random()<.5) break;
          const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'sawtooth';
          o.frequency.setValueAtTime(f*1.4, t+d); o.frequency.exponentialRampToValueAtTime(f*.8, t+d+.13);
          fl.type = 'bandpass'; fl.frequency.value = f*2.2; fl.Q.value = 1.2;
          g.gain.setValueAtTime(0, t+d); g.gain.linearRampToValueAtTime(.35, t+d+.01); g.gain.exponentialRampToValueAtTime(.001, t+d+.16);
          o.connect(fl).connect(g).connect(c.destination); o.start(t+d); o.stop(t+d+.18);
        }
      }
      if(k==='hart'){ this.toon(c, t, 660, 990, .18, 'sine', .12); this.toon(c, t+.1, 880, 1320, .2, 'sine', .1); }
      if(k==='pling'){ this.toon(c, t, 880, 880, .15, 'triangle', .15); this.toon(c, t+.09, 1320, 1320, .22, 'triangle', .12); }
      if(k==='tada'){ [523,659,784,1047].forEach((f,i) => this.toon(c, t+i*.09, f, f, .32, 'triangle', .14)); }
      if(k==='knor'){ // brokjes: korte klikjes
        for(let i=0;i<7;i++){ const s = this.ruis(c, .03), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 1800; const t0 = t + i*.09 + Math.random()*.03; g.gain.setValueAtTime(.25, t0); g.gain.exponentialRampToValueAtTime(.001, t0+.03); s.connect(fl).connect(g).connect(c.destination); s.start(t0); }
      }
      if(k==='slurp'){ for(let i=0;i<5;i++) this.toon(c, t+i*.11, 300, 180, .09, 'sine', .18); }
      if(k==='woosh'){ const s = this.ruis(c, .35), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(400, t); fl.frequency.exponentialRampToValueAtTime(2400, t+.3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t+.08); g.gain.exponentialRampToValueAtTime(.001, t+.35); s.connect(fl).connect(g).connect(c.destination); s.start(t); }
      if(k==='hap'){ this.toon(c, t, 300, 120, .08, 'square', .12); this.toon(c, t+.07, 260, 100, .08, 'square', .1); }
      if(k==='bonk'){ this.toon(c, t, 160, 60, .22, 'sine', .45); const s = this.ruis(c, .08), g = c.createGain(); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t+.08); s.connect(g).connect(c.destination); s.start(t); }
      if(k==='bot'){ this.toon(c, t, 990, 1480, .09, 'triangle', .12); }
      if(k==='fluit'){ this.toon(c, t, 1500, 2300, .13, 'sine', .09); this.toon(c, t+.17, 1700, 2600, .17, 'sine', .09); }
      if(k==='klik'){ this.toon(c, t, 1200, 900, .05, 'square', .04); }
    }catch(_){}
  }
};
// het eerste tikje zet het geluid aan (browsers eisen een tik)
addEventListener('pointerdown', () => { if(SFX.aan()) SFX.ac(); }, {once:true});

// ---------- dagdoelen ----------
const tel = k => { S.td[k] = (S.td[k]||0) + 1; };
function doelen(){
  return [
    {id:'maal', em:'🍖', naam:'Alle maaltijden', af: (S.td.maal||0) >= maalNodig(), info:`${S.td.maal||0} van ${maalNodig()}`},
    {id:'plas', em:'🌳', naam:'Vaak naar buiten', af: (S.td.plas||0) + (S.td.uit||0) >= (m() < 4 ? 4 : 3), info:`${(S.td.plas||0)+(S.td.uit||0)} van ${m() < 4 ? 4 : 3}`},
    {id:'uit', em:'🦮', naam:'Een wandeling', af: (S.td.uit||0) >= 1},
    {id:'water', em:'💧', naam:'Vers water', af: !!S.td.water},
    {id:'spel', em:'🎾', naam:'Samen spelen', af: (S.td.spel||0) >= 1},
    {id:'train', em:'🎓', naam:'Even trainen', af: (S.td.train||0) >= 1}
  ];
}
function renderDoelen(){
  const el = $('#doelen'); if(!el || !S) return;
  const d = doelen(), n = d.filter(x => x.af).length;
  el.innerHTML = `<button class="doelknop" id="bDoelen"><span class="dl">Vandaag</span>${d.map(x => `<span class="dd ${x.af?'af':''}">${x.em}</span>`).join('')}<span class="dn">${n}/6</span>${S.reeks ? `<span class="rk">🔥${S.reeks}</span>` : ''}</button>`;
  $('#bDoelen').onclick = doelenDlg;
  if(n === 6 && !S.td.top){
    S.td.top = true; S.topdagen = (S.topdagen||0) + 1; save();
    setTimeout(() => { SFX.speel('tada'); confetti(); toast(`⭐ <b>Topdag!</b> Je hebt vandaag alles gedaan voor ${N()}.`); }, 300);
  }
}
function doelenDlg(){
  const d = doelen();
  dlg(`<h2>⭐ Vandaag voor ${N()}</h2><p class="small">Doe alles op één dag, dan is het een <b>topdag</b>. Topdagen achter elkaar geven een reeks 🔥.</p>
    <div class="doellijst">${d.map(x => `<div class="${x.af?'af':''}"><span class="em">${x.em}</span><b>${x.naam}</b><span>${x.af ? '✅' : x.info || ''}</span></div>`).join('')}</div>
    <div class="card"><b>🔥 Reeks: ${S.reeks||0} ${S.reeks===1?'dag':'dagen'}</b> · ⭐ ${S.topdagen||0} topdagen · 🏅 ${Object.keys(S.stickers||{}).length} van ${STICKERS.length} stickers</div>
    <div class="row"><button class="btn ghost" id="bSt">🏅 Stickers</button><button class="btn ghost" onclick="proef()">🏆 Zorgproef</button><button class="btn" onclick="sluit()">Oké</button></div>`);
  $('#bSt').onclick = ev => { ev.stopPropagation(); boek('stickers'); };
}
// aan het eind van een dag: was het een topdag? (aangeroepen in nieuweDag)
function dagAfsluiten(){
  const alles = doelen().every(x => x.af);
  S.reeks = alles ? (S.reeks||0) + 1 : 0;
  if(alles && !S.td.top){ S.topdagen = (S.topdagen||0) + 1; }
  return alles;
}

// ---------- stickers ----------
const STICKERS = [
  ['plas1','🌳','Eerste keer buiten geplast', () => S.stats.plas >= 1],
  ['wandel1','🦮','Eerste wandeling', () => S.stats.wandel >= 1],
  ['wandel10','👟','10 wandelingen', () => S.stats.wandel >= 10],
  ['km5','🗺️','5 kilometer gewandeld', () => S.stats.km >= 5],
  ['bot50','🦴','50 botjes gevonden', () => (S.stats.botjes||0) >= 50],
  ['vang10','🥏','10 keer gevangen', () => (S.stats.vang||0) >= 10],
  ['kunst1','🎓','Eerste kunstje geleerd', () => KUNST_IDS.some(id => (S.k[id]||0) >= 100)],
  ['kunst5','🏆','5 kunstjes geleerd', () => KUNST_IDS.filter(id => (S.k[id]||0) >= 100).length >= 5],
  ['zind','🏠','Zindelijk!', () => S.zind >= 100],
  ['nacht5','🌙','5 droge nachten', () => S.stats.nachtGoed >= 5],
  ['ent','💉','Alle puppy-entingen', () => !!S.ent.e12],
  ['chip','📟','Chip op jouw naam', () => !!S.chip],
  ['cursus','🏫','Op puppycursus', () => !!S.cursus],
  ['top1','⭐','Eerste topdag', () => (S.topdagen||0) >= 1],
  ['reeks3','🔥','3 topdagen op rij', () => (S.reeks||0) >= 3],
  ['reeks7','☄️','7 topdagen op rij', () => (S.reeks||0) >= 7],
  ['band50','💛','Goede vrienden', () => S.bandje >= 50],
  ['band100','💖','Beste vrienden', () => S.bandje >= 99],
  ['weet10','❓','10 vragen goed', () => (S.sterren||0) >= 10],
  ['m3','🎂','3 maanden oud', () => S.lft >= 91],
  ['m6','🎉','Half jaar oud', () => S.lft >= 183],
  ['j1','👑','1 jaar oud', () => S.lft >= 365]
];
function checkStickers(){
  if(!S || !S.naam) return;
  const eerst = !S.stickers; S.stickers = S.stickers || {};
  const nieuw = STICKERS.filter(([id,,,f]) => !S.stickers[id] && f());
  if(!nieuw.length) return;
  nieuw.forEach(([id]) => S.stickers[id] = S.dag); save();
  if(eerst) return; // bestaande hond: stil bijwerken
  const [, em, naam] = nieuw[0];
  setTimeout(() => { SFX.speel('tada'); confetti(); toast(`<span class="stk">${em}</span><br>Nieuwe sticker: <b>${naam}</b>${nieuw.length>1?` (en nog ${nieuw.length-1})`:''}`); }, 350);
}
function stickersHtml(){
  const n = Object.keys(S.stickers||{}).length;
  return `<p class="small">${n} van de ${STICKERS.length} stickers. Verdien ze door goed voor ${N()} te zorgen.</p><div class="stickers">${STICKERS.map(([id,em,naam]) => S.stickers && S.stickers[id] ? `<div class="st"><span>${em}</span><b>${naam}</b><small>dag ${S.stickers[id]}</small></div>` : `<div class="st dicht"><span>${em}</span><b>${naam}</b></div>`).join('')}</div>`;
}

// ---------- confetti ----------
function confetti(){
  const box = document.createElement('div'); box.className = 'confetti';
  const kl = ['#f2c230','#e0703a','#3e9a46','#3a78d4','#ef7fb1','#8a55c9'];
  for(let i=0;i<40;i++){ const s = document.createElement('i'); s.style.left = Math.random()*100+'%'; s.style.background = pick(kl); s.style.animationDelay = Math.random()*.4+'s'; s.style.setProperty('--x', (Math.random()*160-80)+'px'); s.style.setProperty('--r', (Math.random()*720)+'deg'); box.appendChild(s); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
}

// ---------- wolkje boven de hond: wat heeft hij nodig? ----------
function wens(){
  if(!S || S.dd===3 || S.slaapt) return null;
  if(Object.keys(S.ziek).some(k => !S.ziek[k].beh)) return ['vet','🤒'];
  if(S.blaas >= 70) return ['plas','🚽'];
  if(S.buik < 35) return ['eten','🍖'];
  if(S.energie < 25) return ['slaap','😴'];
  if(S.druk >= 70) return ['spel','🎾'];
  if(!S.td.water) return ['water','💧'];
  return null;
}
function hartjes(){
  const h = document.querySelector('#hondLaag .hond'); if(!h) return;
  h.classList.remove('blij'); void h.offsetWidth; h.classList.add('blij'); LEEF.blij(1.2);
  for(let i=0;i<6;i++){ const e = document.createElement('i'); e.className = 'hartje'; e.textContent = pick(['💛','💖','💛','🧡']); e.style.left = (25 + Math.random()*50)+'%'; e.style.animationDelay = (i*.08)+'s'; h.appendChild(e); setTimeout(() => e.remove(), 1600); }
}
