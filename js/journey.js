// ------------------------------------------------------------
// The career journey: one aircraft, five flights.
// Kocaeli - Eskişehir - Samsun - Singapore - Samsun. The airports
// change inside a cloud, where nothing but the aircraft is visible.
// The day passes with the career: it starts on a wet morning in
// Kocaeli and ends in the evening sun over the Black Sea.
//
// The airports and aircraft are built here from code. The skies,
// land maps and textures (photos/film) were computed beforehand.
// The texts live in index.html (.stop); this file only moves the
// aircraft, the camera and the scenery.
//
// Units are metres. x points east, north is -z, y is up.
// Local axes of an aircraft: nose +x, right wing +z.
// ------------------------------------------------------------
import * as THREE from './vendor/three.module.min.js';
import { Batch, Paint, place, loft, rounded, at, texture, canvas, random, V, rad, clamp, lerp, smooth, smoother, sin, cos, PI, atan2, hypot, min, max, abs, floor } from './film/shapes.js';
import { cinema } from './film/cinema.js';
import * as S from './film/surfaces.js';
import { airliner } from './film/aircraft.js';
import { service, lively, gulls, van, tractor, cart } from './film/apron.js';

const C = {
    yellow: 0xffcb05, red: 0xc8102e, white: 0xf6f7f5, black: 0x15171a, asphalt: 0x43474c, taxi: 0x5d6267, concrete: 0xb9bbb6,
    shoulder: 0x7d827b, wall: 0xe4e5e1, grey: 0x9aa0a4, dark: 0x2a2d31, steel: 0xc3c8cb, blue: 0x1f5fa8, teal: 0x0f8a7e, orange: 0xe2661a
};
// how much a machine is asked to do; the loop steps down when the picture gets slow
const LEVELS = [
    { name: 'high', samples: 4, ao: true, dof: true, bloom: 6, motion: true, fx: 1, mirror: .5, shadow: 4096, blades: 15000, dpr: 1.6 },
    { name: 'mid', samples: 4, ao: true, dof: false, bloom: 5, motion: true, fx: 1, mirror: .34, shadow: 2048, blades: 6000, dpr: 1.25 },
    { name: 'low', samples: 2, ao: false, dof: false, bloom: 4, motion: false, fx: .6, mirror: 0, shadow: 2048, blades: 0, dpr: 1 },
    { name: 'least', samples: 0, ao: false, dof: false, bloom: 3, motion: false, fx: 0, mirror: 0, shadow: 1024, blades: 0, dpr: .75 }
];
// light and film for each part of the day
const GRADE = {
    'kco-day': { ex: .98, sun: 1.25, lamps: .55, wet: .30, dens: .00009, fall: 420, rays: .20, warm: 1 },
    'esk-day': { ex: 1.02, sun: 1.2, lamps: .1, wet: 0, dens: .00006, fall: 1400, rays: .25, warm: .8 },
    'szf-day': { ex: 1.12, sun: 1.2, lamps: .1, wet: 0, dens: .00006, fall: 1400, rays: .3, warm: .8 },
    'sin-day': { ex: 1.35, sun: 1, lamps: 1, wet: .60, dens: .00010, fall: 700, rays: 0, warm: 1, key: { az: 288, el: 7, light: [1.7, .72, .48] } },
    'szf-gold': { ex: 1.0, sun: 1.25, lamps: .75, wet: .26, dens: .00015, fall: 520, rays: .6, warm: 1 },
    'kco-night': { ex: 1.12, sun: .72, lamps: 1, wet: .34, dens: .00014, fall: 500, rays: 0, warm: .6 },
    'esk-night': { ex: 1.12, sun: .72, lamps: 1, wet: 0, dens: .00008, fall: 900, rays: 0, warm: .6 },
    'szf-night': { ex: 1.12, sun: .72, lamps: 1, wet: .30, dens: .0001, fall: 700, rays: 0, warm: .6 },
    'sin-night': { ex: 1.12, sun: .72, lamps: 1, wet: .60, dens: .00012, fall: 700, rays: 0, warm: .8 }
};

// ============================================================ the journey
export async function start(root) {
    const host = root.querySelector('.journey-view');
    const list = [...root.querySelectorAll('.stop')];
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;         // the film does that
    host.prepend(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    const gpu = (() => { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
    const phone = matchMedia('(pointer: coarse)').matches && min(screen.width, screen.height) < 820;
    let level = phone ? 2 : /nvidia|geforce|rtx|gtx|radeon (rx|pro)|apple m\d|arc\(tm\)? a/i.test(gpu) ? 0 : /swiftshader|llvmpipe|software|basic render/i.test(gpu) ? 3 : 1;
    const forced = new URLSearchParams(location.search).get('film'); if (forced) level = clamp(+forced || 0, 0, 3);
    let q = LEVELS[level];
    const film = cinema(renderer);

    // ---------------------------------------------------------- pictures: the first airport now, the others while the first one is looked at
    const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
    const tex = {}, skies = {}, lands = {};
    const common = [['asphalt', 'asphalt'], ['asphaltN', 'asphalt-n'], ['concrete', 'concrete'], ['concreteN', 'concrete-n'], ['grass', 'grass'], ['grassN', 'grass-n'], ['wave', 'water-n'], ['trees', 'trees', { clamp: true }], ['treesN', 'trees-n', { clamp: true }]];
    const SITE = ['kco', 'esk', 'szf', 'sin'];
    const sky = name => skies[name] || (skies[name] = S.picture('sky-' + name, { flat: true }).then(t => { t.wrapT = THREE.ClampToEdgeWrapping; renderer.initTexture(t); skies[name].ready = t; return t; }));
    const map = name => lands[name] || (lands[name] = Promise.all([S.picture(name + '-land', { clamp: true, aniso: 16 }), S.picture(name + '-water', { clamp: true })]).then(([land, water]) => { renderer.initTexture(land); renderer.initTexture(water); lands[name].ready = { land, water }; return lands[name].ready; }));
    await Promise.all([...common.map(async ([k, n, o]) => { tex[k] = await S.picture(n, o); }), sky(isDark() ? 'kco-night' : 'kco-day'), map('kco'),
        ...['900 40px Overpass', '800 40px Overpass'].map(f => document.fonts.load(f, 'ESKİŞEHİR TC-KD 2026').catch(() => {}))]);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 1.5, 14000);
    camera.layers.enable(1);
    const rand = random(12);

    // ---------------------------------------------------------- light
    const dome = S.skyDome();
    scene.add(dome);
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    const sunDir = V(.5, .62, .72).normalize();
    sun.castShadow = true;
    sun.shadow.mapSize.set(q.shadow, q.shadow);
    Object.assign(sun.shadow.camera, { left: -135, right: 135, top: 135, bottom: -135, near: 10, far: 1100 });
    sun.shadow.bias = -.0005; sun.shadow.normalBias = .32;
    scene.add(sun, sun.target);
    const pmrem = new THREE.PMREMGenerator(renderer);

    // ---------------------------------------------------------- materials
    const matte = S.weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .02 }));
    const paint = S.weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .30, metalness: .12, side: THREE.DoubleSide }));
    paint.customProgramCacheKey = matte.customProgramCacheKey = () => 'weathered';
    const ground = S.tarmac('asphalt', tex), slabs = S.tarmac('concrete', tex), lineMat = S.paintLine();
    const glassSets = [], panes = [];
    const glass = (cols, rows, o) => { const m = S.rooms(cols, rows, o); panes.push(m); return m; };
    const glow = new THREE.CanvasTexture(canvas(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.12, 'rgba(255,255,255,.8)'); g.addColorStop(.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
    const spark = (color, size, power) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(color).multiplyScalar(power || 5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.scale.setScalar(size); return s; };
    const glowing = (color, power) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), toneMapped: false, transparent: true, fog: false });

    // Every airport is built in its own coordinates and its own group; one is shown at a time.
    let world, gear, lampsBig, lampsSmall, trees, site;
    const nights = [], sites = [], floods = [], woods = [];
    const cloudOf = (arr, size) => {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr.flatMap(p => [p[0], p[1], p[2]]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(arr.flatMap(p => [p[3].r, p[3].g, p[3].b]), 3));
        const m = new THREE.Points(g, new THREE.PointsMaterial({ size, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); m.renderOrder = 9; return m;
    };
    const openSite = () => { site = new THREE.Group(); world = new Batch(); gear = new Batch(); lampsBig = []; lampsSmall = []; trees = []; scene.add(site); sites.push(site); };
    const closeSite = () => {
        site.add(world.mesh(matte)); if (gear.pos.length) site.add(gear.mesh(paint)); const n = new THREE.Group(); n.add(cloudOf(lampsSmall, 2.4), cloudOf(lampsBig.filter(p => p[1] > 5), 9), cloudOf(lampsBig.filter(p => p[1] <= 5), 4)); site.add(n); nights.push(n);
        floods.push(lampsBig.filter(p => p[1] > 5)); if (trees.length) { const t = S.treeMesh(tex, trees); site.add(t); woods.push(t); }
    };
    const lamp = (x, y, z, color, big) => (big ? lampsBig : lampsSmall).push([x, y, z, new THREE.Color(color)]);

    // ---------------------------------------------------------- the route
    // A leg is a line on one airport's map, flown from the cloud it comes out of to the cloud it leaves in.
    const KCO = 0, ESK = 1, SZF = 2, SIN = 3;
    const near = (line, x, z, from) => { let best = 0, d = 1e9; for (const p of line) { if (p.s < (from || 0)) continue; const q = hypot(p.x - x, p.z - z); if (q < d) { d = q; best = p.s; } else if (d < 3) break; } return best; };
    const legs = [];
    const leg = (where, points, radius, step, more) => { const line = rounded(points, radius, step), last = legs[legs.length - 1], L = Object.assign({ where, line, base: last ? last.base + last.len : 0, len: line.length_ }, more ? more(line) : {}); legs.push(L); return L; };
    const climb = r => [[r, 0], [r + 330, 26], [r + 1000, 120], [r + 2300, 330], [r + 3900, 560]];
    const descent = t => [[0, 470], [t - 3300, 330], [t - 1500, 118], [t - 420, 22], [t - 130, 4.2], [t, 0]];
    const GATE = { x: 500, z: -371 }, STAND = { x: -1180, z: -371 }, OFF = 3900;
    const push = leg(KCO, [[GATE.x, GATE.z], [GATE.x, -268], [590, -258]], 62, 2, () => ({ reverse: true }));
    const out1 = leg(KCO, [[590, -258], [285, -258, 62], [180, -150, 62], [-420, -150, 62], [-420, 0, 62], [OFF, 0]], 60, 3, l => { const lineup = near(l, -338, 0); return { lineup, rotate: lineup + 930 }; });
    const through = l => { const touch = near(l, -640, 0), lineup = near(l, -878, 0, touch + 1500); return { touch, lineup, rotate: lineup + 930 }; };
    const AIRFIELD = [[180, 0, 62], [180, -150, 62], [-960, -150, 62], [-960, 0, 62], [OFF - 540, 0]];
    const out2 = leg(ESK, [[-5200, 0], ...AIRFIELD], 60, 3, through);
    const MERGE = { x: -4200, z: 0, r: 1500 };
    const arcAt = (deg, r) => ({ x: MERGE.x + (r || MERGE.r) * sin(rad(deg)), z: -(r || MERGE.r) * cos(rad(deg)) });
    const arc = [[-9400, -560]];
    for (let a = -58; a <= -18; a += 3) { const p = arcAt(a); arc.push([p.x, p.z]); }
    arc.push([-4150, -1490, 320], [MERGE.x + 60, 0, 460], ...AIRFIELD);
    const out3 = leg(SZF, arc, 60, 3, l => { const t = through(l), start = near(l, arcAt(-50).x, arcAt(-50).z), turn = near(l, MERGE.x, 0, start); return Object.assign(t, { arc: start, down: [[0, 640], [start - 900, 560], [start, 520], [turn - 1500, 455], [turn, 300], [t.touch - 1500, 118], [t.touch - 420, 22], [t.touch - 130, 4.2], [t.touch, 0]] }); });
    const out4 = leg(SIN, [[-5200, 0], ...AIRFIELD], 60, 3, through);
    const home = leg(SZF, [[-5200, 0], [180, 0, 62], [180, -150, 62], [STAND.x, -150, 62], [STAND.x, STAND.z]], 60, 3, l => ({ touch: near(l, -640, 0) }));
    for (const l of legs) { if (l.touch && !l.down) l.down = descent(l.touch); if (l.rotate) l.up = climb(l.rotate); }
    const END = home.base + home.len;
    const legOf = s => { let i = legs.length - 1; while (i && s < legs[i].base) i--; return legs[i]; };
    // a smooth line through the points [distance, height]
    const height = (P, d) => {
        const n = P.length;
        if (d <= P[0][0]) return P[0][1];
        if (d >= P[n - 1][0]) return P[n - 1][1];
        let i = 0; while (P[i + 1][0] < d) i++;
        const slope = k => (k <= 0 || k >= n - 1 ? 0 : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]));
        const h = P[i + 1][0] - P[i][0], t = (d - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
        return max(0, (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * slope(i) + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * slope(i + 1));
    };
    const altitude = (l, d) => (l.down && d <= l.touch ? height(l.down, d) : l.up && d >= l.rotate ? height(l.up, d) : 0);

    // ---------------------------------------------------------- landscapes: one map per airport, painted from above
    const landPlane = new THREE.PlaneGeometry(27000, 27000).rotateX(-PI / 2), grounds = [], lawns = [];
    const land = (name, o) => {
        const have = lands[name] && lands[name].ready, m = new THREE.Mesh(landPlane, S.landMaterial(name, { land: have ? have.land : S.blank, water: have ? have.water : S.blank, grass: tex.grass, grassN: tex.grassN, wave: tex.wave }, o));
        m.position.y = -.05; m.receiveShadow = true; m.layers.set(1); m.renderOrder = -2; m.frustumCulled = false; site.add(m);
        const here = site, u = m.material.userData.u, i = sites.length - 1; grounds[i] = m; lawns[i] = { colour: o.blades || 0x66812f, mesh: null };
        // the woods on the map get real trees near the airport
        map(name).then(t => {
            u.tLand.value = t.land; u.tWater.value = t.water;
            const [x0, z0, w, d] = S.MAPS[name], W = 1024, H = Math.round(W * d / w), px = canvas(W, H, c => { if (!t.land.flipY) { c.translate(0, H); c.scale(1, -1); } c.drawImage(t.land.image, 0, 0, W, H); }).getContext('2d').getImageData(0, 0, W, H).data, r = random(91 + i), out = [], kinds = name === 'sin' ? [0, 0, 3, 1] : name === 'esk' ? [1, 1, 0, 2] : [0, 0, 1, 2];
            for (let k = 0; k < 26000 && out.length < (level > 1 ? 900 : 3000); k++) { const a = r() * PI * 2, s = 330 + 2500 * Math.pow(r(), .8), x = 150 + cos(a) * s * 1.35, z = -140 + sin(a) * s; if (x > -1720 && x < 2150 && z > -560 && z < 430) continue; const I = floor((x - x0) / w * W), J = floor((z - z0) / d * H); if (I < 0 || J < 0 || I >= W || J >= H) continue; const o_ = (J * W + I) * 4, R = px[o_], G = px[o_ + 1], B = px[o_ + 2]; if (G > 92 || R > 78 || B > 66 || G < B) continue; out.push([x, z, 9 + r() * 9, kinds[floor(r() * 4)]]); }
            if (out.length) { const f = S.treeMesh(tex, out); f.castShadow = false; here.add(f); woods.push(f); }
        });
    };
    const houseGeo = (() => { const b = new Batch(); b.box(11, 6.4, 8, 0, 3.2, 0, 0xe9e4d8); b.add(new THREE.CylinderGeometry(.01, 6.4, 3.4, 4, 1).rotateY(PI / 4).scale(1.32, 1, .98), 0xa5553b, place(0, 8.1, 0)); for (const x of [-3.4, 0, 3.4]) for (const z of [-4.02, 4.02]) b.box(1.3, 1.6, .06, x, 3.8, z, 0x2a3338); b.box(.8, 1.7, .8, 2.6, 8.6, 1, 0xcfc8ba); return b.mesh(matte).geometry; })();
    const villages = (centres, n, spread) => {
        const homes = []; for (const [vx, vz] of centres) for (let i = 0; i < n; i++) homes.push([vx + (rand() + rand() - 1) * spread, vz + (rand() + rand() - 1) * spread * .75, floor(rand() * 4) * PI / 2 + vx * .001, .8 + rand() * .8]);
        const m = new THREE.InstancedMesh(houseGeo, matte, homes.length); homes.forEach(([x, z, r, k], i) => m.setMatrixAt(i, place(x, 0, z, r, 0, 0, V(k, k * (.8 + rand() * .7), k)))); m.frustumCulled = false; site.add(m);
        for (const [x, z] of homes) if (rand() < .5) lampsSmall.push([x + 6, 3.4, z + 5, new THREE.Color(0xffb45e)]);
    };
    // single trees around an airfield, but not on its aprons
    const around = (n, x0, x1, blocked, kinds) => { for (let i = 0; i < n; i++) { const x = x0 + rand() * (x1 - x0), north = rand() < .68, z = north ? -470 - rand() * 160 : 240 + rand() * 330; if (north && blocked.some(b => x > b[0] && x < b[1] && z > b[2])) continue; trees.push([x, z, 8 + rand() * 8, kinds[floor(rand() * kinds.length)]]); } };

    // ---------------------------------------------------------- pavement and paint
    const paintMesh = (p, m) => { const o = p.mesh(m); o.layers.set(1); if (m === ground || m === slabs) o.layers.enable(3); (site || scene).add(o); return o; };
    const flat = (tex, w, d, x, z, ry) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: .86, roughness: .7, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -40 }));
        m.rotation.set(-PI / 2, 0, ry || 0, 'YXZ'); m.rotation.y = 0; m.position.set(x, .16, z); m.receiveShadow = true; m.renderOrder = 6; m.layers.set(1); site.add(m);
        return m;
    };
    const words = (text, color, size, w, h) => texture(w || 512, h || 256, (c, W, H) => { c.fillStyle = color; c.font = `900 ${size}px Overpass, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + size * .06); });
    // everything flat on one airport: x0, x1 = ends of the runway; line = the taxi route
    function field(x0, x1, number, line, aprons, links) {
        const shoulder = new Paint(1), pave = new Paint(2), runway = new Paint(3), apron = new Paint(3), mark = new Paint(4), top = new Paint(5);
        const mid = (x0 + x1) / 2, len = x1 - x0;
        for (const l of [line, ...links]) { shoulder.ribbon(l, 38, C.shoulder); pave.ribbon(l, 25, C.taxi); mark.ribbon(l, 1, 0x2b2d30); top.ribbon(l, .5, C.yellow); }
        shoulder.quad(mid, 0, len + 40, 62, C.shoulder); runway.quad(mid, 0, len, 46, C.asphalt);
        for (const [x, z, w, d] of aprons) apron.quad(x, z, w, d, C.concrete);
        for (const o of [-12, 12]) mark.ribbon(line.filter(p => p.z < -36 && p.z > -300), .35, C.yellow, o);
        for (const z of [-21.5, 21.5]) mark.quad(mid, z, len - 10, .9, C.white);
        for (let x = x0 + 330; x < x1 - 60; x += 60) mark.quad(x, 0, 32, .9, C.white);
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) mark.quad(x0 + 158, s * (3.4 + i * 3.1), 32, 1.9, C.white);
        for (const s of [-1, 1]) { mark.quad(x0 + 470, s * 8.6, 46, 5, C.white); for (const x of [x0 + 330, x0 + 600]) for (let i = 0; i < 3; i++) mark.quad(x, s * (6 + i * 3), 24, 1.6, C.white); }
        flat(words(number, '#f6f7f5', number.length > 2 ? 210 : 250), 40, 20, x0 + 214, 0, -PI / 2);
        paintMesh(shoulder, ground); paintMesh(pave, ground); paintMesh(runway, ground); paintMesh(apron, slabs);
        return { mark, top, done() { paintMesh(mark, lineMat); paintMesh(top, lineMat); } };
    }
    // lights: runway edges and centre, threshold, taxiway centre and edges
    function lights(x0, x1, line) {
        for (let x = x0; x < x1; x += 55) for (const z of [-24.5, 24.5]) lamp(x, .5, z, x > x1 - 260 ? 0xffb04a : 0xfff1cf, true);
        for (let x = x0 + 150; x < x1; x += 30) lamp(x, .1, 0, 0xfff1cf);
        for (let z = -20; z <= 20; z += 3.4) { lamp(x0 + 136, .4, z, 0x46e88e); lamp(x1, .4, z, 0xff4a3d); }
        let next = 0;
        line.forEach((p, i) => { if (p.s < next || i > line.length - 2 || p.z > -4) return; next = p.s + 15; lamp(p.x, .15, p.z, 0x3df29a); const q = line[i + 1], l = hypot(q.x - p.x, q.z - p.z) || 1; if (p.z > -200) for (const o of [-15, 15]) lamp(p.x - (q.z - p.z) / l * o, .4, p.z + (q.x - p.x) / l * o, 0x4a7dff); });
    }

    // ---------------------------------------------------------- terminal
    const TZ = -404, NORTH = PI / 2, SOUTH = -PI / 2, WEST = PI;
    const sign3 = (text, x, y, z, h, color, ry) => {
        const cw = 2048, ch = 200, t = words(text, '#ffffff', 170, cw, ch);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(h * cw / ch, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
        m.position.set(x, y, z); m.rotation.y = ry || 0;
        m.material.userData.word = true;
        glassSets.push(m.material);
        site.add(m);
        return m;
    };
    // gates, bridges and parked traffic
        const parked = (x, z, heading, tail) => { const a = airliner(tail); a.position.set(x, 0, z); a.rotation.y = heading; site.add(a); return a; };
    const bridge = x => {
        world.box(3.4, 3.3, 9, x - 17, 5.4, TZ + 4, 0xdadcd9);
        world.cyl(2.7, 2.7, 3.9, x - 17, 5.4, TZ + 9, 0xc9cdce, 16);
        const len = 15.4, a = -.72;
        world.box(len, 3, 2.9, x - 17 + 6.1, 5.3, TZ + 14.6, 0xe9ebe8, a);
        world.box(len * .8, .8, 2.94, x - 17 + 6.1, 5.7, TZ + 14.6, 0x30505f, a);
        world.box(3.6, 3.7, 3.6, x - 5.2, 5.2, TZ + 20.3, 0xffcb05, a);
        world.cyl(.45, .45, 3.8, x - 9.2, 1.9, TZ + 17, 0x7d8387);
        world.box(3, .9, 1.4, x - 9.2, .5, TZ + 17, 0x33373b, a);
        lamp(x - 17, 9, TZ + 9, 0xffd9a0, true);
    };
    function terminal(T0, T1, name, stands, own, tails, tint, paintOn) {
    const mid = (T0 + T1) / 2, wall = glass(Math.round((T1 - T0) / 3.9), 3, { kind: 'hall', size: [T1 - T0, 15] });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(T1 - T0, 15), wall);
    front.position.set((T0 + T1) / 2, 9.5, TZ); front.receiveShadow = true;
    site.add(front);
    world.box(T1 - T0, 17, 58, (T0 + T1) / 2, 8.5, TZ - 29.2, C.wall);
    world.box(T1 - T0 + 1, 2.2, 1.2, (T0 + T1) / 2, 1.1, TZ + .3, 0x8f959a);
    // the roof: a long wave
    const wave = new THREE.Shape();
    const W0 = -14, W1 = 70;
    const roofY = u => 18.4 + 5.2 * sin(PI * clamp((u + 14) / 84, 0, 1)) + 1.6 * cos((u + 14) / 84 * PI * 2) - 1.6;
    wave.moveTo(W0, roofY(W0));
    for (let u = W0; u <= W1; u += 3) wave.lineTo(u, roofY(u));
    for (let u = W1; u >= W0; u -= 3) wave.lineTo(u, roofY(u) - 1.1);
    const roof = new THREE.ExtrudeGeometry(wave, { depth: T1 - T0 + 16, bevelEnabled: false });
    world.add(roof, tint, new THREE.Matrix4().multiplyMatrices(place(T0 - 8, 0, TZ, PI / 2), new THREE.Matrix4()));
    for (let x = T0 + 8; x < T1; x += 31) world.box(.8, 19, .8, x, 9.5, TZ + 9, 0xdfe2e1, 0, -.12);
    sign3(name, mid, 26.6, TZ + 13.4, 5.6, '#15171a');
    world.box(63, .5, .5, mid, 23.9, TZ + 13.2, 0x8f959a);

    for (const x of stands) {
        bridge(x);
        if (x !== own) parked(x, -371, NORTH, tails[stands.indexOf(x) % tails.length]); service(gear, x, -371, stands.indexOf(x) + 1, x === own);
        paintOn.mark.ribbon([{ x, z: -384 }, { x, z: -290 }], .5, C.yellow); paintOn.mark.quad(x, -386, 7, .7, C.yellow);
    }
    for (let x = T0 + 28; x < T1; x += 64) lamp(x + 32, 15, TZ + 10, 0xffe0ac, true);
    }

    // ---------------------------------------------------------- hangars
    const hangar = (x, w, h, d, z) => {
        const half = new THREE.Shape(), hole = new THREE.Path();
        half.moveTo(-w / 2, 0); half.lineTo(-w / 2, h * .55); half.quadraticCurveTo(-w / 2, h, 0, h); half.quadraticCurveTo(w / 2, h, w / 2, h * .55); half.lineTo(w / 2, 0); half.lineTo(-w / 2, 0);
        const a = w / 2 - 3, t = h * .74;
        hole.moveTo(-a, 0); hole.lineTo(-a, t); hole.lineTo(a, t); hole.lineTo(a, 0); hole.lineTo(-a, 0);
        const face = half.clone(); face.holes.push(hole);
        world.add(new THREE.ExtrudeGeometry(face, { depth: 1.2, bevelEnabled: false, curveSegments: 18 }), 0xe7e9e6, place(x, 0, z - 1.2));
        const shell = new THREE.Shape(); half.getPoints(18).forEach((p, i) => (i ? shell.lineTo(p.x, p.y) : shell.moveTo(p.x, p.y)));
        const inner = half.getPoints(18).map(p => new THREE.Vector2(p.x * .985, p.y * .985)).reverse();
        shell.holes.push(new THREE.Path(inner));
        world.add(new THREE.ExtrudeGeometry(shell, { depth: d, bevelEnabled: false }), 0xb9c4c9, place(x, 0, z - d));
        world.add(new THREE.PlaneGeometry(w, h), 0x4a5258, place(x, h * .4, z - d + .6));
        world.box(w - 1, .1, d, x, .06, z - d / 2, 0xa7aaa6);
        for (const s of [-1, 1]) world.box(a * .16, t, .5, x + s * (a * .92), t / 2, z + .3, 0xd3d8d8);
        world.box(a * 2, .7, .7, x, t + .3, z + .3, C.yellow);
        for (let i = -1; i <= 1; i++) lamp(x + i * w * .28, h * .7, z - 12, 0xffdba6, true);
    };
    // a small delta-winged jet for the fighter hangar
    const fighter = (fx, fz) => {
        const g = 0x8d969c, put = (geo, c, m) => world.add(geo, c, new THREE.Matrix4().multiplyMatrices(place(fx, 2.4, fz, SOUTH), m || new THREE.Matrix4()));
        const body = new THREE.LatheGeometry([[0, -7.4], [.75, -7.1], [.82, -3], [.86, 1], [.62, 4.4], [.28, 7], [0, 8.4]].map(p => new THREE.Vector2(p[0], p[1])), 16);
        const wing = loft([{ x: 2.4, y: 0, z: .6, c: 6.6, t: .45 }, { x: -2.4, y: 0, z: 4.9, c: 1.4, t: .5 }]), tail = loft([{ x: -4.7, y: 0, z: .6, c: 2.7, t: .5 }, { x: -6.6, y: 0, z: 2.8, c: 1.1, t: .5 }]);
        const fin = loft([{ x: -3.1, y: .5, z: 0, c: 4, t: .5 }, { x: -6.3, y: 4, z: 0, c: 1.5, t: .5 }], 'z'), mir = new THREE.Matrix4().makeScale(1, 1, -1);
        put(body, g, place(0, 0, 0, 0, 0, -PI / 2)); put(wing, 0x7f888e); put(wing, 0x7f888e, mir); put(tail, 0x7f888e); put(tail, 0x7f888e, mir); put(fin, g);
        put(new THREE.SphereGeometry(1, 14, 10), 0x1c2a36, place(3.4, .72, 0, 0, 0, 0, V(1.9, .62, .5))); put(new THREE.BoxGeometry(4, .9, 1.1), g, place(1.4, -.8, 0));
        for (const [x, z] of [[2.6, 0], [-1.6, 1.1], [-1.6, -1.1]]) { put(new THREE.CylinderGeometry(.07, .07, 1.6, 6), 0xb0b6ba, place(x, -1.3, z)); put(new THREE.CylinderGeometry(.34, .34, .2, 12), 0x1a1c1e, place(x, -2.05, z, 0, PI / 2)); }
    };

    // ---------------------------------------------------------- control tower
    const cab = glass(28, 1, { size: [48, 5.4] });
    const tower = (x, z) => {
        world.box(46, 9, 20, x + 16, 4.5, z - 8, C.wall); world.box(46.6, 1, 20.6, x + 16, 9.2, z - 8, 0x8f959a);
        world.add(new THREE.LatheGeometry([[5.6, 0], [4.2, 12], [3.7, 30], [4.4, 38], [7.2, 42], [7.2, 43]].map(p => new THREE.Vector2(p[0], p[1])), 30), 0xf0f1ee, place(x, 0, z));
        for (let i = 0; i < 6; i++) world.box(1.1, 26, .3, x + cos(i * PI / 3) * 4.05, 20, z + sin(i * PI / 3) * 4.05, 0xc5cacc, -i * PI / 3 + PI / 2);
        world.cyl(8.6, 8.6, .5, x, 43.2, z, 0x8f959a, 30);
        const g = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 6.6, 5.4, 28, 1, true), cab); g.position.set(x, 46.2, z); site.add(g);
        world.cyl(8.9, 8.9, .9, x, 49.3, z, 0xf0f1ee, 30); world.cyl(3, 4, 2, x, 50.7, z, C.red, 20); world.cyl(.12, .2, 11, x, 57, z, 0xd7dbdc, 8); world.cyl(.08, .1, 6, x + 2, 54, z, 0xd7dbdc, 6);
        for (let i = 0; i < 28; i += 4) world.box(.1, 1.1, .1, x + cos(i) * 8.3, 44, z + sin(i) * 8.3, 0x8f959a);
        lamp(x, 63, z, 0xff4a3d, true); lamp(x, 46.4, z + 7, 0xffd9a0, true);
    };

    // ---------------------------------------------------------- radar
    const radar = new THREE.Group();
    const radarAt = (x, z) => {
        const b = new Batch();
        for (const [a, c] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) world.box(.6, 17, .6, x + a * 3.1, 8.5, z + c * 3.1, 0xd94a2b);
        for (let y = 3; y < 17; y += 4.4) for (const s of [-1, 1]) { world.box(6.4, .35, .35, x, y, z + s * 3.1, 0xf0f1ee); world.box(.35, .35, 6.4, x + s * 3.1, y, z, 0xf0f1ee); world.box(7.6, .25, .25, x, y + 2, z + s * 3.1, 0xd94a2b, 0, 0, .6); }
        world.box(9, .6, 9, x, 17.2, z, 0x8f959a); world.cyl(1.2, 1.6, 2, x, 18.4, z, 0xf0f1ee, 16);
        for (let i = -9; i <= 9; i++) { const u = i / 9; b.box(.78, 5 - u * u * 1.6, .18, u * 8, 1.6, -u * u * 2.4, 0xe2612c, -u * .6); }
        b.box(16, .3, .3, 0, 1.6, -.4, 0xf0f1ee); b.box(.4, .4, 5, 0, -.4, 2.4, 0xf0f1ee, 0, -.2); b.box(1, .8, .8, 0, .2, 4.6, 0xf0f1ee); b.box(12, .5, .5, 0, 5, .3, 0xf0f1ee);
        radar.add(b.mesh(matte)); radar.position.set(x, 20.4, z); site.add(radar);
        world.box(12, 4.4, 7, x + 13, 2.2, z - 3, C.wall); world.box(12.4, .5, 7.4, x + 13, 4.6, z - 3, C.red);
        lamp(x, 26.6, z, 0xff4a3d, true);
    };

    // ---------------------------------------------------------- a campus building
    const campus = (x, z, name, brick, flag) => {
        const g1 = glass(16, 3, { size: [56, 11] }), g2 = glass(8, 4, { size: [22, 15] });
        world.box(78, 14, 24, x, 7, z, 0xf3f3ef); world.box(30, 20, 26, x - 38, 10, z + 2, brick || 0xc8573a); world.box(80, 1, 26, x, 14.4, z, 0x8f959a);
        const a = new THREE.Mesh(new THREE.PlaneGeometry(56, 11), g1); a.position.set(x + 8, 6.6, z + 12.1); const b = new THREE.Mesh(new THREE.PlaneGeometry(22, 15), g2); b.position.set(x - 38, 9, z + 15.1); site.add(a, b);
        world.box(20, .8, 9, x + 6, 5, z + 16, 0xffcb05); for (const s of [-1, 1]) world.cyl(.25, .25, 5, x + 6 + s * 9, 2.5, z + 19.6, 0x8f959a, 8);
        sign3(name, x + 9, 17.2, z + 12.2, 4.4, '#15171a');
        for (const s of [0, 1]) world.cyl(.12, .12, 13, x + 48 + s * 5, 6.5, z + 14, 0xd7dbdc, 8);
        world.box(4.4, 2.9, .1, x + 50.4, 11.2, z + 14, C.red); world.box(4.4, 2.9, .1, x + 55.4, 11.2, z + 14, flag || 0x1f5fa8);
    };

    // ---------------------------------------------------------- the tropics
    const palm = (px, pz, h) => { trees.push([px, pz, h * 1.55, 3]); };
    const drums = (x, z) => {
        [[0, 0, 8.4, 9], [15, 7, 7, 7], [-14, 5, 7.4, 8], [7, -13, 7.6, 10]].forEach(([dx, dz, r, n]) => { for (let i = 0; i < n; i++) { const q = r * (.7 + .42 * i / n); world.cyl(q, q * .95, 2.2, x + dx, 1.4 + i * 2.75, z + dz, 0xd7c3a5, 24); world.cyl(q * .86, q * .86, .6, x + dx, 2.75 + i * 2.75, z + dz, 0x32505e, 24); } });
        [[-24, 26, 10], [-15, 32, 8], [22, 30, 11], [14, 36, 8], [32, 20, 9], [-34, 12, 9]].forEach(([a, b, h]) => palm(x + a, z + b, h));
    };

    // ---------------------------------------------------------- ships and a skyline
    const ship = (x, z, ry, len, color) => {
        const m = place(x, 0, z, ry), put = (g, c, mm) => world.add(g, c, new THREE.Matrix4().multiplyMatrices(m, mm)), h = len * .085;
        const deck = new THREE.Shape(); deck.moveTo(-len / 2, -len * .075); deck.lineTo(len * .36, -len * .075); deck.quadraticCurveTo(len * .47, -len * .05, len / 2, 0); deck.quadraticCurveTo(len * .47, len * .05, len * .36, len * .075); deck.lineTo(-len / 2, len * .075); deck.lineTo(-len / 2, -len * .075);
        put(new THREE.ExtrudeGeometry(deck, { depth: h, bevelEnabled: false }), color, place(0, 0, 0, 0, -PI / 2)); put(new THREE.BoxGeometry(len * .09, h * 2.6, len * .13), 0xf0f1ee, place(-len * .4, h * 2.2, 0));
        const box = [0xc8573a, 0x1f5fa8, 0xe2a03a, 0x0f8a7e, 0x8d969c, 0xb23a48]; for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) put(new THREE.BoxGeometry(len * .068, h * (.7 + rand() * .9), len * .062), box[floor(rand() * 6)], place(-len * .29 + i * len * .072, h * 1.5, (k - .5) * len * .066));
        lamp(x - cos(ry) * len * .4, h * 3.8, z + sin(ry) * len * .4, 0xffe0ac, true); lamp(x + cos(ry) * len * .45, h * 1.4, z - sin(ry) * len * .45, 0xfff1cf);
    };
    const skyline = (x, z, n, w, d) => {
        const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
        [glass(9, 34, { kind: 'city' }), glass(7, 28, { kind: 'city' }), glass(12, 46, { kind: 'city' })].forEach(g => { const m = new THREE.InstancedMesh(unit, g, n); for (let i = 0; i < n; i++) { const u = (rand() + rand() + rand()) / 3; m.setMatrixAt(i, place(x + (u - .5) * w * 1.7, 0, z + (rand() - .5) * d, (rand() - .5) * .5, 0, 0, V(34 + rand() * 34, 50 + rand() * 90 + 190 * Math.pow(max(0, 1 - abs(u - .5) * 3.4), 1.4) * (.5 + rand() * .7), 34 + rand() * 30))); } m.frustumCulled = false; site.add(m); });
    };

    // ========================================================== Kocaeli: green hills, a lake beside the runway
    openSite();
    land('kco', { chop: .55, lush: 1 });
    const taxi1 = out1.line.filter(p => p.s < out1.lineup - 6);
    const f1 = field(-460, 1560, '09', taxi1, [[520, -322, 800, 168], [274, -318, 172, 66]], [[{ x: 712, z: -150 }, { x: 180, z: -150 }], [{ x: 700, z: -162 }, { x: 700, z: 0 }], [{ x: 180, z: -150 }, { x: 110, z: -150 }]]);
    f1.mark.ribbon(push.line, 1, 0x2b2d30); f1.top.ribbon(push.line, .5, C.yellow);
    const holdLine = (paint, x) => { for (const [k, dash] of [[0, 0], [1, 0], [2, 1], [3, 1]]) { if (!dash) paint.quad(x, -52 + k * .9, 25, .34, C.yellow); else for (let q = x - 11.5; q < x + 12; q += 2) paint.quad(q, -52 + k * .9, 1.1, .34, C.yellow); } };
    holdLine(f1.top, -420);
    lights(-460, 1560, taxi1);
    terminal(392, 888, 'KOCAELİ', [436, 500, 564, 628, 756, 820], 500, [C.blue, C.red, C.teal, C.orange, C.black, C.blue], 0xdadedd, f1);
    hangar(232, 60, 22, 52, -352); hangar(306, 66, 24, 56, -352);
    parked(306, -372, SOUTH, 0x5b3b8c); fighter(232, -366);
    campus(-70, -262, 'KOCAELİ UNIVERSITY', 0x3d8f63, 0x3d8f63);
    f1.done();
    villages([[2300, -700], [2700, 560], [1900, -1100], [3300, -500], [4200, 520], [-1500, -700], [-1900, 900], [5200, -400]], 26, 420);
    around(120, -900, 2300, [[350, 920, -560], [170, 350, -470], [-130, 30, -330]], [0, 0, 1, 2]);
    closeSite();

    // ========================================================== Eskişehir: open steppe
    openSite();
    land('esk', { blades: 0x8f8646 });
    const taxi2 = out2.line.filter(p => p.s > out2.touch + 700 && p.s < out2.lineup - 6);
    const f2 = field(-1030, 1560, '09', taxi2, [[-560, -322, 420, 168], [-560, -205, 60, 100]], [[{ x: 420, z: -150 }, { x: 180, z: -150 }]]);
    holdLine(f2.top, -960);
    lights(-1030, 1560, taxi2);
    terminal(-740, -390, 'ESKİŞEHİR', [-704, -640, -576, -512, -448], 0, [C.red, C.blue, C.orange, C.teal, C.blue], 0xe3dccb, f2);
    campus(118, -262, 'ANADOLU UNIVERSITY', 0xb8752f, 0xe2a03a); tower(-22, -246); radarAt(-134, -226);
    const sock = new THREE.Group();
    (() => { const b = new Batch(); for (let i = 0; i < 5; i++) b.cyl(1.05 - i * .15, .9 - i * .15, 1.7, i * 1.7 + .8, 0, 0, i % 2 ? C.white : C.orange, 14, 0, PI / 2); sock.add(b.mesh(paint)); sock.position.set(-872, 9.2, -72); world.cyl(.16, .2, 9.4, -872.6, 4.7, -72, C.white, 8); site.add(sock); })();
    f2.done();
    villages([[-2600, 500], [-3600, -620], [2200, -800], [2700, 700], [4300, -420], [-1900, -900]], 24, 400);
    around(110, -1700, 1900, [[-760, -370, -560], [50, 200, -330], [-60, 30, -300], [-150, -110, -300]], [1, 1, 2]);
    closeSite();

    // ========================================================== Samsun: the coast of the Black Sea
    openSite();
    land('szf', {});
    const taxi3 = home.line.filter(p => p.s > home.touch + 700);
    const f3 = field(-1030, 1560, '13', taxi3, [[-1270, -322, 420, 168], [-640, -230, 170, 136], [-768, -208, 76, 92], [-515, -222, 96, 84], [-1022, -240, 96, 150]], [[{ x: 420, z: -150 }, { x: 180, z: -150 }], out3.line.filter(p => p.s > out3.touch + 1500 && p.s < out3.lineup - 6 && p.x < -870)]);
    holdLine(f3.top, -960);
    lights(-1030, 1560, taxi3);
    terminal(-1470, -1100, 'SAMSUN', [-1436, -1372, -1308, -1244, -1180, -1116], -1180, [C.red, C.blue, C.orange, C.teal, C.blue, 0x5b3b8c], 0xc9dbe2, f3);
    campus(-392, -262, 'SAMSUN UNIVERSITY');
    hangar(-1022, 70, 25, 58, -304); parked(-1022, -330, SOUTH, C.teal);
    villages([[-7400, 620], [-5750, -560], [-5300, 1200], [-3600, 760], [-3700, -620], [-1800, 1100], [-2900, -420], [2300, 500], [3000, -300], [3900, 700], [1900, -350]], 24, 380);
    for (const [x, z, r, l, c] of [[-1500, -1500, .3, 150, 0x23466b], [600, -1900, 2.9, 190, 0x8c2f2f], [2600, -1500, .1, 130, 0x2a2d31], [-300, -2700, .6, 170, 0x23466b]]) ship(x, z, r, l, c);
    around(150, -1750, 1700, [[-1480, -1090, -560], [-1075, -970, -400], [-810, -560, -340], [-560, -470, -300], [-440, -340, -320]], [0, 0, 2, 1]);

    // ---------------------------------------------------------- vertiport
    const taxis = [];
    (() => {
        const pad = texture(512, 512, c => { c.fillStyle = '#2f5f9e'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill(); c.lineWidth = 16; c.strokeStyle = '#f6f7f5'; c.beginPath(); c.arc(256, 256, 214, 0, 7); c.stroke(); c.fillStyle = '#f6f7f5'; c.font = '900 270px Overpass, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('V', 256, 276); });
        const hullB = new Batch();
        hullB.add(new THREE.SphereGeometry(1, 20, 14), 0xf6f7f5, place(0, 0, 0, 0, 0, 0, V(3.3, 1.25, 1.35))).add(new THREE.SphereGeometry(1, 18, 12), 0x17242f, place(1.35, .32, 0, 0, 0, 0, V(1.75, .95, 1.18)));
        hullB.box(4.4, .28, .3, -4, .35, 0, 0xf6f7f5); hullB.box(1, 1.7, .16, -6, 1, 0, C.yellow, 0, 0, .4); hullB.box(1.5, .2, 12.4, .4, 1.25, 0, 0xf6f7f5); hullB.box(4, .1, .14, .2, -1.6, 1.1, 0x5a5f63).box(4, .1, .14, .2, -1.6, -1.1, 0x5a5f63);
        for (const s of [-1, 1]) for (const k of [2.9, 5.9]) hullB.box(4.2, .22, .26, .4, 1.38, s * k, C.yellow);
        const geo = hullB.mesh(paint).geometry, disc = new THREE.MeshBasicMaterial({ color: 0x1c2126, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide }), discGeo = new THREE.CircleGeometry(1.35, 24).rotateX(-PI / 2);
        [[-546, -226, 0, .4], [-514, -238, 9, 2.9], [-484, -222, 22, -2.6]].forEach(([x, z, y, ry]) => {
            const m = new THREE.Mesh(new THREE.CircleGeometry(13, 48), new THREE.MeshStandardMaterial({ map: pad, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40 }));
            m.rotation.x = -PI / 2; m.position.set(x, .08, z); m.receiveShadow = true; m.renderOrder = 6; site.add(m);
            for (let i = 0; i < 12; i++) lamp(x + cos(i * PI / 6) * 13.4, .4, z + sin(i * PI / 6) * 13.4, 0x4cc9ff);
            const g = new THREE.Group(), h = new THREE.Mesh(geo, paint); h.castShadow = true; g.add(h);
            for (const s of [-1, 1]) for (const k of [2.9, 5.9]) for (const f of [2.4, -1.7]) { const d = new THREE.Mesh(discGeo, disc); d.position.set(f, 1.62, s * k); g.add(d); }
            g.position.set(x, y + 1.7, z); g.rotation.y = ry; g.userData = { y: y + 1.7, x, z, ry }; site.add(g); taxis.push(g);
        });
        world.box(20, 5, 9, -514, 2.5, -262, C.wall); world.box(20.6, .7, 9.6, -514, 5.2, -262, C.blue);
    })();

    // ---------------------------------------------------------- AGO: planned taxi routes, drawn in light
    const flow = texture(256, 32, (c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(61,242,154,.18)'); g.addColorStop(.75, 'rgba(61,242,154,.95)'); g.addColorStop(.8, '#fff'); g.addColorStop(.84, 'rgba(61,242,154,.18)'); g.addColorStop(1, 'rgba(61,242,154,.18)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, [1, 1]);
    const flowMat = new THREE.MeshBasicMaterial({ map: flow, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -60, toneMapped: false });
    const strip = (pts, width, y) => {
        const pos = [], uv = [], idx = [];
        pts.forEach((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * width / 2, nz = (b.x - a.x) / l * width / 2; pos.push(p.x + nx, y, p.z + nz, p.x - nx, y, p.z - nz); uv.push(p.s / 42, 0, p.s / 42, 1); if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        const m = new THREE.Mesh(g, flowMat); m.renderOrder = 8; return m;
    };
    const plans = new THREE.Group();
    [[-590, C.teal], [-626, C.orange], [-662, C.blue], [-698, C.red]].forEach(([x, tail], i) => {
        parked(x, -262, SOUTH, tail);
        plans.add(strip(rounded([[x, -240], [x, -176 - i * 0], [x - 40, -150 + (i - 1.5) * 3.4], [-1180 + (i - 1.5) * 3.4, -150 + (i - 1.5) * 3.4], [-1180 + (i - 1.5) * 3.4, -300]], 26, 3), 1.5, .16));
        for (const q of [0, 1]) world.box(.3, 11, .3, x + 17, 5.5, -286 - q, 0x8f959a);
        lamp(x + 17, 11.5, -285, 0xffe3b5, true);
    });
    site.add(plans);

    // ---------------------------------------------------------- drones over a parked aircraft
    const drones = [], beams = [];
    parked(-766, -208, WEST, C.blue);
    (() => {
        const b = new Batch();
        b.box(1.5, .38, .9, 0, 0, 0, 0x23272b); b.box(3.2, .12, .16, 0, .1, 0, 0x5a5f63, PI / 4).box(3.2, .12, .16, 0, .1, 0, 0x5a5f63, -PI / 4); b.cyl(.24, .24, .3, .4, -.32, 0, C.red, 10);
        const geo = b.mesh(matte).geometry, disc = new THREE.MeshBasicMaterial({ color: 0x15171a, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }), dg = new THREE.CircleGeometry(.72, 16).rotateX(-PI / 2);
        for (let i = 0; i < 8; i++) {
            const g = new THREE.Group(), m = new THREE.Mesh(geo, matte); m.castShadow = true; g.add(m);
            for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = new THREE.Mesh(dg, disc); d.position.set(a * 1.13, .28, c * 1.13); g.add(d); }
            g.scale.setScalar(1.35);
            const s = spark(i % 2 ? 0xff5040 : 0x46e88e, 1.6); s.position.y = -.3; g.add(s);
            const beam = new THREE.Mesh(new THREE.ConeGeometry(3.4, 8.4, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, toneMapped: false }));
            site.add(g, beam); drones.push(g); beams.push(beam);
        }
    })();
    // the scan line that travels along the hull
    const scan = new THREE.Mesh(new THREE.TorusGeometry(2.16, .07, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff3b2f, toneMapped: false }));
    scan.rotation.y = PI / 2; site.add(scan);

    f3.done(); closeSite();

    // ========================================================== Singapore: an island in a busy strait
    openSite();
    land('sin', { deep: 0x0a4152, shoal: 0x3fa59b, chop: .8, blades: 0x4d7d33 });
    const taxi4 = out4.line.filter(p => p.s > out4.touch + 700 && p.s < out4.lineup - 6);
    const f4 = field(-1030, 1560, '02L', taxi4, [[-470, -322, 560, 168], [70, -230, 230, 136]], [[{ x: 420, z: -150 }, { x: 180, z: -150 }]]);
    holdLine(f4.top, -960);
    lights(-1030, 1560, taxi4);
    terminal(-720, -260, 'SINGAPORE', [-684, -620, -556, -492, -428, -364, -300], 0, [C.red, 0x5b3b8c, C.blue, C.orange, C.teal, C.red, C.blue], 0xe8ebe9, f4);
    drums(65, -262); drums(-6, -276); sign3('NTU SINGAPORE', 44, 20.4, -200, 5, '#15171a'); world.box(54, .6, .8, 44, 17.6, -200.4, 0x8f959a); for (const q of [-26, 26]) world.box(.9, 17.6, .9, 44 + q, 8.8, -200.4, 0x8f959a);
    f4.done();
    skyline(-340, -2050, 26, 1700, 420);
    for (let i = 0; i < 90; i++) { const x = -1500 + rand() * 3300, north = rand() < .6, z = north ? -470 - rand() * 80 : 90 + rand() * 180; if (north && x > -760 && x < -240) continue; palm(x, z, 8 + rand() * 6); }
    for (const x of [-140, -118, -92, 160, 178, -840, -866]) palm(x, -190 - rand() * 14, 9 + rand() * 3);
    for (const [x, z, r, l, c] of [[-2600, -420, .2, 210, 0x23466b], [-3400, 520, 2.9, 230, 0x8c2f2f], [-1900, 900, .1, 190, 0x2a2d31], [-4300, -700, .5, 200, 0x0f6a62], [600, 900, 3, 240, 0x23466b], [2300, 1100, .2, 180, 0x8c2f2f], [3000, -900, 2.7, 220, 0x2a2d31], [-800, 1500, 2.8, 210, 0x0f6a62], [1500, 1900, .3, 230, 0x8c2f2f], [3900, 200, .4, 190, 0x23466b], [-1300, -1250, .1, 200, 0x8c2f2f], [-2400, -1700, 2.9, 220, 0x23466b]]) ship(x, z, r, l, c);
    const robust = new THREE.Group();
    [-684, -620, -556, -492, -428].forEach((x, i) => robust.add(strip(rounded([[x, -346], [x, -190], [x - 44, -150 + (i - 2) * 3], [-960 + (i - 2) * 3, -150 + (i - 2) * 3], [-960 + (i - 2) * 3, -40]], 30, 3), 1.5, .16)));
    site.add(robust);
    closeSite(); site = null;
    // the aircraft that queue behind ours for departure
    const queue = [C.orange, C.blue, 0x5b3b8c].map(t => { const a = airliner(t); a.visible = false; sites[SIN].add(a); return a; });

    // ---------------------------------------------------------- point merge, drawn in the sky
    const arcs = new THREE.Group(), arrivals = [];
    (() => {
        const thin = (m, r) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
transformed -= normal * ${r.toFixed(1)} * (1. - clamp(distance((modelMatrix * vec4(position, 1.)).xyz, cameraPosition) / 1100., .10, 1.));`); }; m.customProgramCacheKey = () => 'thin' + r; return m; };
        const mat = thin(glowing(C.yellow, 1.7), 3.4), pale = thin(glowing(0xffffff, 1.1), 1.1);
        const line = (r, y) => new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const p = arcAt(-56 + i * 72 / 39, r); return V(p.x, y, p.z); }));
        [[MERGE.r, 486], [MERGE.r + 120, 560]].forEach(([r, y], k) => {
            const c = line(r, y - 26); arcs.add(new THREE.Mesh(new THREE.TubeGeometry(c, 120, 3.4, 8), mat));
            for (let i = 0; i < 7; i++) if (!k) { const p = c.getPoint(i / 6); arcs.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p, V(MERGE.x, 330, MERGE.z)), 2, 1.1, 5), pale)); }
            for (const o of k ? [.1, .45, .8] : [.62, .86]) { const a = airliner(k ? C.blue : C.orange); a.userData.gear.visible = false; a.traverse(q => { q.castShadow = false; }); arcs.add(a); arrivals.push({ a, c, o }); }
        });
        const hub = new THREE.Mesh(new THREE.SphereGeometry(17, 24, 16), glowing(C.red, 2.4)); hub.position.set(MERGE.x, 330, MERGE.z); arcs.add(hub);
        scene.add(arcs);
    })();

    // ---------------------------------------------------------- clouds that pass by in flight, smoke, vapour
    const puffs = [0, 1, 2].map(() => texture(256, 256, (c, w, h) => { for (let i = 0; i < 60; i++) { const a = rand() * 6.283, d = Math.pow(rand(), .7) * w * .30, x = w / 2 + cos(a) * d, y = h * .52 + sin(a) * d * .62, r = 12 + rand() * 38 * (1 - d / w), g = c.createRadialGradient(x, y - r * .2, 0, x, y, r); const v = 205 + 50 * (1 - y / h) + rand() * 20; g.addColorStop(0, `rgba(${v},${v},${v},.20)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }));
    const stream = [];
    for (let i = 0; i < 42; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffs[i % 3], transparent: true, depthWrite: false, opacity: .8, rotation: (rand() - .5) * .8, toneMapped: false })); const w = 170 + rand() * 330; s.scale.set(w, w * .62, 1); s.userData = { x: rand() * 3400, y: 330 + rand() * 420, z: rand() * 2600 }; s.renderOrder = 7; scene.add(s); stream.push(s); s.visible = false; }
    // rubber smoke where the wheels touch down
    const smoke = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffs[i % 3], transparent: true, depthWrite: false, opacity: 0, rotation: rand() * 6, toneMapped: false })); s.renderOrder = 8; s.visible = false; scene.add(s); smoke.push(s); }

    // ---------------------------------------------------------- the hero aircraft
    const hero = airliner(C.red, { title: 'TC-KD' });
    hero.rotation.order = 'YZX';
    // its pixels carry a mark, so that the shutter does not smear it
    const marked = new Map();
    hero.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!marked.has(m)) { const c = m.clone(); c.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 0.;'); }; c.customProgramCacheKey = () => 'marked'; marked.set(m, c); } o.material = marked.get(m); });
    const own = marked.get(hero.userData.skin);
    const kd = words('KD', '#ffffff', 220, 512, 256);
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshStandardMaterial({ map: kd, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.set(-15.55, 5, s * .30); if (s < 0) m.rotation.y = PI; hero.userData.lift.add(m); }
    const nav = [[-4.2, 2.4, 17.5, 0x46e88e, 1.1], [-4.2, 2.4, -17.5, 0xff4a3d, 1.1], [-19.5, 1.5, 0, 0xffffff, 1]].map(([x, y, z, c, s]) => { const l = spark(c, s, 7); l.position.set(x, y, z); hero.userData.lift.add(l); return l; });
    const beacon = [spark(0xff3020, 3.4, 9), spark(0xff3020, 3.4, 9)]; beacon[0].position.set(1, 2.4, 0); beacon[1].position.set(1.6, -2.5, 0); hero.userData.lift.add(...beacon);
    const strobe = [17.6, -17.6].map(z => { const l = spark(0xffffff, 5, 12); l.position.set(-4.6, 2.2, z); hero.userData.lift.add(l); return l; });
    const landing = [spark(0xfff3d2, 2.4, 12), spark(0xfff3d2, 2.4, 12), spark(0xfff3d2, 2.4, 12)]; landing[0].position.set(13.05, -2.2, 0); landing[1].position.set(5.3, -1.1, 2.3); landing[2].position.set(5.3, -1.1, -2.3); hero.userData.lift.add(...landing);
    const pool = new THREE.SpotLight(0xfff0d0, 0, 190, .34, .8, 1.25); pool.position.set(13, -1.5, 0); pool.target.position.set(60, -5.4, 0); hero.userData.lift.add(pool, pool.target);
    // at night a soft light travels with the aircraft, so it never turns into a silhouette
    const wash = new THREE.PointLight(0xffe2b8, 0, 150, 1.6); hero.add(wash);
    // the beams of the landing lights in the damp air
    const beamMap = texture(256, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const u = x / w, g = c.createLinearGradient(0, 0, 0, h), a = Math.pow(1 - u, 2.2) * .9; g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(.5, `rgba(255,240,210,${a})`); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(x, 0, 1, h); } });
    const rays = [[13.05, -2.2, 0], [5.3, -1.1, 2.3], [5.3, -1.1, -2.3]].map(([x, y, z]) => { const g = new THREE.BufferGeometry(), Lq = 74, a = .7, b = 8; g.setAttribute('position', new THREE.Float32BufferAttribute([0, a, 0, 0, -a, 0, Lq, b, 0, Lq, -b, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: beamMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, opacity: .2 })); m.position.set(x, y, z); m.rotation.z = -.055; m.renderOrder = 9; hero.userData.lift.add(m); return m; });
    // vapour that streams off the wing tips and flaps in damp air
    const vapour = [[-3.4, 1.2, 17.2, .22, 74], [-3.4, 1.2, -17.2, .22, 74], [-2.2, -.6, 11.9, .34, 34], [-2.2, -.6, -11.9, .34, 34]].map(([x, y, z, w, len]) => { const g = new THREE.CylinderGeometry(w * 3.2, w * .25, len, 10, 24, true).rotateZ(PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { time: S.world.time, k: { value: 0 }, col: S.world.amb, sun: S.world.sunCol }, vertexShader: 'varying vec2 q; varying float f; uniform float time; void main(){ q = uv; vec3 p = position; float t = 1. - uv.y; p.y += sin(t * 13. - time * 9.) * .22 * t; p.z += cos(t * 11. - time * 8.) * .22 * t; vec4 v = modelViewMatrix * vec4(p, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-v.xyz))); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec2 q; varying float f; uniform float k, time; uniform vec3 col, sun; void main(){ float t = 1. - q.y; float a = f * f * smoothstep(0., .04, t) * pow(max(1. - t, 0.), 1.6) * (.7 + .3 * sin(t * 40. - time * 30.)); gl_FragColor = vec4(col * 2.4 + sun * .5, a * k); }' })); m.position.set(x - len / 2, y, z); m.renderOrder = 8; hero.userData.lift.add(m); return m; });
    scene.add(hero);
    // the crew member who waves goodbye in Kocaeli, the marshaller who waits in Samsun
    const waver = lively(paint, random(5), { vest: 0xd8f01c }), marshal = lively(paint, random(8), { wands: true, vest: 0xff6a12 });
    waver.position.set(GATE.x + 11.5, 0, GATE.z - 21); waver.rotation.y = -2.0; sites[KCO].add(waver); marshal.position.set(STAND.x, 0, STAND.z - 25.5); marshal.rotation.y = -PI / 2; sites[SZF].add(marshal);
    // vehicles on the apron road
    const movers = [[KCO, 640, 850, -338], [ESK, -730, -400, -338], [SZF, -1455, -1235, -338], [SIN, -700, -280, -338]].flatMap(([i, x0, x1, z]) => [0, 1].map(k => { const b = new Batch(); if (k) { tractor(b, place(0, 0, 0)); for (let c = 0; c < 2; c++) cart(b, place(-4.2 - c * 3.8, 0, 0), random(i * 7 + c), .9); } else van(b, place(0, 0, 0), i % 2 ? 0xffc400 : 0xf1f2ef); const m = b.mesh(paint); m.userData = { x0, x1, z, k }; sites[i].add(m); return m; }));
    const birds = gulls(16, 4); scene.add(birds); const flock = V(0, 0, 0);
    // an airliner far above, with its trail
    const trail = new THREE.Group(); { const g = new THREE.PlaneGeometry(4200, 64, 60, 1), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { sun: S.world.sunCol, amb: S.world.amb }, vertexShader: 'varying vec2 q; void main(){ q = uv; vec3 p = position; p.y *= .3 + 1.3 * (1. - uv.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: `${S.NOISE} varying vec2 q; uniform vec3 sun, amb; void main(){ float t = 1. - q.x, e = abs(q.y - .5) * 2., n = vn(vec2(q.x * 90., q.y * 3.)); float two = mix(smoothstep(.34, .0, abs(e - .5)), smoothstep(1., .2, e), smoothstep(.02, .25, t)); float a = two * (.55 + .5 * n) * pow(max(1. - t, 0.), 1.4) * smoothstep(0., .012, t); gl_FragColor = vec4(amb * 1.5 + sun * .7, a * .8); }` })); m.position.x = -2110; trail.add(m); const h = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6).scale(30, 3, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe6ea).multiplyScalar(1.6) })), w = new THREE.Mesh(new THREE.BoxGeometry(9, 1, 56), h.material); trail.add(h, w); }
    scene.add(trail);
    // the tug that pushes back
    const tug = (() => { const b = new Batch(); b.box(6.4, 1.1, 3, 0, 1, 0, C.yellow); b.box(5.8, .3, 3.1, 0, .42, 0, 0x1b1e20); b.box(1.9, 1.3, 2.5, -1.4, 2.15, 0, 0x1c2830); b.box(2.1, .16, 2.7, -1.4, 2.86, 0, C.yellow); for (const [x, z] of [[-2.3, 1.2], [-2.3, -1.2], [-.5, 1.2], [-.5, -1.2]]) b.box(.09, 1.4, .09, x, 2.15, z, 0x202427); for (const x of [-2, 2]) for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(.44, .2, 10, 24), 0x141516, place(x, .62, s * 1.4)); b.cyl(.34, .34, .3, x, .62, s * 1.4, 0xd7dbdd, 16, PI / 2); } b.box(4.4, .14, .22, -5, .74, 0, C.red); b.box(.3, .3, 2.2, 3.2, .8, 0, 0x202427); for (const s of [-1, 1]) b.box(.06, .2, .34, 3.26, 1.15, s * 1.1, 0xfff6d8); const m = b.mesh(matte); const l = spark(0xffa31a, 2.4, 7); l.position.set(-1.4, 3.2, 0); m.add(l); m.userData.lamp = l; scene.add(m); return m; })();

    // ---------------------------------------------------------- stops
    // s: metres along the route, cam: [bearing from the nose, distance, height, look-at height, look ahead, field of view]
    const on = (l, x) => l.base + near(l.line, x, -150, (l.touch || 0) + (l.touch ? 700 : 0));
    const nearHangar = out1.base + (() => { let r = 0; for (const p of out1.line) if (p.s < 400 && p.x >= 286) r = p.s; return r; })();
    const holdAt = l => l.base + near(l.line, -960, -96, l.touch + 1500);
    const PLAN = {
        intro: { s: 0, cam: [74, 41, 4.6, 4.8, -1, 54], tall: [242, 112, 32, 9, -6, 38] },
        gate: { s: push.len * .82, cam: [214.0, 60, 13, 6, 6, 38] },
        hangar: { s: nearHangar, cam: [260.0, 56, 9, 6.5, -2, 40] },
        kocaeli: { s: out1.base + out1.rotate + 700, cam: [218.0, 66, -10, 3, 6, 46] },
        master: { s: on(out2, 74), cam: [286.0, 66, 10, 7, 0, 42] },
        tower: { s: on(out2, -14), cam: [248.0, 66, 4.6, 10.5, 0, 50] },
        radar: { s: on(out2, -118), cam: [280.0, 54, 7, 8, 0, 42] },
        phd: { s: out2.base + out2.lineup + 14, cam: [200.0, 54, 7.5, 6.5, 26, 42] },
        eskisehir: { s: out2.base + out2.rotate + 860, cam: [510.0, 74, 6, 3, 4, 46] },
        merge: { s: out3.base + out3.arc + 420, cam: [220.0, 104, 34, -4, 12, 52] },
        samsun: { s: out3.base + out3.touch + 40, cam: [472.0, 70, 11, 6, 4, 44] },
        assist: { s: on(out3, -436), cam: [286.0, 68, 11, 7, 0, 42] },
        uam: { s: on(out3, -508), cam: [252.0, 62, 11, 8, 0, 42] },
        ago: { s: on(out3, -622), cam: [228.0, 78, 38, 0, 20, 42] },
        drone: { s: on(out3, -792), cam: [268.0, 68, 19, 6, -9, 43] },
        runways: { s: holdAt(out3), cam: [154.0, 84, 30, 2, 26, 46] },
        leave: { s: out3.base + out3.rotate + 1100, cam: [478.0, 80, 14, 2, 4, 48] },
        singapore: { s: on(out4, 80), cam: [256.0, 64, 12, 9, 0, 46] },
        gates: { s: on(out4, -470), cam: [262.0, 66, 15, 9, 2, 44] },
        surface: { s: on(out4, -640), cam: [232.0, 96, 48, 0, 10, 44] },
        departures: { s: holdAt(out4), cam: [418.0, 72, 15, 5, 0, 44] },
        dean: { s: on(home, -416), cam: [268.0, 82, 12, 9, 0, 42] },
        papers: { s: on(home, -640), cam: [310.0, 70, 17, 5, -6, 42] },
        platform: { s: on(home, -1040), cam: [264.0, 74, 14, 8, -6, 44] },
        today: { s: END, cam: [72, 41, 4.8, 6, -2, 55], tall: [232, 96, 30, 8, -4, 38] }
    };
    const stops = list.map(li => PLAN[li.dataset.scene]);
    const stopIndex = {}, boards = [];
    list.forEach((li, i) => { stopIndex[li.dataset.scene] = i; });
    // guidance signs with the year of each stop
    list.forEach((li, i) => {
        const ahead = { tower: 37, uam: 34 }[li.dataset.scene];
        if (!ahead) return;
        const l = legOf(stops[i].s), p = at(l.line, stops[i].s - l.base + ahead), text = li.dataset.year, n = hypot(p.dx, p.dz), nx = -p.dz / n, nz = p.dx / n;
        const w = 8.4, h = 3.3, t = texture(512, 200, (c, W, H) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffcb05'; c.lineWidth = 12; c.strokeRect(14, 14, W - 28, H - 28); c.fillStyle = '#ffcb05'; c.font = '900 138px Overpass, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 10); });
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .5), [0, 0, 0, 0, 1, 1].map(f => new THREE.MeshStandardMaterial(f ? { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12, roughness: .4 } : { color: 0x15171a })));
        // the far side of the taxiway, facing the viewer
        m.position.set(p.x + nx * 19, h / 2 + .8, p.z + nz * 19); m.rotation.y = -.28; m.castShadow = true;
        // Samsun is used twice: the signs of the other visit are put away
        const board = new THREE.Group(); board.add(m); board.userData.leg = l; boards.push(board); sites[l.where].add(board);
        for (const k of [4, 5]) { m.material[k].userData.board = true; glassSets.push(m.material[k]); }
        for (const q of [-.35, .35]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.3, 1, .3), new THREE.MeshStandardMaterial({ color: 0x8f959a })); post.position.set(m.position.x + q * w * cos(m.rotation.y), .5, m.position.z - q * w * sin(m.rotation.y)); board.add(post); }
    });

    // ---------------------------------------------------------- pose of the aircraft
    function pose(s) {
        const l = legOf(s), d = s - l.base;
        if (l.reverse) { const p = at(l.line, d); return { l, d, x: p.x, z: p.z, y: 0, h: atan2(p.dz, -p.dx), pitch: 0, bank: 0 }; }
        const a = at(l.line, d - 7), b = at(l.line, d + 7), c = at(l.line, d), y = altitude(l, d);
        const slope = Math.atan((altitude(l, d + 5) - altitude(l, d - 5)) / 10);
        let pitch = 0;
        if (l.touch && d < l.touch + 150) pitch = slope + rad(4.4) * smooth(clamp((l.touch + 150 - d) / 150, 0, 1));
        else if (l.rotate && d > l.rotate - 130) pitch = d < l.rotate ? smooth((d - l.rotate + 130) / 130) * rad(9) : max(rad(9) * clamp((l.rotate + 1500 - d) / 1200, .4, 1), slope + rad(3));
        // in the air a turn is a banked turn
        let bank = 0;
        if (y > 30) { const q = at(l.line, d - 90), r = at(l.line, d + 90), turn = atan2(sin(atan2(r.dz, r.dx) - atan2(q.dz, q.dx)), cos(atan2(r.dz, r.dx) - atan2(q.dz, q.dx))); bank = clamp(turn * 1.5, -.42, .42) * clamp((y - 30) / 80, 0, 1); }
        return { l, d, x: c.x, z: c.z, y, h: atan2(-(b.z - a.z), b.x - a.x), pitch, bank };
    }
    // how deep in the cloud between two airports: 0 clear, 1 nothing but white
    const CUTS = legs.slice(2).map(l => l.base);
    const near4 = holdAt(out4) - out4.base;
    const mist = s => CUTS.reduce((m, c) => max(m, 1 - smooth(clamp((abs(s - c) - 260) / 700, 0, 1))), 0);

    // ---------------------------------------------------------- frame
    let W = 0, H = 0, wide = true, dpr = 1;
    let want = 0, now = 0, visible = false, running = false, clock = 0, last = 0, slow = 0, shown = null, look = '', G = GRADE['kco-day'], L = S.LOOKS['kco-day'], poolsAt = -1e9;
    const eye = V(0, 0, 0), aim = V(0, 0, 0), tmp = V(0, 0, 0), fwd = V(0, 0, 0), white = V(0, 0, 0), horizon = Array.from({ length: 8 }, () => V(0, 0, 0)), envs = {}, heat = [new THREE.Vector4(), new THREE.Vector4()];
    const lookOf = l => SITE[l.where] + (isDark() ? '-night' : l === home ? '-gold' : '-day');

    function setLook(name, picture) {
        look = name; G = GRADE[name]; L = S.LOOKS[name];
        const night = name.endsWith('night'), key = G.key || L, az = rad(L.az), el = rad(L.el), u = dome.material.uniforms, light = key.light;
        sunDir.set(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
        u.map.value = picture; u.k.value = night ? 2.2 : .55; u.sunDir.value.copy(sunDir); u.sunCol.value.set(...L.light).multiplyScalar(night ? .8 : 1); u.stars.value = night ? .9 : 0; u.disc.value = 1;
        L.horizonColours = L.horizonColours || L.hor; L.horizonColours.forEach((c, i) => horizon[i].set(...c));
        if (G.key) { const a = rad(key.az), e = rad(key.el); sunDir.set(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); }
        sun.color.setRGB(...light); sun.intensity = G.sun; white.set(...L.amb).multiplyScalar(2.5).addScaledVector(tmp.set(...light), .055);
        const w = S.world; w.sunDir.value.copy(sunDir); w.sunCol.value.set(...light).multiplyScalar(G.sun / PI); w.amb.value.set(...L.amb); w.wet.value = G.wet; w.lights.value = G.lamps > .3 ? G.lamps * 2.6 / G.ex : 0;
        nights.forEach(g => { g.visible = G.lamps > .2; g.children.forEach((p, i) => p.material.color.setScalar((i ? 3.2 : 3.6) * (.25 + G.lamps) / G.ex * (night ? .8 : 1))); });
        panes.forEach(m => { m.userData.u.lit.value = (.06 + 1.1 * G.lamps * G.lamps * G.lamps) / G.ex; });
        for (const m of glassSets) if (m.userData.word) m.color.set(G.lamps > .6 ? 0xffcb05 : 0x15171a).multiplyScalar(G.lamps > .6 ? 2.2 / G.ex : 1); else if (m.userData.board) m.emissiveIntensity = .15 + G.lamps * 1.5 / G.ex;
        own.emissiveIntensity = G.lamps > .3 ? 1.5 * G.lamps / G.ex : 0; hero.parent && [...marked.keys()].forEach(m => { if (m.emissiveMap) m.emissiveIntensity = own.emissiveIntensity; });
        pool.intensity = G.lamps > .5 ? 900 * G.lamps / G.ex : 0; wash.intensity = night ? 420 : name === 'sin-day' ? 260 : 0;
        if (!envs[name]) { const e = new THREE.Scene(), d = dome.clone(); d.material = dome.material; d.position.set(0, 0, 0); const f = new THREE.Mesh(new THREE.CircleGeometry(3500, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(...L.amb).multiplyScalar(.42).add(new THREE.Color(...light).multiplyScalar(.035)) })); f.position.y = -30; const disc = u.disc.value; u.disc.value = 0; e.add(d, f); envs[name] = pmrem.fromScene(e, 0, 1, 9000).texture; u.disc.value = disc; }
        scene.environment = envs[name]; scene.environmentIntensity = 1;
        film.cut();
    }
    // the runway and aprons seen from above: where no grass grows
    const bareBox = new THREE.Vector4(-1800, -540, 4100, 740);
    function lawn(i) {
        if (lawns[i].mesh || !q.blades) return;
        const rt = new THREE.WebGLRenderTarget(4096, 740), cam = new THREE.OrthographicCamera(0, bareBox.z, 0, -bareBox.w, 1, 60), old = [scene.overrideMaterial, scene.environment, dome.visible]; cam.position.set(bareBox.x, 30, bareBox.y); cam.rotation.x = -PI / 2; cam.layers.set(3); cam.updateMatrixWorld();
        scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }); renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); scene.overrideMaterial = old[0];
        const m = S.grassField(q.blades, lawns[i].colour, { map: rt.texture, box: bareBox }); m.layers.set(1); lawns[i].mesh = m; sites[i].add(m);
    }

    // ---------------------------------------------------------- what wet ground and the sea show: the scene from below
    const mirrorCam = new THREE.PerspectiveCamera(), up_ = V(0, 1, 0); let mirrorRT = null;
    function mirror() {
        const on = q.mirror > 0 && (G.wet > .01 || shown.where === SZF || shown.where === SIN) && eye.y < 420;
        S.world.mirrorOn.value = on ? 1 : 0; if (!on) return;
        const w = max(2, floor(W * dpr * q.mirror)), h = max(2, floor(H * dpr * q.mirror));
        if (!mirrorRT || mirrorRT.width !== w || mirrorRT.height !== h) { if (mirrorRT) mirrorRT.dispose(); mirrorRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); S.world.tMirror.value = mirrorRT.texture; }
        mirrorCam.position.set(eye.x, -eye.y, eye.z); mirrorCam.up.set(0, -1, 0); mirrorCam.lookAt(aim.x, -aim.y, aim.z);
        mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrix.elements[8] *= -1; mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
        const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; S.world.mirrorOn.value = 0;
        renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null);
        S.world.mirrorOn.value = 1; renderer.shadowMap.autoUpdate = auto;
    }

    function blend(f) {
        const i = clamp(floor(f), 0, stops.length - 1), j = min(i + 1, stops.length - 1), t = f - i;
        const move = smoother(clamp((t - .14) / .76, 0, 1)), look = smooth(clamp((t - .1) / .8, 0, 1));
        const a = stops[i], b = stops[j];
        const A = !wide && a.tall || a.cam, B = !wide && b.tall || b.cam, cam = A.map((v, k) => lerp(v, B[k], look));      // tall: the view on a phone
        // from standstill on the runway into the air
        const roll = ['eskisehir'].includes(list[j].dataset.scene);
        return { s: lerp(a.s, b.s, roll ? Math.pow(clamp((t - .1) / .9, 0, 1), 1.9) : move), cam };
    }

    let speed = 0, spin = 0, sWas = 0, tWas = 0;
    function render(time) {
        renderer.info.reset();
        const { s, cam } = blend(now), p = pose(s), l = p.l;
        if (shown !== l) {
            shown = l; film.cut(); poolsAt = -1e9;
            sites.forEach((g, i) => { g.visible = i === l.where; }); boards.forEach(g => { g.visible = g.userData.leg === l; });
            // fetch the sky of the next airport while this one is looked at
            const n = legs[min(legs.indexOf(l) + 1, legs.length - 1)]; sky(lookOf(n)); map(SITE[n.where]);
        }
        const name = lookOf(l), pic = sky(name); if (name !== look && pic.ready) setLook(name, pic.ready);
        const veil = mist(s), clear = 1 - veil, night = look.endsWith('night');
        const dt = clamp(time - tWas, 0, .2); if (dt > 0) speed = lerp(speed, clamp(abs(s - sWas) / dt, 0, 400), .2); sWas = s; tWas = time;
        nights.forEach(g => { g.visible = G.lamps > .2 && veil < .5; });

        hero.position.set(p.x, p.y, p.z);
        hero.rotation.set(p.bank, p.h, p.pitch);
        const down = l.touch && p.d < l.touch + 200, air = down ? clamp((p.y - 150) / 90, 0, 1) : clamp((p.y - 6) / 22, 0, 1), on = p.y < .2;
        hero.userData.gear.visible = air < 1; hero.userData.gear.scale.y = 1 - air; hero.userData.gear.position.y = -air * 1.6;
        const flap = l.touch && p.d < l.touch + 500 ? clamp((620 - p.y) / 260, 0, 1) * clamp((l.touch + 500 - p.d) / 260, 0, 1) : l.lineup && p.d > l.lineup - 260 ? .42 * clamp((p.d - l.lineup + 260) / 160, 0, 1) * clamp((240 - p.y) / 160, 0, 1) : 0;
        spin = (spin + dt * (s < push.len * .5 ? 1.2 : 6 + 7 * clamp(speed / 90, 0, 1))) % 6.2831853;
        hero.userData.set(flap, on ? .12 : .9 + .1 * sin(time * 2.1), spin, p.bank);
        // tug: attached to the nose while pushing back, then it drives off
        const off = clamp((s - push.len) / 60, 0, 1), nd = 20.4 + off * 16;
        tug.visible = s < push.len + 70; tug.userData.lamp.material.opacity = time % 1 < .5 ? .9 : .1;
        tug.position.set(p.x + cos(p.h) * nd + sin(p.h) * off * 20, 0, p.z - sin(p.h) * nd + cos(p.h) * off * 20); tug.rotation.y = p.h + off * 1.2;

        // camera, on a bearing measured from the nose; it breathes a little, as if somebody held it
        const [bearing0, dist0, up, lookY, ahead, fov] = cam, bearing = bearing0 + 2.4 * sin(time * .083) + .5 * sin(time * .31), dist = dist0 * (1 + .018 * sin(time * .061 + 1));
        const narrow = wide ? 1.1 : 1.55, a = p.h - rad(bearing), shake = .035 + .10 * clamp(speed / 120, 0, 1);
        wash.position.set(36 * cos(rad(bearing)), 26, 36 * sin(rad(bearing)));
        eye.set(p.x + cos(a) * dist * narrow + shake * sin(time * 1.9), max(1.9, p.y + up * (wide ? 1 : 1.15) + shake * sin(time * 2.7 + 2)), p.z - sin(a) * dist * narrow);
        aim.set(p.x + cos(p.h) * ahead * (wide ? 1 : .4) + shake * 1.6 * sin(time * 1.3 + 4), p.y + lookY * (wide ? 1 : .5) + shake * 1.4 * sin(time * 1.7 + 1), p.z - sin(p.h) * ahead * (wide ? 1 : .4));
        camera.fov = fov * (wide ? 1 : 1.12);
        camera.position.copy(eye); camera.lookAt(aim);
        camera.setViewOffset(W, H, wide ? -W * .19 : 0, wide ? -H * .165 : H * .19, W, H); camera.updateMatrixWorld();
        dome.position.set(eye.x, 0, eye.z);
        const land_ = grounds[l.where], lu = land_.material.userData.u; land_.position.x = p.x; land_.position.z = p.z * .5; lu.eyeAt.value.copy(eye); const reach = 3600 + eye.y * 15; lu.rim.value.set(reach, reach * 1.55);
        if (q.blades) { lawn(l.where); const g = lawns[l.where].mesh; if (g) { g.visible = eye.y < 60 && clear > .5; camera.getWorldDirection(fwd); g.material.uniforms.at.value.set(eye.x + fwd.x * 34, eye.z + fwd.z * 34); } }
        // the ten nearest floodlights light the ground
        if (S.world.lights.value > 0 && hypot(p.x - poolsAt, 0) > 25) { poolsAt = p.x; const near10 = floods[l.where].map(f => [hypot(f[0] - p.x, f[2] - p.z), f]).sort((m, n) => m[0] - n[0]).slice(0, 10); S.world.pools.value.forEach((v, i) => { const f = near10[i]; if (f) v.set(f[1][0], f[1][1], f[1][2] + 3, 1); else v.set(0, -999, 0, 0); }); }

        // clouds that pass by in flight
        const high = clamp((p.y - 150) / 160, 0, 1);
        for (const c of stream) {
            const u = c.userData; c.visible = high > 0 && veil < .9; if (!c.visible) continue;
            c.position.set(p.x + ((u.x - p.x) % 3400 + 3400) % 3400 - 1700, u.y, p.z + ((u.z - p.z) % 2600 + 2600) % 2600 - 1300);
            tmp.copy(c.position).sub(eye).normalize(); const k = .75 + .9 * Math.pow(max(0, tmp.dot(sunDir)), 6);
            c.material.color.setRGB(white.x * k, white.y * k, white.z * k); c.material.opacity = .62 * high * smooth(clamp((c.position.distanceTo(eye) - 150) / 330, 0, 1));
        }
        // rubber smoke
        const since = l.touch ? p.d - l.touch : -1;
        smoke.forEach((m, i) => { const born = floor(i / 2) * 5.5, age = (since - born) / 74; m.visible = since > born && age < 3; if (!m.visible) return; const t = at(l.line, l.touch + born), r = 2.4 + age * 9; m.position.set(t.x + age * 7, .7 + age * 2.6, t.z + (i % 2 ? 3.75 : -3.75) + (i % 2 ? 1 : -1) * age * 1.2); m.scale.set(r * 1.5, r, 1); m.material.color.setRGB(white.x * .62, white.y * .62, white.z * .64); m.material.opacity = .40 * (1 - age / 3) * min(1, age * 8 + .3); });
        // vapour, beams
        const damp = G.wet > .1 || l === out3 ? 1 : .35, pull = on ? 0 : clamp(p.y / 30, 0, 1) * clamp((700 - p.y) / 260, 0, 1); vapour.forEach((m, i) => { const k = damp * pull * (i < 2 ? .5 : .42 * flap); m.visible = k > .01; m.material.uniforms.k.value = k * clear; });
        const beam = G.lamps > .5 && air < .9 && s > push.len * .9 ? G.lamps : 0; rays.forEach((m, i) => { m.visible = beam > 0 && (i === 0 || !on || (l.lineup && p.d > l.lineup - 60)); m.material.opacity = .075 * beam * (night ? 1 : .8) / G.ex; });

        const box = p.y > 60 ? 60 : 135; if (sun.shadow.camera.right !== box) { Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box }); sun.shadow.camera.updateProjectionMatrix(); }
        // the shadow map moves in whole texels, so that edges do not crawl
        const step = 2 * box / sun.shadow.mapSize.x * 8, hx = Math.round(p.x / step) * step, hz = Math.round(p.z / step) * step;
        sun.target.position.set(hx, p.y < 90 ? 0 : p.y, hz); sun.position.copy(sunDir).multiplyScalar(600).add(sun.target.position); sun.target.updateMatrixWorld();

        // the crew, the traffic on the apron road, gulls, an airliner far above
        if (l.where === KCO) waver.userData.act(time); if (l === home) marshal.userData.act(time, smooth(clamp((s - END + 6) / 5, 0, 1))); marshal.visible = l === home;
        for (const m of movers) { if (!m.parent.visible) continue; const { x0, x1, z, k } = m.userData, w = x1 - x0, R = 5, round = 2 * w + 2 * PI * R, d = ((time * (k ? 5.5 : 8.5) + k * round * .43) % round + round) % round; let x, zz, h; if (d < w) { x = x0 + d; zz = z + R; h = 0; } else if (d < w + PI * R) { const a = (d - w) / R; x = x1 + sin(a) * R; zz = z + cos(a) * R; h = a; } else if (d < 2 * w + PI * R) { x = x1 - (d - w - PI * R); zz = z - R; h = PI; } else { const a = (d - 2 * w - PI * R) / R; x = x0 - sin(a) * R; zz = z - cos(a) * R; h = PI + a; } m.position.set(x, 0, zz); m.rotation.y = h; }
        const sea = (l.where === SZF || l.where === SIN) && p.y < 200 && clear > .5 && !night; birds.visible = sea; if (sea) { tmp.set(p.x, 26 + p.y * .4, p.z - 60); if (flock.distanceTo(tmp) > 500) flock.copy(tmp); else flock.lerp(tmp, min(1, dt * .25)); birds.position.copy(flock); birds.userData.act(time); }
        trail.visible = l.where !== SIN && !night && clear > .4; if (trail.visible) trail.position.set(eye.x * .9 - 3200 + (time * 165 + 2600) % 11000, 2900, -5600);
        // everything that moves by itself
        radar.rotation.y = time * 1.1;
        sock.rotation.set(0, .5 + sin(time * .9) * .16, -.16 + sin(time * 1.7) * .05);
        flow.offset.x = -time * .55;
        for (const g of taxis) { const u = g.userData, up = u.y > 3; g.position.set(u.x + (up ? sin(time * .4 + u.x) * 5 : 0), u.y + (up ? sin(time * .8 + u.x) * .8 : 0), u.z + (up ? cos(time * .33 + u.x) * 4 : 0)); g.rotation.y = u.ry + (up ? sin(time * .3 + u.x) * .3 : 0); }
        const qq = (time * .1) % 1, sweep = -766 - 17 * cos(qq * PI * 2);
        scan.position.set(sweep, 3.77 + .02, -208); scan.scale.setScalar(abs(sweep + 766) > 14 ? .8 : 1);
        drones.forEach((g, i) => {
            const k = i % 4, far = i > 3, along = [-13, -4, 6, 14][k] + sin(time * .7 + i * 2) * 2.4, side = [5.4, -5, 4.6, -5.6][k] + cos(time * .5 + i) * 1.1;
            const x = far ? -1022 + side : -766 + along, z = far ? -330 + along : -208 + side, y = (far ? 13 : 14.5) + sin(time * 1.3 + i * 1.7) * .6 + (i % 2) * 1.2;
            g.position.set(x, y, z); g.rotation.set(sin(time + i) * .06, time * .2 + i, cos(time + i) * .06); beams[i].position.set(x, y - 4.7, z);
        });
        arrivals.forEach(({ a: m, c, o }) => { const u = (time * .035 + o) % 1, P = c.getPoint(1 - u), Q = c.getPoint(max(0, .995 - u)); m.position.copy(P); m.position.y += 26; m.rotation.y = atan2(-(Q.z - P.z), Q.x - P.x); });
        const showArcs = l === out3 ? clear * (1 - clamp(abs(now - stopIndex.merge) - .45, 0, .4) / .4) : 0;
        arcs.visible = showArcs > .02; arcs.children.forEach(o => { if (o.material && o.material.transparent) o.material.opacity = showArcs * (o.material.color.g > 1.05 && o.material.color.b > 1 ? .55 : 1); });
        const lit = i => clamp(1.3 - abs(now - i), 0, 1), showPlans = l === out3 ? lit(stopIndex.ago) : l === out4 ? lit(stopIndex.surface) : 0;
        plans.visible = robust.visible = showPlans > 0; flowMat.opacity = showPlans; flowMat.color.setScalar(2.2 / G.ex);
        // the queue at Singapore closes up behind our aircraft and stays at the holding point
        const join = l === out4 ? clamp((now - stopIndex.surface - .15) / .7, 0, 1) : 0, stay = near4 - 8;
        queue.forEach((a, i) => { a.visible = join > 0; if (!join) return; const d = min(p.d - 58 * (i + 1) - (1 - smooth(join)) * 520, stay - 58 * i), A = at(out4.line, d - 6), B = at(out4.line, d + 6), C0 = at(out4.line, d); a.position.set(C0.x, 0, C0.z); a.rotation.y = atan2(-(B.z - A.z), B.x - A.x); });
        const bright = .3 + .7 * G.lamps; beacon.forEach(b => { b.material.opacity = time % 1.2 < .12 ? bright : 0; }); const st = time % 1.4; strobe.forEach(b => { b.material.opacity = !on && (st < .05 || (st > .14 && st < .19)) ? bright : 0; });
        nav.forEach(b => { b.material.opacity = .25 + .75 * G.lamps; }); landing.forEach((b, i) => { b.material.opacity = s < push.len || air > .9 ? 0 : i && on && !(l.lineup && p.d > l.lineup - 60) ? 0 : G.lamps > .3 ? .3 + .7 * G.lamps : .04; });

        S.world.time.value = time; S.world.hero.value.copy(hero.position); S.world.screen.value.set(floor(W * dpr), floor(H * dpr));
        mirror();
        camera.getWorldDirection(fwd);
        // where the exhaust is in the picture
        const run_ = s > push.len * .7 ? clamp(1.25 - eye.distanceTo(hero.position) / 220, 0, 1) : 0;
        [5.75, -5.75].forEach((z, i) => { tmp.set(1.7, 1.7, z).applyMatrix4(hero.matrixWorld).project(camera); const x0 = tmp.x * .5 + .5, y0 = tmp.y * .5 + .5; tmp.set(-24, 2.4, z).applyMatrix4(hero.matrixWorld).project(camera); heat[i].set(x0, y0, tmp.x * .5 + .5 - x0, tmp.y * .5 + .5 - y0); });
        const flying = clamp(p.y / 60, 0, 1);
        film.develop(scene, camera, { hero: hero.position, dens: G.dens, fall: G.fall, veil, time, sunDir, sunCol: tmp.set(...(G.key || L).light), veilCol: white, horizon, forward: fwd, rays: G.rays * .32, flare: night ? .12 : G.key ? 0 : .8, shutter: .55, aperture: lerp(.075, .035, flying), focus: eye.distanceTo(hero.position) * .985, exposure: G.ex, bloom: .085 + .05 * G.lamps, grain: .018, vignette: .34, warm: G.warm, heat, heatOn: run_ * (.45 + .55 * clamp(speed / 60, 0, 1)) }, q);
    }

    function resize() {
        const r = host.getBoundingClientRect();
        W = max(1, Math.round(r.width)); H = max(1, Math.round(r.height)); wide = W >= 900;
        dpr = min(q.dpr, window.devicePixelRatio || 1); if (level === 3) dpr = q.dpr;
        const w = max(2, floor(W * dpr)), h = max(2, floor(H * dpr)); renderer.setPixelRatio(1); renderer.setSize(w, h, false); film.size(w, h, q);
        camera.aspect = W / H; camera.updateProjectionMatrix(); film.cut();
    }
    function ease(n) {          // a lower level for a slower machine
        level = n; q = LEVELS[n]; sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        lawns.forEach(g => { if (g && g.mesh) { g.mesh.geometry.instanceCount = q.blades; g.mesh.visible = q.blades > 0; } }); resize();
    }
    let settle = 0;
    function frame(ms) {
        if (!running) return;
        const t = ms / 1000, raw = t - last, dt = min(.1, raw || .016);
        last = t; clock += dt;
        now += (want - now) * (1 - Math.exp(-dt * 5.2));
        if (abs(want - now) < .0004) now = want;
        render(clock);
        api.onmove(now);
        // step down when the machine cannot keep up; the first moments, with everything still loading, do not count
        settle += dt; if (settle > 2.5 && raw < .5) { slow = lerp(slow || .016, raw, .05); if (slow > .0295 && level < 3) { ease(level + 1); slow = .016; settle = 0; } }
        requestAnimationFrame(frame);
    }
    const api = {
        // leg 0: Kocaeli, 1: Eskişehir, 2: Samsun, 3: Singapore, 4: Samsun; u: how far on the flight to the next one
        flight(f) {
            const s = blend(f === undefined ? now : f).s, chain = [out1, out2, out3, out4, home];
            for (let i = 0; i < 4; i++) { const a = chain[i].base + chain[i].rotate, b = chain[i + 1].base + chain[i + 1].touch; if (s <= a) return { leg: i, u: 0 }; if (s < b) return { leg: i, u: (s - a) / (b - a) }; }
            return { leg: 4, u: 0 };
        },
        // for the sound: how fast, how high, wheels on the ground, when it touches down
        motion(f) { const s = blend(f === undefined ? now : f).s, p = pose(s); return { s, speed, y: p.y, d: p.d, touch: p.l.touch || 0, lineup: p.l.lineup || 0, rotate: p.l.rotate || 0, where: p.l.where, engines: s > push.len * .6 && s < END - 4, end: s > END - 60, veil: mist(s), look }; },
        debug: { legs, stops, pose, stopIndex, camera, scene, renderer, level: () => level, ease, sky, map, lookOf, S },
        stops: stops.length,
        onmove() {},
        onlost() {},
        to(f) { want = clamp(f, 0, stops.length - 1); },
        jump(f) { want = now = clamp(f, 0, stops.length - 1); film.cut(); sWas = blend(now).s; },
        show(on) { if (on && !visible && abs(want - now) > 2.5) api.jump(want); visible = on; const should = on && !document.hidden; if (should && !running) { running = true; last = 0; settle = 0; requestAnimationFrame(t => { last = t / 1000; frame(t); }); } if (!should) running = false; },
        async shot(f, time, moving) { running = false; want = now = f; const l = pose(blend(f).s).l; await Promise.all([sky(lookOf(l)), map(SITE[l.where])]); film.cut(); if (moving) { now = f - moving; render((time || 3) - .03); now = f; } render(time || 3); api.onmove(now); return renderer.info.render; }
    };
    renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; api.onlost(); });
    renderer.info.autoReset = false;
    resize();
    now = want;
    // the shaders first, in the background, so that the page keeps scrolling meanwhile
    { const first = lookOf(push); shown = push; if (skies[first] && skies[first].ready) setLook(first, skies[first].ready); shown = null; renderer.setRenderTarget(film.target()); const done = renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(null); await Promise.race([done, new Promise(ok => setTimeout(ok, 12000))]); }
    render(0);
    new ResizeObserver(() => { const r = host.getBoundingClientRect(); if (Math.round(r.width) === W && Math.round(r.height) === H) return; resize(); if (!running) render(clock); }).observe(host);
    new MutationObserver(() => { const n = lookOf(shown); sky(n).then(() => { if (!running) render(clock); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', () => api.show(visible));
    return api;
}
