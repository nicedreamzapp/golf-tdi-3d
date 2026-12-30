// Brakes, wheels, suspension, steering. Drawn once for the left side and mirrored.
// Known sizes: wheelbase, track, disc diameters and thicknesses. Everything else is shaped by eye from the layout and is estimated.
import * as THREE from 'three';
export default function (h) {
  const { V, mat, STEEL, DARK, RUB, CAST, BLK, BOLT, PLAS, part, mesh, box, cyl, slab, pipe, P, root, WB } = h, Z = [Math.PI / 2, 0, 0], X = [0, 0, Math.PI / 2], TAU = Math.PI * 2;
  const IRON = () => mat(0x74797e, .65, .6), PAINT = () => mat(0x34383d, .55, .4), PAD = () => mat(0x6b5136, .95, .05), ROTOR = () => mat(0xc3c7ca, .28, .9), YEL = () => mat(0xc7a63a, .5, .5);
  const v = p => V(...p), lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const along = (o, a, b) => { o.quaternion.setFromUnitVectors(V(0, 1, 0), v(b).sub(v(a)).normalize()); return o; };
  const rod = (a, b, r1, r2, m) => { const g = new THREE.Group(), L = v(a).distanceTo(v(b)); g.add(cyl(r2, r1, L, m, null, null, 24), mesh(new THREE.SphereGeometry(r1, 20, 14), m, [0, -L / 2, 0]), mesh(new THREE.SphereGeometry(r2, 20, 14), m, [0, L / 2, 0])); g.position.set(...lerp(a, b, .5)); return along(g, a, b); };
  const lathe = (pts, m, a, b) => { const o = mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 56), m, a); return b ? along(o, a, b) : o; };
  const eye = (p, r, l, rot, m = CAST()) => { const g = new THREE.Group(); g.add(cyl(r, r, l, m, null, null, 32), cyl(r * .72, r * .72, l + .003, RUB(), null, null, 32), cyl(r * .42, r * .42, l + .008, STEEL(), null, null, 24)); g.position.set(...p); if (rot) g.rotation.set(...rot); return g; };
  const flat = (pts, th, y, m, holes = [], curve = true) => { // outline in [x, z], plate lies flat, top at y
    let q = pts.map(p => new THREE.Vector2(p[0], p[1])); if (curve) q = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), true, 'centripetal').getPoints(90).map(p => new THREE.Vector2(p.x, p.y));
    const s = new THREE.Shape(q); holes.forEach(([x, z, r]) => { const c = new THREE.Path(); c.absarc(x, z, r, 0, TAU, true); s.holes.push(c); });
    const g = new THREE.ExtrudeGeometry(s, { depth: th - .006, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 20 }); g.rotateX(Math.PI / 2); g.translate(0, y - .003, 0); return mesh(g, m); };
  const wall = (pts, th, z, m, holes = []) => { // outline in [x, y], plate stands up, centred on z
    const q = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), true, 'centripetal').getPoints(90).map(p => new THREE.Vector2(p.x, p.y)), s = new THREE.Shape(q);
    holes.forEach(([x, y, r]) => { const c = new THREE.Path(); c.absarc(x, y, r, 0, TAU, true); s.holes.push(c); });
    const g = new THREE.ExtrudeGeometry(s, { depth: th - .004, bevelSize: .002, bevelThickness: .002, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, z - th / 2 + .002); return mesh(g, m); };
  const sector = (cx, cy, z, r0, r1, a0, a1, d, m) => { const s = new THREE.Shape(); s.absarc(cx, cy, r1, a0, a1, false); s.absarc(cx, cy, r0, a1, a0, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 28 }); g.translate(0, 0, z - d / 2); return mesh(g, m); };
  const helix = (a, b, r, n, wire, m) => { const L = v(a).distanceTo(v(b)), pts = []; for (let i = 0; i <= n * 24; i++) { const t = i / (n * 24), q = t * n * TAU; pts.push(V(Math.cos(q) * r, (t - .5) * L, Math.sin(q) * r)); } const o = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 40, wire, 10), m); o.position.set(...lerp(a, b, .5)); return along(o, a, b); };
  const pair = (key, dir, amt, make, side) => [1, -1].forEach(s => { if (side && side !== s) return; const w = new THREE.Group(); w.scale.z = s; make(s).flat().forEach(o => w.add(o)); part(key, [dir[0], dir[1], dir[2] * s], amt, w); Object.assign(P[key].at(-1), { side: s }); });
  const fix = (key, fi, pos, axis, o = {}) => [1, -1].forEach(s => { if (o.side && o.side !== s) return; h.bolt(key, [pos[0], pos[1], pos[2] * s], [axis[0], axis[1], axis[2] * s], o.amt || .1, o.len || .03, o.r || .008, fi, s, o.nut); });

  const disc = (x, y, z, R, t, hat, vented) => { const b = R * .56, m = ROTOR(), g = [lathe([[.034, hat], [.07, hat], [.077, hat - .006], [.079, t / 2], [R - .002, t / 2], [R, t / 2 - .002], [R, vented ? .004 : 0], [b, vented ? .004 : 0]], m, [x, y, z], [x, y, z + 1]), lathe([[b - .006, hat - .012], [b - .006, vented ? -.004 : 0], [b, vented ? -.004 : 0], [R, vented ? -.004 : 0], [R, -t / 2 + .002], [R - .002, -t / 2], [b - .006, -t / 2]], m, [x, y, z], [x, y, z + 1]), lathe([[.034, hat], [.034, hat - .007], [.068, hat - .007], [.072, hat - .014], [.072, -t / 2]], m, [x, y, z], [x, y, z + 1])];
    if (vented) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, k = box(.05, .004, .009, DARK(), [x + Math.cos(a) * (R - .028), y + Math.sin(a) * (R - .028), z]); k.rotation.z = a + .25; g.push(k); }
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + Math.PI / 2 + .628; g.push(cyl(.0075, .0075, .002, DARK(), [x + Math.cos(a) * .056, y + Math.sin(a) * .056, z + hat], Z, 18)); } return g; };
  const hub = (x, y, zf, zb, m = STEEL()) => [cyl(.066, .066, .012, m, [x, y, zf - .006], Z, 48), cyl(.031, .031, .012, m, [x, y, zf + .003], Z, 36), cyl(.041, .045, zf - zb - .02, CAST(), [x, y, (zf + zb) / 2 - .004], Z, 40), mesh(new THREE.TorusGeometry(.0435, .003, 10, 40), DARK(), [x, y, zb + .012])];

  /* ================= FRONT ================= */
  const Y = .316, F = .815, D = F - .045; // hub face, disc centre
  pair('fdisc', [0, 0, 1], .52, () => disc(0, Y, D, .144, .025, .045, true));
  fix('fdisc', 0, [-.053, Y + .017, F + .001], [0, 0, 1], { len: .012, r: .004 });
  pair('fsplash', [0, 0, 1], .22, () => [sector(0, Y, D - .03, .062, .156, -Math.PI * .72, Math.PI * .72, .003, STEEL()), mesh(new THREE.TorusGeometry(.155, .003, 8, 60, Math.PI * 1.44), STEEL(), [0, Y, D - .028], [0, 0, -Math.PI * .72])]);
  [[.02, .072], [.02, -.072], [.075, 0]].forEach(([x, y]) => fix('fsplash', 0, [x, Y + y, D - .026], [0, 0, 1], { len: .012, r: .005 }));
  const BB = [[-.034, .05], [.06, .006], [-.03, -.052]];
  pair('fhub', [0, 0, 1], .36, () => [hub(0, Y, F - .008, .74), flangeTri()]);
  function flangeTri() { const g = new THREE.Group(); g.add(cyl(.05, .05, .012, CAST(), [0, Y, .742], Z, 40)); BB.forEach(([x, y]) => g.add(cyl(.014, .014, .012, CAST(), [x, Y + y, .742], Z, 24))); return g; }
  BB.forEach(([x, y]) => fix('fhub', 0, [x, Y + y, .706], [0, 0, -1], { len: .03, r: .008 }));
  const SA = [.006, .435, .67], SB = [.03, .885, .572], sa = t => lerp(SA, SB, t);
  pair('fknuck', [0, 0, 1], .13, () => { const m = IRON(); return [mesh(new THREE.TorusGeometry(.057, .0135, 16, 44), m, [0, Y, .72]), ...BB.map(([x, y]) => cyl(.0165, .0165, .024, m, [x, Y + y, .722], Z, 24)),
    rod([-.005, Y + .055, .716], [.004, .44, .69], .018, .023, m), rod([.02, Y + .05, .716], [.012, .43, .688], .012, .016, m), rod(sa(-.03), sa(.13), .034, .034, m),
    box(.03, .055, .012, m, [.043, .465, .666]), rod([0, Y - .055, .716], [0, .262, .713], .017, .019, m), rod([.05, Y - .025, .714], [.124, .306, .695], .014, .0135, m), cyl(.017, .019, .028, m, [.125, .308, .693]),
    ...[.061, -.061].map(d => rod([-.045, Y + d * .75, .716], [-.1, Y + d, .716], .013, .017, m))]; });
  pair('fabs', [.5, 1, -.25], .22, () => [box(.02, .035, .02, BLK(), [.035, Y + .078, .712]), cyl(.007, .007, .03, BLK(), [.035, Y + .062, .73], [.6, 0, 0], 16), pipe([[.035, Y + .09, .71], [.05, .46, .67], [.055, .54, .63], [.05, .6, .56]], .0035, BLK(), 40)]);
  fix('fabs', 0, [.052, Y + .078, .702], [0, 0, -1], { len: .014, r: .0045 });
  // caliper sits ahead of the axle
  pair('fcar', [-1, .05, .55], .3, () => { const m = IRON(); return [box(.026, .185, .014, m, [-.112, Y, .737]), ...[.061, -.061].map(d => cyl(.017, .017, .022, m, [-.1, Y + d, .737], Z, 24)), ...[1, -1].map(q => box(.034, .02, .084, m, [-.134, Y + q * .087, D])), box(.018, .176, .012, m, [-.143, Y, D + .037])]; });
  [.061, -.061].forEach(d => fix('fcar', 0, [-.1, Y + d, .697], [0, 0, -1], { len: .045, r: .0105 }));
  pair('fpads', [-1, .1, .7], .42, () => [1, -1].flatMap(q => [sector(0, Y, D + q * .0205, .086, .14, Math.PI - .5, Math.PI + .5, .013, PAD()), sector(0, Y, D + q * .0295, .08, .143, Math.PI - .56, Math.PI + .56, .005, DARK())]));
  pair('fcal', [-1, .2, .8], .56, () => { const m = CAST(); return [slab(.082, .14, .036, .02, m, [-.116, Y, D - .056]), cyl(.036, .038, .036, m, [-.113, Y, D - .082], Z, 36), slab(.022, .135, .1, .009, m, [-.164, Y, D]), ...[.042, -.042].map(d => slab(.062, .042, .012, .005, m, [-.135, Y + d, D + .042])), ...[1, -1].map(q => slab(.026, .04, .012, .005, m, [-.123, Y + q * .083, D - .062])), ...[1, -1].map(q => cyl(.0065, .0065, .05, STEEL(), [-.123, Y + q * .094, D - .032], Z, 18)), cyl(.004, .006, .022, YEL(), [-.108, Y + .055, D - .085], [.5, 0, 0], 14)]; });
  [1, -1].forEach(q => fix('fcal', 0, [-.123, Y + q * .094, D - .072], [0, 0, -1], { len: .02, r: .0075 }));
  pair('fhose', [-.6, .8, -.2], .45, () => [cyl(.009, .009, .01, STEEL(), [-.088, Y + .012, .667], Z, 18), pipe([[-.088, Y + .012, .667], [-.085, .37, .64], [-.05, .45, .625], [-.03, .52, .61], [-.005, .575, .575], [.0, .62, .54]], .0062, RUB(), 60), box(.03, .03, .004, STEEL(), [-.028, .53, .612])]);
  fix('fhose', 0, [-.088, Y + .012, .66], [0, 0, -1], { len: .012, r: .006 }); fix('fhose', 1, [-.018, .538, .618], [0, 0, 1], { len: .012, r: .004 });
  // strut
  pair('fdamp', [0, 1, -.22], .16, () => [rod(sa(0), sa(.47), .0255, .0255, PAINT()), rod(sa(.47), sa(.97), .011, .011, ROTOR()), lathe([[.026, 0], [.055, -.004], [.073, .008], [.075, .014], [.05, .006], [.026, .01]], PAINT(), sa(.5), SB), box(.03, .03, .005, PAINT(), [sa(.34)[0] + .03, sa(.34)[1], sa(.34)[2] - .012]), box(.012, .11, .02, PAINT(), [sa(.13)[0] + .03, sa(.16)[1], sa(.16)[2]])]);
  fix('fdamp', 0, [.056, .468, .664], [1, 0, 0], { len: .075, r: .0095, nut: 1 });
  pair('fboot', [0, 1, -.22], .3, () => { const p = []; for (let i = 0; i <= 26; i++) p.push([i % 2 ? .026 : .021, i * .0058]); return [lathe(p, RUB(), sa(.54), SB), lathe([[.012, 0], [.02, .004], [.017, .014], [.022, .024], [.022, .045], [.012, .048]], YEL(), sa(.8), SB)]; });
  pair('fspring', [0, 1, -.22], .44, () => [helix(sa(.525), sa(.905), .064, 4.6, .0062, mat(0x2f6f9e, .4, .4))]);
  pair('fmount', [0, 1, -.22], .66, () => [lathe([[.03, 0], [.068, .002], [.07, .008], [.045, .012], [.03, .016]], BLK(), sa(.91), SB), lathe([[.014, .0], [.052, .004], [.058, .012], [.05, .024], [.024, .032], [.014, .032]], RUB(), sa(.945), SB)]);
  [0, 1, 2].forEach(i => { const a = i * TAU / 3 + .5; fix('fmount', 0, [SB[0] + Math.cos(a) * .046, SB[1] + .022, SB[2] + Math.sin(a) * .046], [0, 1, 0], { len: .02, r: .0065 }); });
  fix('fmount', 1, [SB[0] + .001, SB[1] + .024, SB[2] - .004], [.05, 1, -.21], { len: .012, r: .0105 });
  // control arm, ball joint
  pair('farm', [0, -1, .15], .34, () => [flat([[-.03, .752], [.03, .752], [.05, .7], [.06, .62], [.1, .53], [.19, .46], [.3, .425], [.326, .37], [.29, .33], [.24, .345], [.2, .395], [.12, .43], [.055, .43], [.022, .4], [-.022, .4], [-.034, .47], [-.036, .62]], .02, .215, PAINT(), [[.01, .5, .017], [.008, .585, .021], [.16, .435, .014], [.215, .41, .012], [.09, .478, .013], [.285, .372, .033]]), eye([0, .205, .385], .024, .046, X), eye([.285, .205, .372], .037, .034, null)]);
  fix('farm', 0, [-.038, .205, .385], [-1, 0, 0], { len: .08, r: .0095 }); fix('farm', 1, [.285, .178, .372], [0, -1, 0], { len: .075, r: .0095, nut: 1 });
  pair('fball', [.25, -1, .7], .2, () => [flat([[-.03, .748], [.03, .748], [.022, .7], [0, .67], [-.022, .7]], .01, .227, IRON()), cyl(.02, .023, .022, IRON(), [0, .236, .716]), lathe([[.021, 0], [.022, .006], [.014, .014], [.01, .018]], RUB(), [0, .246, .716]), cyl(.0065, .009, .04, STEEL(), [0, .268, .716], null, 18), ...[[-.02, .738], [.02, .738], [0, .684]].map(p => cyl(.005, .005, .034, STEEL(), [p[0], .208, p[1]], null, 14))]);
  [[-.02, .738], [.02, .738], [0, .684]].forEach(p => fix('fball', 0, [p[0], .19, p[1]], [0, -1, 0], { len: .001, r: .0075 }));
  fix('fball', 1, [0, .288, .716], [0, 1, 0], { len: .001, r: .008 });
  // tie rods and rack (behind the axle)
  const T0 = [.125, .336, .693], T1 = [.168, .288, .375], tr = t => lerp(T0, T1, t);
  pair('tieend', [.55, .35, .8], .26, () => [mesh(new THREE.SphereGeometry(.0165, 24, 18), IRON(), T0), cyl(.016, .013, .014, RUB(), [.125, .323, .693]), cyl(.0055, .0075, .04, STEEL(), [.125, .305, .693], null, 16), rod(tr(.04), tr(.3), .0125, .0125, IRON())]);
  fix('tieend', 0, [.125, .285, .693], [0, -1, 0], { len: .001, r: .008 });
  { const a = tr(.33), b = lerp([0, 0, 0], [T1[0] - T0[0], T1[1] - T0[1], T1[2] - T0[2]], 1); fix('tieend', 1, a, b, { len: .001, r: .0095 }); }
  pair('tiein', [.55, .3, .8], .14, () => { const p = []; for (let i = 0; i <= 18; i++) p.push([(i % 2 ? .024 : .019) - i * .00035, i * .0062]); return [rod(tr(.3), tr(.99), .0075, .0075, STEEL()), lathe(p, RUB(), [.169, .287, .335], T0)]; });
  fix('tiein', 0, tr(.985), [-.043, .048, .318], { len: .01, r: .011 });
  part('rack', [.35, 1, 0], .13, cyl(.0255, .0255, .66, CAST(), [.17, .286, 0], Z), cyl(.037, .037, .17, DARK(), [.216, .268, -.13], Z), slab(.07, .05, .08, .01, BLK(), [.222, .27, -.265]), rod([.17, .29, .23], [.215, .372, .22], .026, .021, CAST()), cyl(.008, .008, .07, STEEL(), [.235, .408, .216], [0, 0, -.5]), ...[.14, -.14].map(z => cyl(.017, .017, .032, CAST(), [.152, .272, z])));
  [.14, -.14].forEach(z => fix('rack', 0, [.145, .2, z], [0, -1, 0], { side: 1, len: .06, r: .009 }));
  // subframe, bar, links
  part('fsub', [.05, -1, 0], .2, flat([[-.02, .355], [.05, .37], [.12, .345], [.2, .355], [.27, .405], [.33, .395], [.345, .3], [.375, .2], [.35, .08], [.35, -.08], [.375, -.2], [.345, -.3], [.33, -.395], [.27, -.405], [.2, -.355], [.12, -.345], [.05, -.37], [-.02, -.355], [-.015, -.27], [.08, -.2], [.105, 0], [.08, .2], [-.015, .27]], .026, .252, PAINT(), [[.24, 0, .045], [.24, .17, .02], [.24, -.17, .02], [.3, .26, .014], [.3, -.26, .014]]),
    ...[1, -1].flatMap(s => [rod([.03, .235, s * .325], [.02, .345, s * .345], .024, .017, PAINT()), box(.05, .05, .006, PAINT(), [0, .22, s * .357]), flat([[.35, s * .225], [.39, s * .235], [.47, s * .26], [.485, s * .215], [.4, s * .185], [.35, s * .18]], .008, .222, STEEL())]));
  [1, -1].forEach(s => { fix('fsub', 0, [.03, .214, s * .325], [0, -1, 0], { side: 1, len: .08, r: .0105 }); fix('fsub', 0, [.365, .208, s * .203], [0, -1, 0], { side: 1, len: .06, r: .0105 }); [[.44, .24], [.462, .222]].forEach(p => fix('fsub', 1, [p[0], .208, s * p[1]], [0, -1, 0], { side: 1, len: .02, r: .007 })); });
  const half = [[.094, .278, .507], [.105, .262, .492], [.19, .252, .462], [.27, .255, .42], [.303, .272, .345], [.305, .276, .25]], mir = a => a.map(p => [p[0], p[1], -p[2]]).reverse();
  part('fbar', [1, .15, 0], .34, pipe([...half, [.305, .276, 0], ...mir(half)], .0105, mat(0x3f7a55, .45, .4), 220), ...[1, -1].flatMap(s => [cyl(.019, .019, .032, RUB(), [.305, .276, s * .25], Z), box(.064, .006, .03, STEEL(), [.305, .2965, s * .25]), box(.011, .03, .022, STEEL(), [.094, .28, s * .508])]));
  [1, -1].forEach(s => [.276, .334].forEach(x => fix('fbar', 0, [x, .216, s * .25], [0, -1, 0], { side: 1, len: .07, r: .0065 })));
  const LT = [sa(.34)[0] + .032, sa(.34)[1], sa(.34)[2] - .033], LB = [.096, .285, .53];
  pair('flink', [.8, .1, .3], .3, () => [rod(LB, LT, .0058, .0058, BLK()), mesh(new THREE.SphereGeometry(.0135, 20, 16), BLK(), LB), mesh(new THREE.SphereGeometry(.0135, 20, 16), BLK(), LT), cyl(.005, .005, .04, STEEL(), [LB[0], LB[1], LB[2] - .025], Z, 14), cyl(.005, .005, .035, STEEL(), [LT[0], LT[1], LT[2] + .022], Z, 14)]);
  fix('flink', 0, [LT[0], LT[1], LT[2] + .044], [0, 0, 1], { len: .001, r: .0085 }); fix('flink', 1, [LB[0], LB[1], LB[2] - .045], [0, 0, -1], { len: .001, r: .0085 });
  // drive axles: not mirror images, the gearbox sits on the left
  const boot = (a, b, r1, r2) => { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push([(r1 + (r2 - r1) * t) * (i % 2 ? 1 : .86), t * v(a).distanceTo(v(b))]); } return lathe(p, RUB(), a, b); };
  for (const [s, zi] of [[1, .392], [-1, -.225]]) { const A = [.06, .36, zi], O = [0, Y, .69], q = s > 0 ? 1 : 1, u = t => lerp(A, O, t), L = v(A).distanceTo(v(O)), at = d => u(d / L), e = d => u(1 - d / L);
    pair('faxle', [.3, -.25, 1], .1, () => [cyl(.05, .05, .034, STEEL(), [A[0], A[1], A[2] + .02 * q], Z, 40), boot(at(.04), at(.13), .046, .019), rod(at(.1), e(.1), .0125, .0125, DARK()), boot(e(.035), e(.12), .043, .019), cyl(.043, .038, .045, STEEL(), [0, Y, .672], Z, 36), cyl(.0135, .0135, .1, STEEL(), [0, Y, .745], Z, 24)], s);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; fix('faxle', 1, [A[0] + Math.cos(a) * .04, A[1] + Math.sin(a) * .04, zi + .042], [0, 0, 1], { side: s, len: .04, r: .0045 }); } }
  fix('faxle', 0, [0, Y, F + .006], [0, 0, 1], { len: .05, r: .0145, amt: .16 });
  const arch = (x, w0, w1) => { const g = new THREE.CylinderGeometry(.352, .352, w1 - w0, 40, 1, true, 0, Math.PI); const o = mesh(g, mat(0x25282b, .9, 0, { transparent: true, opacity: .55, depthWrite: false }), [x, .33, (w0 + w1) / 2]); o.rotation.set(Math.PI / 2, 0, 0); o.rotation.order = 'ZXY'; o.rotation.set(Math.PI / 2, Math.PI / 2, 0); return o; };
  const archBolts = (key, x, n, w0, w1) => { for (let i = 0; i < n; i++) { const a = Math.PI * (.08 + .84 * i / (n - 1)); fix(key, 0, [x + Math.cos(a) * .349, .33 + Math.sin(a) * .349, i % 2 ? w1 - .02 : w0 + .05], [-Math.cos(a), -Math.sin(a), 0], { len: .01, r: .0045, amt: .07 }); } };
  pair('fliner', [0, .3, 1], .3, () => [arch(0, .64, .86)]); archBolts('fliner', 0, 13, .64, .86);

  /* ================= REAR (torsion beam). Layout from VW's drawings, positions by eye ================= */
  const W = WB, RF = .8, RD = RF - .04, C45 = Math.SQRT1_2;
  // the caliper sits ahead of and above the axle: draw it straight ahead, then turn it 45 degrees
  const tp = (x, y, z) => [W + (x + y) * C45, Y + (y - x) * C45, z], tilt = (...o) => { const g = new THREE.Group(), i = new THREE.Group(); i.position.set(-W, -Y, 0); o.flat().forEach(k => i.add(k)); g.add(i); g.position.set(W, Y, 0); g.rotation.z = -Math.PI / 4; return g; };
  pair('rdisc', [0, 0, 1], .52, () => disc(W, Y, RD, .1265, .01, .04, false));
  fix('rdisc', 0, [W - .053, Y + .017, RF + .001], [0, 0, 1], { len: .012, r: .004 });
  pair('rsplash', [0, 0, 1], .2, () => [tilt(sector(W, Y, .716, .023, .062, -Math.PI, Math.PI, .003, STEEL()), sector(W, Y, .738, .06, .139, -Math.PI * .7, Math.PI * .7, .003, STEEL()), mesh(new THREE.CylinderGeometry(.061, .061, .022, 48, 1, true, 0, TAU), STEEL(), [W, Y, .727], Z), mesh(new THREE.TorusGeometry(.139, .003, 8, 60, Math.PI * 1.4), STEEL(), [W, Y, .74], [0, 0, -Math.PI * .7]))]);
  const S4 = [[.034, .034], [-.034, .034], [-.034, -.034], [.034, -.034]];
  pair('rstub', [0, 0, 1], .12, () => { const m = IRON(); return [cyl(.03, .034, .012, m, [W, Y, .708], Z, 36), ...S4.map(([x, y]) => cyl(.014, .014, .012, m, [W + x, Y + y, .708], Z, 24)), ...S4.map(([x, y]) => rod([W, Y, .708], [W + x, Y + y, .708], .008, .008, m)), cyl(.016, .021, .072, STEEL(), [W, Y, .748], Z, 32)]; });
  S4.forEach(([x, y]) => fix('rstub', 0, [W + x, Y + y, .721], [0, 0, 1], { len: .03, r: .0075 }));
  pair('rhub', [0, 0, 1], .36, () => [hub(W, Y, RF - .008, .738)]);
  fix('rhub', 0, [W, Y, RF + .003], [0, 0, 1], { len: .06, r: .014, amt: .16 });
  pair('rcap', [0, 0, 1], .62, () => [lathe([[0, .012], [.024, .011], [.029, .006], [.029, -.004]], STEEL(), [W, Y, RF + .01], [W, Y, RF + 1])]);
  pair('rabs', [.4, 1, -.3], .22, () => [cyl(.007, .007, .04, BLK(), [W + .036, Y + .062, .7], Z, 16), box(.018, .02, .02, BLK(), [W + .036, Y + .062, .676]), pipe([[W + .036, Y + .07, .67], [W + .01, .415, .645], [W - .07, .385, .615], [W - .16, .33, .6], [W - .3, .33, .57], [W - .4, .38, .5]], .0035, BLK(), 50)]);
  fix('rabs', 0, [W + .053, Y + .062, .678], [0, 0, -1], { len: .014, r: .0045 });
  pair('rcar', [-.7, .7, .55], .28, () => { const m = IRON(); return [tilt(box(.024, .15, .012, m, [W - .094, Y, .726]), ...[.055, -.055].map(d => cyl(.015, .015, .018, m, [W - .09, Y + d, .722], Z, 24)), ...[1, -1].map(q => box(.03, .018, .068, m, [W - .118, Y + q * .073, RD])), box(.014, .146, .01, m, [W - .129, Y, RD + .03]))]; });
  [.055, -.055].forEach(d => fix('rcar', 0, tp(-.09, d, .682), [0, 0, -1], { len: .04, r: .0095 }));
  pair('rpads', [-.7, .7, .7], .4, () => [tilt(...[1, -1].flatMap(q => [sector(W, Y, RD + q * .011, .08, .124, Math.PI - .47, Math.PI + .47, .011, PAD()), sector(W, Y, RD + q * .019, .075, .127, Math.PI - .54, Math.PI + .54, .005, DARK())]))]);
  pair('rcal', [-.7, .75, .8], .54, () => { const m = CAST(); return [tilt(slab(.068, .11, .032, .016, m, [W - .102, Y, RD - .043]), cyl(.026, .028, .04, m, [W - .1, Y, RD - .072], Z, 32), slab(.018, .1, .082, .007, m, [W - .144, Y, RD]), ...[.03, -.03].map(d => slab(.05, .034, .01, .004, m, [W - .12, Y + d, RD + .032])), ...[1, -1].map(q => slab(.022, .034, .01, .004, m, [W - .11, Y + q * .067, RD - .05])), ...[1, -1].map(q => cyl(.0055, .0055, .045, STEEL(), [W - .11, Y + q * .078, RD - .028], Z, 18)), box(.012, .05, .006, YEL(), [W - .104, Y + .032, RD - .096], [0, 0, .5]), box(.03, .012, .014, CAST(), [W - .142, Y - .02, RD - .081]))]; });
  [1, -1].forEach(q => fix('rcal', 0, tp(-.11, q * .078, RD - .06), [0, 0, -1], { len: .02, r: .007 }));
  pair('rhose', [-.6, .8, -.2], .42, () => [cyl(.008, .008, .01, STEEL(), tp(-.085, .02, .668), Z, 18), pipe([tp(-.085, .02, .668), [W - .06, .425, .64], [W - .12, .43, .61], [W - .175, .385, .598], [W - .185, .335, .6]], .006, RUB(), 50), box(.02, .004, .03, STEEL(), [W - .185, .333, .6])]);
  fix('rhose', 0, tp(-.085, .02, .66), [0, 0, -1], { len: .012, r: .006 });
  // the beam: cross member, two trailing arms, hub flanges, spring pans, shock brackets, all one welded piece
  const PX = W - .42, PY = .285, PZ = .565, SX = W - .17, SZ = .5, MX = W - .287;
  const chan = m => { const s = new THREE.Shape(), q = [[-.05, -.036], [-.05, .03], [-.042, .038], [.042, .038], [.05, .03], [.05, -.036], [.043, -.036], [.043, .027], [.038, .031], [-.038, .031], [-.043, .027], [-.043, -.036]]; q.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.12, bevelEnabled: false }); g.translate(MX, PY, -.56); return mesh(g, m); };
  part('rbeam', [0, -1, 0], .3, chan(PAINT()), ...[-.3, -.2, -.1, 0, .1, .2, .3].map(z => box(.02, .002, .05, BLK(), [MX, PY + .0385, z])), ...[1, -1].map(s => { const m = PAINT(), g = new THREE.Group(); g.scale.z = s; g.add(
    pipe([[PX + .03, PY, PZ + .002], [W - .33, .283, .576], [W - .235, .283, .6], [W - .135, .29, .63], [W - .06, .302, .664], [W - .015, .31, .694]], .031, m, 90),
    mesh(new THREE.CylinderGeometry(.046, .046, .06, 40, 1, true), m, [PX, PY, PZ], Z),
    wall([[W - .025, Y + .122], [W - .045, Y + .1], [W - .058, Y + .062], [W - .1, Y + .045], [W - .122, Y + .022], [W - .1, Y + .005], [W - .06, Y - .012], [W - .052, Y - .052], [W + .05, Y - .054], [W + .058, Y + .06], [W + .04, Y + .078], [W + .008, Y + .078], [W - .004, Y + .1]], .012, .695, m, [tp(-.09, .055, 0), tp(-.09, -.055, 0)].map(q => [q[0], q[1], .009])),
    flat([[MX, .4], [MX, .585], [SX + .01, .6], [SX + .085, .555], [SX + .08, .46], [SX + .02, .425]], .006, .243, m, [[SX, SZ, .02]]),
    box(.16, .04, .006, m, [SX - .01, .262, .588]), flat([[MX - .05, .27], [MX - .05, .43], [MX + .1, .43], [MX + .1, .36], [MX + .055, .27]], .006, .249, m, [[MX, .36, .012], [MX + .02, .3, .006], [MX + .08, .39, .006]], false), slab(.003, .026, .12, .001, BLK(), [MX + .0505, .278, .33]), ...[.572, .628].map(z => box(.05, .06, .005, m, [W + .085, .228, z])), box(.006, .06, .056, m, [W + .112, .228, .6]), rod([W + .02, .27, .69], [W + .066, .222, .64], .013, .011, m), box(.05, .006, .05, m, [W + .07, .2, .6])); return g; }));
  pair('rbush', [0, 0, 1], .24, () => [eye([PX, PY, PZ], .0455, .064, Z)]);
  fix('rbush', 0, [PX, PY, PZ + .05], [0, 0, 1], { len: .09, r: .0105, amt: .16 });
  const BR = [[-.085, -.045], [-.085, .042], [.07, -.045], [.07, .042]];
  pair('rbrkt', [0, 1, 0], .16, () => { const m = STEEL(); return [slab(.21, .008, .12, .003, m, [PX - .005, .352, PZ]), ...[1, -1].map(q => wall([[PX - .06, .352], [PX - .045, .27], [PX, .245], [PX + .045, .27], [PX + .06, .352]], .005, PZ + q * .04, m, [[PX, PY, .011]]))]; });
  BR.forEach(([x, z]) => fix('rbrkt', 0, [PX + x, .344, PZ + z], [0, -1, 0], { len: .035, r: .008 }));
  pair('rguard', [0, -1, 0], .42, () => [flat([[MX - .02, .4], [MX - .02, .59], [SX + .01, .605], [SX + .09, .558], [SX + .085, .456], [SX + .02, .42]], .006, .234, PLAS(), [[SX, SZ, .012]]), cyl(.009, .009, .006, PLAS(), [SX - .06, .225, .47])]);
  // spring with its two seats, and the clip that locks the lower seat to the beam
  pair('rspring', [.15, .2, .55], .42, () => [helix([SX, .259, SZ], [SX, .428, SZ], .05, 5, .0062, mat(0x2f6f9e, .4, .4)), lathe([[.021, .02], [.026, .02], [.03, .008], [.062, .006], [.062, 0], [.021, 0]], RUB(), [SX, .244, SZ]), cyl(.005, .004, .02, RUB(), [SX + .04, .236, SZ]), lathe([[.022, 0], [.062, .002], [.062, .008], [.022, .01]], RUB(), [SX, .432, SZ])]);
  pair('rclip', [0, 1, 0], .3, () => [lathe([[.013, 0], [.02, .002], [.019, .02], [.025, .024], [.025, .028], [.019, .03], [.019, .046], [.023, .05], [.013, .05]], mat(0x2f6f3e, .6, 0), [SX, .236, SZ]), ...[0, 1, 2, 3].map(i => box(.007, .012, .004, mat(0x2f6f3e, .6, 0), [SX + Math.cos(i * TAU / 4) * .017, .232, SZ + Math.sin(i * TAU / 4) * .017]))]);
  // tools, shown only in the steps that use them
  const TL = () => mat(0xb0392f, .45, .3);
  pair('scomp', [.75, -.25, -.35], .34, () => { const tx = SX + .1, tz = SZ - .035, g = [cyl(.016, .016, .33, STEEL(), [tx, .27, tz]), cyl(.021, .021, .05, TL(), [tx, .405, tz]), cyl(.021, .021, .07, TL(), [tx, .29, tz]), cyl(.012, .012, .03, STEEL(), [tx, .09, tz], null, 6)]; [.394, .285].forEach(y => { g.push(rod([tx, y, tz], [SX + .062, y, SZ - .02], .008, .008, TL()), mesh(new THREE.TorusGeometry(.053, .007, 10, 40, Math.PI * 1.25), TL(), [SX, y, SZ], [Math.PI / 2, 0, -Math.PI * .72])); }); return g; });
  pair('rjack', [0, -.3, 1], .5, () => [box(.034, .3, .02, TL(), [W, .228, RF + .03]), box(.07, .036, .02, TL(), [W + .018, Y + .045, RF + .03]), cyl(.013, .013, .02, STEEL(), [W + .033, Y + .045, RF + .046], Z, 6), cyl(.045, .045, .014, STEEL(), [W, .075, RF + .03]), cyl(.02, .026, .06, STEEL(), [W, .045, RF + .03]), slab(.2, .03, .16, .012, mat(0x2f5f8f, .5, .3), [W, .018, RF + .06])]);
  const RA = [W + .085, .225, .6], RB = [W + .105, .7, .575], ra = t => lerp(RA, RB, t);
  pair('rdamp', [.6, .35, .75], .4, () => [eye(RA, .018, .044, Z), rod(ra(.06), ra(.5), .019, .019, PAINT()), rod(ra(.44), ra(.95), .0262, .0262, BLK()), lathe([[0, .03], [.02, .024], [.03, .008], [.03, -.006]], BLK(), RB), box(.12, .008, .036, CAST(), RB)]);
  [1, -1].forEach(q => fix('rdamp', 0, [RB[0] + q * .046, RB[1] - .006, RB[2]], [0, -1, 0], { len: .03, r: .008 })); fix('rdamp', 1, [RA[0], RA[1], .564], [0, 0, -1], { len: .075, r: .009 });
  pair('rliner', [0, .3, 1], .3, () => [arch(W, .62, .85)]); archBolts('rliner', W, 10, .62, .85);
  // parking brake lever between the seats, one cable per side
  part('pbrake', [-.2, 1, 0], .3, slab(.3, .035, .035, .015, BLK(), [1.42, .545, 0], [0, 0, .16]), box(.16, .012, .07, STEEL(), [1.55, .47, 0]), box(.05, .06, .03, STEEL(), [1.56, .5, 0]), cyl(.004, .004, .2, STEEL(), [1.7, .49, 0], X, 14), box(.015, .012, .07, STEEL(), [1.8, .49, 0]),
    ...[1, -1].flatMap(s => [pipe([[1.8, .49, s * .025], [1.79, .4, s * .07], [1.8, .262, s * .2], [1.95, .255, s * .47], [2.1, .256, s * .505], [2.26, .272, s * .512], [MX, .291, s * .53], [W - .21, .335, s * .592], [W - .13, .385, s * .625], [W - .06, .422, s * .652], tp(-.112, .03, .664 * s)], .0055, RUB(), 160), cyl(.011, .011, .12, RUB(), [MX, .291, s * .53], [0, s * .22, Math.PI / 2])]));
  [.045, -.045].forEach(d => fix('pbrake', 0, [1.55 + d, .478, 0], [0, 1, 0], { side: 1, len: .025, r: .007 }));
  // cooling pack: condenser, charge-air radiator, radiator, fans, from front to back. Sizes and positions by eye.
  const core = (x, y, z, hh, w, th, m, tank) => [box(th, hh, w - .06, m, [x, y, z]), ...Array.from({ length: 15 }, (_, i) => box(th + .004, .004, w - .07, STEEL(), [x, y - hh / 2 + hh * (i + .5) / 15, z])), ...[-1, 1].map(s => box(th + .014, hh, .035, tank, [x, y, z + s * (w / 2 - .02)]))];
  part('cond', [-1, 0, 0], .12, ...core(-.668, .43, 0, .38, .64, .014, CAST(), STEEL()), pipe([[-.668, .56, -.32], [-.64, .6, -.38], [-.5, .62, -.42]], .007, STEEL()));
  part('crad', [0, -1, 0], .45, ...core(-.638, .42, 0, .4, .66, .022, DARK(), PLAS()));
  part('rad', [0, -1, 0], .45, ...core(-.604, .43, 0, .43, .67, .026, CAST(), PLAS()));
  part('cfan', [.1, -1, 0], .45, box(.012, .03, .64, PLAS(), [-.566, .635, 0]), box(.012, .03, .64, PLAS(), [-.566, .235, 0]), ...[-1, 1].map(s => box(.012, .43, .03, PLAS(), [-.566, .435, s * .305])),
    ...[[.15, .17], [-.17, .13]].flatMap(([z, r]) => [mesh(new THREE.TorusGeometry(r, .008, 10, 48), PLAS(), [-.56, .43, z], [0, Math.PI / 2, 0]), cyl(.04, .04, .035, BLK(), [-.55, .43, z], X), ...Array.from({ length: 7 }, (_, i) => { const a = i * TAU / 7; return box(.006, r - .04, .035, BLK(), [-.558, .43 + Math.cos(a) * (r + .03) / 2, z + Math.sin(a) * (r + .03) / 2], [a, 0, 0]); })]));
  part('rmount', [0, 1, 0], .1, ...[-1, 1].map(s => box(.04, .03, .04, RUB(), [-.605, .662, s * .29]))); [-1, 1].forEach(s => h.bolt('rmount', [-.605, .69, s * .29], [0, 1, 0], .1, .025, .006, 0, 1));
  part('guide', [-1, .1, 0], .4, box(.025, .03, .9, PLAS(), [-.705, .6, 0]), ...[-1, 0, 1].map(s => box(.012, .06, .05, PLAS(), [-.71, .625, s * .42]))); [-1, 0, 1].forEach(s => h.bolt('guide', [-.722, .64, s * .42], [-1, 0, 0], .1, .025, .006, 0, 1));
  part('adc', [0, 1, 0], .4, slab(.12, .025, .74, .01, PLAS(), [-.6, .703, 0]), slab(.2, .05, .3, .02, PLAS(), [-.46, .718, .2])); [-1, 1].forEach(s => { h.bolt('adc', [-.6, .721, s * .33], [0, 1, 0], .1, .02, .005, 0, 1); h.bolt('adc', [-.54, .721, s * .35], [0, 1, 0], .1, .02, .005, 1, 1); });
  part('hup', [.2, 1, .3], .3, pipe([[-.585, .6, .25], [-.52, .618, .248], [-.42, .65, .232], [-.32, .67, .18], [-.23, .68, .14]], .017, RUB()), cyl(.022, .022, .03, PLAS(), [-.575, .6, .25], X));
  part('hlow', [.1, -1, .2], .3, pipe([[-.585, .27, .3], [-.5, .25, .3], [-.4, .3, .27], [-.3, .4, .22], [-.24, .45, .16]], .017, RUB()), cyl(.022, .022, .03, PLAS(), [-.575, .27, .3], X));
  part('hca', [.2, .3, -1], .3, pipe([[-.62, .6, -.32], [-.54, .62, -.36], [-.42, .62, -.34], [-.3, .66, -.28]], .013, RUB()), cyl(.018, .018, .03, PLAS(), [-.6, .605, -.325], X));
  part('hcl', [.1, -1, -.2], .3, pipe([[-.62, .25, -.32], [-.54, .24, -.36], [-.42, .28, -.34], [-.3, .36, -.3]], .013, RUB()), cyl(.018, .018, .03, PLAS(), [-.6, .25, -.325], X));
  part('hpump', [-.2, -1, 0], .3, cyl(.028, .028, .07, BLK(), [-.36, .36, -.14], X));
  part('hheat', [-.2, -1, 0], .3, pipe([[-.36, .335, -.14], [-.37, .27, -.13], [-.33, .24, -.06], [-.24, .3, .02]], .011, RUB()));
  part('tcap', [0, 1, 0], .16, cyl(.028, .028, .03, mat(0x2b5fa8, .5, .1), [-.2, .85, -.5]));
  part('cplug', [.3, -1, -.3], .16, box(.03, .045, .03, mat(0x7a4d8c, .6, .1), [-.545, .27, -.3]), pipe([[-.53, .27, -.3], [-.48, .3, -.33], [-.42, .38, -.36]], .005, BLK()));
  part('ctank', [0, 1, -.4], .4, mesh(new THREE.SphereGeometry(.085, 28, 20), mat(0xe9eef0, .3, 0, { transparent: true, opacity: .75 }), [-.2, .76, -.5]), pipe([[-.2, .69, -.5], [-.24, .6, -.46], [-.28, .5, -.36]], .009, RUB()));
  const nose = (z, o) => -.835 + o + .3 * Math.pow(Math.abs(z) / .86, 2.6), rim = o => [-.86, -.7, -.5, -.25, 0, .25, .5, .7, .86].map(z => [nose(z, o), z]);
  const PNT = () => mat(0x9fb4c4, .35, .3), strip = (y, hh) => flat([...rim(0), ...rim(.03).reverse()], hh, y, PNT(), [], false);
  part('bumper', [-1, 0, 0], .55, strip(.6, .09), strip(.42, .2), ...[-1, 1].map(s => box(.14, .3, .02, PNT(), [-.5, .42, s * .862])));
  [-1, 1].forEach(s => { h.bolt('bumper', [-.47, .565, s * .845], [0, -1, 0], .1, .02, .005, 0, 1); for (let i = 0; i < 5; i++) h.bolt('bumper', [-.43, .3 + i * .055, s * .85], [1, 0, 0], .1, .02, .005, 1, 1); }); [-.3, 0, .3].forEach(z => h.bolt('bumper', [-.74, .215, z], [0, -1, 0], .1, .02, .005, 2, 1));
  part('grille', [-1, .3, 0], .45, ...[.555, .585, .615, .645].map(y => box(.012, .012, .84, BLK(), [-.8, y, 0])), ...[-.42, 0, .42].map(z => box(.014, .12, .02, BLK(), [-.8, .6, z]))); [-.3, .3].forEach(z => h.bolt('grille', [-.795, .67, z], [0, 1, 0], .1, .02, .005, 0, 1));
  // filters. Sizes and positions by eye.
  const AB = [-.418, .638, .4];
  part('abase', [0, -1, 0], .1, box(.27, .008, .24, PLAS(), [AB[0], AB[1] - .086, AB[2]]), ...[-1, 1].flatMap(s => [box(.27, .09, .01, PLAS(), [AB[0], AB[1] - .045, AB[2] + s * .115]), box(.01, .09, .22, PLAS(), [AB[0] + s * .13, AB[1] - .045, AB[2]])]));
  part('asnow', [0, 1, 0], .16, box(.22, .006, .19, STEEL(), [AB[0], AB[1] + .002, AB[2]]));
  part('aelem', [0, 1, 0], .24, box(.225, .04, .195, mat(0xe8e2cf, .9, 0), [AB[0], AB[1] + .026, AB[2]]), ...Array.from({ length: 14 }, (_, i) => box(.004, .044, .185, mat(0xc9bf9f, .9, 0), [AB[0] - .1 + i * .0154, AB[1] + .026, AB[2]])));
  part('alid', [.1, 1, .25], .34, slab(.27, .048, .24, .022, BLK(), [AB[0], AB[1] + .073, AB[2]]), cyl(.036, .036, .07, BLK(), [AB[0] + .145, AB[1] + .085, AB[2] - .06], X, 32), ...[[-.145, -.07], [-.145, .07], [-.08, -.13], [0, -.13], [.08, -.13], [0, .13], [.145, .07], [.145, -.105]].map(([x, z]) => cyl(.013, .013, .04, BLK(), [AB[0] + x, AB[1] + .072, AB[2] + z])), ...[-.09, -.03, .03, .09].map(z => box(.2, .006, .012, BLK(), [AB[0], AB[1] + .098, AB[2] + z])));
  [[-.145, -.07], [-.145, .07], [-.08, -.13], [0, -.13], [.08, -.13], [0, .13], [.145, .07], [.145, -.105]].forEach(([x, z]) => h.bolt('alid', [AB[0] + x, AB[1] + .095, AB[2] + z], [0, 1, 0], .1, .03, .006, 0, 1));
  // air mass meter, the hose to the turbo and the warm air duct are their own parts, so the intake job can part them
  part('amaf', [.1, 1, .25], .34, cyl(.039, .039, .05, PLAS(), [AB[0] + .205, AB[1] + .085, AB[2] - .06], X, 32), cyl(.042, .042, .008, BLK(), [AB[0] + .183, AB[1] + .085, AB[2] - .06], X, 32), box(.026, .024, .03, BLK(), [AB[0] + .207, AB[1] + .131, AB[2] - .06]), box(.02, .02, .022, mat(0x9aa1a6, .6, .1), [AB[0] + .207, AB[1] + .152, AB[2] - .06]));
  h.bolt('amaf', [AB[0] + .172, AB[1] + .134, AB[2] - .045], [0, 1, 0], .1, .02, .0045, 0, 1);
  part('ahose', [.1, 1, .25], .34, pipe([[AB[0] + .226, AB[1] + .085, AB[2] - .06], [AB[0] + .25, AB[1] + .084, AB[2] - .07], [AB[0] + .29, AB[1] + .078, AB[2] - .11], [AB[0] + .33, AB[1] + .06, AB[2] - .2]], .033, RUB()), mesh(new THREE.TorusGeometry(.0345, .003, 8, 40), STEEL(), [AB[0] + .238, AB[1] + .085, AB[2] - .064], [0, Math.PI / 2, 0]));
  part('ahot', [.3, 1, -.3], .3, pipe([[AB[0] + .13, AB[1] - .045, AB[2] - .06], [AB[0] + .155, AB[1] - .05, AB[2] - .08], [AB[0] + .17, AB[1] - .075, AB[2] - .15], [AB[0] + .165, AB[1] - .11, AB[2] - .2]], .019, RUB()));
  // battery behind the air filter housing, long side front to back, on its tray
  const BT = [-.165, .747, .525];
  part('batt', [0, 1, .15], .42, slab(.242, .165, .17, .01, BLK(), [BT[0], BT[1] - .01, BT[2]]), slab(.238, .024, .166, .008, PLAS(), [BT[0], BT[1] + .084, BT[2]]), ...[-1, 1].flatMap(s => [cyl(.009, .009, .022, STEEL(), [BT[0] + s * .085, BT[1] + .104, BT[2] - .055]), box(.034, .012, .026, STEEL(), [BT[0] + s * .085, BT[1] + .104, BT[2] - .055])]),
    pipe([[BT[0] - .1, BT[1] + .106, BT[2] - .055], [BT[0] - .125, BT[1] + .1, BT[2] - .075], [BT[0] - .13, BT[1] + .02, BT[2] - .1]], .006, mat(0x8d2b25, .7, .05)), pipe([[BT[0] + .1, BT[1] + .106, BT[2] - .055], [BT[0] + .125, BT[1] + .1, BT[2] - .07], [BT[0] + .13, BT[1] + .02, BT[2] - .095]], .006, BLK()), box(.03, .014, .07, STEEL(), [BT[0] - .127, BT[1] - .08, BT[2] - .02]));
  [-1, 1].forEach(s => h.bolt('batt', [BT[0] + s * .085, BT[1] + .11, BT[2] - .078], [0, 0, -1], .1, .03, .0045, 0, 1)); h.bolt('batt', [BT[0] - .134, BT[1] - .068, BT[2] - .02], [0, 1, 0], .1, .03, .007, 1, 1);
  part('btray', [0, 1, 0], .2, slab(.27, .012, .19, .005, PLAS(), [BT[0], BT[1] - .101, BT[2]]), ...[-1, 1].map(s => box(.27, .02, .006, PLAS(), [BT[0], BT[1] - .092, BT[2] + s * .093])), slab(.06, .012, .05, .005, PLAS(), [BT[0] + .06, BT[1] - .101, BT[2] - .115]));
  [[-.05, 0], [.07, .03], [.06, -.118]].forEach(([x, z]) => h.bolt('btray', [BT[0] + x, BT[1] - .09, BT[2] + z], [0, 1, 0], .1, .03, .0065, 0, 1));
  // DSG only. VW's drawings put the filter housing upright on top of the gearbox, near the oil cooler, and the drain plug underneath beside the lower engine mount. Exact spots by eye.
  const DF = [-.14, .59, .355], DP = [-.06, .312, .33];
  part('dfilt', [0, 1, 0], .3, lathe([[0, .1], [.022, .1], [.034, .092], [.036, .03], [.04, .026], [.04, 0], [.032, -.004], [.032, .02], [0, .02]], BLK(), DF), ...Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12; return box(.005, .055, .005, BLK(), [DF[0] + Math.cos(a) * .0355, DF[1] + .06, DF[2] + Math.sin(a) * .0355], [0, -a, 0]); }));
  h.bolt('dfilt', [DF[0], DF[1] + .102, DF[2]], [0, 1, 0], .1, .008, .0125, 0, 1);
  part('dfelem', [0, 1, 0], .22, cyl(.027, .027, .08, mat(0xd8c89a, .9, 0), [DF[0], DF[1] + .035, DF[2]], null, 36), ...[-.007, .077].map(y => cyl(.029, .029, .005, STEEL(), [DF[0], DF[1] + y, DF[2]], null, 36)), cyl(.013, .013, .012, STEEL(), [DF[0], DF[1] - .014, DF[2]]));
  part('dplug', [0, -1, 0], .1, cyl(.026, .03, .018, CAST(), [DP[0], DP[1], DP[2]], null, 36), cyl(.012, .012, .002, BLK(), [DP[0], DP[1] - .0095, DP[2]], null, 24));
  h.bolt('dplug', [DP[0], DP[1] - .013, DP[2]], [0, -1, 0], .14, .016, .0115, 0, 1); h.bolt('dplug', [DP[0], DP[1] + .004, DP[2]], [0, -1, 0], .12, .075, .0075, 1, 1);
  part('dadapt', [0, -1, .3], .2, cyl(.012, .012, .05, mat(0xb0392f, .45, .3), [DP[0], DP[1] - .034, DP[2]]), cyl(.017, .017, .016, STEEL(), [DP[0], DP[1] - .05, DP[2]]), pipe([[DP[0], DP[1] - .055, DP[2]], [DP[0] - .02, .215, DP[2] + .02], [-.25, .19, .42], [-.44, .24, .56], [-.5, .45, .64], [-.5, .68, .66]], .008, mat(0xb0392f, .6, .1), 90), slab(.11, .2, .08, .02, mat(0xe3e6e8, .6, .05), [-.5, .81, .66]), cyl(.02, .02, .04, mat(0xb0392f, .45, .3), [-.5, .695, .66]));
  // upgrade kits, drawn from the maker's own photos, sizes by eye except the 22 mm bar and the 3 inch pipe
  const RED = () => mat(0xb3261e, .45, .35);
  part('tbar', [0, -1, 0], .24, cyl(.011, .011, .8, RED(), [MX, .213, 0], Z), ...[1, -1].map(s => { const g = new THREE.Group(); g.scale.z = s; g.add(flat([[MX - .036, .27], [MX - .036, .395], [MX + .036, .395], [MX + .036, .27]], .0065, .2415, RED(), [[MX, .36, .008], [MX + .02, .3, .006]], false), ...[-1, 1].map(q => box(.0065, .048, .124, RED(), [MX + q * .033, .214, .333])), box(.07, .04, .0065, RED(), [MX, .212, .394]), flat([[MX + .03, .345], [MX + .03, .395], [MX + .07, .408], [MX + .096, .404], [MX + .096, .376], [MX + .06, .345]], .0065, .2325, RED(), [[MX + .08, .39, .0055]], false), cyl(.0135, .0135, .005, STEEL(), [MX, .2435, .36]), cyl(.011, .011, .01, STEEL(), [MX + .08, .2378, .39])); return g; }));
  part('tback', [1, 0, 0], .2, ...[1, -1].map(s => { const g = new THREE.Group(); g.scale.z = s; g.add(flat([[MX - .016, .276], [MX - .016, .384], [MX + .036, .384], [MX + .036, .276]], .005, .2555, DARK(), [[MX, .36, .008], [MX + .02, .3, .006]], false)); return g; }));
  [1, -1].forEach(s => { h.bolt('tbar', [MX, .235, s * .36], [0, -1, 0], .1, .038, .0085, 0, 1, 1); h.bolt('tbar', [MX + .02, .2575, s * .3], [0, 1, 0], .1, .03, .0062, 1, 1, 1); h.bolt('tbar', [MX + .08, .2515, s * .39], [0, 1, 0], .1, .032, .0062, 2, 1, 1); });
  const NK = [AB[0] + .18, AB[1] + .085, AB[2] - .06];
  part('ihose', [-1, .6, 0], .2, cyl(.0415, .0415, .06, RUB(), [NK[0] - .03, NK[1], NK[2]], X, 40), ...[-.012, -.048].map(x => mesh(new THREE.TorusGeometry(.0425, .0028, 8, 44), STEEL(), [NK[0] + x, NK[1], NK[2]], [0, Math.PI / 2, 0])));
  [-.012, -.048].forEach(x => h.bolt('ihose', [NK[0] + x, NK[1] + .046, NK[2] + .012], [0, .3, 1], .1, .02, .0042, 0, 1));
  const TE = [-.405, .71, .405], TD = [-.62, -.32, .5];
  part('itube', [-.3, 1, 0], .3, pipe([[NK[0] - .03, NK[1], NK[2]], [-.325, .74, .342], [-.365, .732, .362], TE], .038, BLK(), 60), box(.03, .06, .004, BLK(), [-.35, .69, .322]));
  part('ishield', [-.3, 1, 0], .3, box(.25, .004, .22, BLK(), [-.43, .585, .4]), box(.25, .15, .004, BLK(), [-.43, .66, .29]), box(.004, .13, .22, BLK(), [-.305, .65, .4]), ...[[-.52, .32], [-.52, .48], [-.34, .48]].map(([x, z]) => cyl(.012, .012, .016, RUB(), [x, .577, z])));
  [.012, -.012].forEach(q => h.bolt('itube', [-.35 + q * .7, .677 + q, .325], [0, 0, 1], .1, .034, .0045, 0, 1, 1));
  { const L = Math.hypot(...TD), at = t => TE.map((p, i) => p + TD[i] / L * t), pl = []; for (let i = 0; i <= 44; i++) pl.push([(i % 2 ? .001 : -.004) + .072 - .022 * i / 44, .03 + .1 * i / 44]);
    part('ifilter', [-.6, .4, .5], .24, lathe([[.0385, -.012], [.042, -.012], [.042, .018], [.074, .026], [.074, .034]], RUB(), at(0), at(1)), lathe(pl, mat(0x8a2f2b, .9, 0), at(0), at(1)), lathe([[.052, .128], [.052, .14], [.045, .146], [0, .146]], RUB(), at(0), at(1)), lathe([[.043, -.004], [.0445, -.004], [.0445, .006], [.043, .006]], STEEL(), at(0), at(1))); h.bolt('ifilter', [at(.001)[0] + .01, at(.001)[1] + .047, at(.001)[2]], [.8, .3, 0], .1, .02, .0042, 0, 1); }
  const FB = [.06, .6, -.43];
  part('ffhouse', [0, -1, 0], .14, lathe([[0, -.08], [.05, -.08], [.055, .08], [.047, .08], [.046, -.073], [0, -.073]], CAST(), [FB[0], FB[1], FB[2]]), box(.03, .08, .07, CAST(), [FB[0], FB[1] + .01, FB[2] - .06])); [.03, -.02].forEach(y => h.bolt('ffhouse', [FB[0] + .017, FB[1] + y, FB[2] - .075], [1, 0, 0], .1, .03, .006, 0, 1)); h.bolt('ffhouse', [FB[0] - .017, FB[1] + .01, FB[2] - .075], [-1, 0, 0], .1, .02, .007, 1, 1);
  part('ffelem', [0, 1, 0], .3, cyl(.04, .04, .14, mat(0xd9c58a, .9, 0), [FB[0], FB[1] + .005, FB[2]], null, 36), cyl(.043, .043, .01, mat(0x2f6f3e, .6, 0), [FB[0], FB[1] + .078, FB[2]], null, 36), ...Array.from({ length: 18 }, (_, i) => box(.003, .13, .003, mat(0xb39d5c, .9, 0), [FB[0] + Math.cos(i * TAU / 18) * .041, FB[1] + .005, FB[2] + Math.sin(i * TAU / 18) * .041])));
  part('fflid', [.5, 1, .35], .3, cyl(.06, .06, .014, CAST(), [FB[0], FB[1] + .09, FB[2]], null, 36), ...[-.025, 0, .025].flatMap((z, i) => [cyl(.007, .007, .03, STEEL(), [FB[0] + .01, FB[1] + .11, FB[2] + z]), pipe([[FB[0] + .01, FB[1] + .12, FB[2] + z], [FB[0] + .03, FB[1] + .16, FB[2] + z], [FB[0] + .1, FB[1] + .165, FB[2] + z + .02], [FB[0] + .16, FB[1] + .13 - i * .01, FB[2] + z + .05]], .0075, RUB())]));
  for (const deg of [102, 42, -22, -95, 180]) { const a = deg * Math.PI / 180; /* VW's order, drawing N20-10987, hoses leaving on the far side */ h.bolt('fflid', [FB[0] + Math.cos(a) * .053, FB[1] + .1, FB[2] + Math.sin(a) * .053], [0, 1, 0], .1, .03, .0045, 0, 1); }
  const CB = [.74, .72, -.3];
  part('celem', [1, -.15, 0], .3, box(.2, .03, .27, mat(0xdfe5e8, .9, 0), CB), ...Array.from({ length: 16 }, (_, i) => box(.2, .034, .004, mat(0x8c979e, .9, 0), [CB[0], CB[1], CB[2] - .125 + i * .0167])));
  part('csheet', [1, 0, 0], .34, box(.29, .003, .27, STEEL(), [CB[0] + .04, CB[1] - .0195, CB[2]]));
  part('cblow', [0, -1, 0], .1, cyl(.1, .095, .11, BLK(), [CB[0], CB[1] - .08, CB[2]], null, 40), ...[-1, 1].map(s => box(.21, .045, .012, BLK(), [CB[0], CB[1], CB[2] + s * .143])), box(.012, .045, .28, BLK(), [CB[0] - .108, CB[1], CB[2]]));
  part('ccover', [1, -.5, 0], .3, box(.012, .05, .3, BLK(), [CB[0] + .108, CB[1], CB[2]]), ...[-.1, 0, .1].map(z => box(.014, .014, .024, STEEL(), [CB[0] + .114, CB[1] + .03, CB[2] + z])));
  part('glove', [.5, -1, 0], .34, slab(.03, .2, .42, .015, mat(0x4b5157, .8, 0), [CB[0] + .2, CB[1] - .02, CB[2]]), box(.12, .012, .38, mat(0x3a3f44, .8, 0), [CB[0] + .14, CB[1] - .1, CB[2]]), box(.012, .02, .09, STEEL(), [CB[0] + .218, CB[1] + .05, CB[2]]));
  // service parts
  part('ofilter', [-1, .1, 0], .4, cyl(.043, .043, .13, CAST(), [-.315, .51, .02], null, 40), box(.05, .1, .08, CAST(), [-.275, .53, .02]), slab(.09, .05, .12, .01, STEEL(), [-.315, .605, .02]));
  h.bolt('ofilter', [-.315, .4, .02], [0, -1, 0], .16, .02, .026, 0, 1); h.bolt('ofilter', [-.315, .376, .02], [0, -1, 0], .24, .008, .008, 1, 1);
  part('ofelem', [0, -1, 0], .3, cyl(.03, .03, .1, mat(0xd8c89a, .9, 0), [-.315, .47, .02], null, 36), ...[.421, .519].map(y => cyl(.032, .032, .004, RUB(), [-.315, y, .02], null, 36)));
  part('pan', [.1, -1, 0], .25, slab(.62, .02, .8, .009, PLAS(), [-.29, .185, 0]), ...[-.2, 0, .2].map(z => box(.5, .008, .02, BLK(), [-.29, .172, z])));
  const pb = (x, z, fi = 0) => h.bolt('pan', [x, .173, z], [0, -1, 0], .1, .015, .005, fi, 1); [-.45, -.3, -.15].forEach(x => pb(x, .375)); [-.5, -.38, -.24, -.1].forEach(x => pb(x, -.375)); [-.25, 0, .25].forEach(z => pb(.0, z, 1)); pb(-.58, 0);
}
