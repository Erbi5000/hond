'use strict';
// ===== UITLATEN (van achteren, 3 stroken) =====
// Drie dingen wisselen elkaar af:
//  1. stukken met hindernissen en botjes (PATRONEN, steeds moeilijker);
//  2. wandelmomenten: iets wat je op een echte wandeling ook meemaakt, met een keuze (MOMENTEN);
//  3. een opdracht per wandeling (OPDRACHTEN).
// Drie plekken: straat, park en losloopveld (zonder lijn).

// Rijen van ver naar dichtbij gelezen als [links, midden, rechts].
// . niets · b botje · B botje hoog (springen) · o laag (springen of opzij) · X hoog (opzij) · g bal · d duif
const PATRONEN = [
  [ // rustig begin
    ['b..','b..','b..','.X.'], ['.b.','.b.','.b.','X..'], ['b..','.b.','..b','.o.'], ['.o.','.B.','.b.','.b.'],
    ['X..','X.b','..b','..b'], ['..b','..b','o.b','X..'], ['d..','.b.','.b.','..X']
  ],
  [ // lekker op gang
    ['X.X','.b.','.b.','.b.','o.o'], ['ooo','BBB','...','b..','b..'], ['X..','b..','b.X','...','..X','.b.'], ['.X.','b.b','b.b','.X.'],
    ['Xo.','.B.','.b.','..X','b..'], ['d.d','.b.','.b.','oXo'], ['..X','.b.','X.b','..b','.o.','.B.']
  ],
  [ // spannend
    ['XX.','..b','..b','...','.XX','b..','b..'], ['oXo','B.B','b.b','.X.','...','XoX','.B.'], ['ooo','BBB','...','X.X','.b.','.g.'],
    ['X.o','.bB','.b.','o.X','B..','...','.X.','b.b'], ['dX.','..b','..b','...','ooo','.B.','...','XX.','..g']
  ]
];

const OPDRACHTEN = [
  {id:'botjes', t:n => `Pak ${n} botjes`, n:d => Math.round(d*.42), nu:x => x.snoep},
  {id:'sprong', t:n => `Spring ${n} keer ergens overheen`, n:d => d > 50 ? 6 : 4, nu:x => x.sprongen},
  {id:'combo', t:n => `Pak ${n} botjes op een rij`, n:d => d > 50 ? 12 : 8, nu:x => x.besteCombo},
  {id:'schoon', t:() => 'Bots hoogstens 1 keer', n:() => 1, nu:x => x.bots, om:true}
];

// Wandelmomenten. keuzes: [tekst, uitkomst]. uitkomst: 'goed' | 'fout' | 'kan'
const MOMENTEN = {
  hond:{titel:'Daar zit een andere hond', keuzes:[['Eerst aan het baasje vragen','goed'],['Er meteen naartoe','fout']],
    goed:() => pick(['Het mag! Ze snuffelen even aan elkaar.','Het baasje zegt: liever niet, hij is een beetje bang. Goed dat je het vroeg!']),
    fout:n => `De andere hond gromt en ${n} schrikt.`, tip:'Vraag altijd eerst aan het baasje of jullie hond mag komen kijken.'},
  kat:{titel:'Een kat!', keuzes:[['Rustig zijn naam zeggen','goed'],['Hard aan de lijn trekken','fout']],
    goed:n => `${n} kijkt naar jou in plaats van naar de kat. Snoepje!`,
    fout:n => `Nu trekt ${n} juist nog harder.`, tip:'Trekken maakt het erger. Zeg zijn naam en beloon als hij naar je kijkt.'},
  snuffel:{titel:'Hier ruikt het interessant', keuzes:[['Laat maar snuffelen','goed'],['Doorlopen!','kan']],
    goed:n => `${n} leest met zijn neus wie hier was. Dat maakt hem rustig.`,
    kan:n => `${n} had graag even gesnuffeld.`, tip:'Snuffelen is voor een hond net zo leuk als rennen. Geef hem daar tijd voor.'},
  trek:{titel:'Hij trekt aan de lijn!', keuzes:[['Stilstaan','goed'],['Met hem mee rennen','fout']],
    goed:n => `Jij staat stil, ${n} kijkt om, de lijn wordt slap. Nu gaan jullie verder.`,
    fout:n => `${n} leert nu: trekken werkt!`, tip:'Sta stil als hij trekt. Loop pas door als de lijn slap hangt.'},
  roep:{titel:'Hij rent te ver weg!', keuzes:[['Vrolijk "Hier!" roepen','goed'],['Achter hem aan rennen','fout'],['Boos roepen','fout']],
    goed:n => `Daar komt ${n} aangerend. Feest en een snoepje!`,
    fout:n => `${n} denkt dat het een spelletje is en rent nog harder.`, tip:'Ren je hond niet achterna en word niet boos. Roep vrolijk en beloon hem als hij komt.'}
};

function kiesOpdracht(duur, bus){ const l = OPDRACHTEN.filter(x => x.id !== bus), o = pick(l), n = o.n(duur); return {...o, doel:n, tekst:o.t(n)}; }

// kleine tekeningetjes in dezelfde stijl (in plaats van emoji)
function tekenDruppel(ctx, x, y, r, kleur='#f2c230'){ ctx.fillStyle = kleur; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.bezierCurveTo(x + r*.35, y - r*.35, x + r*.72, y, x + r*.72, y + r*.3); ctx.arc(x, y + r*.3, r*.72, 0, Math.PI); ctx.bezierCurveTo(x - r*.72, y, x - r*.35, y - r*.35, x, y - r); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - r*.25, y + r*.3, r*.13, r*.26, .3, 0, 7); ctx.fill(); }
function tekenDrol(ctx, x, y, r){ ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + r*.06, r*1.05, r*.25, 0, 0, 7); ctx.fill(); const g = ctx.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, '#7d5532'); g.addColorStop(.5, '#6a4526'); g.addColorStop(1, '#3f2814'); ctx.fillStyle = g; for(const [dx,dy,w,h] of [[0,-.2,.9,.3],[.05,-.52,.62,.26],[-.02,-.8,.34,.2]]){ ctx.beginPath(); ctx.ellipse(x + dx*r, y + dy*r, w*r, h*r, 0, 0, 7); ctx.fill(); } }
function tekenHuis(ctx, x, y, r){ ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x + r*.7, y); ctx.lineTo(x + r*.7, y + r*.85); ctx.lineTo(x - r*.7, y + r*.85); ctx.lineTo(x - r*.7, y); ctx.fill(); }
function tekenVlagje(ctx, x, y, r, inhoud){ ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(x, y + 2, r + 1, 0, 7); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - r*.35, y + r*.85); ctx.lineTo(x, y + r*1.45); ctx.lineTo(x + r*.35, y + r*.85); ctx.fill(); inhoud(x, y, r*.62); }

function startLoop(o, klaar){
  const veld = o.route === 'veld', park = o.route === 'park' || veld, tik = !!o.tik;
  const M = miniOpen(tik ? `Rennen met ${esc(o.naam)}` : `Uitlaten met ${esc(o.naam)}`), {ctx, cv} = M;
  fxReset();
  const bgN = veld && ART.has('bg_loop_veld') ? 'bg_loop_veld' : park ? 'bg_loop_park' : 'bg_loop_straat', bg = ART.has(bgN) ? laadArt(bgN) : null;
  // ijking van de foto: verdwijnpunt (vx, vy als deel van de foto), padbreedte per pixel onder de horizon, scheefte van het midden
  const IJK = veld ? {vx:.5, vy:.484, k:.66, skew:0} : park ? {vx:.5, vy:.52, k:.62, skew:0} : {vx:.535, vy:.475, k:.88, skew:-.19};
  const hondA = [1,2].map(i => achterNaam(o, i)).map(n => n ? laadArt(n, o.band) : null);
  const zitB = hondImg(o, 'zit');
  // de andere hond onderweg: een ander ras uit het spel
  const anderRas = pick(RAS_IDS.filter(r => r !== o.ras)), anderK = pick(Object.keys(RASSEN[anderRas].kleuren));
  const ander = {ras:anderRas, kleur:anderK, pup:0, band:pick(['#3b6fd2','#e0a030','#3a9a5a'])}, anderB = hondImg(ander, 'zit');
  const LO = {}; for(const k of ['plas','tak','zak','fiets','duif','kat','blad','snoep','paal','boom','lamp','heg','bak','bal','bank','gras']) if(ART.has('lo_'+k)) LO[k] = laadArt('lo_'+k);
  const hondM = (o.pup > .68 ? .5 : .55) + .45*Math.cbrt(o.kg/34);   // breedte van de hond in meters
  const duur = tik ? 26 : clamp(26 + o.min*1.1, 32, 80);
  const v0 = (o.pup > .68 ? 5.6 : 6.6) + o.trek*.3;                     // meter per seconde
  const lijn = !veld || !!o.lijn;
  const wit = o.weer ? o.weer === 'sneeuw' : SEIZOEN.sneeuw(), weer = o.weer || (wit ? kans(.75) ? 'sneeuw' : 'droog' : kans(.28) ? 'regen' : 'droog'), avond = !!o.avond;
  // de 3D-wereld (wereld.js) ligt onder het doorzichtige tekenvel; zonder WebGL tekent dit bestand alles zelf
  const W3 = wereldMaak(o, veld, park, avond, weer === 'regen', wit);
  if(W3) cv.parentNode.insertBefore(W3.cv, cv);
  const X = {snoep:0, sprongen:0, besteCombo:0, bots:0};
  const opdr = kiesOpdracht(duur, localStorage.getItem('hond.opdracht')); try{ localStorage.setItem('hond.opdracht', opdr.id); }catch(_){}
  let blind = false, t = 0, last = performance.now(), afstand = 0, einde = false, traag = 1;
  const h = {lane:0, x:0, y:0, vy:0, fase:0, z:0};
  let dingen = [], rij = [], rijAf = 8, decor = 0, schud = 0, flits = 0, combo = 0, struikel = 0;
  let stopT = 0, stopSoort = null, plas = false, poep = false, opgeruimd = false, blaas = clamp(o.blaas, 20, 100);
  const moetPoep = !!o.poep && !tik;
  // de stoep ligt in de foto iets scheef: stroken een beetje naar rechts zodat de hond in beeld blijft
  const LX = u => W3 ? u*1.08 : park ? u : u*.84 + .26;
  // ---- het programma van deze wandeling: op welk moment gebeurt er wat
  let ev = null, goed = 0, momenten = 0, tips = [];
  const plan = (() => {
    if(tik) return [{k:'roep', t:duur*.45}];
    const l = ['plas'], keus = veld ? ['hond','roep','snuffel'] : park ? ['hond','snuffel', ...(o.trek >= 3 ? ['trek'] : []), ...(o.jacht >= 3 ? ['kat'] : [])] : ['stoep','snuffel','hond', ...(o.jacht >= 2 ? ['kat'] : []), ...(o.trek >= 3 ? ['trek'] : [])];
    const n = clamp(Math.round(duur/13), 2, 5), rest = [];
    const vast = veld ? ['roep'] : park ? [] : ['stoep'];
    rest.push(...vast, ...keus.filter(k => !vast.includes(k)).sort(() => Math.random() - .5)); rest.length = Math.min(rest.length, n);
    rest.sort(() => Math.random() - .5); if(moetPoep) rest.splice(Math.ceil(rest.length/2), 0, 'poep');
    l.push(...rest);
    const van = 5, tot = duur - 9; return l.map((k, i) => ({k, t: van + (tot - van) * i/Math.max(1, l.length - 1)}));
  })();
  // ---- besturing: vegen links/rechts, tik of veeg omhoog = springen
  let start = null;
  const bezig = () => stopT > 0 || ev && ev.vast;
  const springen = () => { if(h.y <= 0 && !bezig()){ h.vy = 4.7; h.y = .001; } };
  const opzij = d => { if(!bezig()) h.lane = clamp(h.lane + d, -1, 1); };
  cv.onpointerdown = e => { start = {x:e.clientX, y:e.clientY, af:false}; };
  cv.onpointermove = e => { // direct reageren tijdens de veeg voelt sneller dan pas bij loslaten
    if(!start || start.af) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if(Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)){ opzij(Math.sign(dx)); start.af = true; }
    else if(dy < -30){ springen(); start.af = true; }
  };
  cv.onpointerup = () => { if(start && !start.af) springen(); start = null; };
  const toets = e => { if(e.key==='ArrowLeft') opzij(-1); if(e.key==='ArrowRight') opzij(1); if(e.key==='ArrowUp' || e.key===' ') springen(); };
  addEventListener('keydown', toets);
  const knop = $('#mKnop'), N1 = esc(o.naam);
  function zetKnop(html, titel){ const s = (titel ? `<div class="mvraag">${titel}</div>` : '') + html; if(knop.dataset.h !== s){ knop.innerHTML = s; knop.dataset.h = s; knop.classList.toggle('keuze', !!titel); } }
  const wis = () => zetKnop('');
  function punt(soort, tekst, tip){
    momenten++;
    if(soort === 'goed'){ goed++; const p = proj(LX(h.x), 0, 1.1); pop(p.x, p.y, 'Goed gedaan!', '#c8f7a0'); sterretjes(p.x, p.y); SFX.speel('pling'); }
    else { SFX.speel(soort === 'fout' ? 'bonk' : 'klik'); if(tip) tips.push(tip); if(soort === 'fout'){ schud = .3; tril(60); } }
    if(tekst) miniMsg(tekst, 2600);
  }
  function kiezen(k){
    if(!ev) return;
    if(ev.k === 'plas' && k === 'plas'){ stopT = 1.7; stopSoort = 'plas'; plas = true; blaas = 0; h.lane = 1; miniMsg(`${N1} plast tegen de ${park ? 'boom' : 'paal'}. Goed zo!`, 1600); ev.af = true; wis(); return; }
    if(ev.k === 'poep'){
      if(k === 'poep'){ stopT = 99; stopSoort = 'poep'; poep = true; ev.vast = true; ev.wacht = 5; h.lane = -1; zetKnop('<button class="btn" data-k="zak">Opruimen met een zakje</button><button class="btn ghost" data-k="weg">Snel doorlopen</button>', `${N1} heeft gepoept`); }
      if(k === 'zak'){ opgeruimd = true; punt('goed', 'Netjes opgeruimd!'); stopT = .5; ev.vast = false; ev.af = true; wis(); }
      if(k === 'weg'){ punt('fout', 'De poep blijft liggen. Dat is vies voor anderen!', 'Poep ruim je altijd op, ook in het gras.'); stopT = .2; ev.vast = false; ev.af = true; wis(); }
      return;
    }
    if(ev.k === 'stoep') return stoepKies(k);
    const D = MOMENTEN[ev.k]; if(!D || ev.af) return;
    ev.af = true; ev.vast = false; wis(); const tekst = D[k](N1);
    punt(k, tekst, k === 'goed' ? null : D.tip);
    if(k === 'goed'){ stopSoort = ev.k; stopT = {hond:1.7, kat:.4, snuffel:2, trek:1.5, roep:.1}[ev.k];
      if(ev.k === 'snuffel'){ X.snoep += 3; h.lane = -1; } if(ev.k === 'kat' || ev.k === 'roep') X.snoep++; if(ev.k === 'hond') h.lane = -1; h.weg = false; ev.ok = true; }
    else if(k === 'fout'){ combo = 0; if(ev.k === 'roep'){ h.weg = true; setTimeout(() => h.weg = false, 1600); } }
  }
  // oversteken: eerst zitten, dan links en rechts kijken, dan pas gaan
  function stoepKies(k){
    if(k === 'zit' && !ev.zit){ ev.zit = true; ev.vast = true; ev.links = ev.rechts = 0; ev.fiets = kans(.6) ? pick(['links','rechts']) : null; ev.fietsT = 0; SFX.speel('pling'); stoepKnop(); }
    if(k === 'links' || k === 'rechts'){ ev[k] = 1; ev.kijk = k; ev.kijkT = 1.5; SFX.speel('klik'); if(ev.fiets === k && !ev.fietsT){ ev.fietsT = 2.2; miniMsg('Er komt een fiets aan. Even wachten!', 1900); } stoepKnop(); }
    if(k === 'over'){
      const ok = ev.links && ev.rechts && !ev.fietsT;
      punt(ok ? 'goed' : 'fout', ok ? 'Veilig overgestoken. Goed gekeken!' : ev.fietsT ? 'Pas op! Daar was nog een fiets.' : 'Oei, je hebt niet naar beide kanten gekeken.', 'Bij de stoeprand: zitten, naar links en rechts kijken, en pas dan oversteken.');
      ev.vast = false; ev.af = true; wis();
    }
  }
  const stoepKnop = () => zetKnop(`<button class="btn blauw" data-k="links">${ev.links && !(ev.fiets==='links'&&ev.fietsT) ? '✓' : '←'} Links</button><button class="btn" data-k="over">Oversteken</button><button class="btn blauw" data-k="rechts">Rechts ${ev.rechts && !(ev.fiets==='rechts'&&ev.fietsT) ? '✓' : '→'}</button>`, `${N1} zit. Kijk goed!`);
  knop.onpointerdown = e => { e.stopPropagation(); const b = e.target.closest('[data-k]'); if(b && !einde) kiezen(b.dataset.k); };
  $('#mStop').onclick = () => eind(true);
  // ---- soorten (maten in meters)
  const HOOG = park ? (veld ? ['tak2','bank','heg'] : ['bank','zak']) : ['zak','fiets','bak'];
  const LAAG = weer === 'regen' ? ['plas','plas','tak'] : wit ? ['tak'] : ['plas','tak','blad'];
  const MAAT = {plas:{w:1, hh:.12}, tak:{w:1, hh:.3}, blad:{w:.8, hh:.3}, zak:{w:.65, hh:.7}, fiets:{w:.7, hh:1.1}, bak:{w:.65, hh:1.1}, bank:{w:1.1, hh:.9}, heg:{w:.95, hh:.7}, duif:{w:.35, hh:.35, duif:true}, snoep:{w:.38, hh:.3}, bal:{w:.4, hh:.3}};
  function eind(afgebroken){
    if(einde) return; einde = true; miniStop(); M.weg(); if(W3) setTimeout(() => W3.weg(), 0); removeEventListener('keydown', toets);
    X.besteCombo = Math.max(X.besteCombo, combo);
    const gehaald = opdr.om ? X.bots <= opdr.doel && !afgebroken : opdr.nu(X) >= opdr.doel;
    const res = {plas, poep, opgeruimd, snoep:X.snoep, bots:X.bots, afstand:Math.round(afstand), goed, momenten, tips:[...new Set(tips)], opdracht:gehaald, weer};
    if(afgebroken && (o.oefen || !plas && !poep)){ res.sterren = 0; return klaar(res); }
    const s1 = tik || plas && (!moetPoep || poep && opgeruimd), s2 = momenten ? goed/momenten >= .7 : true;
    res.sterren = afgebroken ? 0 : [s1, s2, gehaald].filter(Boolean).length;
    const rec = +(localStorage.getItem('hond.looprecord') || 0); if(X.snoep > rec && !o.oefen) try{ localStorage.setItem('hond.looprecord', X.snoep); }catch(_){}
    const v = ok => `<i class="vk ${ok ? 'ja' : ''}">${ok ? '★' : '☆'}</i>`;
    eindScherm(tik ? 'Uitgerend!' : 'Weer thuis!', res.sterren, [
      tik ? '' : `${v(s1)} ${!plas ? 'Niet geplast onderweg' : moetPoep ? (poep ? (opgeruimd ? 'Geplast en de poep opgeruimd' : 'Poep laten liggen') : 'Geplast, maar niet gepoept') : 'Geplast onderweg'}`,
      `${v(s2)} ${goed} van ${momenten} keer een slimme keuze`,
      `${v(gehaald)} Opdracht: ${opdr.tekst.toLowerCase()}`,
      `<small>${X.snoep} botjes${X.snoep > rec && !o.oefen ? ' (record!)' : ''} · ${X.bots} keer gebotst · ${Math.round(afstand)} meter</small>`,
      res.tips[0] ? `<span class="eindtip"><b>Onthoud:</b> ${res.tips[0]}</span>` : ''
    ].filter(Boolean), () => klaar(res));
  }
  // ---- hindernissen uit de patronen
  function nieuwPatroon(){
    const f = t/duur, n = f < .28 ? 0 : f < .62 ? (kans(.25) ? 0 : 1) : (kans(.4) ? 1 : 2);
    const spiegel = kans(.5); rij = pick(PATRONEN[n]).map(r => spiegel ? [...r].reverse() : [...r]);
  }
  function zetRij(z){
    const r = rij.shift(), laag = pick(LAAG);
    r.forEach((c, i) => { if(c === '.') return; const lane = i - 1;
      const id = c === 'b' || c === 'B' ? 'snoep' : c === 'g' ? 'bal' : c === 'd' ? 'duif' : c === 'o' ? laag : pick(HOOG).replace('tak2','heg');
      dingen.push({id, ...MAAT[id], laag:c === 'o', hoog:c === 'B' ? .95 : .25, z, lane}); });
  }
  function stap(now){
    const echt = Math.min(.05, (now-last)/1000); last = now;
    const keuzeTijd = ev && !ev.af && ev.z < 11 && ev.k !== 'plas' && ev.k !== 'poep';
    traag += ((keuzeTijd ? .42 : 1) - traag) * Math.min(1, echt*5);    // tijd om te lezen en te kiezen
    const dt = echt, ooit = ev && ev.vast;
    if(stopT > 0) stopT -= dt;
    const staat = stopT > 0 || ooit && (ev.k !== 'stoep' || ev.z <= 1.1);
    const v = staat ? 0 : v0 * (1 + t/duur*.45) * traag * (ev && ev.k === 'trek' && !ev.af && ev.z < 12 ? 1.25 : 1);
    if(!staat) t += dt * (keuzeTijd ? .5 : 1);
    const dz = v*dt; afstand += dz;
    h.fase += (staat ? 0 : Math.max(dz, v0*dt*.55)) * (W3 ? 3 : 4.2);
    h.x += (h.lane - h.x) * Math.min(1, dt*13);
    // vooruit rennen (trekken of te ver weg) en weer terug
    const wilZ = ev && !ev.af && ev.k === 'roep' && ev.z < 12 ? 5.5 : h.weg ? 9 : ev && !ev.af && ev.k === 'trek' && ev.z < 12 ? 1.1 : 0;
    h.z += (wilZ - h.z) * Math.min(1, dt*(wilZ ? 1.8 : 3.4));
    if(h.y > 0){ h.vy -= 13.2*dt; h.y += h.vy*dt; if(h.y <= 0){ h.y = 0; h.vy = 0; const p = proj(LX(h.x), h.z); stof(p.x, p.y, 5, park ? '#a9b27a' : '#b7a897'); } }
    // volgende rij hindernissen; rond een wandelmoment blijft de weg vrij
    rijAf -= dz;
    const volgt = plan[0], evDichtbij = ev && ev.z > 14 || volgt && t > volgt.t - 1.1;
    if(rijAf <= 0 && t < duur - 5.5){ if(evDichtbij){ rij = []; rijAf = 1.5; } else { if(!rij.length){ nieuwPatroon(); } zetRij(44); rijAf = rij.length ? 3.3 : 6.5 - t/duur*2; } }
    // nieuw moment
    if(!ev && volgt && t >= volgt.t){ plan.shift(); ev = {k:volgt.k, z:44}; if(W3 && ev.k === 'stoep') ev.z = W3.kruis(44, afstand); rij = []; rijAf = Math.max(rijAf, volgt.k === 'stoep' ? 11 : 7); dingen = dingen.filter(d => d.zij || d.z < 38); }
    if(ev){
      ev.z -= dz; if(ev.kijkT > 0) ev.kijkT -= dt; if(ev.fietsT > 0){ ev.fietsT -= dt; if(ev.fietsT <= 0){ ev.fietsT = 0; ev.fiets = null; miniMsg('De fiets is voorbij.', 1100); stoepKnop(); } }
      if(!ev.af && !ev.vast){
        if(ev.k === 'plas' && ev.z < 11) zetKnop('<button class="btn" data-k="plas">Plasstop!</button>');
        else if(ev.k === 'poep' && ev.z < 11) zetKnop('<button class="btn alt" data-k="poep">Poepstop!</button>');
        else if(ev.k === 'stoep' && ev.z < 11) zetKnop('<button class="btn" data-k="zit">Zit!</button>', 'Een straat! Wat zeg je?');
        else if(MOMENTEN[ev.k] && ev.z < 11){ const D = MOMENTEN[ev.k]; ev.vol = ev.vol || [...D.keuzes].sort(() => Math.random() - .5); zetKnop(ev.vol.map(([tx, u]) => `<button class="btn ${ev.vol.length > 2 ? 'klein' : ''} blauw" data-k="${u}">${tx}</button>`).join(''), D.titel); }
        if(ev.k === 'kat' && ev.z < 9 && !ev.blaf){ ev.blaf = true; SFX.speel('blaf'); }
      }
      if(ev.vast && ev.k === 'poep'){ ev.wacht -= dt; if(ev.wacht <= 0) kiezen('weg'); }
      const grens = ev.k === 'stoep' ? .4 : -.6;
      if(!ev.af && !ev.vast && ev.z < grens){ // niets gekozen
        wis(); ev.af = true;
        if(ev.k === 'plas'){ if(t < duur - 8){ miniMsg(`${park ? 'Boom' : 'Paal'} gemist! Er komt er nog een.`, 1300); plan.unshift({k:'plas', t:t + 1.5}); if(plan[1]) plan[1].t = Math.max(plan[1].t, t + 8); } }
        else if(ev.k === 'poep'){ if(t < duur - 8){ miniMsg(`${N1} moet nog poepen!`, 1300); plan.unshift({k:'poep', t:t + 1.5}); } }
        else if(ev.k === 'stoep') punt('fout', 'Oei! Zomaar de straat op rennen is gevaarlijk.', 'Bij de stoeprand: zitten, naar links en rechts kijken, en pas dan oversteken.');
        else { const D = MOMENTEN[ev.k]; punt('kan', 'Te laat! Kies de volgende keer wat sneller.', D.tip); }
      }
      if(ev.z < (ev.k === 'stoep' ? -9 : -2.5) || ev.af && (ev.k === 'trek' || ev.k === 'roep') && stopT <= 0) ev = null;
    }
    decor -= dz;
    if(decor <= 0 && !W3){
      const W2 = {boom:1.8, lamp:.45, heg:1.5, paal:.25, gras:1.6}, H2 = {boom:3.6, lamp:4, heg:.9, paal:.8, gras:.4};
      const zet = (k, XX) => dingen.push({id:k, zij:true, z:44 + rnd(0,2), X:XX, w:W2[k], hh:H2[k]});
      if(veld){ if(kans(.55)) zet(pick(['gras','gras','boom']), -rnd(3, 5.5)); if(kans(.55)) zet(pick(['gras','gras','boom']), rnd(3, 5.5)); }
      else if(park){ if(kans(.7)) zet(pick(['boom','boom','lamp']), -2.9); if(kans(.7)) zet(pick(['boom','boom','lamp']), 2.9); }
      else { if(kans(.6)) zet('heg', -2.5); if(kans(.7)) zet(pick(['boom','lamp','paal']), 2.7); }
      decor = rnd(2.5, 4.5);
    }
    if(!plas) blaas = Math.min(100, blaas + dt*1.6);
    for(const d of dingen){ d.z -= dz; if(d.duif && d.z < 7 && d.weg === undefined) d.weg = 1; if(d.weg === 1) d.vlieg = (d.vlieg||0) + dt; }
    // botsen
    for(const d of dingen){
      if(d.raak || d.zij || d.vlieg) continue;
      const eet = d.id === 'snoep' || d.id === 'bal';
      if(d.z < h.z + .45 && d.z > h.z - .35 && Math.abs(h.x - d.lane) < .55){
        if(eet){ if(Math.abs(h.y + .25 - d.hoog) < .6){ d.raak = true; combo++; X.besteCombo = Math.max(X.besteCombo, combo); const n = d.id==='bal' ? 3 : combo >= 6 ? 2 : 1; X.snoep += n; flits = .1; SFX.speel('bot'); const pp = proj(LX(h.x), h.z, .9); pop(pp.x, pp.y, d.id==='bal' ? '+3 Bal!' : `+${n}`, d.id==='bal' ? '#ff8f8f' : '#ffe066'); if(combo % 6 === 0) sterretjes(pp.x, pp.y); } continue; }
        if(d.laag && h.y > d.hh*.7){ if(!d.over){ d.over = true; for(const q of dingen) if(q.laag && Math.abs(q.z - d.z) < .1) q.over = true; X.sprongen++; const pp = proj(LX(h.x), h.z, 1.3); pop(pp.x, pp.y, 'Hop!', '#fff'); } continue; }
        if(h.z > .6 || d.over) continue;                                  // tijdens een moment even geen botsingen
        d.raak = true; X.bots++; schud = .3; combo = 0; struikel = .45; SFX.speel(d.id==='plas' ? 'slurp' : 'bonk'); tril(60);
        const pp = proj(LX(h.x), 0, .2);
        if(d.id==='plas'){ stof(pp.x, pp.y, 16, '#a9c4d8'); miniMsg('Plons! Natte poten.', 900); }
        else { stof(pp.x, pp.y, 8, '#c9b79a'); if(!d.laag){ d.om = 1; miniMsg(pick(['Oeps! Opzij vegen.','Boem! Kijk goed vooruit.']), 900); } }
      } else if(eet && !d.mis && d.z < h.z - .4){ d.mis = true; if(Math.abs(h.x - d.lane) < 1.5) combo = combo > 3 ? combo - 1 : combo; }
    }
    dingen = dingen.filter(d => d.z > -3 && !(d.raak && (d.id==='snoep' || d.id==='bal')));
    if(struikel > 0) struikel -= dt;
    if(schud > 0) schud -= dt; if(flits > 0) flits -= dt;
    if(blind) return;
    teken(echt);
    const n = opdr.nu(X), op = opdr.om ? `${n} / max ${opdr.doel}` : `${Math.min(n, opdr.doel)}/${opdr.doel}`, hud = `<span class="pil ${opdr.om ? n > opdr.doel ? 'rood' : '' : n >= opdr.doel ? 'groen' : ''}">${{botjes:'Botjes', sprong:'Sprongen', combo:'Op een rij', schoon:'Gebotst'}[opdr.id]} ${op}</span>`;
    if(stap.hud !== hud){ stap.hud = hud; $('#mScore').innerHTML = hud; }
    if(t >= duur && stopT <= 0 && !(ev && ev.vast)) return eind(false);
    MINI.raf = requestAnimationFrame(stap);
  }
  // ---- tekenen
  let P = null;
  function proj(XX, z, y=0){ if(W3 && P){ const q = W3.naarScherm(XX, y, z); return {x:q.x, y:q.y, s:q.ppm/P.ppm}; } if(!P) return {x:0, y:0, s:1}; const s = P.D/(z + P.D), gy = P.hy + (P.fy - P.hy)*s; return {x: P.cx + P.skew*(gy - P.hy) + XX*P.ppm*s, y: gy - y*P.ppm*s, s}; }
  function beeld(b, XX, z, w, y=0, emo){
    const p = proj(XX, z, y), pw = w*P.ppm*p.s;
    if(b && b.ok){ tekenBeeld(ctx, b, p.x, p.y, pw); return; }
    if(emo){ ctx.font = `${Math.round(pw)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(emo, p.x, p.y); ctx.textAlign = 'left'; }
  }
  // zachte schaduw op de grond, zodat dingen echt op de stoep staan
  function vlek(x, y, r, a){ if(!(r > 0)) return; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(10,12,8,${a})`); g.addColorStop(.6, `rgba(10,12,8,${a*.55})`); g.addColorStop(1, 'rgba(10,12,8,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, .24); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore(); }
  function schaduw(d, XX){
    if(d.id === 'plas' || d.vlieg || d.z > 26) return;
    const p = proj(XX, d.z), zweef = d.id === 'snoep' || d.id === 'bal', w = d.w*P.ppm*p.s;
    vlek(p.x + w*.06, p.y, w*(zweef ? .4 : d.id === 'lamp' ? .8 : .62), zweef ? .22 : .42);
  }
  function tekenDing(d0){ let d = d0;
    const b = LO[d.id], X = d.zij ? d.X : LX(d.lane);
    const FW = {bal:.4, plas:1, tak:1, zak:.6, fiets:.55, duif:.35, kat:.45, blad:.75, snoep:.4, paal:.22, boom:1.7, lamp:.5, heg:1.5, bak:.6, bank:1.3, gras:1.6};
    if(b && b.ok && FW[d.id]) d = {...d, w: FW[d.id]};
    schaduw(d, X);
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

  const GANG = veld ? {wl:7, wr:7, Lg:5, Lw:14, Zf:30, Hw:0, geenWand:true, tegel:true} : park ? {wl:2.25, wr:2.25, Lg:1.4, Lw:14, Zf:34, Hw:0, geenWand:true} : {wl:1.95, wr:3.4, Lg:1.25, Lw:14, Zf:30, Hw:4.5};
  // ---- bewegende omgeving: de foto als 'gang' (grond + twee wanden), herhaald in de diepte.
  // Elke pixel wordt opnieuw geprojecteerd met de afgelegde afstand, zodat stoep, heggen, huizen en bomen echt langs je heen schuiven.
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
      // open veld: de rij gespiegeld herhalen tot de rand van het scherm
      if(GANG.tegel){ const b = xr - xl; for(let n=1; n<9; n++){ const l = xl - n*b, r2 = xr + (n-1)*b; if(l + b < 0 && r2 > W) break;
        for(const q of [l, r2]){ if(q > W || q + b < 0) continue; if(n%2){ ctx.save(); ctx.translate(q + b, 0); ctx.scale(-1, 1); ctx.drawImage(img, (xls - x0)/sc, (gys - y0)/sc - sh/2, (xrs - xls)/sc, sh, 0, y, b, rh + .4); ctx.restore(); } else ctx.drawImage(img, (xls - x0)/sc, (gys - y0)/sc - sh/2, (xrs - xls)/sc, sh, q, y, b, rh + .4); } } }
    };
    for(let y = Math.ceil(hy + 2); y < H; y += rh){
      const s = (y + rh/2 - hy)/F, z = Z(s); if(z > Zf) continue;
      const u = (((z + afstand - zg1) % Lg) + Lg) % Lg, zs = zg1 + u, f = fade(z);
      rij(y, s, zs, f);
      if(u < Lg*CF) rij(y, s, zs + Lg, f*(1 - u/(Lg*CF)));
    }
    ctx.globalAlpha = 1;
  }

  function vierkant(xa, xb, za, zb, kleur){ za = Math.max(za, -2.6); zb = Math.max(zb, -2.6); if(zb <= za) return; const a = proj(xa, za), b = proj(xb, za), c = proj(xb, zb), d = proj(xa, zb); ctx.fillStyle = kleur; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill(); }
  function tekenStraat(z){ // dwarsstraat met zebrapad
    ctx.globalAlpha = clamp((46 - z)/9, 0, 1);
    vierkant(-9, 12, z + 1.5, z + 1.75, '#b9b6ae'); vierkant(-9, 12, z + 1.75, z + 5.6, '#5a5c5f'); vierkant(-9, 12, z + 1.75, z + 2.1, 'rgba(0,0,0,.18)');
    for(let i=-3;i<=5;i++) vierkant(i*.62 - .17, i*.62 + .17, z + 2.2, z + 5.2, 'rgba(238,236,228,.88)');
    vierkant(-9, 12, z + 5.6, z + 5.85, '#c4c1b9'); ctx.globalAlpha = 1;
  }
  function lijntje(x0, y0, x1, y1, slap){ // lijn van jouw hand naar het tuigje, dichtbij dikker
    const n = 16, mx = (x0 + x1)/2, my = (y0 + y1)/2 + slap; ctx.lineCap = 'round'; let px = x0, py = y0;
    for(const [k, kl] of [[1.5, 'rgba(0,0,0,.35)'], [0, o.band || '#d23b3b']]){ px = x0; py = y0; ctx.strokeStyle = kl;
      for(let i=1;i<=n;i++){ const u = i/n, x = (1-u)*(1-u)*x0 + 2*u*(1-u)*mx + u*u*x1, y = (1-u)*(1-u)*y0 + 2*u*(1-u)*my + u*u*y1; ctx.lineWidth = 6.5 - 4.5*u + k; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); px = x; py = y; } }
  }
  const regen = Array.from({length:70}, () => [Math.random(), Math.random(), rnd(.6, 1.3)]);
  function teken(dt){
    const W = M.W(), H = M.H();
    if(W3) return teken3(W, H, dt);
    ctx.save(); if(schud > 0) ctx.translate(rnd(-3,3), 0);
    if(bg && bg.ok){
      const sc = Math.max(W/bg.w, H/bg.h), bw = bg.w*sc, bh = bg.h*sc;
      const x0 = clamp(W/2 - IJK.vx*bw, W - bw, 0), y0 = clamp(H*.47 - IJK.vy*bh, H - bh, 0);
      const hy = y0 + IJK.vy*bh, fy = hy + .74*(H - hy);
      P = {cx: x0 + IJK.vx*bw, hy, fy, D: 3.2, ppm: IJK.k*(fy - hy)/1.75, skew: IJK.skew, foto: true, x0, y0, sc, bw, bh};
      ctx.drawImage(bg.el, x0, y0, bw, bh);
      tekenGang(W, H);
    } else {
      P = {cx: W/2, hy: H*.40, fy: H*.86, D: 3.2, ppm: Math.min(W*.3, H*.16), skew: 0};
      ctx.fillStyle = '#b9d6ea'; ctx.fillRect(-5, 0, W+10, P.hy); ctx.fillStyle = '#7cab52'; ctx.fillRect(-5, P.hy, W+10, H);
      vierkant(-1.75, 1.75, -2.6, 60, park ? '#d8c9a8' : '#b9a089');
    }
    if(ev && ev.k === 'stoep') tekenStraat(ev.z);
    const ver = dingen.filter(d => d.z > h.z + .2).sort((a,b) => b.z - a.z), dicht = dingen.filter(d => d.z <= h.z + .2).sort((a,b) => b.z - a.z);
    const evNa = ev && ev.z <= h.z;
    let evGetekend = false;
    const vlag = (XX, y, inhoud) => { if(ev.z > 32 || ev.z < .5) return; const p = proj(XX, ev.z, y), r = clamp(34*p.s, 13, 26); tekenVlagje(ctx, p.x, p.y - r*1.5 + Math.sin(performance.now()/220)*3, r, inhoud); };
    const tekenEv = () => {
      evGetekend = true; if(!ev) return; const z = ev.z; ctx.globalAlpha = clamp((46 - z)/9, 0, 1);
      if(ev.k === 'plas'){ const k = park ? 'boom' : 'paal'; tekenDing({id:k, zij:true, X:1.85, z, w:park ? 1.8 : .3, hh:1}); if(!ev.af) vlag(1.85, park ? 2.9 : .95, (x,y,r) => tekenDruppel(ctx, x, y, r)); }
      if(ev.k === 'poep'){ if(!veld && LO.gras) beeld(LO.gras, -1.8, z, 1.6); if(!poep) vlag(-1.6, .7, (x,y,r) => tekenDrol(ctx, x, y + r*.5, r*.8)); }
      if(ev.k === 'snuffel'){ if(LO.gras) beeld(LO.gras, -1.75, z, 1.7); if(LO.blad) beeld(LO.blad, -1.5, z - .2, .6); for(let i=0;i<3;i++){ const p = proj(-1.6 + i*.22, z, .5 + i*.12 + Math.sin(performance.now()/400 + i)*.08); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, 5*p.s); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(p.x + 12*p.s, p.y - 14*p.s, p.x - 12*p.s, p.y - 28*p.s, p.x + 4*p.s, p.y - 44*p.s); ctx.stroke(); } }
      if(ev.k === 'hond'){ const p = proj(-1.6, z); vlek(p.x, p.y, .6*P.ppm*p.s, .4); beeld(anderB, -1.6, z, 1.05); }
      if(ev.k === 'kat'){ const X0 = park ? -1.8 : -2.0, p = proj(X0, z); vlek(p.x, p.y, .32*P.ppm*p.s, .4); beeld(LO.kat, X0, z, .58, 0, '🐈'); }
      ctx.globalAlpha = 1;
    };
    const tekenHond = () => {
      const hp = proj(LX(h.x), h.z), hw = hondM*P.ppm*hp.s, lift = h.y*P.ppm*hp.s, stil = stopT > 0 || ev && ev.vast && (ev.k !== 'stoep' || ev.z <= 1.1);
      const loop = !stil && h.y <= 0, bob = loop ? Math.abs(Math.sin(h.fase))*hw*.05 : 0;
      vlek(hp.x, hp.y, hw*.5*(1 - Math.min(.35, h.y*.3)), .5 - Math.min(.25, h.y*.2));
      let nek;
      const zit = stil && ['poep','trek','kat','hond'].includes(stopSoort) && stopT > 0 || stil && ev && ev.vast;
      if(zit && zitB && zitB.ok){ const s = proj(LX(h.x), h.z), b = zitB; ctx.save(); ctx.translate(s.x, s.y); if(h.lane > 0) ctx.scale(-1, 1); tekenBeeld(ctx, b, 0, 0, hw*1.05); ctx.restore(); nek = {x:s.x, y:s.y - hw*1.05*(b.f||1)*b.h/b.w*.62}; }
      else {
        const b = hondA[(Math.floor(h.fase/Math.PI) % 2 + 2) % 2] || hondA[0];
        const kantel = (h.lane - h.x)*.3 + (struikel > 0 ? Math.sin(struikel*30)*.12 : loop ? Math.sin(h.fase)*.025 : 0);
        if(b && b.ok){ const bw = hw*.72, rek = loop ? 1 + Math.cos(h.fase*2)*.022 : h.y > 0 ? 1.05 : 1, snuf = stil && stopSoort === 'snuffel' ? .9 + Math.sin(performance.now()/90)*.012 : 1;
          ctx.save(); ctx.translate(hp.x, hp.y - lift - bob); ctx.rotate(kantel); ctx.scale(2 - rek, rek*snuf); tekenBeeld(ctx, b, 0, 0, bw); ctx.restore(); nek = {x:hp.x + kantel*bw*.6, y:hp.y - lift - bob - b.h/b.w*bw*.66}; }
        else { tekenAchter(ctx, o, hp.x, hp.y - lift - bob, hw, h.fase, lift); nek = {x:hp.x, y:hp.y - lift - hw*.7}; }
      }
      if(stopT > 0 && stopSoort === 'plas'){ ctx.fillStyle = 'rgba(210,190,70,.55)'; ctx.beginPath(); ctx.ellipse(hp.x + hw*.35, hp.y + 4, hw*.28*(1.9 - stopT), hw*.06, 0, 0, 7); ctx.fill(); }
      if(poep && stopSoort === 'poep' && !opgeruimd && ev && ev.k === 'poep') tekenDrol(ctx, hp.x + hw*.62, hp.y + 4, hw*.13);
      if(lijn){ const strak = ev && !ev.af && (ev.k === 'trek' || ev.k === 'kat') && ev.z < 12; lijntje(W*.56 + (strak ? rnd(-1.5,1.5) : 0), H + 12, nek.x, nek.y, strak ? 0 : stil ? 70 : 34 + Math.sin(h.fase)*5); }
    };
    for(const d of ver){ if(ev && !evNa && !evGetekend && d.z <= ev.z) tekenEv(); ctx.globalAlpha = clamp((46 - d.z)/9, 0, 1); tekenDing(d); } ctx.globalAlpha = 1;
    if(ev && !evNa && !evGetekend) tekenEv();
    tekenHond();
    if(ev && evNa) tekenEv();
    for(const d of dicht){ ctx.globalAlpha = clamp((d.z + 2.6)/1.2, 0, 1); tekenDing(d); } ctx.globalAlpha = 1;
    // avond en regen
    if(avond || weer === 'regen'){
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = avond ? '#5a6596' : '#b9c2cf'; ctx.fillRect(-5, 0, W+10, H); ctx.globalCompositeOperation = 'source-over';
      if(avond){ ctx.globalCompositeOperation = 'lighter'; for(const d of dingen) if(d.id === 'lamp' && d.z > -2 && d.z < 34){ const p = proj(d.X, d.z, 2.55), r = clamp(120*p.s, 8, 120), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(.2, 'rgba(255,190,100,.35)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r*2, r*2); } ctx.globalCompositeOperation = 'source-over'; }
      if(weer === 'regen'){ ctx.strokeStyle = 'rgba(225,235,245,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); for(const r of regen){ r[1] += dt*1.7*r[2]; if(r[1] > 1.05){ r[1] = -.05; r[0] = Math.random(); } const x = r[0]*W, y = r[1]*H; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 20*r[2]); } ctx.stroke(); }
    }
    ctx.restore(); balken(W, H, dt);
  }
  function balken(W, H, dt){
    if(flits > 0){ ctx.fillStyle = `rgba(255,240,150,${flits})`; ctx.fillRect(0, 0, W, H); }
    tekenFX(ctx, dt);
    // kijkrondje bij het oversteken
    if(ev && ev.k === 'stoep' && ev.vast && ev.kijk && (ev.kijkT > 0 || ev.fietsT && ev.fiets === ev.kijk)){
      const r = Math.min(74, W*.19), x = ev.kijk === 'links' ? r + 16 : W - r - 16, y = H*.36;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(x, y, r - 5, 0, 7); ctx.clip();
      if(bg && bg.ok){ const s = bg.w*.42; ctx.save(); if(ev.kijk === 'links'){ ctx.translate(x*2, 0); ctx.scale(-1, 1); } ctx.drawImage(bg.el, bg.w*.42, bg.h*.35, s, s, x - r, y - r, r*2, r*2); ctx.restore(); }
      if(ev.fietsT && ev.fiets === ev.kijk && LO.fiets && LO.fiets.ok){ const g = 1 - ev.fietsT/2.2; tekenBeeld(ctx, LO.fiets, x, y + r*(.35 + g*.55), r*(.22 + g*.5)); }
      ctx.restore();
      ctx.font = '900 16px Nunito, system-ui'; ctx.textAlign = 'center'; const tx = ev.fietsT && ev.fiets === ev.kijk ? 'Wachten!' : 'Vrij!'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(tx, x, y + r + 22); ctx.fillStyle = tx === 'Vrij!' ? '#c8f7a0' : '#ffb0a0'; ctx.fillText(tx, x, y + r + 22); ctx.textAlign = 'left';
    }
    // balken: blaas en de weg naar huis
    const yb = 66;
    if(!tik){ ctx.fillStyle = 'rgba(0,0,0,.4)'; roundRect(ctx, 12, yb, 128, 22, 11); ctx.fill(); ctx.fillStyle = blaas>85?'#e0533e':'#f2c230'; roundRect(ctx, 36, yb + 6, 96*clamp(blaas,8,100)/100, 10, 5); ctx.fill(); tekenDruppel(ctx, 25, yb + 11, 8); }
    ctx.fillStyle = 'rgba(0,0,0,.4)'; roundRect(ctx, W-140, yb, 128, 22, 11); ctx.fill(); ctx.fillStyle = '#9be07a'; roundRect(ctx, W-132, yb + 6, Math.max(10, 96*clamp(t/duur,0,1)), 10, 5); ctx.fill(); tekenHuis(ctx, W-25, yb + 11, 8);
    if(combo >= 4 && !(ev && ev.z < 11 && !ev.af)){ ctx.fillStyle = '#ffe066'; ctx.font = '900 18px Nunito, system-ui'; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 4; const tx = `${combo} op een rij${combo >= 6 ? ' · dubbel!' : ''}`; ctx.strokeText(tx, W/2, 118); ctx.fillText(tx, W/2, 118); ctx.textAlign = 'left'; }
    if(t < 4.2) uitlegKaart(ctx, W, H*.16, [`Opdracht: ${opdr.tekst}`, 'Veeg opzij · tik om te springen', tik ? '' : 'Kies slim als je onderweg iets tegenkomt']);
  }
  // ---- met de 3D-wereld: alleen de lijn, wolkjes en knoppen komen hier nog bovenop
  const hondB = {loop:hondA[0], zit:zitB};
  function teken3(W, H, dt){
    ctx.clearRect(0, 0, W, H); P = P || {ppm:1}; P.ppm = W3.naarScherm(0, 0, 0).ppm; P.W = W;
    const stil = stopT > 0 || ev && ev.vast && (ev.k !== 'stoep' || ev.z <= 1.1), loop = !stil && h.y <= 0;
    const zit = !!(stil && (['poep','trek','kat','hond'].includes(stopSoort) && stopT > 0 || ev && ev.vast)), kantel = (h.lane - h.x)*.22 + (struikel > 0 ? Math.sin(struikel*30)*.12 : 0);
    const plek = dingen.map(d => { d.lx = LX(d.lane); return d; });
    W3.teken({afstand, h:{x:LX(h.x), y:h.y*.95, z:h.z, fase:h.fase, lane:h.lane}, hond:{loop, kantel, snuf:stil && stopSoort === 'snuffel'}, dingen:plek, LO, ev, andere:anderB, dt, schud, t, zit, hondB, breed:hondM});
    if(ev && !ev.af && ev.z < 32 && ev.z > .4){ const vlag = (XX, y, inhoud) => { const p = proj(XX, ev.z, y), r = clamp(26*p.s, 12, 25); tekenVlagje(ctx, p.x, p.y - r*1.5 + Math.sin(performance.now()/220)*3, r, inhoud); };
      if(ev.k === 'plas') vlag(2.35, park ? 1.7 : 1, (x,y,r) => tekenDruppel(ctx, x, y, r)); if(ev.k === 'poep' && !poep) vlag(-1.72, .7, (x,y,r) => tekenDrol(ctx, x, y + r*.5, r*.8)); }
    if(ev && ev.k === 'snuffel' && ev.z > -1 && ev.z < 26) for(let i=0;i<3;i++){ const p = proj(-1.85 + i*.24, ev.z, .5 + i*.1 + Math.sin(performance.now()/400 + i)*.06); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1, 4*p.s); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(p.x + 12*p.s, p.y - 14*p.s, p.x - 12*p.s, p.y - 28*p.s, p.x + 4*p.s, p.y - 44*p.s); ctx.stroke(); }
    const hp = proj(LX(h.x), h.z), hw = hondM*P.ppm*hp.s, b = zit ? hondB.zit : hondB.loop, hh = b && b.ok ? hondM*(zit ? 1.05 : .8)*(b.f||1)*b.h/b.w : hondM, nek = proj(LX(h.x) + kantel*hh*.6, h.z, h.y*.95 + hh*(zit ? .62 : .66));
    if(stopT > 0 && stopSoort === 'plas'){ ctx.fillStyle = 'rgba(200,185,80,.5)'; ctx.beginPath(); ctx.ellipse(hp.x + hw*.45, hp.y + 2, hw*.28*(1.9 - stopT), hw*.09, 0, 0, 7); ctx.fill(); }
    if(poep && stopSoort === 'poep' && !opgeruimd && ev && ev.k === 'poep') tekenDrol(ctx, hp.x + hw*.72, hp.y, hw*.13);
    if(lijn){ const strak = ev && !ev.af && (ev.k === 'trek' || ev.k === 'kat') && ev.z < 12; lijntje(W*.74 + (strak ? rnd(-1.5,1.5) : 0), H + 12, nek.x, nek.y, strak ? 0 : stil ? 90 : 62 + Math.sin(h.fase)*7); }
    if(weer === 'regen') regenen(W, H, dt); else if(weer === 'sneeuw') sneeuwen(W, H, dt);
    balken(W, H, dt);
  }
  // vlokken in de ruimte: ze dwarrelen omlaag en komen naar je toe als je loopt
  const vlokken = weer === 'sneeuw' ? Array.from({length:170}, () => [rnd(-6,6), rnd(0,5.5), rnd(.5,17), rnd(0,7)]) : []; let vlokA = 0;
  function sneeuwen(W, H, dt){ const v = clamp(afstand - vlokA, 0, .6); vlokA = afstand; ctx.fillStyle = '#fff';
    for(const f of vlokken){ f[1] -= dt*(.9 + (f[3]%1)*.5); f[0] += Math.sin(t*1.3 + f[3])*dt*.5; f[2] -= v; if(f[2] < -1.5) f[2] += 18; if(f[1] < 0) f[1] += 5.5;
      const q = proj(f[0], f[2], f[1]); if(q.x < -20 || q.x > W + 20 || q.y < -20 || q.y > H + 20) continue; ctx.globalAlpha = clamp((f[2] + 1.5)/1.5, 0, 1)*(avond ? .75 : .9); ctx.beginPath(); ctx.arc(q.x, q.y, clamp(P.ppm*q.s*.017, .8, 5), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  function regenen(W, H, dt){ ctx.strokeStyle = 'rgba(225,235,245,.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); for(const r of regen){ r[1] += dt*1.7*r[2]; if(r[1] > 1.05){ r[1] = -.05; r[0] = Math.random(); } const x = r[0]*W, y = r[1]*H; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 20*r[2]); } ctx.stroke(); }
  MINI.raf = requestAnimationFrame(n => { last = n; stap(n); });
  if(TEST) startLoop.kijk = () => ({info:W3 && {d:W3.info().calls, tri:W3.info().triangles}, vooruit:(sec, tot) => { blind = true; for(let i=0;i<sec*30 && !einde && !(tot && tot());i++) stap(last + 33); last = performance.now(); blind = false; }, t, duur, ev, plan, h, X, dingen, goed, momenten, kiezen, opdr});
}
