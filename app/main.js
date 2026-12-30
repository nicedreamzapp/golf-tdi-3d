import * as THREE from 'three';
import { OrbitControls } from 'orbit';
import { RoomEnvironment } from 'room';
import { PARTS, SRC, DD } from 'parts';
import { PAIN, JOBS, JG, STAGES, tally } from 'jobs';
import chassis from 'chassis';
import BODY from 'body';

// Metres. x = rearward from the front axle, y = up from the ground, +z = car's left (driver side).
const WB = 2.637, LEN = 4.255, WID = 1.799, HGT = 1.452, FRONT = -0.84, WAGON = { len: 4.562, hgt: 1.463 };
const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let renderer, no3d = false;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true }); }
catch { no3d = true; renderer = { domElement: $('c'), setPixelRatio() { }, setSize() { }, render() { }, setAnimationLoop() { } }; $('no3d').hidden = false; $('cams').hidden = true; } // the written guide still works without 3D
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe3e6);
if (!no3d) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const cam = new THREE.PerspectiveCamera(35, 1, 0.02, 60);
const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.minDistance = .25; ctl.maxDistance = 14;
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-3, 6, 4); scene.add(sun);
const grid = new THREE.GridHelper(8, 32, 0xb4bbc0, 0xcdd2d6); grid.position.x = 1.3; scene.add(grid);

const mat = (c, r = .45, m = .85, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, ...o });
const STEEL = () => mat(0xb9bec2, .32), DARK = () => mat(0x4a5056, .55, .6), RUB = () => mat(0x1d1f21, .9, 0), CAST = () => mat(0x8d9398, .6, .7),
  BLK = () => mat(0x2a2d31, .7, .2), BOLT = () => mat(0xd98a1f, .35, .8), PLAS = () => mat(0x33383d, .8, .05);

const P = {};   // key -> {g, dir, amt}
const root = new THREE.Group(); scene.add(root);
function part(key, dir, amt, ...objs) {
  const g = new THREE.Group(); g.userData.key = key; objs.flat().forEach(o => g.add(o));
  root.add(g); (P[key] ||= []).push({ g, dir: V(...dir).normalize(), amt }); return g;
}
const mesh = (geo, m, p, r) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); return x; };
const box = (w, h, d, m, p, r) => mesh(new THREE.BoxGeometry(w, h, d), m, p, r);
const cyl = (r1, r2, l, m, p, r, s = 40) => mesh(new THREE.CylinderGeometry(r1, r2, l, s), m, p, r);
const Z = [Math.PI / 2, 0, 0], X = [0, 0, Math.PI / 2];
function pipe(pts, r, m, seg = 120, open = true) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal');
  return mesh(new THREE.TubeGeometry(c, seg, r, 28, false), m);
}
function slab(w, h, d, rad, m, p, r) { // rounded-section body, extruded along z
  const s = new THREE.Shape(), a = w / 2 - rad, b = h / 2 - rad;
  s.absarc(a, b, rad, 0, Math.PI / 2); s.absarc(-a, b, rad, Math.PI / 2, Math.PI); s.absarc(-a, -b, rad, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, rad, 1.5 * Math.PI, 2 * Math.PI); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - .02, bevelSize: .01, bevelThickness: .01, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -(d - .02) / 2);
  return mesh(g, m, p, r);
}
function bolt(key, pos, axis, amt, len = .03, r = .0065, fi = 0, side = 0, nut = 0, own = 0) { // head at pos, shank runs along -axis
  const g = new THREE.Group(), m = BOLT();
  g.add(cyl(r * 1.5, r * 1.5, .006, m, [0, -.003, 0], null, 20), cyl(r, r, .009, m, [0, .0045, 0], null, 6), cyl(r * .6, r * .6, len, m, [0, -len / 2 - .005, 0], null, 12));
  g.quaternion.setFromUnitVectors(V(0, 1, 0), V(...axis).normalize()); g.position.set(...pos); g.userData.key = key;
  root.add(g); const d = V(...axis).normalize(), o = { g, dir: d, amt, bolt: true, fi, side, own }; (P[key] ||= []).push(o);
  if (nut) { const n = new THREE.Group(); n.add(cyl(r * 1.05, r * 1.05, .009, m, null, null, 6)); n.quaternion.copy(g.quaternion); n.position.copy(g.position).addScaledVector(d, -len); n.userData.key = key; root.add(n); P[key].push({ g: n, dir: d.clone().negate(), amt, bolt: true, fi, side, own, aux: 1 }); }
  return o;
}

/* ---------- engine (transverse, belt end on the car's right) ---------- */
{
  const e = new THREE.Group();
  for (let i = 0; i < 4; i++) e.add(cyl(.0405, .0405, .012, DARK(), [-.115, .655, .105 - i * .088], [.0, 0, .2]));
  part('block', [-1, .1, 0], .55, slab(.25, .27, .43, .03, CAST(), [-.13, .515, -.03]), cyl(.075, .075, .03, DARK(), [-.13, .42, -.265], Z), cyl(.05, .05, .03, DARK(), [-.2, .55, -.265], Z), box(.05, .3, .015, BLK(), [-.13, .55, -.253]), e);
  part('head', [-.5, 1, 0], .62, slab(.24, .12, .43, .02, CAST(), [-.105, .715, -.03]), slab(.25, .06, .42, .025, BLK(), [-.1, .805, -.03]), ...[0, 1, 2, 3].map(i => cyl(.014, .014, .06, STEEL(), [-.1, .85, .105 - i * .088])), cyl(.028, .028, .03, BLK(), [-.16, .85, -.2]));
  // lower engine mount, subframe to gearbox: position by eye, 1 bolt up into the bushing in the subframe, 2 into the gearbox
  part('pmount', [-.3, -1, .2], .3, cyl(.03, .03, .034, RUB(), [.24, .252, 0]), cyl(.013, .013, .044, STEEL(), [.24, .252, 0]), slab(.2, .02, .044, .008, CAST(), [.125, .262, .015], [0, .12, 0]), slab(.07, .03, .06, .01, CAST(), [.035, .272, .03]));
  [[.055, .012], [.01, .045]].forEach(([x, z]) => bolt('pmount', [x, .255, z], [0, -1, 0], .16, .045)); bolt('pmount', [.24, .228, 0], [0, -1, 0], .2, .06, .009, 1);
  part('sump', [-.4, -1, 0], .3, slab(.24, .09, .4, .03, DARK(), [-.13, .325, -.03]), slab(.16, .05, .2, .02, DARK(), [-.13, .27, -.08]));
  bolt('sump', [-.03, .27, -.08], [1, -.2, 0], .5, .02, .009);
  part('gbox', [-.3, 0, 1], .5, cyl(.17, .15, .1, CAST(), [-.1, .47, .245], Z), slab(.24, .28, .22, .07, CAST(), [-.08, .45, .4]), cyl(.07, .07, .12, CAST(), [.06, .36, .32], Z));
}
/* ---------- turbo + manifold ---------- */
part('turbo', [-.1, 1, .5], .62,
  pipe([[.03, .69, -.14], [.055, .66, -.05], [.06, .64, .04], [.075, .67, .1]], .021, CAST()),
  ...[0, 1, 2, 3].map(i => box(.012, .05, .05, CAST(), [.018, .69, .105 - i * .088])), ...[0, 1, 2, 3].map(i => cyl(.017, .017, .04, CAST(), [.035, .68, .105 - i * .088], X)),
  mesh(new THREE.TorusGeometry(.043, .026, 20, 40), CAST(), [.11, .7, .135]), cyl(.043, .043, .045, CAST(), [.11, .7, .135], Z), cyl(.032, .032, .05, DARK(), [.11, .7, .175], Z),
  mesh(new THREE.TorusGeometry(.045, .023, 20, 40), STEEL(), [.11, .7, .215]), cyl(.03, .034, .06, STEEL(), [.11, .7, .25], Z), cyl(.038, .038, .035, BLK(), [.1, .8, .2]), cyl(.004, .004, .08, STEEL(), [.1, .76, .17]));
/* ---------- emission control module (behind the engine) ---------- */
{
  const mx = .205;
  part('tclip', [.4, 1, .4], .5, mesh(new THREE.TorusGeometry(.045, .007, 12, 48), STEEL(), [.17, .7, .095]), box(.018, .03, .014, STEEL(), [.17, .752, .095]));
  part('doc', [.5, 1, 0], .55, cyl(.066, .066, .15, STEEL(), [mx, .695, -.03], Z), cyl(.044, .066, .03, STEEL(), [mx - .008, .695, .06], Z), cyl(.044, .044, .02, STEEL(), [mx - .02, .698, .082], Z), ...[-.09, .03].map(z => mesh(new THREE.TorusGeometry(.066, .003, 8, 48), DARK(), [mx, .695, z])), cyl(.006, .006, .05, DARK(), [mx + .02, .775, -.01]));
  const hood = slab(.16, .4, .07, .075, STEEL(), [mx + .012, .585, -.145]);
  part('mixer', [.35, .1, -1], .48, hood, box(.05, .03, .02, DARK(), [mx + .02, .78, -.12]));
  part('inj', [.2, 1, -.8], .62, cyl(.016, .02, .04, STEEL(), [mx + .01, .795, -.15]), cyl(.011, .011, .035, BLK(), [mx + .01, .83, -.15]), pipe([[mx + .01, .82, -.15], [mx + .05, .84, -.16], [mx + .07, .8, -.19]], .005, BLK(), 30), pipe([[mx - .005, .8, -.15], [mx - .04, .83, -.17], [mx - .06, .8, -.2]], .005, BLK(), 30));
  part('dpf', [1, .15, 0], .62, cyl(.088, .088, .2, STEEL(), [mx + .012, .475, -.005], Z, 56), ...[-.1, -.05, .06].map(z => mesh(new THREE.TorusGeometry(.0885, .0035, 8, 56), DARK(), [mx + .012, .475, z])),
    cyl(.05, .088, .035, STEEL(), [mx + .012, .475, .112], Z), pipe([[mx + .015, .465, .12], [mx + .03, .44, .15], [mx + .05, .405, .16], [mx + .07, .385, .16]], .031, STEEL(), 40), pipe([[mx + .1, .5, -.16], [mx + .11, .58, -.17], [mx + .1, .65, -.19]], .005, DARK(), 30), cyl(.006, .006, .05, DARK(), [mx + .06, .56, .03], [0, 0, -.5]));
  part('mbolts', [-.2, -1, -.6], .3, slab(.05, .12, .02, .01, CAST(), [.1, .4, -.17]), slab(.04, .16, .02, .01, CAST(), [.085, .56, .07]), ...[[.1, .44, -.155], [.1, .36, -.155], [.085, .63, .085], [.085, .5, .085]].map(p => cyl(.009, .009, .014, mat(0xc9a227), p, Z)));
  part('egr', [-.1, -.5, 1], .55, cyl(.05, .05, .12, CAST(), [.12, .47, .17], Z), cyl(.028, .028, .05, BLK(), [.12, .55, .19]), pipe([[.12, .5, .22], [.12, .57, .25], [.115, .65, .25], [.11, .69, .25]], .022, CAST(), 40), mesh(new THREE.TorusGeometry(.055, .006, 10, 44), STEEL(), [.13, .47, .115]));
}
/* ---------- front pipe ---------- */
const PR = .0275;
{
  part('clip', [.6, .7, .7], .3, mesh(new THREE.TorusGeometry(.036, .006, 12, 44), STEEL(), [.275, .385, .16], [0, Math.PI / 2, .0]), mesh(new THREE.TorusGeometry(.031, .002, 8, 44), mat(0x9a7b4f), [.283, .383, .16], [0, Math.PI / 2, 0]));
  bolt('clip', [.275, .432, .16], [0, .3, 1], .42, .03, .005);
  const flex = new THREE.Group(); const a = V(.33, .355, .15), b = V(.52, .25, .085), dir = b.clone().sub(a), L = dir.length();
  const fg = new THREE.Group(); fg.add(cyl(.041, .041, L, STEEL()));
  for (let i = 0; i < 22; i++) fg.add(mesh(new THREE.TorusGeometry(.0415, .0028, 8, 40), DARK(), [0, -L / 2 + .015 + i * (L - .03) / 21, 0], [Math.PI / 2, 0, 0]));
  fg.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); fg.position.copy(a.clone().add(b).multiplyScalar(.5)); flex.add(fg);
  part('front', [.15, -1, .25], .24, flex, pipe([[.285, .38, .16], [.31, .366, .156], [.335, .352, .149]], PR, STEEL(), 30), pipe([[.515, .253, .087], [.58, .222, .06], [.68, .212, .025], [.82, .212, .0], [1.0, .212, -.005], [1.24, .215, 0]], PR, STEEL(), 120),
    cyl(.034, .034, .05, STEEL(), [.9, .212, -.003], X), ...[-1, 1].map(s => pipe([[.6, .222, .055 + s * .025], [.63, .2, .05 + s * .05], [.66, .19, .02 + s * .07]], .006, DARK(), 30)));
  part('bracket', [.1, -1, 0], .42, slab(.05, .014, .3, .006, DARK(), [.665, .175, .02]), ...[-1, 1].map(s => cyl(.014, .028, .035, RUB(), [.662, .193, .02 + s * .07])));
  [-1, 1].forEach(s => bolt('bracket', [.665, .166, .02 + s * .13], [0, -1, 0], .6, .028));
  part('flap', [.1, -.35, 1], .42, slab(.085, .075, .05, .012, BLK(), [.9, .2, .075]), cyl(.024, .024, .05, CAST(), [.93, .2, .1], Z), box(.03, .025, .03, PLAS(), [.865, .175, .1]));
  [[.872, .228], [.93, .17]].forEach(([x, y]) => { bolt('flap', [x, y, .105], [0, .1, 1], .58, .03, .005); const n = cyl(.0085, .0085, .007, BOLT(), [x, y, .046], Z, 6); const g = new THREE.Group(); g.add(n); g.userData.key = 'flap'; root.add(g); P.flap.push({ g, dir: V(0, -.1, -1).normalize(), amt: .3, bolt: true, fi: 0, side: 0 }); P.flap.at(-2).fi = 1; });
}
/* ---------- factory cat-back ---------- */
// One tail pipe at the driver side, the pipe going over the beam, and the rear clamp on the crosswise piece, as in VW's torsion beam drawing
const JOIN = [2.7, .3115, .035], TIP = .58, MID = [[1.285, .215, 0], [1.5, .215, .005], [1.78, .222, .02], [1.9, .245, .07], [2.02, .285, .125], [2.15, .33, .165], [2.34, .374, .18], [2.5, .366, .185], [2.62, .338, .17], [2.685, .32, .11], [2.7, .3125, .05], JOIN], MUFP = [JOIN, [2.702, .31, .01], [2.73, .302, -.06], [2.8, .293, -.09], [2.96, .285, -.1]], TAIL = [[3.06, .29, .38], [3.06, .29, .47], [3.085, .288, .55], [3.15, .28, .58], [3.21, .27, .58], [3.285, .262, .58]];
const tip = (r1, l, c, x, z) => { const t = mesh(new THREE.CylinderGeometry(r1, r1 * .96, l, 48, 1, true), mat(c, .1, 1), [x, .262, z], X); return t; };
// The SportWagen's rear bumper sits further back, so its tail pipe and tip reach further. Layers hide the other set from the picture and from taps.
const WAG = .36, only = (car, o) => { o.userData.car = car; return o; }, tail = (r, rt, l, col, x) => [only('hatch', tip(rt, l, col, x, TIP)), only('wagon', pipe([[3.27, .264, .58], [3.45, .262, .58], [3.25 + WAG, .262, .58]], r, STEEL(), 20)), only('wagon', tip(rt, l, col, x + WAG, TIP))];
{
  part('brace', [0, -1, 0], .5, slab(.075, .012, .46, .005, CAST(), [1.12, .165, 0]), ...[-1, 1].map(s => box(.075, .03, .05, CAST(), [1.12, .178, s * .215])));
  [-1, 1].forEach(s => [-1, 1].forEach(q => bolt('brace', [1.12 + q * .022, .158, s * .215], [0, -1, 0], .68, .022)));
  part('clamp', [0, .25, -1], .3, cyl(.032, .032, .1, STEEL(), [1.27, .215, 0], X), box(.1, .04, .012, STEEL(), [1.27, .228, -.036]));
  [-1, 1].forEach(q => bolt('clamp', [1.27 + q * .026, .255, -.045], [0, 1, -.3], .42, .04));
  part('mid', [0, -1, 0], .3, pipe(MID, PR, STEEL(), 220), pipe([[1.86, .24, .045], [1.87, .28, .085]], .006, DARK(), 12));
  part('clampr', [1, .3, 0], .16, cyl(.032, .032, .09, STEEL(), JOIN, Z), box(.012, .036, .09, STEEL(), [JOIN[0] + .036, JOIN[1] + .008, JOIN[2]]));
  [-1, 1].forEach(q => bolt('clampr', [JOIN[0] + .045, JOIN[1] + .034, JOIN[2] + q * .024], [.3, 1, 0], .24, .04));
  part('rear', [.4, -1, 0], .3, pipe(MUFP, PR, STEEL(), 80),
    slab(.24, .15, .72, .07, STEEL(), [3.06, .285, .06]), ...[-.3, .42].map(z => slab(.246, .156, .012, .073, DARK(), [3.06, .285, z])),
    pipe(TAIL, .026, STEEL(), 90), ...tail(.026, .036, .1, 0xe6e8ea, 3.25),
    pipe([[3.02, .36, -.3], [3.0, .385, -.37]], .006, DARK(), 12), pipe([[3.1, .31, .52], [3.12, .36, .5], [3.14, .39, .46]], .006, DARK(), 16));
  const hang = (k, x, y, z) => { part(k, [0, .55, Math.sign(z) || 1], .3, mesh(new THREE.TorusGeometry(.022, .012, 14, 32), RUB(), [x, y, z]), box(.05, .02, .05, CAST(), [x, y + .045, z]), cyl(.006, .006, .05, DARK(), [x, y + .02, z], Z)); bolt(k, [x + .035, y + .03, z], [0, -1, 0], .22, .035); };
  hang('hangR', 3.0, .395, -.385); hang('hangL', 3.14, .395, .475); hang('hangM', 1.87, .29, .1);
}
/* ---------- new cat-back ("after") ---------- */
{
  const NP = .03175, S = () => mat(0xcfd6dc, .16, 1), W = () => mat(0x8a6fb0, .3, .9); // 2.5 in OD; tinted weld rings
  part('aft', [.4, -1, 0], .3, pipe(MID, NP, S(), 220), ...[[1.5, .215, .005], [2.42, .3725, .183]].map(p => cyl(NP + .002, NP + .002, .006, W(), p, X)));
  part('aftm', [.55, -1, 0], .42, pipe(MUFP, NP, S(), 80), slab(.2, .13, .46, .063, S(), [3.06, .285, .06]), ...[-.17, .29].map(z => slab(.204, .134, .008, .065, W(), [3.06, .285, z])),
    pipe([[3.06, .29, .26], ...TAIL.slice(1)], .029, S(), 90), ...tail(.029, .042, .11, 0xf2f4f5, 3.26),
    pipe([[3.02, .345, -.16], [3.0, .385, -.37]], .006, DARK(), 12), pipe([[3.1, .31, .52], [3.12, .36, .5], [3.14, .39, .46]], .006, DARK(), 16));
}
/* ---------- tanks, wheels, body ---------- */
part('fuel', [0, 1, -.6], .55, slab(.44, .16, .53, .06, PLAS(), [2.06, .36, -.215]), slab(.2, .1, .3, .04, PLAS(), [2.1, .445, .17]));
part('blue', [.5, .8, -1], .5, slab(.34, .15, .42, .06, mat(0x2f5f8f, .7, .05), [3.0, .53, -.42]), cyl(.06, .06, .02, BLK(), [3.0, .61, -.42]), pipe([[3.02, .6, -.55], [3.0, .65, -.68], [2.92, .8, -.75]], .014, BLK(), 30));
{
  const R = .316, w = .205;
  for (const [x, tr] of [[0, 1.549], [WB, 1.519]]) for (const s of [-1, 1]) {
    const z = s * tr / 2, g = [];
    g.push(mesh(new THREE.LatheGeometry([[.205, -w / 2 + .01], [.29, -w / 2], [R, -w / 2 + .025], [R, w / 2 - .025], [.29, w / 2], [.205, w / 2 - .01]].map(p => new THREE.Vector2(...p)), 64), RUB(), [x, R, z], Z));
    g.push(mesh(new THREE.CylinderGeometry(.206, .206, w - .03, 56, 1, true), STEEL(), [x, R, z], Z), mesh(new THREE.LatheGeometry([[.028, 0], [.074, 0], [.078, .008], [.078, .018], [.07, .024], [.034, .024], [.028, .018], [.028, 0]].map(p => new THREE.Vector2(...p)), 48), STEEL(), [x, R, z + s * .052], [s * Math.PI / 2, 0, 0]), mesh(new THREE.LatheGeometry([[.194, .056], [.206, .056], [.206, .082], [.198, .082], [.194, .056]].map(p => new THREE.Vector2(...p)), 56), STEEL(), [x, R, z], [s * Math.PI / 2, 0, 0]));
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + Math.PI / 2; for (const o of [-.13, .13]) { const b = box(.026, .135, .016, STEEL(), [x + Math.cos(a + o) * .137, R + Math.sin(a + o) * .137, z + s * .068]); b.rotation.z = a + o * .4 - Math.PI / 2; g.push(b); } }
    part('wheels', [0, 0, s], .45, g); Object.assign(P.wheels.at(-1), { side: s, ax: x ? 'r' : 'f' });
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + Math.PI / 2 + .628; bolt('wheels', [x + Math.cos(a) * .056, R + Math.sin(a) * .056, z + s * .077], [0, 0, s], .62, .035, .008, 0, s).ax = x ? 'r' : 'f'; }
  }
}
const CARS = {}; // body style -> what to show or hide
{ // body. SportWagen: cross-sections lofted along the car, overall size is VW's, the curves are by eye.
  const FRONTEND = [ // x from nose (1 = hatchback length), sill y, belt y, roof y, half width at belt, half width at roof
    [0, .3, .56, .6, .60, .55], [.02, .2, .62, .68, .72, .62], [.07, .17, .7, .77, .82, .7], [.15, .17, .79, .86, .875, .74], [.25, .17, .87, .93, .89, .74], [.3, .17, .9, .965, .895, .73],
    [.38, .17, .915, 1.2, .8995, .62], [.45, .17, .925, 1.39, .8995, .575], [.53, .17, .935, 1.445, .8995, .565], [.62, .17, .945, 1.452, .8995, .56]];
  const SHAPE = {
    wagon: { sun: .8, len: WAGON.len, up: WAGON.hgt / HGT, rear: [.985, 1.03], end: .957, lean: .04, pill: [.555, .75], st: [[.74, .17, .955, 1.448, .8995, .555], [.86, .18, .97, 1.43, .89, .545], [.95, .2, .98, 1.395, .872, .53], [.985, .22, .985, 1.365, .86, .525], [1.03, .26, .99, 1.045, .82, .64], [1.045, .28, .95, 1.0, .805, .66], [1.062, .31, .8, .85, .785, .66], [1.072, .34, .62, .66, .75, .62], [1.073, .46, .5, .52, .3, .25]] } };
  const b = part('body', [0, 1, 0], 1.0); b.renderOrder = 5;
  const mk = (a, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); const o = mesh(g, m); o.renderOrder = 5; return o; };
  const bm = mat(0x9fb4c4, .3, .35, { transparent: true, opacity: .3, depthWrite: false }), gm = mat(0x1d2a33, .05, .2, { transparent: true, opacity: .28, depthWrite: false }), rm = mat(0x10181e, .05, .3, { transparent: true, opacity: .62, depthWrite: false });
  const lamp = c => mat(c, .2, .1, { transparent: true, opacity: .6, depthWrite: false });
  for (const [name, c] of Object.entries(SHAPE)) {
    const st = [...FRONTEND, ...c.st], N = 26, y2 = y => y > .9 ? .9 + (y - .9) * (HGT * c.up - .9) / (HGT - .9) : y, ring = s => { const [u, y0, yb, yr, wb, wr] = s, x = FRONT + u * LEN, r = [];
      for (let i = 0; i <= N; i++) { const t = i / N; r.push([x, y2(y0 + (yb - y0) * t), wb * (.93 + .07 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2))]); }
      for (let i = 1; i <= N; i++) { const t = i / N; r.push([x, y2(yb + (yr - .03 - yb) * t), wb + (wr - wb) * Math.pow(t, .9)]); }
      for (let i = 1; i <= N; i++) { const t = i / N; r.push([x, y2(yr - .03 * (1 - Math.sin(t * Math.PI / 2))), wr * (1 - t)]); } return r; };
    const cs = []; for (let i = 0; i < st.length - 1; i++) { const n = Math.max(2, Math.ceil((st[i + 1][0] - st[i][0]) / .0035)); for (let k = 0; k < n; k++) cs.push(st[i].map((v, j) => v + (st[i + 1][j] - v) * k / n)); } cs.push(st.at(-1));
    const rg = cs.map(ring), M = rg[0].length, paint = [], glass = [], roof = []; // c.sun = where the sunroof glass ends: by eye on the hatchback, about VW's 12.7 sq ft on the wagon
    const arch = (x, y) => [0, WB].some(a => Math.hypot(x - a, y - .316) < .355);
    for (let i = 0; i < rg.length - 1; i++) for (let j = 0; j < M - 1; j++) for (const s of [1, -1]) {
      const q = [rg[i][j], rg[i + 1][j], rg[i + 1][j + 1], rg[i][j + 1]], m = [0, 1, 2].map(k => q.reduce((a, p) => a + p[k], 0) / 4);
      if (j < N && arch(m[0], m[1])) continue;
      const u = (m[0] - FRONT) / LEN, lift = m[1] - .96, side = j >= N + 1 && j < 2 * N - 2, back = u > c.rear[0] + .004 && u < c.rear[1] - .006;
      const isG = u > .3 && u < .445 && j > N + 1 && (j > 2 * N || u < .33) || back && j > 2 * N - 1 && m[2] < .56 || side && u > .347 && u < c.end - lift * c.lean && !c.pill.some(p => Math.abs(u - p) < .009);
      const pane = j >= 2 * N && u > .475 && u < c.sun && m[2] < .41, t = pane ? roof : isG ? glass : paint, f = p => [p[0], p[1], p[2] * s]; t.push(...f(q[0]), ...f(q[1]), ...f(q[2]), ...f(q[0]), ...f(q[2]), ...f(q[3]));
    }
    const g = new THREE.Group(), pane = mk(roof, rm), shut = mk(roof, bm); g.add(mk(paint, bm), mk(glass, gm), pane, shut); b.add(g); CARS[name] = { g, pane, shut };
    for (const a of [0, WB]) for (const s of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(.355, .012, 8, 60, Math.PI * 1.12), BLK(), [a, .316, s * .868], [0, 0, -Math.PI * .06]));
    [-1, 1].forEach(s => g.add(slab(.16, .08, .28, .03, lamp(0xf4f7fa), [FRONT + .17, .68, s * .62], [0, s * .5, 0]), slab(.04, .13, .24, .015, lamp(0xb3202a), [FRONT + c.len - .07, .87, s * .66], [0, -s * .3, 0])));
  }
  { // hatchback: panels fitted to photos of the real car, see body.js. One half is stored, the other is its mirror image.
    const raw = (t, T) => new T(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer), at = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { o[i] = a[i] / BODY.s + 1.3; o[i + 1] = a[i + 1] / BODY.s + .75; o[i + 2] = a[i + 2] / BODY.s; } return o; };
    const half = at(raw(BODY.v, Int16Array)), n = half.length / 3, all = new Float32Array(half.length * 2); all.set(half); all.set(half.map((v, i) => i % 3 === 2 ? -v : v), half.length);
    const g = new THREE.Group(), dark = mat(0x14181b, .6, .1, { transparent: true, opacity: .5, depthWrite: false }), M = { paint: bm, glass: gm, dark, lamp: lamp(0xf4f7fa), red: lamp(0xb3202a) }, set = { pane: [], shut: [] };
    for (const [, runs, t] of BODY.g) {
      const ix = raw(t, Uint16Array), full = new Uint32Array(ix.length * 2); full.set(ix); for (let i = 0; i < ix.length; i += 3) { full[ix.length + i] = ix[i] + n; full[ix.length + i + 1] = ix[i + 2] + n; full[ix.length + i + 2] = ix[i + 1] + n; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(all, 3)); geo.setIndex(new THREE.BufferAttribute(full, 1)); geo.computeVertexNormals();
      const nr = geo.attributes.normal; for (let i = 0; i < n; i++) if (Math.abs(half[i * 3 + 2]) < .0004) { const x = nr.getX(i), y = nr.getY(i), l = Math.hypot(x, y) || 1; nr.setXYZ(i, x / l, y / l, 0); nr.setXYZ(i + n, x / l, y / l, 0); } // no seam down the middle
      let o = 0; for (const [m, c] of runs) {
        const part = new THREE.BufferGeometry(); part.setAttribute('position', geo.attributes.position); part.setAttribute('normal', nr); const id = new Uint32Array(c * 2); id.set(full.subarray(o, o + c)); id.set(full.subarray(ix.length + o, ix.length + o + c), c); part.setIndex(new THREE.BufferAttribute(id, 1)); o += c;
        const add = (mt, k) => { const x = mesh(part, mt); x.renderOrder = 5; g.add(x); if (k) set[k].push(x); }; if (m === 'pano') { add(rm, 'pane'); add(bm, 'shut'); } else add(M[m]);
      }
    }
    const ink = o => new THREE.LineBasicMaterial({ color: 0x25313a, transparent: true, opacity: o, depthWrite: false }), lines = (t, o, sides) => sides.forEach(s => { const a = at(raw(t, Int16Array)); if (s < 0) for (let i = 2; i < a.length; i += 3) a[i] *= -1; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); const l = new THREE.LineSegments(q, ink(o)); l.renderOrder = 6; l.raycast = () => { }; g.add(l); });
    lines(BODY.l, .6, [1, -1]); lines(BODY.c, .28, [1, -1]); lines(BODY.r, .6, [-1]); // the fuel door is on the right side only
    const chrome = mat(0xdfe5e8, .2, .9, { transparent: true, opacity: .7, depthWrite: false }); [[-.845, .635, .06, -.12], [3.315, .9, .052, .1]].forEach(([x, y, r, lean]) => { const o = mesh(new THREE.TorusGeometry(r, .006, 8, 40), chrome, [x, y, 0], [0, Math.PI / 2, 0]); o.rotation.order = 'ZYX'; o.rotation.z = lean; o.renderOrder = 6; g.add(o); });
    b.add(g); const show = k => ({ set visible(v) { set[k].forEach(o => o.visible = v); } }); CARS.hatch = { g, pane: show('pane'), shut: show('shut') };
  }
}

chassis({ V, mat, STEEL, DARK, RUB, CAST, BLK, BOLT, PLAS, part, mesh, box, cyl, slab, pipe, P, root, WB, bolt: (k, p, a, amt, len, r, fi, side, nut) => bolt(k, p, a, amt, len, r, fi, side, nut, 1) });

/* ---------- state ---------- */
const S = { view: 'jobs', job: null, step: 0, at: {}, mode: 'before', body: true, explode: 0, sel: null, area: 'fb', play: false, hold: false, watch: false, slid: false, rate: 1 };
try { S.at = JSON.parse(localStorage.getItem('golf-steps')) || {}; } catch { }
const car = () => { for (const k in CARS) { CARS[k].g.visible = k === S.car; CARS[k].pane.visible = S.sun; CARS[k].shut.visible = !S.sun; } root.traverse(o => { if (o.userData.car) o.layers.set(o.userData.car === S.car ? 0 : 1); }); };
S.car = 'hatch'; S.sun = true; try { const c = JSON.parse(localStorage.getItem('golf-car')); if (c && Object.hasOwn(CARS, c[0])) { S.car = c[0]; S.sun = !!c[1]; } } catch { }
car();
const keep = () => { try { localStorage.setItem('golf-steps', JSON.stringify(S.at)); } catch { } };
const AFTER = new Set(['aft', 'aftm']), BEFORE = new Set(['mid', 'rear']), TOOLS = Object.keys(PARTS).filter(k => PARTS[k].tool || PARTS[k].kit), ALL = Object.entries(P).flatMap(([k, a]) => a.map(o => Object.assign(o, { key: k })));
const FRONTG = new Set(['fb', 'fs', 'st']), REARG = new Set(['rb', 'rs']), XG = { exhaust: ['catback', 'front', 'after'], oil: ['engine'], coolant: ['engine', 'cool'], radiator: ['engine', 'cool'], air: ['engine', 'filt'], fuel: ['engine', 'filt'], cabin: ['filt'], dsg: ['engine', 'filt'], tbar: ['rs'], intake: ['engine', 'filt'] };
ALL.forEach(o => { o.p0 = o.g.position.clone(); o.q0 = o.g.quaternion.clone(); o.off = V(0, 0, 0); o.ang = 0; o.home = P[o.key].find(p => !p.bolt && (p.side || 0) === (o.side || 0)) || P[o.key].find(p => !p.bolt);
  o.ax ||= FRONTG.has(PARTS[o.key].g) || o.key === 'fliner' ? 'f' : REARG.has(PARTS[o.key].g) || o.key === 'rliner' ? 'r' : 'x';
  o.mats = []; o.g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); o.mats.push(Object.assign(m.material, { userData: { c: m.material.color.getHex(), op: m.material.opacity, tr: m.material.transparent, dw: m.material.depthWrite } })); } else if (m.isLine) (o.ink ||= []).push([m.material, m.material.opacity]); }); });
const job = () => JOBS[S.job], step = () => S.view === 'steps' ? job().st[S.step] : null;
const id = (k, i) => k + ':' + i, F = s => [...(s.un || []), ...(s.fit || []), ...(s.lo || []), ...(s.ti || []), ...(s.hf || []), ...(s.ex || [])];
function replay(j, n) { // state of every part and fastener after step n
  const m = { cz: 1 }; [...AFTER, ...TOOLS].forEach(k => { m[k] = 'out'; if (PARTS[k].kit) PARTS[k].f.forEach((_, f) => m[id(k, f)] = 'out'); });
  for (let i = 0; i <= n; i++) { const s = j.st[i]; if (s.cz) m.cz = s.cz; (s.un || []).forEach(f => m[id(...f)] = 'out'); (s.out || []).forEach(k => m[k] = 'out'); (s.hang || []).forEach(k => m[k] = 'hang'); (s.inn || []).forEach(k => m[k] = 'on'); [...(s.fit || []), ...(s.ex || []).filter(f => PARTS[f[0]].kit)].forEach(f => m[id(...f)] = 'on'); }
  return m;
}
const refs = j => new Set(j.st.flatMap(s => [...(s.hi || []), ...(s.out || []), ...(s.inn || []), ...(s.hang || []), ...F(s).map(f => f[0])]));
const acts = (o, j) => (j.both || o.side !== -1) && (o.key !== 'wheels' || j.ax === 'x' || o.ax === j.ax);
const HANG = V(-.06, .17, -.1), LIFT = V(0, .034, 0), hung = k => k === 'rclip' ? LIFT : HANG, SEAT = .245; // the spring clip is pulled up, not tied up. SEAT: height of the lower spring seat
function moveOf(s, k) { if (s.hang?.includes(k) && !s.mv) return hung(k); if (s.mv) return V(...s.mv); const h = P[k].find(o => !o.bolt && o.side !== -1); return h.dir.clone().multiplyScalar(JOBS[S.job].ax === 'x' ? h.amt : Math.min(.3, h.amt * .62)); }
let AT = 0, AEND = 0, still3 = false; // AT: seconds into this step's motion, AEND: when it ends
const drops = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.0065, 10, 8), new THREE.MeshStandardMaterial({ roughness: .2 })); m.visible = false; scene.add(m); return m; });
function plan() { // work out, for this step, what every piece does
  AT = 0; S.hold = false; const s = step(); if (!s) { ALL.forEach(o => o.plan = null); return; }
  const j = job(), b = replay(j, S.step - 1), a = replay(j, S.step), used = refs(j), touch = new Set([...(s.hi || []), ...(s.out || []), ...(s.inn || []), ...(s.hang || [])]), fs = new Set(F(s).map(f => id(...f))), turn = new Set([...(s.hf || []), ...(s.lo || []), ...(s.ti || [])].map(f => id(...f)));
  const two = (s.un || s.fit) && (s.out || s.inn);
  ALL.forEach(o => {
    const act = acts(o, j), pb = act && b[o.key] || 'on', pa = act && a[o.key] || 'on', pl = o.plan = { show: true, hot: false, ghost: false, legs: [], turn: 0 };
    const near = act && (used.has(o.key) || j.ax === o.ax && j.ax !== 'x' && o.key !== 'wheels' || j.ax === 'x' && XG[S.job].includes(PARTS[o.key].g));
    pl.ghost = !near || !!s.gh?.includes(o.key);
    if (PARTS[o.key].q && !(used.has(o.key) && act)) { pl.show = false; return; }
    if (o.key === 'body') { pl.ghost = true; return; }
    const leg = (x, y, v, d) => { if (x === 'on' && y === 'on') return true; if (x === 'out' && y === 'out') return false; pl.legs.push([x === 'on' ? 0 : 1, y === 'on' ? 0 : 1, v, d]); return true; };
    if (act && ['rspring', 'scomp'].includes(o.key) && (b.cz !== 1 || a.cz !== 1)) pl.sq = [b.cz, a.cz];
    if ([pa, pb].includes('hang') && [pa, pb].includes('out')) { pl.hot = true; pl.legs.push([pb === 'hang' ? 1 : 0, pa === 'hang' ? 1 : 0, hung(o.key), .5], [pb === 'out' ? 1 : 0, pa === 'out' ? 1 : 0, moveOf(s, o.key), .5]); return; }
    const from = pa === 'hang' || pb === 'hang' ? hung(o.key) : pa !== pb ? moveOf(s, o.key) : HANG;
    if (s.bench?.includes(o.key) && act && !o.bolt) { pl.legs.push([0, 1, V(...s.mv).addScaledVector(o.dir, o.amt * .4), .2]); pl.hot = !!s.hi?.includes(o.key); return; }
    if (s.bench?.includes(o.key) && act && o.bolt) { pl.show = fs.has(id(o.key, o.fi)); pl.hot = pl.show; pl.legs.push([0, 1, V(...s.mv).addScaledVector(o.home.dir, o.home.amt * .4 + .05), .2]); if (s.un?.some(f => id(...f) === id(o.key, o.fi))) pl.legs.push([0, 1, o.dir.clone().multiplyScalar(.11), 1.3, 1]); return; }
    pl.show = leg(pb, pa, from, s.un && two ? 1.4 : .5);
    if (o.bolt && act) { const f = id(o.key, o.fi), x = b[f] || 'on', y = a[f] || 'on';
      if (x !== y) { pl.legs = [[x === 'on' ? 0 : 1, y === 'on' ? 0 : 1, o.dir.clone().multiplyScalar(.11), s.fit && two ? 1.3 : .5, 1], ...(pa !== pb ? pl.legs : [])]; pl.show = true; } else if (x === 'out') pl.show = false;
      if (PARTS[o.key].cap && (x === 'out' || y === 'out')) { const c = o.dir.clone().multiplyScalar(.014), lid = pb === 'out' && pa === 'out' ? null : pl.legs.filter(l => !l[4]); // captive screws come loose but ride with the lid
        if (x === y) { pl.show = !!lid; if (lid) pl.legs = [[1, 1, c, 0], ...(pa !== pb ? lid : [])]; } else pl.legs.forEach(l => { if (l[4]) l[2] = c; }); }
      if (turn.has(f)) pl.turn = s.on ? -1 : 1;
      pl.hot = fs.has(f); } else pl.hot = act && touch.has(o.key);
  });
  const mb = ALL.filter(o => o.plan.show && o.plan.legs.some(l => l[4])), gap = Math.min(.28, 2.4 / mb.length), lag = Math.max(0, mb.length - 1) * gap; // bolts go one after another, then the part follows
  mb.forEach((o, i) => o.plan.legs.forEach(l => { if (l[4]) l[3] += i * gap; else if (s.un && two) l[3] += lag; })); if (s.un && two) ALL.forEach(o => { if (!mb.includes(o)) o.plan.legs.forEach(l => { l[3] += lag; }); });
  still3 = !ALL.some(o => o.plan.show && (o.plan.legs.length || o.plan.turn || o.plan.sq && o.plan.sq[0] !== o.plan.sq[1])); AEND = Math.max(still3 ? 2 : 0, ...ALL.map(o => o.plan.show ? Math.max(o.plan.turn ? 3 : 0, o.plan.sq ? 2.8 : 0, ...o.plan.legs.map(l => l[3] + .9)) : 0));
}
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), UP = V(0, 1, 0), Q = new THREE.Quaternion(), D = V(0, 0, 0);
const shown = o => { const k = o.key; if (o.plan) return o.plan.show; if (k === 'body') return S.body; if (AFTER.has(k)) return S.mode === 'after' && S.view === 'look'; if (BEFORE.has(k)) return S.mode === 'before' || S.view !== 'look'; if (PARTS[k].q) return S.sel === k; return true; };
function apply(snap) {
  const t = snap || still ? 99 : AT, s = step(), fl = s?.flow && !still && !snap; if (fl) { const c = s.flow === 'oil' || s.oil ? 0x3a2a12 : 0xe0559a, p = Array.isArray(s.flow) ? V(...s.flow) : ALL.find(o => o.bolt && o.key === s.un[0][0] && o.fi === s.un[0][1]).p0; drops.forEach((m, i) => { const u = (t * 1.1 + i / drops.length) % 1; m.visible = t > 1.5; m.material.color.setHex(c); m.scale.y = 2 + u * 3.5; m.position.set(p.x + Math.sin(i * 7) * .002, p.y - .02 - u * u * .42, p.z + Math.cos(i * 5) * .002); }); } else drops.forEach(m => { m.visible = false; });
  ALL.forEach(o => { let ang = 0; D.set(0, 0, 0);
    if (o.plan) { o.plan.legs.forEach(([x, y, v, d, sp]) => { const p = x + (y - x) * ease((t - d) / .9); D.addScaledVector(v, p); if (sp) ang += p * 20; }); if (o.plan.turn && !snap && !still) ang += o.plan.turn * ease((t % 2.2 - .4) / 1.1) * Math.PI / 2; o.off.copy(D); }
    else { const e = S.view === 'look' ? S.explode : 0; if (o.own) D.copy(o.home.dir).multiplyScalar(o.home.amt * e).addScaledVector(o.dir, .1 * e); else D.copy(o.dir).multiplyScalar(o.amt * e); snap ? o.off.copy(D) : o.off.lerp(D, .16); }
    o.g.position.copy(o.p0).add(o.off); const k = o.plan?.sq ? o.plan.sq[0] + (o.plan.sq[1] - o.plan.sq[0]) * ease((t - .5) / 2.2) : 1; o.g.scale.y = k; o.g.position.y += SEAT * (1 - k); o.g.quaternion.copy(o.q0); if (ang) o.g.quaternion.multiply(Q.setFromAxisAngle(UP, ang));
    if (o.plan?.hot && still3 && !still) o.mats.forEach(m => { m.emissiveIntensity = (o.bolt ? .9 : .42) * (snap ? 1 : .65 + .35 * Math.cos(t * 3.2)); }); });
}
function dress() { // colours: blue = part in play, orange = fastener in play, faint = context
  const clear = S.view === 'look' && S.sel && ['fb', 'rb', 'fs', 'rs', 'st'].includes(PARTS[S.sel].g);
  const cur = step(); ALL.forEach(o => { const s = cur; o.g.visible = shown(o) && !(s && /liner$/.test(o.key) && !['out', 'inn', 'hi'].some(q => s[q]?.includes(o.key)) && !F(s).some(f => f[0] === o.key)); const pl = o.plan, hot = S.tap ? S.tap === o.key : pl ? pl.hot : S.view === 'look' && S.sel === o.key && o.key !== 'body';
    o.ink?.forEach(([m, op]) => { m.opacity = pl && pl.ghost ? op * .35 : op; }); // panel lines fade with the body during a job
    o.mats.forEach(m => { const u = m.userData, gh = pl ? pl.ghost : clear && o.key === 'wheels'; m.opacity = gh ? (o.key === 'body' ? .1 : .07) : u.op; const tr = gh || u.tr; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = gh ? false : u.dw;
      m.color.setHex(pl && o.bolt && !hot ? 0x8f969c : u.c); m.emissive.setHex(hot ? (o.bolt ? 0xff7a00 : 0x0a6fb8) : 0); m.emissiveIntensity = o.bolt ? .9 : .42; }); });
}

/* ---------- camera ---------- */
const fly = { on: false, p: V(0, 0, 0), t: V(0, 0, 0) };
function look(p, t, now) { fly.p.set(...p); fly.t.set(...t); fly.on = !now && !still; if (now || still) { cam.position.copy(fly.p); ctl.target.copy(fly.t); } }
const wide = () => 1 / Math.min(1, cam.aspect / 1.25);
function home(now) { const k = 1.12 * wide() * (1 + (S.view === 'look' ? S.explode : 0) * .3); look([1.3 - 2.6 * k, 1.7 * k, 4.6 * k], [1.3, .55, 0], now); }
function under(now) { const k = 1.15 * wide(); look([1.3 + .9 * k, .3 - 1.9 * k, 3.2 * k], [1.3, .25, 0], now); }
const CAMS = { side: [-.35, .25, 1], front: [-.9, .35, .75], in: [-1, .3, -.35], back: [.9, .3, .75], top: [-.25, 1, .55], under: [.35, -.75, .65], underf: [-.7, -.8, .5], underb: [.8, -.6, .3], frontlow: [-.85, -.3, .45], cabin: [-.6, .7, .8], spr: [.75, .28, -.75], rside: [.55, .25, .9], rlow: [.45, -.45, .8], rin: [-.55, .45, -.8], rfront: [-.7, .55, .8], clampr: [.7, .75, -.5], hang: [.7, -.35, .7] };
function frame(list, dir, min) { const b = new THREE.Box3(), c = new THREE.Box3(); list.forEach(o => { const p = o.g.position.clone(); o.g.position.copy(o.p0); o.g.updateMatrixWorld(true); b.union(c.setFromObject(o.g)); if (o.plan) o.plan.legs.forEach(l => b.union(c.clone().translate(l[2].clone().multiplyScalar(.7)))); o.g.position.copy(p); o.g.updateMatrixWorld(true); }); if (b.isEmpty()) return;
  const m = b.getCenter(V(0, 0, 0)), d = Math.max(min, b.getSize(V(0, 0, 0)).length() * 1.75) * wide(), u = V(...dir).normalize().multiplyScalar(d); look([m.x + u.x, m.y + u.y, m.z + u.z], m.toArray()); }
function aim() { const s = step(); if (!s) return; const fs = new Set(F(s).map(f => id(...f))), mv = new Set([...(s.out || []), ...(s.inn || []), ...(s.hang || [])]), j = job(); let l = ALL.filter(o => acts(o, j) && !o.aux && (o.bolt ? fs.has(id(o.key, o.fi)) : mv.has(o.key))); if (!l.length) l = ALL.filter(o => acts(o, j) && !o.bolt && s.hi?.includes(o.key)); if (s.bench) l = ALL.filter(o => acts(o, j) && s.bench.includes(o.key)); if (s.see) l = [...l, ...ALL.filter(o => !o.bolt && (!o.side || acts(o, j)) && s.see.includes(o.key))]; frame(l, CAMS[s.v], .75); }
function focus(k) { const g = PARTS[k].g, one = ALL.filter(o => o.key === k && !o.bolt), l = one.some(o => o.side) ? ALL.filter(o => o.key === k && o.side === 1 && (k !== 'wheels' || o.ax === 'f')) : one; frame(l, g === 'fb' || g === 'rb' || g === 'wh' ? CAMS.front : g === 'fs' || g === 'st' || g === 'rs' ? [.8, .15, .8] : ['catback', 'front', 'after'].includes(g) || ['pmount', 'dplug', 'tbar', 'tback'].includes(k) ? CAMS.under : [.45, .4, .8], .8); }

/* ---------- panel ---------- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), pl = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
const G = { fb: 'Front brakes', rb: 'Rear brakes', fs: 'Front suspension', rs: 'Rear suspension', st: 'Steering and drive', wh: 'Wheels', catback: 'Rear exhaust', after: 'New exhaust', front: 'Front pipe', module: 'Emissions module', engine: 'Engine', kit: 'Upgrade parts', cool: 'Cooling', filt: 'Filters', tanks: 'Tanks', body: 'Car' };
const us = t => esc(t).replace(/(\d+(?:\.\d+)?) Nm/g, (m, n) => `${n} Nm (${n < 15 ? Math.round(n * 8.8507) + ' lb-in' : Math.round(n * .73756) + ' lb-ft'})`);
const link = k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`;
const TOOL = t => /^size|not stated/.test(t) ? 'Socket ' + t : t;
const row = (f, how) => `<tr><td class="n">${f[0]}</td><td>${esc(f[1])}${f[4] && how !== 'off' && how !== 'tmp' ? ' <b class="new">use new</b>' : ''}<small>${how === 'off' ? '' : how === 'tmp' ? '<b>Old one, just snug</b><br>' : how === 'snug' ? '<b>Snug for now, final torque later</b><br>' : `<b>${us(f[2])}</b><br>`}${esc(TOOL(f[3]))}</small></td></tr>`;
const notes = l => (l.some(f => /\*/.test(f[3])) ? '<p class="note">* Size from a Golf R guide on the same platform. Check yours.</p>' : '') + (l.some(f => /\u2020/.test(f[3])) ? "<p class=\"note\">\u2020 Size from an ECS Tuning guide for this platform, not VW's manual.</p>" : '') + (l.some(f => /\u2021/.test(f[3])) ? "<p class=\"note\">\u2021 Size from a 034Motorsport guide for this platform, not VW's manual.</p>" : '') + (l.some(f => /\u00a7/.test(f[3])) ? '<p class="note">\u00a7 Size from a home mechanic\'s guide for a 2016 Golf SportWagen. It does not say which rear axle that car has, so check the fit first.</p>' : '') + (l.some(f => /\u00b6/.test(f[3])) ? '<p class="note">\u00b6 Size from an owner of a 2015 Golf TDI, not from VW.</p>' : '') + (l.some(f => /\u25ca/.test(f[3])) ? NOTE4 : '');
const NOTE4 = "<p class=\"note\">\u25ca Size from ECS Tuning's general guide for VW 6-speed DSG gearboxes, not written for this one. Check the fit first.</p>";
const uniq = a => [...new Set(a.filter(Boolean))];
const sources = (l, what) => `<div class="src"><b>${what || (l.length > 1 ? 'Sources' : 'Source')}</b>${l.map(k => link(k)).join('')}</div>`;
const sizeSrc = (k, f) => /\u2020/.test(f[3]) ? 'ecs' : /\u2021/.test(f[3]) ? DD[k] : /\u00a7/.test(f[3]) ? 'omd' : /\u00b6/.test(f[3]) ? 'tdio' : /\u25ca/.test(f[3]) ? 'ecsd' : /\*/.test(f[3]) ? 'un' : null;
const partSrc = k => uniq([PARTS[k].s, PARTS[k].s2, ...PARTS[k].f.flatMap(f => [f[5], sizeSrc(k, f)])]);
const stepSrc = (j, s) => uniq([...(s.own ? [] : s.src || [j.s]), ...F(s).flatMap(([k, i]) => { const f = PARTS[k].f[i]; return [s.un || s.tmp ? null : f[5] || PARTS[k].s, sizeSrc(k, f)]; })]);
const OWN = '<p class="note own">General good practice. This step does not come from a VW page.</p>';
const outOf = j => { const n = tally(PARTS, j, 'un'), l = tally(PARTS, j, 'lo'); const c = j.kit ? j.st.flatMap(s => [...(s.fit || []), ...(s.ex || [])]).reduce((a, [p, i]) => a + (PARTS[p].kit ? PARTS[p].f[i][0] : 0), 0) : 0, k = c ? `${c} new ones to fit` : ''; if (!n && !l) return k ? `Nothing to undo, ${k}` : 'No bolts to undo'; return (j.only ? j.only + ', ' : '') + `${pl(n, 'fastener')} to undo${l ? `, ${l} to loosen` : ''}${j.opt ? ` (${j.opt})` : ''}${k ? `, ${k}` : ''}`; };
const DISC = '<p class="disc">Inspired by <a href="https://github.com/iprotsiuk/garage" target="_blank" rel="noopener">Garage by iprotsiuk</a>, 3D repair guides that started with a Miata.</p><p class="disc">Independent project, not affiliated with Volkswagen. Check every torque against the current VW repair manual before you work on the car. Part shapes are drawn by eye, not measured.</p>';
const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
function stages() { // four buttons in one row, the picked stage opens under them
  const s = STAGES[S.stage], w = s && s.parts.map(([n, h, g, q]) => `<tr><td><b>${esc(n)}</b><small>${g ? `Hatchback: ${esc(h)}<br>SportWagen: ${esc(g)}` : `${esc(h)}, listed for both body styles`}</small></td></tr>`).join('');
  return `<section id="stages" aria-label="Upgrade stages"><h3>Stages</h3><p class="k">Upgrades in a sensible order. All emissions parts and the stock engine software stay. We found no tune and no bolt-up exhaust with a California (CARB) order for this car.</p><div class="seg st">${STAGES.map((x, i) => `<button data-st="${i}" aria-expanded="${S.stage === i}" aria-controls="stage"${S.stage === i ? ' class="on"' : ''}><small>Stage ${i + 1}</small>${esc(x.k)}</button>`).join('')}</div>${s ? `<div id="stage"><h4>${esc(s.n)}</h4><p>${esc(s.get)}</p>${s.jobs.length ? `<div class="jobs">${s.jobs.map(jobBtn).join('')}</div>` : ''}<table>${w}</table>${s.more ? ul(s.more) : ''}<b>Not confirmed</b>${ul(s.open)}<details class="grp"><summary>Sources for this stage</summary>${sources(uniq([...s.parts.flatMap(p => p[3]), ...(s.src || [])]), ' ')}</details></div>` : ''}</section>`;
}
const jobBtn = k => { const j = JOBS[k]; return `<button class="job" data-j="${k}"><b>${esc(j.n)}</b><span>${outOf(j)}${S.at[k] ? ` \u00b7 at step ${S.at[k] + 1} of ${j.st.length}` : ''}</span></button>`; };
function panel() {
  const el = $('info'), v = S.view; el.scrollTop = 0;
  if (v === 'jobs') { el.innerHTML = `<h1>Common jobs</h1><p>Pick a job and follow it in 3D. Every step shows where it comes from.</p>${pick()}<p class="fits"><b>Fits:</b> US 2015 VW Golf 2.0 TDI, engine CRUA, front-wheel drive, with the torsion beam rear axle. Gas Golfs have a different rear axle, and the brakes and torques can differ too.</p>${stages()}` + JG.map(g => `<h3>${g}</h3><div class="jobs">${Object.keys(JOBS).filter(k => JOBS[k].g === g).map(jobBtn).join('')}</div>`).join('') + DISC; return; }
  if (v === 'need') { const j = job(), nw = {}; j.st.forEach(s => [...(s.fit || []), ...(s.ex || [])].forEach(([p, i]) => { const f = PARTS[p].f[i]; if (f[4]) nw[id(p, i)] = `${f[0]} new ${f[1]}${f[0] > 1 ? ' (one each)' : ''}`; }));
    const all = uniq([j.s, ...(j.ps || []), ...j.st.flatMap(s => stepSrc(j, s)), ...j.st.flatMap(s => s.pk ? PAIN[s.pk][1] : [])]), inJob = [...refs(j)].filter(k => k !== 'body');
    el.innerHTML = `<div class="k">What you need</div><h1>${esc(j.n)}</h1><p><b>${outOf(j)}</b>, ${j.st.length} steps.${j.ax === 'x' ? '' : ' Counts are for one side. The model shows the driver side.'}</p><h3>Safety</h3>${ul(j.safe)}${j.low ? `<details class="grp low"><summary>Fitting lowering springs or coilovers? Read this</summary>${ul(j.low.map(x => x[0]))}${sources(uniq(j.low.flatMap(x => x[1])))}</details>` : ''}<h3>Tools</h3>${ul(j.tools)}${notes(j.tools.map(t => [0, 0, 0, t]))}${j.parts.length + Object.keys(nw).length ? `<h3>${j.kit ? 'Parts you need' : 'Parts to replace'}</h3>${ul([...j.parts, ...Object.values(nw)])}` : ''}<details class="grp"><summary>Parts you will meet <span>${inJob.length}</span></summary>${inJob.map(partBtn).join('')}</details><details class="grp"><summary>Every source for this job <span>${all.length}</span></summary>${sources(all, ' ')}</details>`; return; }
  if (v === 'steps') { const j = job(), s = step(), fs = F(s).map(([p, i]) => { const f = [...PARTS[p].f[i]]; if (s.stage) f[2] = s.stage === 1 ? f[2].split(' + ')[0] + ' only' : 'Turn ' + f[2].split(' + ')[1] + ', once'; if (s.hf || s.ti) f[4] = 0; return f; }), n = k => j.st.slice(0, S.step + 1).flatMap(x => x[k] || []).reduce((a, [p, i]) => a + PARTS[p].f[i][0], 0), tot = tally(PARTS, j, 'un'), lo = n('lo'), ti = n('ti');
    const kn = l => l.flatMap(x => [...(x.fit || []), ...(x.ex || [])]).reduce((a, [p, i]) => a + (PARTS[p].kit ? PARTS[p].f[i][0] : 0), 0), fit = j.kit ? kn(j.st.slice(0, S.step + 1)) : n('fit'), t = s.on ? `Back in: <b>${fit} of ${j.kit ? kn(j.st) : tally(PARTS, j, 'fit')}</b>${ti ? `, ${ti} tightened` : ''}` : `Out so far: <b>${n('un')} of ${tot}</b>${lo ? `, ${lo} loosened` : ''}`;
    const how = s.tmp ? 'tmp' : s.snug ? 'snug' : !s.off && (s.on || s.ex) ? 'on' : 'off', pn = s.pk && PAIN[s.pk], sl = stepSrc(j, s);
    el.innerHTML = `<div class="k">${esc(j.n)}</div><h2>${esc(s.t)}</h2><p>${us(s.x)}</p>${fs.length ? `<table>${fs.map(f => row(f, how)).join('')}</table>` : ''}${s.d ? ul(s.d) : ''}${pn ? `<div class="pain"><b>Where people get stuck</b><p>${esc(pn[0])}</p><div class="src">${pn[1].map(link).join('')}</div></div>` : ''}${notes(fs)}${s.own ? OWN : ''}${sl.length ? sources(sl) : ''}`; $('tally').innerHTML = j.kit && s.on ? (fit ? t.replace('Back in', 'Fitted so far') : '') : tot + lo ? t : '';
    $('count').textContent = `Step ${S.step + 1} of ${j.st.length}`; $('prev').textContent = S.step ? 'Back' : 'What you need'; $('seek').max = j.st.length; $('seek').value = S.step + 1; $('seek').setAttribute('aria-valuetext', `Step ${S.step + 1}: ${s.t}`); $('next').textContent = S.step === j.st.length - 1 ? 'Finish' : 'Next'; return; }
  if (!S.sel) { el.innerHTML = `<h2>Parts list</h2><p>Tap any part on the car, or find it here.</p>${pick()}<input id="q" type="search" placeholder="Find a part" aria-label="Find a part" autocomplete="off"><p id="none" class="k" role="status" hidden>No part with that name.</p>${Object.entries(G).map(([g, n]) => { const l = Object.keys(PARTS).filter(k => PARTS[k].g === g); return `<details class="grp" data-g="${g}"${S.area === g && S.back ? ' open' : ''}><summary>${n} <span>${l.length}</span></summary>${l.map(partBtn).join('')}</details>`; }).join('')}${DISC}`; return; }
  const p = PARTS[S.sel];
  el.innerHTML = `<button id="all">All parts</button><div class="k">${G[p.g]}</div><h2>${esc(p.n)}</h2><p>${esc(p.d)}</p>${p.f.length ? `<h3>${p.side ? 'What holds it on, each side' : 'What holds it on'}</h3><table>${p.f.map(f => row(f)).join('')}</table>` : ''}${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}${notes(p.f)}${sources(partSrc(S.sel))}`;
}
const ALSO = { disc: 'rotor', stabilizer: 'sway bar anti-roll bar', 'drive axle': 'cv joint shaft', 'parking brake': 'handbrake emergency e-brake', strut: 'shock', muffler: 'silencer', 'control arm': 'wishbone', 'oil pan': 'sump', 'filter with': 'dpf', 'tie rod': 'track rod', adblue: 'def', knuckle: 'spindle', liner: 'fender splash', radiator: 'coolant antifreeze', coolant: 'antifreeze reservoir', 'charge-air radiator': 'intercooler', 'fans and cowl': 'shroud', condenser: 'ac a/c', 'heater pump': 'auxiliary', 'front panel': 'lock carrier', 'cabin filter': 'pollen dust ac', 'engine air filter': 'intake element', 'fuel filter': 'diesel water', dsg: 'transmission gearbox fluid', 'torsion bar': 'sway bar anti-roll bar', 'intake': 'cold air p-flo', 'air mass': 'mass air flow maf', 'glove box': 'glovebox', 'axle beam': 'torsion beam trailing arm', 'spring clip': 'clamp ring', 'exhaust pipe': 'mid pipe' };
const words = n => { n = n.toLowerCase(); return n + ' ' + Object.keys(ALSO).filter(k => n.includes(k)).map(k => ALSO[k]).join(' '); };
const pick = () => { const o = (k, v, n, on) => `<button data-${k}="${v}" aria-pressed="${on}"${on ? ' class="on"' : ''}>${n}</button>`; return `<div class="pick" role="group" aria-label="Your car"><div class="seg">${o('car', 'hatch', 'Hatchback', S.car === 'hatch')}${o('car', 'wagon', 'SportWagen', S.car === 'wagon')}</div><button data-sun="1" aria-pressed="${S.sun}"${S.sun ? ' class="on"' : ''}>Sunroof</button></div>`; };
const partBtn = k => `<button class="pb" data-k="${k}">${esc(PARTS[k].n)}</button>`;
function find(q) { q = q.trim().toLowerCase(); let any = 0; document.querySelectorAll('#info details').forEach(d => { let n = 0; d.querySelectorAll('.pb').forEach(b => { const hit = !q || words(b.textContent).includes(q); b.hidden = !hit; n += hit; }); d.hidden = !n; d.open = !!q && !!n; any += n; }); $('none').hidden = !!any; }
function tag(o) { // small label over the model: what did I just tap?
  S.tap = o ? o.key : null; const t = $('tag'); t.hidden = !o; if (!o) return; const p = PARTS[o.key], f = o.bolt && p.f[o.fi];
  t.innerHTML = `<button id="tagx" aria-label="Close">\u00d7</button><b>${esc(f ? f[1][0].toUpperCase() + f[1].slice(1) : p.n)}</b>${f ? `<span class="k">Holds the ${esc(p.n[0].toLowerCase() + p.n.slice(1))}. ${us(f[2])}</span>` : `<p>${esc(p.d)}</p>`}<button id="tagm">Full details</button>`;
}
function ui() {
  document.body.className = 'v-' + S.view; const ex = ['catback', 'after'].includes(S.area);
  $('tjobs').classList.toggle('on', S.view !== 'look'); $('tlook').classList.toggle('on', S.view === 'look'); $('before').classList.toggle('on', S.mode === 'before'); $('after').classList.toggle('on', S.mode === 'after');
  $('tjobs').textContent = S.view === 'steps' || S.view === 'need' ? 'All jobs' : S.view === 'look' && S.job ? 'Back to the job' : 'Common jobs'; $('tlook').textContent = 'Parts';
  for (const b of ['tjobs', 'tlook', 'before', 'after']) $(b).setAttribute('aria-pressed', $(b).classList.contains('on')); tag(null);
  $('swap').hidden = !ex;
  $('body').textContent = S.body ? 'Hide body' : 'Show body'; if (S.view === 'need') $('start').textContent = S.at[S.job] ? `Carry on at step ${S.at[S.job] + 1}` : 'Start'; $('restart').hidden = !(S.view === 'need' && S.at[S.job]);
  if (S.view !== 'steps') S.play = false; $('watch').hidden = no3d; panel(); plan(); dress(); size(); more(); playBtn();
}
const playBtn = () => { const end = S.view === 'steps' && S.step === job().st.length - 1 && !S.play && !S.hold && AT > AEND; $('play').textContent = S.play ? 'Pause' : end ? 'Play again' : 'Play'; $('speed').textContent = `Speed ${S.rate}x`; $('info').setAttribute('aria-live', S.play ? 'off' : 'polite'); const say = S.play ? `Step ${S.step + 1}: ${step().t}` : ''; if ($('say').textContent !== say) $('say').textContent = say; };
const halt = () => { if (S.play) play(); }; // the reader wants to look at something: stop moving on
const dwell = () => { const s = step(); return Math.max(AEND + 1.2, Math.min(10, 2.2 + (s.t + s.x).length / 20 + (s.d || []).length * .7)); }; // long enough to see it and read the main line
function play() { if (S.play) { S.play = false; S.hold = true; } else { if (S.step === job().st.length - 1 && !S.hold && AT > AEND) { S.watch = true; start(0); } else if (!S.hold && AT > AEND) { plan(); aim(); } S.play = true; S.hold = false; } playBtn(); }
function tick(dt) { if (S.view !== 'steps' || S.hold) return; const was = AT; AT += dt * S.rate; if (was <= AEND && AT > AEND) playBtn(); if (!S.play || AT < dwell()) return; if (S.step < job().st.length - 1) go(1); else { S.play = false; playBtn(); } }
const more = () => { const i = $('info'); $('more').hidden = i.scrollHeight - i.clientHeight - i.scrollTop < 24; };
const head = () => { const h = $('info').querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }; // keep keyboard and screen readers in place after the panel changes
function select(k, zoom) { S.sel = k; if (k) { S.back = true; if (AFTER.has(k)) S.mode = 'after'; else if (BEFORE.has(k)) S.mode = 'before'; S.area = PARTS[k].g; if (k === 'body') S.body = true; if (zoom && ['fb', 'rb', 'fs', 'rs', 'st'].includes(S.area) && S.body) S.body = false; } ui(); if (k && zoom) focus(k); }
function setMode(m) { S.mode = m; if (AFTER.has(S.sel) && m === 'before' || BEFORE.has(S.sel) && m === 'after') S.sel = null; if (S.area === 'after' && m === 'before') S.area = 'catback'; if (m === 'after') S.area = 'after'; ui(); }
function setView(v) { S.view = v; if (v !== 'look') { S.sel = null; S.explode = 0; $('ex').value = 0; S.body = true; } if (v === 'jobs') S.job = null; ui(); if (v === 'steps') aim(); else home(); }
function open(k) { S.job = k; S.view = 'need'; ui(); const j = job(); frame(ALL.filter(o => !o.bolt && acts(o, j) && refs(j).has(o.key) && o.key !== 'body' && o.key !== 'pbrake' && !(j.opt && ['gbox', 'clamp', 'pmount', 'bracket'].includes(o.key))), j.ax === 'x' ? CAMS.under : CAMS.front, 1.4); }
function start(n) { S.step = n ?? (S.at[S.job] || 0); setView('steps'); }
function go(d, save = !S.watch) { // a watch session or the slider never touches the saved place
  const n = S.step + d, L = job().st.length; if (n < 0) return open(S.job); if (n >= L) { if (save && !S.slid) { delete S.at[S.job]; keep(); } return setView('jobs'); } S.step = n; S.slid = !save && !S.watch; if (save) { if (n) S.at[S.job] = n; else delete S.at[S.job]; keep(); } ui(); aim(); }
$('tjobs').onclick = () => { if (S.view === 'look' && S.job) { S.mode = 'before'; S.was === 'steps' ? start(S.step) : open(S.job); } else setView('jobs'); }; $('tlook').onclick = () => toParts();
function toParts(k) { if (S.view !== 'look') S.was = S.view; setView('look'); if (k) select(k, true); head(); }
$('before').onclick = () => setMode('before'); $('after').onclick = () => setMode('after');
$('body').onclick = () => { S.body = !S.body; ui(); }; $('under').onclick = () => under(); $('home').onclick = () => home(); $('again').onclick = () => { plan(); aim(); playBtn(); };
$('play').onclick = play; $('speed').onclick = () => { S.rate = S.rate === 1 ? 2 : S.rate === 2 ? .5 : 1; playBtn(); }; $('watch').onclick = () => { S.watch = true; S.slid = false; start(0); S.play = true; playBtn(); $('play').focus({ preventScroll: true }); };
$('seek').oninput = e => { const d = +e.target.value - 1 - S.step; if (d) go(d, false); };
$('start').onclick = () => { S.watch = S.slid = false; start(); head(); }; $('restart').onclick = () => { S.watch = S.slid = false; delete S.at[S.job]; keep(); start(0); head(); };
const turn = d => { go(d); if (S.view !== 'steps') head(); };
$('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);
$('ex').oninput = e => { S.explode = +e.target.value / 100; }; $('ex').onchange = () => { if (!S.sel) home(); };
$('info').onclick = e => { const sb = e.target.closest('[data-st]'); if (sb) { const i = +sb.dataset.st, y = $('info').scrollTop; S.stage = S.stage === i ? null : i; panel(); $('info').scrollTop = y; $('info').querySelector(`[data-st="${i}"]`).focus({ preventScroll: true }); more(); return; } const v = e.target.closest('[data-car],[data-sun]'); if (v) { if (v.dataset.car) S.car = v.dataset.car; else S.sun = !S.sun; try { localStorage.setItem('golf-car', JSON.stringify([S.car, S.sun])); } catch { } car(); const y = $('info').scrollTop, w = v.dataset.car ? `[data-car=${S.car}]` : '[data-sun]'; S.body = true; const q = $('q')?.value, op = [...$('info').querySelectorAll('details[open]')].map(d => d.dataset.g); ui(); $('info').querySelectorAll('details').forEach(d => { d.open = op.includes(d.dataset.g); }); if (q) { $('q').value = q; find(q); } $('info').scrollTop = y; $('info').querySelector(w)?.focus({ preventScroll: true }); return; } const b = e.target.closest('[data-j]'), k = e.target.closest('[data-k]'); if (b) { open(b.dataset.j); head(); } else if (k) S.view === 'look' ? (select(k.dataset.k, true), head()) : toParts(k.dataset.k); else if (e.target.id === 'all') { select(null); home(); head(); } };
$('info').addEventListener('input', e => { if (e.target.id === 'q') { find(e.target.value); more(); } }); $('info').addEventListener('toggle', more, true); $('info').addEventListener('scroll', more, { passive: true });
for (const e of ['wheel', 'touchmove']) $('info').addEventListener(e, halt, { passive: true }); $('info').addEventListener('focusin', e => { if (!/^H[12]$/.test(e.target.tagName)) halt(); });
$('tag').onclick = e => { if (e.target.id === 'tagx') { tag(null); dress(); head(); } if (e.target.id === 'tagm') toParts(S.tap); };
addEventListener('keydown', e => { if (S.view !== 'steps' || e.target.tagName === 'INPUT' && !(e.target.id === 'seek' && e.key === ' ') || e.target.tagName === 'BUTTON' && e.key === ' ') return; if (e.key === ' ' && !no3d && e.target.tagName !== 'SUMMARY' && e.target.tagName !== 'A') { e.preventDefault(); play(); } if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
addEventListener('keydown', e => { if (e.key === 'Escape' && S.tap) { tag(null); dress(); head(); } });
const ray = new THREE.Raycaster(); let dn = null;
renderer.domElement.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; fly.on = false; });
renderer.domElement.addEventListener('wheel', () => { fly.on = false; }, { passive: true });
renderer.domElement.addEventListener('pointerup', e => {
  if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
  const deep = S.view === 'look' && S.sel && ['fb', 'rb', 'fs', 'rs', 'st'].includes(PARTS[S.sel].g);
  const hits = ray.intersectObjects(root.children.filter(g => g.visible && g.userData.key !== 'body' && !(g.userData.key === 'wheels' && deep)), true).map(h => { let g = h.object; while (g && !g.userData.key) g = g.parent; return ALL.find(o => o.g === g); }).filter(Boolean);
  const o = hits.find(o => !o.plan?.ghost) || hits[0]; if (o) halt(); if (S.view === 'look') select(o ? o.key : null, false); else { tag(o); dress(); }
});
let was = ''; function size() { const r = $('view').getBoundingClientRect(), k = r.width + 'x' + r.height; if (k === was || !r.width || !r.height) return; was = k; renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
new ResizeObserver(size).observe($('view')); ui(); home(true);
let last = 0; renderer.setAnimationLoop(now => { tick(Math.min(.1, (now - last) / 1000)); last = now; apply(); if (fly.on) { cam.position.lerp(fly.p, .1); ctl.target.lerp(fly.t, .1); if (cam.position.distanceTo(fly.p) < .004) fly.on = false; } ctl.update(); grid.visible = cam.position.y > 0 && S.view !== 'steps'; renderer.render(scene, cam); });
window.GOLF = { S, tick, clock: () => [AT, AEND, dwell()], P, PARTS, SRC, JOBS, PAIN, STAGES, stepSrc, tag, AFTER, JG, tally, refs, ALL, setMode, setView, open, start, go, select, under, home, focus, cam, ctl, jump: () => { apply(true); if (fly.on) { cam.position.copy(fly.p); ctl.target.copy(fly.t); fly.on = false; } ctl.update(); grid.visible = cam.position.y > 0 && S.view !== 'steps'; renderer.render(scene, cam); } };
