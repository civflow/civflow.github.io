// Juan Salcedo · 3D site yard. Build: see 3d/README.md
import * as THREE from 'three';
import { tire, excavator, dumptruck, loader, skidsteer, pickup, atv, tubeBeaver, swimBeaver, trailer, billboard, container, pipes, survey, easel, hardhat, mast, lightTowerG, jersey, fuelTank, valveYard } from './props.js';

const $ = s => document.querySelector(s);
const MOB = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = document.body.dataset.img ?? '../';

// ---------- maths ----------
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * vn(x * f, z * f); f *= 2.03; a *= .5; } return s / .97; }

// ---------- world layout ----------
const WL = 28;                 // reservoir level
const CREST = 33;              // dam crest
const SZ0 = 19, SZ1 = 41;      // spillway walls (outer faces)
const rc = x => x < 100 ? 30 : 30 + (x - 100) ** 2 / 85;            // river centre downstream
const YARD = { x: 178, z: -62, rx: 108, rz: 76 };                    // drivable yard (ellipse)
const FP = [[-30, 22], [-8, 22], [-5.5, 24], [3, 24], [8, 22.6], [14, 20.4], [68, 1], [71, -1.8], [90, -1.8], [91.5, .4], [93, -.3], [112, -.7]];
function F(x) { // spillway floor
  if (x <= FP[0][0]) return FP[0][1];
  for (let i = 1; i < FP.length; i++) if (x <= FP[i][0]) { const [a, b] = [FP[i - 1], FP[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return FP[FP.length - 1][1];
}
const damY = x => Math.max(0, CREST - Math.max(0, Math.abs(x) - 4) * .87);
function H(x, z) {
  const zl = x < 30 ? -58 : -58 - 112 * ss(30, 115, x);
  const zr = Math.max(72, rc(x) + 55);
  const fl = x < -10 ? 4 : lerp(4, 0, ss(-10, 45, x));
  let d = Math.max(0, zl - z, z - zr);
  if (x > 330 && z < rc(x) - 40) d = Math.max(d, x - 330);
  const n = fbm(x * .009, z * .009);
  let g = fl + ss(0, 95, d) * (50 + 55 * n) + ss(110, 300, d) * 150 * fbm(x * .004 + 7, z * .004 + 3);
  g += (fbm(x * .05, z * .05) - .5) * 1.6 * ss(20, 60, d) + (fbm(x * .08, z * .08) - .5) * .5;
  if (x > 95) { const rd = Math.abs(z - rc(x)); g -= 2.2 * (1 - ss(7, 15, rd)); }
  if (x > -12 && x < 114 && Math.abs(z - 30) < 11.5) g = Math.min(g, F(x) - .6);
  return g;
}

// ---------- renderer ----------
const cv = $('#gl');
let R;
function noGL(lost) { // 3D can't run: keep the page usable and say why
  document.documentElement.classList.add('nogl'); const n = $('#glnote'); if (n) { n.hidden = false; if (lost) n.querySelector('b').textContent = 'The 3D view stopped.'; }
  for (const b of document.querySelectorAll('[data-go],#startbtn')) b.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); location.href = b.dataset.go === 'models' ? 'models/' : 'classic/' + (b.dataset.go ? '#' + b.dataset.go : ''); }, true);
}
for (const o of [{ antialias: !MOB, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power', precision: 'mediump' }]) {
  try { R = new THREE.WebGLRenderer({ canvas: cv, ...o }); break; } catch (e) { console.warn('WebGL attempt failed', e); }
}
if (!R) { noGL(false); throw new Error('WebGL unavailable'); }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); noGL(true); });
cv.addEventListener('webglcontextrestored', () => location.reload());
R.setPixelRatio(Math.min(devicePixelRatio, MOB ? 1.5 : 1.75));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
const S = new THREE.Scene();
const FOGC = new THREE.Color(0x0e1a26);
S.fog = new THREE.FogExp2(FOGC, 0.0021);
S.background = FOGC;
const cam = new THREE.PerspectiveCamera(42, 1, .5, 3000);

const hemi = new THREE.HemisphereLight(0x8fb0d6, 0x2a2219, 1.35); S.add(hemi); const SKY = {};
const moon = new THREE.DirectionalLight(0xd2e2ff, 1.5); moon.position.set(-160, 220, 140); S.add(moon);

const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const M = {
  conc: lam(0x9aa1a7), concD: lam(0x6c7379), steel: lam(0x3e4c5c), orange: lam(0xe8731c, { emissive: 0x3a1500 }),
  yellow: lam(0xf2b51d, { emissive: 0x221500 }), dark: lam(0x1d252b), road: lam(0x2b2f33), emb: lam(0x6f6a5d, { flatShading: true }),
  rip: lam(0x56595a, { flatShading: true }), white: lam(0xe9edf0), glass: lam(0x6f9fb8, { emissive: 0x0a1822 }),
  warm: new THREE.MeshBasicMaterial({ color: 0xffc77a }), red: lam(0xc83a2b), blue: lam(0x2b6fd6), green: lam(0x2f9a57),
  wood: lam(0x8a6a45), brown: lam(0x6b4a2f), pink: lam(0xff3fa4, { emissive: 0x400020 }), trunk: lam(0x4a3626),
};
function box(w, h, d, m, x = 0, y = 0, z = 0, p = S) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; }
function cyl(r1, r2, h, m, x = 0, y = 0, z = 0, p = S, seg = 12) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); p.add(o); return o; }

// ---------- terrain ----------
{
  const W = 1500, D = 1300, nx = MOB ? 170 : 260, nz = MOB ? 150 : 230, cx = 120, cz = 0;
  const g = new THREE.PlaneGeometry(W, D, nx, nz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const moss = new THREE.Color(0x2c3b2b), rock = new THREE.Color(0x4f5356), snow = new THREE.Color(0xdde7f0), grav = new THREE.Color(0x5f5a50), bed = new THREE.Color(0x1d2a2c), yard = new THREE.Color(0x6a6458);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
    const sl = Math.abs(H(x + 2, z) - H(x - 2, z)) + Math.abs(H(x, z + 2) - H(x, z - 2));
    const n = fbm(x * .07, z * .07);
    c.copy(moss).lerp(rock, ss(2.5, 5.5, sl + n * 2));
    if (y > 85 + n * 40) c.copy(snow).lerp(rock, ss(7, 11, sl) * .6);
    if (x < -5 && y < WL + .3) c.copy(bed);
    const e = ((x - YARD.x) / (YARD.rx + 14)) ** 2 + ((z - YARD.z) / (YARD.rz + 14)) ** 2;
    if (e < 1) c.lerp(yard, ss(1, .75, e) * (.75 + n * .3));
    if (x > 90 && Math.abs(z - rc(x)) < 18 && y < 1.5) c.lerp(grav, .7);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  S.add(new THREE.Mesh(g, lam(0xffffff, { vertexColors: true, flatShading: true })));
}

// ---------- sky, aurora, stars, moon ----------
const U = { t: { value: 0 }, dk: { value: 1 } };
{
  const g = new THREE.SphereGeometry(2200, 48, 24);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }`,
    fragmentShader: `uniform float t,dk; varying vec3 vD;
      float h(float n){return fract(sin(n)*43758.5453);} float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){ vec3 d=normalize(vD); float e=d.y; float a=atan(d.z,-d.x);
        vec3 col=mix(vec3(.055,.1,.15),vec3(.008,.016,.035),smoothstep(-.02,.55,e));
        vec3 du=mix(vec3(1.,.5,.3),vec3(.85,.36,.42),smoothstep(-.02,.08,e));
        du=mix(du,vec3(.36,.24,.5),smoothstep(.06,.22,e)); du=mix(du,vec3(.07,.09,.22),smoothstep(.2,.6,e));
        float sd=length(vec2(a+.35,(e-.015)*2.2)); du+=vec3(1.,.55,.25)*(exp(-sd*9.)*1.2+exp(-sd*2.5)*.35)*smoothstep(-.06,.0,e);
        col=mix(col,du,dk);
        // aurora over the reservoir (towards -x)
        float m=smoothstep(1.7,.2,abs(a));
        float e0=.085+.045*sin(a*3.+t*.16)+.025*sin(a*7.3-t*.23)+.012*sin(a*17.+t*.5);
        float rays=.45+.55*n1(a*55.+t*.9)*n1(a*17.-t*.42);
        float pulse=.75+.25*sin(t*.6+a*2.)*sin(t*.37-a*3.);
        float band=smoothstep(e0-.012,e0+.018,e)*exp(-(e-e0)*5.5)*rays*m*pulse;
        float e1=e0+.07+.02*sin(a*5.-t*.3);
        float band2=smoothstep(e1-.01,e1+.03,e)*exp(-(e-e1)*7.)*m*.7*n1(a*31.+t*.8);
        float wave=smoothstep(e0,e0+.02,e)*exp(-(e-e0)*3.)*m*.18*(.5+.5*sin(a*40.+t*2.));
        vec3 ac=mix(vec3(.1,1.,.5),vec3(.6,.25,1.),smoothstep(e0+.02,e0+.25,e));
        ac=mix(ac,vec3(1.,.3,.7),smoothstep(e0+.2,e0+.38,e)*.6);
        col+=ac*(band*.95+band2*.55+wave)*(1.-.45*dk);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  S.add(new THREE.Mesh(g, m));
  const n = 1800, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 * Math.PI, v = Math.acos(1 - Math.random() * .95); pos.set([Math.cos(u) * Math.sin(v) * 2000, Math.cos(v) * 2000 + 60, Math.sin(u) * Math.sin(v) * 2000], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starM = new THREE.PointsMaterial({ color: 0xcfe0ff, size: MOB ? 1.6 : 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 }); S.add(new THREE.Points(sg, starM)); SKY.star = starM;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.28, '#f3f6ff'); gr.addColorStop(.32, 'rgba(200,220,255,.35)'); gr.addColorStop(1, 'rgba(160,190,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, depthWrite: false }));
  sp.position.set(-1500, 420, -300); sp.scale.set(240, 240, 1); S.add(sp); SKY.moon = sp;
}
function glowTex(col) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(.25, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const GLOW = glowTex('rgba(255,200,130,1)');
function glow(x, y, z, s = 4, map = GLOW, p = S) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.set(s, s, 1); p.add(o); return o; }

// ---------- water shaders ----------
const fogU = { fc: { value: FOGC }, fd: { value: S.fog.density } };
const waterV = `varying vec2 vU; varying vec3 vW; varying float vF; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vF=length(mv.xyz); gl_Position=projectionMatrix*mv; }`;
const noiseGL = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}`;
const fogGL = `float ff=1.-exp(-fd*fd*vF*vF); c=mix(c,fc,clamp(ff,0.,1.));`;
const resMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...fogU, cp: { value: new THREE.Vector3() } }, transparent: true,
  vertexShader: waterV,
  fragmentShader: `uniform float t,fd,dk; uniform vec3 fc,cp; varying vec2 vU; varying vec3 vW; varying float vF; ${noiseGL}
    void main(){ vec2 p=vW.xz; float n=vn(p*.12+vec2(t*.05,t*.03))*.6+vn(p*.4-vec2(t*.09,0.))*.4;
      vec3 v=normalize(cp-vW); float fr=pow(1.-max(v.y,0.),3.);
      vec3 c=mix(vec3(.2,.55,.68),vec3(.33,.72,.82),fr*.7+n*.3);
      c=mix(c,mix(vec3(.3,.45,.6),vec3(.75,.5,.5),fr),dk*.45);
      vec3 md=normalize(mix(vec3(-1500.,420.,-300.),vec3(-2000.,40.,-700.),dk)-vW); vec3 r=reflect(-v,normalize(vec3((n-.5)*.18,1.,(vn(p*.2+t*.04)-.5)*.18)));
      c+=mix(vec3(.85,.92,1.),vec3(1.,.6,.3),dk)*pow(max(dot(r,md),0.),mix(60.,25.,dk))*1.4;
      c+=vec3(.1,.55,.35)*fr*.25*smoothstep(.3,.9,n);
      float sp=smoothstep(.82,.95,vn(p*1.3+t*.3)); c+=sp*.12;
      float ff=1.-exp(-fd*fd*vF*vF*.35); c=mix(c,fc,clamp(ff,0.,1.)*.7); gl_FragColor=vec4(c,.94); }`,
});
{
  const g = new THREE.PlaneGeometry(1400, 1200, 1, 1); g.rotateX(-Math.PI / 2); g.translate(-6.3 - 700, WL, 0);
  S.add(new THREE.Mesh(g, resMat));
}
const flowMat = (base, foamy, speed) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...fogU, op: { value: 1 }, fr: { value: 1 }, L: { value: 100 } }, transparent: true, depthWrite: false,
  vertexShader: waterV,
  fragmentShader: `uniform float t,fd,op,fr,L; uniform vec3 fc; varying vec2 vU; varying vec3 vW; varying float vF; ${noiseGL}
    void main(){ if(vU.x>fr) discard; float s=vU.x*L;
      float n=vn(vec2(s*.35-t*${speed.toFixed(1)},vU.y*9.))*.6+vn(vec2(s*1.1-t*${(speed * 2.2).toFixed(1)},vU.y*24.))*.4;
      float jump=${foamy ? 'smoothstep(.58,.62,vU.x)*smoothstep(.76,.68,vU.x)' : '0.'};
      float foam=smoothstep(.55,.85,n)+jump*(.55+.45*vn(vec2(s*.9,vU.y*6.)+t*2.))+smoothstep(.12,.0,abs(vU.y-.5)-.38)*.2;
      vec3 c=mix(vec3(${base}),vec3(.85,.95,1.),clamp(foam,0.,1.));
      float a=op*(.78+.2*foam)*smoothstep(fr,fr-.015,vU.x);
      ${fogGL} gl_FragColor=vec4(c,a); }`,
});
function ribbon(pts, w, mat) { // pts [[x,y,z]], ribbon across ±w/2 perpendicular in xz
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = []; let L = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = pts[i], [ax, , az] = pts[Math.max(0, i - 1)], [bx, , bz] = pts[Math.min(n - 1, i + 1)];
    let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    if (i) L += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1], z - pts[i - 1][2]);
    pos.set([x - tz * w / 2, y, z + tx * w / 2, x + tz * w / 2, y, z - tx * w / 2], i * 6);
    uv.set([L, 0, L, 1], i * 4);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  for (let i = 0; i < n; i++) uv[i * 4] /= L, uv[i * 4 + 2] /= L;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  mat.uniforms.L.value = L; mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); S.add(m); return m;
}

// ---------- dam + spillway ----------
const flow = flowMat('.33,.72,.82', true, 6.);
const gates = [];
{
  const sh = new THREE.Shape([[-42, 0], [-4, CREST], [4, CREST], [42, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [a, b] of [[-150, SZ0 + .3], [SZ1 - .3, 175]]) {
    const g = new THREE.ExtrudeGeometry(sh, { depth: b - a, bevelEnabled: false }); g.translate(0, -2, a);
    const m = new THREE.Mesh(g, M.emb); S.add(m);
    box(6, .3, b - a, M.road, 0, CREST - 1.85, (a + b) / 2);
    for (let z = a + 8; z < b; z += 22) { cyl(.12, .12, 5, M.steel, 3.6, CREST + .5, z); glow(3.6, CREST + 3, z, 5); }
  }
  // riprap on upstream face above water
  // spillway floor
  const xs = []; for (let x = -30; x <= 112; x += 1) xs.push(x);
  {
    const pos = [], idx = [];
    xs.forEach((x, i) => { pos.push(x, F(x), SZ0, x, F(x), SZ1); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    S.add(new THREE.Mesh(g, lam(0x8f969c, { side: THREE.DoubleSide })));
  }
  // walls
  const top = x => Math.max(F(x) + 5, x < -5 && x > -31 ? 30 : 0, damY(x) + .5);
  for (const [zo, zi] of [[SZ0, SZ0 + 1.2], [SZ1, SZ1 - 1.2]]) {
    const pos = [], idx = []; const zs = [zo, zi];
    xs.forEach((x, i) => {
      const t = top(x), b = Math.min(F(x), 0) - 1.5;
      pos.push(x, b, zo, x, t, zo, x, t, zi, x, b, zi);
      if (i) { const a = (i - 1) * 4, c = i * 4; for (let k = 0; k < 3; k++) idx.push(a + k, c + k, a + k + 1, a + k + 1, c + k, c + k + 1); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    S.add(new THREE.Mesh(g, lam(0xa3aab0, { side: THREE.DoubleSide, flatShading: true })));
  }
  // piers, gates, hoist house, bridge
  const iz0 = SZ0 + 1.2, iz1 = SZ1 - 1.2, pw = 1.4, bw = (iz1 - iz0 - 3 * pw) / 4;
  for (let i = 0; i < 3; i++) { const z = iz0 + bw * (i + 1) + pw * (i + .5); box(13, 13.5, pw, M.conc, -5.5, 22 + 6.75, z); cyl(pw / 2, pw / 2, 13.5, M.conc, -12, 28.75, z); }
  for (let i = 0; i < 4; i++) { const z = iz0 + bw * (i + .5) + pw * i; const g = box(.6, 5.4, bw - .1, M.orange, -7, 24 + 2.7, z); gates.push(g); for (let k = 1; k < 4; k++) box(.66, .14, bw - .12, M.steel, 0, -2.7 + k * 1.35, 0, g); }
  box(5.6, 4.6, SZ1 - SZ0 + .8, M.steel, -6.3, 37.8, 30);
  box(6.2, .5, SZ1 - SZ0 + 1.4, M.dark, -6.3, 40.3, 30);
  for (let i = 0; i < 4; i++) { const z = iz0 + bw * (i + .5) + pw * i; box(.05, 1.2, 1.6, M.warm, -3.47, 38.2, z); }
  box(7, 1.1, SZ1 - SZ0 + 4, M.concD, 0, CREST - .55 - .5, 30);
  box(6, .3, SZ1 - SZ0 + 4, M.road, 0, CREST - .85, 30);
  for (const x of [-3.3, 3.3]) box(.12, .9, SZ1 - SZ0 + 4, M.yellow, x, CREST, 30);
  const hl = new THREE.PointLight(0xffb86b, 900, 90, 1.7); hl.position.set(4, 44, 30); S.add(hl);
  glow(-3.2, 41.5, 20, 7); glow(-3.2, 41.5, 40, 7);
  // flowing water
  const pts = []; for (let x = -7; x <= 112; x += .5) { const d = x < 3 ? 2.6 : x < 14 ? lerp(2.6, .8, (x - 3) / 11) : x < 70 ? .8 : x < 91 ? 2.4 : 1.1; pts.push([x, F(x) + d, 30]); }
  ribbon(pts, SZ1 - SZ0 - 2.5, flow).renderOrder = 2;
  // river
  const rp = []; for (let x = 104; x <= 640; x += 2) rp.push([x, -.75, rc(x)]);
  const riv = flowMat('.12,.33,.4', false, 1.4); ribbon(rp, 17, riv); riv.uniforms.op.value = .92;
}

// ---------- beavers tubing down the spillway when the gates open ----------
const flowY = x => F(x) + (x < 3 ? 2.6 : x < 14 ? lerp(2.6, .8, (x - 3) / 11) : x < 70 ? .8 : x < 91 ? 2.4 : 1.1);
const tubers = [], X0 = 9;
for (let i = 0; i < 6; i++) { const b = swimBeaver(); b.scale.setScalar(2.9); b.visible = false; S.add(b); tubers.push({ m: b, x: X0 - i * 10, z: 30 + (i % 3 - 1) * 4.5, sp: Math.random() * 6, on: false }); }
function tubeStep(dt, open, front) {
  for (const b of tubers) {
    if (!b.on) { if (open > .5 && front > .25) b.on = true; else { b.m.visible = false; continue; } }
    const v = b.x < 14 ? 4 : b.x < 70 ? 14 : b.x < 91 ? 3.5 : 5.5;
    b.x += v * dt;
    if (b.x > front * 119 - 7) b.x = Math.min(b.x, front * 119 - 7);
    if (b.x > 150) { if (open > .5) { b.x = X0; b.z = 30 + (Math.random() - .5) * 10; } else { b.on = false; b.m.visible = false; continue; } }
    b.m.visible = b.x >= X0;
    const em = cl((b.x - X0) / 4, 0, 1);          // surfaces just below the bridge, never passes the gates
    const y = b.x < 112 ? flowY(b.x) : -.6, zz = b.x < 108 ? b.z : rc(b.x) + (b.z - 30);
    const slope = b.x > 14 && b.x < 68 ? Math.atan2(19.4, 54) : 0;
    b.m.position.set(b.x, y - .35 - (1 - em) * 2.2 + Math.sin(T * 3 + b.sp) * .1, zz);
    b.m.rotation.set(Math.sin(T * 2 + b.sp) * .08, Math.sin(T * 1.1 + b.sp) * .25 + (b.x > 72 && b.x < 90 ? Math.sin(T * 1.5 + b.sp) * .9 : 0), -slope * .9);
    b.m.userData.anim(T, b.sp);
  }
}
// ---------- trees ----------
{
  const N = MOB ? 1400 : 2600, cone1 = new THREE.ConeGeometry(2.3, 5.2, 7), cone2 = new THREE.ConeGeometry(1.6, 4, 7), tr = new THREE.CylinderGeometry(.35, .4, 2, 5);
  cone1.translate(0, 4.4, 0); cone2.translate(0, 7.2, 0); tr.translate(0, 1, 0);
  const tm = lam(0x203d2e, { flatShading: true }), tm2 = lam(0x2b4c38, { flatShading: true });
  const A = new THREE.InstancedMesh(cone1, tm, N), B = new THREE.InstancedMesh(cone2, tm2, N), C = new THREE.InstancedMesh(tr, M.trunk, N);
  const o = new THREE.Object3D(); let k = 0, tries = 0;
  while (k < N && tries++ < N * 30) {
    const x = -520 + Math.random() * 1000, z = -460 + Math.random() * 900, y = H(x, z);
    if (x < -5 && y < WL + .8) continue;
    if (Math.abs(x) < 46 && z > -152 && z < 177 && y < CREST + 1) continue;
    if (x > -14 && x < 116 && Math.abs(z - 30) < 16) continue;
    if (x > 95 && Math.abs(z - rc(x)) < 14) continue;
    if (((x - YARD.x) / (YARD.rx + 18)) ** 2 + ((z - YARD.z) / (YARD.rz + 18)) ** 2 < 1) continue;
    if (y > 95 + fbm(x * .07, z * .07) * 30) continue;
    const sl = Math.abs(H(x + 2, z) - H(x - 2, z)) + Math.abs(H(x, z + 2) - H(x, z - 2)); if (sl > 6) continue;
    if (fbm(x * .02 + 9, z * .02) < .38 && Math.random() < .7) continue;
    const s = .7 + Math.random() * .8; o.position.set(x, y - .3, z); o.rotation.y = Math.random() * 6; o.scale.set(s, s * (.9 + Math.random() * .5), s); o.updateMatrix();
    A.setMatrixAt(k, o.matrix); B.setMatrixAt(k, o.matrix); C.setMatrixAt(k, o.matrix); k++;
  }
  for (const m of [A, B, C]) { m.count = k; S.add(m); }
}

// ---------- labels on the ground ----------
const OFF = new THREE.Vector3(44, 25, -29);   // camera offset from the truck
const PHI = Math.atan2(OFF.x, OFF.z);  // rotation so text reads from the camera
function label(txt, sub, x, z, w = 15, col = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = col; g.font = '800 150px Archivo, Arial, sans-serif'; g.textBaseline = 'top'; g.fillText(txt, 8, 20);
  if (sub) { g.globalAlpha = .82; g.fillStyle = '#d7e4ea'; g.font = '600 70px "Source Sans 3", Arial, sans-serif'; g.fillText(sub, 12, 200); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 320 / 1024), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; const gr = new THREE.Group(); gr.add(m); gr.rotation.y = PHI; gr.position.set(x, .12, z); S.add(gr); m.renderOrder = 3; return gr;
}
// local frame: f = towards camera (on the ground), r = screen-right
const FX = new THREE.Vector2(OFF.x, OFF.z).normalize(), RX = new THREE.Vector2(FX.y, -FX.x);
const at = (x, z, f, r) => [x + FX.x * f + RX.x * r, z + FX.y * f + RX.y * r];

// ---------- props ----------
const colliders = [], anims = [];
const col = (x, z, r) => colliders.push({ x, z, r });
function place(gr, x, z, rot = 0) { gr.position.set(x, 0, z); gr.rotation.y = PHI + rot; S.add(gr); return gr; }
function lightTower(x, z) {
  const g = place(lightTowerG(), x, z, 0);
  const L = new THREE.PointLight(0xffd29a, 1500, 90, 1.5); L.position.set(x, 13.4, z); S.add(L);
  const [gx, gz] = at(x, z, .6, 0); glow(gx, 13.4, gz, 10); col(x, z, 2.2);
}

// ---------- pads (one per section) ----------
const PADS = [
  { id: 'about', name: 'About', sub: 'Site office', f: -38, r: -22, c: '#7fd6e8' },
  { id: 'projects', name: 'Projects', sub: 'Photo board', f: -38, r: 16, c: '#ffb24a' },
  { id: 'experience', name: 'Experience', sub: 'The fleet', f: -2, r: 4, c: '#f2b51d' },
  { id: 'systems', name: 'Systems', sub: 'Pipe yard · opens the gates', f: -38, r: -60, c: '#4fb6ff' },
  { id: 'skills', name: 'Skills', sub: 'Tool container', f: -2, r: -40, c: '#b48cff' },
  { id: 'education', name: 'Education', sub: 'Survey station', f: -2, r: 48, c: '#ffd36b' },
  { id: 'training', name: 'Training', sub: 'Crew tailgate talk', f: 32, r: -34, c: '#ff8a4a' },
  { id: 'consulting', name: 'Consulting', sub: 'Site rep services', f: 32, r: 12, c: '#4fe3b0' },
  { id: 'contact', name: 'Contact', sub: 'Radio mast', f: -38, r: 54, c: '#ff5fa8' },
  { id: 'models', name: 'Models', sub: 'Valve & hydrant yard', f: 32, r: 54, c: '#ff7ad0' },
];
for (const p of PADS) [p.x, p.z] = at(YARD.x, YARD.z, p.f, p.r);
const ringTex = glowTex('rgba(255,255,255,1)');
let cones = [];
for (const p of PADS) {
  const c = new THREE.Color(p.c);
  const r = new THREE.Mesh(new THREE.RingGeometry(5.2, 6, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, fog: false }));
  r.rotation.x = -Math.PI / 2; r.position.set(p.x, .15, p.z); S.add(r);
  const f = new THREE.Mesh(new THREE.CircleGeometry(5.2, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .12, depthWrite: false }));
  f.rotation.x = -Math.PI / 2; f.position.set(p.x, .14, p.z); S.add(f);
  p.ring = r; p.fill = f;
  const [lx, lz] = at(p.x, p.z, 9.5, 2); p.lab = label(p.name, p.sub, lx, lz, 17, p.c);
  const [bx, bz] = at(p.x, p.z, -13, 0);
  let g;
  switch (p.id) {
    case 'about': g = place(trailer(), bx, bz); col(bx, bz, 7.5); { const [fx, fz] = at(bx, bz, 1, 8.6); col(fx, fz, 1.3); const [tx, tz] = at(bx, bz, -2, -12); place(fuelTank(), tx, tz, .3); col(tx, tz, 2.4); } break;
    case 'projects': g = place(billboard(), bx, bz); col(bx, bz, 6); p.bb = g; break;
    case 'experience': {
      const ms = [excavator, dumptruck, loader, skidsteer];
      ms.forEach((fn, i) => { const [mx, mz] = at(p.x, p.z, -11 - (i % 2) * 1.5, (i - 1.5) * 8.6); const m = place(fn(), mx, mz, .35 + i * .12); col(mx, mz, 4.5); if (m.userData.anim) anims.push(m.userData.anim); });
      break;
    }
    case 'systems': g = place(pipes(), bx, bz); col(bx, bz, 6); break;
    case 'skills': g = place(container(), bx, bz); col(bx, bz, 7); { const [fx, fz] = at(bx, bz, -1, 12); col(fx, fz, 2); } break;
    case 'education': g = place(survey(), bx, bz); col(bx, bz, 3.5); break;
    case 'training': g = place(easel(), bx, bz); col(bx, bz, 3);
      for (let i = 0; i < 7; i++) { const [cx, cz] = at(p.x, p.z, -5 + (i % 2) * 1.4, -12 + i * 4); cones.push({ x: cx, z: cz, vx: 0, vz: 0, tip: 0, ax: new THREE.Vector3(1, 0, 0), m: null }); }
      break;
    case 'consulting': {
      for (let i = 0; i < 9; i++) { const [sx, sz] = at(p.x, p.z, -9 - (i / 3 | 0) * 3, (i % 3 - 1) * 4); cyl(.07, .07, 1.4, M.wood, sx, .7, sz); box(.05, .35, .5, M.pink, sx, 1.25, sz + .26); }
      const [hx, hz] = at(p.x, p.z, -14, 6); place(hardhat(), hx, hz, 0); col(hx, hz, 3);
      break;
    }
    case 'models': { const [vx, vz] = at(p.x, p.z, -11, 0); g = place(valveYard(), vx, vz); g.scale.setScalar(1.35); col(vx, vz, 7.5); } break;
    case 'contact': g = place(mast(), bx, bz); col(bx, bz, 2.5); p.mast = g; break;
  }
}
// training cones
{
  const cg = new THREE.ConeGeometry(.45, 1.3, 10); cg.translate(0, .65, 0);
  const cm = lam(0xff6a1a, { emissive: 0x2a0a00 });
  const bg = new THREE.CylinderGeometry(.25, .29, .16, 10); bg.translate(0, .78, 0); const sq = new THREE.BoxGeometry(1.1, .1, 1.1); sq.translate(0, .05, 0);
  for (const c of cones) { c.m = new THREE.Mesh(cg, cm); c.m.position.set(c.x, 0, c.z); S.add(c.m); c.m.add(new THREE.Mesh(bg, M.white)); c.m.add(new THREE.Mesh(sq, cm)); }
}
lightTower(...at(YARD.x, YARD.z, -22, -42)); lightTower(...at(YARD.x, YARD.z, 14, 34)); lightTower(...at(YARD.x, YARD.z, -24, 36));
// yard edge: concrete jersey barriers along the river side
for (let a = -1; a <= 1; a += .075) { const x = YARD.x - Math.sin(a) * (YARD.rx + 4), z = YARD.z + Math.cos(a) * (YARD.rz + 3); if (z > -10) jersey(S, x, z, -a + Math.PI / 2 * 0); }

{ const pm = lam(0x7a7264, { flatShading: true });
  for (const [f, r, sc] of [[-62, -88, 1.2], [-58, -78, .8], [16, 84, 1.3], [52, -70, .9], [-64, 86, 1]]) { const [x, z] = at(YARD.x, YARD.z, f, r); const m = new THREE.Mesh(new THREE.ConeGeometry(6 * sc, 4.5 * sc, 9), pm); m.position.set(x, 2.2 * sc, z); m.rotation.y = x; S.add(m); col(x, z, 5.5 * sc); }
}
// ---------- the truck ----------
const [sx0, sz0] = at(YARD.x, YARD.z, 18, -10); const car = { x: sx0, z: sz0, a: 2.4, v: 0, st: 0, pitch: 0, roll: 0 };
const truck = new THREE.Group(); S.add(truck);
const body = new THREE.Group(); truck.add(body);
const pk = atv(); pk.scale.setScalar(1.85); body.add(pk); const beacon = pk.userData.bar;
const wheels = []; for (const x of [1.76, -1.76]) for (const z of [-1.15, 1.15]) { const w = new THREE.Group(); w.position.set(x, .7, z); truck.add(w); const sp = tire(.7, .6, 0, 0, 0, w, M.white); wheels.push(w); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.6), new THREE.MeshBasicMaterial({ map: glowTex('rgba(0,0,0,.85)'), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = .08; truck.add(shadow);
const head = new THREE.SpotLight(0xfff0d0, 900, 70, .5, .55, 1.4); head.position.set(2.2, 1.8, 0); truck.add(head); head.target.position.set(14, 0, 0); truck.add(head.target);
const bl = new THREE.PointLight(0xffa21a, 0, 14, 2); bl.position.set(-2.2, 3.8, -.5); truck.add(bl);
// dust
const DN = 70, dpos = new Float32Array(DN * 3), dust = []; for (let i = 0; i < DN; i++) dust.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, l: 0 });
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
S.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x9c9384, size: .9, transparent: true, opacity: .5, depthWrite: false })));
let di = 0;

// ---------- beaver in the river ----------
const beav = new THREE.Group(); S.add(beav);
{ const b = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), M.brown); b.scale.set(1.5, .6, .9); beav.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), M.brown); h.position.set(1.3, .25, 0); beav.add(h);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.yellow); hat.position.set(1.3, .6, 0); beav.add(hat);
  box(1.3, .12, .8, M.dark, -1.8, -.05, 0, beav); }

// ---------- UI hooks ----------
const keys = {}; let active = null, joy = null, gateT = 0, gateO = 0, front = 0, started = false;
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys[k] = true; if (!started && k !== 'g' && k !== 'h') start();
  if (k === 'escape') closePanel();
  if (k === 'g' && !e.repeat) gBtn.click();
  if (k === 'h' && !e.repeat) honk();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// touch joystick
const jb = $('#joy'), jk = $('#joy i');
function jxy(e) { const r = jb.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy), R0 = r.width / 2; if (m > R0) { dx *= R0 / m; dy *= R0 / m; } jk.style.transform = `translate(${dx}px,${dy}px)`; joy = { x: dx / R0, y: dy / R0 }; }
jb.addEventListener('pointerdown', e => { jb.setPointerCapture(e.pointerId); jxy(e); if (!started) start(); });
jb.addEventListener('pointermove', e => { if (joy) jxy(e); });
const jend = () => { joy = null; jk.style.transform = ''; };
jb.addEventListener('pointerup', jend); jb.addEventListener('pointercancel', jend);
let zoom = MOB ? 1.25 : 1;
addEventListener('wheel', e => { if (e.target === cv) { e.preventDefault(); zoom = cl(zoom * (1 + cl(e.deltaY, -120, 120) / 120 * .1), ZMIN, ZMAX); homing = false; syncHome(); } }, { passive: false });
// mouse/touch view control: left-drag orbits, right-drag (or Shift-drag) pans, wheel/pinch zooms, click a ring to open it
let oy = 0, op = 0, px = 0, pz = 0, drag = null, homing = false;
const ptrs = new Map(); let pinch = 0;
const ZMIN = .5, ZMAX = 1.6, ZDEF = MOB ? 1.25 : 1;
const OYMAX = 1.05, OPMIN = -.22, OPMAX = .6, PMAX = 70;
const homeBtn = $('#homeview');
function viewMoved() { return Math.abs(oy) > .02 || Math.abs(op) > .02 || Math.hypot(px, pz) > 1 || Math.abs(zoom - ZDEF) > .03; }
function syncHome() { homeBtn.classList.toggle('on', viewMoved() && !homing); }
let zH = ZDEF;
function homeView(z) { zH = typeof z === 'number' ? z * ZDEF : ZDEF; homing = true; syncHome(); }
homeBtn.addEventListener('click', () => homeView());
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey, moved: 0 };
  homing = false; cv.classList.add('drag');
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = cl(zoom * pinch / d, ZMIN, ZMAX); pinch = d; if (drag) drag.moved = 99; syncHome(); return; }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
  if (drag.pan) {
    const k = .12 * zoom, co = Math.cos(oy), so = Math.sin(oy); // move the ground with the cursor
    const fx = FX.x * co + FX.y * so, fz = -FX.x * so + FX.y * co, rx = fz, rz = -fx;
    px -= rx * dx * k + fx * dy * k; pz -= rz * dx * k + fz * dy * k;
    const m = Math.hypot(px, pz); if (m > PMAX) { px *= PMAX / m; pz *= PMAX / m; }
  } else { oy = cl(oy - dx * .005, -OYMAX, OYMAX); op = cl(op + dy * .0035, OPMIN, OPMAX); }
  syncHome();
});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), gp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
const pend = e => {
  if (drag && drag.moved < 5 && ptrs.size === 1 && e.type === 'pointerup' && e.button === 0) { // a click, not a drag
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(gp, hit)) { const p = PADS.find(q => Math.hypot(q.x - hit.x, q.z - hit.z) < 9); if (p) { if (!started) start(); goTo(p.id); } }
  }
  ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) { drag = null; cv.classList.remove('drag'); }
};
cv.addEventListener('pointerup', pend); cv.addEventListener('pointercancel', pend);
cv.addEventListener('pointermove', e => { if (drag) return; ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); const on = ray.ray.intersectPlane(gp, hit) && PADS.some(q => Math.hypot(q.x - hit.x, q.z - hit.z) < 9); cv.classList.toggle('pt', !!on); });
cv.addEventListener('dblclick', () => homeView());
const DFX = new THREE.Vector2(), DRX = new THREE.Vector2();

function start() { if (started) return; started = true; document.body.classList.add('go'); dockToBar(); }
function dockToBar() { if (innerWidth <= 760) return; const d = $('#dock'); d.classList.add('inbar'); $('header').insertBefore(d, $('#nav')); }
$('#startbtn').addEventListener('click', () => { start(); cv.focus?.(); });
const panelEl = $('#panel');
function openPanel(id, fromNav) {
  for (const s of document.querySelectorAll('.sec')) s.hidden = s.id !== id;
  panelEl.classList.add('on'); document.body.classList.add('pon'); active = id; if (id !== 'systems' && gateCmd === false) gateCmd = null; panelEl.scrollTop = 0;
  for (const b of document.querySelectorAll('#nav [data-go]')) b.setAttribute('aria-current', b.dataset.go === id ? 'true' : 'false');
  if (fromNav) panelEl.querySelector('.sec:not([hidden]) h2')?.focus({ preventScroll: true });
}
function closePanel() { if (zH !== ZDEF && typeof homeView === 'function') homeView(); document.body.classList.remove('pon'); if (active === 'systems' && gateCmd === true) {} panelEl.classList.remove('on'); active = null; for (const b of document.querySelectorAll('#nav [data-go]')) b.setAttribute('aria-current', 'false'); }
$('#pclose').addEventListener('click', closePanel);
let lastPad = null;
function goTo(id) {
  const p = PADS.find(q => q.id === id); if (!p) return; start();
  const [x, z] = at(p.x, p.z, 10, -3); car.x = x; car.z = z; car.v = 0; car.a = Math.atan2(-(p.z - z), p.x - x); lastPad = id; openPanel(id, true);
  homeView(.72); // back to the preset angle, closer in on that stop
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); goTo(b.dataset.go); } });
// ---------- controls dock ----------
let gateCmd = null, dkT = 0, watchT = 0;
const gBtn = $('#c-gates'), skyBtns = document.querySelectorAll('[data-sky]');
function gatesOpen() { return gateCmd ?? (active === 'systems'); }
function syncDock() { const o = gatesOpen(); gBtn.setAttribute('aria-pressed', o); gBtn.querySelector('b').textContent = o ? 'Close gates' : 'Open gates'; $('#dock').dataset.open = o ? 1 : 0; }
gBtn.addEventListener('click', () => { gateCmd = !gatesOpen(); if (gateCmd && started) watchT = 8; syncDock(); });
skyBtns.forEach(b => b.addEventListener('click', () => { dkT = b.dataset.sky === 'dusk' ? 1 : 0; skyBtns.forEach(x => x.setAttribute('aria-pressed', x === b)); }));
const NC = { fog: new THREE.Color(0x0e1a26), hs: new THREE.Color(0x8fb0d6), hg: new THREE.Color(0x2a2219), mc: new THREE.Color(0xd2e2ff) };
const DC = { fog: new THREE.Color(0x3a3048), hs: new THREE.Color(0xffc6a6), hg: new THREE.Color(0x3a2a26), mc: new THREE.Color(0xff9a5c) };
const mN = new THREE.Vector3(-160, 220, 140), mD = new THREE.Vector3(-320, 90, -40);
function applySky(d) {
  U.dk.value = d; FOGC.lerpColors(NC.fog, DC.fog, d); S.fog.color.copy(FOGC);
  hemi.color.lerpColors(NC.hs, DC.hs, d); hemi.groundColor.lerpColors(NC.hg, DC.hg, d); hemi.intensity = lerp(1.35, 1.5, d);
  moon.color.lerpColors(NC.mc, DC.mc, d); moon.intensity = lerp(1.5, 1.9, d); moon.position.lerpVectors(mN, mD, d);
  SKY.star.opacity = .85 * (1 - .8 * d); SKY.moon.material.opacity = 1 - .55 * d;
}
// fireflies in the yard (brightest at dusk)
const FF = 140, ffP = new Float32Array(FF * 3), ffS = [];
for (let i = 0; i < FF; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 1.05; ffS.push({ x: YARD.x + Math.cos(a) * YARD.rx * r, z: YARD.z + Math.sin(a) * YARD.rz * r, p: Math.random() * 6.283, s: .4 + Math.random() * .8 }); }
const ffG = new THREE.BufferGeometry(); ffG.setAttribute('position', new THREE.BufferAttribute(ffP, 3));
const ffM = new THREE.PointsMaterial({ map: glowTex('rgba(255,236,140,1)'), color: 0xffe98a, size: MOB ? 2.2 : 1.8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 });
S.add(new THREE.Points(ffG, ffM));
function fireflies(t) {
  for (let i = 0; i < FF; i++) { const f = ffS[i], q = t * f.s + f.p; ffP[i * 3] = f.x + Math.sin(q * .7) * 3; ffP[i * 3 + 2] = f.z + Math.cos(q * .53) * 3; ffP[i * 3 + 1] = 1.6 + Math.sin(q * 1.3) * .9 + (f.p > 3 ? 1.2 : 0); }
  ffG.attributes.position.needsUpdate = true; ffM.opacity = (.35 + .65 * U.dk.value) * (.75 + .25 * Math.sin(t * 2.3));
}
// horn
let actx = null;
function honk() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t0 = actx.currentTime;
    for (const [f, d] of [[392, 0], [494, 0], [392, .26], [494, .26]]) { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(.06, t0 + d + .02); g.gain.setValueAtTime(.06, t0 + d + .18); g.gain.linearRampToValueAtTime(0, t0 + d + .22); o.connect(g).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + .25); }
  } catch (e) {}
  hop = 1; const b = $('#c-honk'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}
let hop = 0;
$('#c-honk').addEventListener('click', honk);
applySky(0);
// welcome card: as wide as possible without touching the dam
const pcam = new THREE.PerspectiveCamera();
function fitCard() {
  const el = $('#intro'); if (started || innerWidth <= 760) { el.style.width = ''; return; }
  pcam.fov = cam.fov; pcam.aspect = innerWidth / innerHeight; pcam.near = .5; pcam.far = 3000; pcam.updateProjectionMatrix();
  const pts = [];
  for (let z = -150; z <= 175; z += 4) for (const x of [-4, 4, 14, 26, 42]) { const y = damY(x) - 1.8; if (H(x + Math.sign(x) * 3, z) < y - .5) pts.push(new THREE.Vector3(x, y, z)); }
  for (let x = -12; x <= 112; x += 4) for (const z of [SZ0, SZ1]) pts.push(new THREE.Vector3(x, Math.max(F(x) + 5, damY(x) + .5), z));
  const sp = [];
  for (const ph of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    pcam.position.set(268 + Math.sin(ph) * 14, 34, -118 + Math.cos(ph) * 8); pcam.lookAt(60, 22, 10); pcam.updateMatrixWorld();
    for (const p of pts) { const v = p.clone().project(pcam); if (v.z > 1) continue; sp.push([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]); }
  }
  const hud = $('#hud'), left = hud.offsetLeft, top = hud.offsetTop, dw = $('#dock').offsetWidth;
  let best = 460;
  for (let w = 460; w >= 460; w -= 10) {
    el.style.width = w + 'px'; const bot = top + hud.offsetHeight + 18; let minX = innerWidth;
    for (const [sx, sy] of sp) if (sy > top - 10 && sy < bot && sx > 0) minX = Math.min(minX, sx);
    if (left + w + dw + 28 <= minX) { best = w; break; }
  }
  el.style.width = best + 'px';
}
addEventListener('resize', () => { fitCard(); setTimeout(fitCard, 50); });
document.fonts?.ready.then(() => { fitCard(); fitCard(); });
setTimeout(() => { fitCard(); fitCard(); }, 300);
window.__goTo = goTo; window.__car = car;

// ---------- projects board photos ----------
const PHOTOS = JSON.parse($('#projdata').textContent).filter(p => p.img2).map(p => IMG + p.img2);
const texL = new THREE.TextureLoader(); const ptex = [];
PHOTOS.forEach((u, i) => texL.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; ptex[i] = t; }));
const bb = PADS.find(p => p.id === 'projects').bb; let pi = 0, pt = 0;

// ---------- resize ----------
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .8 ? 55 : 42; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ---------- loop ----------
let last = performance.now(); const cpos = new THREE.Vector3(), ctgt = new THREE.Vector3(), tmp = new THREE.Vector3();
let first = true, T = 0;
function inYard(x, z) { return ((x - YARD.x) / YARD.rx) ** 2 + ((z - YARD.z) / YARD.rz) ** 2; }
function frame() {
  const now = performance.now(), dt = Math.min((now - last) / 1000, 1 / 20); last = now; T += dt; U.t.value = RM ? 20 : T;
  // input: screen-relative (up = drive away from the camera, left = screen left)
  let ix = 0, iy = 0;
  if (keys.arrowup || keys.w || keys.z) iy += 1; if (keys.arrowdown || keys.s) iy -= 1;
  if (keys.arrowleft || keys.a || keys.q) ix -= 1; if (keys.arrowright || keys.d) ix += 1;
  if (joy && Math.hypot(joy.x, joy.y) > .15) { ix = joy.x; iy = -joy.y; }
  const mag = Math.min(1, Math.hypot(ix, iy));
  let turn = 0, want = 0, da = 0;
  if (mag > .1) {
    const co = Math.cos(oy), so = Math.sin(oy); DFX.set(FX.x * co + FX.y * so, -FX.x * so + FX.y * co); DRX.set(DFX.y, -DFX.x);
    const wx = -DFX.x * iy + DRX.x * ix, wz = -DFX.y * iy + DRX.y * ix;
    want = Math.atan2(-wz, wx); da = Math.atan2(Math.sin(want - car.a), Math.cos(want - car.a));
    turn = cl(da * 2.2, -1, 1) * 2.9 * (.5 + .5 * Math.min(1, Math.abs(car.v) / 8));
    car.a += turn * dt;
  }
  const brake = keys[' '];
  const vt = mag > .1 ? 21 * mag * (Math.abs(da) > 1.5 ? .3 : .4 + .6 * Math.cos(da)) : 0;
  const acc = cl((vt - car.v) * 2.2, -30, 16);
  car.v += acc * dt; if (brake) car.v -= car.v * 6 * dt;
  car.st = lerp(car.st, cl(da * .9, -.5, .5) * (mag > .1 ? 1 : 0), 1 - Math.exp(-dt * 10));
  car.x += Math.cos(car.a) * car.v * dt; car.z -= Math.sin(car.a) * car.v * dt;
  for (const c of colliders) { const dx = car.x - c.x, dz = car.z - c.z, d = Math.hypot(dx, dz), r = c.r + 1.6; if (d < r) { car.x = c.x + dx / d * r; car.z = c.z + dz / d * r; car.v *= .92; } }
  const e = inYard(car.x, car.z); if (e > 1) { const k = 1 / Math.sqrt(e); car.x = YARD.x + (car.x - YARD.x) * k; car.z = YARD.z + (car.z - YARD.z) * k; car.v *= .95; }
  // cones
  for (const c of cones) {
    const dx = c.x - car.x, dz = c.z - car.z, d = Math.hypot(dx, dz);
    if (d < 2.4 && Math.abs(car.v) > 1.5) { const vx = Math.cos(car.a) * car.v, vz = -Math.sin(car.a) * car.v; c.vx = vx * .9 + dx / d * 3; c.vz = vz * .9 + dz / d * 3; c.ax.set(c.vz, 0, -c.vx).normalize(); c.tip = Math.max(c.tip, .01); }
    if (c.vx || c.vz) { c.x += c.vx * dt; c.z += c.vz * dt; c.vx *= Math.exp(-dt * 2.5); c.vz *= Math.exp(-dt * 2.5); if (Math.hypot(c.vx, c.vz) < .05) c.vx = c.vz = 0; }
    if (c.tip) c.tip = Math.min(Math.PI / 2, c.tip + dt * 6);
    c.m.position.set(c.x, c.tip ? .45 * Math.sin(c.tip) : 0, c.z); if (c.tip) c.m.quaternion.setFromAxisAngle(c.ax, -c.tip);
  }
  // truck visual
  const yawRate = turn;
  car.pitch = lerp(car.pitch, -acc * .0035, 1 - Math.exp(-dt * 6)); car.roll = lerp(car.roll, cl(yawRate * car.v * .004, -.1, .1), 1 - Math.exp(-dt * 6));
  hop = Math.max(0, hop - dt * 2.4); fireflies(T);
  truck.position.set(car.x, hop > 0 ? Math.sin((1 - hop) * Math.PI) * 1.3 : 0, car.z); truck.rotation.set(0, car.a, 0); body.rotation.set(car.roll, 0, car.pitch);
  for (const w of wheels) w.children[0].rotation.z -= car.v * dt / .7;
  for (const a of anims) a(RM ? 0 : T);
  wheels[0].rotation.y = wheels[1].rotation.y = car.st;
  const bk = Math.sin(T * 9) > 0; beacon[0].visible = bk; bl.intensity = Math.abs(car.v) > .5 || active ? 40 : 0; pk.userData.head.rotation.z = Math.sin(T * 2.2) * .06; pk.userData.beaver.position.y = 1.2 + Math.abs(Math.sin(T * 9)) * Math.min(.06, Math.abs(car.v) * .004);
  // dust
  if (Math.abs(car.v) > 6 && Math.random() < Math.abs(car.v) / 25) { const d = dust[di++ % DN]; d.x = car.x - Math.cos(car.a) * 2.4 + (Math.random() - .5) * 2; d.z = car.z + Math.sin(car.a) * 2.4 + (Math.random() - .5) * 2; d.y = .4; d.vx = (Math.random() - .5); d.vz = (Math.random() - .5); d.vy = 1 + Math.random(); d.l = 1.6; }
  dust.forEach((d, i) => { if (d.l > 0) { d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vy *= .97; } else d.y = -9; dpos.set([d.x, d.y, d.z], i * 3); });
  dg.attributes.position.needsUpdate = true;
  // pads
  let near = null;
  for (const p of PADS) { const d = Math.hypot(car.x - p.x, car.z - p.z); const on = d < 6.5; p.ring.material.opacity = on ? 1 : .55 + .3 * Math.sin(T * 2.4 + p.x); p.fill.material.opacity = on ? .32 : .1; p.ring.scale.setScalar(on ? 1.06 : 1); if (on) near = p; }
  if (near && near.id !== lastPad && Math.abs(car.v) < 14) { lastPad = near.id; openPanel(near.id); }
  if (!near && lastPad) { const p = PADS.find(q => q.id === lastPad); if (Math.hypot(car.x - p.x, car.z - p.z) > 14) { lastPad = null; if (active === p.id) closePanel(); } }
  // gates and flow
  gateT = gatesOpen() ? 1 : 0; if (+$('#dock').dataset.open !== gateT) syncDock();
  const dkv = lerp(U.dk.value, dkT, 1 - Math.exp(-dt * 1.5)); if (Math.abs(dkv - U.dk.value) > 1e-4) applySky(dkv);
  if (watchT > 0) { watchT -= dt; if (mag > .1) watchT = 0; }
  gateO = lerp(gateO, gateT, 1 - Math.exp(-dt * .9));
  gates.forEach((g, i) => g.position.y = 24 + 2.7 + gateO * 7.5 * (1 - i * .02));
  front = cl(front + (gateO > .12 ? dt * .16 : -dt * .35), 0, 1);
  flow.uniforms.fr.value = front; tubeStep(dt, gateO, front); flow.uniforms.op.value = cl(gateO * 1.6, 0, 1);
  // billboard photos
  pt -= dt; if (pt < 0 && ptex.length) { pt = 4.5; const t = ptex[pi++ % PHOTOS.length]; if (t) { bb.userData.photo.map = t; bb.userData.photo.needsUpdate = true; } }
  const mast = PADS.find(p => p.id === 'contact').mast; mast.userData.blink.visible = Math.sin(T * 3) > 0;
  // beaver
  const bu = (T * .018) % 1, bxp = 120 + bu * 220; beav.position.set(bxp, -.6 + Math.sin(T * 3) * .05, rc(bxp) + Math.sin(T * .4) * 3); beav.rotation.y = -Math.atan2(rc(bxp + 1) - rc(bxp), 1);
  // camera
  const k = zoom * (innerWidth / innerHeight < .8 ? 1.35 : 1);
  tmp.set(car.x + OFF.x * k, OFF.y * k, car.z + OFF.z * k);
  const lead = cl(car.v, -6, 20) * .35;
  const tx = car.x + Math.cos(car.a) * lead, tz = car.z - Math.sin(car.a) * lead;
  const sys = started && (active === 'systems' || watchT > 0) && Math.abs(car.v) < 3;
  if (sys) tmp.set(150, 42, -42);
  if (!started) { tmp.set(268 + Math.sin(T * .06) * 14, 34 + Math.sin(T * .05) * 3, -118 + Math.cos(T * .06) * 8); }
  if (first) { cpos.copy(tmp); started ? ctgt.set(tx, 1, tz) : ctgt.set(60, 22, 10); first = false; }
  const sm = RM ? 1 : 1 - Math.exp(-dt * (sys ? 1.4 : 3.2));
  cpos.lerp(tmp, sm); if (sys) tmp.set(40, 14, 32); else if (started) tmp.set(tx, 1.5, tz); else tmp.set(60, 22, 10); ctgt.lerp(tmp, sm);
  if (innerWidth > 900 && panelEl.classList.contains('on')) { cam.setViewOffset(innerWidth, innerHeight, Math.min(220, innerWidth * .14), 0, innerWidth, innerHeight); } else cam.clearViewOffset();
  if (homing) { const h = 1 - Math.exp(-dt * 4); oy = lerp(oy, 0, h); op = lerp(op, 0, h); px = lerp(px, 0, h); pz = lerp(pz, 0, h); zoom = lerp(zoom, zH, h); if (Math.abs(oy) + Math.abs(op) < .01 && Math.hypot(px, pz) < .3 && Math.abs(zoom - zH) < .01) { oy = op = px = pz = 0; zoom = zH; homing = false; syncHome(); } }
  // user orbit + zoom + pan on top of the scripted camera
  ctgt.x += px; ctgt.z += pz; cpos.x += px; cpos.z += pz;
  tmp.subVectors(cpos, ctgt); const zk = started && !sys ? 1 : zoom;
  const r0 = tmp.length() * zk, el = cl(Math.asin(tmp.y / tmp.length()) + op, .08, 1.35), az = Math.atan2(tmp.x, tmp.z) + oy;
  cam.position.set(ctgt.x + Math.sin(az) * Math.cos(el) * r0, ctgt.y + Math.sin(el) * r0, ctgt.z + Math.cos(az) * Math.cos(el) * r0);
  { const c = cam.position, e = ((c.x - YARD.x) / (YARD.rx + 18)) ** 2 + ((c.z - YARD.z) / (YARD.rz + 18)) ** 2, clr = lerp(2, 15, cl((e - .75) / .5, 0, 1)), g = H(c.x, c.z) + clr; if (c.y < g) c.y = g; } // stay above the treetops
  cam.lookAt(ctgt); ctgt.x -= px; ctgt.z -= pz; cpos.x -= px; cpos.z -= pz;
  resMat.uniforms.cp.value.copy(cam.position);
  R.render(S, cam);
  requestAnimationFrame(frame);
}
document.fonts?.ready.then(() => { for (const p of PADS) { S.remove(p.lab); const [lx, lz] = at(p.x, p.z, 9.5, 2); p.lab = label(p.name, p.sub, lx, lz, 17, p.c); } });
document.documentElement.classList.add('ready');
requestAnimationFrame(frame);

// Interactive models list, read from the models gallery so new models show up here automatically
(async () => {
  const el = $('#mgrid'); if (!el) return;
  const base = new URL(document.querySelector('.navlink[data-go=models]')?.getAttribute('href') || 'models/', location.href);
  try {
    const t = await (await fetch(base.href)).text(), m = t.match(/const MODELS = (\[[\s\S]*?\n\]);/);
    const L = Function('return ' + m[1])().filter(x => x.status === 'live');
    const root = new URL('/', base), esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    el.innerHTML = L.map(x => `<a class="mc" href="${esc(new URL(x.url, root).href)}"><i style="background-image:url('${esc(new URL(x.img, root).href)}')"></i><b>${esc(x.t)}</b><small>${esc((x.tags || []).join(' · '))}</small></a>`).join('');
  } catch (e) { el.innerHTML = ''; }
})();
