// ------------------------------------------------------------
// Tools for building the journey from code: merged geometry,
// flat paint, lofted wings, smooth lines, small pictures.
// ------------------------------------------------------------
import * as THREE from '../vendor/three.module.min.js';

export const { sin, cos, PI, atan2, hypot, min, max, abs, floor } = Math;
export const clamp = (v, a, b) => min(b, max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);
export const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rad = d => d * PI / 180;

// ============================================================ geometry helpers
// Collects many small pieces into one mesh, so the whole airport is a few draw calls.
export class Batch {
    constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
    add(geometry, color, matrix, uvScale) {
        const g = geometry.index ? geometry.toNonIndexed() : geometry;
        if (!g.attributes.normal) g.computeVertexNormals();
        const p = g.attributes.position, n = g.attributes.normal;
        const m = matrix || new THREE.Matrix4(), nm = new THREE.Matrix3().getNormalMatrix(m);
        const c = new THREE.Color(color), v = V(0, 0, 0);
        const flip = m.determinant() < 0;
        for (let i = 0; i < p.count; i++) {
            const k = flip ? floor(i / 3) * 3 + [0, 2, 1][i % 3] : i;
            v.fromBufferAttribute(p, k).applyMatrix4(m);
            this.pos.push(v.x, v.y, v.z);
            if (uvScale) this.uv.push(v.x / uvScale, v.z / uvScale);
            v.fromBufferAttribute(n, k).applyMatrix3(nm).normalize();
            this.nor.push(v.x, v.y, v.z);
            this.col.push(c.r, c.g, c.b);
        }
        return this;
    }
    box(w, h, d, x, y, z, color, ry, rx, rz) {
        return this.add(new THREE.BoxGeometry(w, h, d), color, place(x, y, z, ry, rx, rz));
    }
    cyl(r1, r2, h, x, y, z, color, seg, rx, rz) {
        return this.add(new THREE.CylinderGeometry(r1, r2, h, seg || 12), color, place(x, y, z, 0, rx, rz));
    }
    mesh(material) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
        if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
        const m = new THREE.Mesh(g, material);
        m.castShadow = m.receiveShadow = true;
        return m;
    }
}
export function place(x, y, z, ry, rx, rz, s) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    if (s) m.scale(typeof s === 'number' ? V(s, s, s) : s);
    return m.setPosition(x, y, z);
}

// Flat things on the ground: layers share y = 0 and are kept apart with polygon offset.
export class Paint {
    constructor(layer) { this.layer = layer; this.b = new Batch(); }
    quad(x, z, w, d, color, ry) {
        this.b.add(new THREE.PlaneGeometry(w, d), color, new THREE.Matrix4().multiplyMatrices(place(x, .012 * this.layer, z, ry), new THREE.Matrix4().makeRotationX(-PI / 2)), 12);
        return this;
    }
    ribbon(points, width, color, shift) {
        const n = points.length, idx = [], pos = [];
        for (let i = 0; i < n; i++) {
            const a = points[max(0, i - 1)], b = points[min(n - 1, i + 1)];
            const l = hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
            const o = shift || 0;
            pos.push(points[i].x + nx * (o + width / 2), 0, points[i].z + nz * (o + width / 2), points[i].x + nx * (o - width / 2), 0, points[i].z + nz * (o - width / 2));
            if (i < n - 1) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        const flat = g.toNonIndexed(), nor = new Float32Array(flat.attributes.position.count * 3);
        // make every triangle face up
        const p = flat.attributes.position;
        for (let i = 0; i < p.count; i += 3) {
            const ax = p.getX(i + 1) - p.getX(i), az = p.getZ(i + 1) - p.getZ(i), bx = p.getX(i + 2) - p.getX(i), bz = p.getZ(i + 2) - p.getZ(i);
            if (az * bx - ax * bz < 0) { const x = p.getX(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), 0, p.getZ(i + 2)); p.setXYZ(i + 2, x, 0, z); }
        }
        for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
        flat.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        this.b.add(flat, color, new THREE.Matrix4().makeTranslation(0, .012 * this.layer, 0), 12);
        return this;
    }
    mesh(material) {
        const m = material.clone();
        m.onBeforeCompile = material.onBeforeCompile; m.customProgramCacheKey = material.customProgramCacheKey;
        m.polygonOffset = true; m.polygonOffsetFactor = -this.layer; m.polygonOffsetUnits = -this.layer * 6;
        const o = this.b.mesh(m);
        o.castShadow = false; o.renderOrder = this.layer;
        return o;
    }
}

// A skin through cross-sections. Used for wings, tails and fins.
const FOIL = [[0, 0], [.04, .042], [.18, .072], [.4, .068], [.7, .038], [1, .002], [.7, -.014], [.4, -.028], [.18, -.034], [.04, -.024]];
export function loft(sections, axis) {
    const pos = [], idx = [], n = FOIL.length;
    for (const s of sections) for (const [u, t] of FOIL) {
        const h = t * s.c * (s.t || 1);
        pos.push(s.x - u * s.c, s.y + (axis === 'z' ? 0 : h), s.z + (axis === 'z' ? h : 0));
    }
    for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < n; j++) {
        const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n;
        if (axis === 'z') idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    const last = (sections.length - 1) * n;
    for (let j = 1; j < n - 1; j++) if (axis === 'z') idx.push(last, last + j, last + j + 1); else idx.push(last, last + j + 1, last + j);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}

// Corner points to a smooth line of closely spaced points.
export function rounded(points, radius, step) {
    const out = [];
    const put = (x, z) => out.push({ x, z });
    put(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i++) {
        const [px, pz] = points[i - 1], [x, z, own] = points[i], [nx, nz] = points[i + 1];
        const a = hypot(px - x, pz - z), b = hypot(nx - x, nz - z), r = min(own || radius, a * .48, b * .48);
        const ax = x + (px - x) / a * r, az = z + (pz - z) / a * r, bx = x + (nx - x) / b * r, bz = z + (nz - z) / b * r;
        for (let k = 0; k <= 20; k++) { const t = k / 20, q = 1 - t; put(q * q * ax + 2 * q * t * x + t * t * bx, q * q * az + 2 * q * t * z + t * t * bz); }
    }
    put(points[points.length - 1][0], points[points.length - 1][1]);
    const fine = [out[0]];
    for (let i = 1; i < out.length; i++) {
        const a = out[i - 1], b = out[i], l = hypot(b.x - a.x, b.z - a.z), n = max(1, Math.ceil(l / (step || 4)));
        for (let k = 1; k <= n; k++) fine.push({ x: lerp(a.x, b.x, k / n), z: lerp(a.z, b.z, k / n) });
    }
    let s = 0;
    fine[0].s = 0;
    for (let i = 1; i < fine.length; i++) { s += hypot(fine[i].x - fine[i - 1].x, fine[i].z - fine[i - 1].z); fine[i].s = s; }
    fine.length_ = s;
    return fine;
}
export function at(line, s) {
    let lo = 0, hi = line.length - 1;
    const d = clamp(s, 0, line.length_);
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line[m].s <= d) lo = m; else hi = m; }
    const a = line[lo], b = line[hi], t = (d - a.s) / (b.s - a.s || 1);
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), dx: b.x - a.x, dz: b.z - a.z };
}

export function canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    return c;
}
export function texture(w, h, draw, repeat) {
    const t = new THREE.CanvasTexture(canvas(w, h, draw));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
}
export function random(seed) {
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

