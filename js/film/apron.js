// ------------------------------------------------------------
// What stands around an aircraft at the gate: vehicles, carts,
// cones and people. Everything is drawn from code.
// Local axes of a vehicle: front +x, right side +z, y up.
// ------------------------------------------------------------
import * as THREE from '../vendor/three.module.min.js';
import { Batch, place, random, V, PI, sin, cos, min, max, abs } from './shapes.js';

const WHITE = 0xf1f2ef, DARK = 0x1c2023, RUBBER = 0x131415, GLASS = 0x141d22, CHROME = 0xc7ccd0, YELLOW = 0xffc400, RED = 0xc8102e;
const cache = new Map();
// a box with soft edges, which catch the light
export function soft(w, h, d, r = .08) {
    const key = [w, h, d, r].join(); if (cache.has(key)) return cache.get(key);
    r = min(r, w / 2.2, h / 2.2, d / 2.2);
    const x = w / 2 - r, y = h / 2 - r, s = new THREE.Shape([new THREE.Vector2(-x, -y), new THREE.Vector2(x, -y), new THREE.Vector2(x, y), new THREE.Vector2(-x, y)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -d / 2 + r);
    g.computeVertexNormals(); cache.set(key, g); return g;
}
// the side view of a cab or body, pushed out to its width
const profile = (pts, width, r = .07) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: width - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -width / 2 + r); g.computeVertexNormals(); return g; };

const wheelGeo = {};
function kit(b, m) {
    const put = (g, c, x = 0, y = 0, z = 0, ry, rx, rz) => b.add(g, c, new THREE.Matrix4().multiplyMatrices(m, place(x, y, z, ry, rx, rz)));
    return {
        put,
        box: (w, h, d, x, y, z, c, ry, rx, rz) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, ry, rx, rz),
        soft: (w, h, d, x, y, z, c, r, ry, rx, rz) => put(soft(w, h, d, r), c, x, y, z, ry, rx, rz),
        tube: (r, h, x, y, z, c, rx, rz, seg = 8, r2 = r) => put(new THREE.CylinderGeometry(r, r2, h, seg), c, x, y, z, 0, rx, rz),
        rod(a, e, r, c) { const A = V(...a), E = V(...e), d = E.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), mm = new THREE.Matrix4().compose(A.add(E).multiplyScalar(.5), q, V(1, 1, 1)); b.add(new THREE.CylinderGeometry(r, r, l, 5, 1, r < .045), c, new THREE.Matrix4().multiplyMatrices(m, mm)); },
        wheel(x, z, r = .46, w = .3) { const s = z > 0 ? 1 : -1; if (!wheelGeo.t) { wheelGeo.t = new THREE.LatheGeometry([[.94, -.5], [1, -.3], [1, .3], [.94, .5], [.6, .5]].map(p => new THREE.Vector2(p[0], p[1])), 14).rotateX(PI / 2); wheelGeo.h = new THREE.LatheGeometry([[0, .2], [.2, .16], [.5, .08], [.64, .48]].map(p => new THREE.Vector2(p[0], p[1])), 10).rotateX(PI / 2); }
            const sc = new THREE.Matrix4().makeScale(r, r, w * s), at_ = new THREE.Matrix4().multiplyMatrices(m, place(x, r, z)); b.add(wheelGeo.t, RUBBER, new THREE.Matrix4().multiplyMatrices(at_, sc)); b.add(wheelGeo.h, CHROME, new THREE.Matrix4().multiplyMatrices(at_, sc)); }
    };
}
// a lorry cab: slanted windscreen, side windows, mirrors, lamps, beacon
function cab(k, x, color, y0 = .55) {
    k.put(profile([[-.85, y0], [.95, y0], [1.02, y0 + .75], [.72, y0 + 1.78], [-.85, y0 + 1.86]], 2.3), color, x);
    k.box(.05, .92, 1.98, x + .945, y0 + 1.26, 0, GLASS, 0, 0, .285);
    for (const s of [-1, 1]) { k.box(1.05, .72, .04, x + .02, y0 + 1.28, s * 1.155, GLASS); k.box(.03, 1.5, .045, x - .56, y0 + .9, s * 1.155, 0x8d9296); k.box(.16, .05, .03, x - .42, y0 + .78, s * 1.17, DARK); k.rod([x + .82, y0 + 1.5, s * 1.13], [x + 1.02, y0 + 1.42, s * 1.36], .02, DARK); k.box(.09, .4, .2, x + 1.03, y0 + 1.25, s * 1.4, DARK); k.box(.05, .16, .34, x + 1.09, y0 + .28, s * .84, 0xfff4dc); k.box(.05, .1, .16, x + 1.09, y0 + .12, s * .92, 0xffa21c); }
    k.soft(.24, .3, 2.34, x + 1.02, y0 - .05, 0, DARK, .05); k.box(.03, .3, 1.1, x + 1.08, y0 + .42, 0, 0x2b3034); k.tube(.1, .16, x - .1, y0 + 1.95, 0, 0xff9d1a, 0, 0, 10);
}
const chassis = (k, x0, x1, axles, r = .46) => { k.box(x1 - x0, .24, .95, (x0 + x1) / 2, .72, 0, DARK); for (const a of axles) for (const s of [-1, 1]) { k.wheel(a, s * .98, r); k.box(r * 2.5, .05, .42, a, r * 2 + .1, s * .98, 0x22272a); } };

export const van = (b, m, color = WHITE) => { const k = kit(b, m);
    k.put(profile([[-2.4, .42], [2.35, .42], [2.42, .98], [1.62, 1.18], [.92, 2.02], [-2.36, 2.08]], 1.94, .1), color); k.box(1.02, .035, 1.66, 1.31, 1.59, 0, GLASS, 0, 0, -.88); for (const s of [-1, 1]) { k.box(.95, .5, .03, .55, 1.54, s * .975, GLASS); k.box(1.9, .46, .03, -1.15, 1.56, s * .975, GLASS); k.box(4.4, .12, .03, 0, 1.0, s * .98, YELLOW); k.wheel(1.5, s * .8, .36, .24); k.wheel(-1.5, s * .8, .36, .24); k.box(.04, .16, .3, 2.42, .84, s * .7, 0xfff4dc); k.box(.04, .3, .12, -2.42, 1.1, s * .84, 0xb01020); } k.box(.8, .08, .3, .2, 2.12, 0, 0xffa21c); };
// aviation fuel: tank, pump cabinet, hose reel, ladder
export const tanker = (b, m) => { const k = kit(b, m); chassis(k, -4.6, 4, [3, -2.4, -3.6]); cab(k, 3.6, WHITE);
    k.put(new THREE.CapsuleGeometry(1.12, 5.4, 6, 24).rotateZ(PI / 2).scale(1, .92, 1.05), 0xdfe3e4, -1.3, 2.02); for (const x of [-3.6, -1.3, 1]) k.put(new THREE.TorusGeometry(1.13, .035, 6, 28).rotateY(PI / 2).scale(1, .92, 1.05), 0x8f979b, x, 2.02);
    for (const s of [-1, 1]) { k.box(5.2, .3, .03, -1.3, 2.05, s * 1.175, RED); k.box(3.1, .5, .6, -.2, .86, s * .92, 0x3a4145); k.box(6.6, .06, .5, -1.3, 1.16, s * 1.0, DARK); }
    k.box(4.8, .06, .7, -1.3, 3.08, 0, 0x5c6468); for (const s of [-1, 1]) k.rod([-3.7, 3.42, s * .42], [1.1, 3.42, s * .42], .022, YELLOW); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.rod([-3.7 + i * 1.2, 3.08, s * .42], [-3.7 + i * 1.2, 3.42, s * .42], .018, YELLOW);
    k.put(new THREE.TorusGeometry(.34, .1, 8, 18), DARK, -4.7, 1.25, .5, PI / 2); for (const s of [-.2, .2]) k.rod([-4.95, .6, s - .5], [-4.95, 3.2, s - .5], .025, CHROME); for (let i = 0; i < 8; i++) k.rod([-4.95, .8 + i * .3, -.7], [-4.95, .8 + i * .3, -.3], .018, CHROME); };
// catering: the box goes up on scissors to the galley door
export const caterer = (b, m, up = 2.1, color = 0x2a6f9e) => { const k = kit(b, m); chassis(k, -4.3, 4.2, [3.1, -3]); cab(k, 3.7, WHITE); const y = 1.25 + up;
    k.soft(6.7, 2.35, 2.42, -1.2, y + 1.2, 0, WHITE, .07); for (const s of [-1, 1]) { k.box(6.3, .9, .02, -1.2, y + 1.05, s * 1.215, color); k.box(6.3, .08, .025, -1.2, y + 1.62, s * 1.217, YELLOW); k.rod([-3.9, .95, s * .8], [1.3, y, s * .8], .07, 0x59636a); k.rod([-3.9, y, s * .72], [1.3, .95, s * .72], .07, 0x59636a); } k.box(6.4, .14, 2.2, -1.2, y, 0, DARK);
    k.box(1.7, .1, 2.3, 3, y + .05, 0, 0x59636a); for (const s of [-1, 1]) { k.rod([2.2, y + 1.1, s * 1.1], [3.8, y + 1.1, s * 1.1], .03, YELLOW); for (const x of [2.2, 3, 3.8]) k.rod([x, y, s * 1.1], [x, y + 1.1, s * 1.1], .025, YELLOW); }
    for (const x of [-2.2, 1.5]) for (const s of [-1, 1]) { k.rod([x, .8, s * 1.05], [x, .1, s * 1.45], .05, CHROME); k.tube(.2, .06, x, .05, s * 1.45, DARK, 0, 0, 10); } };
export const loader = (b, m, tip = 2.1) => { const k = kit(b, m); k.soft(5.4, .55, 1.7, -.3, .78, 0, YELLOW, .1); for (const x of [1.6, -2.1]) for (const s of [-1, 1]) k.wheel(x, s * .74, .38, .26); const a = Math.atan2(tip - .95, 7.4);
    k.box(8.1, .2, .84, .5, (tip + .95) / 2 + .2, -.3, 0x22272a, 0, 0, a); for (const s of [-1, 1]) k.box(8.1, .26, .06, .5, (tip + .95) / 2 + .26, -.3 + s * .46, YELLOW, 0, 0, a); k.rod([.8, .9, -.3], [2, 1.7, -.3], .09, CHROME); k.box(.6, .3, .6, -1.2, 1.2, .52, DARK); k.box(.12, .5, .55, -1.5, 1.5, .52, DARK); k.rod([-.7, 1.1, .52], [-.9, 1.55, .52], .025, DARK); k.put(new THREE.TorusGeometry(.17, .022, 6, 16), DARK, -.92, 1.58, .52, PI / 2, 0, .4); for (const s of [-1, 1]) k.box(.05, .14, .2, 2.42, .86, s * .6, 0xfff4dc); };
const LUGGAGE = [0x27313a, 0x6b1f2a, 0x1f3d5c, 0x3f4a3a, 0x8a5a2b, 0x111417, 0x54606a, 0x7a1f4a, 0x2f6f6a, 0xb9a27c];
export const tractor = (b, m) => { const k = kit(b, m); k.soft(3, .72, 1.5, 0, .78, 0, YELLOW, .12); k.soft(.95, .34, 1.36, .9, 1.22, 0, YELLOW, .1); for (const x of [.95, -.95]) for (const s of [-1, 1]) k.wheel(x, s * .68, .38, .28); k.box(.5, .16, 1.2, -.5, 1.2, 0, DARK); k.box(.12, .6, 1.2, -.82, 1.5, 0, DARK); for (const x of [.42, -1.1]) for (const s of [-1, 1]) k.rod([x, 1.1, s * .64], [x, 2.2, s * .64], .035, DARK); k.soft(1.8, .08, 1.46, -.34, 2.24, 0, YELLOW, .03); k.tube(.08, .14, -.34, 2.36, 0, 0xff9d1a, 0, 0, 10); k.put(new THREE.TorusGeometry(.18, .022, 6, 16), DARK, .1, 1.46, .28, PI / 2, 0, .5); for (const s of [-1, 1]) k.box(.05, .16, .26, 1.5, .86, s * .5, 0xfff4dc); };
export const cart = (b, m, r, full = 1) => { const k = kit(b, m); k.box(3.1, .12, 1.5, 0, .66, 0, 0x59636a); for (const x of [1, -1]) for (const s of [-1, 1]) k.wheel(x, s * .58, .28, .2); k.rod([1.5, .5, 0], [2.5, .45, 0], .04, DARK);
    for (const x of [1.48, -1.48]) for (const s of [-1, 1]) k.rod([x, .7, s * .7], [x, 2.1, s * .7], .03, CHROME); k.soft(3.2, .07, 1.62, 0, 2.13, 0, 0x2c5f8a, .02); for (const x of [1.5, -1.5]) k.box(.03, 1.3, 1.36, x, 1.4, 0, 0x2c5f8a);
    let x = -1.3; while (x < 1.2 * full) { const w = .28 + r() * .34; for (let z = -.5; z < .5;) { const d = .42 + r() * .3; let y = .74; const n = 1 + (r() * 2.4 | 0); for (let i = 0; i < n; i++) { const h = .26 + r() * .2; k.box(w * .94, h, d * .92, x + w / 2, y + h / 2, z + d / 2, LUGGAGE[r() * LUGGAGE.length | 0], (r() - .5) * .16); y += h + .01; } z += d; } x += w; } };
export const container = (b, m, c = 0xb9c0c3) => { const k = kit(b, m); k.box(3.3, .14, 1.7, 0, .52, 0, 0x4a5358); for (const x of [1.1, -1.1]) for (const s of [-1, 1]) k.wheel(x, s * .66, .24, .18); k.rod([1.6, .42, 0], [2.6, .4, 0], .04, DARK); k.put(profile([[-1.5, .62], [1.05, .62], [1.5, 1.1], [1.5, 2.12], [-1.5, 2.12]], 1.52, .03), c); k.box(1.5, 1.2, .02, -.5, 1.4, .775, 0x2c5f8a); for (const x of [-1.3, .4, 1.3]) k.box(.05, 1.4, 1.56, x, 1.4, 0, 0x939b9f); };
export const power = (b, m) => { const k = kit(b, m); k.soft(2.6, 1.25, 1.35, 0, 1.02, 0, 0xe9ecea, .09); for (const x of [.85, -.85]) for (const s of [-1, 1]) k.wheel(x, s * .6, .26, .18); k.box(1.4, .55, .02, .3, 1.1, .685, 0x3a4145); for (let i = 0; i < 6; i++) k.box(.05, .5, .03, -.2 + i * .2, 1.1, .69, 0x14181a); k.box(.5, .4, .03, -.85, 1.25, .69, 0x1c5a3a); k.tube(.05, .5, -.9, 1.85, -.3, DARK); k.box(2.6, .12, .02, 0, .52, .69, YELLOW); };
export const cone = (b, x, z) => { const k = kit(b, place(x, 0, z)); k.box(.46, .05, .46, 0, .025, 0, 0xe4571b); k.tube(.05, .72, 0, .4, 0, 0xf05a18, 0, 0, 12, .19); k.tube(.095, .14, 0, .47, 0, 0xf6f6f2, 0, 0, 12, .125); };
export const chock = (b, x, z, ry) => { const k = kit(b, place(x, 0, z, ry)); k.put(profile([[-.22, 0], [.22, 0], [.02, .26]], .75, .02), YELLOW); };
// stairs for the aft door
export const stairs = (b, m, h = 3.35) => { const k = kit(b, m), n = 14, run = 4.9; k.box(run + 1, .3, 1.9, -1, .6, 0, WHITE); for (const x of [1, -2.8]) for (const s of [-1, 1]) k.wheel(x, s * .8, .34, .22); for (let i = 0; i < n; i++) k.box(run / n + .06, .06, 1.35, -3.6 + (i + .5) * run / n, .55 + (i + 1) * (h - .55) / n, 0, 0xaab1b4); k.box(1.7, .1, 1.9, 2.1, h, 0, 0xaab1b4); for (const s of [-1, 1]) { k.rod([-3.6, 1.5, s * .74], [1.25, h + 1, s * .74], .035, CHROME); k.rod([1.25, h + 1, s * .74], [2.9, h + 1, s * .74], .035, CHROME); k.box(5.6, .26, .05, -1.2, (h + .55) / 2 - .05, s * .74, WHITE, 0, 0, Math.atan2(h - .55, run)); for (let i = 0; i <= 5; i++) { const u = i / 5; k.rod([-3.6 + u * 4.85, .55 + u * (h - .55), s * .74], [-3.6 + u * 4.85, 1.5 + u * (h - .5), s * .74], .02, CHROME); } k.rod([1.4, .7, s * .8], [1.4, h, s * .8], .06, 0x59636a); } };

// ---------------------------------------------------------------- people in high-visibility clothing
const VEST = [0xd8f01c, 0xff6a12], SKIN = [0xc98f6b, 0xa8714d, 0xe0ad8a, 0x7d5238], HAIR = [0x17120f, 0x2c2018, 0x3a3a3a];
const bodyOf = (b, m, r, o) => { const k = kit(b, m), vest = o.vest === undefined ? VEST[r() < .7 ? 0 : 1] : o.vest, leg = r() < .6 ? 0x1b2530 : 0x33363a, step = o.walk ? .3 : .07, skin = SKIN[r() * 4 | 0];
    for (const s of [-1, 1]) { k.rod([0, .9, s * .09], [s * step, .48, s * .1], .082, leg); k.rod([s * step, .48, s * .1], [s * step * 1.25 - .03, .08, s * .11], .066, leg); k.soft(.29, .1, .11, s * step * 1.25 + .03, .05, s * .11, 0x14100d, .03); k.box(.17, .035, .17, s * step * 1.1, .3, s * .105, 0xe9edee); }
    k.put(new THREE.CapsuleGeometry(.165, .32, 3, 8).scale(.82, 1, 1.24), vest, 0, 1.19); k.box(.285, .05, .43, 0, 1.06, 0, 0xe9edee); k.box(.285, .05, .43, 0, 1.24, 0, 0xe9edee);
    k.tube(.055, .12, 0, 1.52, 0, skin); k.put(new THREE.SphereGeometry(.112, 8, 6).scale(.95, 1.16, .88), skin, .01, 1.66); k.put(new THREE.SphereGeometry(.122, 8, 4, 0, PI * 2, 0, PI * .52).scale(1, .95, .92), o.cap === undefined ? HAIR[r() * 3 | 0] : o.cap, 0, 1.69); for (const s of [-1, 1]) k.soft(.09, .12, .05, 0, 1.66, s * .115, 0xd63a20, .02); return { k, vest, skin }; };
const armTo = (k, s, elbow, hand, vest, skin) => { k.rod([0, 1.4, s * .22], elbow, .055, vest); k.rod(elbow, hand, .042, skin); };
export const person = (b, x, z, ry, r, o = {}) => { const { k, vest, skin } = bodyOf(b, place(x, 0, z, ry), r, o);
    for (const s of [-1, 1]) if (o.pose === 'load') armTo(k, s, [.2, 1.16, s * .25], [.45, 1.12, s * .18], vest, skin); else if (o.pose === 'radio' && s > 0) armTo(k, s, [.08, 1.14, s * .34], [.14, 1.5, s * .16], vest, skin); else armTo(k, s, [-s * (o.walk ? .14 : .02), 1.12, s * .28], [s * (o.walk ? .02 : .06), .88, s * .27], vest, skin); };
// somebody whose arms move: a marshaller with wands, or a crew member who waves goodbye
export function lively(material, r, o = {}) {
    const g = new THREE.Group(), b = new Batch(), { vest, skin } = bodyOf(b, new THREE.Matrix4(), r, o); g.add(b.mesh(material)); g.userData.arms = [];
    for (const s of [-1, 1]) { const upper = new THREE.Group(), lower = new THREE.Group(), u = new Batch(), l = new Batch(); kit(u, new THREE.Matrix4()).rod([0, 0, 0], [0, -.29, 0], .055, vest); const k = kit(l, new THREE.Matrix4()); k.rod([0, 0, 0], [0, -.27, 0], .042, vest); k.put(new THREE.SphereGeometry(.05, 8, 6), skin, 0, -.31); if (o.wands) k.rod([0, -.32, 0], [0, -.4, 0], .022, DARK);
        upper.add(u.mesh(material), lower); lower.add(l.mesh(material)); lower.position.y = -.29; upper.position.set(0, 1.4, s * .22); g.add(upper);
        if (o.wands) { const w = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .36, 4, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a1c).multiplyScalar(4), toneMapped: false })); w.position.y = -.62; lower.add(w); }
        g.userData.arms.push([upper, lower, s]); }
    // k: 0 come on, 1 stop (wands crossed); or waving
    g.userData.act = (time, stop) => { for (const [u, l, s] of g.userData.arms) if (o.wands) { const beat = .5 + .5 * sin(time * 3.4), a = 1.35 + .55 * beat, c = 2.75; u.rotation.x = -s * (a + (c - a) * stop); l.rotation.x = -s * (1.15 * beat * (1 - stop) - 1.05 * stop); } else if (s > 0) { u.rotation.x = -2.55; l.rotation.x = -.15 + .5 * sin(time * 5.2); } else { u.rotation.x = .12; l.rotation.x = 0; } };
    g.userData.act(0, 0); return g;
}
// gulls: two wings that beat
export function gulls(n, seed) {
    const g = new THREE.Group(), r = random(seed), mat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .8, side: THREE.DoubleSide }), tip = new THREE.MeshStandardMaterial({ color: 0x4a4f54, roughness: .8, side: THREE.DoubleSide });
    const tri = (pts, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); q.computeVertexNormals(); return new THREE.Mesh(q, m); }, body = new THREE.SphereGeometry(.13, 8, 6).scale(2.6, .8, .8);
    for (let i = 0; i < n; i++) { const o = new THREE.Group(), wings = []; o.add(new THREE.Mesh(body, mat)); for (const s of [-1, 1]) { const a = new THREE.Group(), e = new THREE.Group(); a.add(tri([.16, 0, 0, -.16, 0, 0, .12, 0, s * .42, -.16, 0, 0, -.08, 0, s * .42, .12, 0, s * .42], mat)); e.add(tri([.12, 0, 0, -.08, 0, 0, -.16, 0, s * .46], mat), tri([-.03, .002, s * .26, -.135, .002, s * .3, -.24, .002, s * .62], tip)); e.position.z = s * .42; a.add(e); o.add(a); wings.push([a, e, s]); } o.userData = { wings, a: r() * 6.28, r: 26 + r() * 60, h: r() * 16, v: .11 + r() * .07, f: 6 + r() * 3, p: r() * 6 }; o.scale.setScalar(1.5); g.add(o); }
    g.userData.act = time => g.children.forEach(o => { const u = o.userData, a = u.a + time * u.v, glide = max(0, sin(time * .5 + u.p)); o.position.set(cos(a) * u.r, u.h + sin(time * .4 + u.p) * 2, sin(a) * u.r * .7); o.rotation.set(-.35, -a - PI / 2, 0); const beat = sin(time * u.f + u.p) * (1 - .8 * glide); for (const [w, e, s] of u.wings) { w.rotation.x = -s * (.12 + .55 * beat); e.rotation.x = s * (.18 + .4 * sin(time * u.f + u.p - .9) * (1 - .8 * glide)); } });
    return g;
}
// everything one aircraft needs at its stand (x, z: its middle; nose to the north, bridge on its left)
export function service(b, x, z, seed, moving) {
    const r = random(seed), east = PI / 2, P = (lx, lz) => [x + lz, z - lx], v = (lx, lz, turn, f, ...a) => { const [px, pz] = P(lx, lz); f(b, place(px, 0, pz, east + turn), ...a); }, who = (lx, lz, turn, o) => { const [px, pz] = P(lx, lz); person(b, px, pz, east + turn, r, o); };
    if (moving) { v(15, 13, .2, power); for (const [a, c] of [[19, 9.4], [12, 21.5], [-2, 22.5], [-14, 21.5]]) cone(b, ...P(a, c)); v(-10, 27, 3.0, tractor); for (let i = 0; i < 3; i++) v(-6.6 + i * 3.7, 26.6 + i * .5, 3.0, cart, r, .4 + r() * .6); who(4, 25.4, 1.6, { pose: 'radio' }); who(6, 25.9, -1.5, {}); return; }
    const kind = seed % 3;
    v(13.7, 6.9, PI / 2, caterer, 2.05, [0x2a6f9e, 0x9e2a3a, 0x2a7f5a][kind]);
    if (kind !== 1) { v(-9.4, 5.6, PI / 2, loader); v(-13.4, 11.6, .05, tractor); for (let i = 0; i < 3; i++) v(-17.4 - i * 3.8, 11.8 + i * .5, .1, cart, r, r()); who(-8.2, 9.7, 1.4, { pose: 'load' }); who(-11.6, 9.9, 2.0, { pose: 'load' }); }
    if (kind !== 2) { v(-6, 13.4, 2.9, tanker); who(-3.4, 10.8, 1.2, { pose: 'load' }); } else v(5, 21, .3, van);
    if (kind === 1) { v(-22, 6, PI / 2, van, 0xffc400); }
    v(17.8, -4.2, .6, power); for (const [a, c] of [[20, 2.6], [20, -2.6], [-4, 18.6], [-4, -18.6], [-20.5, 0], [6.5, 8.2], [6.5, -8.2]]) cone(b, ...P(a, c));
    for (const [a, c] of [[14.2, .5], [15.6, .5], [-.6, 3.8], [-2.8, 3.8], [-.6, -3.8], [-2.8, -3.8]]) chock(b, ...P(a, c), east);
    who(18, 4.4, 2.6, { pose: 'radio' }); who(1.5, -10.5, -.7, { walk: true }); if (r() < .6) who(-14, -7, .8, {});
}
