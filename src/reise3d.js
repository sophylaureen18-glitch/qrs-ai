/* QRS.AI – 3D-Reise (Quelle). Wird mit esbuild zu /assets/reise-3d.js gebündelt (siehe src/README.md).
   Eine Station = ein Abschnitt der Scrollstrecke. Fortschritt s: Station k belegt [k, k+1).
   Die Kamera folgt dem Scrollen gedämpft; Sprünge (Stationsleiste) setzen sie direkt. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const C = { violet: 0x9b7bff, magenta: 0xff5fd2, amber: 0xffb347, coral: 0xff7a59, cyan: 0x5fe8ff, navy: 0x050d1a, deep: 0x0b1b33, teal: 0x3ee0d2, volt: 0x4d93ff, ice: 0xcfe6ff, ok: 0x34e07a, warn: 0xffcc33, alarm: 0xff4d5e, lamp: 0xffd27a, core: 0xe6fffb };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- Hilfen ---------- */
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function streakTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#04101f'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const y = Math.random() * 256, w = 6 + Math.random() * 60, X = Math.random() * 256, a = .15 + Math.random() * .5;
    const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, 'rgba(62,224,210,0)'); g.addColorStop(.5, `rgba(${Math.random() < .3 ? '207,230,255' : '62,224,210'},${a})`); g.addColorStop(1, 'rgba(62,224,210,0)');
    x.fillStyle = g; x.fillRect(X, y, w, 1 + Math.random() * 2); }
  for (let i = 0; i < 26; i++) { const y = Math.random() * 256, w = 10 + Math.random() * 50, X = Math.random() * 256; const col = Math.random() < .6 ? '155,123,255' : '255,95,210';
    const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},${.25 + Math.random() * .4})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X, y, w, 1 + Math.random() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = { tex: null };
function pointsMat(color, size, opacity = 1) {
  if (!DOT.tex) DOT.tex = dotTexture();
  return new THREE.PointsMaterial({ color, size, map: DOT.tex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
}
const solidMat = () => new THREE.MeshStandardMaterial({ color: 0x0a1830, roughness: .9, metalness: .1, emissive: 0x02070f });
function edges(geo, color = C.ice, opacity = .35) {
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}
function box(w, h, d, x, y, z, parent, edgeCol = C.ice, edgeOp = .35) {
  const g = new THREE.BoxGeometry(w, h, d), grp = new THREE.Group();
  const m = new THREE.Mesh(g, solidMat()); grp.add(m); const e = edges(g, edgeCol, edgeOp); grp.add(e);
  grp.position.set(x, y, z); parent.add(grp); grp.userData = { mesh: m, edge: e }; return grp;
}
function glowMat(color, opacity = 1) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }); }
function lineFrom(points, color, opacity = 1) {
  const g = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}
function tube(points, r, color, opacity = 1) {
  const curve = new THREE.CatmullRomCurve3(points);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, r, 8, false), glowMat(color, opacity)); m.userData.curve = curve; return m;
}
function ground(parent, size = 80, op = .07) {
  const gh = new THREE.GridHelper(size, size / 2, C.volt, C.volt); gh.material.transparent = true; gh.material.opacity = op; parent.add(gh); return gh;
}
// Fließender Strom entlang einer Kurve
function flow(curve, n, color, size, parent) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, pointsMat(color, size)); parent.add(p);
  const off = Array.from({ length: n }, (_, i) => i / n);
  return { p, update(time, speed = .12, on = 1) { for (let i = 0; i < n; i++) { const u = (off[i] + time * speed) % 1; const v = curve.getPointAt(u); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } geo.attributes.position.needsUpdate = true; p.material.opacity = on; } };
}

/* ---------- Stationen ---------- */
function stEinstieg(scene) {
  const G = new THREE.Group(); scene.add(G);
  const N = 520, strands = [];
  const cols = [C.teal, C.volt, C.ice];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const pts = new THREE.Points(geo, pointsMat(cols[i], i === 0 ? .16 : .12, i === 0 ? 1 : .8)); G.add(pts); strands.push(pts);
  }
  // Tunnel (innen)
  const tex = streakTexture(); tex.repeat.set(3, 6);
  const tunMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true, opacity: 0, color: 0xffffff, depthWrite: false });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 90, 40, 1, true), tunMat);
  tunnel.rotation.x = Math.PI / 2; tunnel.position.set(0, 0, -50); G.add(tunnel);
  const rings = []; for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.3, .03, 8, 64), glowMat(i % 2 ? C.violet : C.teal, 0)); r.position.z = -10 - i * 14; G.add(r); rings.push(r); }
  const SP = 900, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(SP * 3), sSeed = [];
  for (let i = 0; i < SP; i++) { const a = Math.random() * Math.PI * 2, rr = .2 + Math.random() * 1.1; sSeed.push([Math.cos(a) * rr, Math.sin(a) * rr, Math.random()]); }
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sparks = new THREE.Points(sGeo, pointsMat(0xffffff, .05, 0)); G.add(sparks);
  { const cols = new Float32Array(SP * 3), pal = [new THREE.Color(C.core), new THREE.Color(C.cyan), new THREE.Color(C.violet), new THREE.Color(C.magenta)]; for (let i = 0; i < SP; i++) { const c = pal[i % 7 === 0 ? 3 : i % 3]; cols.set([c.r, c.g, c.b], i * 3); } sGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); sparks.material.vertexColors = true; }
  const FORK = -6;
  function strandPos(i, u, t, time) {
    const z = lerp(26, -40, u);
    const ph = i * 2 * Math.PI / 3;
    // A: Sinuswellen nebeneinander
    const sx = (i - 1) * 1.6, sy = 1.25 * Math.sin(z * .55 + ph - time * 2.2);
    // B: zum Knäuel verdreht
    const m1 = sm(t, .05, .42), r = .42 + .12 * Math.sin(time * 2.4 + u * 9);
    const hx = r * Math.cos(z * 1.4 + ph + time * 1.2), hy = r * Math.sin(z * 1.4 + ph + time * 1.2);
    let x = lerp(sx, hx, m1), y = lerp(sy, hy, m1);
    // C: Gabel – hinter dem Gabelpunkt laufen die Stränge auseinander
    const m2 = sm(t, .38, .62);
    if (z < FORK) { const d = FORK - z; x += (i - 1) * m2 * .09 * d * d; y += (i === 0 ? 0 : .025 * d * d * m2 * (i === 1 ? 1 : -1)); }
    return [x, y, z];
  }
  return {
    group: G,
    update(t, time) {
      for (let i = 0; i < 3; i++) { const a = strands[i].geometry.attributes.position.array;
        for (let j = 0; j < N; j++) { const p = strandPos(i, j / (N - 1), t, time); a[j * 3] = p[0]; a[j * 3 + 1] = p[1]; a[j * 3 + 2] = p[2]; }
        strands[i].geometry.attributes.position.needsUpdate = true;
        strands[i].material.opacity = (i === 0 ? 1 : .85) * (1 - sm(t, .78, .9) * (i === 0 ? .2 : 1)); }
      const tin = sm(t, .6, .78); tunMat.opacity = tin; tex.offset.y = -time * .9; tex.offset.x = time * .05;
      const beat = (time % .9) / .9;
      rings.forEach((r, i) => { r.position.z = -6 - ((i * 14 + beat * 14 + time * 6) % 70); r.material.opacity = tin * (.35 + .5 * Math.exp(-beat * 5)); });
      sparks.material.opacity = tin;
      for (let i = 0; i < SP; i++) { const s = sSeed[i]; const z = -((s[2] * 80 + time * 28) % 80) + 4; sPos[i * 3] = s[0]; sPos[i * 3 + 1] = s[1]; sPos[i * 3 + 2] = z; }
      sGeo.attributes.position.needsUpdate = true;
    },
    cam(t) {
      // ruhig nach vorn, dann in den mittleren Strang hinein
      const p = t < .6 ? V(lerp(2.2, .4, sm(t, 0, .6)), lerp(2.4, .6, sm(t, 0, .6)), lerp(16, 2, sm(t, 0, .6)))
        : V(lerp(.4, 0, sm(t, .6, .75)), lerp(.6, 0, sm(t, .6, .75)), lerp(2, -40, sm(t, .62, 1)));
      const l = t < .6 ? V(0, 0, -8) : V(0, 0, p.z - 10);
      return { p, l };
    }
  };
}

function windowsOn(building, w, h, d, rows, cols, parent, lamp) {
  const wins = []; const mat = () => new THREE.MeshBasicMaterial({ color: C.lamp, transparent: true, opacity: .75 });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w / cols * .5, h / rows * .42), mat());
    m.position.set(-w / 2 + (c + .5) * w / cols, -h / 2 + (r + .55) * h / rows, d / 2 + .01); building.add(m); wins.push(m);
  }
  return wins;
}
function stFabrik(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 80, .1);
  const hall = box(10, 3.4, 6, 0, 1.7, -3, G); const office = box(4, 6, 4, -8, 3, -6, G); const shed = box(5, 2.6, 4, 8, 1.3, -7, G); const tower = box(1.4, 9, 1.4, 4, 4.5, -11, G);
  const wHall = windowsOn(hall, 10, 3.4, 6, 2, 8); const wOff = windowsOn(office, 4, 6, 4, 4, 3); const wShed = windowsOn(shed, 5, 2.6, 4, 1, 4);
  const cab = box(.9, 1.9, .5, -2.2, .95, 2.6, G, C.teal, .7);
  // Welle über dem Verteilerschrank
  const n = 160, wg = new THREE.BufferGeometry(), wp = new Float32Array(n * 3); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
  const wave = new THREE.Line(wg, new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: 1 })); G.add(wave);
  const wcol = new THREE.Color();
  return {
    group: G,
    update(t, time) {
      const dist = sm(t, .15, .6);
      for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -3.6 + u * 2.8;
        let y = Math.sin(u * Math.PI * 4 - time * 3) * .32;
        y += dist * (.16 * Math.sin(u * Math.PI * 28 - time * 7) + .1 * Math.sin(u * Math.PI * 15 + time * 5)); y = clamp(y, -.5, .5) * (1 - .25 * dist);
        wp[i * 3] = x; wp[i * 3 + 1] = 2.75 + y; wp[i * 3 + 2] = 2.6; }
      wg.attributes.position.needsUpdate = true; wave.material.color.copy(wcol.setHex(C.teal).lerp(new THREE.Color(C.warn), dist));
      const flick = sm(t, .3, .55) * (1 - sm(t, .7, .78));
      const dark = sm(t, .72, .82);
      wHall.forEach((w, i) => { w.material.opacity = (.75 - .45 * flick * (.5 + .5 * Math.sin(time * 9 + i * 1.7))) * (1 - dark * .95); w.material.color.setHex(flick > .2 && i % 3 === 0 ? C.coral : C.lamp); });
      wShed.forEach((w, i) => { w.material.opacity = .7 - .3 * flick * (.5 + .5 * Math.sin(time * 7 + i)); });
      wOff.forEach((w, i) => { w.material.opacity = .55 + .15 * Math.sin(i * 3.1); if (i % 4 === 1) w.material.color.setHex(C.cyan); });
      hall.userData.edge.material.opacity = .35 - .2 * dark;
    },
    cam(t) { const e = sm(t, 0, 1); return { p: V(lerp(-13, -3.4, e), lerp(8, 3.2, e), lerp(17, 7.5, e)), l: V(lerp(0, -2.4, e), lerp(1.5, 1.8, e), lerp(-3, 1.2, e)) }; }
  };
}

function stQuelle(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 60);
  box(2.6, 2.4, 1.8, 0, 1.2, 0, G, C.ice, .45);
  for (let i = 0; i < 6; i++) box(.08, 1.7, .35, -1.1 + i * .44, 1.2, 1.08, G, C.ice, .3); // Kühlrippen
  for (const z of [-4.2, 4.2]) { const g = new THREE.Group(); const cyl = new THREE.CylinderGeometry(.9, .9, 3.2, 24); const m = new THREE.Mesh(cyl, solidMat()); m.rotation.z = Math.PI / 2; g.add(m); const e = edges(cyl, C.ice, .3); e.rotation.z = Math.PI / 2; g.add(e); g.position.set(-4.5, .9, z); G.add(g);
    const fe = tube([V(-2.9, .9, z), V(-1.8, .9, z * .6), V(-1.3, 1, z * .3)], .05, C.amber, .7); G.add(fe);
    const heat = new THREE.Mesh(new THREE.TorusGeometry(.95, .025, 8, 48), glowMat(C.amber, .8)); heat.rotation.y = Math.PI / 2; heat.position.set(-4.5 + 1.62, .9, z); G.add(heat); }
  const cols = [C.teal, C.volt, C.violet], flows = [];
  for (let i = 0; i < 3; i++) { const o = (i - 1) * .32;
    const pts = [V(.6, 2.45, o), V(1.8, 3.1, o), V(4, 2.5, o), V(8, 2.4, o), V(16, 2.4, o)];
    const tb = tube(pts, .055, cols[i], .9); G.add(tb); flows.push(flow(tb.userData.curve, 46, C.core, .09, G)); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .09, 16, 64), new THREE.MeshStandardMaterial({ color: 0x14304f, emissive: C.teal, emissiveIntensity: 0, roughness: .4, metalness: .6 }));
  ring.rotation.y = Math.PI / 2; G.add(ring); ring.add(edges(new THREE.TorusGeometry(.62, .09, 8, 32), C.ice, .4));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.62, .02, 8, 64), glowMat(C.teal, 0)); halo.rotation.y = Math.PI / 2; G.add(halo);
  return {
    group: G,
    update(t, time) {
      flows.forEach((f, i) => f.update(time + i * .3, .14, 1));
      const k = sm(t, .2, .6); ring.position.set(lerp(7.5, 5.6, k), lerp(4.2, 2.42, k), lerp(1.6, 0, k));
      const on = sm(t, .6, .75); ring.material.emissiveIntensity = on * (1.4 + .5 * Math.sin(time * 6.8));
      halo.position.copy(ring.position); const hs = 1 + ((time * .9) % 1) * .9; halo.scale.setScalar(hs); halo.material.opacity = on * (1 - (hs - 1) / .9) * .8;
    },
    cam(t) { const e = sm(t, 0, 1); return { p: V(lerp(-3, 2.6, e), lerp(5.5, 3.4, e), lerp(12, 6.6, e)), l: V(lerp(1, 5.2, e), lerp(1.6, 2.4, e), 0) }; }
  };
}

function stNerven(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 60, .08);
  const shell = edges(new THREE.BoxGeometry(18, 9, 12), C.volt, .18); shell.position.y = 4.5; G.add(shell);
  // Verzweigtes Netz (deterministisch)
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const segs = [], nodes = [];
  function grow(p, dir, len, depth, d0) {
    const q = p.clone().add(dir.clone().multiplyScalar(len)); segs.push([p, q, d0 + len]); nodes.push([q, d0 + len]);
    if (depth === 0) return;
    const kids = depth > 3 ? 2 : (R() < .6 ? 2 : 3);
    for (let k = 0; k < kids; k++) { const nd = dir.clone().add(V((R() - .5) * 1.6, (R() - .3) * .8, (R() - .5) * 1.6)).normalize(); grow(q, nd, len * (.62 + R() * .25), depth - 1, d0 + len); }
  }
  grow(V(0, 0, 0), V(0, 1, 0), 2.2, 7, 0);
  const maxD = Math.max(...segs.map(s => s[2]));
  segs.sort((a, b) => a[2] - b[2]);
  const pos = new Float32Array(segs.length * 6); segs.forEach((s, i) => { pos.set([s[0].x, s[0].y, s[0].z, s[1].x, s[1].y, s[1].z], i * 6); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pal = [C.teal, C.cyan, C.volt, C.violet, C.magenta].map(h => new THREE.Color(h));
  const colAt = f => { const x = clamp(f, 0, .999) * (pal.length - 1), i = Math.floor(x); return pal[i].clone().lerp(pal[i + 1], x - i); };
  const vc = new Float32Array(segs.length * 6); segs.forEach((sg, i) => { const a = colAt((sg[2] - sg[0].distanceTo(sg[1])) / maxD), b = colAt(sg[2] / maxD); vc.set([a.r, a.g, a.b, b.r, b.g, b.b], i * 6); });
  lg.setAttribute('color', new THREE.BufferAttribute(vc, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .95 })); G.add(lines);
  const nGeo = new THREE.SphereGeometry(.09, 10, 8); nodes.sort((a, b) => a[1] - b[1]);
  const nodeMeshes = nodes.map(([p, d]) => { const m = new THREE.Mesh(nGeo, glowMat(colAt(d / maxD).getHex(), 0)); m.position.copy(p); G.add(m); return [m, d]; });
  return {
    group: G,
    update(t, time) {
      const f = sm(t, .02, .8), cnt = Math.floor(segs.length * f);
      lg.setDrawRange(0, cnt * 2);
      const nn = nodeMeshes.length * f;
      nodeMeshes.forEach(([m, d], i) => { const on = clamp(nn - i, 0, 1); m.material.opacity = on * (.65 + .35 * Math.sin(time * 5 + d * 3)); m.scale.setScalar(.6 + on * .8); });
    },
    cam(t) { const a = lerp(.6, 2.1, sm(t, 0, 1)); return { p: V(Math.sin(a) * 10.5, lerp(2.5, 8, sm(t, 0, 1)), Math.cos(a) * 10.5), l: V(0, lerp(2.5, 5, t), 0) }; }
  };
}

function pump(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const body = new THREE.CylinderGeometry(.7, .7, 1.6, 24); const m = new THREE.Mesh(body, solidMat()); m.rotation.z = Math.PI / 2; m.position.y = .8; g.add(m); const e = edges(body, C.ice, .4); e.rotation.z = Math.PI / 2; e.position.y = .8; g.add(e);
  box(1.1, .9, .9, 1.4, .55, 0, g, C.ice, .4); box(.5, .3, 1.8, -1.1, .4, 0, g, C.ice, .3);
  return g;
}
function signature(n, f, t) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -2.4 + u * 4.8, s = Math.sin(u * Math.PI * 4); a[i * 3] = x; a[i * 3 + 1] = f(u, s, t); a[i * 3 + 2] = 0; } return a; }
const healthy = (u, s) => s * .55 + .08 * Math.sin(u * Math.PI * 12);
const worn = (u, s, k) => healthy(u, s) * (1 + .28 * k * Math.sin(u * Math.PI * 1.5)) + k * .16 * Math.sin(u * Math.PI * 20);
function panel(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.2), new THREE.MeshBasicMaterial({ color: 0x0b2346, transparent: true, opacity: .45, depthWrite: false })); g.add(bg);
  const fr = edges(new THREE.PlaneGeometry(5.6, 2.2), C.volt, .5); g.add(fr); return g;
}
function stFootprint(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 50, .08); pump(G, 0, 0);
  const P = panel(G, 0, 3.1, -.4), n = 220;
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(signature(n, healthy), 3));
  const live = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: C.teal })); live.position.z = .05; P.add(live);
  const ghost = new THREE.Line(lg.clone(), new THREE.LineDashedMaterial({ color: 0xb9a8ff, dashSize: .12, gapSize: .08, transparent: true, opacity: 0 })); ghost.computeLineDistances(); ghost.position.z = .02; P.add(ghost);
  const flowCurve = new THREE.CatmullRomCurve3([V(-6, .4, 0), V(-1.6, .4, 0), V(-1.1, .4, 0)]); const fl = flow(flowCurve, 30, C.core, .14, G);
  return {
    group: G,
    update(t, time) {
      lg.setDrawRange(0, Math.floor(n * sm(t, .05, .55)));
      const imp = sm(t, .55, .85); ghost.material.opacity = imp * .9; ghost.position.z = .02 + (1 - imp) * .8; ghost.scale.setScalar(1 + (1 - imp) * .08);
      live.material.opacity = 1; fl.update(time, .3, 1);
    },
    cam(t) { const e = sm(t, 0, 1); return { p: V(lerp(-6, -1.2, e), lerp(3.5, 3.2, e), lerp(9, 6.2, e)), l: V(0, lerp(1.4, 2.9, e), 0) }; }
  };
}

function charger(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const b = box(.7, 1.8, .45, 0, .9, 0, g, C.ice, .45);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.45, .35), new THREE.MeshBasicMaterial({ color: C.ok })); screen.position.set(0, 1.4, .24); g.add(screen);
  const car = box(2.2, .7, 1.1, 0, .45, 1.6, g, C.volt, .35); car.rotation.y = .1;
  return { g, screen, edge: b.userData.edge };
}
function stErkennen(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 60, .08); pump(G, 0, 0);
  const P = panel(G, 0, 3.1, -.4), n = 220;
  const ghost = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(signature(n, healthy), 3)), new THREE.LineDashedMaterial({ color: C.ice, dashSize: .12, gapSize: .08, transparent: true, opacity: .9 })); ghost.computeLineDistances(); ghost.position.z = .02; P.add(ghost);
  const lg = new THREE.BufferGeometry(); const lp = signature(n, healthy); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const live = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: C.teal })); live.position.z = .05; P.add(live);
  // Lücke zwischen Fußabdruck und Messung
  const gap = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: C.warn, transparent: true, opacity: .0, side: THREE.DoubleSide, depthWrite: false })); gap.position.z = .03; P.add(gap);
  const gpos = new Float32Array((n - 1) * 18); gap.geometry.setAttribute('position', new THREE.BufferAttribute(gpos, 3));
  // Ladepark
  const ch = [charger(G, 9, -1), charger(G, 11, -1), charger(G, 13, -1)];
  const cab = new THREE.CatmullRomCurve3([V(4, .2, -3), V(9, .2, -3), V(13, .2, -3)]);
  const feeds = ch.map((c, i) => { const cv = new THREE.CatmullRomCurve3([V(9 + i * 2, .2, -3), V(9 + i * 2, .2, -1.6), V(9 + i * 2, .5, -1.2)]); return { tube: (() => { const tb = tube([V(9 + i * 2, .2, -3), V(9 + i * 2, .2, -1.6), V(9 + i * 2, .5, -1.25)], .04, C.teal, .8); G.add(tb); return tb; })(), fl: flow(cv, 8, C.core, .12, G) }; });
  const main = tube([V(4, .2, -3), V(9, .2, -3), V(13, .2, -3)], .05, C.teal, .8); G.add(main); const mf = flow(cab, 30, C.core, .13, G);
  const warnCol = new THREE.Color(C.warn), tealCol = new THREE.Color(C.teal);
  return {
    group: G,
    update(t, time) {
      const k = sm(t, .05, .45); const a = signature(n, (u, s) => worn(u, s, k)); lp.set(a); lg.attributes.position.needsUpdate = true;
      live.material.color.copy(tealCol).lerp(warnCol, k);
      const ga = ghost.geometry.attributes.position.array;
      for (let i = 0; i < n - 1; i++) { const o = i * 18, x1 = a[i * 3], x2 = a[(i + 1) * 3];
        gpos.set([x1, ga[i * 3 + 1], 0, x2, ga[(i + 1) * 3 + 1], 0, x1, a[i * 3 + 1], 0, x2, ga[(i + 1) * 3 + 1], 0, x2, a[(i + 1) * 3 + 1], 0, x1, a[i * 3 + 1], 0], o); }
      gap.geometry.attributes.position.needsUpdate = true; gap.material.opacity = .28 * k;
      const fault = sm(t, .6, .68);
      ch.forEach((c, i) => { const bad = i === 1 ? fault : 0; c.screen.material.color.setHex(bad > .5 ? C.alarm : C.ok); c.edge.material.color.setHex(bad > .5 ? C.alarm : C.ice); c.edge.material.opacity = .45 + bad * .4 * (.6 + .4 * Math.sin(time * 4)); });
      feeds.forEach((f, i) => { const off = i === 1 ? fault : 0; f.tube.material.opacity = .8 * (1 - off * .9); f.fl.update(time + i, .4, 1 - off); });
      mf.update(time, .15, 1);
    },
    cam(t) { const e = sm(t, .45, .7); return { p: V(lerp(-1.4, 8.2, e), lerp(3.4, 5.2, e), lerp(6.4, 9.5, e)), l: V(lerp(0, 11, e), lerp(2.8, .7, e), lerp(0, -1.2, e)) }; }
  };
}

function stLeitstand(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 60, .07);
  const lights = []; const st = (x, z, w, d, s) => { const b = box(w, .5, d, x, .25, z, G, C.volt, .45); const L = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), glowMat(s === 'a' ? C.alarm : s === 'w' ? C.warn : C.ok, 1)); L.position.set(x, .75, z); G.add(L); lights.push([L, s]); return b; };
  const links = [];
  const gx = [-6, -2, 2, 6]; gx.forEach(x => st(x, -9, 1.6, 1, 'o'));
  st(0, -5, 4.5, 1.2, 'o');
  const ux = [-7.5, -2.5, 2.5, 7.5]; ux.forEach((x, j) => st(x, -1, 2.4, 1, j === 1 ? 'w' : j === 2 ? 'a' : 'o'));
  ux.forEach((x, j) => [-1.5, -.5, .5, 1.5].forEach((o, m) => st(x + o * .95, 3.5, .7, .7, (j === 1 && m === 2) ? 'w' : (j === 2 && m === 0) ? 'a' : 'o')));
  gx.forEach(x => links.push(lineFrom([V(x, .3, -9), V(0, .3, -5)], C.teal, .5)));
  ux.forEach(x => links.push(lineFrom([V(0, .3, -5), V(x, .3, -1)], C.teal, .5)));
  ux.forEach(x => [-1.5, -.5, .5, 1.5].forEach(o => links.push(lineFrom([V(x, .3, -1), V(x + o * .95, .3, 3.5)], C.teal, .4))));
  links.forEach(l => G.add(l));
  return {
    group: G,
    update(t, time) { lights.forEach(([L, s], i) => { const p = s === 'a' ? .6 + .4 * Math.sin(time * 4) : 1; L.material.opacity = p; L.scale.setScalar(s === 'o' ? 1 : 1.25); }); },
    cam(t) { const e = sm(t, 0, .8); return { p: V(lerp(-10, 0, e), lerp(7, 19, e), lerp(14, 1.5, e)), l: V(0, 0, lerp(-2, -1.5, e)) }; }
  };
}

function stUeberall(scene) {
  const G = new THREE.Group(); scene.add(G); ground(G, 60, .06);
  const R = 8, sites = [];
  const at = i => { const a = i / 5 * Math.PI * 2; return V(Math.cos(a) * R, 0, Math.sin(a) * R); };
  // Bühne
  (() => { const g = new THREE.Group(); box(3.2, .3, 2, 0, .15, 0, g, C.ice, .4); [-1.5, 1.5].forEach(x => box(.12, 2.6, .12, x, 1.3, -.9, g, C.ice, .5)); box(3.2, .12, .12, 0, 2.6, -.9, g, C.ice, .5); [-1, 0, 1].forEach(x => { const s = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), glowMat(C.lamp, .9)); s.position.set(x, 2.45, -.9); g.add(s); }); sites.push(g); })();
  // TV-Studio
  (() => { const g = new THREE.Group(); box(2.4, 1.6, 2, 0, .8, 0, g, C.ice, .4); box(.5, .4, .7, 1.8, 1.3, 1, g, C.volt, .5); box(.06, 1.1, .06, 1.8, .55, 1, g, C.ice, .5); sites.push(g); })();
  // Rechenzentrum
  (() => { const g = new THREE.Group(); [-1, 0, 1].forEach(x => { const b = box(.7, 2.2, 1, x * .85, 1.1, 0, g, C.ice, .4); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.4, .05), glowMat(C.teal, .9)); l.position.set(0, -.8 + k * .3, .51); b.add(l); } }); sites.push(g); })();
  // Baustelle (Kran)
  (() => { const g = new THREE.Group(); box(.25, 4, .25, 0, 2, 0, g, C.warn, .6); box(4, .2, .2, 1.2, 4, 0, g, C.warn, .6); g.add(lineFrom([V(2.8, 4, 0), V(2.8, 1.8, 0)], C.ice, .6)); box(.6, .4, .6, 2.8, 1.6, 0, g, C.ice, .4); sites.push(g); })();
  // Bohrinsel
  (() => { const g = new THREE.Group(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => box(.15, 2, .15, x, 1, z, g, C.ice, .5)); box(2.6, .25, 2.6, 0, 2.1, 0, g, C.ice, .45); box(.3, 1.6, .3, .6, 3, .4, g, C.ice, .45); const sea = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ color: C.volt, transparent: true, opacity: .12, depthWrite: false })); sea.rotation.x = -Math.PI / 2; sea.position.y = .05; g.add(sea); sites.push(g); })();
  const siteCol = [C.magenta, C.violet, C.cyan, C.amber, C.volt];
  sites.forEach((g, i) => { g.position.copy(at(i)); g.lookAt(0, 0, 0); G.add(g); g.traverse(o => { if (o.isLineSegments) o.material.color.setHex(siteCol[i]); }); const halo = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), glowMat(siteCol[i], .12)); halo.rotation.x = -Math.PI / 2; halo.position.y = .03; g.add(halo); });
  const links = []; for (let i = 0; i < 5; i++) { const a = at(i), b = at((i + 1) % 5); const tb = tube([V(a.x, .3, a.z), V((a.x + b.x) * .3, .3, (a.z + b.z) * .3), V(b.x, .3, b.z)], .04, C.teal, .7); G.add(tb); links.push(flow(tb.userData.curve, 14, C.core, .13, G)); const s = tube([V(a.x, .3, a.z), V(a.x * .4, .3, a.z * .4), V(0, .3, 0)], .03, [C.magenta, C.violet, C.cyan, C.amber, C.volt][i], .55); G.add(s); }
  // Abschluss: großer Puls
  const n = 260, pg = new THREE.BufferGeometry(), pp = new Float32Array(n * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const g2 = (u, s) => Math.exp(-(u * u) / (2 * s * s));
  for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -6 + u * 12; const k = (x - .4) / .22; const y = .9 * (-.22 * g2(k + 2.3, .9) + g2(k, .75) - .36 * g2(k - 2.1, .95)) * 1.6; pp[i * 3] = x; pp[i * 3 + 1] = 3 + y; pp[i * 3 + 2] = 0; }
  const pulse = new THREE.Line(pg, new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: 0 })); G.add(pulse);
  return {
    group: G,
    update(t, time) {
      links.forEach((l, i) => l.update(time + i * .2, .25, 1 - sm(t, .7, .85)));
      const fold = sm(t, .68, .9); sites.forEach((g, i) => { g.scale.setScalar(1 - fold * .85); g.position.copy(at(i).multiplyScalar(1 - fold * .7)); });
      pg.setDrawRange(0, Math.floor(n * sm(t, .78, .98))); pulse.material.opacity = sm(t, .76, .86);
      pulse.lookAt(pulse.position.x, pulse.position.y, 100);
    },
    cam(t) { const a = lerp(.2, 2.6, sm(t, 0, .72)); const r = lerp(17, 12, sm(t, .6, 1)); const top = sm(t, .72, .95); return { p: V(Math.sin(a) * r * (1 - top), lerp(7, 3.2, top), Math.cos(a) * r * (1 - top) + top * 11), l: V(0, lerp(1, 3, top), 0) }; }
  };
}

/* ---------- Motor ---------- */
export function createReise(canvas, { onFrame, onJump } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(C.navy, 1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.navy); scene.fog = new THREE.FogExp2(C.navy, .04);
  scene.add(new THREE.AmbientLight(0x6f8fd0, .22)); const dl = new THREE.DirectionalLight(0xa9c3f2, .75); dl.position.set(-6, 10, 8); scene.add(dl);
  const cam = new THREE.PerspectiveCamera(50, 1, .05, 220); scene.add(cam);
  const amb = scene.children.find(o => o.isAmbientLight);
  const MOOD = [
    { bg: 0x050d1a, a: 0x3ee0d2, b: 0x9b7bff },   // Einstieg
    { bg: 0x070a1f, a: 0x4d6bff, b: 0xffb347 },   // Fabrik bei Nacht
    { bg: 0x041519, a: 0x3ee0d2, b: 0xffb347 },   // Quelle
    { bg: 0x0a0822, a: 0x9b7bff, b: 0x3ee0d2 },   // Nervensystem
    { bg: 0x050f20, a: 0x4d93ff, b: 0xb9a8ff },   // Footprint
    { bg: 0x120c16, a: 0xffb347, b: 0xff4d5e },   // Erkennen
    { bg: 0x03130f, a: 0x34e07a, b: 0x3ee0d2 },   // Leitstand
    { bg: 0x0b0820, a: 0xff5fd2, b: 0x5fe8ff }    // Überall
  ];
  const neb = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); return t; })();
  const nebA = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: neb, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const nebB = nebA.clone(); nebB.material = nebA.material.clone();
  nebA.position.set(-28, 10, -90); nebA.scale.set(120, 80, 1); nebB.position.set(34, -6, -95); nebB.scale.set(110, 70, 1); cam.add(nebA); cam.add(nebB);
  const moodBg = new THREE.Color(), moodA = new THREE.Color(), moodB = new THREE.Color();
  function applyMood(k, time) { const m = MOOD[k]; moodBg.setHex(m.bg); scene.background.copy(moodBg); scene.fog.color.copy(moodBg); moodA.setHex(m.a); moodB.setHex(m.b); nebA.material.color.copy(moodA); nebB.material.color.copy(moodB);
    nebA.material.opacity = .16 + .04 * Math.sin(time * .4); nebB.material.opacity = .13 + .04 * Math.sin(time * .33 + 1); nebA.position.x = -28 + Math.sin(time * .07) * 6; nebB.position.x = 34 + Math.cos(time * .06) * 6; if (amb) amb.color.copy(moodA).lerp(new THREE.Color(0x6f8fd0), .6); }
  const stations = [stEinstieg, stFabrik, stQuelle, stNerven, stFootprint, stErkennen, stLeitstand, stUeberall].map(f => f(scene));
  stations.forEach(s => { s.group.visible = false; });
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 600;
  let composer = null, bloom = null;
  if (!mobile) {
    composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .7, .4, .32); composer.addPass(bloom); composer.addPass(new OutputPass());
  }
  let W = 1, H = 1, target = 0, cur = 0, time = 0, last = 0, raf = 0, running = false, snap = false;
  const N = stations.length;
  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(W, H); }
    cam.aspect = W / H; cam.fov = W / H < .8 ? 62 : 50; cam.updateProjectionMatrix();
  }
  const tmp = new THREE.Vector3();
  function render(dt) {
    // gedämpft folgen, Geschwindigkeit begrenzen (augenschonend)
    if (!snap && Math.abs(target - cur) > 1.2) { snap = true; if (onJump) onJump(); } // weit weg: nicht durchfliegen, sondern weich überblenden
    if (snap) { cur = target; snap = false; } else {
      const want = (target - cur) * (1 - Math.exp(-dt * 5)); const cap = dt * 1.4; cur += clamp(want, -cap, cap);
      if (Math.abs(target - cur) < .0005) cur = target;
    }
    const k = clamp(Math.floor(cur), 0, N - 1), t = clamp(cur - k, 0, 1);
    stations.forEach((s, i) => { s.group.visible = i === k; });
    applyMood(k, time); const st = stations[k]; st.update(t, time);
    const c = st.cam(t); cam.position.copy(c.p); tmp.copy(c.l); cam.lookAt(tmp);
    if (composer) composer.render(); else renderer.render(scene, cam);
    if (onFrame) onFrame(cur, k, t);
  }
  function frame(now) { raf = 0; if (!running) return; const dt = last ? Math.min(.1, (now - last) / 1000) : .016; last = now; time += dt; render(dt); raf = requestAnimationFrame(frame); }
  return {
    count: N,
    resize,
    setTarget(s) { target = clamp(s, 0, N - .0001); },
    jump(s) { target = clamp(s, 0, N - .0001); snap = true; if (!running) render(0); },
    start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    renderOnce() { render(0); }
  };
}
