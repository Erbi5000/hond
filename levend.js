'use strict';
// ===== DE LEVENDE HOND (v23) =====
// De hond is een foto, maar hij ademt, knippert, kwispelt, kijkt je vinger na en loopt echt op vier poten.
// Elke foto ligt op een fijn net; dit bestand buigt dat net. RIG geeft per foto aan waar kop, ogen, staart en
// poten zitten (in % van breedte en hoogte). Kan een toestel geen WebGL2, dan blijft gewoon de foto staan.
// k: kop [x,y,rx,ry]  n: nek [x,y]  o: ogen [x,y,straal]...  s: staart [aanzet, midden, punt]
// p: poten [boven, knie, voet] voor dichtbij, voor ver, achter dichtbij, achter ver
const RIG = {
  aussie_p_staan:{k:[82,18,17,17],n:[74,35],o:[82,19.5,2.2],s:[15,44,10,60,4,71],p:[64,71,66,83,67,93,75,69,77,81,79,91,22,62,17,78,20,92,32,62,31,78,36,87]},
  berner_p_staan:{k:[83,19,18,18],n:[73,34],o:[84.3,19.5,2],s:[14,43,10,57,4,67],p:[63,70,64,83,66,94,77,69,78,82,79,92,24,62,18,78,20,92,36,65,33,78,37,86]},
  golden_p_staan:{k:[82,18,17,17],n:[73,33],o:[85,17.5,1.8],s:[14,42,11,56,4,68],p:[61,70,64,83,66,94,74,68,75,81,78,91,22,60,14,78,17,92,32,64,28,75,33,86]},
  herder_p_staan:{k:[82,18,17,17],n:[73,34],o:[85,19,1.8],s:[14,43,11,58,4,72],p:[62,68,65,82,66,94,75,68,76,81,79,91,22,62,16,78,19,92,33,64,31,78,36,87]},
  husky_p_staan:{k:[83,22,16,19],n:[74,38],o:[85.5,25.5,1.9],s:[13,43,9,57,4,69],p:[61,70,63,83,65,94,74,70,75,82,78,91,22,60,14,78,16,92,33,66,30,78,33,87]},
  tekkel_p_staan:{k:[82,18,18,18],n:[72,37],o:[84,17,1.7],s:[14,47,10,61,3,74],p:[62,74,64,85,66,94,72,74,73,83,74,90,20,66,16,80,18,92,29,68,27,78,32,87]},
  aussie_v_staan:{k:[84,15,14,15],n:[76,32],o:[85,14.5,1.8],s:[14,45,11,60,5,71],p:[65,70,66,83,68,94,75,68,76,81,78,91,23,60,18,80,20,92,33,60,28,78,32,86]},
  berner_v_staan:{k:[83,14,15,14],n:[74,28],o:[85,12,1.5],s:[14,43,11,57,5,66],p:[62,68,64,82,66,94,75,66,76,81,78,91,24,60,16,80,18,91,36,60,29,78,34,86]},
  golden_v_staan:{k:[84,13,14,13],n:[75,28],o:[86.5,12,1.5],s:[15,39,10,56,4,69],p:[65,68,66,82,68,94,74,66,74,81,76,91,23,60,16,80,18,92,33,60,26,76,31,87]},
  herder_v_staan:{k:[84,20,14,17],n:[75,35],o:[86,19.5,1.5],s:[15,51,11,65,4,79],p:[64,66,66,82,68,94,73,66,74,81,76,91,23,60,16,80,18,93,34,62,27,78,33,89]},
  husky_v_staan:{k:[85,19,13,16],n:[76,35],o:[87,21.5,1.6],s:[14,43,10,58,5,71],p:[64,66,66,82,68,94,74,66,75,81,77,91,23,62,17,80,18,92,32,62,28,78,34,88]},
  tekkel_v_staan:{k:[82,17,17,17],n:[72,37],o:[84,14,1.6],s:[14,46,11,62,3,74],p:[62,74,64,85,66,94,71,74,72,84,74,91,20,66,15,80,17,92,29,68,26,78,31,87]},
  aussie_p_zit:{k:[80,18,19,18],n:[71,36],o:[79,19,2.4,91,18,1.5],s:[33,86,18,86,5,88]},
  berner_p_zit:{k:[78,19,21,19],n:[70,36],o:[78,19.3,2.2],s:[28,84,16,84,4,86]},
  golden_p_zit:{k:[79,18,18,17],n:[70,33],o:[82,16,2],s:[32,86,18,86,4,86]},
  herder_p_zit:{k:[80,18,18,18],n:[71,35],o:[83,18,2],s:[34,86,20,86,4,87]},
  husky_p_zit:{k:[80,22,18,20],n:[69,40],o:[82.5,25,2.3],s:[25,89,15,89,5,91]},
  tekkel_p_zit:{k:[79,18,20,18],n:[70,38],o:[82,17,2],s:[27,84,16,86,4,86]},
  aussie_v_zit:{k:[82,15,17,15],n:[73,31],o:[83,12.5,2,93,12.5,1.2],s:[33,85,18,86,3,88]},
  berner_v_zit:{k:[82,14,18,15],n:[72,30],o:[83.5,11.5,1.8,93,11.5,1.2],s:[32,85,17,85,3,86]},
  golden_v_zit:{k:[82,13,17,14],n:[72,28],o:[83.5,10.5,1.8,93.5,10.5,1.1],s:[33,87,18,86,3,87]},
  herder_v_zit:{k:[80,20,16,18],n:[70,36],o:[82.5,19.5,1.7,91,19.5,1.1],s:[31,85,18,86,3,86]},
  husky_v_zit:{k:[82,19,16,18],n:[71,37],o:[83.5,19,1.8,93,19,1.2],s:[32,87,18,86,3,88]},
  tekkel_v_zit:{k:[77,16,21,17],n:[66,36],o:[78.5,12.3,2,89.5,11.5,1.1]},
  aussie_p_lig:{k:[68,22,16,21],n:[64,45],o:[69,23,2.2,79,21.5,1.5]},
  berner_p_lig:{k:[69,21,18,21],n:[64,45],o:[68,23,2.2,78.5,22,1.7],s:[19,74,11,76,3,77]},
  golden_p_lig:{k:[68,21,17,21],n:[64,45],o:[69,22,2,79,20,1.3]},
  herder_p_lig:{k:[67,20,16,20],n:[64,44],o:[68.5,23.5,2.1,77,22,1.3],s:[15,72,9,80,3,86]},
  husky_p_lig:{k:[67,22,14,21],n:[64,46],o:[68,26,2,78,25.5,1.4]},
  tekkel_p_lig:{k:[73,23,20,23],n:[68,50],o:[73,25,2.6,86.5,24,1.8]},
  aussie_v_lig:{k:[72,20,13,19],n:[67,42],o:[72,22,1.9],s:[23,76,14,78,3,83]},
  berner_v_lig:{k:[68,18,15,18],n:[66,40],o:[67,16.5,1.8,76,16,1.3],s:[21,71,13,72,4,76]},
  golden_v_lig:{k:[72,18,14,18],n:[66,40],o:[73.5,17,1.7],s:[20,73,13,79,4,85]},
  herder_v_lig:{k:[71,25,12,20],n:[66,44],o:[72.5,27.5,1.7],s:[21,79,13,82,3,86]},
  husky_v_lig:{k:[73,25,12,20],n:[66,45],o:[74,28.5,1.7]},
  tekkel_v_lig:{k:[80,20,16,19],n:[71,42],o:[82.5,16.5,1.6],s:[21,71,14,81,3,84]}
};

const LEEF = (() => {
  // het doek is ruimer dan de hond: 0..1 is de breedte van .hond, onderkant = voeten
  const X0 = -.3, X1 = 1.3, Y0 = -.08, Y1 = 1.24;
  const NX = 44, NY = 36, POOT_BOOG = .36;
  const VS = `#version 300 es
  precision highp float; precision highp int; in vec2 uv; out vec2 vP;
  uniform vec4 uKader, uDoek; uniform float uH, uAdem, uKantel, uStaart, uBob, uZak, uOor; uniform vec4 uKop, uSch; uniform vec2 uNek, uKijk, uBuik; uniform int uLaag;
  uniform vec2 uS[3]; uniform vec2 uP[12]; uniform float uHoek[4], uKnie[4]; uniform vec2 uPers;
  vec2 dr(vec2 p, vec2 c, float a){ p -= c; float s = sin(a), k = cos(a); return c + vec2(p.x*k - p.y*s, p.x*s + p.y*k); }
  void main(){
    vec2 p = vec2(uv.x, uv.y*uH), r = p; vP = p;
    // ademen: de borst en buik zetten uit
    vec2 b = (r - uBuik)/vec2(.34, .30*max(uH, .7)); p += (r - uBuik)*uAdem*exp(-dot(b, b)*1.4)*vec2(.45, 1.);
    if(uLaag >= 2 && uLaag <= 5){ int k = uLaag - 2; vec2 A = uP[k*3], K = uP[k*3+1], V = uP[k*3+2]; float t = (r.y - A.y)/(V.y - A.y), t2 = (r.y - K.y)/(V.y - K.y);
      p = dr(p, K, uKnie[k]*smoothstep(-.25, .3, t2)); p = dr(p, A, uHoek[k]*smoothstep(-.1, .3, t)); }
    else {
      if(uLaag == 1){ float t = dot(r - uS[0], uS[2] - uS[0])/dot(uS[2] - uS[0], uS[2] - uS[0]); p = dr(p, uS[0], uStaart*(smoothstep(-.02, .35, t)*.55 + .45*smoothstep(.2, 1., t))); }
      if(uKop.z > 0.){ vec2 e = (r - uKop.xy)/uKop.zw; float d = length(e), m = 1. - smoothstep(.92, 1.55, d);
        vec2 g = (r - uKop.xy - uKop.zw*vec2(.22, .12))/uKop.zw; float bol = pow(max(0., 1. - dot(g, g)*.62), 1.3);   // snuit steekt naar voren: draait verder mee
        p += uKijk*uKop.zw*bol*vec2(.30, .24) + uKijk*uKop.zw*m*vec2(.06, .10);
        vec2 oor = (r - uKop.xy + uKop.zw*vec2(.72, -.05))/(uKop.zw*vec2(.42, .7)); p.x += uOor*uKop.z*exp(-dot(oor, oor)*1.6)*smoothstep(-.6, .7, (r.y - uKop.y)/uKop.w);
        p = dr(p, uNek, uKantel*m); }
    }
    p.y += uBob; p.y = uH - (uH - p.y)*(1. - uZak); p.x += (p.x - .5)*uZak*.35;
    vec2 q = vec2(uKader.x + p.x*uKader.z, (uH - p.y)*uKader.z*.985 + uKader.y);         // breedte-eenheden van .hond, y omhoog
    q.x += q.y*uSch.x; q.y *= uSch.y;
    gl_Position = vec4((q - uDoek.xy)/(uDoek.zw - uDoek.xy)*2. - 1., 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp int; in vec2 vP; out vec4 uit; uniform sampler2D uT; uniform float uH, uDicht, uAlfa, uDonker; uniform int uLaag, uLos; uniform vec2 uS[3], uP[12]; uniform vec3 uO[2]; uniform vec4 uSch;
  float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d*clamp(dot(p - a, d)/dot(d, d), 0., 1.)); }
  void main(){
    vec2 t = vec2(vP.x, vP.y/uH); if(t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) discard;
    vec4 c = uSch.z > 0. ? texture(uT, t, uSch.z) : texture(uT, t);
    if(uSch.z <= 0.) for(int i=0;i<2;i++) if(uO[i].z > 0. && uDicht > .01){ vec2 q = (vP - uO[i].xy)/(uO[i].z*vec2(1.5, 1.25)); float rand = 1. - smoothstep(.72, 1., length(q)), lijn = mix(-1.15, .72, uDicht) + .22*(1. - q.x*q.x)*uDicht;
      if(rand > 0. && q.y < lijn + .12){ vec2 v = vec2(vP.x, uO[i].y - uO[i].z*(1.45 + .5*(q.y + 1.)*.5)); vec4 lid = texture(uT, vec2(v.x, v.y/uH), 1.2); lid.rgb *= .93; float wimper = 1. - smoothstep(.0, .16, abs(q.y - lijn)); lid.rgb *= 1. - .62*wimper; c = mix(c, lid, rand*(1. - smoothstep(lijn, lijn + .12, q.y))); } }
    // welk stuk hoort bij welke laag: staart, poten of de rest
    float ds = 9., ts = -1.; if(uS[2].x >= 0.){ ds = min(seg(vP, uS[0], uS[1]), seg(vP, uS[1], uS[2])); ts = dot(vP - uS[0], uS[2] - uS[0])/dot(uS[2] - uS[0], uS[2] - uS[0]); }
    float dp = 9., d2 = 9., tp = -1.; int wie = -1; if(uP[2].x > 0.) for(int k=0;k<4;k++){ float d = min(seg(vP, uP[k*3], uP[k*3+1]), seg(vP, uP[k*3+1], uP[k*3+2])); if(d < dp){ d2 = dp; dp = d; wie = k; tp = (vP.y - uP[k*3].y)/(uP[k*3+2].y - uP[k*3].y); } else d2 = min(d2, d); }
    float st = ds < dp*.95 && ds < .13 ? ts : -1.; if(st > 0. || dp > .15) tp = -1.;
    float a = 1.;
    if(uLaag == 1) a = smoothstep(.06, .2, st);
    else if(uLaag >= 2 && uLaag <= 5) a = wie == uLaag - 2 ? smoothstep(-.04, .2, tp)*(1. - (1. - smoothstep(.012, .03, d2 - dp))*smoothstep(.28, .46, tp)) : 0.;   // smalle randjes van de andere poot weg
    else if(uLaag == 6) a = (1. - smoothstep(.22, .34, st)*(1. - smoothstep(.58, .74, ds/dp)))*(1. - (uLos > 0 ? smoothstep(.3, .46, tp) : 0.));
    if(uSch.z > 0.){ vec2 rd = smoothstep(vec2(0.), vec2(.07, .05), t)*smoothstep(vec2(0.), vec2(.04, .02), 1. - t); a *= rd.x*rd.y; uit = vec4(vec3(.11, .06, .02), 1.)*c.a*a*uAlfa; return; }
    c.rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(.42, .5, .1)), dot(c.rgb, vec3(.3, .56, .1)), dot(c.rgb, vec3(.24, .46, .2))), .1)*.985*uDonker;
    uit = c*a*uAlfa; }`;

  let cv, gl, pr, U = {}, mis = false, tex = new Map(), nu = null, oud = null, wis = 1, host = null, laatst = 0, bezig = false;
  // beweging
  const v = {kx:0, ky:0, kt:0, vx:0, vy:0, vt:0, dx:0, dy:0, dt:0, adem:0, sf:0, sa:.25, sdoel:.25, sh:0, knip:0, knipT:1.5, loop:0, loopDoel:0, fase:0, oor:0, voor:0, zak:0, vz:0, blij:0, aai:0, vinger:0, volg:0, idee:1};
  const kan = () => { if(mis || /[?&](plat|stil)\b/.test(location.search)) return false; if(gl) return !gl.isContextLost();
    try{
      cv = document.createElement('canvas'); cv.className = 'levend'; gl = cv.getContext('webgl2', {alpha:true, premultipliedAlpha:true, antialias:false, powerPreference:'low-power'}); if(!gl) throw 0;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); mis = true; document.querySelectorAll('.leeft').forEach(h => h.classList.remove('leeft')); cv.remove(); });
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if(!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
      for(let i=0, n=gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i<n; i++){ const q = gl.getActiveUniform(pr, i).name; U[q.replace('[0]','')] = gl.getUniformLocation(pr, q); }
      const P = [], I = []; for(let j=0;j<=NY;j++) for(let i=0;i<=NX;i++) P.push(i/NX, j/NY); for(let j=0;j<NY;j++) for(let i=0;i<NX;i++){ const a = j*(NX+1) + i, b = a + NX + 1; I.push(a, b, a+1, a+1, b, b+1); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'uv'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); return true;
    }catch(e){ console.warn('levende hond uit:', e && e.message); mis = true; return false; } };

  const haal = src => new Promise((ja, nee) => { const i = new Image(); i.onload = () => ja(i); i.onerror = nee; i.src = src; });
  // foto plus gekleurde halsband wordt één plaatje op de videokaart
  function laad(n, band){
    const s = n + '|' + band; if(tex.has(s)) return tex.get(s);
    const o = {n, klaar:false, f:fotoF(n), rig:null}; tex.set(s, o);
    o.wacht = Promise.all([haal(`art/${n}.webp`), band && ART.has(n + '_m') ? haal(`art/${n}_m.webp`) : null]).then(([a, m]) => {
      const c = document.createElement('canvas'); c.width = a.naturalWidth; c.height = a.naturalHeight; const x = c.getContext('2d');
      x.drawImage(a, 0, 0);
      if(m){ const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const y = k.getContext('2d'); y.drawImage(m, 0, 0, c.width, c.height); y.globalCompositeOperation = 'source-in'; y.fillStyle = band; y.fillRect(0, 0, c.width, c.height);
        const vorm = document.createElement('canvas'); vorm.width = c.width; vorm.height = c.height; vorm.getContext('2d').drawImage(a, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(k, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(vorm, 0, 0); }
      o.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      o.h = c.height/c.width; const [ras, , maat, houding] = n.split('_'), r = RIG[`${ras}_${maat}_${houding}`] || {}, H = o.h/100, pt = l => l && l.map((q, i) => i % 2 ? q*H : q/100);
      o.houding = houding; o.rig = {k:r.k ? [r.k[0]/100, r.k[1]*H, r.k[2]/100, r.k[3]*H] : [0,0,0,0], n:pt(r.n) || [0,0], s:pt(r.s) || [-1,-1,-1,-1,-1,-1], p:pt(r.p), o:[0,1].flatMap(i => r.o && r.o[i*3] ? [r.o[i*3]/100, r.o[i*3+1]*H, r.o[i*3+2]/100] : [0,0,0]),
        b:houding === 'staan' ? [.46, .5*o.h] : houding === 'zit' ? [.62, .55*o.h] : houding === 'lig' ? [.4, .6*o.h] : [.36, .5*o.h]};
      o.klaar = true;
      if(tex.size > 9) for(const [s2, q] of tex) if(q !== nu && q !== oud && q !== o && q.klaar){ gl.deleteTexture(q.t); tex.delete(s2); break; }
      return o;
    }).catch(() => { tex.delete(s); return null; });
    return o;
  }
  // hang het doek in een .hond (of een ander vak met .foto) en laat deze foto leven
  function toon(vak, n, band, o={}){
    if(!n || !vak || !kan()) return false;
    host = vak; const h = laad(n, band), start = () => { if(host !== vak || !h.klaar || !vak.isConnected) return;
      if(nu !== h){ const zelfde = nu && nu.n.split('_')[0] === h.n.split('_')[0] && !o.hard; oud = zelfde ? nu : null; wis = zelfde ? 0 : 1; nu = h; if(zelfde) v.vz += 1.1; }
      v.schaduw = o.schaduw || 0; if(cv.parentNode !== vak) vak.append(cv); vak.classList.add('leeft'); maat(); teken(); lus(); };
    if(h.klaar) start(); else h.wacht.then(start);
    return true;
  }
  function maat(){ const b = cv.getBoundingClientRect().width, r = Math.min(devicePixelRatio || 1, 2.5)*(cv.dataset.zoom || 1), w = Math.min(1400, Math.round(b*r)), h = Math.round(w*(Y1-Y0)/(X1-X0)); if(w && (Math.abs(cv.width - w) > 2)){ cv.width = w; cv.height = h; } }
  function lus(){ if(bezig) return; bezig = true; laatst = performance.now(); requestAnimationFrame(tik); }
  function tik(t){
    if(!cv.isConnected || document.hidden || !cv.offsetParent || mis){ bezig = false; return; }
    const dt = Math.min(.05, (t - laatst)/1000); laatst = t; leven(dt, t/1000); if(LEEF.stap) LEEF.stap(dt); if(cv.isConnected){ if(Math.random() < .03) maat(); teken(dt); } requestAnimationFrame(tik);
  }
  const veer = (x, vx, doel, k, d, dt) => { const a = (doel - x)*k - vx*d; vx += a*dt; return [x + vx*dt, vx]; };
  function leven(dt, t){
    const g = LEEF.gemoed, slaapt = nu && nu.houding === 'slaap';
    v.adem += dt*(slaapt ? 1.55 : g.hijg ? 11 : 2.6 + g.druk*2);
    // knipperen; bij aaien gaan de ogen half dicht
    v.knipT -= dt; if(v.knipT < 0){ v.knip = 1; v.knipT = Math.random() < .16 ? .28 : 2 + Math.random()*4; } v.knip = Math.max(0, v.knip - dt*5.5);
    v.aai = Math.max(0, v.aai - dt*.9); v.blij = Math.max(0, v.blij - dt*.5); v.volg = Math.max(0, v.volg - dt);
    // kijken: eerst je vinger, anders eigen ideeën
    if(v.volg <= 0){ v.idee -= dt; if(v.idee < 0){ v.idee = 1.2 + Math.random()*3.2; const r = Math.random(); if(r < .3){ v.dx = v.dy = v.dt = 0; } else { v.dx = (Math.random()*2 - 1)*.85; v.dy = Math.random()*.9 - .4 + g.sip*.5; v.dt = r > .82 ? (Math.random() < .5 ? -.13 : .11) : (Math.random() - .5)*.06; } } }
    const kx = v.kx; [v.kx, v.vx] = veer(v.kx, v.vx, v.dx, 42, 9.5, dt); [v.ky, v.vy] = veer(v.ky, v.vy, v.dy + (v.loop > .1 ? .12 : 0), 42, 9.5, dt); [v.kt, v.vt] = veer(v.kt, v.vt, v.dt + g.sip*.07, 34, 8, dt); [v.zak, v.vz] = veer(v.zak, v.vz, 0, 190, 15, dt);
    v.oor += (-v.vx*.075 + Math.sin(v.fase*2)*.05*v.loop - v.oor)*Math.min(1, dt*9);
    // kwispelen: hoe blijer, hoe sneller en breder
    const w = slaapt ? 0 : Math.min(1, g.blij + v.blij + v.aai*.7); v.sa += (w - v.sa)*Math.min(1, dt*2.2); v.sf += dt*(4 + 15*v.sa); v.sh += ((slaapt ? 0 : v.sa*.22 - g.sip*.12) - v.sh)*Math.min(1, dt*3);
    v.loop += (v.loopDoel - v.loop)*Math.min(1, dt*7); if(v.loop < .01) v.loop = 0;
  }
  function teken(dt = 0){
    if(!nu || !nu.klaar || !cv.width) return; if(wis < 1){ wis = Math.min(1, wis + dt*4.2); if(wis >= 1) oud = null; }
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr);
    const zacht = q => q*q*(3 - 2*q);
    if(oud) hond(oud, 1 - zacht(Math.max(0, wis*1.7 - .7))); hond(nu, oud ? zacht(Math.min(1, wis*1.6)) : 1);
  }
  function hond(h, alfa){
    const r = h.rig, slaapt = h.houding === 'slaap', zit = h.houding !== 'staan', loop = r.p ? v.loop : 0;
    gl.bindTexture(gl.TEXTURE_2D, h.t); const f1 = (n, x) => gl.uniform1f(U[n], x);
    gl.uniform4f(U.uKader, (1 - h.f)/2, 0, h.f, 0); gl.uniform4f(U.uDoek, X0, Y0, X1, Y1); f1('uH', h.h); f1('uDonker', LEEF.licht);
    f1('uAdem', Math.sin(v.adem)*(slaapt ? .034 : LEEF.gemoed.hijg ? .02 : .016)); gl.uniform2fv(U.uBuik, r.b); gl.uniform4fv(U.uKop, r.k); gl.uniform2fv(U.uNek, r.n);
    gl.uniform2f(U.uKijk, v.kx*.9, v.ky*.8); f1('uKantel', v.kt + Math.sin(v.adem)*.006); f1('uOor', v.oor);
    f1('uStaart', v.sh*(zit ? .35 : 1) + Math.sin(v.sf)*(.03 + v.sa*(zit ? .15 : .2))); gl.uniform2fv(U.uS, r.s); gl.uniform3fv(U.uO, r.o);
    f1('uDicht', slaapt ? 0 : Math.max(Math.sin(Math.min(1, v.knip)*Math.PI), Math.min(.72, v.aai*1.3), LEEF.gemoed.sip*.35));
    f1('uZak', v.zak*.5); gl.uniform1i(U.uLos, loop ? 1 : 0); gl.uniform2fv(U.uP, r.p || new Float32Array(24));
    const s = v.fase, hoek = [], knie = []; f1('uBob', -Math.abs(Math.sin(s))*.014*loop);
    [0, Math.PI, Math.PI, 0].forEach((q, i) => { const c = s + q, voor = i < 2; hoek.push(-Math.sin(c)*(voor ? .36 : .33)*loop); knie.push(Math.max(0, Math.cos(c))*(voor ? .75 : .55)*loop); });
    gl.uniform1fv(U.uHoek, hoek); gl.uniform1fv(U.uKnie, knie);
    const lagen = loop ? [1, 5, 3, 6, 4, 2] : r.s[4] >= 0 ? [1, 6] : [0]; const pas = l => { if(l === 1 && r.s[4] < 0) return; gl.uniform1i(U.uLaag, l); gl.drawElements(gl.TRIANGLES, NX*NY*6, gl.UNSIGNED_SHORT, 0); };
    // slagschaduw: dezelfde hond, plat op de vloer en wazig
    if(v.schaduw){ f1('uAlfa', .30*alfa); gl.uniform4f(U.uSch, v.schaduw*.33, .3, 2.6, 0); pas(0); }
    f1('uAlfa', alfa); gl.uniform4f(U.uSch, 0, 1, 0, 0); lagen.forEach(pas);
  }
  return {
    kan, toon, v, stap:null, licht:1, gemoed:{blij:.25, sip:0, druk:0, hijg:false},
    // kijk naar een punt op het scherm
    kijk(x, y, duur=2.6){ if(!cv || !cv.isConnected || !nu || !nu.rig || !nu.rig.k[2]) return; const b = cv.getBoundingClientRect(), k = nu.rig.k, om = cv.closest('.omgedraaid') ? -1 : 1; let fx = (k[0]*nu.f + (1 - nu.f)/2 - X0)/(X1 - X0); if(om < 0) fx = 1 - fx;
      const cx = b.left + fx*b.width, cy = b.bottom - ((nu.h - k[1])*nu.f - Y0)/(Y1 - Y0)*b.height, d = b.width*.4; v.dx = Math.max(-1.1, Math.min(1.1, (x - cx)/d))*om; v.dy = Math.max(-.9, Math.min(1.1, (y - cy)/d)); v.dt = v.dy*.05 + (v.dx < -.3 ? -.05 : 0); v.volg = duur; },
    aai(k=1){ v.aai = Math.min(1, v.aai + k); }, blij(k=1){ v.blij = Math.min(1.4, v.blij + k); v.vz -= .9*k; }, scheef(){ v.dt = v.kt > 0 ? -.17 : .16; v.dx = .1; v.dy = -.1; v.volg = 1.8; },
    // lopen: afstand in hondbreedtes; de poten draaien precies zo snel dat de voeten niet glijden
    loopt(aan){ v.loopDoel = aan ? 1 : 0; }, stapje(b){ const L = nu && nu.rig.p ? (nu.rig.p[5] - nu.rig.p[1])*nu.f : .2; v.fase += b/(4*L*Math.sin(POOT_BOOG))*Math.PI*2*.8; },
    get doek(){ return cv; }, get nu(){ return nu; }, forceer(o){ Object.assign(v, o); teken(); }, klaar(n, band){ if(!kan()) return Promise.resolve(null); const h = laad(n, band); return h.klaar ? Promise.resolve(h) : h.wacht; }
  };
})();
