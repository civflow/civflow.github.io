// Juan Salcedo · 3D site yard. Build: see 3d/README.md
import * as THREE from 'three';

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
const YARD = { x: 178, z: -62, rx: 96, rz: 64 };                    // drivable yard (ellipse)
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
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !MOB, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('nogl'); throw e; }
R.setPixelRatio(Math.min(devicePixelRatio, MOB ? 1.5 : 1.75));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
const S = new THREE.Scene();
const FOGC = new THREE.Color(0x0e1a26);
S.fog = new THREE.FogExp2(FOGC, 0.0021);
S.background = FOGC;
const cam = new THREE.PerspectiveCamera(42, 1, .5, 3000);

S.add(new THREE.HemisphereLight(0x8fb0d6, 0x2a2219, 1.35));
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
const U = { t: { value: 0 } };
{
  const g = new THREE.SphereGeometry(2200, 48, 24);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }`,
    fragmentShader: `uniform float t; varying vec3 vD;
      float h(float n){return fract(sin(n)*43758.5453);} float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){ vec3 d=normalize(vD); float e=d.y; float a=atan(d.z,-d.x);
        vec3 col=mix(vec3(.055,.1,.15),vec3(.008,.016,.035),smoothstep(-.02,.55,e));
        // aurora over the reservoir (towards -x)
        float m=smoothstep(1.7,.2,abs(a));
        float e0=.16+.05*sin(a*3.+t*.07)+.03*sin(a*7.3-t*.11);
        float rays=.55+.45*n1(a*55.+t*.25)*n1(a*17.-t*.13);
        float band=smoothstep(e0-.015,e0+.02,e)*exp(-(e-e0)*7.)*rays*m;
        float band2=smoothstep(e0+.08,e0+.11,e)*exp(-(e-e0-.1)*9.)*m*.5*n1(a*31.+t*.3);
        vec3 ac=mix(vec3(.15,1.,.55),vec3(.55,.3,1.),smoothstep(e0,e0+.22,e));
        col+=ac*(band*.55+band2*.35);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  S.add(new THREE.Mesh(g, m));
  const n = 1800, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 * Math.PI, v = Math.acos(1 - Math.random() * .95); pos.set([Math.cos(u) * Math.sin(v) * 2000, Math.cos(v) * 2000 + 60, Math.sin(u) * Math.sin(v) * 2000], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfe0ff, size: MOB ? 1.6 : 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 })));
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.28, '#f3f6ff'); gr.addColorStop(.32, 'rgba(200,220,255,.35)'); gr.addColorStop(1, 'rgba(160,190,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, depthWrite: false }));
  sp.position.set(-1500, 420, -300); sp.scale.set(240, 240, 1); S.add(sp);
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
  fragmentShader: `uniform float t,fd; uniform vec3 fc,cp; varying vec2 vU; varying vec3 vW; varying float vF; ${noiseGL}
    void main(){ vec2 p=vW.xz; float n=vn(p*.12+vec2(t*.05,t*.03))*.6+vn(p*.4-vec2(t*.09,0.))*.4;
      vec3 v=normalize(cp-vW); float fr=pow(1.-max(v.y,0.),3.);
      vec3 c=mix(vec3(.03,.11,.15),vec3(.1,.2,.28),fr);
      vec3 md=normalize(vec3(-1500.,420.,-300.)-vW); vec3 r=reflect(-v,normalize(vec3((n-.5)*.18,1.,(vn(p*.2+t*.04)-.5)*.18)));
      c+=vec3(.85,.92,1.)*pow(max(dot(r,md),0.),60.)*1.4;
      c+=vec3(.1,.55,.35)*fr*.25*smoothstep(.3,.9,n);
      float sp=smoothstep(.82,.95,vn(p*1.3+t*.3)); c+=sp*.06;
      ${fogGL} gl_FragColor=vec4(c,.94); }`,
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
const colliders = [];
const col = (x, z, r) => colliders.push({ x, z, r });
function place(gr, x, z, rot = 0) { gr.position.set(x, 0, z); gr.rotation.y = PHI + rot; S.add(gr); return gr; }
function trailer() {
  const g = new THREE.Group();
  box(14, 4.2, 4.6, M.white, 0, 2.6, 0, g); box(14.3, .35, 4.9, M.concD, 0, 4.8, 0, g);
  for (const x of [-5, -2, 3.5, 5.5]) box(1.6, 1.1, .1, M.warm, x, 3, 2.32, g);
  box(1.1, 2.4, .1, M.steel, 1, 1.9, 2.33, g); box(2, .3, 1.6, M.concD, 1, .7, 3.2, g); box(2, .3, .8, M.concD, 1, .35, 4.1, g);
  box(4.4, .9, .12, M.dark, -3.5, 4.1, 2.38, g);
  return g;
}
function billboard() {
  const g = new THREE.Group();
  for (const x of [-5.5, 5.5]) box(.4, 9, .4, M.steel, x, 4.5, 0, g);
  const scr = box(13, 7.3, .3, M.dark, 0, 7.4, 0, g);
  const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); const p = box(12.3, 6.7, .1, pm, 0, 7.4, .2, g);
  g.userData.photo = pm; return g;
}
function wheel(r, w, x, y, z, p) { const o = cyl(r, r, w, M.dark, x, y, z, p, 14); o.rotation.x = Math.PI / 2; return o; }
function excavator() {
  const g = new THREE.Group();
  for (const z of [-1.4, 1.4]) box(6, 1.1, 1, M.dark, 0, .6, z, g);
  const t = new THREE.Group(); t.position.y = 1.2; g.add(t);
  box(4.6, 1.8, 3.4, M.yellow, -.6, 1, 0, t); box(1.8, 1.9, 1.4, M.yellow, .9, 2.8, -.9, t); box(1.5, 1.2, .05, M.glass, 1, 2.9, -.18, t); box(.05, 1.2, 1.2, M.glass, 1.82, 2.9, -.9, t);
  const b1 = box(5, .7, .7, M.yellow, 3.6, 3.4, .5, t); b1.rotation.z = .55;
  const b2 = box(3.8, .6, .6, M.yellow, 6.8, 3.3, .5, t); b2.rotation.z = -.9;
  box(1.2, 1, 1.4, M.dark, 8, 1.4, .5, t);
  return g;
}
function dumptruck() {
  const g = new THREE.Group();
  box(9, .6, 2.2, M.dark, 0, 1.4, 0, g); box(2.4, 2.4, 2.6, M.yellow, 3.6, 2.9, 0, g); box(.05, 1, 2, M.glass, 4.82, 3.4, 0, g);
  const bd = box(6, 2.4, 3, M.yellow, -1.2, 3, 0, g); bd.rotation.z = .07; box(5.6, .1, 2.6, M.dark, -1.2, 4.2, 0, g);
  for (const x of [3.4, -1.4, -3.2]) for (const z of [-1.25, 1.25]) wheel(.9, .7, x, .9, z, g);
  return g;
}
function loader() {
  const g = new THREE.Group();
  box(5.6, 1.6, 2.4, M.yellow, -.4, 1.9, 0, g); box(1.9, 2, 1.9, M.yellow, -.2, 3.6, 0, g); box(.05, 1.2, 1.6, M.glass, .78, 3.8, 0, g);
  for (const x of [1.6, -2]) for (const z of [-1.4, 1.4]) wheel(1.1, .8, x, 1.1, z, g);
  for (const z of [-.9, .9]) { const a = box(3.2, .35, .3, M.yellow, 3, 2, z, g); a.rotation.z = -.35; }
  box(1.2, 1.2, 3, M.dark, 4.6, .9, 0, g);
  return g;
}
function skidsteer() {
  const g = new THREE.Group();
  box(3, 1.2, 1.8, M.yellow, 0, 1.2, 0, g); box(1.6, 1.4, 1.5, M.dark, .2, 2.5, 0, g); box(.05, 1, 1.3, M.glass, 1.02, 2.5, 0, g);
  for (const x of [.9, -.9]) for (const z of [-1, 1]) wheel(.55, .4, x, .55, z, g);
  box(.9, .8, 2.2, M.dark, 2.2, .5, 0, g);
  return g;
}
function container() {
  const g = new THREE.Group(); const cm = lam(0x2b6a8f);
  box(12, 5.2, 4.8, cm, 0, 2.6, 0, g); for (let x = -5.6; x <= 5.6; x += .8) box(.12, 5, .1, M.steel, x, 2.6, 2.42, g);
  box(1.8, 1, 1, M.red, 7.5, .5, 1.5, g); box(1.8, .2, 1, M.dark, 7.5, 1.05, 1.5, g);
  return g;
}
function survey() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const l = cyl(.08, .08, 3.4, M.wood, 0, 1.6, 0, g, 5); const a = i * 2.1; l.position.set(Math.cos(a) * .55, 1.6, Math.sin(a) * .55); l.rotation.set(Math.sin(a) * .32, 0, -Math.cos(a) * .32); }
  box(.6, .7, .5, M.yellow, 0, 3.5, 0, g); cyl(.2, .2, .5, M.dark, .35, 3.6, 0, g).rotation.z = Math.PI / 2;
  box(3, .15, 2, M.white, -3, 1.4, 1.2, g); for (const [x, z] of [[-4.3, .4], [-1.7, .4], [-4.3, 2], [-1.7, 2]]) box(.12, 1.4, .12, M.steel, x, .7, z, g);
  const st = cyl(.06, .06, 5, M.red, 3, 2.5, -1, g, 5); const fl = box(.05, .7, 1, M.pink, 3, 4.5, -.5, g);
  return g;
}
function easel() {
  const g = new THREE.Group();
  box(5, 3.4, .15, M.white, 0, 3.4, 0, g); for (const x of [-2, 2]) box(.15, 5, .15, M.steel, x, 2.5, -.1, g);
  box(3.2, .12, .02, M.blue, -.2, 4.2, .09, g); box(2.4, .12, .02, M.orange, -.6, 3.6, .09, g); box(2.8, .12, .02, M.green, -.4, 3, .09, g);
  return g;
}
function pipes() {
  const g = new THREE.Group();
  const rows = [[M.blue, 0], [lam(0x3fa35b), 3.3]];
  for (const [m, z0] of rows) for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const p = cyl(.55, .55, 9, m, 0, .6 + r * 1.0, z0 + i * 1.15 + r * .57 - 1.1, g, 14); p.rotation.z = Math.PI / 2; }
  box(2.4, 2.6, 2.4, M.concD, 6.5, 1.3, 1.5, g); cyl(1.2, 1.2, .3, M.dark, 6.5, 2.75, 1.5, g, 16);
  return g;
}
function mast() {
  const g = new THREE.Group();
  cyl(.25, .4, 22, M.steel, 0, 11, 0, g, 6); for (let y = 4; y < 22; y += 3.5) { const c = box(2.2, .1, .1, M.steel, 0, y, 0, g); c.rotation.y = y; }
  const b = box(.6, .6, .6, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), 0, 22.3, 0, g); g.userData.blink = b;
  box(1, 1.4, .8, M.red, 2.5, .7, 1.2, g); box(.1, .5, .6, M.white, 3.01, 1, 1.2, g);
  return g;
}
function lightTower(x, z) {
  const g = new THREE.Group(); cyl(.2, .3, 13, M.steel, 0, 6.5, 0, g, 6); box(2.6, 1.2, .4, M.dark, 0, 13, 0, g);
  box(2.4, 1, .05, M.warm, 0, 13, .22, g); box(3, 1.6, 2, M.yellow, 0, .8, 0, g);
  place(g, x, z, Math.PI); const L = new THREE.PointLight(0xffd29a, 1400, 85, 1.5); L.position.set(x, 13, z); S.add(L);
  glow(x, 13.2, z, 9); col(x, z, 2);
}

// ---------- pads (one per section) ----------
const PADS = [
  { id: 'about', name: 'About', sub: 'Site office', x: 118, z: -36, c: '#7fd6e8' },
  { id: 'projects', name: 'Projects', sub: 'Photo board', x: 160, z: -14, c: '#ffb24a' },
  { id: 'experience', name: 'Experience', sub: 'The fleet', x: 222, z: -22, c: '#f2b51d' },
  { id: 'systems', name: 'Systems', sub: 'Pipe yard · gates', x: 92, z: -86, c: '#4fb6ff' },
  { id: 'skills', name: 'Skills', sub: 'Tool container', x: 172, z: -70, c: '#b48cff' },
  { id: 'education', name: 'Education', sub: 'Survey station', x: 250, z: -72, c: '#ffd36b' },
  { id: 'training', name: 'Training', sub: 'Crew tailgate talk', x: 134, z: -112, c: '#ff8a4a' },
  { id: 'consulting', name: 'Consulting', sub: 'Site rep services', x: 208, z: -122, c: '#4fe3b0' },
  { id: 'contact', name: 'Contact', sub: 'Radio mast', x: 282, z: -38, c: '#ff5fa8' },
].map(p => ({ ...p, x: 178 + (p.x - 178) * .74, z: -62 + (p.z + 62) * .74 }));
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
    case 'about': g = place(trailer(), bx, bz); col(bx, bz, 7.5); break;
    case 'projects': g = place(billboard(), bx, bz); col(bx, bz, 6); p.bb = g; break;
    case 'experience': {
      const ms = [excavator, dumptruck, loader, skidsteer];
      ms.forEach((fn, i) => { const [mx, mz] = at(p.x, p.z, -12 - (i % 2) * 2, (i - 1.5) * 9.5); const m = place(fn(), mx, mz, .35 + i * .12); col(mx, mz, 4.5); });
      break;
    }
    case 'systems': g = place(pipes(), bx, bz); col(bx, bz, 6); break;
    case 'skills': g = place(container(), bx, bz); col(bx, bz, 7); break;
    case 'education': g = place(survey(), bx, bz); col(bx, bz, 3.5); break;
    case 'training': g = place(easel(), bx, bz); col(bx, bz, 3);
      for (let i = 0; i < 7; i++) { const [cx, cz] = at(p.x, p.z, -5 + (i % 2) * 1.4, -12 + i * 4); cones.push({ x: cx, z: cz, vx: 0, vz: 0, tip: 0, ax: new THREE.Vector3(1, 0, 0), m: null }); }
      break;
    case 'consulting': {
      for (let i = 0; i < 9; i++) { const [sx, sz] = at(p.x, p.z, -9 - (i / 3 | 0) * 3, (i % 3 - 1) * 4); cyl(.07, .07, 1.4, M.wood, sx, .7, sz); box(.05, .35, .5, M.pink, sx, 1.25, sz + .26); }
      const [hx, hz] = at(p.x, p.z, -14, 6); const hh = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.white); hh.position.set(hx, 0, hz); S.add(hh); box(5.4, .25, 5.4, M.white, hx, .1, hz); col(hx, hz, 3);
      break;
    }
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
lightTower(...at(150, -60, -40, -20)); lightTower(...at(215, -90, 18, 35));
// yard edge: concrete jersey barriers along the river side
for (let a = -1; a <= 1; a += .08) { const x = YARD.x + Math.sin(a) * (YARD.rx + 4) * -1, z = YARD.z + Math.cos(a) * (YARD.rz + 3); if (z > -10) { const b = box(3.4, 1.1, .7, M.conc, x, .55, z); b.rotation.y = -a; } }

{ const pm = lam(0x7a7264, { flatShading: true });
  for (const [f, r, sc] of [[-70, -40, 1.2], [-66, -30, .8], [40, 52, 1], [-20, 70, 1.3], [30, -62, .9]]) { const [x, z] = at(YARD.x, YARD.z, f, r); const m = new THREE.Mesh(new THREE.ConeGeometry(6 * sc, 4.5 * sc, 9), pm); m.position.set(x, 2.2 * sc, z); m.rotation.y = x; S.add(m); col(x, z, 5.5 * sc); }
}
// ---------- the truck ----------
const car = { x: 196, z: -50, a: 2.75, v: 0, st: 0, pitch: 0, roll: 0 };
const truck = new THREE.Group(); S.add(truck);
const body = new THREE.Group(); truck.add(body);
box(5, 1.1, 2.3, M.white, 0, 1.25, 0, body); box(2.3, 1.05, 2.1, M.white, .35, 2.3, 0, body);
box(.05, .8, 1.8, M.glass, 1.52, 2.35, 0, body); box(2.1, .8, .05, M.glass, .35, 2.35, 1.06, body); box(2.1, .8, .05, M.glass, .35, 2.35, -1.06, body);
box(2.2, .3, 2.3, M.white, -1.4, 1.95, 0, body);
box(.4, .25, 2.1, M.dark, 2.52, 1.05, 0, body);
const beacon = [box(.35, .25, .6, new THREE.MeshBasicMaterial({ color: 0xffa21a }), .35, 2.95, -.55, body), box(.35, .25, .6, new THREE.MeshBasicMaterial({ color: 0xffa21a }), .35, 2.95, .55, body)];
box(.3, .18, .9, M.dark, .35, 2.95, 0, body);
for (const z of [-.75, .75]) box(.06, .22, .45, M.warm, 2.53, 1.45, z, body);
box(5.02, .12, 2.32, M.orange, 0, 1.05, 0, body);
const wheels = []; for (const x of [1.6, -1.55]) for (const z of [-1.15, 1.15]) { const w = new THREE.Group(); w.position.set(x, .55, z); truck.add(w); const t = cyl(.55, .55, .4, M.dark, 0, 0, 0, w, 12); t.rotation.x = Math.PI / 2; box(.5, .5, .42, M.concD, 0, 0, 0, w); wheels.push(w); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4), new THREE.MeshBasicMaterial({ map: glowTex('rgba(0,0,0,.85)'), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = .08; truck.add(shadow);
const head = new THREE.SpotLight(0xfff0d0, 900, 70, .5, .55, 1.4); head.position.set(2.4, 1.4, 0); truck.add(head); head.target.position.set(14, 0, 0); truck.add(head.target);
const bl = new THREE.PointLight(0xffa21a, 0, 14, 2); bl.position.set(.35, 3.4, 0); truck.add(bl);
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
  keys[k] = true; if (!started) start();
  if (k === 'escape') closePanel();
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
addEventListener('wheel', e => { if (e.target === cv) zoom = cl(zoom * (1 + Math.sign(e.deltaY) * .08), .55, 1.7); }, { passive: true });

function start() { if (started) return; started = true; document.body.classList.add('go'); }
$('#startbtn').addEventListener('click', () => { start(); cv.focus?.(); });
const panelEl = $('#panel');
function openPanel(id, fromNav) {
  for (const s of document.querySelectorAll('.sec')) s.hidden = s.id !== id;
  panelEl.classList.add('on'); active = id; panelEl.scrollTop = 0;
  for (const b of document.querySelectorAll('#nav button')) b.setAttribute('aria-current', b.dataset.go === id ? 'true' : 'false');
  if (fromNav) panelEl.querySelector('.sec:not([hidden]) h2')?.focus({ preventScroll: true });
}
function closePanel() { panelEl.classList.remove('on'); active = null; for (const b of document.querySelectorAll('#nav button')) b.setAttribute('aria-current', 'false'); }
$('#pclose').addEventListener('click', closePanel);
let lastPad = null;
function goTo(id) {
  const p = PADS.find(q => q.id === id); if (!p) return; start();
  const [x, z] = at(p.x, p.z, 10, -3); car.x = x; car.z = z; car.v = 0; car.a = Math.atan2(-(p.z - z), p.x - x); lastPad = id; openPanel(id, true);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); goTo(b.dataset.go); } });
let gateManual = false;
$('#gatebtn')?.addEventListener('click', () => { gateManual = !gateManual; $('#gatebtn').textContent = gateManual ? 'Close the gates when I leave' : 'Keep the gates open when I leave'; });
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
  // input
  let f = 0, s = 0;
  if (keys.arrowup || keys.w || keys.z) f += 1; if (keys.arrowdown || keys.s) f -= 1;
  if (keys.arrowleft || keys.a || keys.q) s += 1; if (keys.arrowright || keys.d) s -= 1;
  if (joy) { // screen-relative: steer toward the stick direction
    const m = Math.hypot(joy.x, joy.y);
    if (m > .18) {
      const wx = -FX.x * -joy.y + RX.x * joy.x, wz = -FX.y * -joy.y + RX.y * joy.x; // stick up = away from camera
      const want = Math.atan2(-wz, wx); let da = want - car.a; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 2.2 && car.v < 2) { f = -m; s = -Math.sign(da); } else { f = m * (Math.abs(da) > 1.4 ? .4 : 1); s = cl(da * 2, -1, 1); }
    }
  }
  const brake = keys[' '];
  // physics
  const acc = f > 0 ? (car.v < 0 ? 40 : 24) * f : f < 0 ? (car.v > 0 ? 40 : 14) * f : 0;
  car.v += acc * dt; car.v -= car.v * (f ? .55 : 1.6) * dt; if (brake) car.v -= car.v * 5 * dt;
  car.v = cl(car.v, -10, 30);
  car.st = lerp(car.st, s * lerp(.5, .17, Math.min(1, Math.abs(car.v) / 28)), 1 - Math.exp(-dt * 8));
  car.a += car.v / 4.2 * Math.tan(car.st) * dt;
  const ox = car.x, oz = car.z;
  car.x += Math.cos(car.a) * car.v * dt; car.z -= Math.sin(car.a) * car.v * dt;
  for (const c of colliders) { const dx = car.x - c.x, dz = car.z - c.z, d = Math.hypot(dx, dz), r = c.r + 1.6; if (d < r) { car.x = c.x + dx / d * r; car.z = c.z + dz / d * r; car.v *= .4; } }
  const e = inYard(car.x, car.z); if (e > 1) { const k = 1 / Math.sqrt(e); car.x = YARD.x + (car.x - YARD.x) * k; car.z = YARD.z + (car.z - YARD.z) * k; car.v *= .6; }
  // cones
  for (const c of cones) {
    const dx = c.x - car.x, dz = c.z - car.z, d = Math.hypot(dx, dz);
    if (d < 2.4 && Math.abs(car.v) > 1.5) { const vx = Math.cos(car.a) * car.v, vz = -Math.sin(car.a) * car.v; c.vx = vx * .9 + dx / d * 3; c.vz = vz * .9 + dz / d * 3; c.ax.set(c.vz, 0, -c.vx).normalize(); c.tip = Math.max(c.tip, .01); }
    if (c.vx || c.vz) { c.x += c.vx * dt; c.z += c.vz * dt; c.vx *= Math.exp(-dt * 2.5); c.vz *= Math.exp(-dt * 2.5); if (Math.hypot(c.vx, c.vz) < .05) c.vx = c.vz = 0; }
    if (c.tip) c.tip = Math.min(Math.PI / 2, c.tip + dt * 6);
    c.m.position.set(c.x, c.tip ? .45 * Math.sin(c.tip) : 0, c.z); if (c.tip) c.m.quaternion.setFromAxisAngle(c.ax, -c.tip);
  }
  // truck visual
  const yawRate = car.v / 4.2 * Math.tan(car.st);
  car.pitch = lerp(car.pitch, -acc * .0035, 1 - Math.exp(-dt * 6)); car.roll = lerp(car.roll, cl(yawRate * car.v * .006, -.12, .12), 1 - Math.exp(-dt * 6));
  truck.position.set(car.x, 0, car.z); truck.rotation.set(0, car.a, 0); body.rotation.set(car.roll, 0, car.pitch);
  for (const w of wheels) w.children[0].rotation.y += car.v * dt / .55;
  wheels[0].rotation.y = wheels[1].rotation.y = car.st;
  const bk = Math.sin(T * 9) > 0; beacon[0].visible = bk; beacon[1].visible = !bk; bl.intensity = Math.abs(car.v) > .5 || active ? 40 : 0; bl.position.z = bk ? -.55 : .55;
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
  gateT = active === 'systems' || gateManual ? 1 : 0;
  gateO = lerp(gateO, gateT, 1 - Math.exp(-dt * .9));
  gates.forEach((g, i) => g.position.y = 24 + 2.7 + gateO * 7.5 * (1 - i * .02));
  front = cl(front + (gateO > .12 ? dt * .16 : -dt * .35), 0, 1);
  flow.uniforms.fr.value = front; flow.uniforms.op.value = cl(gateO * 1.6, 0, 1);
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
  const sys = started && active === 'systems' && Math.abs(car.v) < 3;
  if (sys) tmp.set(150, 42, -42);
  if (!started) { tmp.set(268 + Math.sin(T * .06) * 14, 34 + Math.sin(T * .05) * 3, -118 + Math.cos(T * .06) * 8); }
  if (first) { cpos.copy(tmp); started ? ctgt.set(tx, 1, tz) : ctgt.set(60, 22, 10); first = false; }
  const sm = RM ? 1 : 1 - Math.exp(-dt * (sys ? 1.4 : 3.2));
  cpos.lerp(tmp, sm); if (sys) tmp.set(40, 14, 32); else if (started) tmp.set(tx, 1.5, tz); else tmp.set(60, 22, 10); ctgt.lerp(tmp, sm);
  if (innerWidth > 900 && panelEl.classList.contains('on')) { cam.setViewOffset(innerWidth, innerHeight, Math.min(220, innerWidth * .14), 0, innerWidth, innerHeight); } else cam.clearViewOffset();
  cam.position.copy(cpos); cam.lookAt(ctgt);
  resMat.uniforms.cp.value.copy(cam.position);
  R.render(S, cam);
  requestAnimationFrame(frame);
}
document.fonts?.ready.then(() => { for (const p of PADS) { S.remove(p.lab); const [lx, lz] = at(p.x, p.z, 9.5, 2); p.lab = label(p.name, p.sub, lx, lz, 17, p.c); } });
document.documentElement.classList.add('ready');
requestAnimationFrame(frame);
