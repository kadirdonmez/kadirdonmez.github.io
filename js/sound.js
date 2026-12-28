// ------------------------------------------------------------
// The sound of the career journey. Off until a visitor turns it on.
// Engines, wind, tyres, birds, surf and insects are made here from
// noise and oscillators and follow the aircraft; only the clearances
// on the radio are small files (audio/), loaded one at a time.
// ------------------------------------------------------------
const { sin, PI, min, max, random, floor, abs } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const RADIO = new URL('../audio/', import.meta.url).href;

export function sound(context) {
    const C = context || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
    const rate = C.sampleRate, live = !context;

    // ---------------------------------------------------------- the desk
    const out = C.createGain(), limit = C.createDynamicsCompressor(), scene = C.createGain(), veil = C.createBiquadFilter(), hall = C.createConvolver(), wet = C.createGain(), voice = C.createGain();
    out.gain.value = live ? 0 : .9; limit.threshold.value = -15; limit.knee.value = 14; limit.ratio.value = 5; limit.attack.value = .006; limit.release.value = .25;
    veil.type = 'lowpass'; veil.frequency.value = 18000; veil.Q.value = .3; wet.gain.value = .5; voice.gain.value = .62;
    scene.connect(veil); veil.connect(limit); wet.connect(hall); hall.connect(veil); voice.connect(limit); limit.connect(out); out.connect(C.destination);
    // an open airfield: early echoes from the buildings, then a long soft tail
    { const n = floor(rate * 2.2), b = C.createBuffer(2, n, rate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const t = i / n; low += ((random() * 2 - 1) - low) * lerp(.7, .12, t); d[i] = low * Math.pow(1 - t, 3.4) * .5; } for (const [ms, g] of [[61, .5], [97, .36], [143, .28], [211, .2]]) d[floor(rate * (ms + c * 7) / 1000)] += g; } hall.buffer = b; }

    // loops of noise without a seam
    const noise = (seconds, tilt) => { const n = floor(rate * seconds), f = floor(rate * .5), b = C.createBuffer(2, n, rate); for (let c = 0; c < 2; c++) { const x = new Float32Array(n + f); let a0 = 0, a1 = 0, a2 = 0, br = 0, top = 0; for (let i = 0; i < n + f; i++) { const w = random() * 2 - 1; if (tilt === 0) x[i] = w * .5; else if (tilt === 1) { a0 = .99765 * a0 + w * .099; a1 = .963 * a1 + w * .2965; a2 = .57 * a2 + w * 1.0527; x[i] = (a0 + a1 + a2 + w * .1848) * .13; } else { br = br * .9975 + w * .05; x[i] = br; } top = max(top, abs(x[i])); } const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const u = i < f ? i / f : 1; d[i] = (x[i] * Math.sqrt(u) + (i < f ? x[n + i] * Math.sqrt(1 - u) : 0)) / top; } } return b; };
    const WHITE = noise(5, 0), PINK = noise(9, 1), BROWN = noise(11, 2);
    const filter = (type, f, q) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7; return b; };
    const gain = (v, to) => { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const chain = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[n.length - 1]; };
    const loop = (buffer, speed) => { const s = C.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = speed || 1; s.start(0, random() * buffer.duration); return s; };
    const layer = (buffer, filters, to, speed) => { const g = gain(0, to || scene); chain(loop(buffer, speed), ...filters, g); return { g: g.gain, f: filters.map(x => x.frequency) }; };
    const go = (p, v, tc) => p.setTargetAtTime(v, C.currentTime, tc || .12);

    // ---------------------------------------------------------- engines: core rumble, jet, fan
    const rumble = layer(BROWN, [filter('lowpass', 120, .6)]), roar = layer(PINK, [filter('bandpass', 420, .45), filter('lowpass', 2600)]), tear = layer(PINK, [filter('bandpass', 1500, .7)], scene, 1.3), hiss = layer(WHITE, [filter('highpass', 3200, .5), filter('lowpass', 9000)]);
    // the crackle of a jet at full power: slow, uneven swells
    const swell = C.createGain(); { const l = loop(BROWN, .05), g = gain(.30); chain(l, g); g.connect(swell.gain); }
    const fans = [-.35, .35].map((pan, i) => { const p = C.createStereoPanner(); p.pan.value = pan; const g = gain(0, p); p.connect(scene); p.connect(wet); const tones = [[1, .5, 'triangle'], [2.01, .16, 'sine'], [.5, .20, 'sawtooth']].map(([k, a, type]) => { const o = C.createOscillator(); o.type = type; o.frequency.value = 300; const l = filter('lowpass', 3200), v = gain(a, g); chain(o, l, v); o.start(); return { o, k }; }); const lfo = C.createOscillator(); lfo.frequency.value = .21 + i * .08; const d = gain(5); lfo.connect(d); d.connect(tones[0].o.detune); lfo.start(); return { g: g.gain, tones, off: 1 + i * .0075 }; });
    const buzz = (() => { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 80; const g = gain(0, scene); chain(o, filter('bandpass', 760, 1.1), g); o.start(); return { g: g.gain, f: o.frequency }; })();

    // ---------------------------------------------------------- air, tyres, the auxiliary power unit at the gate
    const wind = layer(PINK, [filter('bandpass', 520, .6)], scene, .8), rush = layer(WHITE, [filter('bandpass', 1500, .5)], scene, .7), tyres = layer(BROWN, [filter('lowpass', 210, .8)], scene, 1.6), apu = layer(PINK, [filter('bandpass', 980, .8)], scene, 1.1);
    const hum = (() => { const g = gain(0, scene); for (const [f, a] of [[398, .5], [796, .22], [1201, .1]]) { const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = f; chain(o, gain(a, g)); o.start(); } return g.gain; })();

    // ---------------------------------------------------------- places
    const surf = layer(PINK, [filter('lowpass', 700)], scene, .7), wash = layer(WHITE, [filter('bandpass', 1900, .4)], scene, .6), breeze = layer(PINK, [filter('bandpass', 330, .5)], scene, .5);
    const insects = (() => { const g = gain(0, scene), beat = gain(.5, g); chain(loop(WHITE), filter('bandpass', 5200, 9), beat); const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = 23; chain(o, gain(.5)).connect(beat.gain); o.start(); const g2 = gain(.6, g), b2 = gain(.5, g2); chain(loop(WHITE, .9), filter('bandpass', 3900, 14), b2); const o2 = C.createOscillator(); o2.frequency.value = .37; chain(o2, gain(.5)).connect(b2.gain); o2.start(); return g.gain; })();
    const crickets = (() => { const g = gain(0, scene), a = gain(0, g), o = C.createOscillator(), m = C.createOscillator(), s = C.createOscillator(); o.frequency.value = 4350; m.type = 'square'; m.frequency.value = 27; s.type = 'square'; s.frequency.value = 1.35; const b = gain(0, a); o.connect(b); chain(m, gain(.5)).connect(b.gain); chain(s, gain(.5)).connect(a.gain); a.gain.value = .5; b.gain.value = .5; o.start(); m.start(); s.start(); return g.gain; })();

    // ---------------------------------------------------------- short sounds
    const panned = (v, pan, far) => { const g = C.createGain(), p = C.createStereoPanner(); p.pan.value = pan; g.gain.value = v; g.connect(p); p.connect(scene); if (far) p.connect(wet); return g; };
    const hit = (buffer, type, f0, f1, q, len, vol, pan, t = C.currentTime, attack = .004) => { const s = C.createBufferSource(); s.buffer = buffer; const f = filter(type, f0, q), g = panned(1, pan || 0, true), e = C.createGain(); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(.0004, t + len); chain(s, f, e, g); s.start(t, random() * 3); s.stop(t + len + .05); };
    const tone = (type, pts, vol, pan, t, len, attack = .01, to) => { const o = C.createOscillator(), e = C.createGain(); o.type = type; pts.forEach(([u, f], i) => i ? o.frequency.exponentialRampToValueAtTime(f, t + u * len) : o.frequency.setValueAtTime(f, t)); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.setValueAtTime(vol, t + max(attack, len * .55)); e.gain.exponentialRampToValueAtTime(.0004, t + len); chain(o, e, to || panned(1, pan, true)); o.start(t); o.stop(t + len + .03); };
    const thud = (vol, f, t = C.currentTime) => { tone('sine', [[0, f * 1.7], [.3, f], [1, f * .7]], vol, 0, t, .28, .005); hit(BROWN, 'lowpass', 420, 120, .7, .22, vol * .9, 0, t); };
    const touchdown = () => { const t = C.currentTime; for (const [d, p, v] of [[0, -.3, .85], [.07, .3, .78]]) { hit(WHITE, 'bandpass', 2900, 1250, 3.2, .34, v, p, t + d, .012); tone('sawtooth', [[0, 1500], [.5, 1150], [1, 820]], .035, p, t + d, .26); thud(.6, 58, t + d); } hit(PINK, 'lowpass', 900, 200, .6, 1.5, .4, 0, t + .1, .08); setTimeout_(() => thud(.36, 64), 900); };
    const gearDoor = () => { const t = C.currentTime; tone('triangle', [[0, 190], [.4, 330], [1, 310]], .03, .1, t, 1.7, .2); hit(PINK, 'bandpass', 900, 700, 1.2, 1.7, .06, .1, t, .25); thud(.34, 70, t + 1.65); };
    const bell = (f, t, v) => { for (const [k, a, l] of [[1, 1, 1.5], [2.0, .32, 1.0], [3.01, .12, .6]]) tone('sine', [[0, f * k], [1, f * k]], v * a, 0, t, l, .006); };
    const chime = two => { const t = C.currentTime + .05; bell(two ? 784 : 622, t, .085); if (two) bell(622, t + .42, .085); };
    const setTimeout_ = (f, ms) => live ? setTimeout(f, ms) : 0;
    const bird = far => { let t = C.currentTime + .02; const pan = random() * 1.6 - .8, f = 2600 + random() * 2600, v = (.010 + random() * .022) * far, n = 2 + floor(random() * 6), kind = random(), g = panned(1, pan, true); for (let i = 0; i < n; i++) { const l = .045 + random() * .08, a = f * (1 + (random() - .5) * .25); tone('sine', kind < .4 ? [[0, a * 1.3], [1, a * .8]] : kind < .75 ? [[0, a * .8], [.5, a * 1.25], [1, a]] : [[0, a], [.2, a * 1.1], [.4, a], [.6, a * 1.1], [1, a]], v, pan, t, l, .008, g); t += l + .02 + random() * .09; } };
    const gull = far => { let t = C.currentTime + .02; const pan = random() * 1.8 - .9, f = 860 + random() * 260, n = 2 + floor(random() * 5), b = filter('bandpass', 1900, 1.4), g = panned(.060 * far * (.5 + random() * .7), pan, true); b.connect(g); for (let i = 0; i < n; i++) { const l = (i ? .2 : .42) + random() * .16, a = f * (1 - i * .025); tone('sawtooth', [[0, a * .82], [.22, a * 1.32], [.6, a * 1.12], [1, a * .78]], .8, 0, t, l, .03, b); t += l + .05 + random() * .08; } };
    const thunder = () => { const t = C.currentTime; hit(BROWN, 'lowpass', 160, 60, .5, 6, .34, random() - .5, t, 1.2); hit(BROWN, 'lowpass', 220, 70, .5, 3.4, .2, random() - .5, t + 1.6, .7); };
    const drip = () => tone('sine', [[0, 900 + random() * 1300], [.35, 620 + random() * 500], [1, 1500 + random() * 900]], .012 + random() * .012, random() * 1.6 - .8, C.currentTime + .01, .07, .004);
    const beep = () => tone('square', [[0, 1180], [1, 1180]], .007, .25, C.currentTime + .01, .3, .01);

    // ---------------------------------------------------------- the radio
    const clips = {}; let talk = null, asked = '', timer = 0;
    const clip = n => clips[n] || (clips[n] = fetch(RADIO + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => C.decodeAudioData(b)).catch(() => null));
    const hush = () => { if (talk) { try { talk.g.gain.setTargetAtTime(0, C.currentTime, .03); talk.s.stop(C.currentTime + .15); } catch (e) { /* already over */ } talk = null; } go(scene.gain, 1, .4); };
    // say(name): the clearance at this stop, once the visitor has stayed for a moment
    function say(name, has) {
        if (name === asked) return; asked = name; clearTimeout(timer); if (talk) hush(); if (!has || !on) return;
        const ready = clip(name); timer = setTimeout(async () => { const b = await ready; if (!b || asked !== name || !on) return; const s = C.createBufferSource(), g = gain(1, voice); s.buffer = b; s.connect(g); s.start(); talk = { s, g }; go(scene.gain, .5, .25); s.onended = () => { if (talk && talk.s === s) { talk = null; go(scene.gain, 1, .6); } }; }, 650);
    }

    // ---------------------------------------------------------- what the aircraft does
    let was = null, power = 0, tick = 0, next = { bird: 0, gull: 0, drip: 0, thunder: 9, beep: 0 }, on = false, clock = 0, parked = 0, rest = 0;
    function update(m, dt) {
        const t = clock += dt, ground = m.y < .2, night = /night/.test(m.look || ''), v = clamp(m.speed, 0, 320), leap = !was || abs(m.s - was.s) > 900, sg = clamp(1 - m.veil, 0, 1), low = clamp(1 - m.y / 260, 0, 1) * sg;
        // how hard the engines work
        const rollOut = m.lineup && m.d > m.lineup + 6 && m.d < m.rotate + 40, reverse = m.touch && ground && m.d > m.touch + 50 && m.d < m.touch + 620;
        let want = !m.engines ? 0 : m.y > 300 ? .62 : !ground ? (m.lineup && m.d > m.lineup ? .92 : m.y < 9 ? .24 : .42) : rollOut ? clamp(.45 + (m.d - m.lineup) / 160, .45, 1) : reverse ? .78 : .17 + clamp(v / 260, 0, .16);
        power = leap ? want : power + (want - power) * (1 - Math.exp(-dt / (want > power ? (power < .15 ? 2.6 : .9) : 1.5)));
        rest = lerp(v < 4 ? 1 : 0, rest, Math.exp(-dt / (v < 4 ? 1.6 : .5)));      // somebody is reading: the aircraft keeps quiet
        const p = power, q = p * p, near = (ground ? 1 : .86) * (1 - .58 * rest * clamp(p * 2, 0, 1));
        go(rumble.g, (.10 * Math.sqrt(p) + .95 * q) * near); go(rumble.f[0], 85 + 190 * p);
        go(roar.g, (.05 * p + .62 * q) * near); go(roar.f[0], 260 + 420 * p); go(tear.g, .26 * q * p * near); go(tear.f[0], 900 + 1300 * p); go(hiss.g, (.012 * Math.sqrt(p) + .06 * q) * near);
        const n1 = p < .02 ? 120 : 420 + 1500 * Math.pow(p, .8); fans.forEach(f => { f.tones.forEach(x => go(x.o.frequency, n1 * x.k * f.off, .15)); go(f.g, p < .02 ? 0 : .010 + .010 * p); });
        go(buzz.g, .11 * clamp((p - .7) / .3, 0, 1) * near); go(buzz.f, 58 + 46 * p);
        // the gate: auxiliary power and the tug's beeper
        const gate = clamp(m.s < 400 ? 1 - (m.s - 60) / 200 : m.end ? 1 : 0, 0, 1) * sg; go(apu.g, .035 * gate, .5); go(hum, .010 * gate, .5);
        // air and tyres
        go(wind.g, .05 * clamp(m.y / 200, 0, 1) + .30 * clamp(v / 260, 0, 1) * (ground ? .4 : 1) + .22 * m.veil, .25); go(wind.f[0], 380 + v * 2.4 + 160 * sin(t * .31)); go(rush.g, .10 * clamp(v / 240, 0, 1) * (ground ? .5 : 1) + .05 * m.veil * clamp(v / 100, 0, 1), .2);
        go(tyres.g, ground ? .34 * clamp(v / 110, 0, 1) : 0, ground ? .15 : .05); go(tyres.f[0], 110 + v * 1.7);
        go(veil.frequency, lerp(17500, 620, Math.pow(clamp(m.veil, 0, 1), .6)), .15);
        // the place
        const slow = 1 - .75 * clamp(v / 60, 0, 1); go(breeze.g, (m.where === 1 ? .16 : .09) * low * (.7 + .3 * sin(t * .23)), .6);
        const wave = .5 + .5 * sin(t * .62) * sin(t * .19 + 1); go(surf.g, m.where >= 2 ? .11 * low * (.35 + .65 * wave) : 0, .5); go(wash.g, m.where >= 2 ? .022 * low * wave * wave : 0, .4);
        go(insects, m.where === 3 ? (night ? .11 : .08) * low : 0, .6); go(crickets, night && m.where < 3 ? .011 * low : 0, .6);
        if (low > .3) {
            const day = !night && m.where < 3;
            if (day && t > next.bird) { bird(low * slow); next.bird = t + .5 + random() * (m.where === 1 ? 2.6 : 1.9); }
            if (!night && m.where === 2 && t > next.gull) { gull(low * slow); next.gull = t + 2.5 + random() * 7; }
            if (m.where === 3 && t > next.drip) { drip(); next.drip = t + .15 + random() * .9; }
            if (m.where === 3 && t > next.thunder) { thunder(); next.thunder = t + 22 + random() * 25; }
            if (m.s < 170 && m.s > 1 && v > .4 && t > next.beep) { beep(); next.beep = t + .72; }
        }
        // events
        if (was && !leap) {
            const same = was.where === m.where && was.lineup === m.lineup, fwd = m.s > was.s;
            if (same && fwd && m.touch && was.d < m.touch && m.d >= m.touch) touchdown();
            if (same && ((was.y < 16 && m.y >= 16 && fwd) || (was.y > 175 && m.y <= 175 && fwd && m.touch))) gearDoor();
            if (same && fwd && was.y < 190 && m.y >= 190) chime(true);
            // the joints of the runway: tock-tock, faster and faster
            if (ground && v > 7 && t > tick && floor(m.d / 15) !== floor(was.d / 15)) { const k = clamp(v / 90, .15, 1); hit(BROWN, 'lowpass', 300, 110, .8, .11, .34 * k, 0); hit(BROWN, 'lowpass', 260, 100, .8, .11, .26 * k, 0, C.currentTime + clamp(12.6 / max(v, 12), .04, .5)); tick = t + .075; }
        }
        if (m.end && v < 1.5) { parked += dt; if (parked > 1.2 && parked - dt <= 1.2) chime(false); } else parked = 0;
        was = Object.assign({}, m);
    }

    return {
        context: C, update, say, node: out,
        // both return at once; the change itself is a short fade
        start() { on = true; if (C.state !== 'running') C.resume(); go(out.gain, .72, .5); },
        stop() { on = false; asked = ''; clearTimeout(timer); hush(); go(out.gain, 0, .12); setTimeout(() => { if (!on) C.suspend(); }, 700); },
        get on() { return on; }
    };
}
