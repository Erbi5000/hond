'use strict';
// ===== DE 3D-WERELD VAN HET UITLAATSPEL (v16) =====
// loop.js bepaalt wat er gebeurt; dit bestand tekent het. Straat, park en losloopveld zijn opgebouwd uit
// stukken van 12 meter die steeds opnieuw vooraan aanschuiven. Alles is echt 3D, met zon en schaduw.
// Kan een toestel geen WebGL2, dan geeft wereldMaak null terug en tekent loop.js zelf (de oude manier).
const WERELD = {r:null, tex:{}, mislukt:false};
const SEG = 12, NSEG = 8, BEHOUD = 18;   // BEHOUD: zo ver achter de hond blijft een stuk liggen

function wereldKan(){
  if(WERELD.mislukt || /[?&]plat\b/.test(location.search) || typeof THREE === 'undefined') return false;
  if(WERELD.r) return true;
  try{
    const cv = document.createElement('canvas'); cv.className = 'wereld';
    const r = new THREE.WebGLRenderer({canvas:cv, antialias:true, powerPreference:'high-performance'});
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); WERELD.r = null; WERELD.tex = {}; });
    WERELD.r = r; WERELD.cv = cv; return true;
  }catch(_){ WERELD.mislukt = true; return false; }
}
function wTex(n, tegel, geenKleur){
  const k = n + (tegel||''); if(WERELD.tex[k]) return WERELD.tex[k];
  const t = new THREE.TextureLoader().load(`art/${n}.webp`, undefined, undefined, () => { WERELD.mislukt = true; }); if(!geenKleur) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, WERELD.r.capabilities.getMaxAnisotropy()); if(tegel) t.wrapS = t.wrapT = tegel === 'spiegel' ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
  return WERELD.tex[k] = t;
}
// vast toeval, zodat elke straat er bij elke wandeling anders uitziet maar niet verspringt
function wDobbel(z){ let s = z >>> 0 || 1; return (a=1, b) => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 13, 3266489917); t = ((t ^ t >>> 16) >>> 0) / 4294967296; return b === undefined ? t*a : a + t*(b - a); }; }

function wereldMaak(o, veld, park, avond, regen, wit){
  if(!wereldKan()) return null;
  const T = THREE, R = WERELD.r, scene = new T.Scene(), rnd0 = wDobbel(1 + Math.floor(Math.random()*1e9));
  const kies = l => l[Math.floor(rnd0()*l.length)];
  const weg = [];                                                       // alles wat na de wandeling opgeruimd moet
  const bocht = {uBocht:{value:0}, uHel:{value:-.0011}};
  // De weg buigt zacht opzij en naar beneden in de verte: dat geeft vaart en verbergt de horizon.
  const BUIG = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
  mvPosition = modelViewMatrix * mvPosition; float dBuig = max( 0.0, - mvPosition.z - 5.0 ); mvPosition.x += uBocht * dBuig * dBuig; mvPosition.y += uHel * dBuig * dBuig;
  gl_Position = projectionMatrix * mvPosition;`;
  function buig(m, extra){ m.onBeforeCompile = s => { Object.assign(s.uniforms, bocht); s.vertexShader = 'uniform float uBocht; uniform float uHel;\n' + s.vertexShader.replace('#include <project_vertex>', BUIG); if(extra) extra(s); }; m.customProgramCacheKey = () => 'buig' + (extra ? extra.naam || extra.toString().length : ''); weg.push(m); return m; }
  const rechteNormaal = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); }; rechteNormaal.naam = 'blad';
  // Sneeuw blijft liggen op alles wat naar boven kijkt; op de paden is hij deels weggelopen.
  const SN = `#include <normal_fragment_maps>
  { float op = dot( normalize( nonPerturbedNormal ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
    float ru = snRuis( vSneeuw, 1.0 ) * 0.5 + snRuis( vSneeuw, 3.0 ) * 0.32 + snRuis( vSneeuw, 9.0 ) * 0.18, li = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) );
    float spoor = uPad * 0.3 * ( 1.0 - smoothstep( 0.0, 0.5, abs( abs( vSneeuw.x + sin( vSneeuw.y * 0.5236 ) * 0.18 ) - 0.55 ) ) );
    float half1 = uDek - spoor, dek = uBlad > 0.5 ? smoothstep( 0.05, 0.6, op + ( ru - 0.5 ) * 0.5 + li * 0.5 ) * uDek : smoothstep( 0.3, 0.75, op ) * smoothstep( 1.0 - half1 - 0.22, 1.0 - half1 + 0.22, ru + ( 0.25 - li ) * 0.35 * uPad );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 0.85, 0.93 ) * ( 0.94 + ru * 0.12 ), dek ); }`;
  // ruis die elke 12 meter (een stuk weg) naadloos rondloopt
  const RUIS = `varying vec2 vSneeuw; uniform float uDek; uniform float uPad; uniform float uBlad;
  float snH( vec2 p, float n ){ p.y = mod( p.y, n ); p = fract( p * vec2( 0.1031, 0.1137 ) + 0.37 ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.31 ); }
  float snRuis( vec2 q, float f ){ q *= f; vec2 i = floor( q ), g = fract( q ); g = g * g * ( 3.0 - 2.0 * g ); float n = 12.0 * f; return mix( mix( snH( i, n ), snH( i + vec2( 1, 0 ), n ), g.x ), mix( snH( i + vec2( 0, 1 ), n ), snH( i + vec2( 1, 1 ), n ), g.x ), g.y ); }
`;
  const besneeuw = m => { if(!wit) return m; const o = m.onBeforeCompile, k = m.customProgramCacheKey; m.dek = {value:.95}; m.pad = {value:0}; m.isBlad = {value:m.isMeshLambertMaterial ? 1 : 0}; m.customProgramCacheKey = () => k() + '|wit';
    m.onBeforeCompile = s => { o(s); s.uniforms.uDek = m.dek; s.uniforms.uPad = m.pad; s.uniforms.uBlad = m.isBlad; s.vertexShader = 'varying vec2 vSneeuw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSneeuw = position.xz;'); s.fragmentShader = RUIS + s.fragmentShader.replace('#include <normal_fragment_maps>', SN); }; return m; };
  const nat = regen ? .68 : 1, std = (p) => besneeuw(buig(new T.MeshStandardMaterial({roughness:.95, metalness:0, vertexColors:true, ...p})));
  const metN = (n, k, ruw=.95, l=1) => std({map:wTex(n, 'tegel'), normalMap:wTex(n+'_n', 'tegel', true), normalScale:new T.Vector2(k, k), roughness:regen ? Math.min(ruw, .5) : ruw, color:new T.Color(nat*l, nat*l, nat*l*1.02)});
  const blad = (n, l=1, t=[1, 1, 1]) => besneeuw(buig(new T.MeshLambertMaterial({map:wTex(n), alphaTest:.42, side:T.DoubleSide, vertexColors:true, color:new T.Color(l*t[0], l*t[1], l*t[2])}), rechteNormaal));
  // bladeren in de kleur van het seizoen
  const [k1, k2, k3] = {lente:[[1,1,1],[1.05,1.05,.95],[3.4,1.3,5]], zomer:[[1,1,1],[1,1,1],[1,1,1]], herfst:[[2.1,1.02,.4],[1.9,.72,.4],[1.6,1.15,.45]], winter:[[.85,.62,.8],[1,.66,.8],[.7,.62,.8]]}[SEIZOEN.nu()];
  const MAT = {
    klinker:metN('t_klinker', .8, .95, 1.55), gras:metN('t_gras', .55), asfalt:metN('t_asfalt', .5, .9), grind:metN('t_grind', .7), steen:metN('t_baksteen', .9, .95, 1.35), dak:metN('t_dak', 1.1, .8, 1.3),
    heg:std({map:wTex('t_heg', 'tegel')}), schors:std({map:wTex('t_schors', 'tegel')}), verf:std({roughness:.55}), metaal:std({roughness:.38, metalness:.35}),
    tros1:blad('t_tros1', 1.9, k1), tros2:blad('t_tros2', 1.75, k2), tros3:blad('t_tros3', 1.75, k3), blad:blad('t_blad', 1.1), pol:blad('t_pol', 1.15)
  };
  if(wit){ for(const [k, d] of [['klinker', .62], ['grind', .66], ['asfalt', .42]]){ MAT[k].dek.value = d; MAT[k].pad.value = 1; } MAT.asfalt.pad.value = .5; MAT.pol.dek.value = .5; for(const k of ['tros1','tros2','tros3']) MAT[k].dek.value = .9; }
  // ruit: donkere kamer, gordijnen en een streep lucht; 's avonds brandt er licht
  const ruitTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 0, 256);
    if(avond){ g.addColorStop(0, '#ffdf9e'); g.addColorStop(1, '#d98f3e'); } else { g.addColorStop(0, '#9db4c6'); g.addColorStop(.35, '#4e5f6b'); g.addColorStop(1, '#20272b'); } x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for(const s of [0, 1]) for(let i=0;i<6;i++){ x.fillStyle = `rgba(${avond ? '255,236,200' : '225,226,222'},${.8 - i*.03})`; const b = 9; x.fillRect(s ? 256 - (i+1)*b : i*b, 0, b - 2, 256); }
    x.fillStyle = avond ? 'rgba(90,50,20,.55)' : 'rgba(70,96,60,.9)'; for(let i=0;i<3;i++){ x.beginPath(); x.ellipse(90 + i*38, 232, 13, 26, 0, 0, 7); x.fill(); }
    if(!avond){ x.globalAlpha = .3; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(60, 0); x.lineTo(150, 0); x.lineTo(40, 256); x.lineTo(-50, 256); x.fill(); x.globalAlpha = 1; }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; weg.push(t); return t; })();
  MAT.ruit = avond ? buig(new T.MeshBasicMaterial({map:ruitTex, vertexColors:true})) : std({map:ruitTex, roughness:.18, metalness:.1});
  MAT.licht = buig(new T.MeshBasicMaterial({color:avond ? '#ffe2a6' : '#f3efe2', vertexColors:true}));

  // ---------- bouwen: vormen verzamelen per materiaal en samenvoegen (weinig tekenopdrachten, dus vlot) ----------
  const WIT = new T.Color(1, 1, 1);
  class Bouw {
    constructor(){ this.m = {}; }
    zet(mat, g, x=0, y=0, z=0, kl=WIT, rx=0, ry=0, rz=0){
      if(g.index) g = g.toNonIndexed(); g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, -z));
      const c = kl.isColor ? kl : new T.Color(kl), n = g.attributes.position.count; if(!g.attributes.color){ const a = new Float32Array(n*3); for(let i=0;i<n;i++){ a[i*3] = c.r; a[i*3+1] = c.g; a[i*3+2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); }
      (this.m[mat] = this.m[mat] || []).push(g); return this;
    }
    // doos met een patroon dat in meters herhaalt
    doos(mat, b, h, d, x, y, z, kl, tegel=0, ry=0){ const g = new T.BoxGeometry(b, h, d); if(tegel){ const u = g.attributes.uv, n = g.attributes.normal; for(let i=0;i<u.count;i++){ const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); u.setXY(i, u.getX(i)*(nx > .5 ? d : b)/tegel, u.getY(i)*(ny > .5 ? d : h)/tegel); } } return this.zet(mat, g, x, y + h/2, z, kl, 0, ry); }
    // plat stuk grond van x0 tot x1 en z0 tot z1; kleurverloop per hoek tegen een saaie herhaling
    grond(mat, x0, x1, z0, z1, y, tegel, kl=WIT, wis=0){ const nx = Math.max(1, Math.round((x1 - x0)/4)), nz = Math.max(1, Math.round((z1 - z0)/2)), g = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); const p = g.attributes.position, u = g.attributes.uv, a = new Float32Array(p.count*3), c = new T.Color(kl);
      for(let i=0;i<p.count;i++){ const X = p.getX(i) + (x0 + x1)/2, Z = p.getY(i) + (z0 + z1)/2; u.setXY(i, X/tegel, Z/tegel); const w = 1 + wis*(Math.sin(X*.7 + Math.cos(Z*Math.PI/6)*1.7)*.5 + Math.sin(Z*Math.PI/6*2 + X*.31)*.5); a[i*3] = c.r*w; a[i*3+1] = c.g*w; a[i*3+2] = c.b*w; }
      g.setAttribute('color', new T.BufferAttribute(a, 3)); return this.zet(mat, g, (x0 + x1)/2, y, (z0 + z1)/2, kl, -Math.PI/2); }
    af(doel, schaduwloos=[]){ for(const [k, l] of Object.entries(this.m)){ const g = T.mergeGeometries(l), me = new T.Mesh(g, MAT[k]); l.forEach(q => q.dispose()); weg.push(g); me.receiveShadow = !['ruit','licht','tros1','tros2','tros3','blad'].includes(k); me.castShadow = !['klinker','gras','asfalt','grind','ruit','licht','pol'].includes(k) && !schaduwloos.includes(k); me.frustumCulled = false; if(me.castShadow && MAT[k].alphaTest){ me.customDepthMaterial = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking, map:MAT[k].map, alphaTest:.42}); weg.push(me.customDepthMaterial); } doel.add(me); } return doel; }
  }
  // een kroon van echte bladerfoto's: vlakken rondom, belicht alsof het een bol is
  function kroon(B, x, y, z, rx, ry, n, maat, mats, licht=1){
    for(let i=0;i<n;i++){ const f = i/n*Math.PI*(3 - Math.sqrt(5))*n, h = 1 - 2*(i + .5)/n, q = Math.sqrt(1 - h*h), dx = Math.cos(f)*q, dz = Math.sin(f)*q, s = rnd0(.5, .86), m = maat*rnd0(.8, 1.25), g = new T.PlaneGeometry(m, m), N = g.attributes.normal;
      const e = new T.Euler(rnd0(-.45, .45) - h*.35, rnd0(-.8, .8), rnd0(-.5, .5)); g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(e));
      const P = g.attributes.position; for(let k=0;k<4;k++){ const v = new T.Vector3(dx*.8 + P.getX(k)/maat*.7, h*.9 + P.getY(k)/maat*.7 + .15, dz*.8 + P.getZ(k)/maat*.7 + .25).normalize(); N.setXYZ(k, v.x, v.y, v.z); }
      const l = licht*(.74 + .32*(h + 1)/2)*rnd0(.9, 1.1); B.zet(kies(mats), g, x + dx*rx*s, y + h*ry*s, z + dz*rx*s, new T.Color(l*rnd0(.95, 1.08), l, l*.92)); }
  }
  function boom(B, x, z, h=6.2, r=1.9, mats=['tros1','tros2','tros3'], kl=1){
    const st = h*.42, d = .05*h*.6; const c = new T.CylinderGeometry(d*.62, d, st + 1, 9, 3), u = c.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i, u.getX(i)*2, u.getY(i)*h/2.4); B.zet('schors', c, x, (st + 1)/2, z, '#d8cfc2', 0, rnd0(6), rnd0(-.03, .03));
    for(let i=0;i<4;i++){ const a = i*1.6 + rnd0(1), g = new T.CylinderGeometry(d*.18, d*.42, r*1.3, 6); g.translate(0, r*.65, 0); B.zet('schors', g, x, st + .35 + i*.12, z, '#cfc5b6', Math.cos(a)*.75, 0, Math.sin(a)*.75); }
    kroon(B, x, st + r*.95, z, r*1.12, r*.95, Math.round(15 + r*6), r*1.05, mats, kl);
  }
  const struik = (B, x, z, r=.55, mats=['tros1','tros2'], kl=1) => kroon(B, x, r*.72, z, r, r*.7, 9, r*1.35, mats, kl);
  function heg(B, x, z, b, h, d, kl='#ffffff'){ B.doos('heg', b, h, d, x, 0, z, kl, 1.1); const n = Math.round((b + d)*3); for(let i=0;i<n;i++){ const g = new T.PlaneGeometry(.5, .5), N = g.attributes.normal; for(let k=0;k<4;k++) N.setXYZ(k, .1, .9, .4); B.zet('blad', g, x + rnd0(-b/2, b/2), h - .02 + rnd0(-.03, .05), z + rnd0(-d/2, d/2), new T.Color(kl).multiplyScalar(rnd0(.75, 1)), rnd0(-.9, -.4), rnd0(-1, 1)); } }
  function pollen(B, n, fx, z0, z1, s0=.22, s1=.42, kl='#ffffff'){ for(let i=0;i<n;i++){ const s = rnd0(s0, s1), x = fx(), z = rnd0(z0, z1), g = new T.PlaneGeometry(s*2, s), N = g.attributes.normal; for(let k=0;k<4;k++) N.setXYZ(k, 0, 1, .15); B.zet('pol', g, x, s*.46, z, new T.Color(kl).multiplyScalar(rnd0(.72, 1.05)), 0, rnd0(-.6, .6)); } }
  function lamp(B, x, z, kant=-1){ B.zet('metaal', new T.CylinderGeometry(.045, .075, 3.7, 10), x, 1.85, z, '#2c3b34').zet('metaal', new T.CylinderGeometry(.11, .14, .5, 10), x, .25, z, '#2c3b34').zet('metaal', new T.CylinderGeometry(.16, .05, .1, 6), x, 3.72, z, '#2c3b34').zet('licht', new T.CylinderGeometry(.17, .1, .36, 6), x, 3.95, z).zet('metaal', new T.ConeGeometry(.26, .24, 6), x, 4.25, z, '#2c3b34').zet('metaal', new T.SphereGeometry(.035, 6, 5), x, 4.4, z, '#2c3b34'); lampen.push([x, z]); }
  const lampen = [];
  // ---------- huizen: een Nederlands rijtje ----------
  function huis(B, x, z, s, kleuren){ // s = 1: gevel kijkt naar rechts (staat links), -1 andersom; z = midden, 6 m breed
    const {steen, deur, kozijn} = kleuren, H = 5.3, D = 4.4, spiegel = rnd0() < .5 ? 1 : -1, op = (dz, y, b, h, mat, dik, kl, uit=0) => B.doos(mat, dik, h, b, x + s*(dik/2 + uit), y, z + dz*spiegel, kl);
    B.doos('steen', D*2, H, 6, x - s*D, 0, z, steen, 1.5);
    // plint, dakgoot en dakrand
    op(0, 0, 6, .28, 'verf', .04, '#6d6660'); op(0, H - .06, 6.02, .2, 'verf', .34, '#ece7dc'); op(0, H + .12, 6.02, .06, 'verf', .4, '#7e8589');
    const L = Math.hypot(D, 3.1), g = new T.PlaneGeometry(L, 6, 3, 2), u = g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i, u.getY(i)*6/1.2, u.getX(i)*L/1.2*(s > 0 ? -1 : 1)); g.rotateX(-Math.PI/2); g.rotateZ(-s*Math.atan2(3.1, D)); B.zet('dak', g, x - s*(D/2 - .15), H + 1.6, z, kleuren.dak);
    B.doos('steen', .7, 1.3, .9, x - s*D, H + 2.75, z + 2.4*spiegel, steen, 1.5).doos('verf', .82, .1, 1.02, x - s*D, H + 4.05, z + 2.4*spiegel, '#8b8680');
    // ramen: kozijn, ruit, tussenstijl en vensterbank
    const raam = (dz, y, b, h, stijl) => { op(dz, y, b, h, 'verf', .05, kozijn); const q = new T.PlaneGeometry(b - .16, h - .16); B.zet('ruit', q, x + s*.056, y + h/2, z + dz*spiegel, avond && rnd0() < .35 ? '#2b2c38' : '#ffffff', 0, s*Math.PI/2); if(stijl) op(dz, y, .07, h, 'verf', .075, kozijn); op(dz, y - .1, b + .16, .1, 'verf', .14, '#d9d4c8'); op(dz, y + h, b + .2, .2, 'steen', .02, '#c98a70'); };
    raam(1.15, .75, 2.5, 1.65, true); raam(1.45, 3.2, 1.7, 1.35, true); raam(-1.5, 3.2, 1.3, 1.35, false);
    op(-1.6, .12, 1.14, 2.45, 'verf', .05, kozijn); op(-1.6, .12, .94, 2.1, 'verf', .08, deur); { const q = new T.PlaneGeometry(.5, .55); B.zet('ruit', q, x + s*.086, 1.75, z - 1.6*spiegel, WIT, 0, s*Math.PI/2); } op(-1.6, 2.62, 1.6, .1, 'verf', .75, '#ece7dc'); op(-1.6, 0, 1.3, .14, 'verf', .7, '#a39c92');
    if(rnd0() < .55){ B.doos('verf', 1.7, 1.25, 2.3, x - s*1.5, H + .65, z + .4*spiegel, '#e6e1d6').doos('verf', 2, .1, 2.6, x - s*1.45, H + 1.9, z + .4*spiegel, '#54565a'); const q = new T.PlaneGeometry(1.9, .85); B.zet('ruit', q, x - s*.64, H + 1.3, z + .4*spiegel, WIT, 0, s*Math.PI/2); }
  }
  const KL = {steen:['#ffffff','#e9d3c4','#d9c0b0','#fff0dc'], dak:['#ffffff','#8d8f96','#c9b0a4'], deur:['#2f5d4a','#27405f','#7a2f2a','#3a3f45','#c08a2e','#5a7d8c'], auto:['#7d1f22','#24415f','#a7adb3','#e6e6e2','#2b2e33','#56705a']};
  function auto(B, x, z, kl, om=1){ // een gewone gezinsauto uit een getekend zijaanzicht
    const p = new T.Shape(); [[-2.02,.42],[-2.05,.75],[-1.95,.95],[-1.2,1.02],[-.55,1.44],[.75,1.47],[1.45,1.06],[1.95,.98],[2.06,.7],[2.02,.4]].forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath();
    const e = new T.ExtrudeGeometry(p, {depth:1.46, bevelEnabled:true, bevelThickness:.1, bevelSize:.07, bevelSegments:3, steps:1}); e.translate(0, 0, -.73); e.rotateY(om*Math.PI/2); B.zet('metaal', e, x, 0, z, kl);
    const w = new T.Shape(); [[-1.02,1.04],[-.5,1.38],[.7,1.4],[1.28,1.06]].forEach(([a, b], i) => i ? w.lineTo(a, b) : w.moveTo(a, b)); w.closePath(); const r = new T.ExtrudeGeometry(w, {depth:1.68, bevelEnabled:false}); r.translate(0, 0, -.84); r.rotateY(om*Math.PI/2); B.zet('metaal', r, x, 0, z, '#1d252b');
    for(const [a, b] of [[-1.02, 1.2], [1.3, 1.2]]){ const g = new T.PlaneGeometry(1.24, a < 0 ? .5 : .62); g.rotateX(a < 0 ? .62 : -.62); }
    for(const a of [-1.28, 1.3]) for(const b of [-.76, .76]){ const q = new T.CylinderGeometry(.33, .33, .22, 16); q.rotateZ(Math.PI/2); B.zet('verf', q, x + b, .33, z + a*om, '#17181a'); const v = new T.CylinderGeometry(.19, .19, .235, 10); v.rotateZ(Math.PI/2); B.zet('metaal', v, x + b, .33, z + a*om, '#b5b9bd'); }
    for(const b of [-.55, .55]){ B.doos('licht', .32, .12, .06, x + b, .7, z + 2.1, om > 0 ? '#ffffff' : '#c23a2e'); B.doos('verf', .3, .14, .06, x + b, .72, z - 2.1, om > 0 ? '#a8201c' : '#e8e8e0'); } B.doos('verf', .5, .12, .05, x, .52, z - 2.12, '#e6c331');
  }
  function stukStraat(kruis, nr){
    const B = new Bouw(), g = new T.Group(), z0 = 0, z1 = SEG, vak = kruis ? [[0, 1.75], [5.6, SEG]] : [[0, SEG]];
    for(const [a, b] of vak){ B.grond('klinker', -1.95, 1.95, a, b, 0, 1.5).grond('gras', 2.1, 4.35, a, b, .015, 3, '#ffffff', .1).grond('klinker', 10.3, 12, a, b, .1, 1.5).grond('gras', -5.7, -2.1, a, b, .01, 3, '#f0ffe8', .12).grond('gras', 12, 15.6, a, b, .1, 3);
      B.doos('verf', .15, .06, b - a, 2.02, -.02, (a + b)/2, '#b1aca2').doos('verf', .15, .06, b - a, -2.02, -.02, (a + b)/2, '#b1aca2').doos('verf', .16, .13, b - a, 4.43, -.02, (a + b)/2, '#b9b5ac').doos('verf', .16, .13, b - a, 10.22, -.02, (a + b)/2, '#b9b5ac'); }
    B.grond('asfalt', 4.5, 10.15, z0, z1, -.03, 3); if(!kruis) for(let i=0;i<3;i++) B.grond('verf', 7.27, 7.39, i*4 + .5, i*4 + 2.4, -.02, 3, '#dcdad2');
    if(kruis){ B.grond('asfalt', -30, 4.5, 1.75, 5.6, -.03, 3).grond('asfalt', 10.15, 40, 1.75, 5.6, -.03, 3); for(let i=-3;i<=3;i++) B.grond('verf', i*.58 - .17, i*.58 + .17, 2.05, 5.3, -.018, 3, '#f1efe8'); for(const z of [1.68, 5.67]) B.doos('verf', 34, .06, .15, -13, -.03, z, '#b9b5ac');
      // verkeersbord en een tweede straatlantaarn bij de hoek
      B.zet('metaal', new T.CylinderGeometry(.03, .03, 2.5, 8), 2.5, 1.25, 1.3, '#9aa0a4'); { const q = new T.CylinderGeometry(.34, .34, .03, 4); q.rotateY(Math.PI/4); q.rotateX(Math.PI/2); B.zet('verf', q, 2.5, 2.45, 1.27, '#2a63b0'); const w = new T.ConeGeometry(.2, .3, 3); w.rotateX(0); w.scale(1, 1, .05); w.scale(1.25, 1.25, 1); B.zet('verf', w, 2.5, 2.44, 1.235, '#ffffff');
        const lijf = (b, h, x, y, a) => { const l = new T.BoxGeometry(b, h, .01); l.rotateZ(a); B.zet('verf', l, 2.5 + x, 2.38 + y, 1.215, '#1b1b1b'); }; lijf(.035, .1, 0, .03, .1); lijf(.022, .11, -.03, -.055, -.5); lijf(.022, .11, .03, -.055, .5); lijf(.018, .08, .035, .03, .8); lijf(.018, .08, -.035, .03, -.8); lijf(.035, .035, .005, .105, 0); }
      heg(B, -3.9, .9, 3.2, 1.1, .5); heg(B, -3.9, 6.5, 3.2, 1.1, .5); boom(B, -4.2, 9.2, 5.4, 1.5); struik(B, -3, 8.2, .6); struik(B, -5, 11, .7); boom(B, 3.2, 9.5, 6.4, 1.9); for(const z of [8.9]) huis(B, 16, z, -1, {steen:kies(KL.steen), dak:kies(KL.dak), deur:kies(KL.deur), kozijn:'#f2efe6'});
      B.doos('steen', 5, 5.3, .2, -8.6, 0, 10.6, '#e9d3c4', 1.5); return B.af(g); }
    for(const h of [0, 1]){
      const zm = 3 + h*6, k = {steen:kies(KL.steen), dak:KL.dak[nr % 3], deur:kies(KL.deur), kozijn:kies(['#f4f1e8','#f4f1e8','#e9e4d2','#dfe6e8'])}; k.steen = KL.steen[nr % 4]; huis(B, -5.7, zm, 1, k); huis(B, 15.7, zm, -1, {...k, deur:kies(KL.deur), steen:KL.steen[(nr + 1) % 4]});
      // voortuin: heg of muurtje, struiken, pad naar de deur
      const soort = rnd0(); if(soort < .5) heg(B, -2.42, zm - .5, .5, rnd0(.6, .95), 4.6, kies(['#ffffff','#e6f2d4','#d4e6c8'])); else { B.doos('steen', .22, .5, 4.6, -2.32, 0, zm - .5, '#ffffff', 1.5).doos('verf', .3, .07, 4.7, -2.32, .5, zm - .5, '#a7a196'); for(let i=0;i<4;i++) struik(B, -2.95 - rnd0(.5), zm - 2.3 + i*1.1, rnd0(.3, .5), kies([['tros1'],['tros2'],['tros3']]), rnd0(.9, 1.2)); }
      B.grond('klinker', -5.7, -2.1, zm + 2, zm + 2.9, .02, 1.5, '#d8d0c8'); struik(B, -4.6, zm - 1.2, rnd0(.45, .8)); if(rnd0() < .5) struik(B, -3.6, zm + 1.3, rnd0(.4, .7), ['tros3']);
      if(rnd0() < .3) boom(B, -4.1, zm + .3, 3.7, .95, ['tros2','tros3'], 1.1);
      heg(B, 12.3, zm, .5, .8, 5.2);
    }
    if(nr % 2 === 0) lamp(B, 2.4, .9); boom(B, 3.25, 6.5 + rnd0(-1, 1), rnd0(5.8, 7), rnd0(1.7, 2.15)); B.doos('verf', 1.1, .05, 1.1, 3.25, -.02, 6.5, '#5b4a38');
    if(rnd0() < .72) auto(B, 5.62, 3.2 + rnd0(1.2), kies(KL.auto), 1); if(rnd0() < .5) auto(B, 5.62, 9.2 + rnd0(.6), kies(KL.auto), 1); if(rnd0() < .5) auto(B, 9.1, 6 + rnd0(2), kies(KL.auto), -1);
    pollen(B, 46, () => rnd0(2.14, 4.3), 0, SEG, .12, .26); pollen(B, 12, () => 2.12 + rnd0(.08), 0, SEG, .1, .18);
    return B.af(g, ['schors']);
  }
  function stukPark(nr){
    const B = new Bouw(), g = new T.Group(); B.grond('grind', -1.95, 1.95, 0, SEG, 0, 2.4).grond('gras', 2.03, 34, 0, SEG, .02, 3, '#ffffff', .13).grond('gras', -34, -2.03, 0, SEG, .02, 3, '#ffffff', .13);
    for(const s of [-1, 1]){ B.doos('verf', .08, .09, SEG, s*2, -.02, 6, '#6e5138'); pollen(B, 62, () => s*(2.08 + rnd0()**2*2.6), 0, SEG, .14, .34); pollen(B, 26, () => s*rnd0(3, 9), 0, SEG, .15, .4);
      boom(B, s*rnd0(3.5, 4.4), 2 + rnd0(2) + (s > 0 ? 5 : 0), rnd0(7.4, 9), rnd0(2.3, 2.9)); boom(B, s*rnd0(7, 10), 7 + rnd0(3), rnd0(8, 11), rnd0(2.6, 3.4)); if(nr % 2) boom(B, s*rnd0(12, 18), rnd0(12), rnd0(8, 11), 3.2);
      if(rnd0() < .5) struik(B, s*rnd0(4, 6), rnd0(12), rnd0(.7, 1.2), ['tros1','tros3']); if(rnd0() < .3) struik(B, s*rnd0(3, 4), rnd0(12), .5, ['tros2']); }
    if(nr % 2 === 0) lamp(B, 2.55, 1.5); if(nr % 3 === 1) bank3d(B, -2.75, 5); return B.af(g, ['pol']);
  }
  function bank3d(B, x, z){ for(let i=0;i<3;i++) B.doos('verf', .13, .04, 1.5, x + i*.15, .44, z, '#8a5e38'); for(let i=0;i<3;i++) B.doos('verf', .035, .11, 1.5, x - .1 - i*.03, .56 + i*.15, z, '#8a5e38'); for(const d of [-.62, .62]) B.doos('metaal', .4, .06, .05, x + .13, .38, z + d, '#262a2c').doos('metaal', .05, .42, .05, x, 0, z + d, '#262a2c').doos('metaal', .05, .42, .05, x + .3, 0, z + d, '#262a2c').doos('metaal', .05, .95, .05, x - .1, .02, z + d, '#262a2c'); }
  function stukVeld(nr){ // omheind losloopveld
    const B = new Bouw(), g = new T.Group(); B.grond('gras', -34, 34, 0, SEG, 0, 3, '#ffffff', .15); pollen(B, 120, () => rnd0(-6.8, 6.8), 0, SEG, .09, .2); pollen(B, 60, () => (rnd0() < .5 ? -1 : 1)*rnd0(6.6, 8.5), 0, SEG, .2, .5);
    for(let i=0;i<44;i++){ const q = new T.CylinderGeometry(.026, .02, .012, 7); q.rotateX(.5); B.zet('licht', q, rnd0(-7, 7), .07, rnd0(12), avond ? '#6d7488' : rnd0() < .5 ? '#ffffff' : '#ffd83a'); }
    for(const s of [-1, 1]){ for(let i=0;i<4;i++) B.zet('verf', new T.CylinderGeometry(.06, .07, 1.25, 7), s*7, .62, i*3 + .2, '#8b7556'); for(const y of [.4, .75, 1.1]) B.doos('verf', .04, .09, SEG, s*7, y, 6, '#a08a68');
      boom(B, s*rnd0(9, 12), rnd0(1, 5), rnd0(7, 9.5), rnd0(2.3, 3)); boom(B, s*rnd0(13, 20), rnd0(6, 11), rnd0(8, 11), rnd0(2.6, 3.4)); if(rnd0() < .6) struik(B, s*rnd0(7.8, 9), rnd0(12), rnd0(.7, 1.2)); }
    if(nr % 3 === 0){ const q = new T.CylinderGeometry(.48, .48, 2.4, 20, 6, true); q.rotateX(Math.PI/2); MAT.tunnel = MAT.tunnel || std({roughness:.7, side:T.DoubleSide}); B.zet('tunnel', q, -4.4, .46, 6, '#3a78d4'); for(let i=0;i<5;i++){ const r = new T.TorusGeometry(.485, .025, 6, 22); B.zet('verf', r, -4.4, .46, 4.85 + i*.575, '#f2c230'); } }
    if(nr % 3 === 1){ for(const s of [-.7, .7]) B.zet('verf', new T.CylinderGeometry(.035, .035, 1, 8), 4.4 + s, .5, 5, '#f4f1e8'); for(const y of [.25, .5]) { const q = new T.CylinderGeometry(.03, .03, 1.4, 8); q.rotateZ(Math.PI/2); B.zet('verf', q, 4.4, y, 5, '#d23b3b'); } }
    if(nr % 3 === 2) bank3d(B, -5.6, 7); return B.af(g);
  }
  // ---------- opstellen ----------
  const stukken = Array.from({length:NSEG}, (_, i) => { const g = veld ? stukVeld(i) : park ? stukPark(i) : stukStraat(false, i); scene.add(g); return g; });
  const kruising = !park && !veld ? stukStraat(true, 0) : null; if(kruising){ kruising.visible = false; scene.add(kruising); } let kruisNr = -1;
  // verte: lucht en bomenrand uit de eigen parkfoto
  const mist = new T.Color(avond ? '#34406a' : wit ? '#d9e0ea' : regen ? '#aeb7bf' : '#d3dee8'); scene.fog = new T.Fog(mist, avond || regen || wit ? 22 : 40, avond ? 120 : regen || wit ? 105 : 150); scene.background = mist;
  const luchtM = new T.MeshBasicMaterial({map:wTex('t_lucht', 'spiegel'), fog:false, depthWrite:false, color:avond ? '#5d6ca4' : regen ? '#a9b0b8' : wit ? '#dfe5ee' : '#ffffff'}); weg.push(luchtM);
  { const g = new T.PlaneGeometry(330, 138); const m = new T.Mesh(g, luchtM); m.position.set(0, 52, -170); m.renderOrder = -2; scene.add(m); weg.push(g); }
  const randT = wTex('t_bosrand', 'spiegel'), randM = buig(new T.MeshBasicMaterial({map:randT, alphaTest:.3, color:new T.Color(avond ? wit ? '#4a5678' : '#2a3450' : wit ? '#dfe6f2' : regen ? '#8f9a9c' : '#e8f0e4')}));
  { const h = park ? 30 : 21, g = new T.PlaneGeometry(260, h, 40, 1); const u = g.attributes.uv; for(let i=0;i<u.count;i++) u.setX(i, u.getX(i)*260/(h*3.7) + .15); const m = new T.Mesh(g, randM); m.position.set(0, h/2 - .5, -90); m.frustumCulled = false; scene.add(m); weg.push(g); }
  { const g = new T.PlaneGeometry(400, 60); const m = new T.Mesh(g, buig(new T.MeshBasicMaterial({color:avond ? wit ? '#56638c' : '#26324a' : wit ? '#dbe3ee' : regen ? '#6b7a58' : '#7d9a55'}))); m.rotation.x = -Math.PI/2; m.position.set(0, -.25, -112); scene.add(m); weg.push(g); }
  // licht
  scene.add(new T.HemisphereLight(avond ? '#93a4e0' : regen ? '#d3dbe4' : '#dfeaff', avond ? '#4a4a5c' : wit ? '#c3cbd8' : '#a3ab7c', avond ? 1.9 : regen ? 2.5 : 2.0));
  const zon = new T.DirectionalLight(avond ? '#8fa4e6' : regen ? '#dfe6ee' : '#fff0d2', avond ? 1.5 : regen ? 1 : wit ? 2.7 : 3.6); zon.position.set(7, 13, 8); zon.target.position.set(-1, 0, -9); scene.add(zon, zon.target); zon.castShadow = true;
  if(WERELD.schaduw === false) zon.castShadow = false;
  { const s = zon.shadow; s.mapSize.set(1536, 1536); const c = s.camera; c.left = -15; c.right = 15; c.top = 21; c.bottom = -15; c.near = 1; c.far = 52; s.bias = -.0006; s.normalBias = .03; s.radius = 2.2; s.intensity = avond ? .7 : regen ? .55 : .88; }
  // gloed van lantaarns in de avond (rond en als lichtplas op de grond)
  const gloed = []; if(avond){ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,216,150,1)'); g.addColorStop(.25, 'rgba(255,190,110,.42)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const m = buig(new T.MeshBasicMaterial({map:t, blending:T.AdditiveBlending, depthWrite:false, transparent:true, fog:false})), m2 = buig(new T.MeshBasicMaterial({map:t, blending:T.AdditiveBlending, depthWrite:false, transparent:true, opacity:.5, fog:false})); weg.push(t);
    stukken.forEach((s, i) => { if(i % 2 || veld) return; const [X, z] = park ? [2.55, 1.5] : [2.4, .9]; const a = new T.Mesh(new T.PlaneGeometry(3.2, 3.2), m); a.position.set(X, 3.95, -z + .2); const b = new T.Mesh(new T.PlaneGeometry(8, 8), m2); b.rotation.x = -Math.PI/2; b.position.set(X - .6, .05, -z); s.add(a, b); weg.push(a.geometry, b.geometry); }); }

  // ---------- hond en losse dingen ----------
  const plaatje = b => { if(b.t3) return b.t3; const t = new T.CanvasTexture(b.el); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; weg.push(t); weg.push({dispose:() => { b.t3 = null; }}); return b.t3 = t; };
  const omhoog = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( 0.25, 0.75, 0.6, 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normal;'); }; omhoog.naam = 'bord';
  // De hond is een foto, maar poten, heupen en rug bewegen mee: links en rechts om en om.
  const HU = {uFase:{value:0}, uLoop:{value:0}, uSpring:{value:0}, uSnuf:{value:0}};
  const LOOP = `#include <begin_vertex>
  float hv = uv.y, poot = smoothstep( 0.46, 0.04, hv ), kant = smoothstep( 0.36, 0.64, uv.x ) * 2.0 - 1.0, sw = sin( uFase );
  transformed.y += uLoop * poot * max( 0.0, sw * kant ) * 0.17; transformed.x += uLoop * poot * kant * max( 0.0, -sw * kant ) * 0.02;
  transformed.x += uLoop * sw * 0.035 * smoothstep( 0.1, 0.6, hv ) - uLoop * sw * 0.03 * smoothstep( 0.6, 1.0, hv );
  transformed.y += uLoop * ( abs( cos( uFase ) ) * 0.05 + sw * ( uv.x - 0.5 ) * 0.07 * hv );
  transformed.y -= uSpring * poot * -0.1; transformed.x += uSpring * poot * kant * 0.05;
  transformed.y -= uSnuf * smoothstep( 0.55, 1.0, hv ) * ( 0.16 + 0.02 * sin( uFase * 3.0 ) );`;
  const loopt = s => { Object.assign(s.uniforms, HU); s.vertexShader = 'uniform float uFase; uniform float uLoop; uniform float uSpring; uniform float uSnuf;\n' + s.vertexShader.replace('#include <begin_vertex>', LOOP); }; const loopEnLicht = s => { loopt(s); omhoog(s); }; loopEnLicht.naam = 'hond';
  function bordMat(b, isHond){ const t = plaatje(b), m = buig(new T.MeshLambertMaterial({map:t, transparent:true, alphaTest:.35, side:T.DoubleSide, color:avond ? '#dfe4ff' : '#ffffff'}), isHond ? loopEnLicht : omhoog), d = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking, map:t, alphaTest:.4, side:T.DoubleSide}); if(isHond){ d.onBeforeCompile = loopt; } weg.push(d); return {m, d}; }
  const bordG = new T.PlaneGeometry(1, 1, 10, 14); bordG.translate(0, .5, 0); weg.push(bordG);
  function bord(b, w, isHond){ if(!b || !b.ok) return null; b.mat3 = b.mat3 || {}; const k = isHond ? 'h' : 'g'; if(!b.mat3[k]){ b.mat3[k] = bordMat(b, isHond); weg.push({dispose:() => { b.mat3 = null; }}); } const me = new T.Mesh(bordG, b.mat3[k].m); me.customDepthMaterial = b.mat3[k].d; w *= b.f || 1; me.scale.set(w, w*b.h/b.w, 1); me.castShadow = true; return me; }
  const vast = {}; const los = (k, maak) => { if(!vast[k]){ const B = new Bouw(); maak(B); const g = new T.Group(); vast[k] = B.af(g); } return vast[k].clone(); };
  const plasG = new T.PlaneGeometry(1.25, .95); plasG.rotateX(-Math.PI/2); weg.push(plasG); let plasM = null;
  function maakDing(id, LO, w){
    const b = LO[id];
    if(id === 'heg') return los('heg', B => heg(B, 0, 0, .95, .72, .5)); if(id === 'paal') return los('paal', B => { B.zet('verf', new T.CylinderGeometry(.09, .11, .8, 14), 0, .4, 0, '#7d8286').zet('verf', new T.SphereGeometry(.09, 12, 8), 0, .8, 0, '#7d8286').zet('verf', new T.CylinderGeometry(.099, .1, .07, 14), 0, .64, 0, '#f1efe8').zet('verf', new T.CylinderGeometry(.103, .104, .07, 14), 0, .52, 0, '#c23a2e'); });
    if(id === 'boom') return los('boom', B => { boom(B, 0, 0, 4.6, 1.15, ['tros1','tros2']); B.doos('verf', .7, .05, .7, 0, 0, 0, '#5b4a38'); }); if(id === 'bal') return los('bal', B => B.zet('verf', new T.SphereGeometry(.17, 20, 14), 0, .17, 0, '#d8302a').zet('verf', new T.TorusGeometry(.171, .012, 6, 26), 0, .17, 0, '#f6efe6', 1.2));
    if(id === 'gras') return los('gras', B => { pollen(B, 26, () => rnd0(-.55, .55), -.3, .3, .2, .42); for(let i=0;i<7;i++){ const q = new T.CylinderGeometry(.034, .02, .02, 8); q.rotateX(.7); B.zet('licht', q, rnd0(-.45, .45), rnd0(.18, .34), rnd0(-.3, .1), '#ffd02a'); } });
    if(id === 'bank') return los('bank', B => { bank3d(B, 0, 0); });
    if(!b || !b.ok) return null;
    if(id === 'plas'){ plasM = plasM || buig(new T.MeshStandardMaterial({map:plaatje(b), transparent:true, roughness:.15, metalness:.1, polygonOffset:true, polygonOffsetFactor:-2, depthWrite:false})); const m = new T.Mesh(plasG, plasM); m.position.y = .012; m.receiveShadow = true; const g = new T.Group(); g.add(m); return g; }
    return bord(b, w);
  }
  const FW = {tak:1.15, zak:.68, fiets:.55, duif:.38, kat:.46, blad:.95, snoep:.46, bak:.62};
  const pool = new Map(); let hondMesh = {}, evObj = null, evVan = null;
  // ---------- camera ----------
  const cam = new T.PerspectiveCamera(60, 1, .1, 400), kijk = new T.Vector3(); let W = 1, H = 1, camX = 0;
  function maat(){ W = innerWidth; H = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, WERELD.dpr || 2)); R.setSize(W, H); const a = W/H; cam.aspect = a; cam.fov = a < .62 ? 66 : a < .85 ? 56 : 48; cam.updateProjectionMatrix(); }
  maat(); addEventListener('resize', maat);
  function richt(x, dt, schud){ camX += (x*.52 - camX)*Math.min(1, dt*6); cam.position.set(camX + (schud > 0 ? (Math.random() - .5)*.07 : 0), 2.55, 5.1); kijk.set(camX*.8, .75, -6); cam.lookAt(kijk); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); }
  const V = new T.Vector3(); const naarScherm = (x, y, z) => { V.set(x, y, -z).applyMatrix4(cam.matrixWorldInverse); const d = -V.z, q = Math.max(0, d - 5); V.x += bocht.uBocht.value*q*q; V.y += bocht.uHel.value*q*q; const f = H/2/Math.tan(cam.fov*Math.PI/360), dd = Math.max(.35, d); return {x: W/2 + V.x*f/dd, y: H/2 - V.y*f/dd, ppm: f/dd}; };
  richt(0, 1, 0);
  let traagT = 0, zwaarT = 0, traagN = 0;
  const lucht0 = performance.now();
  return {
    cv: WERELD.cv, naarScherm,
    // schuif het punt van een oversteekplaats naar het begin van een stuk straat, en leg daar de kruising neer
    kruis(z, afstand){ const tot = NSEG*SEG; let best = null; for(let i=0;i<NSEG;i++){ const s = (((i*SEG - afstand + BEHOUD) % tot) + tot) % tot - BEHOUD; if(s >= z - 2 && (best === null || s < best.s)) best = {i, s}; } if(!best) return z; kruisNr = best.i; return best.s; },
    teken({afstand, h, hond, dingen, LO, ev, andere, dt, schud, t, zit, hondB, breed}){
      const tot = NSEG*SEG; bocht.uBocht.value = Math.sin(afstand/46)*.0021 + Math.sin(afstand/17)*.0004;
      stukken.forEach((g, i) => { const s = (((i*SEG - afstand + BEHOUD) % tot) + tot) % tot - BEHOUD; g.position.z = -s; g.visible = i !== kruisNr; if(i === kruisNr && kruising){ kruising.visible = true; kruising.position.z = -s; if(s > tot - SEG*2 && !ev){ kruisNr = -1; kruising.visible = false; } } });
      richt(h.x, dt, schud);
      // hond
      const k = zit ? 'zit' : 'loop', b = zit ? hondB.zit : hondB.loop; for(const n in hondMesh) hondMesh[n].visible = false;
      if(b && b.ok && !hondMesh[k]){ hondMesh[k] = bord(b, breed*(zit ? 1.05 : .8), !zit); scene.add(hondMesh[k]); }
      const m = hondMesh[k]; if(m){ m.visible = true; m.position.set(h.x, h.y, -h.z); const sx = Math.abs(m.scale.x); m.scale.x = zit && h.lane > 0 ? -sx : sx; m.rotation.set(-.1, 0, zit ? 0 : -hond.kantel); m.renderOrder = 2; HU.uFase.value = h.fase; HU.uLoop.value += ((hond.loop ? 1 : 0) - HU.uLoop.value)*Math.min(1, dt*12); HU.uSpring.value = h.y > 0 ? Math.min(1, h.y*3) : 0; HU.uSnuf.value += ((hond.snuf ? 1 : 0) - HU.uSnuf.value)*Math.min(1, dt*8); }
      // losse dingen
      for(const d of dingen){ let q = pool.get(d); if(!q){ q = maakDing(d.id, LO, FW[d.id] || d.w); if(!q) continue; if(d.id === 'bank') q.rotation.y = -Math.PI/2; if(d.id === 'zak' || d.id === 'tak') q.scale.x *= Math.random() < .5 ? -1 : 1; q.userData.sx = q.scale.x; pool.set(d, q); scene.add(q); }
        const eet = d.id === 'snoep' || d.id === 'bal'; q.position.set((d.lx === undefined ? d.lane : d.lx) + (d.vlieg ? d.vlieg*2.4 : 0), eet ? d.hoog - .08 + Math.sin(t*4 + d.z)*.05 : d.vlieg ? d.vlieg*3.4 : 0, -d.z); if(eet && d.id === 'snoep'){ q.scale.x = q.userData.sx*(.35 + .65*Math.abs(Math.cos(t*2.6 + d.lane))); q.rotation.z = .3; } if(d.om && d.om < 2){ d.om = Math.min(2, d.om + dt*4); q.rotation.z = -(d.om - 1)*1.3; } }
      for(const [d, q] of pool) if(!dingen.includes(d)){ scene.remove(q); pool.delete(d); }
      // wandelmoment
      if(ev !== evVan){ if(evObj) scene.remove(evObj); evObj = null; evVan = ev; }
      if(ev && !evObj && ev.k !== 'stoep'){ const g = new T.Group(), zet = (q, x, z=0, s=1) => { if(q){ q.position.set(x, 0, -z); if(s !== 1) q.scale.multiplyScalar(s); g.add(q); } return q; }; let goed = true;
        if(ev.k === 'plas') zet(maakDing(park || veld ? 'boom' : 'paal', LO), park || veld ? 2.35 : 2.35); if(ev.k === 'poep' || ev.k === 'snuffel'){ zet(maakDing('gras', LO), -1.72); zet(maakDing('gras', LO), -1.95, .5, 1.15); if(ev.k === 'snuffel') zet(bord(LO.blad, .7), -1.35, -.3); } if(ev.k === 'hond') goed = !!zet(bord(andere, 1.02), -1.55); if(ev.k === 'kat') goed = !!zet(bord(LO.kat, .5), -1.7);
        if(goed){ evObj = g; scene.add(g); } }
      if(evObj) evObj.position.z = -ev.z;
      R.render(scene, cam);
      // te zwaar voor dit toestel? dan iets minder scherp
      // (30 beelden per seconde, zoals in de spaarstand van een iPhone, is prima en telt niet mee)
      if(dt > .036) traagT++; if(dt > .045) zwaarT++;
      if(++traagN > 90){
        if(!TEST && traagT > 45){
          if((WERELD.dpr || 2) > 1){ WERELD.dpr = Math.max(1, (WERELD.dpr || Math.min(2, devicePixelRatio)) - .35); maat(); }
          else if(zon.castShadow) WERELD.schaduw = zon.castShadow = false;
          else if(zwaarT > 60) WERELD.mislukt = true;   // de volgende wandeling getekend op de lichte manier
        }
        traagT = zwaarT = traagN = 0;
      }
    },
    info: () => R.info.render,
    weg(){ removeEventListener('resize', maat); weg.forEach(x => x.dispose && x.dispose()); zon.shadow.map && zon.shadow.map.dispose(); WERELD.cv.remove(); }
  };
}
