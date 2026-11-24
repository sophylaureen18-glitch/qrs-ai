/* QRS – 3D-Reise (Quelle). Wird mit esbuild zu /assets/reise-3d.js gebündelt (siehe src/README.md).
   Ein Wisch = eine Fahrt durch den Strom zur nächsten Szene (Warp); die Animationen jeder Szene laufen dann
   von selbst (zeitgesteuert), nicht am Scrollrad. Von der Startseite aus wird man in eine Pulsader
   hineingezogen (Einleitung, Szene 0). */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';

const C = { violet: 0x9b7bff, magenta: 0xff5fd2, amber: 0xffb347, coral: 0xff7a59, cyan: 0x5fe8ff, lav: 0xb9a8ff, navy: 0x050d1a, teal: 0x3ee0d2, volt: 0x4d93ff, ice: 0xcfe6ff, ok: 0x34e07a, warn: 0xffcc33, alarm: 0xff4d5e, lamp: 0xffcf86, core: 0xe6fffb };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LINEMATS = [];
// Übersetzung (Sprachknopf): Beschriftungen und Bildschirmtexte der 3D-Szene laufen über T()
const T = s => (typeof window !== 'undefined' && window.QRS_I18N ? window.QRS_I18N.t(s) : s);

/* ---------- Hilfen ---------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const DOT = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
function streakTexture() {
  const t = canvasTex(256, 256, (x) => {
    x.fillStyle = '#04101f'; x.fillRect(0, 0, 256, 256);
    const put = (col, n, a0, a1) => { for (let i = 0; i < n; i++) { const y = Math.random() * 256, w = 6 + Math.random() * 60, X = Math.random() * 256, a = a0 + Math.random() * a1; const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X, y, w, 1 + Math.random() * 2); } };
    put('62,224,210', 60, .15, .5); put('207,230,255', 20, .1, .4); put('155,123,255', 18, .2, .4); put('255,95,210', 8, .2, .35);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function pointsMat(color, size, opacity = 1) { return new THREE.PointsMaterial({ color, size, map: DOT, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); }
const std = (color = 0x0e1d33, rough = .7, metal = .25, emissive = 0x02060d) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive });
function edges(geo, color = C.ice, opacity = .22) { return new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color, transparent: true, opacity })); }
function mesh(geo, mat, x, y, z, parent, edgeCol, edgeOp) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (edgeCol !== undefined) m.add(edges(geo, edgeCol, edgeOp)); parent.add(m); return m; }
function box(w, h, d, x, y, z, parent, mat = std(), edgeCol = C.ice, edgeOp = .2) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, edgeCol, edgeOp); }
function glowMat(color, opacity = 1) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }); }
function emissive(color, opacity = 1) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity }); }
function tube(points, r, color, opacity = 1) { const curve = new THREE.CatmullRomCurve3(points); const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, r, 10, false), glowMat(color, opacity)); m.userData.curve = curve; return m; }
function solidTube(points, r, parent, mat = std(0x1a2c48, .4, .7)) { const curve = new THREE.CatmullRomCurve3(points); const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, r, 12, false), mat); parent.add(m); return curve; }
function flow(curve, n, color, size, parent) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, pointsMat(color, size)); parent.add(p); const off = Array.from({ length: n }, (_, i) => i / n);
  return { p, update(time, speed = .12, on = 1) { for (let i = 0; i < n; i++) { const u = (off[i] + time * speed) % 1; const v = curve.getPointAt(u); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } geo.attributes.position.needsUpdate = true; p.material.opacity = on; } };
}
function fatLine(points, color, width = 3, opacity = 1, dashed = false) {
  const g = new LineGeometry(); g.setPositions(points);
  const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, dashed, dashSize: .12, gapSize: .08, worldUnits: false }); LINEMATS.push(m);
  const l = new Line2(g, m); l.computeLineDistances(); return l;
}
function label(text, { color = '#e8f1fb', accent = '#3ee0d2', size = 1 } = {}) {
  text = T(text);
  const pad = 22, fs = 40; const c = document.createElement('canvas'); const x = c.getContext('2d'); x.font = `600 ${fs}px "Hanken Grotesk", system-ui, sans-serif`;
  const w = Math.ceil(x.measureText(text).width) + pad * 2 + 22, h = fs + pad * 1.4; c.width = w; c.height = h;
  x.font = `600 ${fs}px "Hanken Grotesk", system-ui, sans-serif`;
  const r = h / 2; x.fillStyle = 'rgba(8,21,39,.88)'; x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.fill();
  x.strokeStyle = accent; x.globalAlpha = .7; x.lineWidth = 3; x.stroke(); x.globalAlpha = 1;
  x.fillStyle = accent; x.beginPath(); x.arc(pad + 6, h / 2, 7, 0, Math.PI * 2); x.fill();
  x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, pad + 22, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
  const k = .0062 * size; s.scale.set(w * k, h * k, 1); s.renderOrder = 10; return s;
}
function steamSystem(parent, x, y, z, n = 40, color = 0x9fb3d1) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 1.6, map: DOT, transparent: true, opacity: .18, depthWrite: false })); parent.add(p);
  const seed = Array.from({ length: n }, () => [Math.random(), Math.random() * 2 - 1, Math.random() * 2 - 1]);
  return (time) => { for (let i = 0; i < n; i++) { const s = seed[i], u = (s[0] + time * .08) % 1; pos[i * 3] = x + s[1] * .3 + u * 2.2; pos[i * 3 + 1] = y + u * 6; pos[i * 3 + 2] = z + s[2] * .3 + u * .6; } geo.attributes.position.needsUpdate = true; };
}
function ground(parent, size = 140) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), std(0x050b16, .85, .15, 0x000000)); // matt, damit der Boden nicht milchig-grau wirkt g.rotation.x = -Math.PI / 2; parent.add(g);
  const gh = new THREE.GridHelper(size, size / 2, C.volt, C.volt); gh.material.transparent = true; gh.material.opacity = .05; gh.position.y = .01; parent.add(gh); return g;
}

/* ---------- Hintergrund der Startseite: leuchtende Platine + Messgitter ---------- */
function bgPlatine(G) {
  // Der Boden als Leiterplatte: feine Leiterbahnen mit 45°-Knicken, Lötaugen, Lichtpulse laufen zu den Kabeln
  const yb = -1.445, paths = [], pads = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 70; n++) {
    let x = Math.round((rnd() * 44 - 22) * 2) / 2, z = Math.round((-rnd() * 46 + 4) * 2) / 2; const pts = [[x, z]];
    let dir = rnd() < .5 ? 0 : 1, len = 4 + Math.floor(rnd() * 6);
    for (let k = 0; k < len; k++) { const st = 1 + Math.floor(rnd() * 4); if (dir === 0) x += (rnd() < .5 ? -1 : 1) * st; else z += (rnd() < .5 ? -1 : 1) * st; const d = rnd() < .5 ? 1 : -1; pts.push([x, z]); x += d * .5; z += .5 * (rnd() < .5 ? 1 : -1); pts.push([x, z]); dir = 1 - dir; }
    paths.push(pts); pads.push(pts[0], pts[pts.length - 1]);
  }
  // Bahnen, die genau zu den drei Kabelenden laufen
  for (const ex of [-2.75, 0, 2.75]) paths.push([[ex * 3.2, -30], [ex * 3.2, -12], [ex * 1.6, -6], [ex * 1.6, -2.5], [ex, 0], [ex, 1.6]]);
  const lp = [];
  paths.forEach(pts => { for (let i = 0; i < pts.length - 1; i++) lp.push(pts[i][0], yb, pts[i][1], pts[i + 1][0], yb, pts[i + 1][1]); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  G.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3ee0d2, transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false })));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pads.flatMap(p => [p[0], yb + .01, p[1]]), 3));
  G.add(new THREE.Points(pg, pointsMat(C.teal, .3, .9)));
  // Lichtpulse
  const PN = paths.length, pp = new Float32Array(PN * 3), lens = paths.map(pts => { let L = 0; for (let i = 0; i < pts.length - 1; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); return L; });
  const pug = new THREE.BufferGeometry(); pug.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pulses = new THREE.Points(pug, pointsMat(C.core, .4, .9)); G.add(pulses);
  return time => { paths.forEach((pts, j) => { let d = ((time * 1.8 + j * 3.7) % (lens[j] + 6)); if (d > lens[j]) d = lens[j]; for (let i = 0; i < pts.length - 1; i++) { const sl = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (d <= sl || i === pts.length - 2) { const t = sl ? Math.min(1, d / sl) : 0; pp.set([lerp(pts[i][0], pts[i + 1][0], t), yb + .02, lerp(pts[i][1], pts[i + 1][1], t)], j * 3); break; } d -= sl; } }); pug.attributes.position.needsUpdate = true; };
}
function bgGitter(G) {
  // Großes Messgitter wie auf einem Oszilloskop, dahinter laufen leise die drei Phasen und ein Herzschlag
  const z = -26, x0 = -44, x1 = 44, y0 = -1.46, y1 = 16, gp = [], gm = [];
  for (let x = x0; x <= x1; x += 2) (x % 10 === 0 ? gm : gp).push(x, y0, z, x, y1, z);
  for (let y = y0; y <= y1; y += 2) (Math.round(y - y0) % 10 === 0 ? gm : gp).push(x0, y, z, x1, y, z);
  const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(gm, 3));
  G.add(new THREE.LineSegments(g1, new THREE.LineBasicMaterial({ color: 0x16305a, transparent: true, opacity: .42, fog: false })));
  G.add(new THREE.LineSegments(g2, new THREE.LineBasicMaterial({ color: 0x25508a, transparent: true, opacity: .5, fog: false })));
  const N = 260, waves = [C.teal, C.volt, C.lav].map((c, i) => { const l = fatLine(new Array(N * 3).fill(0), c, 2, .3); l.position.z = z + .05; G.add(l); return l; });
  const ecg = fatLine(new Array(N * 3).fill(0), C.cyan, 2.4, .5); ecg.position.z = z + .06; G.add(ecg);
  const arr = new Float32Array(N * 3), gq = (u, s) => Math.exp(-(u * u) / (2 * s * s));
  // Lichtringe beim Antippen
  const ringGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 72 }, (_, k) => V(Math.cos(k / 72 * Math.PI * 2), Math.sin(k / 72 * Math.PI * 2), 0)));
  const rings = [0, 1, 2, 3].map(() => { const r = new THREE.LineLoop(ringGeo, new THREE.LineBasicMaterial({ color: C.cyan, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); r.position.z = z + .08; G.add(r); return r; });
  return (time, ptr) => {
    const P = ptr || { on: 0, x: 0, y: 0, taps: [] }, py = clamp(P.y, -1.4, 1.6);
    const bump = x => { let b = 0; for (const t of P.taps) { const dt = time - t.t0, d = Math.abs(x - t.x) - dt * 13; b += Math.exp(-d * d / 1.2) * Math.exp(-dt * 1.3); } return b; };
    waves.forEach((l, i) => { for (let k = 0; k < N; k++) { const x = lerp(x0, x1, k / (N - 1)), g = P.on * gq(x - P.x, 3.2); let y = -.35 + .55 * (1 + 2.0 * g) * Math.sin(x * .3 - time * (.5 + g * 1.4) + i * 2 * Math.PI / 3); y += (py - y) * .5 * g + bump(x) * .9 * Math.sin(i * 2.1 + x); arr.set([x, y, 0], k * 3); } l.geometry.setPositions(arr); l.material.opacity = .3 + .35 * P.on; });
    rings.forEach((r, j) => { const t = P.taps[P.taps.length - 1 - j]; if (!t) { r.material.opacity = 0; return; } const dt = time - t.t0, s = .25 + dt * 7; r.position.x = t.x; r.position.y = t.y; r.scale.set(s, s, 1); r.material.opacity = Math.max(0, 1 - dt / 1.6) * .85; });
    for (let k = 0; k < N; k++) { const x = lerp(x0, x1, k / (N - 1)); let sp = 0; for (const t of P.taps) { const dt = time - t.t0, u = (Math.abs(x - t.x) - dt * 12) / .35; sp += 1.6 * Math.exp(-dt * .9) * (-.22 * gq(u + 1.6, .6) + gq(u, .5) - .36 * gq(u - 1.4, .6)); } const u = ((x - x0 - time * 6) % 22 + 22) % 22 - 11; arr.set([x, sp + -1.05 + 1.25 * (-.22 * gq(u + 2.3 * .35, .3) + gq(u, .25) - .36 * gq(u - .7, .3)), 0], k * 3); } ecg.geometry.setPositions(arr);
  };
}

/* ---------- Startseite: drei 3D-Stromkabel, ruhig atmend; beim Start wird man in ein Kabelende gezogen ---------- */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _fp = new THREE.Vector3(), _m4 = new THREE.Matrix4();
function makeFrames(n) { const a = () => Array.from({ length: n + 1 }, () => new THREE.Vector3()); return { n, P: a(), T: a(), N: a(), B: a() }; }
function computeFrames(curve, F) {
  for (let i = 0; i <= F.n; i++) { const u = i / F.n; curve.getPointAt(u, F.P[i]); curve.getTangentAt(u, F.T[i]); }
  const t0 = F.T[0]; _v.set(0, 1, 0); if (Math.abs(t0.y) > .9) _v.set(1, 0, 0);
  F.N[0].crossVectors(_v, t0).normalize(); F.B[0].crossVectors(t0, F.N[0]);
  for (let i = 1; i <= F.n; i++) { const Np = F.N[i - 1], T = F.T[i]; F.N[i].copy(Np).addScaledVector(T, -Np.dot(T)).normalize(); F.B[i].crossVectors(T, F.N[i]); }
}
function tubeMesh(parent, NS, NR, mat) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((NS + 1) * (NR + 1) * 3), nor = new Float32Array(pos.length), idx = [];
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = (i + 1) * (NR + 1) + j; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; parent.add(m); return { m, geo, pos, nor, NS, NR };
}
function fillTube(tb, F, R, cx = 0, cy = 0, u0 = 0) {
  const { NS, NR, pos, nor } = tb;
  for (let i = 0; i <= NS; i++) {
    const f = Math.round((u0 + (1 - u0) * i / NS) * F.n), P = F.P[f], N = F.N[f], B = F.B[f];
    for (let j = 0; j <= NR; j++) {
      const th = j / NR * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = (i * (NR + 1) + j) * 3;
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z;
      pos[k] = P.x + N.x * cx + B.x * cy + nx * R; pos[k + 1] = P.y + N.y * cx + B.y * cy + ny * R; pos[k + 2] = P.z + N.z * cx + B.z * cy + nz * R;
      nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
    }
  }
  tb.geo.attributes.position.needsUpdate = true; tb.geo.attributes.normal.needsUpdate = true;
}
function orientAt(obj, F, f) { _m4.makeBasis(F.N[f], F.B[f], F.T[f]); obj.quaternion.setFromRotationMatrix(_m4); obj.position.copy(F.P[f]); }
function stHome(scene, env) {
  const G = new THREE.Group(); scene.add(G);
  const WELLEN_START = false; // true = Startbild als seitliche Kosinuswellen (Variante vom 04.11.)
  const R = .36, NF = 220, NC = 44, P0 = WELLEN_START ? .26 : 0, PH = [C.teal, C.volt, C.lav];
  const key = new THREE.PointLight(0x9fd8ff, 17, 30, 1.6); key.position.set(-4, 5, 6); G.add(key);
  const rim = new THREE.PointLight(C.teal, 20, 26, 1.6); rim.position.set(3, 2.5, -6); G.add(rim);
  const warm = new THREE.PointLight(0x7f6bff, 14, 20, 1.6); warm.position.set(5, -1, 3); G.add(warm);
  // Lichtpfütze unter den Kabelenden
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(62,224,210,.55)'); g.addColorStop(.45, 'rgba(77,147,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, -1.45, -1); G.add(pool);
  const gridF = new THREE.GridHelper(80, 40, C.volt, C.volt); gridF.material.transparent = true; gridF.material.opacity = .07; gridF.position.y = -1.44; G.add(gridF);
  const skyU = { t: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float t;
      void main(){
        float y = vP.y, a = atan(vP.x, -vP.z);
        vec3 top = vec3(.003, .006, .02), mid = vec3(.006, .016, .048);
        vec3 c = mix(mid, top, smoothstep(.0, .55, y));
        c = mix(c, vec3(.006, .012, .03), smoothstep(.0, -.25, y));
        float band = exp(-abs(y - .012) * 22.0), glow = exp(-abs(y - .03) * 6.0);
        float w = .5 + .5 * sin(a * 1.3 + t * .04);
        vec3 hc = mix(vec3(.04, .30, .34), vec3(.22, .12, .50), w);
        c += hc * (band * .16 + glow * .04);
        c += .35 * vec3(.03, .07, .20) * exp(-pow(length(vec2(a + .55, y - .28) * vec2(1.0, 2.2)), 2.0) * 3.0) * .9;
        c += .35 * vec3(.10, .05, .22) * exp(-pow(length(vec2(a - .85, y - .18) * vec2(1.0, 2.6)), 2.0) * 3.5) * .7;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = -10; G.add(sky);
  const bgAnim = [];
  const self0 = { ptr: { on: 0, x: 0, y: 0, taps: [] } };
  bgAnim.push(bgPlatine(G)); bgAnim.push(bgGitter(G));
  const DN = 320, dPos = new Float32Array(DN * 3), dCol = new Float32Array(DN * 3), dSeed = [], dPal = [C.teal, C.ice, C.lav, C.volt, C.cyan].map(h => new THREE.Color(h));
  for (let i = 0; i < DN; i++) { dSeed.push([Math.random() * 30 - 15, Math.random() * 7 - 1.3, -Math.random() * 34 + 5, Math.random() * Math.PI * 2, .04 + Math.random() * .12]); const c = dPal[i % 5]; dCol.set([c.r, c.g, c.b], i * 3); }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  const dust = new THREE.Points(dGeo, pointsMat(0xffffff, .07, .75)); dust.material.vertexColors = true; G.add(dust);
  const cables = PH.map((col, i) => {
    const jacket = new THREE.MeshPhysicalMaterial({ color: [0x0e3436, 0x13285a, 0x2a2152][i], roughness: .4, metalness: .12, clearcoat: .8, clearcoatRoughness: .28, envMap: env, envMapIntensity: .32, side: THREE.DoubleSide });
    const ctrl = Array.from({ length: NC }, () => new THREE.Vector3()), curve = new THREE.CatmullRomCurve3(ctrl, false, 'catmullrom', .5);
    const fctrl = Array.from({ length: 7 }, () => new THREE.Vector3()), fcurve = new THREE.CatmullRomCurve3(fctrl, false, 'centripetal');
    const F = makeFrames(NF), body = tubeMesh(G, 220, 32, jacket);
    const stripe = tubeMesh(G, 220, 6, new THREE.MeshBasicMaterial({ color: col }));
    // Schnittfläche: Mantel, Isolierung, sechs Kupferlitzen, in der Mitte das Licht
    const cap = new THREE.Group(); G.add(cap);
    cap.add(new THREE.Mesh(new THREE.RingGeometry(R * .8, R, 64), new THREE.MeshStandardMaterial({ color: 0x2a3d5e, roughness: .55, metalness: .1 })));
    const ins = new THREE.Mesh(new THREE.RingGeometry(R * .2, R * .8, 64), new THREE.MeshStandardMaterial({ color: 0x0b1424, roughness: .8 })); ins.position.z = .002; cap.add(ins);
    const ringCol = new THREE.Mesh(new THREE.RingGeometry(R * .76, R * .8, 64), new THREE.MeshBasicMaterial({ color: col })); ringCol.position.z = .003; cap.add(ringCol);
    const copper = new THREE.MeshStandardMaterial({ color: 0xb8611c, roughness: .34, metalness: .9, emissive: 0x5a2604, envMap: env, envMapIntensity: .38 });
    const strandOff = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .3; strandOff.push([Math.cos(a) * R * .48, Math.sin(a) * R * .48]); const d = new THREE.Mesh(new THREE.CircleGeometry(R * .17, 24), copper); d.position.set(strandOff[k][0], strandOff[k][1], .004); cap.add(d); }
    const coreMat = glowMat(col, .9); const core = new THREE.Mesh(new THREE.CircleGeometry(R * .21, 32), coreMat); core.position.z = .005; cap.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: col, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(R * 4, R * 4, 1); glow.position.z = .05; cap.add(glow);
    const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, k) => V(Math.cos(k / 64 * Math.PI * 2) * R, Math.sin(k / 64 * Math.PI * 2) * R, .006))), new THREE.LineBasicMaterial({ color: C.ice, transparent: true, opacity: .35 })); cap.add(edge);
    // Litzen im Inneren (nur sichtbar, wenn man hineinfliegt)
    const inner = new THREE.MeshStandardMaterial({ color: 0x7a4419, roughness: .45, metalness: .85, emissive: 0x1f0d03, envMap: env, envMapIntensity: .45, transparent: true });
    const strands = strandOff.map(() => tubeMesh(G, 70, 10, inner));
    // Pulse: Lichtringe, die zum Kabelende wandern
    const pulses = [0, 1].map(k => { const r = new THREE.Mesh(new THREE.TorusGeometry(R * 1.03, R * .07, 10, 64), glowMat(col, 0)); G.add(r); return r; });
    return { col, ctrl, curve, fctrl, fcurve, F, body, stripe, cap, core, coreMat, glow, strands, strandOff, pulses, flash: 0, warnK: 0 };
  });
  const amberC = new THREE.Color(C.amber), tmpC = new THREE.Color();
  const anomRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12, R * .1, 10, 64), glowMat(C.amber, 0)); G.add(anomRing);
  let anomT = -1, nextAnom = 4.5, evt = null;
  const self = {
    group: G, pull: 0, noPullback: true, anchor: new THREE.Vector3(),
    // Ablauf beim Start (pull 0..1): Wellen drehen sich zu den Kabelenden (bis P0), dann wie gehabt (q 0..1)
    q() { return clamp((this.pull - P0) / (1 - P0), 0, 1); },
    takeEvent() { const e = evt; evt = null; return e; },
    update(tau, time, dt = .016) {
      const pw = this.pull, kW = WELLEN_START ? sm(pw, 0, P0 + .02) : 1, p = this.q(), k = sm(p, 0, .36);
      const por = CAMA < .8, lam = por ? 5 : 7.6, A = por ? .85 : 1.05, KX = 2 * Math.PI / lam;
      cables.forEach((cb, i) => {
        const s = i - 1, as = Math.abs(s);
        // Bild 1: Endpunkte zeigen auf uns; beim Start schwenkt das mittlere Kabel genau auf uns, die anderen biegen sich weg
        if (kW > 0) {
          let ex = s * 2.75, ey = -.72 + as * .12, ez = 2.2 - as * .7;
          if (s === 0) { ey = lerp(ey, -.05, k); ez = lerp(ez, 3.3, k); } else { ex = s * lerp(2.75, 8.5, k); ey = lerp(ey, -2.2, k); ez = lerp(ez, -4.5, k); }
          const zs = [-74, -44, -24, -12, -5, ez - 2.6, ez];
          for (let j = 0; j < 7; j++) {
            const z = zs[j], qq = j / 6, amp = (j < 6 ? .38 : .14) * (j === 0 ? .2 : 1) * (1 - k * (s === 0 ? 1 : .3));
            const x = lerp(s * .55, ex, Math.pow(qq, 1.15)) + Math.sin(time * .3 + i * 2.1 + z * .09) * amp;
            const y = lerp(por ? .15 : .5, ey + (j === 5 ? .22 * (1 - k) : 0), Math.pow(qq, .9)) + Math.cos(time * .24 + i * 1.3 + z * .07) * amp * .55;
            cb.fctrl[j].set(j === 6 ? ex : x, j === 6 ? ey : y, z);
            if (j === 5) { cb.fctrl[j].x = lerp(x, ex, .7 + .3 * k); if (s === 0) cb.fctrl[j].y = lerp(cb.fctrl[j].y, ey, k); }
          }
          cb.fcurve.updateArcLengths();
        }
        // Standard: drei Phasen als ruhige, versetzte Kosinuswellen, seitlich gesehen
        for (let j = 0; j < NC; j++) {
          const u = j / (NC - 1), x = lerp(-19, 19, u);
          const y = A * Math.cos(KX * x - time * .45 + i * 2 * Math.PI / 3) + .06 * Math.sin(time * .5 + u * 5);
          cb.ctrl[j].set(x, y, s * .8 + .1 * Math.sin(time * .27 + u * 7 + i));
          if (kW > 0) { cb.fcurve.getPointAt(u, _fp); cb.ctrl[j].lerp(_fp, kW); }
        }
        cb.curve.updateArcLengths(); computeFrames(cb.curve, cb.F);
        fillTube(cb.body, cb.F, R); fillTube(cb.stripe, cb.F, R * .085, 0, R * .97);
        orientAt(cb.cap, cb.F, NF);
        const inside = s === 0 && p > .3 && p < .78; if (s === 0) cb.strands[0].m.material.opacity = 1 - sm(p, .58, .76); cb.strands.forEach((st, k2) => { st.m.visible = inside; if (inside) fillTube(st, cb.F, R * .075, cb.strandOff[k2][0] * 1.25, cb.strandOff[k2][1] * 1.25, .55); });
        // Herzschlag: Lichtring läuft ruhig durch das Kabel, am Ende leuchtet der Kern auf
        cb.pulses.forEach((r, k2) => {
          const u = ((time * .11 + i * .29 + k2 * .5) % 1), f = Math.round(u * NF); orientAt(r, cb.F, f);
          r.material.opacity = sm(u, .12, .3) * (1 - sm(u, .93, 1)) * .9 * (1 - k);
          if (u > .985 && cb.lastU <= .985) cb.flash = 1; cb.lastU = u;
        });
        cb.flash = Math.max(0, cb.flash - dt * 2.2);
        const warn = cb.warnK; tmpC.setHex(cb.col).lerp(amberC, warn); cb.coreMat.color.copy(tmpC); cb.glow.material.color.copy(tmpC);
        cb.coreMat.opacity = .75 + .25 * cb.flash; cb.glow.material.opacity = .35 + .55 * cb.flash + .4 * k * (s === 0 ? 1 : 0) + .25 * warn * (.6 + .4 * Math.sin(time * 9));
        const gs = R * (4 + 3 * cb.flash + (s === 0 ? 3 * sm(p, .2, .4) + 7 * sm(p, .4, .5) : 0)); cb.glow.scale.set(gs, gs, 1); if (s === 0) cb.coreMat.opacity = Math.min(1, cb.coreMat.opacity + sm(p, .38, .48));
        cb.cap.visible = kW > .05 && !(s === 0 && p > .5); cb.stripe.m.visible = !(s === 0 && p > .4);
      });
      // Beispiel-Auffälligkeit: ein bernsteinfarbener Ring läuft durch das obere Kabel und bleibt stehen
      const cb = cables[2];
      if (pw > 0) { anomT = -1; anomRing.material.opacity = 0; cb.warnK = 0; if (this._sent) { this._sent = false; evt = { type: 'anomaly', on: false }; } }
      else {
        if (anomT < 0 && time > nextAnom) anomT = 0;
        if (anomT >= 0) {
          anomT += dt; const u = lerp(por ? .38 : .3, por ? .58 : .62, sm(anomT, 0, 2.4)); const f = Math.round(u * NF); orientAt(anomRing, cb.F, f);
          anomRing.material.opacity = sm(anomT, 0, .4) * (1 - sm(anomT, 8.2, 9)) * (.75 + .25 * Math.sin(time * 10));
          cb.warnK = sm(anomT, 2, 2.6) * (1 - sm(anomT, 8.2, 9));
          if (anomT > 2.4 && !this._sent) { this._sent = true; this.anchor.copy(cb.F.P[f]).addScaledVector(cb.F.B[f], R * 1.6); evt = { type: 'anomaly', on: true }; }
          if (anomT > 8.4 && this._sent) { this._sent = false; evt = { type: 'anomaly', on: false }; }
          if (anomT > 9) { anomT = -1; nextAnom = time + 7; }
        }
      }
      pool.material.opacity = .5 * (1 - k) * kW + .22 * (1 - kW);
      skyU.t.value = time; bgAnim.forEach(f => f(time, this.ptr || self0.ptr));
      for (let i = 0; i < DN; i++) { const d = dSeed[i]; const y = ((d[1] + 1.3 + time * d[4] * .35) % 7) - 1.3; dPos[i * 3] = d[0] + Math.sin(time * .2 + d[3]) * .35; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = d[2] + Math.cos(time * .17 + d[3]) * .25; }
      dGeo.attributes.position.needsUpdate = true; dust.material.opacity = .75 * (1 - sm(p, .3, .5));
    },
    cam(tau, time) {
      const kW = WELLEN_START ? sm(this.pull, 0, P0 + .02) : 1, p = this.q(), por = CAMA < .8;
      // Standard: seitlicher Blick auf die Wellen; Bild 1: Blick auf die Kabelenden
      const wv = por ? V(Math.sin(time * .1) * .2, 2.9, 15.5) : V(Math.sin(time * .1) * .35, .85 + Math.sin(time * .09) * .08, 11.4);
      const wl = por ? V(0, 2.5, 0) : V(0, .45, 0);
      const home = (por ? V(Math.sin(time * .1) * .25, 1.7, 12.6) : V(Math.sin(time * .11) * .45, 1.4 + Math.sin(time * .09) * .1, 9.8)).lerp(wv, 1 - kW);
      const hl = (por ? V(0, 2.7, -2) : V(0, .8, -4)).lerp(wl, 1 - kW); // Blick etwas höher: Kabel sitzen unter Logo und Überschrift
      if (p <= 0) return { p: home, l: hl };
      const F = cables[1].F, n = F.n, E = F.P[n], T = F.T[n];
      const front = _w.copy(E).addScaledVector(T, por ? 3.2 : 2.3);
      const k1 = sm(p, 0, .38), k2 = sm(p, .36, .52);
      let pos = home.clone().lerp(front, k1), look = hl.clone().lerp(E, k1);
      if (p > .36) { pos.lerp(_v.copy(E).addScaledVector(T, -.25), k2); look.lerp(_v.copy(E).addScaledVector(T, -6), k2); }
      if (p > .5) { const k3 = Math.pow(sm(p, .5, 1), 1.6), u = lerp(.995, .62, k3), f = Math.round(u * n), f2 = Math.max(0, f - 12); pos = F.P[f].clone(); look = F.P[f2].clone(); }
      return { p: pos, l: look };
    }
  };
  return self;
}
let CAMA = 1.6;

/* ---------- Einleitung: Gerätekarten und Messbildschirm ---------- */
function holoCard(G, title, wave, col, icon) {
  const C2 = new THREE.Group(); G.add(C2);
  const w = .74, h = .5;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x06142a, transparent: true, opacity: .55, depthWrite: false })); C2.add(bg);
  const frame = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([V(-w / 2, -h / 2, .001), V(w / 2, -h / 2, .001), V(w / 2, h / 2, .001), V(-w / 2, h / 2, .001)]), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .8 })); C2.add(frame);
  const ic = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(icon.map(p => V(p[0] * .1 - w / 2 + .1, p[1] * .1 + h / 2 - .12, .002))), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 })); C2.add(ic);
  const N = 260, pts = []; for (let i = 0; i < N; i++) { const u = i / (N - 1); pts.push(-w / 2 + .06 + u * (w - .12), -.06 + wave(u) * .14, .003); }
  const wl = fatLine(pts, col, 2.2, .95); C2.add(wl);
  const lb = label(title, { accent: '#' + new THREE.Color(col).getHexString(), size: .5 }); lb.position.set(.08, h / 2 - .1, .004); lb.material.opacity = 1; C2.add(lb);
  return { g: C2, mats: [bg.material, frame.material, ic.material, wl.material, lb.material], base: [.55, .8, .9, .95, 1] };
}

function einKombi(G, env, hide) {
  // Kombination: im Kabel (dunkle Kupferlitzen), Messbildschirm in der Mitte, Gerätekarten ringsum.
  // Der Bildschirm zeichnet nacheinander die Signatur eines Geräts; die passende Karte leuchtet auf: „Signatur erkannt“.
  const W = new THREE.Group(); G.add(W);
  const cu = new THREE.MeshStandardMaterial({ color: 0x5e2e0e, metalness: .85, roughness: .42, emissive: 0x0a0402, envMap: env || null, envMapIntensity: .3 });
  for (let k = 0; k < 9; k++) {
    const pts = []; for (let i = 0; i <= 140; i++) { const t = i / 140, z = lerp(-4, -96, t), a = k / 9 * Math.PI * 2 + t * Math.PI * 2 * 6; pts.push(V(Math.cos(a) * 1.22, Math.sin(a) * 1.22, z)); }
    W.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 420, .06, 8, false), cu));
  }
  const li = new THREE.PointLight(C.teal, 2.2, 8, 1.6); li.position.set(0, 0, -44.5); G.add(li);
  // Messbildschirm
  // Ganze Komposition (Bildschirm + Karten) in einer Ebene, damit sie sich sauber verschieben/skalieren lässt:
  // am Desktop so weit nach rechts, dass sie den Text links nicht berührt, am Handy so groß wie die Breite erlaubt.
  const K = new THREE.Group(); K.position.set(0, 0, -47.6); G.add(K);
  const w = 1.95, h = 1.08, O = new THREE.Group(); O.position.set(0, .12, 0); K.add(O);
  let lay = { s: 1, x: 0 }, lastM = -1e9;
  function measure() {
    const Wd = innerWidth, Hd = innerHeight, por = Wd / Hd < .8, f = (por ? .07 : .141) * Hd, hw = 1.9 * f;
    let L = 22, R = Wd - 22;
    const pn = document.querySelector('.rs-panel'), rl = document.querySelector('.reise-rail ol');
    // Desktop mit mittigem Text (Kundenwunsch 10.11.): Gerätekarten links und rechts neben dem Text, Messbildschirm darunter
    if (Wd > 820 && pn && pn.classList.contains('rs-mid')) {
      const r = pn.getBoundingClientRect(), railL = rl && rl.offsetWidth ? rl.getBoundingClientRect().left : Wd - 22;
      const lc0 = r.left / 2 + 10, rc0 = (r.right + railL) / 2, sideW = Math.min(r.left - 30, railL - r.right - 30);
      const cs = clamp(Math.min(sideW * .66, 230) / (.74 * f), .6, 1.9), half = .74 * cs * f * .62;
      const lc = Math.max(lc0, half + 16), rc = Math.min(rc0, railL - half - 14), yA = (Hd * .5 - Hd * .4) / f, yB = (Hd * .5 - Hd * .66) / f;
      const top = r.bottom + 22, bot = Hd - 58, os = clamp(Math.min((bot - top) / (1.75 * f), r.width / (2.15 * f)), .62, 1.9);
      lay = { mid: true, s: 1, x: 0, cs, slots: [[(lc - Wd / 2) / f, yA], [(rc - Wd / 2) / f, yA], [(lc - Wd / 2) / f, yB], [(rc - Wd / 2) / f, yB]], oy: (Hd * .5 - (top + bot) / 2) / f, os };
      return;
    }
    if (Wd > 820) { if (pn) L = pn.getBoundingClientRect().right + 24; if (rl && rl.offsetWidth) R = rl.getBoundingClientRect().left - 24; }
    const sc = clamp((R - L) / 2 / hw, .6, por ? 1.7 : 1.2);
    lay = { s: sc, x: Math.max(0, L - (Wd / 2 - hw * sc)) / f };
  }
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x031022, transparent: true, opacity: .62, depthWrite: false })); O.add(panel);
  const gp = []; for (let i = 0; i <= 10; i++) { const x = -w / 2 + i * w / 10; gp.push(x, -h / 2, .002, x, h / 2, .002); } for (let j = 0; j <= 6; j++) { const y = -h / 2 + j * h / 6; gp.push(-w / 2, y, .002, w / 2, y, .002); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  const grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x1f4f7a, transparent: true, opacity: .55 })); O.add(grid);
  const bez = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([V(-w / 2, -h / 2, .003), V(w / 2, -h / 2, .003), V(w / 2, h / 2, .003), V(-w / 2, h / 2, .003)]), new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: .9 })); O.add(bez);
  const NP = 120, phases = [C.teal, C.volt, C.lav].map(c => { const l = fatLine(new Array(NP * 3).fill(0), c, 1.2, .3); l.position.z = .004; O.add(l); return l; });
  const pa = new Float32Array(NP * 3);
  const NB = 16, bars = []; for (let i = 0; i < NB; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.07, 1), glowMat(i % 4 === 1 ? C.amber : C.cyan, .7)); b.position.set(-w / 2 + .15 + i * (w - .3) / (NB - 1), 0, -.01); O.add(b); bars.push(b); }
  const read = ['230 V', '50,0 Hz', 'THD 2,1 %'].map(t => { const l = label(t, { size: .42 }); O.add(l); return l; });
  { const gap = .08, tot = read.reduce((a, l) => a + l.scale.x, 0) + gap * (read.length - 1); let x = -tot / 2; read.forEach(l => { l.position.set(x + l.scale.x / 2, h / 2 + .13, .01); x += l.scale.x + gap; }); }
  // Geräte und ihre Signaturen
  const gq = (u, sg) => Math.exp(-(u * u) / (2 * sg * sg)), S = Math.sin, P2 = Math.PI * 2;
  const DEV = [
    { n: 'Pumpe', c: C.teal, f: u => .8 * S(u * P2 * 2) + .25 * S(u * P2 * 6), icon: [[0,0],[1,0],[1,0],[1,1],[1,1],[0,1],[0,1],[0,0],[.3,.5],[.7,.5]] },
    { n: 'Server', c: C.volt, f: u => { const ph = (u * 2) % 1; return 1.3 * (gq(ph - .25, .035) - gq(ph - .75, .035)); }, icon: [[0,0],[1,0],[1,0],[1,.4],[1,.4],[0,.4],[0,.4],[0,0],[0,.6],[1,.6],[1,.6],[1,1],[1,1],[0,1],[0,1],[0,.6]] },
    // Licht (Kundenwunsch 19.11.2026, Kurve geprüft): gedimmte Beleuchtung mit Phasenanschnitt – in jeder Halbwelle erst Null, dann setzt der Strom steil ein und folgt dem Sinus
    { n: 'Licht', k: 'Phasenanschnitt', c: C.amber, f: u => { const a = u * P2 * 2, th = a % Math.PI; return th < Math.PI * .42 ? 0 : S(a) * .95; }, icon: [[.5,1],[.2,.6],[.2,.6],[.5,.3],[.5,.3],[.8,.6],[.8,.6],[.5,1],[.4,.2],[.6,.2],[.42,.05],[.58,.05]] },
    // Ladesäule (Kundenwunsch 19.11.2026): Pulsmodulation – Rechteckpulse, deren Breite dem Sinus folgt (Leistungselektronik des Laders)
    { n: 'Ladesäule', k: 'Pulsmodulation', c: C.lav, f: u => { const ref = S(u * P2 * 2), car = Math.abs(2 * ((u * 22) % 1) - 1); return Math.abs(ref) > car ? Math.sign(ref) * .8 : 0; }, icon: [[.3,0],[.3,.6],[.7,0],[.7,.6],[.15,.6],[.85,.6],[.15,.6],[.15,1],[.85,.6],[.85,1],[.15,1],[.85,1]] }
  ];
  const cards = DEV.map(d => holoCard(G, d.n, d.f, d.c, d.icon));
  const slots = [[-1.48, .48], [1.48, .48], [-1.48, -.24], [1.48, -.24]];
  cards.forEach(c => { K.add(c.g); c.g.scale.setScalar(.9); });
  const NT = 440, trace = fatLine(new Array(NT * 3).fill(0), C.cyan, 3, 1); trace.position.z = .012; O.add(trace);
  const traceGlow = fatLine(new Array(NT * 3).fill(0), C.cyan, 9, .2); traceGlow.material.blending = THREE.AdditiveBlending; traceGlow.position.z = .011; O.add(traceGlow);
  const ghost = fatLine(new Array(NT * 3).fill(0), C.cyan, 2, .2); ghost.position.z = .008; O.add(ghost);
  const busy = label('Signatur wird analysiert …', { accent: '#3ee0d2', size: .5 }); busy.position.set(0, -h / 2 - .17, .02); O.add(busy);
  const found = DEV.map(d => { const l = label('Signatur erkannt: ' + d.n + (d.k ? ' · ' + d.k : ''), { accent: '#34e07a', size: .5 }); l.position.set(0, -h / 2 - .17, .02); O.add(l); return l; });
  const tA = new Float32Array(NT * 3); let cur = -1, prev = -1;
  function setTrace(i, line) { const d = DEV[i]; for (let k = 0; k < NT; k++) { const u = k / (NT - 1); tA.set([-w / 2 + .08 + u * (w - .16), d.f(u) * h * .3 - .04, 0], k * 3); } line.geometry.setPositions(tA); }
  // Messbildschirm und Karten liegen wie ein HUD über den Kupferlitzen (keine Litze schneidet durchs Bild)
  K.traverse(o => { if (!o.material || o.isSprite) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.depthTest = false; m.depthWrite = false; }); o.renderOrder = o === panel ? 6 : Math.max(o.renderOrder, 7); });
  const STEP = 3.4;
  return (tau, time, eOn) => {
    hide.forEach(o => { o.visible = false; });
    const on = eOn; W.rotation.z = time * .12; O.visible = on > .01;
    const now = performance.now(); if (now - lastM > 1000) { lastM = now; measure(); } K.position.x = lay.x; K.scale.setScalar(lay.s); O.position.set(0, lay.mid ? lay.oy : .12, 0); O.scale.setScalar(lay.mid ? lay.os : 1);
    [panel.material, grid.material, bez.material].forEach((m, i) => { m.opacity = [.62, .55, .9][i] * on; });
    phases.forEach((l, i) => { for (let k = 0; k < NP; k++) { const u = k / (NP - 1); pa.set([-w / 2 + u * w, .3 * S(u * Math.PI * 4 - time * 2 + i * 2 * Math.PI / 3), 0], k * 3); } l.geometry.setPositions(pa); l.material.opacity = .22 * on; });
    bars.forEach((b, i) => { const hg = .03 + .2 * Math.abs(S(time * 2.1 + i * .9)) * Math.exp(-i * .1); b.scale.y = hg; b.position.y = -h / 2 + hg / 2 + .02; b.material.opacity = .45 * on; });
    read.forEach((l, i) => { l.material.opacity = on * sm(tau, 3.4 + i * .15, 4 + i * .15); });
    // Erkennungs-Zyklus
    const ph = Math.max(0, time) / STEP, idx = Math.floor(ph) % DEV.length, f = ph % 1;
    if (idx !== cur) { prev = cur; cur = idx; setTrace(cur, trace); setTrace(cur, traceGlow); if (prev >= 0) setTrace(prev, ghost); trace.material.color.setHex(DEV[cur].c); traceGlow.material.color.setHex(DEV[cur].c); }
    const cnt = Math.max(1, Math.floor((NT - 1) * sm(f, .02, .4)));
    trace.geometry.instanceCount = cnt; traceGlow.geometry.instanceCount = cnt;
    trace.material.opacity = on * (1 - sm(f, .9, 1)); traceGlow.material.opacity = on * .3 * (1 - sm(f, .9, 1)); ghost.material.opacity = on * .18 * (1 - sm(f, 0, .4));
    busy.material.opacity = on * sm(f, .03, .1) * (1 - sm(f, .33, .39));
    found.forEach((l, i) => { l.material.opacity = i === cur ? on * sm(f, .4, .48) * (1 - sm(f, .93, 1)) : 0; });
    cards.forEach((c, i) => {
      const k = sm(tau, 3.2 + i * .3, 4.1 + i * .3), act = i === cur ? sm(f, .36, .48) * (1 - sm(f, .93, 1)) : 0;
      const sl = lay.mid ? lay.slots[i] : slots[i], cs = lay.mid ? lay.cs : .9;
      c.g.position.set(sl[0], sl[1] + S(time * .8 + i) * .025, .3 - (1 - k) * 2);
      c.g.rotation.y = -Math.sign(sl[0]) * (lay.mid ? .22 : .3); c.g.rotation.x = lay.mid ? sl[1] * .08 : (sl[1] - .12) * .25; c.g.scale.setScalar(cs * (1 + .12 * act));
      c.mats.forEach((m, j) => { m.opacity = c.base[j] * k * on * (.5 + .5 * act); });
    });
    li.intensity = 2.2 * on;
  };
}

/* ---------- 00 Einleitung: in die Pulsader hineingezogen, dann mitten im Strom ---------- */
function stIntro(scene, env) {
  const G = new THREE.Group(); scene.add(G);
  const N = 520, strands = [], cols = [C.teal, C.volt, C.lav];
  for (let i = 0; i < 3; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const pts = new THREE.Points(geo, pointsMat(cols[i], i === 0 ? .16 : .12, i === 0 ? 1 : .8)); G.add(pts); strands.push(pts); }
  const tex = streakTexture(); tex.repeat.set(3, 6);
  const tunMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 90, 40, 1, true), tunMat); tunnel.rotation.x = Math.PI / 2; tunnel.position.set(0, 0, -50); G.add(tunnel);
  const rings = []; for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.3, .03, 8, 64), glowMat(i % 2 ? C.violet : C.teal, 0)); G.add(r); rings.push(r); }
  const SP = 900, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(SP * 3), sSeed = [], cl = new Float32Array(SP * 3), pal = [C.core, C.cyan, C.violet, C.magenta].map(h => new THREE.Color(h));
  for (let i = 0; i < SP; i++) { const a = Math.random() * Math.PI * 2, rr = .2 + Math.random() * 1.1; sSeed.push([Math.cos(a) * rr, Math.sin(a) * rr, Math.random()]); const c = pal[i % 7 === 0 ? 3 : i % 3]; cl.set([c.r, c.g, c.b], i * 3); }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  const sparks = new THREE.Points(sGeo, pointsMat(0xffffff, .05, 0)); sparks.material.vertexColors = true; G.add(sparks);
  // Herzschlag des Stroms: EKG-Linie, die mitten in der Ader immer wieder neu geschrieben wird
  const gq = (u, s) => Math.exp(-(u * u) / (2 * s * s));
  const ecg = []; const NE = 180; for (let i = 0; i < NE; i++) { const u = -12 + 24 * i / (NE - 1); const y = .42 * (-.22 * gq(u + 2.3, .9) + gq(u, .75) - .36 * gq(u - 2.1, .95)) + .07 * gq(u + 7.5, 1.3) + .12 * gq(u - 7.2, 1.7); ecg.push(-1.12 + 2.24 * i / (NE - 1), y - .05, -46); }
  const ecgLine = fatLine(ecg, C.teal, 3.2, 0); G.add(ecgLine); const ecgGlow = fatLine(ecg, C.cyan, 9, 0); ecgGlow.material.blending = THREE.AdditiveBlending; G.add(ecgGlow);
  // Kupferlitzen + Messbildschirm + Gerätekarten (ersetzt die einfache EKG-Linie)
  const extra = [einKombi(G, env, [ecgLine, ecgGlow])];
  const FORK = -6, DIVE = 3.2;
  function sp(i, u, t, time) {
    const z = lerp(26, -40, u), ph = i * 2 * Math.PI / 3;
    const sx = (i - 1) * 1.6, sy = 1.25 * Math.sin(z * .55 + ph - time * 2.2);
    const m1 = sm(t, .05, .4), r = .42 + .12 * Math.sin(time * 2.4 + u * 9);
    const hx = r * Math.cos(z * 1.4 + ph + time * 1.2), hy = r * Math.sin(z * 1.4 + ph + time * 1.2);
    let x = lerp(sx, hx, m1), y = lerp(sy, hy, m1); const m2 = sm(t, .36, .58);
    if (z < FORK) { const d = FORK - z; x += (i - 1) * m2 * .09 * d * d; y += (i === 0 ? 0 : .025 * d * d * m2 * (i === 1 ? 1 : -1)); }
    return [x, y, z];
  }
  return {
    group: G, duration: DIVE, startTau: DIVE + 1.6,
    update(tau, time) {
      const t = clamp(tau / DIVE, 0, 1);
      const sOn = 1 - sm(t, .74, .9);
      for (let i = 0; i < 3; i++) { strands[i].visible = sOn > .01; if (!strands[i].visible) continue; const a = strands[i].geometry.attributes.position.array; for (let j = 0; j < N; j++) { const p = sp(i, j / (N - 1), t, time); a.set(p, j * 3); } strands[i].geometry.attributes.position.needsUpdate = true; strands[i].material.opacity = (i === 0 ? 1 : .8) * sOn; }
      const tin = sm(t, .56, .74); tunMat.opacity = tin; tex.offset.y = -time * .9; tex.offset.x = time * .05; const beat = (time % .9) / .9;
      rings.forEach((r, i) => { const rz = -94 + ((i * 8.7 + time * 9) % 52); r.position.z = rz; r.material.opacity = tin * clamp((-rz - 41) / 6, 0, 1) * (.3 + .55 * Math.exp(-beat * 5)); });
      sparks.material.opacity = tin; for (let i = 0; i < SP; i++) { const s = sSeed[i]; sPos[i * 3] = s[0]; sPos[i * 3 + 1] = s[1]; sPos[i * 3 + 2] = -88 + ((s[2] * 86 + time * 26) % 86); } sGeo.attributes.position.needsUpdate = true;
      // EKG: schreibt sich mit jedem Schlag von links nach rechts
      const eOn = sm(tau, DIVE * .82, DIVE * 1.1), bp = ((time + .2) % 1.05) / 1.05, n = NE - 1;
      const cnt = Math.max(1, Math.floor(n * sm(bp, 0, .62)));
      ecgLine.geometry.instanceCount = cnt; ecgGlow.geometry.instanceCount = cnt;
      const fadeOut = 1 - sm(bp, .8, 1); ecgLine.material.opacity = eOn * fadeOut; ecgGlow.material.opacity = eOn * .22 * fadeOut;
      extra.forEach(f => f(tau, time, eOn, bp));
    },
    cam(tau, time) {
      const t = clamp(tau / DIVE, 0, 1), loop = sm(tau, DIVE, DIVE + 1.5);
      const p = t < .56 ? V(lerp(2.2, .4, sm(t, 0, .56)), lerp(2.4, .6, sm(t, 0, .56)), lerp(16, 2, sm(t, 0, .56))) : V(lerp(.4, 0, sm(t, .56, .7)), lerp(.6, 0, sm(t, .56, .7)), lerp(2, -40, sm(t, .58, 1)));
      p.x += Math.sin(time * .5) * .07 * loop; p.y += Math.cos(time * .4) * .05 * loop;
      return { p, l: t < .56 ? V(0, 0, -8) : V(0, 0, p.z - 10) };
    }
  };
}

/* ---------- 01 Unsichtbar: Industrieanlage bei Nacht ---------- */
function sawRoof(parent, x0, y, z, w, d, n, glassMat) {
  const tw = w / n, h = 1.5;
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(tw, 0); shape.lineTo(0, h); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }); const mat = std(0x101f38, .6, .35);
  const glass = [];
  for (let i = 0; i < n; i++) { const m = mesh(geo, mat, x0 + i * tw, y, z - d / 2, parent, C.ice, .18);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(d * .94, h * .8), glassMat.clone()); g.position.set(x0 + i * tw - .03, y + h * .45, z); g.rotation.y = -Math.PI / 2; parent.add(g); glass.push(g); }
  return glass;
}

/* ---------- 02 Die Quelle ---------- */

/* ---------- 02 Die Quelle (Blender-Modelle: Mast, Kabel, Sensor) ---------- */
// Gemeinsam: der QRS-Sensor (Klappwandler) fliegt heran, klappt zu, Lichtblitz + Druckwelle, LED an, Messkurve erscheint.
function qrsSensor(parent, scale) {
  const root = new THREE.Group(); parent.add(root); root.scale.setScalar(scale);
  const pf = new THREE.Group(), pb = new THREE.Group(); pf.position.set(0, 1.32, 0); pb.position.set(0, 1.32, 0); root.add(pf, pb);
  const st = { root, led: null, glows: [] };
  loadModel('/assets/models/sensor.glb').then(sc => {
    const m = sc.clone(true);
    m.children.slice().forEach(c => { if (c.name === 'Sensor_Vorne') { c.position.set(0, -1.32, 0); pf.add(c); } else if (c.name === 'Sensor_Hinten') { c.position.set(0, -1.32, 0); pb.add(c); } else root.add(c); });
    root.traverse(o => { if (!o.isMesh) return; if (/LED$/.test(o.name)) { o.material = o.material.clone(); st.led = o; } if (/Glow$/.test(o.name)) { o.material = o.material.clone(); st.glows.push(o); } });
  }).catch(() => {});
  st.set = (open, on, time) => { pf.rotation.x = -open * 1.15; pb.rotation.x = open * 1.15; const b = on * (.75 + .25 * Math.sin(time * 6)); if (st.led) st.led.material.emissiveIntensity = .15 + 4.5 * b; st.glows.forEach(g => { g.material.emissiveIntensity = .05 + 2.4 * b; }); };
  return st;
}
function snapFx(parent, color = C.teal) {
  // Lichtblitz + Druckwelle beim Zuschnappen
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xe6fffb, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); parent.add(flash);
  const wave = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 8, 96), glowMat(color, 0)); wave.rotation.x = Math.PI / 2; parent.add(wave);
  const wave2 = new THREE.Mesh(new THREE.TorusGeometry(1, .015, 8, 96), glowMat(0xffffff, 0)); wave2.rotation.x = Math.PI / 2; parent.add(wave2);
  return (p, k, size = 1) => { // k: Zeit seit dem Klick in s
    flash.position.copy(p); wave.position.copy(p); wave2.position.copy(p);
    const f = k > 0 ? Math.exp(-k * 7) : 0; flash.material.opacity = f; flash.scale.setScalar(size * (1.5 + 5 * (1 - f)));
    const w = clamp(k / 1.6, 0, 1); wave.scale.setScalar(size * (.4 + 9 * w)); wave.material.opacity = k > 0 && k < 1.6 ? .9 * (1 - w) : 0;
    const w2 = clamp((k - .15) / 1.9, 0, 1); wave2.scale.setScalar(size * (.4 + 12 * w2)); wave2.material.opacity = k > .15 && k < 2.05 ? .6 * (1 - w2) : 0;
  };
}
function holo(parent, pos, w = 2.4, h = 1.1, scale = 1) {
  // kleines Hologramm mit Messkurve und Werten
  const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(scale); parent.add(g);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x031022, transparent: true, opacity: 0, depthWrite: false })); g.add(bg);
  const fr = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([V(-w / 2, -h / 2, .01), V(w / 2, -h / 2, .01), V(w / 2, h / 2, .01), V(-w / 2, h / 2, .01)]), new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: 0 })); g.add(fr);
  const N = 120, arr = []; for (let i = 0; i < N; i++) { const u = i / (N - 1); arr.push(-w / 2 + .1 + u * (w - .2), .26 * h * Math.sin(u * Math.PI * 6) - .08, .02); }
  const wave = fatLine(arr, C.cyan, 3, 0); g.add(wave);
  const chips = ['230 V', '50,0 Hz', 'Q.R.S AI hört mit'].map((t, i) => { const l = label(t, { size: .45, accent: i === 2 ? '#3ee0d2' : '#5fe8ff' }); g.add(l); return l; });
  { const gap = .06, tot = chips.reduce((a, l) => a + l.scale.x, 0) + gap * 2; let x = -tot / 2; chips.forEach(l => { l.position.set(x + l.scale.x / 2, h / 2 + .16, .02); x += l.scale.x + gap; }); }
  return { g, update(k, time, cam) {
    g.visible = k > .001; if (cam) g.quaternion.copy(cam.quaternion);
    bg.material.opacity = .55 * k; fr.material.opacity = .9 * k; wave.material.opacity = k;
    wave.geometry.instanceCount = Math.max(1, Math.floor((N - 1) * clamp(k * 1.4, 0, 1)));
    const pts = []; for (let i = 0; i < N; i++) { const u = i / (N - 1); pts.push(-w / 2 + .1 + u * (w - .2), .26 * h * Math.sin(u * Math.PI * 6 - time * 4) - .08, .02); } wave.geometry.setPositions(pts);
    chips.forEach((l, i) => { l.material.opacity = clamp(k * 2 - .4 - i * .25, 0, 1); });
  } };
}
function riser(parent, n = 60, color = C.teal) {
  // aufsteigende Messdaten-Punkte
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, pointsMat(color, .09, 0)); parent.add(pts); const seed = Array.from({ length: n }, () => [Math.random(), Math.random() * 2 - 1, Math.random() * 2 - 1]);
  return (p, on, time, spread = .4, height = 3) => { pts.material.opacity = on; for (let i = 0; i < n; i++) { const s = seed[i], u = (s[0] + time * .35) % 1; pos.set([p.x + s[1] * spread * (1 - u * .5) + Math.sin(time * 2 + i) * .05, p.y + .3 + u * height, p.z + s[2] * spread * (1 - u * .5)], i * 3); } geo.attributes.position.needsUpdate = true; };
}
function stars(parent, n = 700, R = 140) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = .08 + Math.pow(Math.random(), .7) * 1.35; pos.set([Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R], i * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.PointsMaterial({ color: 0xcfe0ff, size: .7, map: DOT, transparent: true, opacity: .8, depthWrite: false, fog: false }); const p = new THREE.Points(geo, m); parent.add(p); return p;
}
function catenary(a, b, sag, n = 40) { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; const p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); } return pts; }

/* ----- 02 Die Quelle: Hochspannung bei Nacht → Kamera taucht ins Kabel → Makro: der Sensor klappt um die Leitung ----- */
function stQuelle(scene) {
  const G = new THREE.Group(); scene.add(G);
  const WA = new THREE.Group(), WB = new THREE.Group(); G.add(WA, WB); WB.visible = false;
  // ===== Teil 1: Hochspannung bei Nacht =====
  ground(WA, 320); stars(WA);
  const BETA = .21, PZ = -14, toW = (k, x, y) => V(-k * 40 * Math.sin(BETA) + Math.cos(BETA) * x, y, PZ - k * 40 * Math.cos(BETA) - Math.sin(BETA) * x);
  const KS = [-1, 0, 1, 2, 3], holders = KS.map(k => { const h = new THREE.Group(); h.position.copy(toW(k, 0, 0)); h.rotation.y = BETA; WA.add(h); return h; });
  const ATT = [[-6, 9.15], [-3.6, 9.15], [3.6, 9.15], [6, 9.15], [-4.4, 12.15], [4.4, 12.15], [0, 19.4]];
  const lines = [], pulses = [];
  for (let j = 0; j < ATT.length; j++) for (let i = 0; i < KS.length - 1; i++) {
    const a = toW(KS[i + 1], ATT[j][0], ATT[j][1]), b = toW(KS[i], ATT[j][0], ATT[j][1]); const curve = new THREE.CatmullRomCurve3(catenary(a, b, j === 6 ? 1.2 : 2.4));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, j === 6 ? .03 : .05, 6, false), glowMat(j === 6 ? 0x6f86b5 : C.volt, .4)); WA.add(m); lines.push(m);
    if (j < 6) pulses.push(flow(curve, 4, C.core, .35, WA));
  }
  const EX = 6, EZ = -10.5, downs = [[3.6, 9.15, EX - 1], [6, 9.15, EX], [4.4, 12.15, EX + 1]].map(([x, y, ex]) => { const c = new THREE.CatmullRomCurve3(catenary(toW(0, x, y), V(ex, 6.3, EZ), .6)); WA.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, .045, 6, false), glowMat(C.cyan, .55))); return { c, f: flow(c, 5, C.core, .3, WA) }; });
  const MAIN = new THREE.CatmullRomCurve3([V(EX, .32, EZ + 1.2), V(5.6, .32, -6), V(4.2, .34, -2), V(2.4, .34, 1.4), V(0, .34, 3.6), V(-3, .34, 5), V(-8, .34, 6.2), V(-11.2, .34, 6.5)]);
  const mainFlow = flow(MAIN, 16, C.core, .26, WA);
  loadModel('/assets/models/mast.glb').then(sc => { const tpl = {}; sc.children.forEach(c => { tpl[c.name] = c; }); holders.forEach(h => h.add(tpl.Mast.clone(true))); WA.add(tpl.Anlage.clone(true)); }).catch(() => {});
  // Landschaft (Blender-Modell quelle_land.glb): Umspannwerk, Solarpark, Dorf am Ende des Hauptkabels, Bäume.
  // Dahinter die Energiequelle (kraftwerk.glb): Kühltürme mit Dampf und Kraftwerk mit Schornstein. Es steht weit weg:
  // ohne Nebel, dafür als dunkle Silhouette vor dem Abendhimmel, mit erleuchteten Fenstern und rotem Warnlicht.
  const LAND = { red: [] };
  later(() => loadModel('/assets/models/quelle_land.glb').then(sc => {
    const m = sc.clone(true), seen = new Set(); WA.add(m);
    m.traverse(o => { if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); o.material.color.multiplyScalar(.7); o.material.envMapIntensity = .3; } });
  }).catch(() => {}));
  later(() => loadModel('/assets/models/kraftwerk.glb').then(sc => {
    const m = sc.clone(true); m.scale.setScalar(.6); m.position.set(29.8, 0, -57.8); WA.add(m);
    m.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.fog = false; o.material.envMapIntensity = .12;
      if (/Licht/.test(o.name)) LAND.red.push(o); else if (/Fenster/.test(o.material.name)) o.material.emissiveIntensity = 1.1; else o.material.color.setHex(/Rot/.test(o.material.name) ? 0x3a1a22 : 0x1b2438); });
  }).catch(() => {}));
  // Dampf aus den Kühltürmen: große, weiche Schwaden steigen auf und ziehen mit dem Wind nach rechts
  const steam = [[55, 20.8, -95], [69.4, 20.8, -87.8]].map(([x, y, z]) => { const n = 26, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc9bfd6, size: 10, map: DOT, transparent: true, opacity: .22, depthWrite: false, fog: false })); WA.add(pts);
    const seed = Array.from({ length: n }, () => [Math.random(), Math.random() * 2 - 1, Math.random() * 2 - 1]);
    return t => { for (let i = 0; i < n; i++) { const q = seed[i], u = (q[0] + t * .035) % 1; pos[i * 3] = x + q[1] * 1.6 + u * 11; pos[i * 3 + 1] = y + u * 17; pos[i * 3 + 2] = z + q[2] * 1.6 + u * 2; } g.attributes.position.needsUpdate = true; }; });
  // Abendhimmel: heller Streifen am Horizont (hinter dem Kraftwerk am wärmsten), darüber tiefes Blau
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float h = vD.y; vec3 top = vec3(.02, .04, .1), mid = vec3(.16, .1, .26), hor = vec3(.95, .45, .26); float sun = pow(max(0.0, dot(normalize(vec3(vD.x, 0.0, vD.z)), normalize(vec3(.62, 0.0, -.78)))), 6.0); vec3 hc = mix(vec3(.55, .25, .35), hor, .35 + .65 * sun); vec3 c = mix(hc, mid, smoothstep(-.02, .14, h)); c = mix(c, top, smoothstep(.12, .55, h)); c *= smoothstep(-.12, -.01, h) * .9 + .1; gl_FragColor = vec4(c, 1.0); }' }));
  sky.renderOrder = -10; sky.frustumCulled = false; WA.add(sky);
  [[11.6, 7.1, -19.5], [30.4, 7.1, -19.5], [11.6, 7.1, -34.5]].forEach(p => { const d = glowDot(0xffd9a0, 3.2, .5); d.position.set(...p); WA.add(d); });
  [-36, -30, -24, -18, -12].forEach(x => { const d = glowDot(0xffd9a0, 2.4, .45); d.position.set(x, 4.25, 1.45); WA.add(d); });
  const arcN = 12, arcGeo = new THREE.BufferGeometry(), arcPos = new Float32Array(arcN * 3); arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
  const arc = new THREE.Line(arcGeo, new THREE.LineBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); WA.add(arc);
  const arcL = new THREE.PointLight(0x9fe9ff, 0, 16, 2); WA.add(arcL); let arcK = -1;
  // eine ruhige Seitwärtsfahrt von rechts nach links: am Mast vorbei, sanft hinunter bis neben das Hauptkabel (Blick zum Schluss am Kabel entlang)
  const CP = new THREE.CatmullRomCurve3([V(17, 8.5, 3), V(11.5, 6, 2.6), V(6.2, 3.2, 4.2), V(2.6, 1.45, 5.6)]);
  const CL = new THREE.CatmullRomCurve3([V(8.55, 8.5, -12.89), V(2.22, 4.05, -7.7), V(-2.5, 1.46, -0.42), V(-4.5, 0.7, 5.4)]);
  // ===== Teil 2: Makro am Kabel =====
  ground(WB);
  const Y = 1.2; let copper = null;
  loadModel('/assets/models/kabel.glb').then(sc => { const m = sc.clone(true); m.traverse(o => { if (o.isMesh && /Kupfer$/.test(o.name)) { o.material = o.material.clone(); copper = o; } }); WB.add(m); }).catch(() => {});
  // Hintergrund im Makro (Blender-Modell kabeltrasse.glb): weitere Kabeltrassen im selben Großmaßstab, die drei Phasen haben eigene QRS-Messklemmen
  const TR = { qrs: [], led: [] };
  later(() => loadModel('/assets/models/kabeltrasse.glb').then(sc => {
    const m = sc.clone(true), seen = new Set(); WB.add(m);
    m.traverse(o => { if (!o.isMesh) return;
      if (!seen.has(o.material)) { seen.add(o.material); const ph = /T_(Braun|Schwarz|Grau)/.test(o.material.name); o.material.color.multiplyScalar(ph ? 1 : .7); o.material.envMapIntensity = ph ? .6 : .22; }
      if (/QRS/.test(o.name)) { o.material = o.material.clone(); TR.qrs.push(o); } else if (/LED/.test(o.name)) { o.material = o.material.clone(); TR.led.push(o); } });
  }).catch(() => {}));
  for (let i = 0; i < 8; i++) { const d = glowDot(i % 3 === 1 ? 0xffd9a0 : 0xcfe6ff, 4.5, .22); d.position.set(-13 + i * 6, 6.2, -8.7); WB.add(d); }
  ['L1', 'L2', 'L3'].forEach((t, i) => { const l = label(t, { size: .75, accent: ['#d08a5a', '#8a93a3', '#c9d1dc'][i] }); l.position.set(8.6, 2.35, -5.4 + i * 1.2); l.material.opacity = .9; WB.add(l); });
  const NMD = 140, mdPos = new Float32Array(NMD * 3), mdS = Array.from({ length: NMD }, () => [Math.random() * 16 - 2, Math.random() * 4.5, Math.random() * 9 - 6, .05 + Math.random() * .12]);
  const mdGeo = new THREE.BufferGeometry(); mdGeo.setAttribute('position', new THREE.BufferAttribute(mdPos, 3)); const mdust = new THREE.Points(mdGeo, pointsMat(0xcfe6ff, .05, .45)); WB.add(mdust);
  const RN = 9, rings = Array.from({ length: RN }, () => { const r = new THREE.Mesh(new THREE.TorusGeometry(.8, .022, 8, 80), glowMat(C.teal, 0)); r.rotation.y = Math.PI / 2; WB.add(r); return r; });
  const SX = 3.4, SP = V(SX, Y, 0), sens = qrsSensor(WB, .64), fx = snapFx(WB), hol = holo(WB, V(SX + .9, Y + 2.15, .4), 2.4, 1.1, .85), rise = riser(WB, 70);
  const data = flow(new THREE.CatmullRomCurve3([V(SX, Y + 1.25, 0), V(SX + 3, Y + 1.0, 0), V(SX + 10, Y + .9, 0), V(SX + 26, Y + .9, 0)]), 26, C.cyan, .12, WB);
  const pl = new THREE.PointLight(0xff9a4d, 3, 6, 2); pl.position.set(-1.6, Y + .6, 1.2); WB.add(pl);
  const tl = new THREE.PointLight(C.teal, 0, 7, 2); tl.position.set(SX, Y + 1.4, 1); WB.add(tl);
  const DIVE = 3.6, CLICK = DIVE + 1.9, tmp = new THREE.Vector3(); let camRef = null;
  const out = { warp: 0, veil: 0, fov: 0 };
  return {
    group: G, fx: out,
    update(tau, time) {
      const inB = tau >= DIVE; WA.visible = !inB; WB.visible = inB;
      // Licht-Rausch beim Eintauchen ins Kabel (Streifen + heller Schleier verdecken den Wechsel)
      out.warp = 0; out.fov = 0; out.veil = Math.max(0, 1 - Math.abs(tau - DIVE) / .4) * .5; // sanfte Überblendung von Kabel zu Kabel
      if (!inB) {
        const blink = (time % 1.6) < .5 ? 4 : .25; LAND.red.forEach(o => { o.material.emissiveIntensity = blink; }); steam.forEach(f => f(time));
        pulses.forEach((p, i) => p.update(time + i * .37, .1, 1)); downs.forEach((d, i) => d.f.update(time + i * .5, .22, 1)); mainFlow.update(time, .08, sm(tau, 1, 2));
        lines.forEach((m, i) => { m.material.opacity = .33 + .12 * Math.sin(time * 2 + i); });
        const ak = Math.floor(time / 1.8), af = (time / 1.8) % 1;
        if (ak !== arcK) { arcK = ak; const j = ak % 6, a = toW(0, ATT[j][0], ATT[j][1] + .3), b = toW(0, ATT[j][0] + (ak % 2 ? .6 : -.6), ATT[j][1] + 1.7); for (let i = 0; i < arcN; i++) { const u = i / (arcN - 1); tmp.copy(a).lerp(b, u); if (i && i < arcN - 1) tmp.add(V((Math.random() - .5) * .35, (Math.random() - .5) * .25, (Math.random() - .5) * .35)); arcPos.set([tmp.x, tmp.y, tmp.z], i * 3); } arcGeo.attributes.position.needsUpdate = true; arcL.position.copy(a); }
        const fl = af < .12 ? (Math.random() > .3 ? 1 : .3) * (1 - af / .12) : 0; arc.material.opacity = fl; arcL.intensity = 40 * fl;
        return;
      }
      const tb = tau - DIVE, on = sm(tau, CLICK, CLICK + .15);
      if (copper) copper.material.emissiveIntensity = .12 + .1 * Math.abs(Math.sin(time * Math.PI));
      const tbt = qrsBeat(time); TR.qrs.forEach(o => { o.material.emissiveIntensity = 1 + 2.4 * tbt; }); TR.led.forEach((o, i) => { o.material.emissiveIntensity = Math.sin(time * 3 + i) > 0 ? 2.4 : .7; });
      mdS.forEach(([x, y, z, sp], i) => { mdPos[i * 3] = x + Math.sin(time * .3 + i) * .3; mdPos[i * 3 + 1] = (y + time * sp) % 4.5; mdPos[i * 3 + 2] = z; }); mdGeo.attributes.position.needsUpdate = true;
      rings.forEach((r, i) => { const u = ((time * .09 + i / RN) % 1), x = .4 + u * 14; r.position.set(x, Y, 0); const near = Math.exp(-((x - SX) ** 2) / .12) * on; r.scale.setScalar(1 + u * .25 - near * .15); r.material.opacity = (.55 * Math.sin(Math.PI * u) + 1.2 * near) * sm(tb, .1, .9); r.material.color.setHex(near > .3 ? 0xe6fffb : C.teal); });
      const d = sm(tau, CLICK - 1.6, CLICK - .25), open = 1 - sm(tau, CLICK - .3, CLICK);
      sens.root.position.copy(SP).add(V(0, (1 - d) * 3.2, (1 - d) * 1.4)); sens.root.rotation.z = (1 - d) * .6; sens.root.rotation.x = (1 - d) * -.4; sens.set(open, on, time);
      fx(SP, tau - CLICK, .9); tl.intensity = on * (3 + 1.5 * Math.sin(time * 6)) + (tau > CLICK ? 40 * Math.exp(-(tau - CLICK) * 6) : 0);
      hol.update(sm(tau, CLICK + .3, CLICK + 1.5), time, camRef); rise(V(SX, Y + .9, 0), .8 * sm(tau, CLICK + .2, CLICK + 1), time, .35, 2.2); data.update(time, .1, sm(tau, CLICK + .5, CLICK + 1.5));
    },
    cam(tau, time) {
      if (tau < DIVE) {
        // ruhig am Strom entlang: vom Leiterseil über Mast und Abspannung hinunter zum Hauptkabel
        const u = clamp(tau / DIVE, 0, 1), k = u * u * (3 - 2 * u) * .85 + u * .15;
        return { p: CP.getPoint(k), l: CL.getPoint(k) };
      }
      // am Makro-Kabel entlang weiter bis zum Sensor
      const e = sm(tau - DIVE, 0, 2.5), s = Math.sin(time * .2) * .1;
      return { p: V(lerp(10.5, 5.2, e), lerp(1.8, 2.4, e) + s, lerp(1.15, 4.4, e)), l: V(lerp(6, 2.6, e), lerp(1.3, 1.7, e), 0) };
    },
    setCam(c) { camRef = c; }
  };
}

/* ---------- 01 Unsichtbar: Produktionshalle oben, verborgenes Kabelnetz darunter (Blender-Modelle) ---------- */
// Oben läuft alles, unter dem Hallenboden glüht längst ein Fehler; dann wandert er nach oben: Stillstand.
function stUnsichtbar(scene) {
  const G = new THREE.Group(); scene.add(G);
  const lamps = [], screens = []; let beacon = null;
  const LP = [-12, -6, 0, 6, 12].flatMap(x => [V(x, 6.7, -2.6)]).concat([-12, -6, 0, 6, 12].map(x => V(x, 6.7, 2.6)));
  const cones = LP.map(p => { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .025, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide })); c.position.set(p.x, 3.4, p.z); G.add(c); return c; });
  const pls = [V(-6, 5.5, 0), V(5, 5.5, 0)].map(p => { const l = new THREE.PointLight(0xffe7c2, 30, 20, 1.5); l.position.copy(p); G.add(l); return l; });
  const R = { base: new THREE.Group(), dreh: new THREE.Group(), a1: new THREE.Group(), a2: new THREE.Group(), kopf: new THREE.Group() };
  R.base.position.set(-2.2, 0, -1.6); G.add(R.base); R.base.add(R.dreh); R.dreh.position.y = .37; R.dreh.add(R.a1); R.a1.position.y = .55; R.a1.add(R.a2); R.a2.position.y = 1.6; R.a2.add(R.kopf); R.kopf.position.x = 1.3;
  loadModel('/assets/models/halle.glb').then(sc => {
    const tpl = {}; sc.children.forEach(c => { tpl[c.name] = c; }); const h = tpl.Halle.clone(true); G.add(h);
    h.traverse(o => { if (!o.isMesh) return; if (/Boden$/.test(o.name)) { o.scale.z = 7 / 11; o.position.z = -4; } const m = /Lampe_(\d+)$/.exec(o.name); if (m) { o.material = o.material.clone(); lamps[+m[1]] = o; } if (/Schirm_\d$/.test(o.name)) { o.material = o.material.clone(); screens.push(o); } if (/Warnleuchte$/.test(o.name)) { o.material = o.material.clone(); beacon = o; } });
    R.base.add(tpl.Robot_Basis.clone(true)); R.dreh.add(tpl.Robot_Dreh.clone(true)); R.a1.add(tpl.Robot_Arm1.clone(true)); R.a2.add(tpl.Robot_Arm2.clone(true)); R.kopf.add(tpl.Robot_Kopf.clone(true));
  }).catch(() => {});
  const boxMat = std(0x8a6a45, .8, .05, 0x000000), boxes = Array.from({ length: 14 }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.55, .36, .42), boxMat); b.position.set(-13 + i * 1.9, 1.08, 0); G.add(b); return b; });
  const spot = new THREE.SpotLight(C.alarm, 0, 26, .35, .5, 1.2); spot.position.set(-12.5, 2.6, -6.6); G.add(spot); G.add(spot.target);
  const SN = 40, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(SN * 3); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sparks = new THREE.Points(sGeo, pointsMat(0xffe2a8, .12, 0)); G.add(sparks); const sSeed = Array.from({ length: SN }, () => V(Math.random() - .5, Math.random() * .8 + .2, Math.random() - .2).normalize());
  const lab = label('Stillstand', { accent: '#ff4d5e', size: 1.3 }); lab.position.set(.3, 3.15, 1.25); G.add(lab);
  // Steuereinheit am Roboter (Kundenwunsch 06.11.2026): Schaltschrank mit Bedien-Display und Signalleuchte.
  // Die Störung aus dem Kabel läuft in die Steuerung, das Display meldet einen Fehler, die Ursache bleibt für die Anlage unsichtbar.
  const SE = new THREE.Group(); SE.position.set(.3, 0, 1.25); SE.rotation.y = -.8; G.add(SE);
  const seAdd = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); SE.add(m); return m; };
  seAdd(new THREE.BoxGeometry(1.14, .1, .6), std(0x1a2333, .8, .2), 0, .05, 0);
  seAdd(new THREE.BoxGeometry(1.1, 2.0, .55), std(0x3a4b66, .55, .35, 0x000000), 0, 1.1, 0);
  seAdd(new THREE.BoxGeometry(.012, 1.1, .01), std(0x1b2433, .9, 0), 0, .62, .278);
  seAdd(new THREE.BoxGeometry(1.0, .72, .04), std(0x0b1220, .6, .2), 0, 1.58, .27);
  for (let i = 0; i < 5; i++) seAdd(new THREE.BoxGeometry(.5, .025, .01), std(0x222c3d, .9, 0), 0, .28 + i * .07, .278);
  const seBtn = [0x34e07a, 0xffc24d, 0xff4d5e].map((c, i) => { const b = seAdd(new THREE.CylinderGeometry(.045, .045, .04, 20), std(c, .4, 0, c), -.22 + i * .22, 1.05, .29); b.rotation.x = Math.PI / 2; b.material.emissiveIntensity = .5; return b; });
  seAdd(new THREE.CylinderGeometry(.05, .05, .1, 16), std(0x1b2433, .7, .2), .38, 2.15, 0);
  const seGreen = seAdd(new THREE.CylinderGeometry(.065, .065, .14, 20), std(0x34e07a, .4, 0, 0x34e07a), .38, 2.27, 0);
  const seRed = seAdd(new THREE.CylinderGeometry(.065, .065, .14, 20), std(0xff4d5e, .4, 0, 0xff4d5e), .38, 2.42, 0);
  const seC = document.createElement('canvas'); seC.width = 512; seC.height = 346; const sx = seC.getContext('2d');
  const seTex = new THREE.CanvasTexture(seC); seTex.colorSpace = THREE.SRGBColorSpace; seTex.anisotropy = 4;
  const seScr = seAdd(new THREE.PlaneGeometry(.92, .62), new THREE.MeshBasicMaterial({ map: seTex, toneMapped: false }), 0, 1.58, .292);
  const seLight = new THREE.PointLight(C.ok, 2, 3.5, 2); seLight.position.set(0, 1.6, .9); SE.add(seLight);
  const fitText = (t, maxW, px, wt) => { let f = px; do { sx.font = `${wt} ${f}px "Hanken Grotesk", system-ui, sans-serif`; f -= 2; } while (sx.measureText(t).width > maxW && f > 14); };
  let seKey = '';
  function seDraw(fault, on) {
    const k = (fault ? 'f' : 'n') + (on ? 1 : 0); if (k === seKey) return; seKey = k;
    const W = 512, H = 346; sx.fillStyle = fault ? '#1c0711' : '#061525'; sx.fillRect(0, 0, W, H);
    sx.fillStyle = fault ? '#3d0d1b' : '#0d2340'; sx.fillRect(0, 0, W, 64);
    sx.textBaseline = 'middle'; sx.fillStyle = '#cfe6ff'; fitText(T('Steuerung'), 380, 32, 600); sx.fillText(T('Steuerung'), 24, 33);
    sx.beginPath(); sx.arc(W - 36, 32, 12, 0, 7); sx.fillStyle = fault ? (on ? '#ff4d5e' : '#5a1a24') : '#34e07a'; sx.fill();
    if (!fault) {
      sx.beginPath(); sx.arc(58, 168, 26, 0, 7); sx.fillStyle = '#34e07a'; sx.fill();
      sx.fillStyle = '#34e07a'; fitText(T('In Betrieb'), 380, 58, 700); sx.fillText(T('In Betrieb'), 104, 170);
      sx.fillStyle = 'rgba(62,224,210,.55)'; for (let i = 0; i < 14; i++) { const h = 18 + 30 * Math.abs(Math.sin(i * 1.7)); sx.fillRect(28 + i * 33, 300 - h, 18, h); }
    } else {
      sx.strokeStyle = on ? '#ff4d5e' : '#a8303f'; sx.lineWidth = 9; sx.lineJoin = 'round';
      sx.beginPath(); sx.moveTo(70, 118); sx.lineTo(118, 202); sx.lineTo(22, 202); sx.closePath(); sx.stroke();
      sx.fillStyle = sx.strokeStyle; sx.fillRect(66, 140, 8, 34); sx.fillRect(66, 182, 8, 9);
      const F = T('Fehler').toUpperCase(); sx.fillStyle = on ? '#ff6b78' : '#ff4d5e'; fitText(F, 350, 72, 800); sx.fillText(F, 144, 160);
      // Kundenwunsch 19.11.2026: statt „Ursache unbekannt“ zeigt die Steuerung die Ursache samt Korrelation
      const U1 = T('Ursache: THDu > 8 %'), U2 = T('Korrelation: Lastenaufzug');
      sx.fillStyle = '#ffd2d7'; fitText(U1, 456, 34, 600); sx.fillText(U1, 28, 252); fitText(U2, 456, 30, 500); sx.fillStyle = '#ffb3bc'; sx.fillText(U2, 28, 298);
      if (on) { sx.strokeStyle = '#ff4d5e'; sx.lineWidth = 10; sx.strokeRect(5, 5, W - 10, H - 10); }
    }
    seTex.needsUpdate = true;
  }
  seDraw(false, false);
  { const c = new THREE.CatmullRomCurve3([V(.05, .04, .95), V(-.6, .04, .1), V(-1.3, .04, -.9), V(-1.8, .05, -1.6)]); G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, .035, 6, false), std(0x10151f, .7, .1))); }
  // ===== der unsichtbare Teil: Kabelnetz unter dem Hallenboden (aus Motiv C) =====
  const cableMats = [];
  loadModel('/assets/models/untergrund.glb').then(sc => { const m = sc.clone(true); m.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); if (/^Platte_/.test(o.name)) { o.material.transparent = true; o.material.opacity = .32; o.material.depthWrite = false; o.renderOrder = 2; } if (/^Erde_/.test(o.name)) { o.material.transparent = true; o.material.opacity = .1; o.material.color.multiplyScalar(.5); o.material.depthWrite = false; o.renderOrder = 2; } if (/^Netz_(Kabel|Abgang|Haupt)/.test(o.name)) cableMats.push(o.material); if (/Kanal$/.test(o.name)) { o.material.transparent = true; o.material.opacity = .18; o.material.depthWrite = false; } }); G.add(m); }).catch(() => {});
  const ugBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(34, 4.75, 11.6)), new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: .35 })); ugBox.position.set(0, -2.37, -2.8); G.add(ugBox);
  const ugL = new THREE.PointLight(C.teal, 6, 14, 1.4); ugL.position.set(-2, -2.2, 1.5); G.add(ugL);
  const cutLine = new THREE.Mesh(new THREE.PlaneGeometry(34, .05), glowMat(C.cyan, .9)); cutLine.position.set(0, 0, 3.02); G.add(cutLine);
  const ugFlows = [[-1.25, -1.3], [-1.25, -1.05], [-1.3, -.8], [-1.5, -1.2], [-1.5, -.7]].map(([y, z], i) => flow(new THREE.CatmullRomCurve3([V(-17, y, z), V(0, y, z), V(17, y, z)]), 9, i % 2 ? C.volt : C.teal, .2, G));
  const FX = V(-1, -1.3, -1.05), hot = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: C.alarm, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); hot.position.copy(FX); G.add(hot);
  const hotL = new THREE.PointLight(C.alarm, 0, 7, 1.5); hotL.position.set(-1, -1, .2); G.add(hotL);
  const UN = 50, uGeo = new THREE.BufferGeometry(), uPos = new Float32Array(UN * 3); uGeo.setAttribute('position', new THREE.BufferAttribute(uPos, 3));
  const uSparks = new THREE.Points(uGeo, pointsMat(0xffe2a8, .09, 0)); G.add(uSparks); const uSeed = Array.from({ length: UN }, () => V(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize());
  const climb = new THREE.CatmullRomCurve3([V(-1, -1.3, -1.05), V(-.45, -1.25, .05), V(.05, -.95, .95), V(.2, -.15, 1.35), V(.25, .42, 1.55)]); // von der Fehlerstelle hinauf in die Steuereinheit
  const runner = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xff7a59, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); runner.scale.setScalar(1.2); G.add(runner);
  const labU = label('Unsichtbar: Fehler im Kabel', { accent: '#ff4d5e', size: .75 }); labU.position.set(-.6, -2.5, -.6); G.add(labU);
  const labU2 = label('Isolationsfehler, möglicher Tierverbiss', { accent: '#ff7a59', size: .6 }); labU2.position.set(-.6, -2.86, -.6); G.add(labU2);
  const labH = label('Oben läuft noch alles', { accent: '#34e07a', size: .9 }); labH.position.set(4, 4.2, 0); G.add(labH);
  const FAULT = 5.4; let pos = 0, speed = 1, pose = 0; const out = { warp: 0, veil: 0, fov: 0, dim: 0 };
  return {
    group: G, fx: out,
    update(tau, time, dt = .016) {
      const run = 1 - sm(tau, FAULT, FAULT + .5); speed = run; pos += dt * .9 * speed;
      boxes.forEach((b, i) => { b.position.x = -13 + ((i * 1.9 + pos) % 26.6); });
      pose += dt * run; const ph = (pose / 3.2) % 1, over = Math.sin(ph * Math.PI * 2) * .5 + .5;
      R.dreh.rotation.y = -Math.PI / 2 + (1 - over) * 1.2; R.a1.rotation.z = -.3 - over * .12; R.a2.rotation.z = -.55 - over * .2; R.kopf.rotation.z = -R.a1.rotation.z - R.a2.rotation.z;
      // Lampen: Flackern, dann eine nach der anderen aus (hinten zuerst)
      const order = [4, 9, 3, 8, 2, 7, 1, 6, 0, 5];
      let litSum = 0;
      LP.forEach((p, i) => { const k = order.indexOf(i), off = sm(tau, FAULT + .3 + k * .16, FAULT + .4 + k * .16); const fl = tau > FAULT - .5 && tau < FAULT + .3 + k * .16 ? (Math.random() < .25 ? .25 : 1) : 1; const v = (1 - off) * fl; litSum += v; if (lamps[i]) lamps[i].material.emissiveIntensity = 6 * v; cones[i].material.opacity = .025 * v; });
      pls.forEach(l => { l.intensity = 30 * (litSum / 10); });
      out.dim = 1 - litSum / 10;
      const alarm = sm(tau, FAULT + 1.1, FAULT + 1.5);
      screens.forEach(s => { s.material.emissive.setHex(tau > FAULT + .2 ? C.alarm : C.ok); s.material.emissiveIntensity = tau > FAULT + .2 ? 1.2 + .8 * Math.sin(time * 6) : 1.6; });
      if (beacon) beacon.material.emissiveIntensity = alarm * (1.5 + 1.5 * Math.sin(time * 9));
      spot.intensity = 600 * alarm; const a = time * 3.2; spot.target.position.set(-12.5 + Math.cos(a) * 10, 0, -6.6 + Math.sin(a) * 10);
      const sp = tau > FAULT - .1 && tau < FAULT + .9; sparks.material.opacity = sp ? (Math.random() > .3 ? 1 : .4) : 0;
      if (sp) { const u = ((tau - FAULT + .1) * 2.2) % 1; for (let i = 0; i < SN; i++) { const d = sSeed[i]; sPos.set([-12.5 + d.x * u * 1.6, 1.8 + d.y * u * 1.4 - u * u * 1.2, -6.35 + d.z * u * 1.2], i * 3); } sGeo.attributes.position.needsUpdate = true; }
      lab.material.opacity = sm(tau, FAULT + 1.6, FAULT + 2.2);
      const seF = tau > FAULT + .05, seOn = seF && Math.floor(time * 2.6) % 2 === 0; seDraw(seF, seOn);
      seGreen.material.emissiveIntensity = seF ? .08 : 1.6; seRed.material.emissiveIntensity = seF ? (seOn ? 3.2 : .35) : .08;
      seBtn[2].material.emissiveIntensity = seF ? (seOn ? 2 : .4) : .5; seLight.color.setHex(seF ? C.alarm : C.ok); seLight.intensity = seF ? (seOn ? 6 : 2.5) : 2;
      // unter der Erde: der Fehler glüht schon lange, oben merkt es niemand
      ugFlows.forEach((f, i) => f.update(time + i * .3, .05, 1 - .7 * sm(tau, FAULT, FAULT + .6)));
      cableMats.forEach((m, i) => { m.emissiveIntensity = 1.3 * (.85 + .15 * Math.sin(time * 3 + i)); });
      const g = sm(tau, 2.2, 4.2), pulse = .6 + .4 * Math.sin(time * 9), flick = Math.random() > .25 ? 1 : .35;
      hot.material.opacity = g * pulse * flick; hot.scale.setScalar(.8 + g * 1.6 * pulse); hotL.intensity = 24 * g * pulse * flick;
      const sOn = g > .3; uSparks.material.opacity = sOn ? flick : 0;
      if (sOn) { const u = (time * 2.6) % 1; for (let i = 0; i < UN; i++) { const d = uSeed[i]; uPos.set([FX.x + d.x * u * .9, FX.y + d.y * u * .6, FX.z + d.z * u * .9], i * 3); } uGeo.attributes.position.needsUpdate = true; }
      const cl = sm(tau, FAULT - .9, FAULT); runner.material.opacity = cl > 0 && cl < 1 ? 1 : 0; runner.position.copy(climb.getPointAt(Math.min(.999, cl)));
      labU.material.opacity = sm(tau, 2.9, 3.5); labU2.material.opacity = sm(tau, 3.3, 3.9); labH.material.opacity = sm(tau, 3.2, 3.8) * (1 - sm(tau, FAULT - .3, FAULT));
    },
    cam(tau, time) {
      // vor der Schnittkante: oben die Halle, unten das verborgene Kabelnetz; erst runter zum Fehler, dann wieder hoch zum Stillstand
      const d = sm(tau, 1.8, 4), u = sm(tau, FAULT - .8, FAULT + 1.4), s = Math.sin(time * .13) * .25;
      return { p: V(lerp(lerp(-6.4, -3.6, d), -6, u) + s, lerp(lerp(1.0, .35, d), 1.4, u), lerp(lerp(7.4, 6.4, d), 7.2, u)), l: V(lerp(lerp(-.6, -1, d), -.5, u), lerp(lerp(-.4, -1.4, d), .2, u), lerp(lerp(-1.5, -1, d), -1.6, u)) };
    }
  };
}



/* ---------- 03 Das Nervensystem: ein Netz aus echten Nervenzellen ---------- */
// große Zelle = Hauptverteilung, vier mittlere = Unterverteilungen, zwölf kleine = Stromkreise & Geräte.
// Jede Zelle: durchscheinender Zellkörper mit Kern, sich verjüngende Dendriten mit Dornen, Synapsen-Knöpfchen (= Messpunkte),
// Axon mit Myelinscheiden. Lichtimpulse laufen von den Messpunkten zur Zelle und über das Axon zur nächsten Zelle.
function mkRng(seed) { let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const ru = () => { const z = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - z * z); return V(r * Math.cos(a), z, r * Math.sin(a)); }; return { R, ru }; }
// Impulse: helle Bänder, die über die Zelle laufen – in den Dendriten zum Zellkörper hin (dir = 1), im Axon vom Zellkörper weg (dir = -1)
const NEU_U = `uniform float uTime, uSpeed, uGrow, uOp; uniform vec3 uPulse;
  float neuBand(float ph, float dir, float d) { float x = fract(ph + dir * uTime * uSpeed + d * 1.7); return abs(dir) * smoothstep(0., .02, x) * (1. - smoothstep(.02, .1, x)); }`;
const NEU_END = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`;
const NEU_SH = {
  // Membran: durchscheinend, die Ränder leuchten wie bei einer Zellhülle unter dem Mikroskop
  tube: [`attribute float aD; attribute float aPh; attribute float aDir; attribute vec3 aC; varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vD; varying float vPh; varying float vDir;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vC = aC; vD = aD; vPh = aPh; vDir = aDir; gl_Position = projectionMatrix * mv; }`,
  `${NEU_U} varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vD; varying float vPh; varying float vDir;
    void main() { if (vD > uGrow) discard; float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.6); float b = neuBand(vPh, vDir, vD);
      vec3 c = vC * (.22 + 1.05 * f) + uPulse * b * 1.15; float a = clamp(.12 + .88 * f + b * .8, 0., 1.) * uOp; gl_FragColor = vec4(c, a);${NEU_END}`],
  line: [`attribute float aD; attribute float aPh; attribute float aDir; attribute vec3 aC; varying vec3 vC; varying float vD; varying float vPh; varying float vDir;
    void main() { vC = aC; vD = aD; vPh = aPh; vDir = aDir; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  `${NEU_U} varying vec3 vC; varying float vD; varying float vPh; varying float vDir;
    void main() { if (vD > uGrow) discard; float b = neuBand(vPh, vDir, vD); gl_FragColor = vec4(vC + uPulse * b, uOp * (.6 + .4 * b));${NEU_END}`],
  // Punkte: Dornen an den Dendriten und Synapsen-Knöpfchen (= Messpunkte), die aufblitzen, wenn ein Impuls vorbeiläuft
  dot: [`attribute float aD; attribute float aS; attribute float aPh; attribute float aDir; attribute vec3 aC; uniform float uTime, uSpeed, uGrow, uScale; varying vec3 vC; varying float vA; varying float vF;
    void main() { float on = smoothstep(aD, aD + .05, uGrow); float x = fract(aPh + aDir * uTime * uSpeed + aD * 1.7); float fl = abs(aDir) * smoothstep(0., .02, x) * (1. - smoothstep(.02, .16, x));
      vC = aC; vA = on; vF = fl; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = aS * (1. + 1.4 * fl) * on * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
  `uniform float uOp; varying vec3 vC; varying float vA; varying float vF;
    void main() { float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .22, d) * .55 + smoothstep(.2, .0, d); gl_FragColor = vec4(mix(vC, vec3(1.), smoothstep(.18, .0, d) * .55 + vF * .45), clamp(a, 0., 1.) * vA * uOp * (.7 + .3 * vF));${NEU_END}`]
};
function neuMat(kind, U, op) {
  const uniforms = { uTime: U.uTime, uSpeed: U.uSpeed, uGrow: U.uGrow, uPulse: U.uPulse, uScale: U.uScale, uOp: { value: op } };
  return new THREE.ShaderMaterial({ uniforms, vertexShader: NEU_SH[kind][0], fragmentShader: NEU_SH[kind][1], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
}
// sammelt alle Röhren, Linien und Punkte einer Zellgruppe und baut daraus je ein einziges Objekt (schnell auf dem Handy)
function neuBuilder() {
  const T = { p: [], n: [], d: [], ph: [], dir: [], c: [], i: [] }, L = { p: [], d: [], ph: [], dir: [], c: [] }, P = { p: [], d: [], s: [], ph: [], dir: [], c: [] }, tc = new THREE.Color();
  const pushT = (x, y, z, nx, ny, nz, d, ph, dir, c) => { T.p.push(x, y, z); T.n.push(nx, ny, nz); T.d.push(d); T.ph.push(ph); T.dir.push(dir); T.c.push(c.r, c.g, c.b); };
  return {
    // Röhre, die sich von r0 auf r1 verjüngt
    tube(pts, r0, r1, d0, d1, ph, dir, c0, c1, rad = 8, seg = 8) {
      const cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.TubeGeometry(cu, seg, 1, rad, false), pa = g.attributes.position, na = g.attributes.normal, base = T.p.length / 3;
      for (let i = 0; i <= seg; i++) { const u = i / seg, P0 = cu.getPointAt(u), r = lerp(r0, r1, u), d = lerp(d0, d1, u); tc.copy(c0).lerp(c1, u);
        for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; pushT(P0.x + (pa.getX(k) - P0.x) * r, P0.y + (pa.getY(k) - P0.y) * r, P0.z + (pa.getZ(k) - P0.z) * r, na.getX(k), na.getY(k), na.getZ(k), d, ph, dir, tc); } }
      const ix = g.index.array; for (let k = 0; k < ix.length; k++) T.i.push(ix[k] + base); g.dispose(); return cu;
    },
    geo(g, d, ph, dir, c) { const pa = g.attributes.position, na = g.attributes.normal, base = T.p.length / 3; for (let k = 0; k < pa.count; k++) pushT(pa.getX(k), pa.getY(k), pa.getZ(k), na.getX(k), na.getY(k), na.getZ(k), d, ph, dir, c); const ix = g.index.array; for (let k = 0; k < ix.length; k++) T.i.push(ix[k] + base); g.dispose(); },
    line(pts, d0, d1, ph, dir, c0, c1, n = 6) {
      const cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); let a = cu.getPoint(0);
      for (let i = 1; i <= n; i++) { const b = cu.getPoint(i / n), u0 = (i - 1) / n, u1 = i / n; L.p.push(a.x, a.y, a.z, b.x, b.y, b.z); L.d.push(lerp(d0, d1, u0), lerp(d0, d1, u1)); L.ph.push(ph, ph); L.dir.push(dir, dir); tc.copy(c0).lerp(c1, u0); L.c.push(tc.r, tc.g, tc.b); tc.copy(c0).lerp(c1, u1); L.c.push(tc.r, tc.g, tc.b); a = b; }
      return cu;
    },
    dot(p, d, s, ph, dir, c) { P.p.push(p.x, p.y, p.z); P.d.push(d); P.s.push(s); P.ph.push(ph); P.dir.push(dir); P.c.push(c.r, c.g, c.b); },
    build(parent, U, op) {
      const A = (g, n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)), out = {};
      if (T.p.length) { const g = new THREE.BufferGeometry(); A(g, 'position', T.p, 3); A(g, 'normal', T.n, 3); A(g, 'aD', T.d, 1); A(g, 'aPh', T.ph, 1); A(g, 'aDir', T.dir, 1); A(g, 'aC', T.c, 3); g.setIndex(T.i); out.tube = new THREE.Mesh(g, neuMat('tube', U, op.t)); parent.add(out.tube); }
      if (L.p.length) { const g = new THREE.BufferGeometry(); A(g, 'position', L.p, 3); A(g, 'aD', L.d, 1); A(g, 'aPh', L.ph, 1); A(g, 'aDir', L.dir, 1); A(g, 'aC', L.c, 3); out.line = new THREE.LineSegments(g, neuMat('line', U, op.l)); parent.add(out.line); }
      if (P.p.length) { const g = new THREE.BufferGeometry(); A(g, 'position', P.p, 3); A(g, 'aD', P.d, 1); A(g, 'aS', P.s, 1); A(g, 'aPh', P.ph, 1); A(g, 'aDir', P.dir, 1); A(g, 'aC', P.c, 3); out.dot = new THREE.Points(g, neuMat('dot', U, op.p)); parent.add(out.dot); }
      return out;
    }
  };
}
// Zellkörper: weiche, leicht unregelmäßige Kugel
function somaGeo(S, rs, seed) {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const n = 1 + .07 * Math.sin(4.1 * x + seed) * Math.sin(3.6 * z + seed * 2) * Math.cos(3 * y + seed);
    p.setXYZ(k, S.x + x * rs * n, S.y + y * rs * n, S.z + z * rs * n);
  }
  g.computeVertexNormals(); return g;
}
const NEU_PAL = [0xb9a8ff, 0x7fb6ff, 0x5fe8ff, 0x3ee0d2].map(h => new THREE.Color(h));
const neuCol = f => { const x = clamp(f, 0, .999) * (NEU_PAL.length - 1), i = Math.floor(x); return NEU_PAL[i].clone().lerp(NEU_PAL[i + 1], x - i); };
const NEU_PINK = [0xffc3dd, 0xff9cc9, 0xffe6f1, 0xff7fb8].map(h => new THREE.Color(h)), NEU_MY = new THREE.Color(0xd9ccff), NEU_SPINE = new THREE.Color(0xa99bff);
// Dornen entlang eines Dendriten
function neuSpines(B, R, ru, cu, n, r, d0, d1, ph) { for (let k = 0; k < n; k++) { const u = R(); B.dot(cu.getPoint(u).addScaledVector(ru(), r + .04 + R() * .05), lerp(d0, d1, u), .04 + R() * .03, ph, 1, NEU_SPINE); } }
// Axon mit Myelinscheiden (Perlen) und Ranvier-Schnürringen dazwischen; der Impuls springt von Ring zu Ring
function neuAxon(B, pts, r, d0, dLen, ph, nBeads) {
  const cu = B.tube(pts, r, r * .75, d0, d0 + dLen, ph, -1, NEU_PAL[2], NEU_PAL[3], 8, Math.max(12, nBeads * 6)), L = cu.getLength(), up = V(0, 1, 0), q = new THREE.Quaternion();
  for (let b = 0; b < nBeads; b++) {
    const u0 = .08 + .84 * b / nBeads, u1 = .08 + .84 * (b + 1) / nBeads, um = (u0 + u1) / 2, len = (u1 - u0) * L * .78;
    const g = new THREE.CapsuleGeometry(r * 2.3, Math.max(.05, len - r * 4.6), 4, 12); q.setFromUnitVectors(up, cu.getTangentAt(um)); g.applyQuaternion(q); const c = cu.getPointAt(um); g.translate(c.x, c.y, c.z);
    B.geo(g, d0 + dLen * um, ph, 0, NEU_MY);
    B.dot(cu.getPointAt(u1), d0 + dLen * u1, .2, ph, -1, NEU_PAL[2]);
  }
  return cu;
}

function neuCell(B, rnd, o) {
  const { R, ru } = rnd, S = o.S, rs = o.rs;
  B.geo(somaGeo(S, rs, R() * 6), 0, .5, 0, new THREE.Color(o.somaC || 0xc9a6ff));
  const ax = o.target ? o.target.clone().sub(S).normalize() : V(0, -1, 0);
  const dend = (p, dir, len, r, lv, d0, ph) => { const q = p.clone().addScaledVector(dir, len), pts = [p, p.clone().lerp(q, .33).add(ru().multiplyScalar(len * .09)), p.clone().lerp(q, .66).add(ru().multiplyScalar(len * .09)), q], u0 = d0 / o.dMax, u1 = (d0 + len) / o.dMax;
    const cu = lv <= o.tubeLv ? B.tube(pts, r, r * .7, u0, u1, ph, 1, neuCol(u0), neuCol(u1), 8, 6) : B.line(pts, u0, u1, ph, 1, neuCol(u0), neuCol(u1), 4); if (lv <= o.tubeLv) neuSpines(B, R, ru, cu, Math.round(len * 3), r * .7, u0, u1, ph);
    if (lv === o.depth) { B.dot(q, u1, o.bs, ph, 1, NEU_PINK[Math.floor(R() * 4)]); return q; }
    const kids = R() < .6 ? 2 : 3; for (let k = 0; k < kids; k++) dend(q, dir.clone().add(ru().multiplyScalar(.75)).normalize(), len * (.7 + R() * .2), r * .7, lv + 1, d0 + len, ph); return q; };
  for (let k = 0; k < o.nd; k++) { const dir = ru(); if (dir.dot(ax) > .2) dir.addScaledVector(ax, -1.3).normalize(); dend(S.clone().addScaledVector(dir, rs * .8), dir, o.len * (.85 + R() * .3), o.r0, 0, 0, R()); }
  if (!o.target) return;
  const a0 = S.clone().addScaledVector(ax, rs * .9), T0 = o.target, D = a0.distanceTo(T0), mid = a0.clone().lerp(T0, .5).add(V(0, D * .12, 0)).add(ru().multiplyScalar(D * .08)), ph = R();
  const pts = [a0, a0.clone().lerp(mid, .5).add(ru().multiplyScalar(D * .04)), mid, mid.clone().lerp(T0, .5).add(ru().multiplyScalar(D * .04)), T0], dLen = D / 9;
  if (o.myelin) neuAxon(B, pts, o.ar, 0, dLen, ph, Math.max(3, Math.round(D / 1.4))); else B.tube(pts, o.ar, o.ar * .7, 0, dLen, ph, -1, NEU_PAL[1], NEU_PAL[3], 6, 18);
  for (let t = 0; t < 4; t++) { const tq = T0.clone().add(ru().multiplyScalar(.45 + R() * .35)); B.line([T0, T0.clone().lerp(tq, .5).add(ru().multiplyScalar(.06)), tq], dLen, dLen + .03, ph, -1, NEU_PAL[3], NEU_PAL[3], 3); B.dot(tq, dLen + .03, .24, ph, -1, NEU_PINK[t]); }
}
function neuNet(B, rnd) {
  const { R, ru } = rnd, H = V(0, 5.6, 0), somas = [{ S: H, rs: .95 }], HUB = V(0, .32, 0);
  neuCell(B, rnd, { S: H, rs: .95, nd: 9, len: 2, r0: .17, depth: 4, tubeLv: 1, dMax: 7, bs: .22, target: HUB, ar: .09, myelin: true });
  const mids = [];
  for (let k = 0; k < 4; k++) {
    const az = k * Math.PI / 2 + .4, M = V(Math.cos(az) * 5.2, 4.2 + (k % 2) * 2.2, Math.sin(az) * 5.2); mids.push({ M, az }); somas.push({ S: M, rs: .62 });
    const tgt = H.clone().add(M.clone().sub(H).normalize().multiplyScalar(2.3)).add(ru().multiplyScalar(.4));
    neuCell(B, rnd, { S: M, rs: .62, nd: 7, len: 1.5, r0: .12, depth: 3, tubeLv: 1, dMax: 5, bs: .2, target: tgt, ar: .06, myelin: true });
  }
  const smalls = [];
  mids.forEach(({ M, az }) => { for (let j = 0; j < 3; j++) {
    const a = az + (j - 1) * .45, Sm = V(Math.cos(a) * (8.4 + R() * 1.2), clamp(M.y + (R() - .5) * 4.4, 2.4, 9), Math.sin(a) * (8.4 + R() * 1.2)); smalls.push(Sm); somas.push({ S: Sm, rs: .4 });
    neuCell(B, rnd, { S: Sm, rs: .4, nd: 6, len: 1.15, r0: .08, depth: 2, tubeLv: 0, dMax: 3.2, bs: .2, target: M.clone().add(Sm.clone().sub(M).normalize().multiplyScalar(1.6)).add(ru().multiplyScalar(.3)), ar: .045, myelin: false });
  } });
  return { somas, tags: [['Hauptverteilung', H.clone().add(V(0, 2, 0)), .02], ['Unterverteilungen', mids[0].M.clone().add(V(0, 1.6, 0)), .2], ['Stromkreise & Geräte', smalls[1].clone().add(V(0, 1.4, 0)), .4]], hub: HUB };
}

function stNerven(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G); const T = new THREE.Group(); G.add(T);
  const U = { uTime: { value: 0 }, uSpeed: { value: .32 }, uGrow: { value: 0 }, uPulse: { value: new THREE.Color(0xeafffb) }, uScale: { value: 900 } };
  const B = neuBuilder(), N = neuNet(B, mkRng(23)); B.build(T, U, { t: 1, l: .45, p: .75 });
  // Zellkern und Kernkörperchen in jedem Zellkörper; sie leuchten kurz auf, wenn die Zelle „feuert“
  const nuc = N.somas.map((s, i) => { const n = new THREE.Mesh(new THREE.SphereGeometry(s.rs * .42, 24, 16), glowMat(0xff9cc9, .3)), o = new THREE.Mesh(new THREE.SphereGeometry(s.rs * .12, 12, 8), glowMat(0xffffff, .9)); n.position.copy(s.S).add(V(0, -.05 * s.rs, 0)); o.position.copy(n.position).add(V(s.rs * .1, s.rs * .08, s.rs * .05)); T.add(n); T.add(o); return { n, o, ph: i * .37 }; });
  // Knoten am Boden, in den das Axon führt (Hauptverteilung), mit ruhigem Ring
  const core = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), glowMat(C.cyan, .9)); core.position.copy(N.hub); T.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, .05, 8, 64), glowMat(C.teal, .8)); ring.rotation.x = Math.PI / 2; ring.position.y = .05; T.add(ring);
  const glowTex = canvasTex(256, 256, x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(150,140,255,.6)'); g.addColorStop(.5, 'rgba(120,120,255,.18)'); g.addColorStop(1, 'rgba(120,120,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.y = .03; T.add(pool);
  // Beschriftungen gut lesbar groß; liegt eine gerade hinter dem Text, wird sie ausgeblendet
  const tags = N.tags.map(([t, p, at]) => { const l = label(t, { size: 1.9 }); l.position.copy(p); T.add(l); return [l, at, l.scale.clone(), { vis: 1 }]; });
  // Die echte Anlage unter dem Netz (Blender-Modell verteilung.glb): Hauptverteilung in der Mitte, vier Unterverteilungen,
  // zwölf Stromkreise mit Geräten; Pulse laufen durch die Kabelkanäle wie Reize durch die Nervenbahnen
  const AN = { qrs: [], led: [], rad: [], st: [] }, NAZ = [0, 1, 2, 3].map(k => k * Math.PI / 2 + .4), PR = (r, a, y = .1) => V(r * Math.cos(a), y, r * Math.sin(a));
  const chan = []; NAZ.forEach((az, k) => { chan.push(flow(new THREE.CatmullRomCurve3([PR(2.95, az), PR(4.75, az)]), 3, C.cyan, .22, T)); for (let j = 0; j < 3; j++) chan.push(flow(new THREE.CatmullRomCurve3([PR(5.95, az), PR(8.35, az + (j - 1) * .45)]), 3, C.lav, .2, T)); });
  // gläsernes Gebäude (Blender-Modell glashaus.glb): drei Geschosse mit rundem Atrium, durch das das Netz wächst
  // Es erscheint erst, wenn die Kamera aus dem Netz herausgefahren ist, damit am Anfang nichts vor dem Text liegt.
  const GH = { scr: [], mats: [], m: null };
  later(() => loadModel('/assets/models/glashaus.glb').then(sc => {
    const m = sc.clone(true), seen = new Set(); T.add(m); GH.m = m; m.visible = false;
    m.traverse(o => { if (!o.isMesh) return; const n = o.material.name || '';
      if (/Schirm_/.test(o.name)) { o.material = o.material.clone(); GH.scr.push(o); }
      if (seen.has(o.material)) { if (/G_Glas|G_Fassade/.test(n)) o.renderOrder = 2; return; } seen.add(o.material);
      const glass = n === 'G_Glas' || n === 'G_Fassade', base = n === 'G_Glas' ? .13 : n === 'G_Fassade' ? .045 : 1;
      if (glass) { Object.assign(o.material, { depthWrite: false, side: THREE.DoubleSide }); o.renderOrder = 2; } else { o.material.color.multiplyScalar(.75); o.material.envMapIntensity = .3; }
      o.material.transparent = true; o.material.opacity = 0; GH.mats.push([o.material, base]); });
  }).catch(() => {}));
  // Reize sichtbar: feuert eine kleine Zelle, läuft ein Lichtfaden zu ihrem Gerät darunter und das Gerät leuchtet auf
  const reiz = N.somas.slice(5).map((so, q) => { const k = Math.floor(q / 3), j = q % 3, a = NAZ[k] + (j - 1) * .45, D = V(Math.cos(a) * 9.3, 1.9, Math.sin(a) * 9.3);
    const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(so.S.clone(), D), 8, .035, 5, false), glowMat(0xffd2ec, 0)); T.add(line);
    const dot = glowDot(0xffd2ec, .9, 0); T.add(dot); const hit = glowDot(C.ok, 2.4, 0); hit.position.copy(D); T.add(hit);
    return { S: so.S, D, line, dot, hit, ph: (5 + q) * .37, k, j }; });
  const fire = (t, ph) => Math.pow(Math.max(0, Math.sin((t * .8 + ph) * Math.PI)), 12);
  later(() => loadModel('/assets/models/verteilung.glb').then(sc => {
    const m = sc.clone(true), seen = new Set(); T.add(m);
    m.traverse(o => {
      if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); o.material.color.multiplyScalar(.75); o.material.envMapIntensity = .35; }
      if (o.isMesh && /QRS/.test(o.name)) { o.material = o.material.clone(); AN.qrs.push(o); }
      else if (o.isMesh && /LED/.test(o.name)) { o.material = o.material.clone(); AN.led.push(o); }
      else if (o.isMesh && /Status_/.test(o.name)) { o.material = o.material.clone(); AN.st.push(o); const mm = o.name.match(/Status_(\d)_(\d)/); if (mm) { const r = reiz.find(q => q.k === +mm[1] && q.j === +mm[2]); if (r) r.st = o; } }
      if (/_Rad$/.test(o.name)) AN.rad.push(o);
    });
  }).catch(() => {}));
  // ringsum: ein Band mit echten Messwerten (Spannung, Strom, Frequenz, Leistung …), das sich langsam dreht und laufend neue Werte zeigt;
  // Zahlen im Format der gewählten Sprache. Dazu feiner Messstaub, der langsam aufsteigt.
  const VAL = { c: document.createElement('canvas'), last: -1, lang: '' }; VAL.c.width = 4096; VAL.c.height = 112;
  const valTex = new THREE.CanvasTexture(VAL.c); valTex.wrapS = THREE.RepeatWrapping; valTex.repeat.x = 3; valTex.colorSpace = THREE.SRGBColorSpace; valTex.anisotropy = 4;
  const valRing = new THREE.Mesh(new THREE.CylinderGeometry(13.6, 13.6, .8, 160, 1, true), new THREE.MeshBasicMaterial({ map: valTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  valRing.position.y = .62; G.add(valRing);
  [.2, 1.05].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(13.6, .025, 6, 160), glowMat(C.teal, .35)); r.rotation.x = Math.PI / 2; r.position.y = y; G.add(r); });
  const VTYPES = [['V', 230, 1.6, 1], ['A', 16, 5, 1], ['Hz', 50, .04, 2], ['kW', 3.8, 1.5, 1], ['cos φ', .97, .02, 2], ['mA', 12, 8, 0], ['°C', 38, 4, 1], ['kWh', 1284, 60, 0], ['V', 400, 2.5, 1], ['THD %', 2.1, .6, 1], ['A', 63, 9, 1], ['kVA', 412, 30, 0], ['Hz', 50, .03, 2], ['mA', 4, 3, 1]];
  function drawVals(time) {
    const x = VAL.c.getContext('2d'), W = VAL.c.width, H = VAL.c.height, n = VTYPES.length, sw = W / n, lang = document.documentElement.lang || 'de';
    x.clearRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'center';
    VTYPES.forEach(([u, base, sp, d], i) => {
      const v = base + sp * (Math.sin(time * .9 + i * 1.7) * .6 + Math.sin(time * 2.3 + i * .7) * .4);
      let num; try { num = new Intl.NumberFormat(lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v); } catch (e) { num = v.toFixed(d); }
      const cx = sw * (i + .5); x.font = '700 58px "Hanken Grotesk", system-ui, sans-serif'; const tw = x.measureText(num).width; x.font = '600 40px "Hanken Grotesk", system-ui, sans-serif'; const uw = x.measureText(u).width;
      const x0 = cx - (tw + 12 + uw) / 2; x.textAlign = 'left';
      x.font = '700 58px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = i % 4 === 3 ? '#b9a8ff' : '#8ff5ec'; x.fillText(num, x0, H / 2 + 2);
      x.font = '600 40px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#6f86a8'; x.fillText(u, x0 + tw + 12, H / 2 + 6);
      x.fillStyle = 'rgba(62,224,210,.55)'; x.fillRect(sw * i, H / 2 - 22, 3, 44);
    });
    valTex.needsUpdate = true;
  }
  const NDUST = 260, dPos = new Float32Array(NDUST * 3), dSeed = []; for (let i = 0; i < NDUST; i++) { const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 20; dSeed.push([a, r, Math.random() * 14, .15 + Math.random() * .35]); }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); const dust = new THREE.Points(dGeo, pointsMat(0xb9c8ff, .16, .55)); G.add(dust);
  let cam = null; const _v = new THREE.Vector3();
  const behind = (l, time) => { const L = textLines(time); if (!cam || !L.length) return false; l.getWorldPosition(_v); const dist = _v.distanceTo(cam.position); _v.project(cam);
    const ppu = innerHeight / (2 * dist * Math.tan(cam.fov * Math.PI / 360)), hw = l.scale.x * ppu / 2, hh = l.scale.y * ppu / 2, x = (_v.x + 1) / 2 * innerWidth, y = (1 - _v.y) / 2 * innerHeight, m = 12;
    return L.some(r => x + hw > r.left - m && x - hw < r.right + m && y + hh > r.top - m && y - hh < r.bottom + m); };
  return {
    group: G, noPullback: true, setCam(c) { cam = c; },
    update(tau, time, dt = .016) {
      T.rotation.y = time * .05; // das Netz dreht sich ganz langsam
      const g = sm(tau, .15, 3.8) * 1.2; U.uGrow.value = g; U.uTime.value = time; U.uScale.value = innerHeight * Math.min(window.devicePixelRatio || 1, 1.5) * (innerWidth / innerHeight < .8 ? .8 : 1.05);
      nuc.forEach(c => { const f = Math.pow(Math.max(0, Math.sin((time * .8 + c.ph) * Math.PI)), 12); c.n.material.opacity = (.22 + .35 * f) * sm(tau, 0, .8); c.o.material.opacity = (.6 + .4 * f) * sm(tau, 0, .8); c.n.scale.setScalar(1 + .08 * f); });
      core.scale.setScalar(1 + .12 * Math.sin(time * 3)); ring.scale.setScalar(1 + .25 * ((time * .6) % 1)); ring.material.opacity = .7 * (1 - (time * .6) % 1); pool.material.opacity = .3 * sm(tau, 2.6, 4.4);
      const on = sm(tau, .4, 2); chan.forEach((c, i) => c.update(time + i * .23, .35, on));
      const bt = qrsBeat(time); AN.qrs.forEach(o => { o.material.emissiveIntensity = 1.2 + 2.4 * bt; });
      AN.led.forEach((o, i) => { o.material.emissiveIntensity = i % 3 === 0 ? (Math.sin(time * 3 + i) > 0 ? 2.4 : .6) : 2 + .4 * Math.sin(time * 2 + i); });
      reiz.forEach(r => { const x = (time * .8 + r.ph) % 2, f = fire(time, r.ph), u = clamp((x - .5) * 2.2, 0, 1), fd = fire(time - .55, r.ph);
        r.line.material.opacity = .4 * Math.max(f, fd) * on; r.dot.position.copy(r.S).lerp(r.D, u); r.dot.material.opacity = (u > 0 && u < 1 ? .95 : 0) * on; r.hit.material.opacity = .9 * fd * on; if (r.st) r.st.material.emissiveIntensity = .7 + 3.2 * fd; });
      const gk = sm(tau, 2.4, 4.6); if (GH.m) { GH.m.visible = gk > .01; GH.mats.forEach(([mt, b]) => { mt.opacity = b * gk; }); }
      GH.scr.forEach((o, i) => { o.material.emissiveIntensity = (1.2 + .3 * Math.sin(time * 4 + i * 2.3)) * gk; });
      AN.rad.forEach((r, i) => { r.rotation.z = -time * (5 + i); });
      const vk = Math.floor(time * 1.4); if (vk !== VAL.last) { VAL.last = vk; drawVals(time); } valRing.rotation.y = -time * .025; valRing.material.opacity = on;
      dSeed.forEach(([a, r, y0, sp], i) => { const y = (y0 + time * sp) % 14, aa = a + time * .02; dPos[i * 3] = Math.cos(aa) * r; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = Math.sin(aa) * r; }); dGeo.attributes.position.needsUpdate = true; dust.material.opacity = .5 * on;
      const lk = innerWidth / innerHeight < .8 ? 1.3 : 1; tags.forEach(([l, at, s0, st], i) => { st.vis += ((behind(l, time) ? 0 : 1) - st.vis) * Math.min(1, dt * 6); l.material.opacity = sm(g, at, at + .12) * sm(tau, 2.2 + i * .5, 2.8 + i * .5) * st.vis; l.scale.copy(s0).multiplyScalar(lk); });
    },
    cam(tau, time) {
      // Kamera ruhig, fährt aus dem Netz heraus – das Netz dreht sich selbst; am Desktop rechts neben dem Text
      const por = innerWidth / innerHeight < .8, e = sm(tau, 0, 4.4), a = .55 + Math.sin(time * .08) * .12;
      const asp = innerWidth / innerHeight, r = lerp(14, por ? 32 : 30.5 * Math.max(1, 1.78 / asp), e), o = asp > 1.2 ? 6.6 * Math.max(1, 1.78 / asp) : 0, rx = -Math.cos(a) * o, rz = Math.sin(a) * o;
      return { p: V(Math.sin(a) * r + rx, lerp(2.4, por ? 7.6 : 7, e), Math.cos(a) * r + rz), l: V(rx, lerp(3, por ? 5.4 : 4.9, e), rz) };
    }
  };
}

/* ---------- Blender-Modelle (GLB) ---------- */
// Jedes Modell wird nur einmal geladen und dann pro Szene geklont. Bis es da ist, bleibt die einfache Form sichtbar.
const GLB = {}; let glbLoader = null;
// Hintergrund-Modelle erst kurz nach dem Seitenstart laden, damit die ersten Bilder schnell da sind
const later = f => setTimeout(f, 2500);
function loadModel(url) {
  if (!GLB[url]) { if (!glbLoader) { glbLoader = new GLTFLoader(); glbLoader.setMeshoptDecoder(MeshoptDecoder); } GLB[url] = new Promise((res, rej) => glbLoader.load(url, g => res(g.scene), undefined, rej)); }
  return GLB[url];
}

/* ---------- Pumpe (detailliert) ---------- */
function pumpHQ(parent) {
  const g = new THREE.Group(); parent.add(g); const metal = std(0x1a3152, .35, .75), dark = std(0x0d1a2e, .6, .4);
  box(4.6, .25, 1.6, .2, .125, 0, g, dark, C.ice, .18);
  const motor = mesh(new THREE.CylinderGeometry(.62, .62, 1.9, 32), metal, -1.1, .95, 0, g, C.ice, .15); motor.rotation.z = Math.PI / 2;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const fin = box(1.7, .06, .12, -1.1, .95 + Math.sin(a) * .66, Math.cos(a) * .66, g, dark, C.ice, .1); fin.rotation.x = -a; }
  box(.5, .4, .5, -1.2, 1.75, 0, g, metal, C.ice, .2);
  const coupling = mesh(new THREE.CylinderGeometry(.28, .28, .5, 24), metal, .2, .95, 0, g, C.ice, .2); coupling.rotation.z = Math.PI / 2;
  const bearing = new THREE.Group(); g.add(bearing); bearing.position.set(.55, .95, 0);
  const bOuter = new THREE.Mesh(new THREE.TorusGeometry(.36, .08, 16, 48), std(0x2a4a74, .3, .8, 0x000000)); bOuter.rotation.y = Math.PI / 2; bearing.add(bOuter);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const ball = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), std(0x9fb3d1, .2, .9)); ball.position.set(0, Math.sin(a) * .36, Math.cos(a) * .36); bearing.add(ball); }
  const vol = mesh(new THREE.TorusGeometry(.55, .32, 20, 40), metal, 1.45, .95, 0, g, C.ice, .1); vol.rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(.38, .38, .3, 24), metal, 1.45, .95, 0, g).rotation.z = Math.PI / 2;
  const fl = (x, y, z, rx, rz) => { const f = new THREE.Mesh(new THREE.TorusGeometry(.3, .07, 10, 28), std(0x2c4c7a, .3, .7)); f.position.set(x, y, z); f.rotation.x = rx || 0; f.rotation.z = rz || 0; g.add(f); };
  const pin = solidTube([V(2.1, .95, 0), V(3, .95, 0), V(5.5, .95, 0)], .24, g, metal); fl(2.15, .95, 0, 0, Math.PI / 2); fl(2.95, .95, 0, 0, Math.PI / 2);
  const pout = solidTube([V(1.45, 1.6, 0), V(1.45, 2.2, 0), V(1.6, 2.6, -1), V(1.6, 2.6, -4)], .2, g, metal); fl(1.45, 1.55, 0, Math.PI / 2, 0);
  const solid = new Set(g.children); solid.delete(bearing);
  const fA = flow(new THREE.CatmullRomCurve3([V(5.5, .95, 0), V(3, .95, 0), V(2.1, .95, 0)]), 18, C.cyan, .12, g); const fB = flow(pout, 16, C.cyan, .12, g);
  // Blender-Modell der Pumpe (Motor, Kupplungsschutz, Spiralgehäuse, Rohre, Armaturen, QRS-Sensor am Kabel); das Lager bleibt eigenes Teil
  let sensor = null;
  loadModel('/assets/models/pumpe.glb').then(sc => { const m = sc.clone(true); m.traverse(o => { if (o.isMesh && o.name === 'QRS_Sensor') sensor = o; }); solid.forEach(o => { o.visible = false; }); g.add(m); }).catch(() => {});
  return { g, bearing, bOuter, update(time, on = 1) { fA.update(time, .45, on); fB.update(time, .45, on); if (sensor) sensor.material.emissiveIntensity = 2.2 + 1.4 * Math.sin(time * 4); } };
}

/* --- gemeinsame Helfer: Herzschlag-Takt, Lichtkegel (Werkhalle 04/05, Einsatzorte 07) --- */
const qrsBeat = t => { const p = ((t % 1.2) + 1.2) % 1.2; return Math.exp(-Math.pow((p - .1) / .045, 2)) + .55 * Math.exp(-Math.pow((p - .32) / .06, 2)); };
const BEAMTEX = canvasTex(4, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
function lightBeam(color, r = .55, h = 2.6, op = .3) {
  const geo = new THREE.ConeGeometry(r, h, 28, 1, true); geo.translate(0, -h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, map: BEAMTEX, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 3; return m;
}

/* ---------- 04 Footprint + 05 Erkennen: eine gemeinsame Maschinenreihe, jede Maschine mit eigenem Herzschlag (QRS-Komplex) ---------- */
// 04 und 05 sind dieselbe Szene: beim Wechsel fährt nur die Kamera weiter, nichts wird neu aufgebaut.
function fwWorld(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G);
  const P = pumpHQ(G);
  const holders = {}, rotorH = new THREE.Group(); rotorH.position.set(-10.4, 1.1, -.8 + .62); G.add(rotorH);
  const MP = { Kompressor: V(-6.4, 0, -.6), Luefter: V(-10.4, 0, -.8) };
  loadModel('/assets/models/maschinen.glb').then(sc => { const tpl = {}; sc.children.forEach(c => { tpl[c.name] = c; }); ['Kompressor', 'Luefter'].forEach(n => { const m = tpl[n].clone(true); m.position.copy(MP[n]); holders[n] = m; G.add(m); }); rotorH.add(tpl.Luefter_Rotor.clone(true)); }).catch(() => {});
  const ch = [charger(G, 8.5, -1.2), charger(G, 11, -1.2), charger(G, 13.5, -1.2)];
  const main = tube([V(4, .25, -3.2), V(8.5, .25, -3.2), V(13.5, .25, -3.2)], .05, C.teal, .8); G.add(main); const mf = flow(main.userData.curve, 30, C.core, .12, G);
  const feeds = ch.map((c, i) => { const x = 8.5 + i * 2.5; const tb = tube([V(x, .25, -3.2), V(x, .25, -2), V(x, .5, -1.5)], .04, C.teal, .8); G.add(tb); return { tb, fl: flow(tb.userData.curve, 8, C.core, .1, G) }; });
  const pl = new THREE.PointLight(C.cyan, 5, 12, 2); pl.position.set(.2, 3.5, 1.6); G.add(pl);
  // Werkhalle als Hintergrund (Blender-Modell werkhalle.glb): FTS pendelt, Wandlüfter drehen, Schaltschrank-LEDs blinken,
  // die Hallenstrahler werfen weiche Lichtkegel; Datenpulse laufen über die Kabelpritsche zu den Schaltschränken
  const HALL = { leds: [], qrs: [], rund: [], rot: [], agv: null, lv: null }, HALL_K = .55;
  const trayFlow = flow(new THREE.CatmullRomCurve3([V(7.1, 4.6, -6.75), V(-1, 4.6, -6.75), V(-9, 4.6, -6.75), V(-17, 4.6, -6.75)]), 26, C.cyan, .09, G);
  later(() => loadModel('/assets/models/werkhalle.glb').then(sc => {
    const m = sc.clone(true); G.add(m); m.updateMatrixWorld(true); const wp = new THREE.Vector3(), lamps = [], seen = new Set();
    m.traverse(o => {
      // Halle bleibt Kulisse: Grundfarben gedämpft, kaum Spiegelung, damit Maschinen und Herzschlag-Kurven vorne bleiben
      if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); o.material.color.multiplyScalar(HALL_K); o.material.envMapIntensity = .25; }
      if (o.isMesh && /Schrank_LED_|Ladeverteiler_LED/.test(o.name)) { o.material = o.material.clone(); HALL.leds.push(o); if (/Ladeverteiler/.test(o.name)) HALL.lv = o; }
      else if (o.isMesh && /_QRS/.test(o.name)) { o.material = o.material.clone(); HALL.qrs.push(o); }
      else if (o.isMesh && /Rundum/.test(o.name)) { o.material = o.material.clone(); HALL.rund.push(o); }
      if (/^Luefter_W\d_Rotor$/.test(o.name)) HALL.rot.push(o);
      if (o.name === 'AGV') HALL.agv = o;
      if (/^Lampe_\d+$/.test(o.name)) lamps.push(o.getWorldPosition(wp).clone());
    });
    lamps.forEach(p => {
      const back = p.z < -3, b = lightBeam(0xffe2b0, 2.3, p.y - .05, back ? .05 : .028); b.material.fog = true; b.position.copy(p); G.add(b);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), new THREE.MeshBasicMaterial({ map: DOT, color: 0xffd9a0, transparent: true, opacity: back ? .09 : .05, blending: THREE.AdditiveBlending, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(p.x, .04, p.z); G.add(pool);
    });
  }).catch(() => {}));
  const hallUpdate = (time, fault) => {
    trayFlow.update(time, .05, 1);
    if (HALL.agv) HALL.agv.position.x = -10 + 5.5 * Math.sin(time * .11);
    HALL.rot.forEach((r, i) => { r.rotation.z = -time * (3.2 + i * .6); });
    HALL.leds.forEach((o, i) => { o.material.emissiveIntensity = i % 4 === 1 ? (Math.sin(time * 3.1 + i) > 0 ? 2.6 : .5) : 2.2 + .3 * Math.sin(time * 1.7 + i * 1.3); });
    if (HALL.lv) HALL.lv.material.emissive.setHex(fault > .5 ? C.alarm : C.ok);
    const bt = qrsBeat(time); HALL.qrs.forEach(o => { o.material.emissiveIntensity = 1.4 + 2.2 * bt; });
    HALL.rund.forEach((o, i) => { o.material.emissiveIntensity = .6 + 3.2 * Math.pow(Math.max(0, Math.sin(time * 5 + i * 2)), 3); });
  };
  // Geräte mit Ankerpunkt für die Überlagerung (Fingerabdruck, Herzschlag …)
  const DEV = [{ n: 'Lüftung', p: V(-10.4, 2.9, -.8) }, { n: 'Kompressor', p: V(-6.4, 2.75, -.6) }, { n: 'Pumpe 3', p: V(.6, 3.15, 0) }, { n: 'Ladesäule 1', p: V(8.5, 2.75, -1.2) }, { n: 'Ladesäule 2', p: V(11, 2.75, -1.2) }, { n: 'Ladesäule 3', p: V(13.5, 2.75, -1.2) }];
  const bearingHome = P.bearing.position.clone();
  const W = {
    G, P, ch, feeds, DEV, holders, bearingHome, PUMP: 2, CH2: 4,
    update(time, fault) {
      P.update(time); rotorH.rotation.z = -time * 7; mf.update(time, .15, 1); hallUpdate(time, fault);
      feeds.forEach((f, i) => { const off = i === 1 ? fault : 0; f.tb.material.opacity = .8 * (1 - off * .9); f.fl.update(time + i, .4, 1 - off); });
      ch.forEach((c, i) => { const bad = i === 1 ? fault : 0; c.screen.material.color.setHex(bad > .5 ? C.alarm : C.ok); if (c.led) { c.led.material.emissive.setHex(bad > .5 ? C.alarm : C.ok); c.led.material.emissiveIntensity = bad > .5 ? 1.6 + 1.2 * Math.sin(time * 6) : 2.2; } });
    },
    bearing(lift, time) { P.bearing.position.copy(bearingHome).add(V(0, 1.5 * lift, .9 * lift)); P.bearing.rotation.y = lift * 1.2 + time * .6 * lift; P.bOuter.material.emissive.setHex(C.amber); P.bOuter.material.emissiveIntensity = lift * (1 + .5 * Math.sin(time * 6)); }
  };
  return W;
}
const CAM4 = (tau, time) => { const e = sm(tau, 0, 4), s = Math.sin(time * .1) * .3; return { p: V(lerp(-2.4, -.8, e) + s, lerp(6.2, 5.4, e), lerp(15.5, 13.2, e)), l: V(lerp(1.2, 1.5, e), lerp(2.2, 2.2, e), -1) }; };
const CAM5 = (tau, time, cont) => { const z0 = cont ? 1 : sm(tau, 0, 1.4), e = sm(tau, 2.6, 3.7); const a = V(lerp(-.8, -1.4, z0), lerp(5.4, 3.8, z0), lerp(13.2, 8.2, z0)), la = V(lerp(1.5, .5, z0), lerp(2.2, 2.5, z0), lerp(-1, 0, z0)); return { p: a.lerp(V(8.4, 5.6, 11), e), l: la.lerp(V(11, 1.2, -1.2), e) }; };
function fwPair(W, ov) {
  const s4 = { group: W.G, update(tau, time, dt = .016) { W.update(time, 0); W.bearing(0, time); ov.u4(tau, time, dt); }, cam: CAM4, setCam(c) { ov.cam = c; } };
  const s5 = { group: W.G, update(tau, time, dt = .016) { const fault = sm(tau, 3.4, 3.7); W.update(time, fault); W.bearing(sm(tau, 1, 2), time); ov.u5(tau, time, dt, fault); }, cam(tau, time) { return CAM5(tau, time, this.cont); }, setCam(c) { ov.cam = c; } };
  return [s4, s5];
}
function fwLabels(W) {
  const lb = label('Lager tauschen', { accent: '#ffb347' }); W.G.add(lb);
  const lc = label('Ladepunkt 2 gesperrt', { accent: '#ff4d5e' }); lc.position.set(11, 4.15, -1.2); W.G.add(lc);
  const lr = label('Rest läuft weiter', { accent: '#34e07a', size: .8 }); lr.position.set(13.5, 4.05, -1.2); W.G.add(lr);
  return (tau) => { lb.position.copy(W.P.bearing.position).add(V(0, .75, 0)); lb.material.opacity = sm(tau, 1.8, 2.2); lc.material.opacity = sm(tau, 3.7, 4.1); lr.material.opacity = sm(tau, 4.1, 4.5); };
}

/* --- Schrift bleibt lesbar: was gerade hinter dem Textfeld liegt, wird fast ganz ausgeblendet --- */
// gemessen werden die echten Textzeilen (nicht der ganze Kasten), damit nur wirklich Verdecktes verschwindet
const _pa = new THREE.Vector3(), _pb = new THREE.Vector3(); let _lines = [], _linesT = -1;
function textLines(time) {
  if (time === _linesT) return _lines; _linesT = time; _lines = [];
  const card = document.querySelector('.rs-panel.in .rs-card'); if (!card) return _lines;
  const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT), rg = document.createRange();
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width) _lines.push(r); }
  return _lines;
}
function behindText(h, cam, time, hw, hh) {
  if (!cam) return false; const L = textLines(time); if (!L.length) return false;
  _pa.set(-hw, -hh, 0); h.localToWorld(_pa).project(cam); _pb.set(hw, hh, 0); h.localToWorld(_pb).project(cam);
  const W = innerWidth, H = innerHeight, m = 14, x0 = (Math.min(_pa.x, _pb.x) + 1) / 2 * W, x1 = (Math.max(_pa.x, _pb.x) + 1) / 2 * W, y0 = (1 - Math.max(_pa.y, _pb.y)) / 2 * H, y1 = (1 - Math.min(_pa.y, _pb.y)) / 2 * H;
  return L.some(r => x1 > r.left - m && x0 < r.right + m && y1 > r.top - m && y0 < r.bottom + m);
}

/* --- Herzschlag der Maschinen (QRS-Komplex wie im EKG); in Station 05 wird daraus ein EEG (Hirnströme der Anlage) --- */
function ovHeart(W) {
  const G = W.G, gq = (u, s) => Math.exp(-(u * u) / (2 * s * s)), NB = 160, TAU = Math.PI * 2;
  const beat = (x, kind, irr, flat) => { if (flat > .99) return 0; const ph = ((x % 1) + 1) % 1, k = 1 - flat; let y = (.12 * gq(ph - .18, .03) - .18 * gq(ph - .36, .012) + 1.0 * gq(ph - .4, .014) - .28 * gq(ph - .44, .014) + .26 * gq(ph - .66, .05)) * k; if (irr > 0) y += irr * (.7 * gq(ph - .58, .012) - .3 * gq(ph - .62, .012) + .15 * Math.sin(ph * 60)); return y * (kind === 0 ? 1 : .8); };
  // EEG: überlagerte Wellen (Alpha, Beta, Theta); auffällig = Spike-Wave-Muster, Ausfall = Nulllinie
  const eeg = (x, irr, flat) => { if (flat > .99) return 0; let y = .3 * Math.sin(x * TAU * 4.1) + .17 * Math.sin(x * TAU * 7.3 + 1.3) + .11 * Math.sin(x * TAU * 12.7 + .4) + .14 * Math.sin(x * TAU * 1.3 + 2.1);
    if (irr > 0) { const ph = ((x * 1.6) % 1 + 1) % 1; y = y * (1 - .5 * irr) + irr * (1.15 * gq(ph - .2, .016) - .55 * gq(ph - .38, .07)); } return y * (1 - flat) * .8; };
  const strips = W.DEV.map((d, i) => { const h = new THREE.Group(); h.position.copy(d.p).add(V(0, .3, 0)); G.add(h); const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2), new THREE.MeshBasicMaterial({ color: 0x031022, transparent: true, opacity: 0, depthWrite: false })); h.add(fr);
    const live = fatLine(new Array(NB * 3).fill(0), C.teal, 2.6, 0), tpl = fatLine(new Array(NB * 3).fill(0), C.lav, 1.6, 0, true); live.position.z = .02; tpl.position.z = .01; h.add(tpl); h.add(live); const l = label(d.n, { size: .5 }); l.position.set(0, -.8, .02); h.add(l); return { h, fr, live, tpl, l, ph: i * .37, vis: 1 }; });
  const fade = (s, time, dt) => (s.vis += ((behindText(s.h, ov.cam, time, 1.3, .95) ? .06 : 1) - s.vis) * Math.min(1, dt * 5));
  const arr = new Float32Array(NB * 3);
  // m: 0 = EKG (Herzschlag), 1 = EEG (Hirnströme); dazwischen geht die eine Kurve weich in die andere über
  const draw = (line, off, irr, flat, amp = .45, m = 0) => { for (let k = 0; k < NB; k++) { const u = k / (NB - 1), x = u * 2.2 + off, y = m <= 0 ? beat(x, 0, irr, flat) : m >= 1 ? eeg(x, irr, flat) : lerp(beat(x, 0, irr, flat), eeg(x, irr, flat), m); arr.set([-1.2 + u * 2.4, y * amp - (.1 * (1 - m)), 0], k * 3); } line.geometry.setPositions(arr); };
  const lbl = fwLabels(W), labS = label('Herzschlag gespeichert = Footprint', { accent: '#b9a8ff', size: .9 }); labS.position.set(1.5, 5.6, -1); G.add(labS);
  const labE = label('EEG der Anlage: Abweichungen sofort erkannt', { accent: '#b9a8ff', size: .8 }); labE.position.set(1.5, 5.4, -1); G.add(labE);
  const ov = {
    cam: null,
    u4(tau, time, dt) {
      strips.forEach((s, i) => { if (ov.cam) s.h.quaternion.copy(ov.cam.quaternion); const a = sm(tau, .3 + i * .2, 1 + i * .2) * fade(s, time, dt), rec = sm(tau, 2.8 + i * .15, 3.4 + i * .15) * s.vis;
        s.fr.material.opacity = .5 * a; draw(s.live, time * .9 + s.ph, 0, 0); s.live.material.opacity = a; draw(s.tpl, 3.4 * .9 + s.ph, 0, 0); s.tpl.computeLineDistances(); s.tpl.material.opacity = .8 * rec; s.l.material.opacity = a; });
      labS.material.opacity = sm(tau, 3.6, 4.2); labE.material.opacity = 0;
    },
    u5(tau, time, dt, fault) {
      labS.material.opacity = 1 - sm(tau, .2, .8); labE.material.opacity = sm(tau, .9, 1.5) * (1 - sm(tau, 2.7, 3.1));
      const m = sm(tau, .1, 1.1);
      strips.forEach((s, i) => { if (ov.cam) s.h.quaternion.copy(ov.cam.quaternion); const irr = i === W.PUMP ? sm(tau, .6, 1.4) : 0, flat = i === W.CH2 ? sm(tau, 3.5, 4) : 0;
        const v = fade(s, time, dt); s.fr.material.opacity = .5 * v; draw(s.live, time * .9 + s.ph, irr, flat, .45, m); draw(s.tpl, time * .9 + s.ph, 0, 0, .45, m); s.tpl.computeLineDistances(); s.tpl.material.opacity = .6 * v; s.live.material.opacity = v; s.l.material.opacity = v;
        s.live.material.color.setHex(i === W.CH2 && fault > .5 ? C.alarm : irr > .3 ? C.amber : C.teal); });
      lbl(tau);
    }
  };
  return ov;
}
function stFootprintPair(scene, env) { const W = fwWorld(scene, env); return fwPair(W, ovHeart(W)); }

/* ---------- Ladesäule mit Auto (für 04/05) ---------- */
function charger(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const b = box(.75, 1.9, .5, 0, .95, 0, g, std(0x162c4d, .4, .6), C.ice, .35); const screen = new THREE.Mesh(new THREE.PlaneGeometry(.45, .35), emissive(C.ok, 1)); screen.position.set(0, 1.45, .26); g.add(screen);
  const car = new THREE.Group(); g.add(car); car.position.set(0, 0, 1.9); box(2.3, .55, 1.15, 0, .5, 0, car, std(0x1a2f52, .3, .7), C.volt, .3); box(1.3, .45, 1.05, -.15, .98, 0, car, std(0x0f203a, .2, .8), C.volt, .3);
  for (const [wx, wz] of [[-.8, .58], [.8, .58], [-.8, -.58], [.8, -.58]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .16, 18), std(0x05090f, .9, .1)); w.rotation.x = Math.PI / 2; w.position.set(wx, .24, wz); car.add(w); }
  const res = { g, screen, edge: b.children[0], led: null };
  // Blender-Modell: Ladesäule mit Kabel und Elektroauto; die Status-Leiste leuchtet je nach Zustand
  loadModel('/assets/models/ladepark.glb').then(sc => { const m = sc.clone(true); m.traverse(o => { if (o.isMesh && o.name.includes('LED_Status')) { o.material = o.material.clone(); res.led = o; } }); b.visible = false; car.visible = false; screen.position.z = .222; g.add(m); }).catch(() => {});
  return res;
}
/* ---------- 06 Der Leitstand: Leitwarte mit Videowand, Pult und Monitoren (Blender-Modell leitwarte.glb), dazu Tablet und Smartphone ---------- */
// Dieselbe Software auf Großbildschirm, Desktop und mobilem Endgerät. Drei Ansichten (Reiter im Textfeld): 0 Vergangenheit (Aufzeichnung),
// 1 Gegenwart (live, Ampel-Baum), 2 Zukunft (Prognose und Wartung). Die Kamera fährt von der Videowand zum Pult mit Tablet und Handy.
// Ablauf wie bisher: Ebenen leuchten nacheinander auf (Einspeisung → Hauptverteilung → Unterverteilungen → Endverteiler),
// dann Vorwarnung (Gelb) und Alarm (Rot).
const LV_T = { lit: [[.2, .9], [1.1, 1.8], [2, 2.7], [2.9, 3.6]], warn: 4.2, alarm: 5.4 };
const lvLit = tau => LV_T.lit.map(([a, b]) => sm(tau, a, b));
const LV_COL = { o: C.ok, w: C.warn, a: C.alarm };
// Leuchten eines Blender-Modells dezenter machen (Schrift bleibt lesbar)
function dimLamps(m, re, k) { m.traverse(o => { if (o.isMesh && re.test(o.name) && o.material.emissiveIntensity !== undefined) { o.material = o.material.clone(); o.material.emissiveIntensity *= k; } }); }
// Auf der Videowand: die ganze Anlage als Ampel-Baum, Zähler und Ereignisse; auf den Monitoren Signaturen und Lasten
function lvWarte(G) {
  const W = 2048, H = 683, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 3.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const mons = [], MC = [];
  for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; MC.push({ c, x: c.getContext('2d'), t }); mons.push(new THREE.Mesh(new THREE.PlaneGeometry(1.42, .8), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))); }
  // weniger Glanz (Kundenwunsch 19.11.2026): Boden und Pult matt statt Klarlack, Chrom und Monitorgehäuse stumpfer, kaum Spiegelungen
  const MATT = { L_Boden: { roughness: .82, metalness: .12, clearcoat: 0, envMapIntensity: .12 }, L_Tisch: { roughness: .7, metalness: .2, clearcoat: 0, envMapIntensity: .15 }, L_TischFront: { roughness: .75, envMapIntensity: .15 }, L_Chrom: { roughness: .55, metalness: .55, envMapIntensity: .2 }, L_Monitor: { roughness: .65, metalness: .3, envMapIntensity: .15 }, L_Rahmen: { roughness: .7, metalness: .25 }, L_Stuhl: { roughness: .8, envMapIntensity: .15 } };
  loadModel('/assets/models/leitwarte.glb').then(sc => { const m = sc.clone(true); G.add(m); dimLamps(m, /Licht/, .07); dimLamps(m, /LED/, .35);
    const seenM = new Set(); m.traverse(o => { if (!o.isMesh || seenM.has(o.material)) return; seenM.add(o.material); const k = MATT[o.material.name]; if (k) Object.keys(k).forEach(n => { if (n in o.material) o.material[n] = k[n]; }); if (o.material.name === 'L_Licht') o.material.emissiveIntensity *= .5; }); const vw = m.getObjectByName('Videowand'); if (vw) { wall.position.set(0, 0, .006); vw.add(wall); } mons.forEach((s, i) => { const o = m.getObjectByName('Monitor_' + i); if (o) { s.position.set(0, 0, -.0035); o.add(s); } }); }).catch(() => {});
  const wl = new THREE.PointLight(0x5fe8ff, 6, 14, 1.6); wl.position.set(0, 2.6, -3.5); G.add(wl);
  // Alarmlicht nur an der Videowand: Reichweite 5 m, damit es nicht bis zum Pult reicht (dort ließ es Tablet, Handy und ihre Standfüße rot flackern)
  const red = new THREE.PointLight(C.alarm, 0, 5, 1.4); red.position.set(2, 3.2, -3); G.add(red);
  const fill = new THREE.PointLight(0xcfe6ff, 2, 14, 1.6); fill.position.set(-2, 3.6, 5); G.add(fill);
  // Anlage als Baum auf der Videowand
  const L0 = [[.16], [.36], [.14, .3, .46, .62], []], X0 = 120, X1 = 1330; L0[0] = [.33, .67]; L0[1] = [.5]; L0[2] = [.125, .375, .625, .875];
  for (let i = 0; i < 16; i++) L0[3].push((i + .5) / 16);
  const ROWY = [150, 268, 392, 530], NAMES = ['Einspeisung', 'Hauptverteilung', 'Unterverteilung', 'Endverteiler'];
  const nodeX = (lv, i) => X0 + (X1 - X0) * L0[lv][i];
  const parent = (lv, i) => lv === 1 ? [0, 1] : lv === 2 ? [0] : lv === 3 ? [Math.floor(i / 4)] : [];
  const rr = (cx, cy, w, h, r) => { x.beginPath(); x.moveTo(cx - w / 2 + r, cy - h / 2); x.arcTo(cx + w / 2, cy - h / 2, cx + w / 2, cy + h / 2, r); x.arcTo(cx + w / 2, cy + h / 2, cx - w / 2, cy + h / 2, r); x.arcTo(cx - w / 2, cy + h / 2, cx - w / 2, cy - h / 2, r); x.arcTo(cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2, r); x.closePath(); };
  const hex = c => '#' + new THREE.Color(c).getHexString();
  function draw(tau, time) {
    if (view === 0) { drawPast(tau, time); tex.needsUpdate = true; return; }
    if (view === 2) { drawFuture(tau, time); tex.needsUpdate = true; return; }
    const lit = lvLit(tau), w = tau > LV_T.warn, a = tau > LV_T.alarm, st = (lv, i) => (lv === 3 && i === 9 && a) || (lv === 2 && i === 2 && a) ? 'a' : (lv === 3 && i === 3 && w) || (lv === 2 && i === 0 && w) ? 'w' : 'o';
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#071425'); g.addColorStop(1, '#0a1c33'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#0d2340'; x.fillRect(0, 0, W, 64); x.font = '600 30px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#cfe6ff'; x.textBaseline = 'middle'; x.fillText(T('Q.R.S AI  ·  Leitstand  ·  Werk Nord'), 36, 33);
    x.fillStyle = '#3ee0d2'; x.beginPath(); x.arc(W - 150, 33, 9 * (.75 + .25 * Math.sin(time * 4)), 0, 7); x.fill(); x.fillStyle = '#cfe6ff'; x.fillText('LIVE', W - 128, 33);
    // Verbindungen
    for (let lv = 1; lv < 4; lv++) L0[lv].forEach((_, i) => parent(lv, i).forEach(p => { const on = lit[lv], s = st(lv, i), x0 = nodeX(lv - 1, p), y0 = ROWY[lv - 1] + 26, x1 = nodeX(lv, i), y1 = ROWY[lv] - 26;
      x.strokeStyle = s === 'a' ? `rgba(255,77,94,${.9 * on})` : s === 'w' ? `rgba(255,204,51,${.9 * on})` : `rgba(62,224,210,${.55 * on})`; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, x1, y1); x.stroke();
      if (on > .5 && s !== 'a') { const u = (time * .6 + i * .13 + lv * .3) % 1, bx = (1 - u) ** 3 * x0 + 3 * (1 - u) ** 2 * u * x0 + 3 * (1 - u) * u * u * x1 + u ** 3 * x1, by = (1 - u) ** 3 * y0 + 3 * (1 - u) ** 2 * u * (y0 + y1) / 2 + 3 * (1 - u) * u * u * (y0 + y1) / 2 + u ** 3 * y1; x.fillStyle = '#e6fffb'; x.beginPath(); x.arc(bx, by, 4, 0, 7); x.fill(); } }));
    // Knoten mit Ampel
    for (let lv = 0; lv < 4; lv++) L0[lv].forEach((_, i) => { const on = lit[lv], s = st(lv, i), cx = nodeX(lv, i), cy = ROWY[lv], wd = lv === 3 ? 62 : lv === 2 ? 230 : 290, ht = lv === 3 ? 50 : 66;
      x.globalAlpha = .25 + .75 * on; rr(cx, cy, wd, ht, 10); x.fillStyle = '#10284a'; x.fill(); x.lineWidth = s === 'o' ? 2 : 4; x.strokeStyle = s === 'a' ? '#ff4d5e' : s === 'w' ? '#ffcc33' : '#2a5a8a'; x.stroke();
      const pul = s === 'a' ? .6 + .4 * Math.sin(time * 6) : 1; x.fillStyle = hex(LV_COL[s]); x.globalAlpha = on * pul; x.beginPath(); x.arc(lv === 3 ? cx : cx - wd / 2 + 26, cy, lv === 3 ? 11 : 12, 0, 7); x.fill();
      if (lv < 3) { x.globalAlpha = .3 + .7 * on; x.fillStyle = '#e8f1fb'; x.font = '700 38px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(lv === 2 ? `${T('UV')} ${i + 1}` : lv === 0 ? `${T('Trafo')} ${i + 1}` : T('NSHV'), cx - wd / 2 + 52, cy + 2); }
      x.globalAlpha = 1; });
    x.font = '600 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#7f95b3'; ROWY.forEach((y, i) => x.fillText(T(NAMES[i]), 20, y - 46));
    // rechte Spalte: Zähler und Ereignisse
    const P0 = 1430; x.fillStyle = '#0c2039'; rr(P0 + 290, 360, 580, 560, 18); x.fill();
    const nW = w ? 2 : 0, nA = a ? 2 : 0, total = 23, nG = Math.round(total * lit[3] * .3 + total * .7 * lit[1]) - nW - nA;
    [['Grün', Math.max(0, nG), '#34e07a'], ['Gelb', nW, '#ffcc33'], ['Rot', nA, '#ff4d5e']].forEach(([n, v, c], i) => { const bx = P0 + 40 + i * 180; x.fillStyle = c; x.globalAlpha = v ? 1 : .35; x.beginPath(); x.arc(bx + 18, 148, 15, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#e8f1fb'; x.font = '700 76px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(String(v), bx + 44, 152); x.font = '600 26px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#93a8c0'; x.fillText(T(n), bx + 4, 210); });
    x.fillStyle = '#93a8c0'; x.font = '600 28px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T('Ereignisse'), P0 + 40, 262);
    const ev = [[LV_T.warn, '#ffcc33', 'Vorwarnung: Überlast', 'UV 1 · Stromkreis 4'], [LV_T.alarm, '#ff4d5e', 'Alarm: FI ausgelöst', 'UV 3 · Stromkreis 10']];
    ev.forEach(([t0, c, a1, a2], i) => { const k = sm(tau, t0, t0 + .4); if (!k) return; const y = 310 + i * 96; x.globalAlpha = k; x.fillStyle = '#10284a'; rr(P0 + 290, y + 22, 520, 80, 12); x.fill(); x.fillStyle = c; x.fillRect(P0 + 32, y - 14, 6, 72); x.fillStyle = '#e8f1fb'; x.font = '700 34px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(a1), P0 + 56, y + 4); x.fillStyle = '#93a8c0'; x.font = '500 26px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(a2), P0 + 56, y + 42); x.globalAlpha = 1; });
    // Pulslinie unten
    x.strokeStyle = '#3ee0d2'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 200; i++) { const u = i / 200, ph = (u * 6 - time * .8) % 1, p = ((ph % 1) + 1) % 1, y = 640 - (p > .4 && p < .46 ? (p - .4) * 1200 : p > .46 && p < .5 ? (.5 - p) * 1500 - 15 : 0) * .5; if (i) x.lineTo(40 + u * 1300, y); else x.moveTo(40, y); } x.globalAlpha = .7; x.stroke(); x.globalAlpha = 1;
    tex.needsUpdate = true;
  }
  function drawMon(i, tau, time) {
    const { c, x: m, t } = MC[i], w = c.width, h = c.height; m.fillStyle = '#071425'; m.fillRect(0, 0, w, h);
    m.fillStyle = '#0d2340'; m.fillRect(0, 0, w, 36); m.fillStyle = '#93a8c0'; m.font = '600 18px "Hanken Grotesk", system-ui, sans-serif'; m.textBaseline = 'middle'; m.fillText(T(['Signatur UV 1', 'Last je Ebene', 'Ampel Endverteiler', 'Signatur UV 3', 'Netzqualität', 'Verlauf 24 h'][i]), 14, 19);
    const warn = tau > LV_T.warn, alarm = tau > LV_T.alarm;
    if (view !== 1) { const pv = view === 0; m.fillStyle = '#0d2340'; m.fillRect(0, 0, w, 36); m.fillStyle = pv ? '#b9a8ff' : '#4d93ff'; m.fillText(T(pv ? ['Verlauf UV 1', 'Ereignisse', 'Verlauf UV 3', 'Netzqualität 30 Tage', 'Rekonstruktion', 'Verlauf 30 Tage'][i] : ['Zustand Pumpe 3', 'Wartungsplan', 'Prognose UV 3', 'Restlebensdauer', 'Lastprognose', 'Trend 90 Tage'][i]), 14, 19);
      m.strokeStyle = pv ? '#b9a8ff' : '#4d93ff'; m.lineWidth = 3; m.beginPath(); for (let k = 0; k <= 80; k++) { const u = k / 80, y = pv ? 170 - 70 * HIST[Math.floor(u * (HIST.length - 1))] + 30 : 90 + 140 * (1 - (.86 - .12 * u - .5 * Math.pow(Math.max(0, u - .3 - i * .03), 1.6))); k ? m.lineTo(14 + u * (w - 28), y) : m.moveTo(14, y); } m.stroke();
      if (!pv) { m.strokeStyle = '#ff4d5e'; m.setLineDash([6, 5]); m.beginPath(); m.moveTo(14, 215); m.lineTo(w - 14, 215); m.stroke(); m.setLineDash([]); }
      t.needsUpdate = true; return; }
    if (i === 0 || i === 3) { const bad = i === 0 ? warn : alarm; m.strokeStyle = bad ? (i === 3 ? '#ff4d5e' : '#ffcc33') : '#3ee0d2'; m.lineWidth = 3; m.beginPath(); for (let k = 0; k <= 120; k++) { const u = k / 120, y = 165 + Math.sin(u * 22 - time * 3) * 50 * (1 + (bad ? .5 * Math.sin(u * 70 + time * 9) : 0)); k ? m.lineTo(10 + u * (w - 20), y) : m.moveTo(10, y); } m.stroke(); }
    else if (i === 1 || i === 4) { for (let k = 0; k < 8; k++) { const v = .35 + .4 * Math.abs(Math.sin(k * 1.7 + time * (i === 1 ? .9 : .6))), hh = v * 200; m.fillStyle = k === 2 && warn && i === 1 ? '#ffcc33' : '#2a8ad0'; m.fillRect(24 + k * 60, h - 20 - hh, 40, hh); } }
    else if (i === 2) { for (let k = 0; k < 16; k++) { const s = (k === 9 && alarm) ? '#ff4d5e' : (k === 3 && warn) ? '#ffcc33' : '#34e07a'; m.fillStyle = s; m.globalAlpha = sm(tau, 2.9 + k * .03, 3.4 + k * .03); m.beginPath(); m.arc(50 + (k % 8) * 58, 110 + Math.floor(k / 8) * 90, 18, 0, 7); m.fill(); } m.globalAlpha = 1; }
    else { m.strokeStyle = '#4d93ff'; m.lineWidth = 3; m.beginPath(); for (let k = 0; k <= 60; k++) { const u = k / 60, y = 200 - 80 * (Math.sin(u * 5 + 1) * .5 + .5) - 20 * Math.sin(u * 19); k ? m.lineTo(14 + u * (w - 28), y) : m.moveTo(14, y); } m.stroke(); }
    t.needsUpdate = true;
  }

  // ---------- Ansichten Vergangenheit / Zukunft (Videowand) ----------
  let view = 1, vk = 1, vt = 0; // vt: Zeit seit dem Wechsel (für weiches Einblenden)
  const head = (cx, w, sub, time) => { cx.fillStyle = '#0d2340'; cx.fillRect(0, 0, w, 64); cx.font = '600 30px "Hanken Grotesk", system-ui, sans-serif'; cx.fillStyle = '#cfe6ff'; cx.textBaseline = 'middle'; cx.textAlign = 'left'; cx.fillText(T('Q.R.S AI  ·  Leitstand  ·  Werk Nord'), 36, 33);
    cx.textAlign = 'right'; cx.fillStyle = '#cfe6ff'; cx.fillText(T(sub[0]), w - 40, 33); const tw = cx.measureText(T(sub[0])).width; cx.textAlign = 'left'; cx.fillStyle = sub[1]; cx.beginPath(); cx.arc(w - 62 - tw, 33, 9 * (.75 + .25 * Math.sin(time * 4)), 0, 7); cx.fill(); };
  const HIST = Array.from({ length: 240 }, (_, i) => .45 + .18 * Math.sin(i * .26) + .1 * Math.sin(i * 1.7 + 1) + (i > 150 && i < 156 ? .3 : 0) + (i > 200 && i < 203 ? -.25 : 0));
  function drawPast(tau, time) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1430'); g.addColorStop(1, '#0d1a38'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    head(x, W, ['Aufzeichnung · 30 Tage', '#b9a8ff'], time);
    const X0 = 60, X1 = 1330, Y0 = 130, Y1 = 560, n = HIST.length, ph = (time * .12) % 1, play = Math.floor((1 - ph) * n);
    x.font = '600 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#7f95b3'; x.fillText(T('Last Hauptverteilung, aufgezeichnet'), X0, Y0 - 26);
    x.strokeStyle = 'rgba(207,230,255,.08)'; x.lineWidth = 1; for (let k = 0; k <= 4; k++) { const y = Y0 + (Y1 - Y0) * k / 4; x.beginPath(); x.moveTo(X0, y); x.lineTo(X1, y); x.stroke(); }
    for (let d = 0; d <= 30; d += 5) { const xx = X0 + (X1 - X0) * d / 30; x.fillStyle = '#5d7393'; x.fillText(d === 30 ? T('heute') : d === 0 ? T('-30 Tage') : `-${30 - d}`, xx - 30, Y1 + 34); }
    const gy = v => Y1 - v * (Y1 - Y0);
    const fill = x.createLinearGradient(0, Y0, 0, Y1); fill.addColorStop(0, 'rgba(185,168,255,.35)'); fill.addColorStop(1, 'rgba(185,168,255,0)');
    x.beginPath(); HIST.forEach((v, i) => { const xx = X0 + (X1 - X0) * i / (n - 1); if (i) x.lineTo(xx, gy(v)); else x.moveTo(xx, gy(v)); }); x.lineTo(X1, Y1); x.lineTo(X0, Y1); x.closePath(); x.fillStyle = fill; x.fill();
    x.beginPath(); HIST.forEach((v, i) => { const xx = X0 + (X1 - X0) * i / (n - 1); if (i) x.lineTo(xx, gy(v)); else x.moveTo(xx, gy(v)); }); x.strokeStyle = '#b9a8ff'; x.lineWidth = 3; x.stroke();
    [[152, '#ff4d5e'], [201, '#ffcc33'], [96, '#ffcc33']].forEach(([i, c]) => { const xx = X0 + (X1 - X0) * i / (n - 1); x.strokeStyle = c; x.globalAlpha = .7; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(xx, Y0); x.lineTo(xx, Y1); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; x.fillStyle = c; x.beginPath(); x.arc(xx, gy(HIST[i]), 9, 0, 7); x.fill(); });
    const px = X0 + (X1 - X0) * play / (n - 1); x.strokeStyle = '#e6fffb'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, Y0 - 6); x.lineTo(px, Y1); x.stroke(); x.fillStyle = '#e6fffb'; x.beginPath(); x.moveTo(px - 9, Y0 - 16); x.lineTo(px + 9, Y0 - 16); x.lineTo(px, Y0 - 4); x.fill();
    const P0 = 1430; x.fillStyle = '#0c2039'; rr(P0 + 290, 360, 580, 560, 18); x.fill();
    x.fillStyle = '#93a8c0'; x.font = '600 28px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T('Ereignisse, aufgezeichnet'), P0 + 40, 118);
    [['#ff4d5e', 'Alarm: FI ausgelöst', 'UV 3 · vor 9 Tagen, 03:14'], ['#ffcc33', 'Vorwarnung: Überlast', 'UV 1 · vor 3 Tagen, 14:52'], ['#ffcc33', 'Vorwarnung: Oberschwingungen', 'NSHV · vor 18 Tagen, 09:05']].forEach(([c, a1, a2], i) => { const y = 170 + i * 104; x.fillStyle = '#10284a'; rr(P0 + 290, y + 22, 520, 86, 12); x.fill(); x.fillStyle = c; x.fillRect(P0 + 32, y - 14, 6, 74); x.fillStyle = '#e8f1fb'; x.font = '700 32px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(a1), P0 + 56, y + 6); x.fillStyle = '#93a8c0'; x.font = '500 25px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(a2), P0 + 56, y + 44); });
    x.fillStyle = '#b9a8ff'; x.font = '600 26px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T('Rekonstruktion: Spannungseinbruch 0,4 s vorher'), P0 + 40, 520);
    x.fillStyle = '#7f95b3'; x.font = '500 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T('Beweissicher protokolliert'), P0 + 40, 560);
  }
  const DEVS = [['Pumpe 3', 'Lager nutzt sich ab', .34, 18, '#ffcc33'], ['Server-Netzteil', 'Kondensator altert', .52, 41, '#ffcc33'], ['Ladesäule 2', 'Kontakte erwärmen sich', .68, 75, '#3ee0d2'], ['Hallenbeleuchtung', 'LED-Treiber stabil', .9, 240, '#34e07a']];
  function drawFuture(tau, time) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#071a2a'); g.addColorStop(1, '#0a2033'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    head(x, W, ['Prognose · 90 Tage', '#4d93ff'], time);
    const X0 = 60, X1 = 1330, Y0 = 130, Y1 = 560, Xn = X0 + (X1 - X0) * .42, gy = v => Y1 - v * (Y1 - Y0);
    x.font = '600 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#7f95b3'; x.fillText(T('Zustand Pumpe 3, Verlauf und Vorhersage'), X0, Y0 - 26);
    x.strokeStyle = 'rgba(207,230,255,.08)'; x.lineWidth = 1; for (let k = 0; k <= 4; k++) { const y = Y0 + (Y1 - Y0) * k / 4; x.beginPath(); x.moveTo(X0, y); x.lineTo(X1, y); x.stroke(); }
    const thr = gy(.28); x.strokeStyle = '#ff4d5e'; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(X0, thr); x.lineTo(X1, thr); x.stroke(); x.setLineDash([]); x.fillStyle = '#ff8a95'; x.fillText(T('Ausfallgrenze'), X0 + 8, thr - 16);
    const f = u => .86 - .12 * u - .5 * Math.pow(Math.max(0, u - .3), 1.6) + .02 * Math.sin(u * 40);
    x.beginPath(); for (let k = 0; k <= 100; k++) { const u = k / 100 * .42; const xx = X0 + (X1 - X0) * u; if (k) x.lineTo(xx, gy(f(u))); else x.moveTo(xx, gy(f(u))); } x.strokeStyle = '#3ee0d2'; x.lineWidth = 3; x.stroke();
    x.beginPath(); for (let k = 0; k <= 60; k++) { const u = .42 + k / 60 * .58; x.lineTo(X0 + (X1 - X0) * u, gy(f(u) + .03 + .12 * (u - .42))); } for (let k = 60; k >= 0; k--) { const u = .42 + k / 60 * .58; x.lineTo(X0 + (X1 - X0) * u, gy(f(u) - .03 - .12 * (u - .42))); } x.closePath(); x.fillStyle = 'rgba(77,147,255,.18)'; x.fill();
    x.beginPath(); for (let k = 0; k <= 60; k++) { const u = .42 + k / 60 * .58; const xx = X0 + (X1 - X0) * u; if (k) x.lineTo(xx, gy(f(u))); else x.moveTo(xx, gy(f(u))); } x.strokeStyle = '#4d93ff'; x.setLineDash([12, 8]); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#e6fffb'; x.lineWidth = 2; x.beginPath(); x.moveTo(Xn, Y0); x.lineTo(Xn, Y1); x.stroke(); x.fillStyle = '#e6fffb'; x.fillText(T('heute'), Xn + 10, Y1 - 14);
    let uc = .42; while (uc < 1 && f(uc) > .28) uc += .002; const xc = X0 + (X1 - X0) * uc, pul = .6 + .4 * Math.sin(time * 4);
    x.fillStyle = `rgba(255,204,51,${pul})`; x.beginPath(); x.arc(xc, thr, 12, 0, 7); x.fill(); x.fillStyle = '#ffcc33'; x.font = '700 28px "Hanken Grotesk", system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(T('Wartung in 18 Tagen'), xc - 22, thr + 44); x.textAlign = 'left';
    const P0 = 1430; x.fillStyle = '#0c2039'; rr(P0 + 290, 360, 580, 560, 18); x.fill();
    x.fillStyle = '#93a8c0'; x.font = '600 28px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T('Wartung, vorhergesagt'), P0 + 40, 118);
    DEVS.forEach(([n, d, v, days, c], i) => { const y = 168 + i * 100; x.fillStyle = '#e8f1fb'; x.font = '700 30px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(n), P0 + 40, y); x.fillStyle = '#93a8c0'; x.font = '500 23px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(d), P0 + 40, y + 34);
      x.fillStyle = '#10284a'; x.fillRect(P0 + 330, y - 12, 190, 18); x.fillStyle = c; x.fillRect(P0 + 330, y - 12, 190 * v, 18); x.fillStyle = '#cfe6ff'; x.font = '600 22px "Hanken Grotesk", system-ui, sans-serif'; x.fillText(T(`in ${days} Tagen`), P0 + 330, y + 34); });
  }
  // ---------- Tablet und Smartphone auf dem Pult (gleiche Software, kleines Format) ----------
  function device(w, h, cw, ch, bez) {
    const grp = new THREE.Group(); G.add(grp);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w + bez * 2, h + bez * 2, .018), new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: .7, metalness: .3 })); grp.add(body);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); scr.position.z = .0095; grp.add(scr);
    // Standfuß dunkel und matt wie das Gerät (ein heller Metallfuß spiegelte das pulsierende Alarmlicht und flackerte)
    const stand = new THREE.Mesh(new THREE.BoxGeometry(w * .5, .012, .12), new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: .8, metalness: .2 })); grp.add(stand);
    return { grp, c, x: c.getContext('2d'), t, stand };
  }
  const tab = device(.62, .42, 768, 520, .02), pho = device(.17, .34, 300, 600, .012);
  const place = (d, px, py, pz, ry, h) => { d.grp.position.set(px, py, pz); d.grp.rotation.set(-.32, ry, 0); d.stand.position.set(0, -h / 2 - .01, .03); d.stand.rotation.x = .32; };
  tab.grp.scale.setScalar(1.3); pho.grp.scale.setScalar(1.3); place(tab, .26, .81 + .31, 1.9, -.12, .46); place(pho, .98, .81 + .26, 1.94, -.3, .36);
  function drawSmall(d, phone, tau, time) {
    const { x: m, c, t } = d, w = c.width, h = c.height, k = phone ? 1 : 1.25;
    const g = m.createLinearGradient(0, 0, 0, h); g.addColorStop(0, view === 0 ? '#0a1430' : view === 2 ? '#071a2a' : '#071425'); g.addColorStop(1, '#0b1d36'); m.fillStyle = g; m.fillRect(0, 0, w, h);
    m.fillStyle = '#0d2340'; m.fillRect(0, 0, w, 54 * k); m.textBaseline = 'middle'; m.textAlign = 'left'; m.font = `700 ${24 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillStyle = '#e8f1fb'; m.fillText('Q.R.S AI', 18, 28 * k);
    const tag = [['Aufzeichnung', '#b9a8ff'], ['LIVE', '#3ee0d2'], ['Prognose', '#4d93ff']][view]; m.font = `600 ${17 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillStyle = tag[1]; m.textAlign = 'right'; m.fillText(T(tag[0]), w - 18, 28 * k); m.textAlign = 'left';
    const y0 = 54 * k + 14;
    if (view === 1) {
      const warn = tau > LV_T.warn, alarm = tau > LV_T.alarm, cnt = [['Grün', 21 - (warn ? 1 : 0) - (alarm ? 1 : 0), '#34e07a'], ['Gelb', warn ? 1 : 0, '#ffcc33'], ['Rot', alarm ? 1 : 0, '#ff4d5e']];
      const cw2 = (w - 36) / 3; cnt.forEach(([n, v, col], i) => { const bx = 18 + i * cw2; m.fillStyle = '#10284a'; m.fillRect(bx + 3, y0, cw2 - 6, 86 * k * (phone ? .9 : .8)); m.fillStyle = col; m.beginPath(); m.arc(bx + 22, y0 + 24 * k, 8 * k, 0, 7); m.fill(); m.fillStyle = '#e8f1fb'; m.font = `700 ${34 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(String(v), bx + 38, y0 + 26 * k); m.fillStyle = '#93a8c0'; m.font = `500 ${15 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(T(n), bx + 14, y0 + 60 * k); });
      const yy = y0 + 100 * k; m.fillStyle = '#93a8c0'; m.font = `600 ${16 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(T('Unterverteilung'), 18, yy);
      for (let i = 0; i < 4; i++) { const st2 = i === 2 && alarm ? '#ff4d5e' : i === 0 && warn ? '#ffcc33' : '#34e07a', bx = phone ? 18 : 18 + i * ((w - 36) / 4), by = phone ? yy + 24 + i * 46 * k : yy + 26; const bw = phone ? w - 36 : (w - 36) / 4 - 10;
        m.fillStyle = '#10284a'; m.fillRect(bx, by, bw, 38 * k); m.fillStyle = st2; m.beginPath(); m.arc(bx + 18, by + 19 * k, 7 * k, 0, 7); m.fill(); m.fillStyle = '#e8f1fb'; m.font = `700 ${17 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(`${T('UV')} ${i + 1}`, bx + 34, by + 20 * k); }
      const ey = phone ? yy + 24 + 4 * 46 * k + 10 : yy + 26 + 50 * k; if (alarm || warn) { m.fillStyle = '#10284a'; m.fillRect(18, ey, w - 36, 64 * k); m.fillStyle = alarm ? '#ff4d5e' : '#ffcc33'; m.fillRect(18, ey, 5, 64 * k); m.fillStyle = '#e8f1fb'; m.font = `700 ${17 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(T(alarm ? 'Alarm: FI ausgelöst' : 'Vorwarnung: Überlast'), 34, ey + 22 * k); m.fillStyle = '#93a8c0'; m.font = `500 ${14 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(T(alarm ? 'UV 3 · Stromkreis 10' : 'UV 1 · Stromkreis 4'), 34, ey + 46 * k); }
    } else {
      const cy0 = y0 + 10, ch = phone ? h * .32 : h * .42, X0 = 18, X1 = w - 18, gy = v => cy0 + ch - v * ch;
      m.strokeStyle = 'rgba(207,230,255,.1)'; m.lineWidth = 1; for (let i = 0; i <= 3; i++) { m.beginPath(); m.moveTo(X0, cy0 + ch * i / 3); m.lineTo(X1, cy0 + ch * i / 3); m.stroke(); }
      if (view === 0) { m.beginPath(); HIST.forEach((v, i) => { const xx = X0 + (X1 - X0) * i / (HIST.length - 1); if (i) m.lineTo(xx, gy(v)); else m.moveTo(xx, gy(v)); }); m.strokeStyle = '#b9a8ff'; m.lineWidth = 2.5; m.stroke(); [[152, '#ff4d5e'], [201, '#ffcc33']].forEach(([i, c2]) => { m.fillStyle = c2; m.beginPath(); m.arc(X0 + (X1 - X0) * i / (HIST.length - 1), gy(HIST[i]), 6, 0, 7); m.fill(); }); }
      else { const f = u => .86 - .12 * u - .5 * Math.pow(Math.max(0, u - .3), 1.6); m.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60; if (i) m.lineTo(X0 + (X1 - X0) * u, gy(f(u))); else m.moveTo(X0, gy(f(0))); } m.strokeStyle = '#4d93ff'; m.lineWidth = 2.5; m.stroke(); m.strokeStyle = '#ff4d5e'; m.setLineDash([6, 5]); m.beginPath(); m.moveTo(X0, gy(.28)); m.lineTo(X1, gy(.28)); m.stroke(); m.setLineDash([]); }
      const L = view === 0 ? [['#ff4d5e', 'Alarm: FI ausgelöst', 'UV 3 · vor 9 Tagen, 03:14'], ['#ffcc33', 'Vorwarnung: Überlast', 'UV 1 · vor 3 Tagen, 14:52']] : [['#ffcc33', 'Pumpe 3', 'Wartung in 18 Tagen'], ['#ffcc33', 'Server-Netzteil', 'Wartung in 41 Tagen']];
      L.slice(0, phone ? 2 : 2).forEach(([c2, a1, a2], i) => { const y = cy0 + ch + 18 + i * 74 * (phone ? 1.05 : 1.05) * (phone ? 1 : 1.1); m.fillStyle = '#10284a'; m.fillRect(18, y, w - 36, 64 * k); m.fillStyle = c2; m.fillRect(18, y, 5, 64 * k); m.fillStyle = '#e8f1fb'; m.font = `700 ${17 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(T(a1), 34, y + 22 * k); m.fillStyle = '#93a8c0'; m.font = `500 ${14 * k}px "Hanken Grotesk", system-ui, sans-serif`; m.fillText(T(a2), 34, y + 46 * k); });
    }
    t.needsUpdate = true;
  }
  // Beschriftungen der drei Geräteklassen
  const tags = [[label('Großbildschirm', { accent: '#5fe8ff', size: 1.15 }), V(2.6, 4.95, -5.8), .8], [label('Desktop', { accent: '#b9a8ff', size: .3 }), V(-1.2, 1.93, 1.2), 3.8], [label('Mobil', { accent: '#3ee0d2', size: .3 }), V(.62, 1.52, 1.95), 4.8]];
  tags.forEach(([l, p]) => { l.position.copy(p); G.add(l); });
  let fr = 0;
  return {
    setView(k) { view = k; },
    // Klick auf Monitore, Tablet, Handy oder deren Schilder öffnet die Leitstand-Seite
    pickScreen(ray) { return ray.intersectObjects([...mons, tab.grp, pho.grp, tags[1][0], tags[2][0]], true).length > 0; },
    // Bildschirminhalte reihum neu zeichnen (je 20 Bilder/s): Bild 1 Videowand, Bild 2 drei Monitore + Tablet, Bild 3 drei Monitore + Handy.
    // Vorher wurde fast alles in jedem Bild hochgeladen (ca. 8 MB pro Bild), das ließ die Station ruckeln.
    update(tau, time) { fr++; const ph = fr % 3;
      if (ph === 0) draw(tau, time);
      else { for (let i = 0; i < 3; i++) drawMon(ph === 1 ? i : i + 3, tau, time); if (ph === 1) drawSmall(tab, false, tau, time); else drawSmall(pho, true, tau, time); }
      red.intensity = view === 1 && tau > LV_T.alarm ? 10 * (.5 + .5 * Math.sin(time * 6)) : 0;
      tags.forEach(([l, , at]) => { l.material.opacity = sm(tau, at, at + .8); }); },
    // erst die Videowand (Großbildschirm), dann zum Pult: Monitore (Desktop), Tablet und Smartphone (mobil) im Vordergrund
    cam(tau, time) { const e = sm(tau, 2.2, 6.2), por = innerWidth / innerHeight < .8, s = Math.sin(time * .15) * .18;
      if (por) return { p: V(lerp(.4, .55, e) + s * .5, lerp(2.4, 2.0, e), lerp(11, 4.6, e)), l: V(lerp(.4, .2, e), lerp(2.5, 1.5, e), lerp(-6, -2, e)) };
      return { p: V(lerp(-1.6, -.45, e) + s * .5, lerp(2.5, 2.02, e), lerp(10.5, 5.5, e)), l: V(lerp(-2.4, -1.5, e), lerp(2.45, 1.66, e), lerp(-6, -2.4, e)) }; }
  };
}

function stLeitstand(scene) {
  const G = new THREE.Group(); scene.add(G); const S = lvWarte(G);
  return { group: G, view(k) { S.setView(k); }, pickScreen: ray => S.pickScreen(ray), update(tau, time) { S.update(tau, time); }, cam: (tau, time) => S.cam(tau, time) };
}

/* ---------- 07 The World of Q.R.S AI: neun Einsatzorte als Dioramen auf Sechseck-Sockeln (Blender-Modell einsatzorte.glb) ---------- */
// Baustelle, Rechenzentrum, Industrieanlage, Feldlager (Militär), Festivalbühne, Bohrinsel, Messestand, Kreuzfahrtschiff, Fernsehstudio.
// In jedem Ort sitzt ein Q.R.S AI-Modul, alle leuchten im selben Herzschlag; die Daten fließen von allen Orten zur Zentrale in der Mitte.
// Der Ring dreht sich langsam; ein Klick auf einen Ort (oder auf seinen Namen im Textfeld) dreht ihn nach vorne und die Kamera fährt heran.
const WAVES = canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; for (let r = 0; r < 9; r++) { x.beginPath(); for (let i = 0; i <= 64; i++) { const u = i / 64, y = (r + .5) * h / 9 + Math.sin(u * Math.PI * 4 + r * 1.7) * 4; if (i) x.lineTo(u * w, y); else x.moveTo(u * w, y); } x.globalAlpha = .35 + .5 * ((r * 7) % 3) / 2; x.stroke(); } x.globalAlpha = 1; });
WAVES.wrapS = WAVES.wrapT = THREE.RepeatWrapping; WAVES.repeat.set(2.5, 2.5);
function glowDot(color, size, op = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); s.renderOrder = 4; return s; }
function stUeberall(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G); const RING = new THREE.Group(); G.add(RING);
  const N = 9, R = 10.6, AP = 2.38; // Abstand Mitte → gerade Sockelkante
  // Reihenfolge = Knöpfe im Textfeld (assets/reise.js, SITES)
  const KEYS = ['Ort_Bau', 'Ort_RZ', 'Ort_Industrie', 'Ort_Mil', 'Ort_Festival', 'Ort_Offshore', 'Ort_Messe', 'Ort_Schiff', 'Ort_TV'];
  const names = ['Baustellen', 'Rechenzentren', 'Industrieanlagen', 'Sicherheit und Verteidigung', 'Events & Festivals', 'Offshore', 'Messen', 'Maritime Systeme', 'Film- und TV-Studios'];
  const siteCol = [C.amber, C.cyan, C.coral, C.ok, C.magenta, C.volt, C.teal, 0x7fb6ff, C.violet];
  const ang = i => i / N * Math.PI * 2, dir = i => V(Math.cos(ang(i)), 0, Math.sin(ang(i)));
  const sites = [], labs = [], hits = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(); g.position.copy(dir(i).multiplyScalar(R)); g.lookAt(0, 0, 0); g.rotateY(Math.PI); RING.add(g); sites.push(g); // Vorderseite nach außen, zur Kamera
    const halo = new THREE.Mesh(new THREE.CircleGeometry(3.4, 6), glowMat(siteCol[i], .07)); halo.rotation.x = -Math.PI / 2; halo.position.y = .02; g.add(halo); g.userData.halo = halo;
    const l = label(names[i], { accent: '#' + siteCol[i].toString(16).padStart(6, '0'), size: .9 }); l.position.set(0, 5.3, 0); g.add(l); labs.push(l);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 5, 6), hitMat); h.position.y = 2.4; h.userData.site = i; g.add(h); hits.push(h); l.userData.site = i; hits.push(l); // unsichtbare Klickfläche + Namensschild
  }
  // Datenwege: von jedem Ort zur Zentrale (in Ortsfarbe) und zwischen den Nachbarn (hell)
  const flows = [], y0 = .09;
  for (let i = 0; i < N; i++) {
    const a = dir(i), b = dir((i + 1) % N), A = a.clone().multiplyScalar(R), Bv = b.clone().multiplyScalar(R);
    const ab = Bv.clone().sub(A).normalize(), p0 = A.clone().addScaledVector(ab, AP), p1 = Bv.clone().addScaledVector(ab, -AP), mid = p0.clone().add(p1).multiplyScalar(.5).multiplyScalar(.95);
    const tb = tube([V(p0.x, y0, p0.z), V(mid.x, y0, mid.z), V(p1.x, y0, p1.z)], .035, C.teal, .55); RING.add(tb); flows.push(flow(tb.userData.curve, 5, C.core, .12, RING));
    const s0 = a.clone().multiplyScalar(R - AP), s1 = a.clone().multiplyScalar(1.05);
    const sp = tube([V(s0.x, y0, s0.z), V((s0.x + s1.x) / 2, y0, (s0.z + s1.z) / 2), V(s1.x, y0, s1.z)], .03, siteCol[i], .5); RING.add(sp); flows.push(flow(sp.userData.curve, 8, siteCol[i], .14, RING));
  }
  const core = glowDot(C.teal, 2.2, .5); core.position.y = .9; RING.add(core);
  if (typeof QRS_PREVIEW !== 'undefined') window.__qrsSites = sites;
  // Weltkarte als Punktraster am Boden (mittabstandstreue Projektion, Mitte = Deutschland unter der Zentrale): Q.R.S AI ist überall im Einsatz.
  // Ein Messimpuls läuft als Welle von der Mitte nach außen; Bögen verbinden Städte, an den Städten pulsieren Ortungsringe.
  const WM = { pts: null, u: { uTime: { value: 0 }, uOp: { value: 0 }, uScale: { value: 400 }, uTex: { value: DOT } } };
  const CITIES = [['New York', -11.33, -5.24], ['São Paulo', -15.24, 12.8], ['Dubai', 9.01, 3.18], ['Singapur', 20.25, -1.35], ['Tokio', 11.58, -14.27], ['Sydney', 31.4, -9.16], ['Lagos', -1.61, 9.83], ['Mumbai', 12.81, 1.96], ['Los Angeles', -12.18, -14.02], ['Kapstadt', 2.3, 18.8], ['Mexiko-Stadt', -17.14, -8.63]];
  const CP = n => { const c = CITIES.find(q => q[0] === n); return V(c[1], .06, c[2]); };
  const ARCS = [['Los Angeles', 'Mexiko-Stadt'], ['Mexiko-Stadt', 'São Paulo'], ['New York', 'Los Angeles'], ['New York', 'São Paulo'], ['São Paulo', 'Kapstadt'], ['Kapstadt', 'Lagos'], ['Dubai', 'Mumbai'], ['Mumbai', 'Singapur'], ['Singapur', 'Sydney'], ['Singapur', 'Tokio'], ['Tokio', 'Los Angeles'], ['Lagos', 'New York']];
  const arcFlows = [], pings = [];
  ARCS.forEach(([a, b], i) => { const A0 = CP(a), B0 = CP(b), d = A0.distanceTo(B0), M = A0.clone().lerp(B0, .5); M.y = 1 + d * .26;
    const cu = new THREE.QuadraticBezierCurve3(A0, M, B0), col = i % 3 === 1 ? C.magenta : i % 3 === 2 ? C.violet : C.teal;
    const tb = new THREE.Mesh(new THREE.TubeGeometry(cu, 48, .028, 5, false), glowMat(col, .32)); tb.material.fog = false; G.add(tb);
    const f = flow(cu, 3, C.core, .3, G); f.p.material.fog = false; arcFlows.push(f); });
  CITIES.forEach(([n, x, z], i) => { const col = i % 2 ? C.magenta : C.teal; const d = glowDot(col, 1.1, .8); d.material.fog = false; d.position.set(x, .3, z); G.add(d);
    const r = new THREE.Mesh(new THREE.RingGeometry(.9, 1.05, 48), glowMat(col, .5)); r.material.fog = false; r.rotation.x = -Math.PI / 2; r.position.set(x, .05, z); G.add(r); pings.push({ r, ph: i * .37 }); });
  function loadMap() {
    if (WM.pts) return; WM.pts = true;
    fetch('/assets/models/weltkarte.bin').then(r => r.arrayBuffer()).then(buf => {
      const a = new Int16Array(buf), n = a.length / 2, pos = new Float32Array(n * 3), rr = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = a[i * 2] / 100, z = a[i * 2 + 1] / 100; pos[i * 3] = x; pos[i * 3 + 1] = .035; pos[i * 3 + 2] = z; rr[i] = Math.hypot(x, z); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rr, 1));
      const m = new THREE.ShaderMaterial({ uniforms: WM.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute float aR; uniform float uTime; uniform float uScale; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float w = fract(aR / 40.0 - uTime * .07); float wave = smoothstep(0.0, .03, w) * (1.0 - smoothstep(.03, .16, w)); vA = (.3 + 1.2 * wave) * (1.0 - smoothstep(27.0, 36.5, aR)); gl_PointSize = (.15 + .08 * wave) * uScale / -mv.z; }',
        fragmentShader: 'uniform sampler2D uTex; uniform float uOp; varying float vA; void main(){ float t = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(.3, .9, .86, t * vA * uOp); }' });
      const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 1; G.add(p); WM.p = p;
    }).catch(() => {});
  }
  // Modell (wird erst kurz vor Station 07 geladen, damit der Seitenstart schnell bleibt)
  const A = { waves: [], beams: [], qrs: [], led: [], blink: [], spin: [], swing: [], steam: [], kalt: null, heli: null, flame: null, vit: null, crane: null, banner: null, led1: null, scr: null, tv: null, air: null };
  let loading = false;
  function canvasPlane(w, h, cw, ch) { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); return { m, c, x: c.getContext('2d'), t }; }
  const logo = new Image(); logo.src = '/assets/logo/qrs-logo.webp';
  const waves = m => { const wv = new THREE.Mesh(new THREE.CircleGeometry(2.6, 6), new THREE.MeshBasicMaterial({ map: WAVES, color: 0x7fb8ff, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }));
    wv.rotation.x = -Math.PI / 2; wv.position.y = .163; wv.renderOrder = 1; m.add(wv); A.waves.push(wv.material.map); };
  const blinkAt = (o, col, size, f, on) => { if (!o) return; const d = glowDot(col, size); o.add(d); A.blink.push({ d, f, on }); };
  function load() {
    if (loading) return; loading = true;
    loadModel('/assets/models/einsatzorte.glb').then(sc => {
      const tpl = {}; sc.children.forEach(c => { tpl[c.name] = c; });
      const qrsSet = new Set();
      KEYS.forEach((k, i) => {
        if (!tpl[k]) return; const m = tpl[k].clone(true); sites[i].add(m);
        const kante = new THREE.MeshStandardMaterial({ color: 0x0b1626, emissive: siteCol[i], emissiveIntensity: 1.3, roughness: .4 });
        m.traverse(o => {
          if (!o.isMesh) return; const n = o.material.name || '';
          if (n === 'E_Kante') o.material = kante;
          else if (n === 'E_Glas') { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .2; o.material.depthWrite = false; o.renderOrder = 2; }
          else if (n === 'E_QRS') qrsSet.add(o.material);
          else if (k === 'Ort_RZ' && /^E_LED_[ABC]$/.test(n)) { o.material = o.material.clone(); A.led.push({ m: o.material, b: o.material.emissiveIntensity, ph: Math.random() * 6, f: 2 + Math.random() * 5 }); }
          else if (k === 'Ort_RZ' && n === 'E_Kaltluft') { if (!A.kalt) A.kalt = { m: o.material.clone(), b: o.material.emissiveIntensity }; o.material = A.kalt.m; }
          else if (k === 'Ort_Offshore' && n === 'E_LED_B') { if (!A.heli) A.heli = { m: o.material.clone(), b: o.material.emissiveIntensity }; o.material = A.heli.m; }
        });
        const get = nm => m.getObjectByName(nm);
        if (k === 'Ort_Festival') {
          for (let k2 = 0; k2 < 5; k2++) { const mk = get('Fest_Strahler_' + k2); if (!mk) continue; const b = lightBeam([C.magenta, C.cyan, C.amber, C.violet, C.magenta][k2], .5, 2.7, .28); mk.add(b); A.beams.push({ b, k: k2 }); }
          const mk = get('Fest_LED'); if (mk) { A.led1 = canvasPlane(2.8, 1.56, 512, 286); A.led1.m.position.z = .002; mk.add(A.led1.m); }
        }
        if (k === 'Ort_TV') {
          // Studiolicht gedämpft (Kundenwunsch 19.11.2026): Seitenwände, Bodenringe und Scheinwerfer leuchten nur noch dezent
          m.traverse(o => { if (!o.isMesh || !o.material || o.material.emissiveIntensity === undefined || !(o.material.emissiveIntensity > 0)) return; const f = /Seite/.test(o.name) ? .18 : /Warm|Licht|Spot/.test(o.material.name) ? .45 : /LED_A|Violett/.test(o.material.name) ? .45 : 1; if (f < 1) { o.material = o.material.clone(); o.material.emissiveIntensity *= f; } });
          const w = get('TV_Wand'); if (w) { A.tv = canvasPlane(2.96, 1.48, 768, 384); A.tv.m.position.z = .001; A.tv.m.material.color.setScalar(.72); w.add(A.tv.m); }
          const oa = get('TV_OnAir'); if (oa) { A.air = canvasPlane(.56, .16, 256, 72); A.air.m.position.z = .001; oa.add(A.air.m); const { x, c, t } = A.air; x.fillStyle = '#1a0306'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#ff4d5e'; x.font = '700 50px "Hanken Grotesk", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ON AIR', c.width / 2, c.height / 2 + 2); t.needsUpdate = true; }
          for (let k2 = 0; k2 < 5; k2++) { const mk = get('TV_Spot_' + k2); if (!mk) continue; const b = lightBeam(k2 < 3 ? C.lamp : k2 === 3 ? C.cyan : C.violet, .55, 2.6, k2 < 3 ? .05 : .06); mk.add(b); }
          for (let k2 = 0; k2 < 2; k2++) { const cm = get('TV_Kamera_' + k2); if (cm) A.swing.push({ o: cm, b: cm.rotation.y, a: .12, f: .25 + k2 * .07, ph: k2 * 2 }); blinkAt(get('TV_Tally_' + k2), C.alarm, .3, .5, k2 === 0 ? 1 : .0); }
        }
        if (k === 'Ort_Bau') {
          A.crane = get('Bau_Drehteil'); blinkAt(get('Bau_Blink'), C.amber, .9, 1.5, .3); blinkAt(get('Bau_KranLicht'), C.alarm, .5, .7, .5);
        }
        if (k === 'Ort_Offshore') {
          waves(m);
          const fl = get('Off_Flamme'); if (fl) { const a1 = glowDot(0xff7a2a, .9), a2 = glowDot(0xffd27a, .45); a2.position.y = -.05; fl.add(a1); fl.add(a2); A.flame = [a1, a2]; }
          blinkAt(get('Off_Blink'), C.alarm, .55, .8, .5);
        }
        if (k === 'Ort_Messe') {
          A.banner = get('Messe_Banner'); const v = get('Messe_Vitrine'); if (v) { A.vit = glowDot(C.teal, .9, .5); v.add(A.vit); }
          const sc2 = get('Messe_Screen'); if (sc2) { A.scr = canvasPlane(2.24, 1.26, 640, 360); A.scr.m.position.z = .002; sc2.add(A.scr.m); }
          const r = get('Messe_Rueck'); if (r) { const p = canvasPlane(2.5, 1.4, 500, 280); p.m.position.z = .001; r.add(p.m); const dr = () => { const { x, c, t } = p; x.fillStyle = '#0a1426'; x.fillRect(0, 0, c.width, c.height); if (logo.naturalWidth) x.drawImage(logo, 150, 40, 200, 200); t.needsUpdate = true; }; dr(); logo.addEventListener('load', dr); }
        }
        if (k === 'Ort_Industrie') {
          const rb = get('Ind_Roboter'); if (rb) A.swing.push({ o: rb, b: rb.rotation.y, a: 1.1, f: .45, ph: 0 });
          blinkAt(get('Ind_Blink'), C.alarm, .55, .9, .45);
          const bl = get('Ind_Blink'); if (bl) { const sm2 = steamSystem(m, 0, 0, 0, 26, 0xb7c4d8), st = m.children[m.children.length - 1], p = bl.position; st.position.set(p.x - .1, p.y - .1, p.z); st.scale.setScalar(.3); st.material.size = .55; st.material.opacity = .12; A.steam.push(t => sm2(t)); }
        }
        if (k === 'Ort_Mil') {
          const rd = get('Mil_Radar'); if (rd) A.spin.push({ o: rd, v: .9 });
          blinkAt(get('Mil_Licht'), C.alarm, .45, .6, .5);
          const fl = get('Mil_Flutlicht'); if (fl) { const b = lightBeam(0xe4eeff, .7, 2.2, .1); fl.add(b); }
        }
        if (k === 'Ort_Schiff') { waves(m); blinkAt(get('Ship_Blink'), C.ok, .35, 1.1, .5); }
      });
      if (tpl.Zentrale) RING.add(tpl.Zentrale.clone(true));
      qrsSet.forEach(mt => A.qrs.push({ m: mt, b: mt.emissiveIntensity }));
    }).catch(() => {});
  }
  if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(load, 5000), { once: true });
  // Bildschirme
  const eq = Array.from({ length: 22 }, () => Math.random());
  function drawLed(time) {
    const { x, c, t } = A.led1, w = c.width, h = c.height, bt = qrsBeat(time);
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a0a3a'); g.addColorStop(1, '#0a0a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const n = eq.length, bw = w / n;
    for (let k = 0; k < n; k++) {
      const v = .25 + .55 * Math.abs(Math.sin(time * (1.3 + eq[k] * 2.2) + k * .7)) * (.7 + .3 * bt) + .1 * bt;
      const bh = v * h * .8, gg = x.createLinearGradient(0, h, 0, h - bh); gg.addColorStop(0, '#ff5fd2'); gg.addColorStop(1, '#5fe8ff');
      x.fillStyle = gg; x.fillRect(k * bw + bw * .18, h - bh, bw * .64, bh);
    }
    x.fillStyle = `rgba(255,95,210,${.12 * bt})`; x.fillRect(0, 0, w, h); t.needsUpdate = true;
  }
  function pulseLine(x, x0, x1, y, amp, time, col, lw) {
    x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath();
    for (let k = 0; k <= 120; k++) { const u = k / 120, px = x0 + u * (x1 - x0), ph = (u * 2 - time * .5) % 1, q = ((ph % 1) + 1) % 1; const yy = y - amp * (Math.exp(-Math.pow((q - .5) / .02, 2)) - .3 * Math.exp(-Math.pow((q - .46) / .02, 2)) - .3 * Math.exp(-Math.pow((q - .54) / .02, 2))); if (k) x.lineTo(px, yy); else x.moveTo(px, yy); }
    x.stroke();
  }
  function drawScreen(time) {
    const { x, c, t } = A.scr, w = c.width, h = c.height;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#071a2c'); g.addColorStop(1, '#0b1030'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (logo.complete && logo.naturalWidth) x.drawImage(logo, w * .5 - 95, 30, 190, 190);
    pulseLine(x, 60, w - 60, 268, 36, time, '#3ee0d2', 4);
    x.fillStyle = '#e8f1fb'; x.font = '600 30px "Hanken Grotesk", system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(T('Make your grid smart.'), w / 2, 330); t.needsUpdate = true;
  }
  // Videowand im Fernsehstudio: Sendung mit Logo, Live-Kennung, Pulslinie und Laufband
  function drawTv(time) {
    const { x, c, t } = A.tv, w = c.width, h = c.height;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b1a3a'); g.addColorStop(.6, '#14104a'); g.addColorStop(1, '#2a0b3a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalAlpha = .18; x.strokeStyle = '#5fe8ff'; x.lineWidth = 1; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(0, i * 30 + ((time * 12) % 30)); x.lineTo(w, i * 30 + ((time * 12) % 30)); x.stroke(); } x.globalAlpha = 1;
    if (logo.complete && logo.naturalWidth) x.drawImage(logo, 60, 70, 170, 170);
    x.fillStyle = '#e8f1fb'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 52px "Hanken Grotesk", system-ui, sans-serif'; x.fillText('Q.R.S AI', 260, 120);
    x.font = '500 28px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#b9c8e8'; x.fillText(T('Make your grid smart.'), 262, 168);
    pulseLine(x, 260, w - 50, 230, 34, time, '#3ee0d2', 4);
    const on = Math.sin(time * 3) > 0; x.fillStyle = on ? '#ff4d5e' : '#7a1f2a'; x.beginPath(); x.arc(w - 120, 52, 10, 0, 7); x.fill(); x.fillStyle = '#e8f1fb'; x.font = '700 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillText('LIVE', w - 100, 53);
    x.fillStyle = '#ff5fd2'; x.fillRect(0, h - 64, 150, 64); x.fillStyle = '#0a0a2a'; x.fillRect(150, h - 64, w - 150, 64);
    x.fillStyle = '#fff'; x.font = '700 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillText('Q.R.S AI', 32, h - 31);
    x.save(); x.beginPath(); x.rect(150, h - 64, w - 150, 64); x.clip(); x.font = '500 24px "Hanken Grotesk", system-ui, sans-serif'; x.fillStyle = '#cfe6ff';
    const tick = T('Studio-Netz: alle Werte im grünen Bereich') + '   •   ' + T('Licht, Kameras und Sendetechnik überwacht') + '   •   ';
    const tw = x.measureText(tick).width, off = (time * 60) % tw; x.fillText(tick + tick, 170 - off, h - 31); x.restore();
    t.needsUpdate = true;
  }
  // Auswahl: ein Ort wird nach vorne gedreht, die Kamera fährt heran
  let spin = .2, orbit = .4, foc = -1, fk = 0, ring0 = 0;
  const CR = 27.5, CY = 11.5;
  const _hp = new THREE.Vector3();
  function wrapTo(target, cur) { const T2 = Math.PI * 2; return target + Math.round((cur - target) / T2) * T2; }
  return {
    group: G,
    enter() { foc = -1; fk = 0; },
    focus(i) { foc = i; },
    pick(ray) { const r = ray.intersectObjects(hits, false); return r.length ? r[0].object.userData.site : -1; },
    update(tau, time, dt = .016) {
      load(); loadMap();
      // ohne Auswahl dreht sich der Ring weiter, die Kamera kreist langsam; mit Auswahl steht der Ort vorne
      if (foc < 0) { spin += dt * .1; orbit += dt * .04; }
      else { const tgt = wrapTo(ang(foc) - Math.PI / 2 + orbit, spin); spin += (tgt - spin) * Math.min(1, dt * 2.6); }
      fk += ((foc >= 0 ? 1 : 0) - fk) * Math.min(1, dt * 2.2);
      RING.rotation.y = spin; flows.forEach((f, i) => f.update(time + i * .2, .22, 1));
      const wo = sm(tau, .3, 2.2); WM.u.uTime.value = time; WM.u.uOp.value = wo * (1 - .5 * fk); WM.u.uScale.value = innerHeight * Math.min(window.devicePixelRatio || 1, 1.5) * .5;
      arcFlows.forEach((f, i) => f.update(time + i * .31, .12, wo));
      pings.forEach(({ r, ph }) => { const u = (time * .45 + ph) % 1; r.scale.setScalar(.4 + 1.1 * u); r.material.opacity = .42 * (1 - u) * wo; });
      labs.forEach((l, i) => { const base = sm(tau, .6 + i * .2, 1.1 + i * .2); l.material.opacity = base * (foc < 0 || foc === i ? 1 : 1 - .75 * fk); });
      sites.forEach((g, i) => { g.userData.halo.material.opacity = foc === i ? .07 + .1 * fk * (.7 + .3 * Math.sin(time * 3)) : .07; });
      const bt = qrsBeat(time);
      A.qrs.forEach(q => { q.m.emissiveIntensity = q.b * (.45 + .9 * bt); });
      core.material.opacity = .25 + .45 * bt; core.scale.setScalar(1.8 + .8 * bt);
      A.beams.forEach(({ b, k }) => { b.rotation.set(-.35 + Math.sin(time * .7 + k * 1.1) * .32, 0, Math.sin(time * .55 + k * 2.1) * .5); b.material.opacity = .2 + .1 * Math.sin(time * 2 + k); });
      A.led.forEach(l => { l.m.emissiveIntensity = l.b * (Math.sin(time * l.f + l.ph) > -.2 ? 1 : .15); });
      if (A.kalt) A.kalt.m.emissiveIntensity = A.kalt.b * (.7 + .3 * Math.sin(time * 1.3));
      if (A.heli) A.heli.m.emissiveIntensity = A.heli.b * (.4 + .6 * (Math.sin(time * 3) > 0 ? 1 : .3));
      A.blink.forEach(o => { const p = (time * o.f) % 1; o.d.material.opacity = p < o.on ? 1 : .08; });
      A.spin.forEach(o => { o.o.rotation.y = time * o.v; });
      A.swing.forEach(o => { o.o.rotation.y = o.b + Math.sin(time * o.f + o.ph) * o.a; });
      A.steam.forEach(f => f(time));
      if (A.flame) { const f = .85 + .2 * Math.sin(time * 13) + .12 * Math.sin(time * 7.3); A.flame[0].scale.set(.7 * f, 1.1 * f, 1); A.flame[1].scale.setScalar(.4 * f); }
      if (A.vit) { A.vit.material.opacity = .25 + .45 * bt; }
      if (A.crane) A.crane.rotation.y = Math.sin(time * .22) * .55;
      if (A.banner) A.banner.rotation.y = time * .25;
      A.waves.forEach(w => w.offset.set(time * .01, time * .035));
      if (A.air) A.air.m.material.color.setScalar(.55 + .45 * (Math.sin(time * 2.2) * .5 + .5));
      const fr = Math.floor(time * 30); if (fr !== ring0) { ring0 = fr; if (A.led1) drawLed(time); if (A.scr && fr % 2 === 0) drawScreen(time); if (A.tv && fr % 2 === 1) drawTv(time); }
    },
    cam(tau, time) {
      const p = V(Math.sin(orbit) * CR, CY, Math.cos(orbit) * CR), l = V(0, 1.1, 0), asp0 = innerWidth / innerHeight;
      if (asp0 > 1.15) { const pan = V(Math.cos(orbit), 0, -Math.sin(orbit)).multiplyScalar(-6.5 * Math.min(1.3, asp0 / 1.6)); p.add(pan); l.add(pan); } // Ring rechts vom Textfeld
      if (fk > .001) {
        const e = sm(fk, 0, 1), out = V(Math.sin(orbit), 0, Math.cos(orbit)), right = V(Math.cos(orbit), 0, -Math.sin(orbit)), asp = innerWidth / innerHeight;
        const P = out.clone().multiplyScalar(R), fp = P.clone().addScaledVector(out, asp < .8 ? 10.5 : 10.8); fp.y = asp < .8 ? 6.6 : 6.4;
        const fl = P.clone(); fl.y = asp < .8 ? .6 : 1.4; if (asp > 1.15) fl.addScaledVector(right, -3.4 * Math.min(1.3, asp / 1.6));
        p.lerp(fp, e); l.lerp(fl, e);
      }
      return { p, l };
    }
  };
}

/* ---------- Motor ---------- */
// Szenen: -1 = Startseite (Kabel), 0 = Einleitung, 1..7 = Stationen.
// Start → Einleitung: ins Kabelende gezogen + Sprung in Lichtgeschwindigkeit. Zwischen Stationen: ruhige Überleitung (Platzhalter).
export function createReise(canvas, { onFade, onStation, onHome } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true; // für den Röntgen-Scan
  const FOG = .032;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.navy); scene.fog = new THREE.FogExp2(C.navy, FOG);
  const hemi = new THREE.HemisphereLight(0x5a78c8, 0x05070d, .5); scene.add(hemi); const amb = new THREE.AmbientLight(0x6f8fd0, .15); scene.add(amb);
  const moon = new THREE.DirectionalLight(0xa9c3f2, .8); moon.position.set(-8, 14, 10); scene.add(moon);
  const cam = new THREE.PerspectiveCamera(50, 1, .02, 260); scene.add(cam);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const home = stHome(scene, env);
  const scenes = [home, ...[stIntro, stUnsichtbar, stQuelle, stNerven].map(f => f(scene, env)), ...stFootprintPair(scene, env), ...[stLeitstand, stUeberall].map(f => f(scene, env))];
  scenes.forEach(s => { if (s.setCam) s.setCam(cam); });
  scenes.forEach(s => { s.group.visible = false; });
  const SC = i => scenes[i + 1];
  const MOOD = [{ bg: 0x030814, a: 0x1b4fd0, b: 0x4a2fb0 }, { bg: 0x050d1a, a: 0x3ee0d2, b: 0x9b7bff }, { bg: 0x070a1f, a: 0x4d6bff, b: 0xffb347 }, { bg: 0x0d1430, a: 0x5a6cff, b: 0xff8a4a }, { bg: 0x0a0822, a: 0x9b7bff, b: 0x3ee0d2 }, { bg: 0x050f20, a: 0x4d93ff, b: 0xb9a8ff }, { bg: 0x120c16, a: 0xffb347, b: 0xff4d5e }, { bg: 0x03130f, a: 0x34e07a, b: 0x3ee0d2 }, { bg: 0x0b0820, a: 0xff5fd2, b: 0x5fe8ff }];
  const MD = i => MOOD[i + 1];
  const neb = canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const nebA = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: neb, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); const nebB = new THREE.Mesh(nebA.geometry, nebA.material.clone());
  nebA.position.set(-28, 10, -90); nebA.scale.set(120, 80, 1); nebB.position.set(34, -6, -95); nebB.scale.set(110, 70, 1); cam.add(nebA); cam.add(nebB);
  const tmp = new THREE.Color();
  function mood(from, to, k, time) {
    const lc = (h1, h2, out) => out.setHex(h1).lerp(tmp.setHex(h2), k);
    lc(from.bg, to.bg, scene.background); scene.fog.color.copy(scene.background);
    lc(from.a, to.a, nebA.material.color); lc(from.b, to.b, nebB.material.color);
    nebA.material.opacity = .16 + .04 * Math.sin(time * .4); nebB.material.opacity = .13 + .04 * Math.sin(time * .33 + 1); nebA.position.x = -28 + Math.sin(time * .07) * 6; nebB.position.x = 34 + Math.cos(time * .06) * 6;
  }
  // Lichtgeschwindigkeit: Sterne werden zu Streifen
  const WN = 380, wPos = new Float32Array(WN * 6), wCol = new Float32Array(WN * 6), wSeed = [];
  const wPal = [C.core, C.cyan, C.teal, C.ice, C.violet, C.volt].map(h => new THREE.Color(h));
  for (let i = 0; i < WN; i++) { const a = Math.random() * Math.PI * 2, r = .5 + Math.pow(Math.random(), .7) * 7.5; wSeed.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -2 - Math.random() * 78, l: .25 + Math.random() * .6 }); const c = wPal[i % 6]; wCol.set([c.r, c.g, c.b, c.r * .15, c.g * .15, c.b * .15], i * 6); }
  const wGeo = new THREE.BufferGeometry(); wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3)); wGeo.setAttribute('color', new THREE.BufferAttribute(wCol, 3));
  const warp = new THREE.LineSegments(wGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
  warp.renderOrder = 20; warp.frustumCulled = false; cam.add(warp);
  function warpUpdate(w, dt) {
    warp.visible = w > .002; if (!warp.visible) return; warp.material.opacity = Math.min(.9, .25 + w);
    const v = 6 + 170 * w;
    for (let i = 0; i < WN; i++) { const s = wSeed[i]; s.z += v * dt; if (s.z > -1) s.z -= 79; const L = s.l * (1 + 40 * w * w); wPos.set([s.x, s.y, s.z, s.x, s.y, s.z - L], i * 6); }
    wGeo.attributes.position.needsUpdate = true;
  }
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 600;
  let composer = null, bloom = null;
  if (!mobile) { composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .75, .45, .3); composer.addPass(bloom); composer.addPass(new OutputPass()); }
  // Stationen 01–07: insgesamt heller (mehr Licht, weniger Nebel, hellerer Grund), dafür weniger Überstrahlen der Lichter
  let lift = 0; const LIFT_BG = new THREE.Color(0x24406e);
  const head = new THREE.DirectionalLight(0xdfe9ff, 0); head.position.set(.3, .5, 1); cam.add(head); head.target.position.set(0, 0, -1); cam.add(head.target); // Licht von vorne, damit Maschinen und Gebäude sichtbar sind
  let W = 1, H = 1, baseFov = 50, time = 0, last = 0, raf = 0, running = false;
  let cur = null, curIdx = -9, tau = 0, tr = null, queued = null, cut = 0;
  // Automatische Qualität: Läuft die Reise auf einem Gerät zu langsam (im Mittel unter ca. 38 Bildern/s), wird die Auflösung
  // schrittweise verringert und zuletzt das Leuchten (Bloom) abgeschaltet. Nur nach unten, damit nichts hin und her springt.
  const QK = [1, .85, .7, .6]; let q = 0, qn = 0, qt = 0, qskip = 60;
  function govern(dt) { if (qskip > 0) { qskip--; return; } qn++; qt += dt; if (qn < 90) return; const avg = qt / qn; qn = 0; qt = 0; if (avg > 1 / 38 && q < 4) { q++; resize(); } }
  function resize() { const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); CAMA = W / H; const dpr = Math.max(.6, Math.min(window.devicePixelRatio || 1, 1.5) * QK[Math.min(q, 3)]); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); if (composer) { composer.setPixelRatio(dpr); composer.setSize(W, H); } cam.aspect = W / H; baseFov = W / H < .8 ? 64 : 50; cam.fov = baseFov; if (W / H < .8) cam.setViewOffset(W, H, 0, H * .17, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); LINEMATS.forEach(m => m.resolution.set(W * dpr, H * dpr)); }
  function show(idx) { qskip = 60; scenes.forEach(s => { s.group.visible = false; }); curIdx = idx; cur = SC(idx); cur.cont = false; cur.group.visible = true; tau = cur.startTau || 0; if (idx === -1) home.pull = 0; if (cur.enter) cur.enter(); if (onStation) onStation(idx); }
  const look = new THREE.Vector3(), fwd = new THREE.Vector3(), prj = new THREE.Vector3();
  // Zeiger (Maus/Finger) für die Startseite: Wellen biegen sich hin, Antippen schickt einen Herzschlag
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), 26), hitP = new THREE.Vector3();
  const ptr = { on: 0, tgt: 0, x: 0, y: 0, taps: [], tap: false }; home.ptr = ptr;
  const setN = e => ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  const skip = e => e.target && e.target.closest && e.target.closest('a,button,input,textarea,select,.mnav,.fcard');
  window.addEventListener('pointermove', e => { setN(e); ptr.tgt = 1; }, { passive: true });
  window.addEventListener('pointerdown', e => { setN(e); if (!skip(e)) ptr.tap = true; ptr.tgt = 1; }, { passive: true });
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr.tgt = 0; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.tgt = 0; });
  function render(dt) {
    if (!cur) return;
    tau += dt;
    let w = 0, off = 0, fovX = 0, fogX = 0, mFrom = MD(curIdx), mTo = MD(curIdx), mk = 0, veil = 0;
    if (tr) {
      tr.t += dt; const s = clamp(tr.t / tr.dur, 0, 1), SW = tr.sw;
      if (!tr.switched && s >= SW) { tr.switched = true; show(tr.to); }
      mFrom = MD(tr.from); mTo = MD(tr.to);
      if (tr.kind === 'same') { mk = sm(s, 0, 1); }
      else if (tr.kind === 'dive') {
        if (!tr.switched) { home.pull = s / SW; w = sm(home.q(), .52, .74); fovX = 30 * w; }
        else { const v = (s - SW) / (1 - SW), e = 1 - v; w = e * e; off = -w * 11; fovX = 30 * w; fogX = .12 * w; }
        mk = sm(s, .6, .95); veil = clamp(1 - Math.abs(s - SW) / .05, 0, 1) * .75;
        if (!tr.switched) { const pe = home.q(); veil = Math.max(veil, Math.pow(clamp(1 - Math.abs(pe - .47) / .07, 0, 1), 1.5) * .8); }
      } else {
        const b = s < SW ? sm(s / SW, 0, 1) : 1 - sm((s - SW) / (1 - SW), 0, 1);
        off = (s < SW ? 1 : -1) * b * 3.5 * tr.dir; fovX = 9 * b; fogX = .2 * Math.pow(b, 1.5); mk = sm(s, .25, .75);
        veil = Math.pow(clamp(1 - Math.abs(s - SW) / .2, 0, 1), 2) * .85;
      }
      if (s >= 1) { tr = null; if (queued !== null) { const q = queued; queued = null; begin(q.idx, q.mode); } }
    }
    if (cut > 0) { cut = Math.max(0, cut - dt / .55); veil = Math.max(veil, cut); }
    if (!tr && cur.fx) { w = Math.max(w, cur.fx.warp || 0); veil = Math.max(veil, cur.fx.veil || 0); fovX += cur.fx.fov || 0; }
    mood(mFrom, mTo, mk, time);
    lift += ((curIdx >= 1 ? 1 : 0) - lift) * Math.min(1, dt * 3);
    scene.background.lerp(LIFT_BG, .12 * lift); scene.fog.color.copy(scene.background);
    const dimK = 1 - ((cur && cur.fx && cur.fx.dim) || 0) * .8; hemi.intensity = (.5 + .9 * lift) * dimK; amb.intensity = (.15 + .35 * lift) * dimK; moon.intensity = (.8 + .8 * lift) * dimK; head.intensity = 1.1 * lift * dimK;
    const envOn = curIdx >= 1 ? env : null; if (scene.environment !== envOn) scene.environment = envOn; scene.environmentIntensity = .45 * lift;
    // Weiche Bildabstimmung (wie bei Fotos): dunkle Bereiche heller, grelle Lichter sanft abgefangen – Laptop und Handy
    const tm = curIdx >= 1 ? THREE.NeutralToneMapping : THREE.NoToneMapping; if (renderer.toneMapping !== tm) renderer.toneMapping = tm; renderer.toneMappingExposure = 1 + .55 * lift;
    if (bloom) { bloom.strength = .75 - .37 * lift; bloom.threshold = .3 + .35 * lift; }
    cur.update(tau, time, dt); const c = (typeof QRS_PREVIEW !== 'undefined' && window.__qrsCam && window.__qrsCam(tau, time)) || cur.cam(tau, time);
    cam.position.copy(c.p); look.copy(c.l);
    if (W / H < .8 && !cur.noPullback) { fwd.copy(look).sub(cam.position); const d = fwd.length(); fwd.normalize(); cam.position.addScaledVector(fwd, -Math.min(d * .42, 9)); }
    if (off !== 0) { fwd.copy(look).sub(cam.position).normalize(); cam.position.addScaledVector(fwd, off); look.addScaledVector(fwd, off); }
    if (tr && tr.kind === 'same') { const e = sm(clamp(tr.t / tr.dur, 0, 1), 0, 1); cam.position.lerpVectors(tr.p0, cam.position, e); look.lerpVectors(tr.l0, look, e); }
    cam.lookAt(look);
    const fov = baseFov + fovX; if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    scene.fog.density = FOG * (1 - .45 * lift) + fogX;
    warpUpdate(w, dt);
    if (composer && q < 4) composer.render(); else renderer.render(scene, cam);
    if (onFade) onFade(veil);
    if (cur === home) {
      ray.setFromCamera(ndc, cam); if (ray.ray.intersectPlane(wall, hitP)) { ptr.x = hitP.x; ptr.y = hitP.y; }
      ptr.on += (ptr.tgt * (home.pull > 0 ? 0 : 1) - ptr.on) * Math.min(1, dt * 4);
      if (ptr.tap && home.pull <= 0) ptr.taps.push({ x: ptr.x, y: clamp(ptr.y, -1.2, 2), t0: time }); ptr.tap = false;
      while (ptr.taps.length && time - ptr.taps[0].t0 > 2.6) ptr.taps.shift();
    }
    if (cur === home) { const e = home.takeEvent(); if (e && onHome) { prj.copy(home.anchor).project(cam); onHome({ ...e, x: (prj.x + 1) / 2 * W, y: (1 - prj.y) / 2 * H }); } }
  }
  function begin(idx, mode) {
    if (mode === 'init' || mode === 'cut' || !cur) { show(idx); cut = mode === 'cut' ? 1 : 0; return; }
    if (idx === curIdx) return;
    if (mode === 'dive') { tr = { kind: 'dive', from: -1, to: idx, t: 0, dur: 3.9, sw: .8, dir: 1, switched: false }; return; }
    // 04 Footprint ↔ 05 Erkennen: dieselbe Pumpe – kein Stationswechsel, die Kamera gleitet einfach weiter
    if ((curIdx === 4 && idx === 5) || (curIdx === 5 && idx === 4)) { const p0 = cam.position.clone(), l0 = look.clone(), from = curIdx; show(idx); cur.cont = true; if (idx === 4) tau = 3.6; tr = { kind: 'same', from, to: idx, t: 0, dur: 1.8, sw: 0, dir: 1, switched: true, p0, l0 }; return; }
    tr = { kind: 'glide', from: curIdx, to: idx, t: 0, dur: mode === 'jump' ? .8 : 1.25, sw: .5, dir: idx > curIdx ? 1 : -1, switched: false };
  }
  function frame(now) { raf = 0; if (!running) return; const dt = (last ? Math.min(.1, (now - last) / 1000) : .016); last = now; time += dt; render(dt); if (dt < .1) govern(dt); raf = requestAnimationFrame(frame); }
  if (typeof QRS_PREVIEW !== 'undefined') window.__qrsDbg = { step: dt => { time += dt; render(dt); }, restart: () => { tau = cur ? (cur.startTau || 0) : 0; tr = null; }, stop: () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }, quality: () => ({ q, dpr: renderer.getPixelRatio(), bloom: !!composer && q < 4 }), govern: dt => govern(dt) };
  return {
    count: scenes.length - 1, resize,
    // mode: 'init' (Start ohne Schleier), 'dive' (Startseite → Einleitung), 'glide' (ein Wisch), 'jump' (Leiste), 'cut' (direkt)
    goTo(idx, { mode = 'glide' } = {}) {
      if (tr) { if (!tr.switched && tr.kind !== 'dive' && mode !== 'cut') { tr.to = idx; tr.dir = idx >= tr.from ? 1 : -1; } else if (mode === 'cut') { tr = null; begin(idx, 'cut'); } else queued = { idx, mode }; return; }
      begin(idx, mode);
    },
    busy() { return !!tr; },
    // Station 06: Ansicht der Bildschirme (0 Vergangenheit, 1 Gegenwart, 2 Zukunft); Station 07: Einsatzort auswählen / anklicken
    view(k) { scenes.forEach(s => { if (s.view) s.view(k); }); },
    focus(i) { const s = SC(7); if (s && s.focus) s.focus(i); },
    pickScreen(x, y) { if (curIdx !== 6 || tr || !cur.pickScreen) return false; const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); return cur.pickScreen(ray); },
    pick(x, y) { if (curIdx !== 7 || tr || !cur.pick) return -1; const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); return cur.pick(ray); },
    start() { if (running) return; running = true; last = 0; qskip = 30; raf = requestAnimationFrame(frame); },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    step(dt) { time += dt; render(dt); }, restartStation() { tau = cur ? (cur.startTau || 0) : 0; tr = null; },
    current() { return curIdx; }
  };
}
