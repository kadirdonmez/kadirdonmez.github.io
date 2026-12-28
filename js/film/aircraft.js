// ------------------------------------------------------------
// TC-KD, and the airliners parked around it. Built from curves.
// Local axes: nose +x, right wing +z, metres.
// ------------------------------------------------------------
import * as THREE from '../vendor/three.module.min.js';
import { Batch, place, loft, texture, V, sin, cos, PI, max, min, abs, clamp, lerp, rad } from './shapes.js';

// fuselage: [x, radius, centre height]
const HULL = [[19.1, .04, -.56], [18.98, .24, -.55], [18.7, .55, -.51], [18.2, .9, -.43], [17.2, 1.32, -.28], [15.9, 1.64, -.14], [14.2, 1.87, -.04], [12.4, 1.98, 0], [10.5, 2, 0], [4, 2, 0], [-7, 2, 0], [-9.2, 1.94, .05], [-11.6, 1.7, .28], [-14, 1.33, .63], [-16.4, .88, 1.03], [-18.3, .44, 1.36], [-19.3, .16, 1.5]];
export function hullGeometry(seg = 72, fine = 8) {
    const rings = [];
    for (let i = 0; i < HULL.length - 1; i++) {
        const p0 = HULL[max(0, i - 1)], p1 = HULL[i], p2 = HULL[i + 1], p3 = HULL[min(HULL.length - 1, i + 2)];
        for (let k = 0; k < fine; k++) {
            const t = k / fine;
            rings.push([0, 1, 2].map(j => {
                const c = .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
                return j === 1 ? clamp(c, min(p1[1], p2[1]), max(p1[1], p2[1])) : j === 0 ? lerp(p1[0], p2[0], t) : c;
            }));
        }
    }
    rings.push(HULL[HULL.length - 1]);
    const pos = [], uv = [], idx = [];
    for (const [x, r, y] of rings) for (let j = 0; j <= seg; j++) { const a = j / seg * PI * 2; pos.push(x, y + r * cos(a), r * sin(a)); uv.push((x + 20) / 40, j / seg); }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < rings.length; i++) { const a = i * (seg + 1), b = a + seg, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), 0).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
    return g;
}
// angle from the top of the hull at which it has the height y
const wrap = (x, y) => { let k = 0; while (k < HULL.length - 2 && HULL[k + 1][0] > x) k++; const p = HULL[k], q = HULL[k + 1], t = (x - p[0]) / (q[0] - p[0]), r = lerp(p[1], q[1], t), o = lerp(p[2], q[2], t); return Math.acos(clamp((y - o) / r, -1, 1)) * 180 / PI; };
const WINDOWS = []; for (let x = 11.6; x > -11.5; x -= .53) if (!(abs(x - 1.6) < .3 || abs(x - .5) < .2)) WINDOWS.push(x);
const DOORS = [13.4, -12.6];

// what: 'paint' colour, 'bump' seams and rivets, 'glow' cabin light, 'rough' how matt it is
function livery(what, tail, title, w) {
    const k = w / 4096;
    const t = texture(w, w / 4, c => {
        c.scale(k, k);
        const W = 4096, H = 1024, X = x => (x + 20) / 40 * W;
        const fill = v => { c.fillStyle = v; c.fillRect(0, 0, W, H); };
        fill(what === 'paint' ? '#eceeee' : what === 'bump' ? '#808080' : what === 'glow' ? '#000' : '#00a000');
        if (what === 'paint') { const g = c.createLinearGradient(0, H * .34, 0, H * .66); g.addColorStop(0, '#eceeee00'); g.addColorStop(.16, '#b9c0c4'); g.addColorStop(.84, '#b9c0c4'); g.addColorStop(1, '#eceeee00'); c.fillStyle = g; c.fillRect(0, H * .34, W, H * .32); }
        for (const side of [1, -1]) {
            const Y = deg => (1 - (side > 0 ? deg / 360 : 1 - deg / 360)) * H;
            const curve = (o, close) => { c.beginPath(); c.moveTo(X(-7.5 + o), Y(0)); c.bezierCurveTo(X(-8.6 + o), Y(60), X(-11 + o), Y(110), X(-15 + o), Y(180)); if (close) { c.lineTo(0, Y(180)); c.lineTo(0, Y(0)); } };
            if (what === 'paint') {
                c.fillStyle = tail; curve(0, true); c.fill();
                c.save(); curve(0, true); c.clip(); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(X(-9 - i * 1.05), Y(0)); c.bezierCurveTo(X(-10.1 - i * 1.05), Y(60), X(-12.5 - i * 1.05), Y(110), X(-16.5 - i * 1.05), Y(180)); c.lineTo(X(-17.6 - i * 1.05), Y(180)); c.bezierCurveTo(X(-13.4 - i * 1.05), Y(110), X(-10.8 - i * 1.05), Y(60), X(-9.6 - i * 1.05), Y(0)); c.fill(); } c.restore();
                c.strokeStyle = '#ffcb05'; c.lineWidth = 24; curve(.55); c.stroke(); c.strokeStyle = '#15171a'; c.lineWidth = 5; curve(.86); c.stroke();
            }
            // windows: frame, pane, blind
            const wy = Y(79);
            for (const x of WINDOWS) {
                const seed = abs(sin(x * 91.7 + side)) % 1;
                if (what === 'paint') { c.fillStyle = '#aab1b5'; c.beginPath(); c.roundRect(X(x) - 15, wy - 19, 30, 38, 14); c.fill(); c.fillStyle = '#0f161c'; c.beginPath(); c.roundRect(X(x) - 11, wy - 15, 22, 30, 10); c.fill(); if (seed > .62) { c.fillStyle = '#d8d6cf'; c.fillRect(X(x) - 9, side > 0 ? wy + 1 : wy - 13, 18, 12); } }
                if (what === 'rough') { c.fillStyle = '#002800'; c.beginPath(); c.roundRect(X(x) - 11, wy - 15, 22, 30, 10); c.fill(); }
                if (what === 'bump') { c.strokeStyle = '#6a6a6a'; c.lineWidth = 3; c.beginPath(); c.roundRect(X(x) - 14, wy - 18, 28, 36, 13); c.stroke(); }
                if (what === 'glow' && seed < .74) { c.fillStyle = seed < .5 ? '#ffd9a4' : '#fff0d8'; c.beginPath(); c.roundRect(X(x) - 10, wy - 14, 20, 28, 9); c.fill(); }
            }
            for (const x of [...DOORS, 1.6, .5]) { const big = DOORS.includes(x), w0 = big ? 42 : 27, a0 = big ? 60 : 66, a1 = big ? 118 : 96; if (what !== 'glow') { c.strokeStyle = what === 'bump' ? '#404040' : what === 'paint' ? '#8b9398' : '#00b000'; c.lineWidth = what === 'bump' ? 5 : 3; c.strokeRect(X(x) - w0, min(Y(a0), Y(a1)), w0 * 2, abs(Y(a0) - Y(a1))); if (what === 'paint' && big) { c.fillStyle = '#5a6166'; c.fillRect(X(x) - 30, Y(88) - 3, 20, 7); } } }
            // flight deck: one dark mask with the panes in it
            const pane = (low, high, colour, lw) => { const run = (l, back) => { const out = []; for (let i = 0; i <= 14; i++) { const u = back ? 1 - i / 14 : i / 14, x = lerp(l[0][0], l[1][0], u), y = l[0][1] > 90 ? 99 : lerp(l[0][1], l[1][1], u); out.push([X(x), Y(wrap(x, y))]); } return out; }; c.fillStyle = c.strokeStyle = colour; c.lineWidth = lw || 9; c.lineJoin = 'round'; c.beginPath(); [...run(low), ...run(high, true)].forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); c.stroke(); };
            const mask = v => { pane([[14.55, .5], [17.86, .34]], [[14.85, 1.22], [16.74, 1.36]], v); pane([[16.7, .36], [17.86, .34]], [[16.7, 99], [17.7, 99]], v); }, panes = v => { pane([[16.86, .52], [17.6, .47]], [[16.86, 99], [17.4, 99]], v); pane([[15.86, .56], [16.68, .52]], [[15.94, 1.17], [16.66, 1.16]], v); pane([[14.86, .62], [15.68, .57]], [[15.12, 1.13], [15.74, 1.17]], v); };
            if (what === 'paint') { mask('#0c0f12'); panes('#182129'); }
            if (what === 'rough') { mask('#005000'); panes('#000a00'); }
            if (what === 'glow') panes('#2a2117');
            // skin panels
            if (what === 'bump' || what === 'paint') {
                c.strokeStyle = what === 'bump' ? '#565656' : 'rgba(60,70,78,.16)'; c.lineWidth = what === 'bump' ? 3 : 1.6;
                for (let x = 14; x > -17; x -= 1.59) { c.beginPath(); c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(180)); c.stroke(); }
                for (const d of [22, 48, 104, 132, 158]) { c.beginPath(); c.moveTo(X(14.5), Y(d)); c.lineTo(X(-17), Y(d)); c.stroke(); }
                if (what === 'bump') { c.fillStyle = '#939393'; for (let x = 14; x > -17; x -= 1.59) for (let d = 3; d < 180; d += 3.2) { c.fillRect(X(x) - 9, Y(d) - 1, 2.4, 2.4); c.fillRect(X(x) + 7, Y(d) - 1, 2.4, 2.4); } }
                if (what === 'paint') { // hatches, statics, a little soot and streaks
                    c.strokeStyle = 'rgba(70,78,84,.5)'; c.lineWidth = 2; for (const [x, d, a, b] of [[9.4, 128, 74, 40], [-6.8, 128, 64, 38], [11.4, 150, 30, 16], [15.4, 118, 22, 16], [-10.4, 122, 30, 16]]) c.strokeRect(X(x) - a / 2, Y(d) - b / 2, a, b);
                    for (let i = 0; i < 130; i++) { const x = 13 - 27 * abs(sin(i * 12.9)), d = 84 + 90 * abs(sin(i * 78.2)); const g = c.createLinearGradient(X(x), 0, X(x) - 170, 0); g.addColorStop(0, 'rgba(60,58,52,.10)'); g.addColorStop(1, 'rgba(60,58,52,0)'); c.fillStyle = g; c.fillRect(X(x) - 170, Y(d), 170, 1.5 + 3 * abs(sin(i * 3.1))); }
                }
            }
            if (what === 'paint' && title) { c.save(); c.translate(X(-3.9), Y(52)); c.scale(side > 0 ? 1 : -1, side > 0 ? -1 : 1); c.fillStyle = '#15171a'; c.font = '900 116px Overpass, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(title, 0, 6); c.restore(); }
        }
    });
    if (what !== 'paint' && what !== 'glow') t.colorSpace = THREE.NoColorSpace;
    return t;
}

// ---------------------------------------------------------------- parts shared by every aircraft of a colour
const parts = {}, common = {};
function build(tail) {
    if (parts[tail]) return parts[tail];
    const b = new Batch(), mirror = new THREE.Matrix4().makeScale(1, 1, -1), wing = new Batch();
    const W = 0xc9ced1, E = 0xe4e7e8;
    // wing: main box, darker moving parts are separate so that they can move on the aircraft we follow
    wing.add(loft([{ x: 6.1, y: -1.15, z: 1.2, c: 6.6 }, { x: 3.5, y: -.78, z: 6.2, c: 3.45, t: 1.05 }, { x: -2.1, y: .12, z: 16.2, c: 1.45, t: 1 }, { x: -2.75, y: .52, z: 16.95, c: 1.3, t: .8 }, { x: -4.05, y: 2.5, z: 17.45, c: .75, t: .7 }]), W);
    // slats with a bright leading edge
    wing.add(loft([{ x: 6.14, y: -1.17, z: 2.4, c: .62, t: 1.5 }, { x: 3.66, y: -.80, z: 5.0, c: .5, t: 1.6 }]), 0xe9ecee); wing.add(loft([{ x: 3.36, y: -.75, z: 6.7, c: .42, t: 1.7 }, { x: -2.02, y: .11, z: 16.0, c: .26, t: 1.8 }]), 0xe9ecee);
    // fairings of the flap tracks
    for (const [z, l, x, y] of [[4.0, 3.2, .3, -1.35], [8.2, 2.9, -1.1, -.92], [11.4, 2.3, -2.15, -.6]]) wing.add(new THREE.SphereGeometry(1, 16, 10), 0xbcc3c7, place(x, y, z, 0, 0, .05, V(l / 2, .24, .19)));
    // spoiler panels, a hair above the skin
    for (let i = 0; i < 5; i++) { const z = 6.9 + i * 1.62, t = (z - 6.2) / 10, x = lerp(.75, -2.95, t), y = lerp(-.60, .19, t); wing.box(.62, .02, 1.5, x + .1, y, z, 0xb3babe, -.33, .09, .02); }
    for (let i = 0; i < 4; i++) wing.box(.36, .012, .012, -2.9 - i * .28, .16 + i * .04, 14.6 + i * .55, 0x3a3f43);
    const flap = new Batch(); flap.add(loft([{ x: 0, y: 0, z: 0, c: 1.55, t: .95 }, { x: 0, y: 0, z: 3.4, c: 1.25, t: .95 }]), 0xb7bec2);
    const flap2 = new Batch(); flap2.add(loft([{ x: 0, y: 0, z: 0, c: 1.12, t: .95 }, { x: 0, y: 0, z: 5.6, c: .72, t: .95 }]), 0xb7bec2);
    const ail = new Batch(); ail.add(loft([{ x: 0, y: 0, z: 0, c: .66, t: .95 }, { x: 0, y: 0, z: 3.5, c: .48, t: .95 }]), 0xbfc5c9);
    const stab = loft([{ x: -14.1, y: 1.22, z: .5, c: 3.9 }, { x: -17.3, y: 1.78, z: 6.3, c: 1.45, t: .9 }]), fin = loft([{ x: -9.4, y: 1.7, z: 0, c: 8.4, t: .5 }, { x: -11.7, y: 2.5, z: 0, c: 6.2, t: .75 }, { x: -16.5, y: 8.1, z: 0, c: 2.35, t: .9 }], 'z');
    b.add(stab, E).add(stab, E, mirror).add(fin, tail);
    // seams of rudder and elevator, tail cone, belly fairing with pack inlets, aerials, probes
    b.box(.03, 6.2, .27, -16.75, 5.1, 0, 0x3a1116, 0, 0, .436).box(.05, .05, 5.4, -17.2, 1.55, 3.4, 0x9aa1a5, -.46, .09).box(.05, .05, 5.4, -17.2, 1.55, -3.4, 0x9aa1a5, .46, -.09);
    b.cyl(.17, .12, .5, -19.3, 1.5, 0, 0x54595d, 16, 0, PI / 2);
    b.add(new THREE.SphereGeometry(1, 40, 20), 0xbac0c4, place(1.6, -1.35, 0, 0, 0, 0, V(6.6, 1.02, 2.25)));
    for (const s of [1, -1]) { b.box(.9, .32, .06, 5.2, -1.62, s * 1.62, 0x24282b, s * .2, s * .5); b.box(.34, .1, .02, 16.35, -.55, s * 1.52, 0x70777b, s * .28); }
    b.box(.55, .5, .05, 7.6, 2.2, 0, 0xe8ebec, 0, 0, -.25).box(.45, .42, .05, -4.6, 2.16, 0, 0xe8ebec, 0, 0, -.25).box(.4, .34, .05, 3.2, -2.5, 0, 0xe8ebec, 0, 0, .25); b.add(new THREE.SphereGeometry(1, 20, 12), 0xf0f2f2, place(-1.4, 2.0, 0, 0, 0, 0, V(1.1, .26, .42)));
    // engines
    const shell = new THREE.LatheGeometry([[.60, -2.75], [.78, -2.2], [.97, -1.6], [1.12, -.4], [1.19, .8], [1.165, 1.5], [1.115, 1.86]].map(p => new THREE.Vector2(p[0], p[1])), 56), lip = new THREE.LatheGeometry([[1.115, 1.86], [1.075, 2.0], [1.01, 2.07], [.955, 2.03], [.925, 1.9]].map(p => new THREE.Vector2(p[0], p[1])), 56), duct = new THREE.LatheGeometry([[.925, 1.9], [.90, 1.5], [.90, .9]].map(p => new THREE.Vector2(p[0], p[1])), 56);
    const chrome = new Batch(), dark = new Batch();
    for (const s of [1, -1]) {
        const at = place(5.6, -2.05, s * 5.75, 0, 0, -PI / 2);
        b.add(shell, tail, at); chrome.add(lip, 0xf2f4f5, at); dark.add(duct, 0x34393d, at);
        dark.add(new THREE.CylinderGeometry(.9, .9, .06, 48), 0x0b0d0e, place(6.35, -2.05, s * 5.75, 0, 0, -PI / 2));
        dark.add(new THREE.LatheGeometry([[.60, -2.75], [.56, -2.4], [.5, -2.2]].map(p => new THREE.Vector2(p[0], p[1])), 40), 0x3a3530, at); chrome.add(new THREE.ConeGeometry(.42, 1.35, 32), 0x8d857b, place(2.75, -2.05, s * 5.75, 0, 0, PI / 2));
        b.add(loft([{ x: 5.7, y: -1.0, z: -.02, c: 4.2, t: .5 }, { x: 4.9, y: -.55, z: 0, c: 4.6, t: .5 }], 'z'), 0xc2c8cb, place(0, 0, s * 5.75)); b.box(3.7, .75, .3, 4.0, -1.12, s * 5.75, 0xc2c8cb, 0, 0, .09); b.box(.9, .3, .02, 6.2, -1.35, s * 6.62, 0xe0b400, 0, s * -.9);
        b.box(.02, .02, .4, 5.6, -.88, s * 5.75, 0x5b6165);
    }
    return (parts[tail] = { b, wing, flap, flap2, ail, chrome, dark });
}
function gearParts() {
    if (common.gear) return common.gear;
    const nose = new Batch(), main = new Batch();
    const wheel = (g, x, y, z, r, w) => { const t = new THREE.TorusGeometry(r * .74, r * .27, 14, 36); g.add(t, 0x141516, place(x, y, z, 0, 0, 0, V(1, 1, w / (r * .54)))); g.cyl(r * .60, r * .60, w * .7, x, y, z, 0x9da4a8, 28, PI / 2); g.cyl(r * .30, r * .30, w * .86, x, y, z, 0x5a6064, 18, PI / 2); for (let i = 0; i < 7; i++) g.cyl(r * .085, r * .085, w * .74, x + cos(i * .8976) * r * .45, y + sin(i * .8976) * r * .45, z, 0x23272a, 8, PI / 2); };
    nose.cyl(.085, .085, 1.5, 12.7, -2.2, 0, 0xd9dddf, 16).cyl(.06, .06, .8, 12.7, -3.0, 0, 0xf1f3f4, 14).cyl(.05, .05, 1.35, 13.25, -2.35, 0, 0xc3c8cb, 10, 0, -.62).cyl(.05, .05, .62, 12.7, -3.37, 0, 0x8f959a, 12, PI / 2);
    nose.box(.18, .18, .34, 12.86, -2.2, 0, 0xc3c8cb).box(1.1, .55, .03, 13.1, -2.0, .42, 0xe4e7e8, 0, .25).box(1.1, .55, .03, 13.1, -2.0, -.42, 0xe4e7e8, 0, -.25);
    for (const w of [.25, -.25]) wheel(nose, 12.7, -3.37, w, .4, .24);
    for (const s of [1, -1]) {
        main.cyl(.15, .15, 1.5, -.7, -1.85, s * 3.75, 0xd9dddf, 18).cyl(.10, .10, .9, -.7, -2.75, s * 3.75, 0xf4f6f7, 16).cyl(.07, .07, 1.9, -.7, -1.95, s * 3.1, 0xb9bfc3, 12, s * .72).cyl(.05, .05, .9, -.35, -2.7, s * 3.75, 0xaab1b5, 10, 0, .5).cyl(.08, .08, .95, -.7, -3.18, s * 3.75, 0x8f959a, 14, PI / 2);
        main.box(1.5, 1.7, .05, -.7, -1.95, s * 4.12, 0xe4e7e8, 0, s * -.12); for (const w of [.42, -.42]) wheel(main, -.7, -3.18, s * 3.75 + w, .59, .42);
        for (let i = 0; i < 3; i++) main.cyl(.012, .012, 1.4, -.55 + i * .06, -2.4, s * 3.62, 0x1c1f21, 6, .06 * i);
    }
    return (common.gear = { nose, main });
}
function fanGeometry() {
    if (common.fan) return common.fan;
    const b = new Batch(), n = 24;
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, g = new THREE.PlaneGeometry(.66, .235, 6, 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const r = (p.getX(k) + .33) / .66, tw = lerp(.35, 1.12, r), c = p.getY(k) * lerp(.62, 1.12, r); p.setXYZ(k, .22 + r * .67, c * cos(tw), c * sin(tw) + r * r * .03); } g.computeVertexNormals(); b.add(g, 0xaab2b8, new THREE.Matrix4().makeRotationZ(a)); }
    const cone = new THREE.LatheGeometry([[0, .44], [.05, .42], [.12, .33], [.19, .18], [.235, 0]].map(p => new THREE.Vector2(p[0], p[1])), 32); b.add(cone, 0x202427, new THREE.Matrix4().makeRotationX(PI / 2));
    // the white swirl on the spinner
    const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * PI * 2.4, r = .03 + .185 * t; pts.push(V(cos(a) * r, sin(a) * r, .432 - .30 * t * t - .02 * t)); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .013, 6), 0xf4f6f7);
    return (common.fan = b);
}
const mats = {};
function materials() {
    if (mats.skin) return mats;
    mats.skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, metalness: .06, clearcoat: .8, clearcoatRoughness: .08, side: THREE.DoubleSide });
    mats.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .20, metalness: .95, side: THREE.DoubleSide });
    mats.dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .4, side: THREE.DoubleSide });
    mats.fan = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .75, side: THREE.DoubleSide });
    mats.gear = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .25 });
    return mats;
}
const bodies = {};
export function airliner(tail, o = {}) {
    const M = materials(), P = build(tail), hex = '#' + new THREE.Color(tail).getHexString(), own = !!o.title, key = tail + (o.title || '');
    common.hull = common.hull || hullGeometry(72, 8); common.hullFar = common.hullFar || hullGeometry(40, 5);
    if (!bodies[key]) {
        const w = own ? 4096 : 1024; common.bump = common.bump || livery('bump', '', '', 4096); common.rough = common.rough || livery('rough', '', '', 2048); common.glow = common.glow || livery('glow', '', '', 2048);
        bodies[key] = new THREE.MeshPhysicalMaterial({ map: livery('paint', hex, o.title, w), bumpMap: own ? common.bump : null, bumpScale: .38, roughnessMap: common.rough, roughness: .52, metalness: .02, clearcoat: .9, clearcoatRoughness: .05, emissive: 0xffffff, emissiveMap: common.glow, emissiveIntensity: 0 });
    }
    const g = new THREE.Group(), lift = new THREE.Group(); lift.position.y = 3.77; g.add(lift);
    const mesh = (batch, name, material) => { common.geo = common.geo || {}; const id = tail + name; common.geo[id] = common.geo[id] || batch.mesh(material).geometry; const m = new THREE.Mesh(common.geo[id], material); m.castShadow = m.receiveShadow = true; return m; };
    const body = new THREE.Mesh(own ? common.hull : common.hullFar, bodies[key]); body.castShadow = body.receiveShadow = true;
    lift.add(body, mesh(P.b, 'b', M.skin), mesh(P.chrome, 'c', M.metal), mesh(P.dark, 'd', M.dark));
    const G = gearParts(), gear = new THREE.Group(); common.g1 = common.g1 || G.nose.mesh(M.gear).geometry; common.g2 = common.g2 || G.main.mesh(M.gear).geometry; for (const q of [common.g1, common.g2]) { const m = new THREE.Mesh(q, M.gear); m.castShadow = m.receiveShadow = true; gear.add(m); } lift.add(gear);
    const wings = [], flaps = [], fans = [];
    for (const s of [1, -1]) {
        const arm = new THREE.Group(), turn = new THREE.Group(); turn.scale.z = s; arm.position.set(0, -1.1, s * 1.6); arm.add(turn);
        const off = q => { q.position.z -= 1.6; q.position.y += 1.1; turn.add(q); return q; };
        off(mesh(P.wing, 'w', M.skin));
        // flap hinges: [x, y, z, yaw]
        for (const [part, name, x, y, z, yaw, lean, k] of [[P.flap, 'f1', -.35, -1.02, 2.25, 0, .085, 1], [P.flap2, 'f2', .15, -.70, 6.35, .355, .095, 1], [P.ail, 'al', -2.0, -.17, 12.3, .345, .088, 0]]) { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.order = 'YXZ'; h.rotation.set(-lean, -yaw, 0); h.add(mesh(part, name, M.skin)); off(h); flaps.push({ h, x, y: y + 1.1, k, s }); }
        lift.add(arm); wings.push({ arm, s });
        common.fanGeo = common.fanGeo || fanGeometry().mesh(M.fan).geometry; const f = new THREE.Mesh(common.fanGeo, M.fan); f.position.set(6.52, -2.05, s * 5.75); f.rotation.y = PI / 2; const spin = new THREE.Group(); spin.add(f); lift.add(spin); fans.push(f);
    }
    g.userData = { lift, gear, body, wings, flaps, fans, skin: bodies[key],
        // flap 0..1, load 0..1 (the wings bend when they carry the aircraft), turn: angle of the fans
        set(flap, load, turn, roll) { for (const q of flaps) { if (q.k) { q.h.rotation.z = flap * .56; q.h.position.x = q.x - flap * .62; q.h.position.y = q.y - flap * .16 + 0; } else q.h.rotation.z = (roll || 0) * q.s * .4; } for (const w of wings) w.arm.rotation.x = -w.s * load * .055; fans.forEach((f, i) => { f.rotation.z = turn * (i ? 1 : 1.03); }); } };
    return g;
}
