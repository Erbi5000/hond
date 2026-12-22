'use strict';
// ===== SEIZOENEN (v23) =====
// Het spel kijkt naar de echte datum: sneeuw en een kerstboom in de winter, bloesem in de lente, gekleurde bladeren in de herfst.
// Testen: ?test&dag=12-25 doet alsof het die dag is.
const vandaag = (d = new Date()) => { const m = /[?&]dag=(\d+)-(\d+)/.exec(location.search); return m ? new Date(d.getFullYear(), m[1]-1, +m[2], d.getHours(), d.getMinutes()) : d; };
const SEIZOEN = {
  nu(d = vandaag()){ return ['winter','winter','lente','lente','lente','zomer','zomer','zomer','herfst','herfst','herfst','winter'][d.getMonth()]; },
  // sneeuw: zeker in de kerstvakantie, verder op ongeveer een op de drie winterdagen (elke dag vast, dus niet ineens weg)
  sneeuw(d = vandaag()){ const m = d.getMonth(), n = d.getDate(); if(m === 11 && n >= 19 || m === 0 && n <= 3) return true; if(this.nu(d) !== 'winter') return false; const x = Math.sin((d.getFullYear()*372 + m*31 + n)*12.9898)*43758.5453; return x - Math.floor(x) < .34; },
  kerst(d = vandaag()){ const m = d.getMonth(), n = d.getDate(); return m === 11 && n >= 6 || m === 0 && n <= 6; },
  vuurwerk(d = vandaag()){ const m = d.getMonth(), n = d.getDate(); return m === 11 && n >= 27 || m === 0 && n <= 2; }
};

// ---------- de kamer: uitzicht uit het raam en de kerstboom ----------
// ruitjes in de kamerfoto (1200 x 1317), het raamwerk zelf blijft zoals het is
const RUIT = {b:1200, h:1317, x:880, y:0, w:320, hh:580, vak:[[40,95,122,79,121,195,44,208],[128,77,213,62,210,182,127,193],[44,211,120,200,118,313,42,320],[126,200,209,189,206,308,124,314],[36,340,111,334,110,447,35,447],[120,333,205,328,203,446,117,446],[35,455,109,453,107,565,34,563],[117,453,202,453,200,569,115,567],[267,52,320,40,320,166,264,171],[263,178,320,173,320,299,260,301],[261,320,320,317,320,443,258,443],[258,453,320,451,317,522,264,524,272,571,256,571]]};
const LAMPJES = [[88.1,79.1],[83.6,81.8],[53.2,82.3],[21.3,81.4],[13.3,76.8],[80.7,73.7],[64.0,72.9],[36.0,73.5],[18.1,69.7],[80.1,64.4],[75.5,65.1],[57.1,64.5],[33.2,65.0],[18.3,62.6],[78.3,56.9],[70.6,57.9],[52.5,56.8],[32.4,54.7],[20.9,53.1],[71.3,49.1],[58.0,48.2],[39.8,47.9],[29.0,46.9],[72.0,42.3],[67.8,42.2],[54.5,41.3],[40.5,40.9],[29.8,38.2],[69.5,33.9],[63.2,34.4],[51.8,32.7],[39.5,31.7],[34.5,31.5],[63.4,27.7],[61.3,25.6],[55.0,24.9],[45.2,24.5],[40.5,23.6],[40.9,23.7],[60.1,20.4],[58.1,18.6],[52.1,17.7],[46.5,18.1],[43.6,15.5],[45.0,15.6],[49.2,15.4],[52.9,15.0],[54.2,13.9]];
const BOOM = {l:41.5, t:15.5, b:29.6, vorm:760/481};   // plek van de kerstboom in procenten van de kamer
const SZ = {foto:null, kijk:{}, vlok:null, raf:0};
function ruitPad(c){ c.beginPath(); for(const v of RUIT.vak){ c.moveTo(v[0], v[1]); for(let i=2;i<v.length;i+=2) c.lineTo(v[i], v[i+1]); c.closePath(); } }
// het uitzicht: de tuin uit de foto, met sneeuw of in het donker
function uitzicht(tijd, sneeuw){
  if(!tijd && !sneeuw || !SZ.foto) return null;
  const k = tijd + (sneeuw ? 's' : ''); if(SZ.kijk[k]) return SZ.kijk[k];
  const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently:true}); c.width = RUIT.w; c.height = RUIT.hh; c.className = 'uitzicht';
  x.drawImage(SZ.foto, RUIT.x, RUIT.y, RUIT.w, RUIT.hh, 0, 0, RUIT.w, RUIT.hh);
  if(sneeuw){ const d = x.getImageData(0, 0, RUIT.w, RUIT.hh), p = d.data;
    for(let y=0;y<RUIT.hh;y++) for(let i=0;i<RUIT.w;i++){ const o = (y*RUIT.w + i)*4, r = p[o], g = p[o+1], b = p[o+2], l = (r*.3 + g*.59 + b*.11)/255, groen = clamp((g - Math.max(b, r - 6))/26, 0, 1);
      const grond = clamp((y - 505)/10, 0, 1), sn = Math.max(grond, groen*.35 + .15), diep = 1 - (1 - l)*(1.5 - grond), f = clamp(diep*(1 - sn) + (.86 + (l - .85)*.7)*sn, 0, 1);
      p[o] = f*222; p[o+1] = f*231; p[o+2] = f*243; } x.putImageData(d, 0, 0); }
  if(tijd){ x.globalCompositeOperation = 'multiply'; const g = x.createLinearGradient(0, 60, 0, 570); if(tijd === 'nacht'){ g.addColorStop(0, '#141c3c'); g.addColorStop(1, '#2a3560'); } else { g.addColorStop(0, '#2c3a6b'); g.addColorStop(.6, '#5a5f94'); g.addColorStop(1, '#6a6fa4'); } x.fillStyle = g; x.fillRect(0, 0, RUIT.w, RUIT.hh); x.globalCompositeOperation = 'source-over';
    if(tijd === 'nacht' && !sneeuw){ x.fillStyle = 'rgba(255,255,240,.85)'; for(let i=0;i<34;i++){ x.globalAlpha = .3 + (i*37%10)/14; x.fillRect((i*83 + 20)%315, 45 + (i*59)%240, 1.6, 1.6); } x.globalAlpha = 1; }
    // het huis van de buren: licht achter een raampje
    x.fillStyle = 'rgba(255,205,120,.95)'; x.fillRect(150, 391, 5, 14); x.fillRect(195, 392, 4, 12); }
  // alleen de ruitjes overhouden, met een zachte rand
  const m = document.createElement('canvas'); m.width = RUIT.w; m.height = RUIT.hh; const mx = m.getContext('2d'); mx.filter = 'blur(.8px)'; mx.fillStyle = '#000'; ruitPad(mx); mx.fill(); mx.filter = 'none';
  x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over';
  return SZ.kijk[k] = c;
}
const raamVak = e => { e.style.cssText = `left:${RUIT.x/RUIT.b*100}%;top:0;width:${RUIT.w/RUIT.b*100}%;height:${RUIT.hh/RUIT.h*100}%`; return e; };
// zet alles in een vak met de maat van de kamerfoto; tijd = '', 'avond' of 'nacht'
function seizoenKamer(vak, tijd){
  if(!SZ.foto){ const f = new Image(); f.onload = () => { SZ.foto = f; if(vak.isConnected) seizoenKamer(vak, tijd); }; f.src = 'art/bg_kamer.webp'; return; }
  vak.querySelectorAll('.uitzicht,.vlokken,.kerstboom,.lampjes').forEach(e => e.remove());
  const na = vak.querySelector('.bgfoto'), sneeuw = SEIZOEN.sneeuw(), zet = e => na ? na.after(e) : vak.prepend(e);
  if(SEIZOEN.kerst() && ART.has('k_kerst')){
    const st = `left:${BOOM.l}%;top:${BOOM.t}%;width:${BOOM.b}%`;
    const b = document.createElement('div'); b.className = 'kerstboom'; b.style.cssText = st; b.innerHTML = '<i></i><img src="art/k_kerst.webp" alt="Kerstboom">'; zet(b);
    const l = document.createElement('canvas'); l.className = 'lampjes'; l.width = 300; l.height = Math.round(300*BOOM.vorm); l.style.cssText = st + `;z-index:${tijd === 'nacht' ? 2101 : tijd ? 2051 : 101}`; l.dataset.sterk = tijd ? 1 : .45; vak.append(l);
  }
  if(sneeuw){ const v = document.createElement('canvas'); v.className = 'vlokken'; v.width = RUIT.w; v.height = RUIT.hh; v.dataset.tijd = tijd; zet(raamVak(v)); }
  const u = uitzicht(tijd, sneeuw); if(u){ const k = document.createElement('canvas'); k.className = 'uitzicht'; k.width = u.width; k.height = u.height; k.getContext('2d').drawImage(u, 0, 0); zet(raamVak(k)); }
  if(!SZ.raf) SZ.raf = requestAnimationFrame(seizoenStap);
}
let szLaatst = 0;
const LAMPGLOED = (() => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(255,244,205,1)'); g.addColorStop(.14, 'rgba(255,214,130,.9)'); g.addColorStop(.4, 'rgba(255,170,70,.25)'); g.addColorStop(1, 'rgba(255,150,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); return c; })();
function seizoenStap(n){
  const V = document.querySelectorAll('.vlokken'), L = document.querySelectorAll('.lampjes');
  if(!V.length && !L.length || document.hidden){ SZ.raf = 0; return; }
  SZ.raf = requestAnimationFrame(seizoenStap); if(n - szLaatst < 40) return;
  const dt = Math.min(.1, (n - szLaatst)/1000); szLaatst = n;
  if(V.length){ SZ.vlok = SZ.vlok || Array.from({length:110}, () => ({x:Math.random()*320, y:Math.random()*580, z:Math.random()**1.6, f:Math.random()*7}));
    for(const f of SZ.vlok){ f.y += dt*(26 + f.z*62); f.x += dt*(Math.sin(n/900 + f.f)*9 - 7); if(f.y > 585){ f.y = -5; f.x = Math.random()*330; } if(f.x < -4) f.x = 324; }
    for(const c of V){ if(!c.offsetParent) continue; const x = c.getContext('2d'); x.clearRect(0, 0, 320, 580); x.save(); ruitPad(x); x.clip(); x.fillStyle = c.dataset.tijd === 'nacht' ? '#c3cdec' : '#fff'; for(const f of SZ.vlok){ x.globalAlpha = .5 + f.z*.5; x.beginPath(); x.arc(f.x, f.y, .9 + f.z*2, 0, 7); x.fill(); } x.restore(); } }
  for(const c of L){ if(!c.offsetParent) continue; const x = c.getContext('2d'), s = +c.dataset.sterk; x.clearRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; LAMPJES.forEach(([a, b], i) => { x.globalAlpha = s*(.55 + .45*Math.sin(n/700 + i*2.4)); const r = 13 + s*9; x.drawImage(LAMPGLOED, a*c.width/100 - r, b*c.height/100 - r, r*2, r*2); }); }
}
document.addEventListener('visibilitychange', () => { if(!document.hidden && !SZ.raf) SZ.raf = requestAnimationFrame(seizoenStap); });
// het beginscherm toont dezelfde kamer, als uitsnede ('cover'): reken uit waar de foto ligt
function seizoenHeld(){
  const held = document.querySelector('.held'); if(!held) return; let v = held.querySelector('.heldkamer');
  if(!v){ v = document.createElement('div'); v.className = 'heldkamer'; held.querySelector('img').after(v); addEventListener('resize', seizoenHeld); if(window.ResizeObserver) new ResizeObserver(() => plaats()).observe(held); }
  const plaats = () => { const w = held.clientWidth, h = held.clientHeight, k = Math.max(w/RUIT.b, h/RUIT.h); v.style.cssText = `width:${RUIT.b*k}px;height:${RUIT.h*k}px;left:${(w - RUIT.b*k)*.5}px;top:${(h - RUIT.h*k)*.85}px`; };
  plaats(); if(!v.childElementCount) seizoenKamer(v, '');
}

// ---------- leren in de wintertijd: hooguit een keer per echte dag, elk verhaaltje een keer per jaar ----------
function seizoenGebeurtenis(){
  const d = vandaag(), jaar = d.getMonth() ? d.getFullYear() : d.getFullYear() - 1, dag = `${d.getMonth()+1}-${d.getDate()}`, n = N();
  S.sz = S.sz && S.sz.jaar === jaar ? S.sz : {jaar, had:[]}; if(S.sz.dag === dag) return null;
  const L = [], add = (id, titel, tekst, ops, weetje) => { if(!S.sz.had.includes(id)) L.push({id, titel, tekst, ops, weetje}); };
  if(SEIZOEN.vuurwerk(d)){
    if(d.getMonth() === 11 && S.dd < 2) add('plan', '🎆 Bijna oud en nieuw', `Straks kan het buiten hard knallen. ${n} weet niet wat dat is. Wat doen jullie op oudejaarsdag?`, [
      ['vroeg','Overdag al een lange wandeling op een rustige plek, aan de lijn','goed', `Slim! Dan is ${hij()} 's avonds lekker moe, en hoef je bij het geknal alleen nog kort naar buiten.`, () => { S.energie -= 5; S.druk -= 10; S.bandje += 3; }],
      ['los',`${Hem()} 's avonds nog even los laten rennen`,'fout', `Niet doen! Als ${hij()} schrikt van een knal, kan ${hij()} wegrennen en verdwalen. Houd ${hem()} aan de lijn.`, () => { S.bandje -= 3; }],
      ['niks',`Niks bijzonders, ${hij()} merkt er vast niks van`,'kan', `Dat kan meevallen, maar je weet het niet. Een plan maken is beter: vroeg uitlaten, gordijnen dicht en iets lekkers om op te kauwen.`, () => {}]
    ], 'vuurwerk');
    if(S.dd === 2) add('knal', '🎇 Pang!', `Buiten knalt het. ${n} spitst ${zijn()} oren en kruipt dicht tegen je aan.`, [
      ['rustig',`Gordijnen dicht, muziek aan, een kauwbot geven en ${hem()} bij je laten zitten`,'goed', `Heel goed! Als ${hij()} bij je wil zijn, mag dat. Jij blijft rustig, dus ${hij()} wordt ook rustiger.`, () => { S.bandje += 5; }],
      ['weg',`${Hem()} wegsturen, anders leert ${hij()} bang te zijn`,'fout', `Dat hoeft niet. Je mag ${hem()} gewoon steunen. Wegsturen maakt het juist enger.`, () => { S.bandje -= 5; }],
      ['raam','Samen voor het raam kijken','fout', `Voor jou is het mooi, voor ${hem()} zijn het enge flitsen. Doe de gordijnen op tijd dicht.`, () => { S.soc -= 5; }]
    ], 'vuurwerk');
  }
  if(SEIZOEN.kerst(d) && d.getMonth() === 11 && d.getDate() <= 26){
    add('bal', '🎄 Wat glimt daar?', `De kerstboom staat! ${n} vindt de glimmende ballen prachtig en hapt naar de onderste.`, [
      ['hoog','De breekbare ballen hoog hangen en onderin alleen iets zachts','goed', `Precies. Een bal van glas kan breken en dan zijn er scherpe scherven. Zo is de boom veilig én mooi.`, () => {}],
      ['speel',`Eén bal geven om mee te spelen`,'fout', `Pas op! De bal breekt en ${n} kan zich snijden. Geef ${hem()} liever ${zijn()} eigen bal.`, () => { S.bandje -= 3; }],
      ['los',`"Los!" zeggen en ${zijn()} eigen speeltje aanbieden`,'goed', `Goed gedaan, ruilen werkt altijd. Hang de ballen daarna wel wat hoger.`, () => { S.k.los = clamp((S.k.los||0) + 3, 0, 100); }]
    ], 'kerst');
    add('eten', '🍽️ Kerstdiner', `Het ruikt heerlijk in huis. Opa wil ${n} stiekem iets geven. Wat mag ${hij()} hebben?`, [
      ['brood','Een plakje kerstbrood met rozijnen','fout', `Nee! Rozijnen en druiven zijn giftig voor honden. Zeg het ook tegen opa.`, () => {}],
      ['kip',`Een stukje gekookte kip zonder kruiden, uit ${zijn()} eigen bak`,'goed', `Lekker en veilig. Zonder botjes, zonder ui en zonder zout. En uit ${zijn()} eigen bak, dan leert ${hij()} niet bedelen.`, () => { S.bandje += 3; }],
      ['choco','Een klein chocoladekransje','fout', `Nee! Chocolade is giftig voor honden, en hoe donkerder, hoe erger. Hang kransjes dus ook niet onder in de boom.`, () => {}]
    ], 'kerst');
  }
  if(SEIZOEN.sneeuw(d) && S.dd < 2){
    add('sneeuw', '❄️ De eerste sneeuw!', `Alles is wit! ${n} steekt ${zijn()} neus in de sneeuw, niest, en rent rondjes. Dan begint ${hij()} grote happen te nemen.`, [
      ['spel',`Meespelen, en ${hem()} met een speeltje afleiden van het happen`,'goed', `Leuk! Een likje is niet erg, maar van veel sneeuw eten krijgt ${hij()} buikpijn en diarree.`, () => { S.druk -= 12; S.bandje += 4; S.soc += 3; }],
      ['bal','Sneeuwballen gooien die hij mag vangen','kan', `Dat lijkt leuk, maar ${hij()} eet ze op. Gooi liever ${zijn()} eigen bal.`, () => { S.druk -= 8; }],
      ['uur','Twee uur buiten blijven, zo leuk is het','fout', `Te lang voor een pup. Als ${hij()} gaat rillen, heeft ${hij()} het koud. Liever een paar keer kort.`, () => { S.energie -= 20; }]
    ], 'winter');
    if(S.sz.had.includes('sneeuw')) add('zout', '🧂 Zout op straat', `Er is gestrooid tegen de gladheid. Thuis likt ${n} steeds aan ${zijn()} poten.`, [
      ['spoel',`${Zijn()} poten afspoelen met lauw water en goed drogen`,'goed', `Heel goed. Strooizout prikt aan de voetzooltjes, en zout oplikken is ongezond.`, () => { S.bandje += 3; }],
      ['laat','Laten likken, dan worden ze vanzelf schoon','fout', `Niet doen. Van te veel zout kan ${hij()} erg ziek worden. Spoel ${zijn()} poten af met lauw water.`, () => {}],
      ['ijs','Voortaan over de bevroren vijver lopen, daar ligt geen zout','fout', `Gevaarlijk! ${n} weet niet of het ijs sterk genoeg is. Blijf weg van het ijs.`, () => {}]
    ], 'winter');
  }
  const g = L[0]; if(!g) return null; S.sz.dag = dag; S.sz.had.push(g.id); return g;
}
