// ------------------------------------------------------------
// The airfield in the hero.
// 1. An exact departure-sequencing solver (total waiting time).
// 2. The strip bay: drag, keyboard and buttons change the order.
// 3. The drawn airfield that flies whatever order is on the bay.
// No libraries. Everything is computed in the visitor's browser.
// ------------------------------------------------------------
(function () {
    'use strict';
    const RUNWAY = '34';         // the number painted on the runway of the first screen

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const isNight = () => document.documentElement.getAttribute('data-theme') === 'dark';

    // Minutes a follower waits behind a leader. Simplified from the ICAO
    // wake categories: J super, H heavy, M medium, L light.
    const SEPARATION = {
        J: { J: 1, H: 2, M: 3, L: 3 },
        H: { J: 1, H: 1, M: 2, L: 2 },
        M: { J: 1, H: 1, M: 1, L: 2 },
        L: { J: 1, H: 1, M: 1, L: 1 }
    };

    // length: drawn length in px on a 1440 px wide field. Compressed, not true scale.
    const TYPES = {
        A388: { wake: 'J', length: 124, span: 1.08, engines: 4, body: .052, name: 'Airbus A380-800' },
        B77W: { wake: 'H', length: 116, span: .9, engines: 2, body: .04, name: 'Boeing 777-300ER' },
        A333: { wake: 'H', length: 104, span: .95, engines: 2, body: .043, name: 'Airbus A330-300' },
        A321: { wake: 'M', length: 78, span: .84, engines: 2, body: .046, name: 'Airbus A321' },
        B738: { wake: 'M', length: 70, span: .92, engines: 2, body: .049, name: 'Boeing 737-800' },
        E190: { wake: 'M', length: 64, span: .84, engines: 2, body: .047, name: 'Embraer 190' },
        C25A: { wake: 'L', length: 38, span: 1.02, engines: 2, body: .062, rear: true, name: 'Cessna CitationJet CJ2' },
        PC12: { wake: 'L', length: 38, span: 1.1, engines: 1, body: .058, prop: true, name: 'Pilatus PC-12' }
    };
    const WAKE_NAME = { J: 'super', H: 'heavy', M: 'medium', L: 'light' };
    const LIVERY = ['#c8102e', '#1f5fa8', '#ffcb05', '#15171a', '#0f8a7e', '#e2661a', '#5b3b8c', '#c8102e'];

    // ---------------------------------------------------------- schedule
    function schedule(order, fleet) {
        const off = [];
        let total = 0;
        let last = -1;
        let clock = 0;
        for (const i of order) {
            const a = fleet[i];
            clock = last < 0 ? a.ready : Math.max(a.ready, clock + SEPARATION[fleet[last].wake][a.wake]);
            off[i] = clock;
            total += clock - a.ready;
            last = i;
        }
        return { off, total, end: clock };
    }

    // Depth-first search with a bound. It cuts only branches that cannot
    // beat the best order found so far, so the answer is a proven optimum.
    function solve(fleet) {
        const n = fleet.length;
        const fcfs = firstCome(fleet);
        const start = schedule(fcfs, fleet);
        let best = { order: fcfs.slice(), total: start.total, end: start.end };
        const used = new Array(n).fill(false);
        const path = [];
        (function dive(last, clock, total) {
            if (total > best.total) return;
            if (path.length === n) {
                if (total < best.total || (total === best.total && clock < best.end)) {
                    best = { order: path.slice(), total, end: clock };
                }
                return;
            }
            let floor = total;
            for (let i = 0; i < n; i++) if (!used[i] && last >= 0) floor += Math.max(0, clock + 1 - fleet[i].ready);
            if (floor > best.total) return;
            for (const i of fcfs) {
                if (used[i]) continue;
                const a = fleet[i];
                const t = last < 0 ? a.ready : Math.max(a.ready, clock + SEPARATION[fleet[last].wake][a.wake]);
                used[i] = true;
                path.push(i);
                dive(i, t, total + t - a.ready);
                path.pop();
                used[i] = false;
            }
        })(-1, 0, 0);
        return best;
    }

    function firstCome(fleet) {
        return fleet.map((_, i) => i).sort((a, b) => fleet[a].ready - fleet[b].ready || a - b);
    }

    // ---------------------------------------------------------- traffic
    function makeFleet(spec) {
        return spec.map(([type, ready], i) => ({
            id: i, type, ready, wake: TYPES[type].wake, call: 'KD' + (104 + i * 107 + (ready * 13 + type.charCodeAt(1)) % 97), livery: LIVERY[i % LIVERY.length]
        }));
    }
    const OPENING = [['A388', 0], ['C25A', 0], ['B738', 1], ['B77W', 1], ['E190', 2], ['PC12', 3], ['A333', 3], ['A321', 4]];

    function randomFleet() {
        const pick = list => list[Math.floor(Math.random() * list.length)];
        for (let tries = 0; tries < 400; tries++) {
            const types = ['A388', 'B77W', pick(['A333', 'B77W']), 'A321', 'B738', pick(['E190', 'B738']), pick(['C25A', 'PC12']), pick(['C25A', 'PC12', 'E190'])];
            for (let i = types.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [types[i], types[j]] = [types[j], types[i]];
            }
            let clock = 0;
            const spec = types.map(type => {
                const row = [type, clock];
                clock += Math.random() < .42 ? 0 : 1;
                return row;
            });
            const f = makeFleet(spec);
            if (schedule(firstCome(f), f).total - solve(f).total >= 5) return f;
        }
        return makeFleet(OPENING);
    }

    // ---------------------------------------------------------- aircraft drawing
    // Nose at +0.5 on x, tail at -0.5. One unit is the aircraft length.
    function shape(ctx, type) {
        const t = TYPES[type];
        const f = t.body;
        const s = t.span / 2;
        const wing = new Path2D();
        const tail = new Path2D();
        const body = new Path2D();
        for (const m of [1, -1]) {
            if (t.prop) {
                wing.moveTo(.1, m * f * .5); wing.lineTo(.08, m * s * .96); wing.quadraticCurveTo(.06, m * s, .03, m * s);
                wing.lineTo(-.04, m * s * .97); wing.lineTo(-.06, m * f * .5); wing.closePath();
            } else if (t.rear) {
                wing.moveTo(.08, m * f * .5); wing.lineTo(-.02, m * s * .97); wing.quadraticCurveTo(-.04, m * s, -.07, m * s);
                wing.lineTo(-.1, m * s * .95); wing.lineTo(-.12, m * f * .5); wing.closePath();
            } else {
                wing.moveTo(.165, m * f * .6); wing.lineTo(.12, m * f * 1.3); wing.lineTo(-.125, m * s * .95);
                wing.quadraticCurveTo(-.15, m * s, -.185, m * s); wing.lineTo(-.18, m * s * .93);
                wing.lineTo(-.095, m * s * .36); wing.lineTo(-.115, m * f * .6); wing.closePath();
            }
            const h = t.rear || t.prop ? .19 : t.engines === 4 ? .19 : .165;
            tail.moveTo(-.375, m * f * .4); tail.lineTo(-.46, m * h * .95); tail.quadraticCurveTo(-.475, m * h, -.5, m * h);
            tail.lineTo(-.495, m * h * .85); tail.lineTo(-.462, m * .012); tail.closePath();
        }
        body.moveTo(.5, 0);
        body.bezierCurveTo(.485, f * .75, .42, f, .36, f);
        body.lineTo(-.24, f);
        body.bezierCurveTo(-.36, f * .92, -.44, f * .4, -.505, f * .12);
        body.lineTo(-.505, -f * .12);
        body.bezierCurveTo(-.44, -f * .4, -.36, -f * .92, -.24, -f);
        body.lineTo(.36, -f);
        body.bezierCurveTo(.42, -f, .485, -f * .75, .5, 0);
        body.closePath();
        const engines = [];
        const pod = (x, y, l, w) => {
            const p = new Path2D();
            p.moveTo(x + l / 2, y - w * .42); p.quadraticCurveTo(x + l * .58, y, x + l / 2, y + w * .42);
            p.lineTo(x - l * .1, y + w * .5); p.lineTo(x - l / 2, y + w * .24); p.lineTo(x - l / 2, y - w * .24);
            p.lineTo(x - l * .1, y - w * .5); p.closePath();
            engines.push({ path: p, x, y, l, w });
        };
        if (!t.prop) for (const m of [1, -1]) {
            if (t.rear) pod(-.24, m * (f + .036), .13, .056);
            else if (t.engines === 4) { pod(.085, m * .19, .085, .046); pod(-.015, m * .345, .085, .046); }
            else pod(.095, m * s * .345, t.wake === 'H' ? .105 : .115, t.wake === 'H' ? .056 : .058);
        }
        return { wing, tail, body, engines, f, s, t };
    }

    const spriteCache = new Map();
    function sprite(type, livery, px, night) {
        const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
        const key = [type, livery, Math.round(px), night, dpr].join();
        if (spriteCache.has(key)) return spriteCache.get(key);
        const pad = 1.3;
        const size = Math.ceil(px * pad * dpr);
        const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
        const top = make();
        const ctx = top.getContext('2d');
        const g = shape(ctx, type);
        ctx.translate(size / 2, size / 2);
        ctx.scale(px * dpr, px * dpr);
        const line = 1 / px;

        for (const e of g.engines) {
            const m = ctx.createLinearGradient(0, e.y - e.w / 2, 0, e.y + e.w / 2);
            m.addColorStop(0, '#8d949b'); m.addColorStop(.45, '#f2f4f5'); m.addColorStop(1, '#7d848b');
            ctx.fillStyle = m; ctx.fill(e.path);
            ctx.fillStyle = '#22262a';
            ctx.beginPath(); ctx.ellipse(e.x + e.l * .5, e.y, e.l * .07, e.w * .4, 0, 0, 7); ctx.fill();
        }
        const w = ctx.createLinearGradient(.16, 0, -.18, 0);
        w.addColorStop(0, '#f4f6f7'); w.addColorStop(.12, '#d5dadd'); w.addColorStop(.72, '#c3c9ce'); w.addColorStop(1, '#9aa2a9');
        ctx.fillStyle = w; ctx.fill(g.wing);
        ctx.fillStyle = '#cfd5d9'; ctx.fill(g.tail);
        ctx.lineWidth = line * .8; ctx.strokeStyle = 'rgba(40,46,52,.38)'; ctx.stroke(g.wing); ctx.stroke(g.tail);
        if (!g.t.prop && !g.t.rear) {
            ctx.lineWidth = line; ctx.strokeStyle = 'rgba(40,46,52,.3)';
            for (const m of [1, -1]) {
                ctx.beginPath(); ctx.moveTo(-.075, m * g.f * 1.1); ctx.lineTo(-.06, m * g.s * .36); ctx.lineTo(-.145, m * g.s * .9); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-.115, m * g.s * .62); ctx.lineTo(-.095, m * g.s * .6); ctx.stroke();
            }
        }
        const b = ctx.createLinearGradient(0, -g.f, 0, g.f);
        b.addColorStop(0, '#a9b0b6'); b.addColorStop(.2, '#e9ecee'); b.addColorStop(.48, '#ffffff'); b.addColorStop(.8, '#e3e7e9'); b.addColorStop(1, '#9da5ab');
        ctx.fillStyle = b; ctx.fill(g.body);
        // tail colours on the aft fuselage and the fin
        ctx.save();
        ctx.clip(g.body);
        ctx.fillStyle = livery;
        ctx.globalAlpha = .92;
        ctx.beginPath(); ctx.moveTo(-.27, -.1); ctx.lineTo(-.33, 0); ctx.lineTo(-.27, .1); ctx.lineTo(-.55, .1); ctx.lineTo(-.55, -.1); ctx.fill();
        ctx.globalAlpha = 1;
        const shade = ctx.createLinearGradient(0, -g.f, 0, g.f);
        shade.addColorStop(0, 'rgba(0,0,0,.32)'); shade.addColorStop(.35, 'rgba(255,255,255,.16)'); shade.addColorStop(.6, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,.34)');
        ctx.fillStyle = shade; ctx.fillRect(-.55, -.1, .3, .2);
        ctx.fillStyle = '#1d2226';
        ctx.beginPath(); ctx.moveTo(.452, -g.f * .5); ctx.quadraticCurveTo(.474, 0, .452, g.f * .5); ctx.lineTo(.432, g.f * .62); ctx.quadraticCurveTo(.45, 0, .432, -g.f * .62); ctx.fill();
        ctx.restore();
        ctx.fillStyle = livery;
        ctx.beginPath(); ctx.moveTo(-.33, 0); ctx.lineTo(-.4, -.009); ctx.lineTo(-.52, -.0075); ctx.lineTo(-.52, .0075); ctx.lineTo(-.4, .009); ctx.fill();
        ctx.lineWidth = line * .7; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
        ctx.strokeStyle = 'rgba(40,46,52,.35)'; ctx.stroke(g.body);
        if (g.t.prop) {
            ctx.fillStyle = 'rgba(30,34,38,.28)'; ctx.fillRect(.49, -.1, .012, .2);
            ctx.fillStyle = '#22262a'; ctx.beginPath(); ctx.arc(.498, 0, .016, 0, 7); ctx.fill();
        }

        const under = make();
        const u = under.getContext('2d');
        u.drawImage(top, 0, 0);
        u.globalCompositeOperation = 'source-in';
        u.fillStyle = '#05080a'; u.fillRect(0, 0, size, size);

        if (night) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalCompositeOperation = 'source-atop';
            ctx.fillStyle = 'rgba(9,14,24,.56)'; ctx.fillRect(0, 0, size, size);
            ctx.globalCompositeOperation = 'source-over';
        }
        const out = { top, under, css: size / dpr, half: g.s, type: g.t };
        spriteCache.set(key, out);
        return out;
    }

    function glow(color, inner) {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const x = c.getContext('2d');
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, inner || '#fff'); g.addColorStop(.14, color); g.addColorStop(.4, color.replace(/[\d.]+\)$/, '.22)')); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        return c;
    }
    const LIGHT = {
        white: glow('rgba(255,244,214,.95)'), red: glow('rgba(255,58,48,.95)', '#ffd9d2'), green: glow('rgba(46,232,142,.95)', '#e4fff0'),
        blue: glow('rgba(64,120,255,.95)', '#d6e2ff'), amber: glow('rgba(255,190,60,.95)', '#fff3d2')
    };

    window.KDAir = { sprite, solve, schedule, firstCome, makeFleet, randomFleet, SEPARATION, TYPES, LIGHT, OPENING };

    const hero = document.querySelector('[data-airfield]');
    if (!hero) return;

    // ============================================================ the field
    const stage = hero.querySelector('.stage');
    const cGround = hero.querySelector('.field-ground');
    const cMove = hero.querySelector('.field-move');
    const cAir = hero.querySelector('.field-air');
    const xMove = cMove.getContext('2d');
    const xAir = cAir.getContext('2d');
    let F = null; // current geometry

    function rng(seed) {
        return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    }

    // Largest scale at which the apron stays clear of the name and the text.
    function geometry() {
        const copy = hero.querySelector('.hero-copy');
        const clear = copy.offsetTop + copy.offsetHeight + 8;
        let k = clamp(stage.clientWidth / 1440, .5, 1.3);
        let g = fieldAt(k);
        for (let i = 0; i < 24 && g.apronT < clear && k > .42; i++) { k *= .97; g = fieldAt(k); }
        return g;
    }
    function fieldAt(k) {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const g = { W, H, k };
        g.runwayH = 88 * k;
        g.runwayY = H - Math.max(18, 30 * k) - g.runwayH / 2;
        g.taxiW = 36 * k;
        g.taxiY = g.runwayY - g.runwayH / 2 - 54 * k - g.taxiW / 2;
        g.noseY = g.taxiY - g.taxiW / 2 - 14 * k;
        g.linkX = W - 58 * k;
        g.lineupX = W - 150 * k;
        g.keysX = W - 112 * k;
        // stands share the width that the strip bay leaves free
        const wide = W >= 1000;
        const left = wide ? Math.max(34, W * .026) : 10;
        const bay = hero.querySelector('.bay');
        const right = wide ? bay.offsetLeft - 34 : W - 10;
        g.apronL = -20; g.apronR = right + 18 * k;
        const spans = fleet.map(a => Math.max(TYPES[a.type].length * TYPES[a.type].span, 40));
        const sum = spans.reduce((a, b) => a + b, 0);
        const gap = 12 * k;
        g.p = Math.min(1.12 * k, (right - left - gap * (fleet.length - 1)) / sum);
        const slack = (right - left - sum * g.p) / fleet.length;
        let x = left + slack / 2;
        g.stands = fleet.map((a, i) => {
            const w = spans[i] * g.p;
            const len = TYPES[a.type].length * g.p;
            const s = { x: x + w / 2, y: g.noseY - len / 2, w, len };
            x += w + slack;
            return s;
        });
        g.apronT = g.noseY - 124 * g.p - 20 * k;
        g.speed = 190 * k;
        return g;
    }

    // Taxi route as short segments: stand, taxiway, holding point, line-up.
    function taxiRoute(g, s) {
        const pts = [];
        const push = (x, y) => pts.push([x, y]);
        const r = 30 * g.k;
        const arc = (cx, cy, a0, a1) => { for (let i = 1; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; push(cx + r * Math.cos(a), cy + r * Math.sin(a)); } };
        push(s.x, s.y);
        push(s.x, g.taxiY - r);
        arc(s.x + r, g.taxiY - r, Math.PI, Math.PI / 2);
        push(g.linkX - r, g.taxiY);
        arc(g.linkX - r, g.taxiY + r, -Math.PI / 2, 0);
        push(g.linkX, g.runwayY - r);
        arc(g.linkX - r, g.runwayY - r, 0, Math.PI / 2);
        push(g.lineupX, g.runwayY);
        let d = 0;
        const acc = [0];
        for (let i = 1; i < pts.length; i++) { d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(d); }
        return { pts, acc, length: d };
    }
    function along(route, d) {
        const { pts, acc } = route;
        let i = 1;
        while (i < pts.length - 1 && acc[i] < d) i++;
        const u = clamp((d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1), 0, 1);
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, a: Math.atan2(by - ay, bx - ax) };
    }

    // Take-off and climb, stepped once per aircraft and read back by time.
    function climbTrack(g, a, n) {
        const heavy = { J: 1, H: .9, M: .62, L: .4 }[a.wake];
        const liftX = g.lineupX - (g.W * .2 + heavy * g.W * .23);
        const turnTo = [1.6, 1.45, 1.95, 1.7, 1.55, .9, 1.8, 1.6][n % 8];
        const dt = 1 / 60;
        const track = [];
        let x = g.lineupX, y = g.runwayY, v = 0, h = Math.PI, alt = 0, bank = 0;
        const acc = 150 * g.k * (1.25 - heavy * .35) * (g.W < 700 ? 1.35 : 1);
        for (let i = 0; i < 60 * 14; i++) {
            v = Math.min(v + acc * dt, 380 * g.k * (g.W < 700 ? 1.2 : 1));
            if (x < liftX) {
                alt = Math.min(1, alt + dt * .36);
                const want = alt > .06 && h < Math.PI + turnTo ? .95 : 0;
                bank += (want - bank) * dt * 2.6;
                h += bank * dt;
            }
            x += Math.cos(h) * v * dt; y += Math.sin(h) * v * dt;
            track.push([x, y, h, alt, bank]);
            if (x < -220 || y < -220) break;
        }
        track.lift = track.findIndex(p => p[3] > 0);
        track.liftX = liftX;
        return track;
    }

    // ---------------------------------------------------------- static painting
    function paintGround() {
        const g = F, { W, H, k } = g;
        const night = isNight();
        const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
        cGround.width = W * dpr; cGround.height = H * dpr;
        const c = cGround.getContext('2d');
        c.scale(dpr, dpr);
        const rand = rng(31);
        const C = night
            ? { grass: '#0d1711', band: 'rgba(120,170,130,.028)', deep: 'rgba(0,0,0,.34)', shoulder: '#1b2120', asphalt: '#17191c', taxi: '#1c1f22', slab: '#24272a', joint: 'rgba(0,0,0,.4)', paint: 'rgba(214,220,222,.5)', yellow: 'rgba(214,168,16,.62)', stain: 'rgba(0,0,0,.2)' }
            : { grass: '#4b7040', band: 'rgba(214,236,150,.09)', deep: 'rgba(20,44,22,.2)', shoulder: '#8b8f86', asphalt: '#3b3f44', taxi: '#5b6065', slab: '#b4b6b1', joint: 'rgba(62,66,68,.32)', paint: '#f5f6f3', yellow: '#ffcb05', stain: 'rgba(48,50,52,.1)' };

        // grass, mown parallel to the runway
        c.fillStyle = C.grass; c.fillRect(0, 0, W, H);
        const band = 58 * k;
        for (let y = -band, i = 0; y < H + band; y += band, i++) if (i % 2) { c.fillStyle = C.band; c.fillRect(0, y, W, band); }
        for (let i = 0; i < 16; i++) {
            const x = rand() * W, y = rand() * H, r = (140 + rand() * 260) * k;
            const q = c.createRadialGradient(x, y, 0, x, y, r);
            q.addColorStop(0, i % 3 ? C.deep : C.band); q.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = q; c.globalAlpha = .5; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
        const tile = document.createElement('canvas');
        tile.width = tile.height = 220 * dpr;
        const t = tile.getContext('2d'); t.scale(dpr, dpr);
        for (let i = 0; i < 2600; i++) {
            t.fillStyle = rand() < .5 ? (night ? 'rgba(150,200,160,.05)' : 'rgba(226,244,170,.13)') : (night ? 'rgba(0,0,0,.2)' : 'rgba(18,42,20,.13)');
            t.fillRect(rand() * 220, rand() * 220, 1 + rand() * 2.4, .8);
        }
        const grain = c.createPattern(tile, 'repeat');
        if (grain && grain.setTransform) grain.setTransform(new DOMMatrix().scale(1 / dpr));
        c.fillStyle = grain; c.fillRect(0, 0, W, H);

        // pavement network
        const net = (extra) => {
            c.beginPath();
            c.moveTo(-40, g.taxiY); c.lineTo(g.linkX, g.taxiY); c.lineTo(g.linkX, g.runwayY);
            const ex = W * .3;
            c.moveTo(ex + 40 * k, g.runwayY); c.bezierCurveTo(ex - 60 * k, g.runwayY, ex - 80 * k, g.taxiY, ex - 200 * k, g.taxiY);
            const e2 = W * .62;
            c.moveTo(e2, g.runwayY); c.lineTo(e2, g.taxiY);
            c.lineWidth = g.taxiW + extra; c.lineJoin = 'round'; c.stroke();
        };
        const fillet = (x, y, sx, sy, r) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sx * r, y); c.quadraticCurveTo(x, y, x, y + sy * r); c.closePath(); c.fill(); };
        const rTop = g.runwayY - g.runwayH / 2, tBot = g.taxiY + g.taxiW / 2;

        // shoulders
        c.strokeStyle = C.shoulder; net(12 * k);
        c.fillStyle = C.shoulder; c.fillRect(-10, rTop - 6 * k, W + 20, g.runwayH + 12 * k);
        roundRect(c, g.apronL, g.apronT - 6 * k, g.apronR - g.apronL + 6 * k, g.taxiY - g.apronT, 16 * k); c.fill();

        // apron slabs
        c.fillStyle = C.slab;
        roundRect(c, g.apronL, g.apronT, g.apronR - g.apronL, g.taxiY - g.apronT, 12 * k); c.fill();
        c.save(); c.clip();
        for (let x = 0; x < g.apronR; x += 30 * k) for (let y = g.apronT; y < g.taxiY; y += 30 * k) {
            const q = rand();
            c.fillStyle = q < .5 ? `rgba(0,0,0,${(q * (night ? .12 : .05)).toFixed(3)})` : `rgba(255,255,255,${((q - .5) * (night ? .03 : .18)).toFixed(3)})`;
            c.fillRect(x, y, 30 * k, 30 * k);
        }
        c.strokeStyle = C.joint; c.lineWidth = .7; c.beginPath();
        for (let x = 0; x < g.apronR; x += 30 * k) { c.moveTo(x, g.apronT); c.lineTo(x, g.taxiY); }
        for (let y = g.apronT; y < g.taxiY; y += 30 * k) { c.moveTo(0, y); c.lineTo(g.apronR, y); }
        c.stroke();
        c.restore();

        // taxiways and runway
        c.strokeStyle = C.taxi; net(0);
        c.fillStyle = C.taxi;
        const hw = g.taxiW / 2;
        for (const x of [g.linkX, W * .62]) {
            fillet(x - hw, rTop, -1, -1, 24 * k); fillet(x - hw, tBot, -1, 1, 20 * k);
            if (x < W * .7) { fillet(x + hw, rTop, 1, -1, 24 * k); fillet(x + hw, tBot, 1, 1, 20 * k); }
        }
        c.fillStyle = C.asphalt; c.fillRect(-10, rTop, W + 20, g.runwayH);
        c.save(); c.beginPath(); c.rect(-10, rTop, W + 20, g.runwayH); c.clip();
        for (let i = 0; i < 130; i++) {
            const y = rTop + rand() * g.runwayH, x = rand() * W, l = (60 + rand() * 360) * k;
            c.fillStyle = rand() < .55 ? 'rgba(0,0,0,.055)' : 'rgba(255,255,255,.022)'; c.fillRect(x, y, l, (.8 + rand() * 3) * k);
        }
        // tyre rubber where arrivals touch down
        for (let i = 0; i < 80; i++) {
            const x = W - (300 + rand() * 420) * k, side = rand() < .5 ? -1 : 1;
            const y = g.runwayY + side * (6 + rand() * 13) * k;
            c.fillStyle = `rgba(8,9,11,${(.05 + rand() * .13).toFixed(3)})`; c.fillRect(x, y, (60 + rand() * 200) * k, (1.2 + rand() * 2) * k);
        }
        for (let x = 120 * k; x < W; x += 236 * k) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, rTop, 1, g.runwayH); }
        c.restore();

        // runway paint
        c.fillStyle = C.paint;
        c.fillRect(-10, rTop + 4 * k, g.keysX + 10 * k + 10, 2.6 * k); c.fillRect(-10, rTop + g.runwayH - 6.6 * k, g.keysX + 10 * k + 10, 2.6 * k);
        const keyL = 62 * k, bars = 6, step = (g.runwayH - 20 * k) / (bars * 2 + 1);
        for (let i = 0; i < bars * 2 + 1; i += 1) if (i !== bars && i % 2 === 0 || i === bars - 1 || i === bars + 1) {
            const y = rTop + 10 * k + i * step;
            if (i !== bars) c.fillRect(g.keysX - keyL, y, keyL, step * .82);
        }
        c.save();
        c.translate(g.keysX - keyL - 44 * k, g.runwayY); c.rotate(-Math.PI / 2);
        c.font = `800 ${50 * k}px Overpass, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(RUNWAY, 0, 3 * k);
        c.restore();
        for (let x = g.keysX - keyL - 104 * k; x > -80; x -= 92 * k) c.fillRect(x - 54 * k, g.runwayY - 1.6 * k, 54 * k, 3.2 * k);
        const aim = g.keysX - 390 * k;
        for (const m of [-1, 1]) {
            c.fillRect(aim - 78 * k, g.runwayY + m * 21 * k - 5.5 * k, 78 * k, 11 * k);
            for (let j = 0; j < 2; j++) for (let q = 0; q < 2 - j; q++) c.fillRect(aim - (230 + j * 150) * k, g.runwayY + m * (17 + q * 8) * k - 2.5 * k, 50 * k, 4.6 * k);
        }

        // taxi centrelines
        const yellow = (draw, w) => { c.beginPath(); draw(); c.strokeStyle = night ? 'rgba(0,0,0,.6)' : 'rgba(24,26,28,.55)'; c.lineWidth = w + 2.4 * k; c.stroke(); c.strokeStyle = C.yellow; c.lineWidth = w; c.stroke(); };
        const r = 30 * k;
        yellow(() => {
            c.moveTo(-10, g.taxiY); c.lineTo(g.linkX - r, g.taxiY); c.arcTo(g.linkX, g.taxiY, g.linkX, g.taxiY + r, r);
            c.lineTo(g.linkX, g.runwayY - r); c.arcTo(g.linkX, g.runwayY, g.linkX - r, g.runwayY, r); c.lineTo(g.linkX - 60 * k, g.runwayY);
        }, 2 * k);
        yellow(() => { for (const s of g.stands) { c.moveTo(s.x, g.noseY - s.len); c.lineTo(s.x, g.taxiY - r); c.quadraticCurveTo(s.x, g.taxiY, s.x + r, g.taxiY); } }, 1.8 * k);
        // stand numbers and stop bars
        c.fillStyle = C.yellow; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        g.stands.forEach((s, i) => {
            c.fillRect(s.x - 9 * k, g.noseY + 2 * k, 18 * k, 2.4 * k);
            if (k > .7) { c.font = `800 ${13 * k}px Overpass, sans-serif`; c.fillText(String(i + 1), s.x + 17 * k, g.noseY + 9 * k); }
        });
        // red clearance lines between stands
        c.strokeStyle = night ? 'rgba(170,40,48,.5)' : 'rgba(200,16,46,.72)'; c.lineWidth = 1.6 * k; c.beginPath();
        for (let i = 0; i < g.stands.length - 1; i++) {
            const a = g.stands[i], b = g.stands[i + 1], x = (a.x + a.w / 2 + b.x - b.w / 2) / 2;
            c.moveTo(x, g.apronT + 12 * k); c.lineTo(x, g.noseY - 4 * k);
        }
        c.stroke();
        // holding position before the runway
        const hy = rTop - 20 * k;
        c.strokeStyle = C.yellow; c.lineWidth = 1.8 * k;
        for (const [dy, dash] of [[0, []], [4, []], [8, [4 * k, 3 * k]], [12, [4 * k, 3 * k]]]) {
            c.setLineDash(dash); c.beginPath(); c.moveTo(g.linkX - hw, hy + (dy - 4) * k); c.lineTo(g.linkX + hw, hy + (dy - 4) * k); c.stroke();
        }
        c.setLineDash([]);
        // mandatory sign at the hold, readable
        const sx = g.linkX - hw - 38 * k, sy = hy - 12 * k;
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(sx + 3 * k, sy + 4 * k, 30 * k, 17 * k);
        c.fillStyle = '#c8102e'; c.fillRect(sx, sy, 30 * k, 17 * k);
        c.fillStyle = '#fff'; c.font = `800 ${13 * k}px Overpass, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(RUNWAY, sx + 15 * k, sy + 9.6 * k);

        // ground equipment
        const box = (x, y, w, h, col, roof) => {
            c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(x + 2.4 * k, y + 3.4 * k, w, h);
            c.fillStyle = col; c.fillRect(x, y, w, h); c.fillStyle = roof; c.fillRect(x + 1.4 * k, y + 1.4 * k, w - 2.8 * k, h * .3);
            if (night) { c.fillStyle = 'rgba(6,10,18,.45)'; c.fillRect(x, y, w, h); }
        };
        g.stands.forEach((s, i) => {
            if (s.len < 50 * g.p) return;
            const x = s.x + s.w * .3;
            if (i % 2) { box(x, g.noseY - s.len * .3, 7 * k, 17 * k, '#f2f3f1', '#22262a'); }
            else { box(x - 2 * k, g.noseY - s.len * .22, 9 * k, 12 * k, '#ffcb05', '#22262a'); box(x + 9 * k, g.noseY - s.len * .24, 7 * k, 7 * k, '#dfe2e2', '#8a9096'); }
        });

        if (night) paintLights(c, g, rTop);
        else {
            const sun = c.createLinearGradient(0, 0, W * .8, H);
            sun.addColorStop(0, 'rgba(255,246,206,.13)'); sun.addColorStop(.5, 'rgba(255,246,206,0)'); sun.addColorStop(1, 'rgba(12,28,30,.2)');
            c.fillStyle = sun; c.fillRect(0, 0, W, H);
        }
    }

    function paintLights(c, g, rTop) {
        const { W, k } = g;
        const put = (img, x, y, d) => c.drawImage(img, x - d / 2, y - d / 2, d, d);
        c.globalCompositeOperation = 'lighter';
        // apron floodlights
        for (let x = 40 * k; x < g.apronR; x += 190 * k) {
            const y = g.apronT + 4 * k, r = 190 * k;
            const q = c.createRadialGradient(x, y, 0, x, y + 40 * k, r);
            q.addColorStop(0, 'rgba(255,214,150,.34)'); q.addColorStop(.35, 'rgba(255,200,130,.13)'); q.addColorStop(1, 'rgba(255,200,130,0)');
            c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2.4);
            put(LIGHT.white, x, y, 26 * k);
        }
        for (let x = g.keysX; x > -20; x -= 58 * k) { put(LIGHT.white, x, rTop - 3 * k, 17 * k); put(LIGHT.white, x, rTop + g.runwayH + 3 * k, 17 * k); }
        for (let y = rTop + 4 * k; y < rTop + g.runwayH; y += 8.4 * k) put(LIGHT.green, g.keysX + 8 * k, y, 15 * k);
        for (let x = g.keysX - 40 * k; x > -20; x -= 58 * k) put(LIGHT.white, x, g.runwayY, 9 * k);
        const edge = g.taxiW / 2 + 3 * k;
        for (let x = 20 * k; x < g.linkX - 20 * k; x += 46 * k) {
            if (x > g.apronR) put(LIGHT.blue, x, g.taxiY - edge, 15 * k);
            const joins = [W * .3 - 78 * k, W * .3 - 110 * k, W * .62];
            if (!joins.some(j => Math.abs(x - j) < 42 * k)) put(LIGHT.blue, x, g.taxiY + edge, 15 * k);
        }
        for (let y = g.taxiY + 8 * k; y < rTop - 6 * k; y += 30 * k) put(LIGHT.blue, g.linkX + edge, y, 15 * k);
        for (let x = 8 * k; x < g.linkX - 30 * k; x += 24 * k) put(LIGHT.green, x, g.taxiY, 10 * k);
        for (let y = g.taxiY + 30 * k; y < g.runwayY - 24 * k; y += 20 * k) put(LIGHT.green, g.linkX, y, 10 * k);
        for (let i = -2; i <= 2; i++) put(LIGHT.red, g.linkX + i * 8 * k, rTop - 26 * k, 14 * k);
        for (let i = 0; i < 4; i++) put(i < 2 ? LIGHT.white : LIGHT.red, g.keysX - 392 * k, rTop - (12 + i * 9) * k, 15 * k);
        c.globalCompositeOperation = 'source-over';
    }

    function roundRect(c, x, y, w, h, r) {
        c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }

    // ============================================================ playback
    const SECONDS_PER_MINUTE = 2.9;
    let fleet = makeFleet(OPENING);
    let order = firstCome(fleet);
    let best = solve(fleet);
    let plan = schedule(order, fleet);
    let runs = [];
    let clock = 0, clockEnd = 0, clockStart = 0;
    let fade = 1;
    let lit = -1;
    let held = false;      // traffic waits on the stands while the visitor sorts the strips
    let dirtyMove = [], dirtyAir = [];

    function rebuildRuns() {
        const rank = [];
        order.forEach((id, n) => { rank[id] = n; });
        runs = fleet.map((a, i) => {
            const route = taxiRoute(F, F.stands[i]);
            const taxi = route.length / F.speed;             // seconds on screen
            return { route, taxi, off: plan.off[i] * SECONDS_PER_MINUTE, ready: a.ready * SECONDS_PER_MINUTE, track: climbTrack(F, a, rank[i] + i), rank: rank[i] };
        });
        clockStart = Math.min(...runs.map(r => r.off - r.taxi)) - 1.1;
        clockEnd = Math.max(...runs.map(r => r.off)) + 7.5;
    }
    function restart() { rebuildRuns(); clock = clockStart; fade = 0; }

    function place(i, t) {
        const r = runs[i], s = F.stands[i];
        const go = r.off - r.taxi;
        if (t <= go) return { x: s.x, y: s.y, a: Math.PI / 2, alt: 0, phase: 'stand', wait: Math.max(0, t - (r.ready - r.taxi)) / SECONDS_PER_MINUTE };
        if (t < r.off) {
            let u = (t - go) / r.taxi;
            // pull away from the stand gently and brake into the line-up
            const e = .1;
            u = u < e ? u * u / (2 * e) : u > 1 - e ? 1 - e - (1 - u) * (1 - u) / (2 * e) : u - e / 2;
            const v = clamp(u / (1 - e), 0, 1);
            const p = along(r.route, v * r.route.length);
            const q = along(r.route, Math.min(r.route.length, v * r.route.length + 16 * F.k));
            const o = along(r.route, Math.max(0, v * r.route.length - 16 * F.k));
            const a = v * r.route.length < 20 ? Math.PI / 2 : Math.atan2(q.y - o.y, q.x - o.x);
            return { x: p.x, y: p.y, a, alt: 0, phase: 'taxi' };
        }
        const step = (t - r.off) * 60;
        const j = Math.floor(step);
        if (j >= r.track.length - 1) return null;
        const p = r.track[j], n = r.track[j + 1], w = step - j;
        return { x: p[0] + (n[0] - p[0]) * w, y: p[1] + (n[1] - p[1]) * w, a: p[2], alt: p[3], bank: p[4], phase: p[3] > 0 ? 'air' : 'roll' };
    }

    function size(canvas) {
        const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
        canvas.width = F.W * dpr; canvas.height = F.H * dpr;
        canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawPlane(c, a, p, night, dirty, now) {
        const len = TYPES[a.type].length * F.p;
        const big = 1 + p.alt * .8;
        const sp = sprite(a.type, a.livery, len * (len < 60 ? 1.6 : 1.5), night);
        const d = sp.css / (len < 60 ? 1.6 : 1.5) * big;
        const sh = 2.4 * F.k + p.alt * 92 * F.k;
        c.save();
        c.globalAlpha = (night ? .42 : .34) * (1 - p.alt * .42);
        c.translate(p.x + sh * .72, p.y + sh); c.rotate(p.a);
        c.scale(1, 1 - Math.abs(p.bank || 0) * .22);
        c.drawImage(sp.under, -d / 2, -d / 2, d, d);
        c.restore();
        c.save();
        c.globalAlpha = p.phase === 'stand' ? fade : 1;
        c.translate(p.x, p.y); c.rotate(p.a);
        c.scale(1, 1 - Math.abs(p.bank || 0) * .22);
        c.drawImage(sp.top, -d / 2, -d / 2, d, d);
        if (night) {
            c.globalCompositeOperation = 'lighter';
            const L = len * big, tip = sp.half * L, q = 15 * F.k * big;
            const spot = (img, x, y, s) => c.drawImage(img, x - s / 2, y - s / 2, s, s);
            if (p.phase !== 'stand') {
                spot(LIGHT.red, -.13 * L, -tip, q); spot(LIGHT.green, -.13 * L, tip, q); spot(LIGHT.white, -.5 * L, 0, q * .8);
                const beam = c.createLinearGradient(.45 * L, 0, .45 * L + 120 * F.k, 0);
                beam.addColorStop(0, `rgba(255,246,214,${p.phase === 'taxi' ? .3 : .42})`); beam.addColorStop(1, 'rgba(255,246,214,0)');
                c.fillStyle = beam; c.beginPath(); c.moveTo(.46 * L, 0); c.lineTo(.46 * L + 120 * F.k, -30 * F.k); c.lineTo(.46 * L + 120 * F.k, 30 * F.k); c.fill();
                if (now % 1.1 < .09) { spot(LIGHT.white, -.14 * L, -tip, q * 2.2); spot(LIGHT.white, -.14 * L, tip, q * 2.2); }
            }
            if (now % 1.3 > 1.18 && p.phase !== 'stand') spot(LIGHT.red, 0, 0, q * 2);
        }
        c.restore();
        const pad = d * .75 + sh + 130 * (night ? F.k : 0);
        dirty.push([p.x - pad, p.y - pad, pad * 2, pad * 2]);
    }

    function wake(c, i, t, dirty) {
        const a = fleet[i], r = runs[i];
        if (a.wake !== 'J' && a.wake !== 'H') return;
        const hold = (a.wake === 'J' ? 3 : 2) * SECONDS_PER_MINUTE;
        const since = t - r.off;
        if (since < 0 || since > hold) return;
        const lift = r.track.lift / 60;
        if (since < lift) return;
        const u = (since - lift) / (hold - lift);
        const n = 7, y = F.runwayY;
        c.save();
        c.strokeStyle = isNight() ? '#b9d4ff' : '#ffffff'; c.lineWidth = 1.7 * F.k; c.lineCap = 'round';
        for (let j = 0; j < n; j++) {
            const reach = (since - lift) * 5 - j;
            if (reach < 0) continue;
            const x = r.track.liftX - j * 54 * F.k;
            if (x < -30) break;
            c.globalAlpha = Math.max(0, (1 - u) * .62 * Math.min(1, reach));
            for (const m of [1, -1]) {
                const R = (8 + 11 * u) * F.k, cy = y + m * (17 + 17 * u) * F.k;
                c.beginPath();
                for (let q = 0; q <= 22; q++) {
                    const z = q / 22, an = z * 8.6 * m + t * 4.2 * m, rr = R * z;
                    const px = x + Math.cos(an) * rr, py = cy + Math.sin(an) * rr;
                    if (q) c.lineTo(px, py); else c.moveTo(px, py);
                }
                c.stroke();
            }
        }
        c.restore();
        dirty.push([-10, y - 60 * F.k, r.track.liftX + 60 * F.k, 120 * F.k]);
    }

    function label(c, a, i, p, dirty) {
        const small = F.k < .78;     // no room for callsigns, only the chip
        const s = F.stands[i];
        const y = labelY(s);
        c.save();
        c.globalAlpha = fade;
        c.font = '700 11.5px "B612 Mono", ui-monospace, monospace'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        // on hold the chip shows the place in the queue, otherwise the minutes waited
        const wait = Math.floor(p.wait || 0);
        const chip = held ? String(runs[i].rank + 1) : wait > 0 ? '+' + wait : '';
        const w1 = small ? 0 : c.measureText(a.call).width;
        const w2 = chip ? c.measureText(chip).width + 9 : 0;
        const gap = w1 && w2 ? 5 : 0;
        const x0 = s.x - (w1 + gap + w2) / 2;
        if (w1) { c.fillStyle = isNight() ? '#e6e8e4' : '#15171a'; c.fillText(a.call, x0, y); }
        if (w2) {
            c.fillStyle = held ? '#ffcb05' : '#c8102e'; roundRect(c, x0 + w1 + gap, y - 11.5, w2, 15, 2); c.fill();
            c.fillStyle = held ? '#15171a' : '#fff'; c.fillText(chip, x0 + w1 + gap + 4.5, y);
        }
        c.restore();
        dirty.push([s.x - 56, y - 16, 112, 24]);
    }
    function labelY(s) { return Math.max(F.apronT + 13, s.y - s.len / 2 - 5); }

    function render(now) {
        const night = isNight();
        for (const [c, list] of [[xMove, dirtyMove], [xAir, dirtyAir]]) for (const [x, y, w, h] of list) c.clearRect(x - 2, y - 2, w + 4, h + 4);
        dirtyMove = []; dirtyAir = [];
        fleet.forEach((_, i) => wake(xMove, i, clock, dirtyMove));
        fleet.forEach((a, i) => {
            const p = place(i, clock);
            if (!p) return;
            if (p.phase === 'stand') label(xMove, a, i, p, dirtyMove);
            if (i === lit) {
                const R = TYPES[a.type].length * F.p * .62;
                xMove.save(); xMove.strokeStyle = '#ffcb05'; xMove.lineWidth = 3; xMove.setLineDash([9, 6]); xMove.lineDashOffset = -now * 22;
                xMove.beginPath(); xMove.arc(p.x, p.y, R, 0, 7); xMove.stroke(); xMove.restore();
                dirtyMove.push([p.x - R - 5, p.y - R - 5, R * 2 + 10, R * 2 + 10]);
            }
            drawPlane(p.phase === 'air' ? xAir : xMove, a, p, night, p.phase === 'air' ? dirtyAir : dirtyMove, now);
        });
    }

    let last = 0, running = false, visible = true;
    function frame(ms) {
        if (!running) return;
        const now = ms / 1000;
        const dt = Math.min(.05, now - last);
        last = now;
        if (!held) clock += dt;
        fade = Math.min(1, fade + dt * 2.4);
        if (clock > clockEnd) finish();
        render(now);
        requestAnimationFrame(frame);
    }
    function wakeUp() {
        const should = visible && !document.hidden && !reduced;
        if (should && !running) { running = true; last = performance.now() / 1000; requestAnimationFrame(frame); }
        if (!should) running = false;
    }

    function layout() {
        F = geometry();
        size(cMove); size(cAir);
        dirtyMove = []; dirtyAir = [];
        paintGround();
        rebuildRuns();
        if (held) clock = clockStart;
        if (!running) { fade = 1; clock = reduced ? clockStart : clock || clockStart; render(0); }
    }

    // ============================================================ the strip bay
    const list = hero.querySelector('.strips');
    const verdict = hero.querySelector('[data-verdict]');
    const live = hero.querySelector('[data-live]');
    const runBtn = hero.querySelector('[data-run]');
    const scores = {};
    hero.querySelectorAll('[data-mode]').forEach(b => { scores[b.dataset.mode] = b; });
    const hhmm = m => '09' + String(m).padStart(2, '0');
    let mode = 'fcfs';     // fcfs, best or you: whose order is on the bay
    let yours = null;      // the visitor's order, once there is one

    function buildStrips() {
        list.replaceChildren(...fleet.map((a, i) => {
            const li = document.createElement('li');
            li.className = 'strip';
            li.dataset.id = i;
            li.tabIndex = 0;
            li.style.setProperty('--tail', a.livery);
            li.innerHTML = '<span class="s-grip" aria-hidden="true"></span><span class="s-call"></span><span class="s-type"><b></b><i></i></span>' +
                '<span class="s-time s-ready"></span><span class="s-time s-off"></span><span class="s-wait"><b></b></span>';
            li.querySelector('.s-call').textContent = a.call;
            li.querySelector('.s-type b').textContent = a.type;
            li.querySelector('.s-type i').textContent = a.wake;
            li.querySelector('.s-ready').textContent = hhmm(a.ready);
            li.addEventListener('pointerenter', () => { lit = i; if (!running) render(0); });
            li.addEventListener('pointerleave', () => { lit = -1; if (!running) render(0); });
            li.addEventListener('focus', () => { lit = i; });
            li.addEventListener('blur', () => { lit = -1; });
            li.addEventListener('keydown', e => {
                const move = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
                if (!move) return;
                e.preventDefault();
                const at = order.indexOf(i), to = clamp(at + move, 0, order.length - 1);
                if (at === to) return;
                const next = order.slice();
                next.splice(at, 1); next.splice(to, 0, i);
                stopStory();
                setOrder(next, 'you');
                li.focus({ preventScroll: true });
            });
            li.addEventListener('pointerdown', e => startDrag(e, li, i));
            return li;
        }));
    }

    const rows = () => order.map(id => list.querySelector(`[data-id="${id}"]`));

    function showOrder(animate) {
        const nodes = rows();
        const before = animate && !reduced ? new Map(nodes.map(n => [n, n.offsetTop])) : null;
        const maxWait = Math.max(6, ...fleet.map((a, i) => plan.off[i] - a.ready));
        nodes.forEach((n, k) => {
            list.append(n);
            const i = +n.dataset.id, a = fleet[i], wait = plan.off[i] - a.ready;
            n.querySelector('.s-off').textContent = hhmm(plan.off[i]);
            n.querySelector('.s-wait b').textContent = wait ? '+' + wait : '0';
            n.style.setProperty('--wait', (wait / maxWait).toFixed(3));
            n.classList.toggle('is-late', wait > 0);
            n.setAttribute('aria-label', `${k + 1}. ${a.call}, ${TYPES[a.type].name}, ${WAKE_NAME[a.wake]}. Ready ${hhmm(a.ready)}, takes off ${hhmm(plan.off[i])}, waits ${wait} min. Use the up and down arrow keys to move it.`);
        });
        if (before) nodes.forEach((n, k) => {
            const dy = before.get(n) - n.offsetTop;
            if (dy) n.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 620, delay: k * 26, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
        });
    }

    // The three totals side by side. `mine` is the visitor's total, live during a drag.
    function showScores(mine) {
        const fcfs = schedule(firstCome(fleet), fleet).total;
        const total = { fcfs, best: best.total, you: mine };
        const max = Math.max(fcfs, mine || 0);
        for (const key of Object.keys(scores)) {
            const b = scores[key], n = total[key];
            b.setAttribute('aria-pressed', String(key === mode));
            b.style.setProperty('--v', n == null ? 0 : (n / max).toFixed(4));
            b.querySelector('b').textContent = n == null ? '' : n;
            b.classList.toggle('is-empty', n == null);
            b.setAttribute('aria-label', `${b.querySelector('span').textContent}: ${n == null ? 'not tried yet' : n + ' minutes of waiting'}`);
        }
        const over = mine == null ? null : mine - best.total;
        verdict.textContent = mode !== 'you' || over == null ? 'Best order: proven the best of all 40,320.'
            : over === 0 ? 'You found it. No order of these eight does better.'
            : `${over} ${over === 1 ? 'minute' : 'minutes'} more than the best of 40,320 orders.`;
        hero.classList.toggle('is-match', mode === 'you' && over === 0);
    }
    function showRun() {
        runBtn.hidden = reduced;
        runBtn.classList.toggle('is-ready', mode === 'you' && held);
        runBtn.textContent = mode !== 'you' ? 'Set your own order' : held ? 'Run my order' : 'Stop and change it';
        hero.classList.toggle('is-held', held);
    }

    function setOrder(next, source, options) {
        const o = options || {};
        order = next;
        mode = source;
        plan = schedule(order, fleet);
        if (source === 'you') yours = order.slice();
        held = source === 'you' && !o.run && !reduced;
        if (!o.keep) showOrder(!o.still);
        showScores(yours ? schedule(yours, fleet).total : null);
        showRun();
        if (source === 'you') live.textContent = `Your order waits ${plan.total} minutes in total. ${verdict.textContent}`;
        if (!F || o.quiet) return;
        const parked = held && clock <= clockStart;
        if (running && !parked) restart(); else { rebuildRuns(); clock = clockStart; if (!running) render(0); }
        if (o.run) { clock = clockStart + .6; fade = 1; }
    }

    // Everyone has left. The visitor's order goes back on hold for another try;
    // until someone touches the bay, the two standard orders take turns.
    function finish() {
        if (mode === 'you') setOrder(order, 'you', { still: true });
        else if (touring) setOrder(mode === 'best' ? firstCome(fleet) : best.order.slice(), mode === 'best' ? 'fcfs' : 'best');
        else restart();
    }

    // drag to reorder (mouse, pen and touch on the grip)
    function startDrag(e, li, id) {
        if (e.button) return;
        if (e.pointerType === 'touch' && !e.target.closest('.s-grip')) return;
        e.preventDefault();
        stopStory();
        li.focus({ preventScroll: true });
        li.setPointerCapture(e.pointerId);
        const h = li.offsetHeight + parseFloat(getComputedStyle(list).rowGap || 0);
        const from = order.indexOf(id);
        const y0 = e.clientY;
        let to = from, moving = false;
        const nodes = rows();
        const swap = () => { const next = order.slice(); next.splice(from, 1); next.splice(to, 0, id); return next; };
        const move = ev => {
            if (!moving) {
                if (Math.abs(ev.clientY - y0) < 4) return;
                moving = true;
                li.classList.add('is-held');
                if (mode !== 'you' || !held) setOrder(order, 'you', { still: true, keep: true });
            }
            const before = to;
            const dy = clamp(ev.clientY - y0, -from * h - 8, (order.length - 1 - from) * h + 8);
            li.style.transform = `translateY(${dy}px) rotate(.6deg)`;
            to = clamp(Math.round(from + dy / h), 0, order.length - 1);
            nodes.forEach((n, k) => {
                if (n === li) return;
                const shift = k > from && k <= to ? -h : k < from && k >= to ? h : 0;
                n.style.transform = shift ? `translateY(${shift}px)` : '';
            });
            if (to !== before) showScores(schedule(swap(), fleet).total);
        };
        const end = ev => {
            li.removeEventListener('pointermove', move);
            li.removeEventListener('pointerup', end);
            li.removeEventListener('pointercancel', end);
            li.classList.remove('is-held');
            list.classList.add('is-dropping');
            nodes.forEach(n => { n.style.transform = ''; });
            requestAnimationFrame(() => list.classList.remove('is-dropping'));
            if (!moving) return;
            if (to === from || ev.type === 'pointercancel') { showScores(schedule(order, fleet).total); return; }
            setOrder(swap(), 'you', { still: true });
            li.focus({ preventScroll: true });
        };
        li.addEventListener('pointermove', move);
        li.addEventListener('pointerup', end);
        li.addEventListener('pointercancel', end);
    }

    let story = 0, touring = true;
    function stopStory() { clearTimeout(story); touring = false; }
    function startStory() { touring = true; story = setTimeout(() => setOrder(best.order.slice(), 'best'), 2600); }
    scores.fcfs.addEventListener('click', () => { stopStory(); setOrder(firstCome(fleet), 'fcfs'); });
    scores.best.addEventListener('click', () => { stopStory(); setOrder(best.order.slice(), 'best'); });
    scores.you.addEventListener('click', () => { stopStory(); setOrder((yours || order).slice(), 'you'); });
    runBtn.addEventListener('click', () => {
        stopStory();
        setOrder((yours && mode !== 'you' ? yours : order).slice(), 'you', { run: mode === 'you' && held });
    });
    hero.querySelector('[data-new]').addEventListener('click', () => {
        stopStory();
        fleet = randomFleet(); best = solve(fleet); yours = null; held = false;
        order = firstCome(fleet); plan = schedule(order, fleet);
        buildStrips(); layout(); setOrder(order, 'fcfs', { still: true });
        if (!reduced) startStory();
    });

    // ============================================================ start
    buildStrips();
    setOrder(firstCome(fleet), 'fcfs', { still: true, quiet: true });
    layout();
    restart();
    if (reduced) { fade = 1; setOrder(best.order.slice(), 'best', { still: true }); }
    else startStory();
    wakeUp();

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); });
    new MutationObserver(() => { paintGround(); if (!running) { xMove.clearRect(0, 0, F.W, F.H); render(0); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let resizeTimer = 0, seenW = stage.clientWidth, seenH = stage.clientHeight;
    new ResizeObserver(() => {
        if (stage.clientWidth === seenW && Math.abs(stage.clientHeight - seenH) < 2) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { seenW = stage.clientWidth; seenH = stage.clientHeight; layout(); }, 120);
    }).observe(stage);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; wakeUp(); }).observe(stage);
    document.addEventListener('visibilitychange', wakeUp);

    // for tests: put the playback at a given second
    window.KDAir.debug = { set: s => { running = false; clock = s; fade = 1; render(s); }, range: () => [clockStart, clockEnd], field: () => F, state: () => ({ order, fleet, best, plan, mode, held, clock }) };
})();
