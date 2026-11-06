import fs from 'fs';
import { feature } from 'topojson-client';
import { geoAzimuthalEquidistant, geoContains } from 'd3-geo';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'));
const land = feature(topo, topo.objects.land);
const RMAP = 40, scale = RMAP / Math.PI;           // 180° = 40 m
const pr = geoAzimuthalEquidistant().rotate([-10, -51]).scale(scale).translate([0, 0]).clipAngle(179);
const step = .5, maxR = 36.5, out = [];
for (let x = -maxR; x <= maxR; x += step) for (let z = -maxR; z <= maxR; z += step) {
  const jx = x + ((Math.round(z / step)) % 2 ? step / 2 : 0); if (Math.hypot(jx, z) > maxR) continue;
  const ll = pr.invert([jx, z]); if (!ll || !isFinite(ll[0])) continue;
  if (geoContains(land, ll)) out.push(Math.round(jx * 100), Math.round(z * 100));
}
const buf = Buffer.from(new Int16Array(out).buffer); fs.writeFileSync('weltkarte.bin', buf);
console.log('dots', out.length / 2, 'bytes', buf.length);
const C = { 'New York': [-74, 40.7], 'São Paulo': [-46.6, -23.5], 'Dubai': [55.3, 25.2], 'Singapur': [103.8, 1.35], 'Tokio': [139.7, 35.7], 'Sydney': [151.2, -33.9], 'Lagos': [3.4, 6.5], 'Mumbai': [72.9, 19.1], 'Los Angeles': [-118.2, 34], 'Oslo': [10.7, 59.9], 'Kapstadt': [18.4, -33.9], 'Mexiko-Stadt': [-99.1, 19.4], 'Nordsee': [3, 56.5] };
const cities = Object.entries(C).map(([n, ll]) => { const [x, z] = pr(ll); return [n, +x.toFixed(2), +z.toFixed(2)]; });
console.log(JSON.stringify(cities));
