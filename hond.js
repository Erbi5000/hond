'use strict';
// Getekende honden (SVG). Tijdelijk, tot er Gemini-beelden zijn.
// svgHond(ras, kleur, pose, pup) met pose 'staan' | 'zit' | 'lig' | 'slaap' en pup 0 (volwassen) .. 1 (8 weken).
let _hid = 0;
function svgHond(rasId, kleurId, pose='staan', pup=0, band=null){
  const R = RASSEN[rasId], V = R.vorm, K = R.kleuren[kleurId].c;
  const id = 'h' + (++_hid);
  const G = 142;
  const L = V.poot * (1 - .22*pup), B = V.lijf * (1 - .12*pup);
  const hr = 16.5 * V.kop * (1 + .32*pup);
  const legH = 36 * L, rx = 40 * B, ry = 17 * V.dik * (1 + .06*pup);
  const snL = V.snuit * (1 - .38*pup);
  const pw = 9.5 * V.dik;
  const donker = K.poten2 || shade(K.basis, -.22);
  let oor = V.oor;
  if(oor==='staand' && pup > .55 && V.pupOor) oor = V.pupOor; // herderpups: oren staan nog niet
  // ---------- geometrie per houding ----------
  let lijf = '', poten = '', verre = '', staart = '', kop = {}, borst = {}, buik = null;
  const poot = (x, y1, y2, kl, w=pw) => `<rect x="${x-w/2}" y="${y1}" width="${w}" height="${Math.max(2,y2-y1)}" rx="${w/2}" fill="${kl}"/>`;
  const voet = (x, y, kl, w=pw) => `<ellipse cx="${x+2}" cy="${y-2.5}" rx="${w*.68}" ry="${3.6}" fill="${kl}"/>`;
  let cx, cy;
  if(pose==='staan'){
    cx = 96 - (B-1)*6; cy = G - legH - ry*.55;
    const fx = cx + rx*.62, bx = cx - rx*.62;
    verre += poot(fx-7, cy, G-2, donker) + voet(fx-7, G, donker) + poot(bx-7, cy, G-2, donker) + voet(bx-7, G, donker);
    poten += poot(fx, cy, G-1, 'P') + voet(fx, G+1, 'P') + poot(bx, cy-ry*.2, G-1, 'P') + voet(bx, G+1, 'P');
    poten += `<ellipse cx="${bx+2}" cy="${cy+ry*.25}" rx="${pw*1.15}" ry="${ry*.85}" fill="B"/>`; // dij
    lijf = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
    kop = {x: cx + rx*.92 + hr*.35, y: cy - ry - hr*.55, a:0};
    borst = {x: cx + rx*.82, y: cy + ry*.1};
    buik = {x: cx, y: cy + ry*.75};
    staart = staartPad(V.staart, cx - rx*.96, cy - ry*.45, 1, pup);
  } else if(pose==='zit'){
    const Rx = 70 - (B-1)*6, Ry = G - 13;
    const a = -58 * Math.PI/180, len = rx*.95;
    cx = Rx + Math.cos(a)*len*.75; cy = Ry + Math.sin(a)*len*.75;
    const chX = Rx + Math.cos(a)*len*1.45, chY = Ry + Math.sin(a)*len*1.45;
    lijf = `<ellipse cx="${cx}" cy="${cy}" rx="${len}" ry="${ry*1.05}" transform="rotate(${a*180/Math.PI} ${cx} ${cy})"/>`;
    const fx = chX - 2;
    verre += poot(fx-7, chY, G-2, donker) + voet(fx-7, G, donker);
    poten += poot(fx+1, chY+ry*.2, G-1, 'P') + voet(fx+1, G+1, 'P');
    poten += `<ellipse cx="${Rx+6}" cy="${Ry-5}" rx="${pw*1.9}" ry="${ry*1.0}" fill="B"/>` + `<ellipse cx="${Rx+16}" cy="${G-2}" rx="${pw*1.05}" ry="3.6" fill="P"/>`;
    kop = {x: chX + hr*.25, y: chY - hr*1.1, a:0};
    borst = {x: chX - 1, y: chY + ry*.35};
    buik = null;
    staart = staartPad(V.staart, Rx - 14, Ry + 4, 2, pup);
  } else { // lig / slaap
    cx = 92 - (B-1)*6; cy = G - ry*.95;
    lijf = `<ellipse cx="${cx}" cy="${cy}" rx="${rx*1.02}" ry="${ry*.95}"/>`;
    const fx = cx + rx*.78;
    verre += `<rect x="${fx}" y="${G-pw-4}" width="${26*Math.max(.7,L)}" height="${pw}" rx="${pw/2}" fill="${donker}"/>`;
    poten += `<rect x="${fx+3}" y="${G-pw}" width="${28*Math.max(.7,L)}" height="${pw}" rx="${pw/2}" fill="P"/>`;
    poten += `<ellipse cx="${cx-rx*.55}" cy="${cy+2}" rx="${pw*2}" ry="${ry*.8}" fill="B"/>` + `<ellipse cx="${cx-rx*.55+16}" cy="${G-3}" rx="${pw*1.1}" ry="3.4" fill="P"/>`;
    const slaapt = pose==='slaap';
    kop = slaapt ? {x: cx + rx*.95 + hr*.3, y: G - hr*.95, a:12} : {x: cx + rx*.95 + hr*.3, y: cy - ry - hr*.25, a:0};
    borst = {x: cx + rx*.8, y: cy + ry*.2};
    buik = null;
    staart = staartPad(V.staart === 'krul' ? 'krul' : 'lig', cx - rx*.98, cy - ry*.1, 3, pup);
  }
  const hx = kop.x, hy = kop.y;
  // kop-onderdelen
  const sx = hx + hr*.72, sy = hy + hr*.38;
  const snuit = `<ellipse cx="${sx + snL*.45}" cy="${sy}" rx="${snL*.62 + hr*.25}" ry="${hr*.44}"/>`;
  const kopC = `<circle cx="${hx}" cy="${hy}" r="${hr}"/>`;
  const nek = pose==='lig'||pose==='slaap' ? '' : `<path d="M${hx-hr*.6} ${hy+hr*.2} L${borst.x-8} ${borst.y-4} L${borst.x+6} ${borst.y+6} L${hx+hr*.5} ${hy+hr*.7} Z"/>`;
  const neus = `<ellipse cx="${sx + snL*1.02 + hr*.2}" cy="${sy - hr*.12}" rx="${hr*.2}" ry="${hr*.15}" fill="#1b1716"/>`;
  const oog = pose==='slaap'
    ? `<path d="M${hx+hr*.18} ${hy-hr*.05} q${hr*.2} ${hr*.18} ${hr*.4} 0" stroke="#1b1716" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${hx+hr*.38}" cy="${hy-hr*.12}" r="${hr*.15*(1+.2*pup)}" fill="${K.oog||'#2a1a10'}"/><circle cx="${hx+hr*.42}" cy="${hy-hr*.17}" r="${hr*.05}" fill="#fff"/>`;
  const mond = pose==='slaap' ? '' : `<path d="M${sx+snL*.6} ${sy+hr*.28} q${-hr*.25} ${hr*.12} ${-hr*.55} 0" stroke="rgba(0,0,0,.45)" stroke-width="1.5" fill="none"/>`;
  const oren = oorPad(oor, hx, hy, hr, pup);
  // ---------- kleuren en patroon ----------
  const basis = K.basis, P2 = K.poten || basis;
  const pootKl = s => s.replace(/fill="P"/g, `fill="${P2}"`).replace(/fill="B"/g, `fill="${basis}"`);
  const vorm = lijf + nek + kopC + snuit;
  let tek = '';
  const clip = `<clipPath id="${id}">${vorm}</clipPath>`;
  const pat = K.patroon;
  const cl = s => `<g clip-path="url(#${id})">${s}</g>`;
  if(pat==='zadel'){ // herder zwart-tan, corgi driekleur
    tek += cl(`<ellipse cx="${cx}" cy="${cy - ry*.55}" rx="${rx*.95}" ry="${ry*.85}" fill="${K.zadel}" transform="rotate(${pose==='zit'?-58:0} ${cx} ${cy})"/>`);
    if(K.wit) tek += cl(`<ellipse cx="${borst.x}" cy="${borst.y+ry*.55}" rx="${rx*.5}" ry="${ry*.65}" fill="${K.wit}"/><ellipse cx="${sx+snL*.4}" cy="${sy+hr*.12}" rx="${snL*.65+hr*.3}" ry="${hr*.44}" fill="${K.wit}"/><path d="M${hx+hr*.55} ${hy-hr*1.1} q${-hr*.1} ${hr*.7} ${hr*.25} ${hr*1.3} l${hr*.3} 0 q${-hr*.25} ${-hr*.6} ${-hr*.25} ${-hr*1.3}z" fill="${K.wit}"/>`);
    if(K.masker) tek += cl(`<ellipse cx="${sx+snL*.5}" cy="${sy}" rx="${snL*.7+hr*.3}" ry="${hr*.55}" fill="${K.masker}"/><circle cx="${hx+hr*.1}" cy="${hy-hr*.75}" r="${hr*.55}" fill="${K.masker}" opacity=".7"/>`);
  }
  if(pat==='masker'){ // husky
    tek += cl(`<ellipse cx="${borst.x}" cy="${borst.y+ry*.5}" rx="${rx*.8}" ry="${ry*.75}" fill="${K.wit}"/>` + (buik?`<ellipse cx="${buik.x}" cy="${buik.y+ry*.1}" rx="${rx*.9}" ry="${ry*.45}" fill="${K.wit}"/>`:'')
      + `<ellipse cx="${sx+snL*.4}" cy="${sy+hr*.05}" rx="${snL*.7+hr*.35}" ry="${hr*.5}" fill="${K.wit}"/><ellipse cx="${hx+hr*.45}" cy="${hy+hr*.12}" rx="${hr*.55}" ry="${hr*.42}" fill="${K.wit}"/><ellipse cx="${hx+hr*.62}" cy="${hy-hr*.48}" rx="${hr*.16}" ry="${hr*.1}" fill="${K.wit}"/>`);
  }
  if(pat==='witborst'){ // corgi rood-wit
    tek += cl(`<ellipse cx="${borst.x}" cy="${borst.y+ry*.55}" rx="${rx*.55}" ry="${ry*.7}" fill="${K.wit}"/>` + (buik?`<ellipse cx="${buik.x}" cy="${buik.y+ry*.2}" rx="${rx*.7}" ry="${ry*.35}" fill="${K.wit}"/>`:'')
      + `<ellipse cx="${sx+snL*.4}" cy="${sy+hr*.12}" rx="${snL*.65+hr*.3}" ry="${hr*.44}" fill="${K.wit}"/><path d="M${hx+hr*.55} ${hy-hr*1.1} q${-hr*.1} ${hr*.7} ${hr*.25} ${hr*1.3} l${hr*.3} 0 q${-hr*.25} ${-hr*.6} ${-hr*.25} ${-hr*1.3}z" fill="${K.wit}"/>`);
  }
  if(pat==='berner'){ // zwart lijf, roestbruine wangen en poten, witte bles en borst
    const bles = (b)=>`<path d="M${hx+hr*.5} ${hy-hr*1.1} q${-hr*.1} ${hr*.7} ${hr*.25} ${hr*1.3} l${hr*(.3+b)} 0 q${-hr*.25} ${-hr*.6} ${-hr*(.25+b*.6)} ${-hr*1.3}z" fill="${K.wit}"/>`;
    tek += cl(`<ellipse cx="${sx+snL*.35}" cy="${sy+hr*.18}" rx="${snL*.75+hr*.4}" ry="${hr*.55}" fill="${K.tan}"/><circle cx="${hx+hr*.42}" cy="${hy-hr*.48}" r="${hr*.13}" fill="${K.tan}"/>`
      + `<ellipse cx="${borst.x}" cy="${borst.y+ry*.55}" rx="${rx*(.38+(K.breed||0)*.15)}" ry="${ry*.7}" fill="${K.wit}"/>`
      + `<ellipse cx="${sx+snL*.45}" cy="${sy+hr*.12}" rx="${snL*.6+hr*.22}" ry="${hr*.36}" fill="${K.wit}"/>` + bles(K.breed?.18:0));
  }
  if(pat==='tan'){ // tekkel zwart-tan
    tek += cl(`<ellipse cx="${sx+snL*.5}" cy="${sy+hr*.12}" rx="${snL*.65+hr*.25}" ry="${hr*.38}" fill="${K.tan}"/><circle cx="${hx+hr*.42}" cy="${hy-hr*.45}" r="${hr*.12}" fill="${K.tan}"/><ellipse cx="${borst.x+4}" cy="${borst.y+ry*.4}" rx="${rx*.22}" ry="${ry*.5}" fill="${K.tan}"/>`);
  }
  if(pat==='merle'){
    const vl = [[-.5,-.5,.32],[.1,-.7,.25],[.45,-.2,.2],[-.2,.1,.22],[-.75,0,.18],[.3,.4,.15],[-.45,.55,.14]];
    tek += cl(vl.map(([a,b,r])=>`<ellipse cx="${cx+a*rx}" cy="${cy+b*ry}" rx="${r*rx}" ry="${r*rx*.7}" fill="${K.vlek}" transform="rotate(${pose==='zit'?-58:0} ${cx} ${cy})"/>`).join('')
      + `<circle cx="${hx-hr*.2}" cy="${hy-hr*.35}" r="${hr*.55}" fill="${K.vlek}"/><circle cx="${hx+hr*.2}" cy="${hy+hr*.5}" r="${hr*.32}" fill="${K.tan}"/>`
      + `<ellipse cx="${borst.x}" cy="${borst.y+ry*.45}" rx="${rx*.35}" ry="${ry*.6}" fill="${K.wit}"/><ellipse cx="${sx+snL*.45}" cy="${sy+hr*.1}" rx="${snL*.55+hr*.25}" ry="${hr*.36}" fill="${K.wit}"/><path d="M${hx+hr*.5} ${hy-hr*1.05} l${hr*.18} ${hr*1.0} l${hr*.2} 0 z" fill="${K.wit}"/>`);
  }
  if(pat==='effen' && K.licht){
    tek += cl(`<ellipse cx="${borst.x}" cy="${borst.y+ry*.5}" rx="${rx*.45}" ry="${ry*.55}" fill="${K.licht}"/>` + `<ellipse cx="${sx+snL*.4}" cy="${sy+hr*.1}" rx="${snL*.6+hr*.25}" ry="${hr*.36}" fill="${K.licht}" opacity=".7"/>`);
  }
  // ruige vacht: veren aan borst
  let veer = '';
  if(V.vacht==='lang' && pose!=='slaap'){
    const kl = K.veer || basis;
    for(let i=0;i<4;i++) veer += `<ellipse cx="${borst.x - 3 + i*2}" cy="${borst.y + ry*.6 + i*2.4}" rx="${5-i*.6}" ry="${4-i*.5}" fill="${kl}"/>`;
  }
  const oorKl = K.oor || (V.oor==='hang'||V.oor==='lang' ? shade(basis,-.14) : pat==='zadel'&&K.masker ? K.masker : pat==='merle' ? K.vlek : basis);
  const staartKl = K.staart || (pat==='zadel' ? K.zadel : pat==='merle' ? K.vlek : basis);
  const ys = pose==='staan' ? 0 : 0;
  let s = `<svg viewBox="0 6 200 140" xmlns="http://www.w3.org/2000/svg"><defs>${clip}</defs>`;
  s += `<ellipse cx="${(pose==='zit'?82:cx+8)}" cy="${G+1}" rx="${rx*1.25}" ry="5" fill="rgba(0,0,0,.18)"/>`;
  s += `<g transform="translate(0 ${ys})">`;
  s += `<g fill="${staartKl}" stroke="${staartKl}">${staart}</g>`;
  s += verre;
  s += `<g fill="${basis}">${vorm}</g>${tek}`;
  s += pootKl(poten);
  if(K.sokken) s += sokken(pose, cx, rx, legH, G, pw, K.sokken, L);
  s += veer;
  if(band){
    const bx = pose==='lig'||pose==='slaap' ? hx - hr*.55 : hx - hr*.45, by = pose==='lig'||pose==='slaap' ? hy + hr*.55 : hy + hr*.85;
    s += `<g transform="rotate(${pose==='zit'?-8:-28} ${bx} ${by})"><rect x="${bx-hr*.22}" y="${by-hr*.55}" width="${hr*.38}" height="${hr*1.1}" rx="${hr*.15}" fill="${band}" stroke="rgba(0,0,0,.25)" stroke-width="1"/><circle cx="${bx+hr*.05}" cy="${by+hr*.6}" r="${hr*.17}" fill="#e8c34a" stroke="#a88a20" stroke-width="1"/></g>`;
  }
  s += `<g fill="${oorKl}">${oren}</g>`;
  s += neus + oog + mond;
  if(pup > .6 && pose!=='slaap') s += `<ellipse cx="${hx+hr*.55}" cy="${hy+hr*.35}" rx="${hr*.18}" ry="${hr*.1}" fill="#f4a0a8" opacity=".45"/>`;
  s += `</g></svg>`;
  return s;
}
function sokken(pose, cx, rx, legH, G, pw, kl, L){
  if(pose!=='staan') return '';
  const fx = cx + rx*.62, bx = cx - rx*.62, h = Math.min(14, legH*.45);
  const r = x => `<rect x="${x-pw/2}" y="${G-h}" width="${pw}" height="${h-1}" rx="${pw/2}" fill="${kl}"/><ellipse cx="${x+2}" cy="${G-1.5}" rx="${pw*.68}" ry="3.6" fill="${kl}"/>`;
  return r(fx) + r(bx);
}
function oorPad(t, hx, hy, hr, pup){
  if(t==='staand') return `<path d="M${hx-hr*.62} ${hy-hr*.45} L${hx-hr*.25} ${hy-hr*1.95} L${hx+hr*.22} ${hy-hr*.72} Z" stroke-linejoin="round"/><path d="M${hx-hr*.45} ${hy-hr*.62} L${hx-hr*.27} ${hy-hr*1.5} L${hx-hr*.02} ${hy-hr*.78} Z" fill="#f0b9a8" opacity=".55"/>`;
  if(t==='groot') return `<path d="M${hx-hr*.7} ${hy-hr*.4} L${hx-hr*.35} ${hy-hr*2.05} L${hx+hr*.3} ${hy-hr*.7} Z"/><path d="M${hx-hr*.5} ${hy-hr*.6} L${hx-hr*.35} ${hy-hr*1.6} L${hx+hr*.05} ${hy-hr*.75} Z" fill="#f0b9a8" opacity=".55"/>`;
  if(t==='knik') return `<path d="M${hx-hr*.65} ${hy-hr*.5} L${hx-hr*.2} ${hy-hr*1.35} L${hx+hr*.35} ${hy-hr*.95} L${hx+hr*.1} ${hy-hr*.55} Z" stroke-linejoin="round"/>`;
  if(t==='lang') return `<path d="M${hx-hr*.35} ${hy-hr*.75} C${hx-hr*1.05} ${hy-hr*.6} ${hx-hr*.95} ${hy+hr*1.1} ${hx-hr*.35} ${hy+hr*1.15} C${hx+hr*.05} ${hy+hr*1.1} ${hx+hr*.05} ${hy-hr*.2} ${hx-hr*.35} ${hy-hr*.75}Z"/>`;
  // hang
  return `<path d="M${hx-hr*.3} ${hy-hr*.8} C${hx-hr*.95} ${hy-hr*.7} ${hx-hr*.95} ${hy+hr*.7} ${hx-hr*.4} ${hy+hr*.75} C${hx} ${hy+hr*.7} ${hx+hr*.05} ${hy-hr*.3} ${hx-hr*.3} ${hy-hr*.8}Z"/>`;
}
function staartPad(t, x, y, pose, pup){
  const k = 1 - .35*pup;
  if(pose===2){ // zit: staart op de grond
    if(t==='kort') return `<circle cx="${x+4}" cy="${y-2}" r="4"/>`;
    if(t==='krul') return `<path d="M${x+6} ${y-6} q-14 -2 -16 6 q6 6 16 2" stroke-width="7" stroke-linecap="round" fill="none"/>`;
    const w = t==='dun' ? 3.5 : t==='pluim' ? 8 : 7;
    return `<path d="M${x+8} ${y-4} q-14 6 -${26*k} 8" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  }
  if(pose===3){
    if(t==='krul') return `<path d="M${x+4} ${y} q-10 -16 6 -20 q12 -2 10 10" stroke-width="7" stroke-linecap="round" fill="none"/>`;
    return `<path d="M${x+4} ${y} q-16 10 -${24*k} 22" stroke-width="${t==='dun'?3.5:7}" stroke-linecap="round" fill="none"/>`;
  }
  if(t==='kort') return `<circle cx="${x}" cy="${y+1}" r="4.5"/>`;
  if(t==='krul') return `<path d="M${x+4} ${y+2} q-14 -6 -8 -22 q10 -12 18 0 q2 6 -4 8" stroke-width="${8*k}" stroke-linecap="round" fill="none"/>`;
  if(t==='dun') return `<path d="M${x+3} ${y+2} q-14 -4 -${22*k} -14" stroke-width="3.6" stroke-linecap="round" fill="none"/>`;
  if(t==='sabel') return `<path d="M${x+4} ${y+2} q-12 8 -${14*k} ${30*k} q-2 6 4 6" stroke-width="${8*k}" stroke-linecap="round" fill="none"/>`;
  // pluim
  return `<path d="M${x+4} ${y+2} q-18 2 -${24*k} ${20*k}" stroke-width="${9*k}" stroke-linecap="round" fill="none"/><path d="M${x-4} ${y+8} q-10 6 -${16*k} ${16*k}" stroke-width="${6*k}" stroke-linecap="round" fill="none" opacity=".8"/>`;
}
function shade(hex, f){
  const n = parseInt(hex.slice(1),16); let r=n>>16, g=(n>>8)&255, b=n&255;
  const m = v => Math.round(clampN(f<0 ? v*(1+f) : v+(255-v)*f, 0, 255));
  return '#' + [m(r),m(g),m(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
function clampN(v,a,b){ return Math.max(a, Math.min(b, v)); }
