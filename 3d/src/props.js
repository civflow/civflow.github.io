// Detailed low-poly yard models. Every builder returns a Group facing +x, standing on y=0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three-addons/geometries/RoundedBoxGeometry.js';

const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const PM = {
  y: lam(0xf2b51d, { emissive: 0x1e1200 }), yD: lam(0xc98a10), tire: lam(0x16191c), hub: lam(0x8c9297), dark: lam(0x262e34),
  glass: lam(0x86bdd6, { emissive: 0x10232e }), chrome: lam(0xd5dbe0), white: lam(0xeef1f3), whiteD: lam(0xc4cbd1),
  warm: new THREE.MeshBasicMaterial({ color: 0xffd08a }), red: lam(0xd23b2a), redL: new THREE.MeshBasicMaterial({ color: 0xff3524 }),
  orange: lam(0xf26a12, { emissive: 0x2a0d00 }), wood: lam(0x9a7548), woodD: lam(0x6e5233), steel: lam(0x46525e), blue: lam(0x2f6fd0),
  green: lam(0x3a9b5c), cont: lam(0x2d7aa6), contD: lam(0x225d80), conc: lam(0x9ea5ab), black: lam(0x0f1316), amber: new THREE.MeshBasicMaterial({ color: 0xffa21a }),
  paper: lam(0xf6f3e8), plan: lam(0x2f5fa8, { emissive: 0x0b1830 }), pink: lam(0xff3fa4, { emissive: 0x400020 }),
};
const RB = new Map();
export function rb(w, h, d, m, x = 0, y = 0, z = 0, p, r = .12) {
  const k = [w, h, d, r].join();
  if (!RB.has(k)) RB.set(k, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
  const o = new THREE.Mesh(RB.get(k), m); o.position.set(x, y, z); p && p.add(o); return o;
}
export function bx(w, h, d, m, x = 0, y = 0, z = 0, p) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p && p.add(o); return o; }
export function cy(r1, r2, h, m, x = 0, y = 0, z = 0, p, seg = 14) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); p && p.add(o); return o; }
// tire lying on its side (axle along z)
export function tire(r, w, x, y, z, p, hubM = PM.hub) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  const t = cy(r, r, w, PM.tire, 0, 0, 0, g, 20); t.rotation.x = Math.PI / 2;
  const t2 = cy(r * .9, r * .9, w + .04, PM.black, 0, 0, 0, g, 20); t2.rotation.x = Math.PI / 2;
  for (const s of [1, -1]) { const h = cy(r * .52, r * .52, .06, hubM, 0, 0, s * (w / 2 + .02), g, 12); h.rotation.x = Math.PI / 2; const c = cy(r * .16, r * .16, .1, PM.dark, 0, 0, s * (w / 2 + .05), g, 8); c.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const tr = bx(r * .22, r * .12, w * .98, PM.black, Math.cos(a) * r, Math.sin(a) * r, 0, g); tr.rotation.z = a; }
  return g;
}
function piston(a, b, r, p) { // chrome rod between two local points
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.Group(); g.position.copy(A).lerp(B, .5); p.add(g);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  cy(r * 1.6, r * 1.6, L * .55, PM.y, 0, -L * .2, 0, g, 8); cy(r, r, L * .5, PM.chrome, 0, L * .24, 0, g, 8);
  return g;
}
function glassCab(w, h, d, x, y, z, p, roof = PM.y) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  const t = .14;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(t, h, t, roof, sx * (w / 2 - t / 2), 0, sz * (d / 2 - t / 2), g);
  bx(w - .1, h - .25, d - .1, PM.glass, 0, -.05, 0, g);
  rb(w + .2, .22, d + .2, roof, 0, h / 2 + .05, 0, g, .08);
  bx(w, .35, d, roof, 0, -h / 2 + .18, 0, g);
  return g;
}

export function excavator() {
  const g = new THREE.Group();
  for (const z of [-1.45, 1.45]) {
    rb(5.4, 1.05, .95, PM.tire, 0, .62, z, g, .45);
    for (const x of [-2.2, 2.2]) { const w = cy(.42, .42, 1, PM.hub, x, .62, z, g, 12); w.rotation.x = Math.PI / 2; }
    for (let x = -2.3; x <= 2.3; x += .46) bx(.14, .08, .97, PM.black, x, 1.16, z, g);
  }
  rb(3.6, .5, 2, PM.dark, 0, .95, 0, g);
  cy(.9, .9, .4, PM.dark, 0, 1.35, 0, g, 16);
  const up = new THREE.Group(); up.position.y = 1.5; g.add(up);
  rb(3.8, 1.25, 3, PM.y, -.6, .7, 0, up, .2);
  rb(1.1, 1.4, 3, PM.yD, -2.6, .78, 0, up, .3);
  rb(1.8, .35, 1.4, PM.dark, -1.5, 1.42, .65, up);
  cy(.1, .1, 1, PM.dark, -1.1, 1.9, .9, up, 8);
  glassCab(1.8, 1.8, 1.35, .75, 2.15, -.75, up);
  bx(.06, .3, 1.1, PM.warm, 1.67, 1.5, -.75, up);
  const bm = new THREE.Group(); bm.position.set(1.2, 1.2, .55); up.add(bm);
  rb(5.2, .75, .62, PM.y, 2.5, 0, 0, bm, .2); bm.rotation.z = .62;
  const st = new THREE.Group(); st.position.set(5.0, 0, 0); bm.add(st);
  rb(3.5, .55, .5, PM.y, 1.65, 0, 0, st, .16); st.rotation.z = -1.95;
  const bk = new THREE.Group(); bk.position.set(3.4, 0, 0); st.add(bk);
  rb(1.2, 1.15, 1.35, PM.dark, .45, -.25, 0, bk, .25); for (let z = -.5; z <= .5; z += .25) bx(.35, .12, .12, PM.chrome, 1.1, -.7, z, bk);
  bk.rotation.z = -.5;
  piston([.6, -.5, .34], [2.6, .45, .34], .1, bm);
  piston([2.4, .45, .3], [5.1, .5, .3], .09, bm);
  g.userData.anim = t => { const s = Math.sin(t * .7); bm.rotation.z = .55 + .14 * s; st.rotation.z = -1.95 + .25 * Math.sin(t * .7 + 1); bk.rotation.z = -.55 + .35 * Math.sin(t * .7 + 2); up.rotation.y = .18 * Math.sin(t * .23); };
  return g;
}
export function dumptruck() {
  const g = new THREE.Group();
  rb(8.6, .55, 1.6, PM.dark, 0, 1.55, 0, g);
  for (const [x, w] of [[3.1, .85], [-1.7, 1.5], [-3.5, 1.5]]) for (const z of [-1.3, 1.3]) tire(1.05, w, x, 1.05, z, g, PM.yD);
  rb(2.3, 1.5, 2.6, PM.y, 3.3, 2.55, 0, g, .25); bx(.06, .9, 1.9, PM.dark, 4.46, 2.4, 0, g);
  for (let i = 0; i < 4; i++) bx(.07, .08, 1.8, PM.chrome, 4.48, 2.1 + i * .22, 0, g);
  glassCab(1.6, 1.55, 1.25, 3.0, 4.05, -.62, g);
  for (const z of [-1, 1]) { bx(.08, .32, .38, PM.warm, 4.47, 2.95, z, g); }
  cy(.12, .12, 1.8, PM.dark, 2.15, 4.1, .9, g, 8);
  const bed = new THREE.Group(); bed.position.set(-4.3, 2.1, 0); g.add(bed);
  rb(6.6, 2.3, 3.1, PM.y, 3.3, 1.15, 0, bed, .18); bx(6.2, .1, 2.7, PM.dark, 3.3, 2.26, 0, bed);
  for (let x = .6; x < 6.4; x += 1.2) bx(.15, 2.1, 3.2, PM.yD, x, 1.1, 0, bed);
  rb(1.6, .2, 3.1, PM.y, 7.2, 2.3, 0, bed); bed.rotation.z = .05;
  for (let i = 0; i < 4; i++) bx(.5, .05, .08, PM.dark, 2.1, 1.2 + i * .35, 1.32, g);
  for (const z of [-.8, .8]) bx(.06, .2, .3, PM.redL, -4.32, 1.6, z, g);
  return g;
}
export function loader() {
  const g = new THREE.Group();
  for (const x of [1.6, -2.1]) for (const z of [-1.35, 1.35]) tire(1.2, .95, x, 1.2, z, g, PM.y);
  rb(3.2, 1.6, 2.2, PM.y, -1.9, 2.1, 0, g, .3);
  rb(.9, 1.5, 2.2, PM.yD, -3.6, 2, 0, g, .35); for (let i = 0; i < 4; i++) bx(.05, .1, 1.7, PM.dark, -4.06, 1.6 + i * .25, 0, g);
  rb(2.3, 1, 1.6, PM.y, 1.2, 1.7, 0, g, .2);
  glassCab(1.9, 1.9, 1.9, -.6, 3.65, 0, g);
  bx(.06, .25, 1.4, PM.warm, .37, 4.45, 0, g);
  cy(.11, .11, 1.3, PM.dark, -2.6, 3.3, .7, g, 8);
  const arm = new THREE.Group(); arm.position.set(.6, 2.3, 0); g.add(arm);
  for (const z of [-.85, .85]) rb(3.4, .42, .32, PM.y, 1.6, 0, z, arm, .12);
  rb(.4, .5, 2, PM.y, 2.2, 0, 0, arm, .1);
  arm.rotation.z = -.33;
  const bk = new THREE.Group(); bk.position.set(3.4, 0, 0); arm.add(bk);
  rb(1.25, 1.25, 3.2, PM.dark, .35, -.25, 0, bk, .2); bx(.12, .1, 3.2, PM.chrome, .95, -.86, 0, bk);
  bk.rotation.z = .33;
  piston([.2, -.7, .55], [2.4, -.05, .55], .1, arm);
  g.userData.anim = t => { const s = Math.max(0, Math.sin(t * .5)); arm.rotation.z = -.33 + .45 * s; bk.rotation.z = .33 - .45 * s - .3 * s * s; };
  return g;
}
export function skidsteer() {
  const g = new THREE.Group();
  for (const x of [.85, -.85]) for (const z of [-.95, .95]) tire(.55, .42, x, .55, z, g);
  rb(2.5, 1.05, 1.5, PM.y, -.15, 1.1, 0, g, .2);
  rb(.7, 1.2, 1.5, PM.yD, -1.25, 1.2, 0, g, .2);
  glassCab(1.3, 1.35, 1.25, .1, 2.3, 0, g, PM.dark);
  const arm = new THREE.Group(); arm.position.set(-1, 2.3, 0); g.add(arm);
  for (const z of [-.82, .82]) rb(2.6, .3, .18, PM.y, 1.3, -.2, z, arm, .08);
  arm.rotation.z = -.42;
  const bk = new THREE.Group(); bk.position.set(2.65, -.2, 0); arm.add(bk);
  rb(.8, .8, 1.95, PM.dark, .3, -.2, 0, bk, .15); bk.rotation.z = .42;
  g.userData.anim = t => { const s = .5 + .5 * Math.sin(t * .9 + 2); arm.rotation.z = -.42 + .35 * s; bk.rotation.z = .42 - .35 * s; };
  return g;
}
export function pickup() { // the player's site truck, facing +x
  const g = new THREE.Group();
  rb(5.1, .75, 2.15, PM.white, 0, 1.05, 0, g, .22);
  rb(1.6, .55, 2.05, PM.white, 1.75, 1.6, 0, g, .22);
  rb(2.2, 1.0, 2.0, PM.white, .2, 1.85, 0, g, .28);
  bx(.06, .7, 1.75, PM.glass, 1.24, 1.95, 0, g).rotation.z = -.35;
  for (const z of [-1, 1]) { bx(1.8, .6, .05, PM.glass, .15, 2, z * 1.0, g); bx(.25, .18, .1, PM.dark, 1.35, 1.95, z * 1.13, g); }
  for (const z of [-1.02, 1.02]) rb(2.3, .45, .12, PM.white, -1.5, 1.55, z, g, .05);
  rb(.12, .45, 2.1, PM.white, -2.6, 1.55, 0, g, .05);
  bx(2.2, .06, 1.9, PM.dark, -1.5, 1.35, 0, g);
  rb(1.1, .22, .3, PM.dark, -1.2, 1.55, 0, g); // tool box
  bx(.2, .3, 2.0, PM.dark, 2.62, .85, 0, g); bx(.05, .26, 1.4, PM.chrome, 2.66, 1.2, 0, g);
  for (const z of [-.78, .78]) { bx(.06, .18, .4, PM.warm, 2.58, 1.33, z, g); bx(.06, .18, .3, PM.redL, -2.66, 1.4, z, g); }
  bx(5.12, .1, 2.17, PM.orange, 0, 1.0, 0, g);
  bx(.08, .1, 1.9, PM.dark, .2, 2.4, 0, g);
  const bar = []; bx(.36, .14, 1.3, PM.dark, .2, 2.44, 0, g);
  for (const z of [-.45, .45]) bar.push(bx(.3, .2, .4, PM.amber, .2, 2.58, z, g));
  for (const z of [-1.1, 1.1]) rb(1.3, .25, .2, PM.dark, 1.55, .95, z, g, .08), rb(1.3, .25, .2, PM.dark, -1.55, .95, z, g, .08);
  g.userData.bar = bar;
  return g;
}

// ----- yard props -----
function signTex(txt, bg = '#0d1a24', fg = '#ffffff', w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
  x.fillStyle = fg; x.font = `800 ${h * .46}px Archivo, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t });
}
export function trailer() {
  const g = new THREE.Group();
  rb(14, 4, 4.6, PM.white, 0, 2.7, 0, g, .15);
  for (let x = -6.6; x <= 6.6; x += .6) bx(.05, 3.6, 4.64, PM.whiteD, x, 2.7, 0, g);
  bx(14.1, .7, 4.5, PM.dark, 0, .4, 0, g);
  rb(14.4, .3, 5, PM.steel, 0, 4.8, 0, g, .1);
  rb(1.6, .8, 1.3, PM.whiteD, -4, 5.3, 0, g); for (let i = 0; i < 3; i++) bx(1.2, .05, .02, PM.dark, -4, 5.1 + i * .2, .66, g);
  for (const x of [-5.2, -2.6, 3.2, 5.6]) { bx(1.9, 1.3, .12, PM.dark, x, 3, 2.31, g); bx(1.7, 1.1, .1, PM.warm, x, 3, 2.33, g); bx(.06, 1.1, .14, PM.dark, x, 3, 2.35, g); }
  bx(1.2, 2.5, .1, PM.steel, .4, 2.05, 2.33, g); bx(.1, .1, .1, PM.chrome, .8, 2.05, 2.4, g);
  for (let i = 0; i < 3; i++) bx(1.8, .18, .6, PM.wood, .4, .25 + i * .32, 3.4 - i * .45, g);
  rb(2.4, .18, 1.6, PM.wood, .4, 1.15, 3.2, g, .04);
  for (const x of [-.8, 1.6]) { bx(.08, 1, .08, PM.woodD, x, 1.7, 3.95, g); bx(.08, .08, 1.6, PM.woodD, x, 2.2, 3.2, g); }
  const s = bx(4.6, 1.1, .08, signTex('SITE OFFICE'), -3.9, 4.15, 2.36, g);
  bx(.3, .25, .2, PM.warm, .4, 3.65, 2.45, g);
  // porta-potty
  rb(1.4, 2.5, 1.4, PM.blue, 8.6, 1.25, 1.2, g, .12); rb(1.5, .2, 1.5, PM.white, 8.6, 2.6, 1.2, g, .08);
  return g;
}
export function billboard() {
  const g = new THREE.Group();
  for (const x of [-5.2, 5.2]) { rb(.45, 9.4, .45, PM.steel, x, 4.7, -.2, g, .06); bx(.9, .2, .9, PM.conc, x, .1, -.2, g); }
  rb(13.4, 7.8, .5, PM.dark, 0, 7.6, 0, g, .1);
  const pm = new THREE.MeshBasicMaterial({ color: 0xffffff }); bx(12.6, 7, .06, pm, 0, 7.6, .27, g);
  bx(13.6, .3, 1.2, PM.steel, 0, 11.6, .3, g);
  for (const x of [-4.5, 0, 4.5]) { bx(.1, .1, 1.4, PM.steel, x, 11.8, .9, g); bx(.6, .3, .4, PM.dark, x, 11.9, 1.5, g); bx(.5, .05, .3, PM.warm, x, 11.74, 1.5, g); }
  bx(5, .9, .1, signTex('PROJECTS', '#1b1206', '#ffb24a'), 0, 3.0, .1, g);
  g.userData.photo = pm; return g;
}
export function container() {
  const g = new THREE.Group();
  rb(12, 5.2, 4.8, PM.cont, 0, 2.6, 0, g, .08);
  for (let x = -5.7; x <= 5.7; x += .5) bx(.2, 4.8, 4.86, PM.contD, x, 2.6, 0, g);
  bx(.2, 5.2, 4.9, PM.contD, -6, 2.6, 0, g); bx(12, .3, 4.9, PM.contD, 0, 5.1, 0, g);
  for (const z of [-1, 1]) { bx(.12, 4.6, 2.3, PM.contD, 6.05, 2.6, z * 1.18, g); for (const zz of [-.4, .4]) bx(.1, 4.4, .08, PM.chrome, 6.14, 2.6, z * 1.18 + zz, g); }
  bx(3.6, .9, .1, signTex('TOOLS', '#0b2433', '#cfe8f5'), 0, 3.4, 2.46, g);
  // tool chest + generator
  rb(1.8, 1.6, .9, PM.red, 8, .8, 1.6, g, .08); for (let i = 0; i < 4; i++) bx(1.6, .05, .02, PM.dark, 8, .4 + i * .35, 2.06, g);
  rb(2.2, 1.3, 1.2, PM.y, 8.2, .65, -1.3, g, .15); bx(1.4, .6, .05, PM.dark, 8.2, .75, -.68, g);
  return g;
}
export function pipes() {
  const g = new THREE.Group();
  for (const x of [-3.5, 0, 3.5]) rb(.35, .3, 8.6, PM.woodD, x, .15, 1.4, g, .05);
  const pw = [[PM.blue, 0], [PM.green, 3.4]];
  for (const [m, z0] of pw) for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) {
    const p = cy(.55, .55, 9, m, 0, .85 + r * .98, z0 + i * 1.13 + r * .565 - 1.1, g, 18); p.rotation.z = Math.PI / 2;
    const e = cy(.42, .42, 9.04, PM.black, 0, .85 + r * .98, z0 + i * 1.13 + r * .565 - 1.1, g, 14); e.rotation.z = Math.PI / 2;
  }
  for (const [x, z, h] of [[6.6, 0, 1.4], [6.6, 2.6, 1.4], [6.6, 1.3, 2.8]]) { cy(1.1, 1.1, 1.3, PM.conc, x, h - .65, z, g, 18); cy(.8, .8, 1.32, PM.dark, x, h - .64, z, g, 18); }
  cy(1.2, 1.2, .25, PM.dark, 9, .12, -1, g, 18);
  bx(3, .9, .1, signTex('PIPE YARD', '#06202c', '#7fd0ff'), -2.4, 4.6, -1.6, g);
  for (const x of [-4, -.8]) bx(.12, 4.4, .12, PM.steel, x, 2.2, -1.65, g);
  return g;
}
export function survey() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4; const l = cy(.07, .07, 3.4, PM.y, Math.cos(a) * .55, 1.6, Math.sin(a) * .55, g, 6); l.rotation.set(Math.sin(a) * .32, 0, -Math.cos(a) * .32); }
  rb(.5, .25, .5, PM.dark, 0, 3.3, 0, g, .05); rb(.55, .75, .45, PM.y, 0, 3.8, 0, g, .1); const s = cy(.16, .2, .6, PM.dark, .32, 3.9, 0, g, 10); s.rotation.z = Math.PI / 2;
  bx(.3, .2, .05, PM.glass, -.1, 3.95, .24, g);
  // plan table
  for (const [x, z] of [[-4.4, .3], [-1.6, .3], [-4.4, 2.1], [-1.6, 2.1]]) bx(.12, 1.3, .12, PM.steel, x, .65, z, g);
  rb(3.2, .12, 2.2, PM.wood, -3, 1.35, 1.2, g, .03); bx(2.6, .02, 1.7, PM.plan, -3, 1.42, 1.2, g);
  for (let i = 0; i < 5; i++) bx(1.8 - i * .2, .025, .04, PM.paper, -3, 1.44, .6 + i * .3, g);
  // grade rod + stake
  const rod = rb(.18, 4.6, .1, PM.paper, 3, 2.3, -.8, g, .02); for (let i = 0; i < 9; i++) bx(.19, .12, .11, i % 2 ? PM.red : PM.dark, 3, .4 + i * .5, -.8, g);
  return g;
}
export function easel() {
  const g = new THREE.Group();
  rb(5.2, 3.4, .15, PM.white, 0, 3.4, 0, g, .05); bx(5.4, .2, .5, PM.steel, 0, 1.6, .15, g);
  for (const x of [-2.2, 2.2]) { const l = bx(.15, 5, .15, PM.steel, x, 2.5, -.2, g); l.rotation.x = .08; }
  bx(3.2, .12, .02, PM.blue, -.2, 4.4, .09, g); bx(2.4, .12, .02, PM.orange, -.6, 3.8, .09, g); bx(2.8, .12, .02, PM.green, -.4, 3.2, .09, g); bx(1.6, .12, .02, PM.dark, -1, 2.6, .09, g);
  for (const z of [4, 6.5]) { rb(4.4, .2, .7, PM.wood, 0, .9, z, g, .05); for (const x of [-1.8, 1.8]) bx(.15, .9, .5, PM.woodD, x, .45, z, g); }
  return g;
}
export function hardhat() {
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), PM.white); d.position.y = .35; d.scale.set(1.15, .9, 1); g.add(d);
  cy(2.6, 2.6, .12, PM.white, 0, .36, 0, g, 28).scale.set(1.12, 1, 1);
  rb(.5, 1.8, 2.8, PM.whiteD, 0, 1.2, 0, g, .2).scale.set(1, 1, 1);
  bx(4.8, .3, 4.8, PM.conc, 0, .15, 0, g);
  // clipboard on a post
  bx(.1, 1.6, .1, PM.woodD, 3.2, .8, 1.5, g); rb(.9, 1.2, .08, PM.woodD, 3.2, 1.8, 1.5, g, .03); bx(.75, .95, .02, PM.paper, 3.2, 1.75, 1.55, g);
  return g;
}
export function mast() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i * 2.094; cy(.08, .08, 22, PM.red, Math.cos(a) * .55, 11, Math.sin(a) * .55, g, 6); }
  for (let y = 1.5; y < 22; y += 2.2) { cy(.64, .64, .08, PM.white, 0, y, 0, g, 3); }
  const b = bx(.5, .5, .5, PM.redL, 0, 22.3, 0, g); g.userData.blink = b;
  rb(1.4, 2.1, 1.2, PM.steel, 2.6, 1.05, 1.4, g, .12); bx(.05, .7, .5, PM.white, 3.31, 1.4, 1.4, g);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), PM.white); dish.position.set(.5, 16, 0); dish.rotation.z = -Math.PI / 2; g.add(dish);
  return g;
}
export function lightTowerG() {
  const g = new THREE.Group();
  rb(3, 1.4, 1.8, PM.y, 0, 1, 0, g, .15); for (const z of [-.8, .8]) tire(.4, .3, -.6, .4, z, g);
  cy(.14, .2, 12, PM.steel, 0, 7.6, 0, g, 8);
  rb(3, .5, .3, PM.dark, 0, 13.4, 0, g, .05);
  for (const x of [-1, 0, 1]) for (const y of [-.4, .4]) { bx(.8, .65, .3, PM.dark, x, 13.4 + y, .25, g); bx(.65, .5, .05, PM.warm, x, 13.4 + y, .42, g); }
  return g;
}
export function jersey(p, x, z, rot) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rot; p.add(b);
  rb(3.4, .3, .8, PM.conc, 0, .15, 0, b, .05); rb(3.4, .85, .35, PM.conc, 0, .7, 0, b, .08);
  for (let i = -1; i <= 1; i += 2) bx(.8, .15, .37, i < 0 ? PM.orange : PM.white, i * .8, .95, 0, b); return b; }
export function fuelTank() {
  const g = new THREE.Group(); const t = cy(1.2, 1.2, 4, PM.whiteD, 0, 1.8, 0, g, 18); t.rotation.z = Math.PI / 2;
  for (const x of [-1.4, 1.4]) bx(.3, .7, 2, PM.dark, x, .35, 0, g); bx(1.2, .5, .05, PM.red, 0, 1.9, 1.21, g);
  return g;
}
export function atv() { // white utility quad with a hard-hat beaver rider, facing +x (wheels added by caller)
  const g = new THREE.Group(), wh = lam(0xf1f4f6), whD = lam(0xcfd6dc), fur = lam(0x7a5233), furL = lam(0xb08560), tail = lam(0x4a3422), org = lam(0xf26a12, { emissive: 0x2a0d00 });
  rb(2.0, .22, .62, PM.dark, 0, .55, 0, g, .08); rb(1.6, .08, .66, PM.steel, 0, .42, 0, g, .03);
  for (const x of [.95, -.95]) for (const z of [-.56, .56]) { const f = rb(.92, .16, .5, wh, x, .98, z, g, .07); f.rotation.z = x > 0 ? .1 : -.08; bx(.86, .04, .05, org, x, .93, z + Math.sign(z) * .24, g); }
  rb(.75, .34, .72, wh, .78, .92, 0, g, .14); bx(.06, .18, .42, PM.black, 1.16, .86, 0, g);
  for (const z of [-.24, .24]) { bx(.05, .1, .16, PM.warm, 1.15, 1.0, z, g); }
  rb(.5, .3, .56, wh, .22, 1.12, 0, g, .12); cy(.06, .06, .04, PM.dark, .22, 1.28, 0, g, 10);
  rb(.95, .16, .5, PM.black, -.38, 1.18, 0, g, .07);
  rb(.75, .3, .74, wh, -.88, .95, 0, g, .14);
  for (const z of [-.37, .37]) { rb(1.15, .3, .07, PM.dark, -.1, .76, z, g, .03); bx(.9, .03, .075, org, -.1, .86, z, g); }
  for (const z of [-.2, .2]) rb(.55, .06, .14, PM.steel, -.15, .5, z * 2.6, g, .02);
  for (const [x, y, w] of [[1.07, 1.12, .62], [-1.12, 1.12, .62]]) { for (const z of [-.3, .3]) bx(w, .04, .04, PM.dark, x, y, z, g); for (let k = -1; k <= 1; k++) bx(.04, .04, .62, PM.dark, x + k * .2, y, 0, g); }
  bx(.05, .42, .05, PM.dark, 1.34, .78, -.3, g); bx(.05, .42, .05, PM.dark, 1.34, .78, .3, g); bx(.05, .05, .64, PM.dark, 1.34, .98, 0, g); bx(.05, .05, .64, PM.dark, 1.34, .6, 0, g);
  for (const x of [.95, -.95]) for (const z of [-.4, .4]) { const a = bx(.42, .04, .05, PM.dark, x - Math.sign(x) * .1, .5, z, g); a.rotation.y = Math.sign(z) * Math.sign(x) * .5; const sh = cy(.045, .045, .42, PM.red, x - Math.sign(x) * .16, .72, z * .9, g, 6); sh.rotation.z = Math.sign(x) * .35; }
  cy(.05, .05, .5, PM.dark, .48, 1.28, 0, g, 6).rotation.z = -.35;
  bx(.06, .06, .9, PM.dark, .56, 1.5, 0, g); for (const z of [-.47, .47]) { cy(.045, .045, .16, PM.black, .56, 1.5, z, g, 6).rotation.x = Math.PI / 2; rb(.18, .12, .12, wh, .66, 1.5, z * 1.08, g, .04); }
  const ex = cy(.06, .07, .5, PM.chrome, -1.05, .78, .3, g, 8); ex.rotation.z = Math.PI / 2;
  bx(.04, .07, .16, PM.redL, -1.26, .96, 0, g);
  cy(.025, .025, .75, PM.steel, -1.2, 1.5, -.25, g, 5); const bcn = cy(.08, .08, .13, PM.amber, -1.2, 1.92, -.25, g, 10);
  // beaver
  const bv = new THREE.Group(); bv.position.set(-.42, 1.2, 0); bv.scale.setScalar(.78); g.add(bv);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), fur); body.scale.set(1, 1.2, .95); body.position.y = .45; bv.add(body);
  const vest = new THREE.Mesh(new THREE.SphereGeometry(.52, 16, 12, 0, Math.PI * 2, Math.PI * .28, Math.PI * .45), lam(0xff7a1a, { emissive: 0x2a1000 })); vest.scale.set(1, 1.2, .95); vest.position.y = .45; bv.add(vest);
  cy(.535, .535, .07, lam(0xf6e04a, { emissive: 0x302800 }), 0, .45, 0, bv, 18).scale.set(1, 1, .95);
  const head = new THREE.Group(); head.position.set(.12, 1.12, 0); bv.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(.36, 16, 12), fur); hd.scale.set(1.05, .95, 1); head.add(hd);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), furL); sn.position.set(.3, -.08, 0); sn.scale.set(1, .8, 1.1); head.add(sn);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), PM.black); nose.position.set(.48, -.02, 0); head.add(nose);
  bx(.04, .12, .12, PM.white, .44, -.22, 0, head);
  for (const z of [-.15, .15]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), PM.black); e.position.set(.3, .1, z); head.add(e); const ear = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), fur); ear.position.set(-.05, .3, z * 1.9); head.add(ear); }
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.38, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), PM.y); hat.position.set(0, .15, 0); hat.scale.set(1.05, .85, 1); head.add(hat);
  cy(.46, .46, .05, PM.y, .06, .16, 0, head, 20).scale.set(1.15, 1, 1);
  bx(.36, .06, .06, PM.yD, 0, .45, 0, head);
  for (const z of [-.42, .42]) { const a = rb(.95, .16, .16, fur, .6, .55, z * .9, bv, .07); a.rotation.z = -.12; const pw = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), tail); pw.position.set(1.18, .4, z * 1.1); bv.add(pw); }
  for (const z of [-.25, .25]) { const l = rb(.5, .18, .18, fur, .3, -.02, z * 1.4, bv, .08); }
  const tl = rb(.85, .08, .45, tail, -.95, .05, 0, bv, .04); tl.rotation.z = .25;
  g.userData.bar = [bcn, bcn]; g.userData.beaver = bv; g.userData.head = head;
  return g;
}
export function tubeBeaver() { // hard-hat beaver riding an orange inner tube, facing +x
  const g = new THREE.Group(), fur = lam(0x7a5233), furL = lam(0xb08560), dk = lam(0x4a3422);
  const tube = new THREE.Mesh(new THREE.TorusGeometry(.62, .24, 10, 20), PM.orange); tube.rotation.x = Math.PI / 2; tube.position.y = .2; g.add(tube);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.42, 14, 10), fur); b.scale.set(1, 1.1, .95); b.position.y = .55; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), fur); h.position.set(.12, 1.05, 0); g.add(h);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), furL); sn.position.set(.36, .98, 0); g.add(sn);
  const n = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), PM.black); n.position.set(.5, 1.02, 0); g.add(n);
  bx(.04, .1, .1, PM.white, .46, .86, 0, g);
  for (const z of [-.13, .13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), PM.black); e.position.set(.34, 1.14, z); g.add(e); }
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), PM.y); hat.position.set(.1, 1.18, 0); hat.scale.set(1.05, .85, 1); g.add(hat);
  cy(.4, .4, .045, PM.y, .16, 1.19, 0, g, 18).scale.set(1.15, 1, 1);
  for (const z of [-.38, .38]) { const a = rb(.5, .13, .13, fur, .15, .85, z, g, .06); a.rotation.x = z > 0 ? -.9 : .9; }
  const t = rb(.7, .07, .38, dk, -.65, .32, 0, g, .03); t.rotation.z = -.3;
  return g;
}
export function swimBeaver() { // swimming hard-hat beaver: low body, head up, paddling tail and paws; facing +x
  const g = new THREE.Group(), fur = lam(0x7a5233), furL = lam(0xb08560), dk = lam(0x4a3422);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.45, 14, 10), fur); b.scale.set(1.6, .6, .9); g.add(b);
  const h = new THREE.Group(); h.position.set(.72, .2, 0); g.add(h);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), fur); h.add(hd);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), furL); sn.position.set(.25, -.06, 0); h.add(sn);
  const n = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), PM.black); n.position.set(.39, -.02, 0); h.add(n);
  for (const z of [-.13, .13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), PM.black); e.position.set(.2, .1, z); h.add(e); const ear = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), fur); ear.position.set(-.05, .24, z * 1.8); h.add(ear); }
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), PM.y); hat.position.set(0, .12, 0); hat.scale.set(1.05, .85, 1); h.add(hat);
  cy(.4, .4, .045, PM.y, .06, .13, 0, h, 18).scale.set(1.15, 1, 1);
  const tl = new THREE.Group(); tl.position.set(-.7, 0, 0); g.add(tl); rb(.75, .07, .4, dk, -.37, 0, 0, tl, .03);
  const paws = []; for (const z of [-.38, .38]) { const p = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), dk); p.position.set(.45, -.1, z); g.add(p); paws.push(p); }
  g.userData.anim = (t, k) => { tl.rotation.z = Math.sin(t * 7 + k) * .35; paws[0].position.x = .45 + Math.sin(t * 8 + k) * .15; paws[1].position.x = .45 - Math.sin(t * 8 + k) * .15; h.rotation.z = Math.sin(t * 3 + k) * .08; };
  return g;
}
export function valveYard() { // stored fire hydrants and gate valves on pallets and timbers (Interactive models stop)
  const g = new THREE.Group(), vb = lam(0x1d3f7a), hy = lam(0xd8342a, { emissive: 0x200000 });
  const pallet = (x, z) => { for (const dz of [-1, 0, 1]) bx(2.6, .12, .3, PM.wood, x, .3, z + dz * .9, g); for (const dx of [-1.1, 0, 1.1]) bx(.25, .24, 2.4, PM.woodD, x + dx, .12, z, g); };
  const hydrant = (x, z, r) => {
    const h = new THREE.Group(); h.position.set(x, .36, z); h.rotation.y = r; g.add(h);
    cy(.42, .42, .12, PM.black, 0, .06, 0, h, 16);
    cy(.3, .3, 1.35, hy, 0, .8, 0, h, 16); cy(.36, .36, .1, hy, 0, .25, 0, h, 16); cy(.36, .36, .1, hy, 0, 1.42, 0, h, 16);
    cy(.2, .34, .32, hy, 0, 1.62, 0, h, 16); cy(.07, .07, .16, PM.chrome, 0, 1.84, 0, h, 6);
    const pump = cy(.17, .17, .32, PM.chrome, 0, 1.0, .38, h, 12); pump.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const n = cy(.11, .11, .26, PM.chrome, s * .36, 1.12, 0, h, 10); n.rotation.z = Math.PI / 2; }
  };
  pallet(-3.2, -1.4); hydrant(-3.8, -1.9, .3); hydrant(-2.6, -.9, -.4); hydrant(-3.9, -.7, 1.2);
  pallet(-3.2, 2.2); hydrant(-3.6, 1.8, 2); hydrant(-2.6, 2.7, .8);
  // gate valves on timbers
  for (const z of [-2.2, 2.2]) rb(.4, .35, 6, PM.woodD, 1.4 + (z > 0 ? 3 : 0), .18, 0, g, .05).rotation.y = Math.PI / 2;
  for (const z of [-2.2, 2.2]) rb(6.4, .35, .4, PM.woodD, 2.9, .18, z * .55, g, .05);
  const valve = (x, z, s = 1) => {
    const v = new THREE.Group(); v.position.set(x, .36, z); v.scale.setScalar(s); g.add(v);
    rb(1.0, .9, .8, vb, 0, .55, 0, v, .18);
    for (const d of [-1, 1]) { const f = cy(.55, .55, .14, vb, d * .56, .55, 0, v, 18); f.rotation.z = Math.PI / 2; const b = cy(.36, .36, .16, PM.black, d * .58, .55, 0, v, 14); b.rotation.z = Math.PI / 2; }
    rb(.6, .5, .55, vb, 0, 1.2, 0, v, .12); cy(.07, .07, .5, PM.steel, 0, 1.6, 0, v, 8); rb(.2, .14, .2, PM.chrome, 0, 1.86, 0, v, .02);
  };
  valve(.6, -1.2, 1.1); valve(2.4, -1.2, .9); valve(4.1, -1.2, .8); valve(1.3, 1.2, 1); valve(3.3, 1.2, .75); valve(5, 1.2, .7);
  bx(3.6, .9, .1, signTex('VALVE YARD', '#2a0610', '#ff8ac8'), 1.5, 3.4, -3.4, g);
  for (const x of [-.1, 3.1]) bx(.12, 3.1, .12, PM.steel, x, 1.55, -3.45, g);
  return g;
}
