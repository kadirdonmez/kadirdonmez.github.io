// ------------------------------------------------------------
// The camera of the journey: takes the picture in high dynamic range
// and develops it the way a film camera would.
// Order: scene, contact shade, haze and cloud, sun shafts, motion
// blur, depth of field, bloom, then grading, grain and output.
// ------------------------------------------------------------
import * as THREE from '../vendor/three.module.min.js';

const HF = THREE.HalfFloatType;
const VERT = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const COMMON = `precision highp float; varying vec2 u;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, r = 0.; for (int i = 0; i < 4; i++) { r += a * vn(p); p = p * 2.03 + 11.7; a *= .5; } return r; }`;
const VIEW = `uniform sampler2D tDepth; uniform mat4 iProj, camWorld; uniform vec3 eye;
vec3 viewAt(vec2 q){ float z = texture2D(tDepth, q).x; vec4 p = iProj * vec4(vec3(q, z) * 2. - 1., 1.); return p.xyz / p.w; }`;

export function cinema(renderer) {
    const quad = new THREE.Mesh(new THREE.BufferGeometry(), null), stage = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quad.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    quad.frustumCulled = false; stage.add(quad);
    const shader = (frag, uniforms, extra) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VERT, fragmentShader: COMMON + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false }, extra));
    const pass = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(stage, flat); };
    const V = v => ({ value: v }), v2 = () => V(new THREE.Vector2()), v3 = () => V(new THREE.Vector3()), m4 = () => V(new THREE.Matrix4());
    const target = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: HF, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }, o));

    // ---------------------------------------------------------------- shade where surfaces meet
    const ao = shader(`${VIEW} uniform vec2 px; uniform float scale;
        void main(){ float z0 = texture2D(tDepth, u).x; if (z0 >= .99999) { gl_FragColor = vec4(1.); return; }
        vec3 p = viewAt(u); if (-p.z > 900.) { gl_FragColor = vec4(1.); return; }
        vec3 dx = viewAt(u + vec2(px.x, 0.)) - p, ex = p - viewAt(u - vec2(px.x, 0.)), dy = viewAt(u + vec2(0., px.y)) - p, ey = p - viewAt(u - vec2(0., px.y));
        vec3 n = normalize(cross(abs(dx.z) < abs(ex.z) ? dx : ex, abs(dy.z) < abs(ey.z) ? dy : ey));
        float a0 = ign(gl_FragCoord.xy) * 6.2831853, j = ign(gl_FragCoord.yx + 17.), occ = 0., R = 3.4, rp = clamp(R * scale / -p.z, 3. * px.y, .16);
        for (int i = 0; i < 14; i++) { float f = (float(i) + j) / 14., an = a0 + float(i) * 2.399963; vec2 o = vec2(cos(an) * px.x / px.y, sin(an)) * rp * sqrt(f);
            vec3 d = viewAt(u + o) - p; float l2 = dot(d, d), dn = dot(d, n); occ += max(0., dn - .012 * -p.z * .06 - .03) / (l2 + .06) * smoothstep(R * R * 2.4, 0., l2); }
        float a = clamp(1. - occ * .155 * R, 0., 1.); gl_FragColor = vec4(mix(1., a * a, smoothstep(900., 260., -p.z))); }`, { tDepth: V(null), iProj: m4(), camWorld: m4(), eye: v3(), px: v2(), scale: V(1) });
    const aoBlur = shader(`uniform sampler2D tA, tDepth; uniform vec2 dir; uniform float near, far;
        float lz(vec2 q){ float z = texture2D(tDepth, q).x * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
        void main(){ float z0 = lz(u), s = 0., w = 0.; for (int i = -3; i <= 3; i++) { vec2 q = u + dir * float(i); float k = exp(-float(i * i) * .16) * max(0., 1. - abs(lz(q) - z0) / (z0 * .02 + .12)); s += texture2D(tA, q).x * k; w += k; } gl_FragColor = vec4(w > 0. ? s / w : texture2D(tA, u).x); }`, { tA: V(null), tDepth: V(null), dir: v2(), near: V(1), far: V(1) });

    // ---------------------------------------------------------------- air between the camera and things; the cloud between two airports
    const air = shader(`${VIEW} uniform sampler2D tC, tAO; uniform float aoOn, dens, fall, floorY, veil, time, gain; uniform vec3 sunDir, sunCol, veilCol; uniform vec3 hor[8];
        vec3 horizon(vec3 d){ float a = atan(d.x, -d.z) / 6.2831853 * 8.; float i = floor(a), f = a - i; int n0 = int(mod(i + 8., 8.)), n1 = int(mod(i + 9., 8.)); vec3 A = vec3(0.), B = vec3(0.); for (int k = 0; k < 8; k++) { if (k == n0) A = hor[k]; if (k == n1) B = hor[k]; } return mix(A, B, f * f * (3. - 2. * f)); }
        void main(){ vec4 c = texture2D(tC, u); float z = texture2D(tDepth, u).x; vec3 v = viewAt(u), w = (camWorld * vec4(v, 1.)).xyz, d = w - eye; float L = length(d); d /= L; bool sky = z >= .99999;
        if (!sky) { if (aoOn > .5) c.rgb *= mix(1., texture2D(tAO, u).x, .85);
            float a = max(eye.y - floorY, 0.), b = d.y * L, k = abs(b) < .01 ? exp(-a / fall) : exp(-a / fall) * (1. - exp(-b / fall)) / (b / fall), t = exp(-dens * L * k);
            float s = pow(max(dot(d, sunDir), 0.), 7.); c.rgb = mix(horizon(d) + sunCol * s * .022, c.rgb, t); }
        if (veil > .001) { vec2 q = d.xz / (abs(d.y) + .55); float n = fbm(q * 2.1 + vec2(time * .55, 0.)) * .62 + fbm(q * 5.3 - vec2(time * 1.5, .3)) * .38, D = sky ? 1400. : L, open = mix(1500., 46., pow(veil, .32)) * (.45 + 1.25 * n); float k = 1. - exp(-pow(D / open, 1.35)); vec3 cc = veilCol * (.72 + .62 * n) + sunCol * .05 * pow(max(dot(d, sunDir), 0.), 3.) * (.4 + n); c.rgb = mix(c.rgb, cc, clamp(k, 0., 1.) * smoothstep(0., .12, veil)); }
        gl_FragColor = vec4(max(c.rgb, 0.) * gain, c.a); }`,
        { tC: V(null), tAO: V(null), aoOn: V(1), tDepth: V(null), iProj: m4(), camWorld: m4(), eye: v3(), dens: V(.0001), fall: V(900), floorY: V(0), veil: V(0), time: V(0), gain: V(1), sunDir: v3(), sunCol: v3(), veilCol: v3(), hor: V(Array.from({ length: 8 }, () => new THREE.Vector3())) });

    // ---------------------------------------------------------------- shafts of light around the sun
    const mask = shader(`uniform sampler2D tC, tDepth; uniform vec2 sun; uniform float aspect; void main(){ float z = texture2D(tDepth, u).x; vec3 c = texture2D(tC, u).rgb; float l = dot(c, vec3(.3, .55, .15)); vec2 q = (u - sun) * vec2(aspect, 1.); gl_FragColor = vec4(z >= .99999 ? min(c, vec3(9.)) * smoothstep(.35, 2.2, l) * smoothstep(.75, .0, length(q)) : vec3(0.), 1.); }`, { tC: V(null), tDepth: V(null), sun: v2(), aspect: V(1) });
    const rays = shader(`uniform sampler2D tC; uniform vec2 sun; uniform float span, jit; void main(){ vec2 d = (sun - u) * span / 14.; vec2 q = u + d * mix(.5, ign(gl_FragCoord.xy), jit); vec3 s = vec3(0.); float w = 1., t = 0.; for (int i = 0; i < 14; i++) { s += texture2D(tC, q).rgb * w; t += w; w *= .93; q += d; } gl_FragColor = vec4(s / t, 1.); }`, { tC: V(null), sun: v2(), span: V(.5), jit: V(1) });

    // ---------------------------------------------------------------- the shutter: what moves is smeared, the aircraft we follow is not
    const blur = shader(`${VIEW} uniform sampler2D tC; uniform mat4 prevVP, vp; uniform vec3 carried, hero; uniform float shutter;
        void main(){ vec4 c0 = texture2D(tC, u); vec3 w = (camWorld * vec4(viewAt(u), 1.)).xyz; bool own = c0.a < .5 && distance(w, hero) < 34.;
        vec4 a = prevVP * vec4(own ? w - carried : w, 1.); vec2 v = (u - (a.xy / a.w * .5 + .5)) * shutter; float l = length(v); if (l < .0008) { gl_FragColor = c0; return; } v *= min(1., .055 / l);
        float j = ign(gl_FragCoord.xy) - .5, n = 1.; vec3 s = c0.rgb; for (int i = 0; i < 9; i++) { vec2 q = u + v * ((float(i) + .5 + j) / 9. - .5); vec4 c = texture2D(tC, q); float k = own == (c.a < .5) ? 1. : own ? 0. : .0; s += c.rgb * k; n += k; } gl_FragColor = vec4(s / n, c0.a); }`,
        { tC: V(null), tDepth: V(null), iProj: m4(), camWorld: m4(), eye: v3(), prevVP: m4(), vp: m4(), carried: v3(), hero: v3(), shutter: V(.5) });

    // ---------------------------------------------------------------- the lens: near and far go soft
    const LZ = 'uniform float near, far, focus, range, maxc; float lz(float z){ z = z * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); } float coc(float z){ float d = lz(z); float k = (d - focus) / d; return clamp(k * range * 1.9, -1., 1.) ; }';
    const cocPass = shader(`uniform sampler2D tC, tDepth; ${LZ} void main(){ float c = coc(texture2D(tDepth, u).x); float a = abs(c); gl_FragColor = vec4(min(texture2D(tC, u).rgb, vec3(24.)), c); }`, { tC: V(null), tDepth: V(null), near: V(1), far: V(1), focus: V(70), range: V(1), maxc: V(.01) });
    const bokeh = shader(`uniform sampler2D tC; uniform vec2 px; uniform float radius;
        void main(){ vec4 c0 = texture2D(tC, u); float a0 = ign(gl_FragCoord.xy) * .9; vec3 s = c0.rgb; float w = 1., fg = 0.; float r0 = abs(c0.a);
        for (int i = 1; i <= 36; i++) { float r = sqrt(float(i) / 36.), an = float(i) * 2.399963 + a0; vec2 o = vec2(cos(an), sin(an)) * r * radius; vec4 c = texture2D(tC, u + o * px); float rc = abs(c.a), reach = c.a < c0.a ? rc : min(rc, r0 + .04); float k = smoothstep(r - .14, r + .06, reach); s += c.rgb * k; w += k; } gl_FragColor = vec4(s / w, r0); }`, { tC: V(null), px: v2(), radius: V(12) });
    const focusMix = shader(`uniform sampler2D tC, tB, tDepth; ${LZ} void main(){ vec4 c = texture2D(tC, u), b = texture2D(tB, u); float k = abs(coc(texture2D(tDepth, u).x)); gl_FragColor = vec4(mix(c.rgb, b.rgb, smoothstep(.05, .34, max(k, b.a * .8))), c.a); }`, { tC: V(null), tB: V(null), tDepth: V(null), near: V(1), far: V(1), focus: V(70), range: V(1), maxc: V(.01) });

    // ---------------------------------------------------------------- glow
    const down = shader(`uniform sampler2D tC; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c = texture2D(tC, u + o * px).rgb; return first > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .22) : c; }
        void main(){ vec3 a = s(vec2(0.)) * .125; a += (s(vec2(-2., 2.)) + s(vec2(2., 2.)) + s(vec2(-2., -2.)) + s(vec2(2., -2.))) * .03125; a += (s(vec2(0., 2.)) + s(vec2(2., 0.)) + s(vec2(0., -2.)) + s(vec2(-2., 0.))) * .0625; a += (s(vec2(-1., 1.)) + s(vec2(1., 1.)) + s(vec2(-1., -1.)) + s(vec2(1., -1.))) * .125;
        if (first > .5) { float l = max(a.r, max(a.g, a.b)); a *= smoothstep(.72, 1.9, l) ; } gl_FragColor = vec4(max(a, 0.), 1.); }`, { tC: V(null), px: v2(), first: V(0) });
    const up = shader(`uniform sampler2D tC; uniform vec2 px; uniform float k; void main(){ vec3 a = texture2D(tC, u).rgb * 4.; a += (texture2D(tC, u + px * vec2(1., 0.)).rgb + texture2D(tC, u - px * vec2(1., 0.)).rgb + texture2D(tC, u + px * vec2(0., 1.)).rgb + texture2D(tC, u - px * vec2(0., 1.)).rgb) * 2.; a += texture2D(tC, u + px).rgb + texture2D(tC, u - px).rgb + texture2D(tC, u + px * vec2(1., -1.)).rgb + texture2D(tC, u - px * vec2(1., -1.)).rgb; gl_FragColor = vec4(a / 16. * k, 1.); }`, { tC: V(null), px: v2(), k: V(1) }, { blending: THREE.AdditiveBlending, transparent: true });

    // ---------------------------------------------------------------- development: exposure, film curve, colour, grain
    const print = shader(`uniform sampler2D tC, tBloom, tRays, tWide; uniform vec2 px, sun; uniform float exposure, bloom, ray, time, aspect, sunOn, grain, fade, vig, fx, warm, cut; uniform vec4 heat[2]; uniform float heatOn;
        vec3 agx(vec3 c){ const mat3 A = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104); const mat3 B = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
            c = A * c; c = clamp((log2(max(c, 1e-6)) + 12.47393) / 16.5, 0., 1.); vec3 x = c * c, x4 = x * x; c = 15.5 * x4 * x - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x * c + .4298 * x + .1191 * c - .00232;
            float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.16)); c = l + 1.15 * (c - l); c = B * c; return pow(clamp(c, 0., 1.), vec3(2.2)); }
        vec3 lin2s(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
        void main(){ vec2 q = u;
        // hot air behind the engines
        if (heatOn > .01) for (int i = 0; i < 2; i++) { vec2 a = heat[i].xy, d = heat[i].zw; float L = length(d * vec2(aspect, 1.)); vec2 dn = d / max(length(d), 1e-5), r = (u - a) * vec2(aspect, 1.), e = normalize(d * vec2(aspect, 1.) + 1e-6); float along = dot(r, e) / max(L, 1e-4), off = abs(dot(r, vec2(-e.y, e.x))) / max(L, 1e-4); float m = smoothstep(0., .12, along) * smoothstep(1.7, .3, along) * smoothstep(.16 + along * .14, .0, off) * heatOn; vec2 nq = vec2(dot(r, e), dot(r, vec2(-e.y, e.x))) * 46. / max(L * 6., .35); q += (vec2(vn(nq * 2.4 - vec2(time * 17., 0.)), vn(nq * 2.4 + vec2(9. - time * 19., 4.))) - .5) * m * .0052; }
        vec2 c = q - .5; float r2 = dot(c * vec2(aspect, 1.), c * vec2(aspect, 1.)); vec2 ca = c * r2 * .0021 * fx;
        vec3 col = vec3(texture2D(tC, q - ca).r, texture2D(tC, q).g, texture2D(tC, q + ca).b);
        ${'' /* a little unsharp: film lenses are crisp where they are in focus */}
        vec3 nb = (texture2D(tC, q + vec2(px.x, 0.)).rgb + texture2D(tC, q - vec2(px.x, 0.)).rgb + texture2D(tC, q + vec2(0., px.y)).rgb + texture2D(tC, q - vec2(0., px.y)).rgb) * .25; col = max(col + clamp(col - nb, -.35, .35) * .28 * fx, 0.);
        vec3 b = texture2D(tBloom, q).rgb, wide = texture2D(tWide, q).rgb; col += b * bloom + texture2D(tRays, q).rgb * ray;
        // anamorphic streak and ghosts of the sun in the lens
        if (sunOn > .001) { vec2 s = sun, d = (q - s) * vec2(aspect, 1.); float st = exp(-abs(d.y) * 210.) * exp(-abs(d.x) * 2.4); vec3 fl = vec3(.35, .55, 1.) * st * .34; vec2 g = (vec2(.5) - s); for (int i = 0; i < 5; i++) { float k = float(i); vec2 gp = s + g * (.55 + k * .42), gd = (q - gp) * vec2(aspect, 1.); float R = .018 + .021 * fract(k * .37 + .2) * (1. + k * .4); float disc = smoothstep(R, R * .86, length(gd)) * (.35 + .65 * smoothstep(R * .3, R, length(gd))); fl += disc * mix(vec3(.9, .5, .25), vec3(.25, .7, .8), fract(k * .61)) * .03; } float halo = smoothstep(.03, .0, abs(length(d) - .42)); fl += vec3(.5, .35, .3) * halo * .012; col += fl * sunOn; }
        col *= exposure; col = agx(col);
        // split toning: cool shadows, warm lights
        float l = dot(col, vec3(.2126, .7152, .0722)); col = mix(col, col * mix(vec3(.93, 1., 1.10), vec3(1.05, 1.0, .93), smoothstep(.0, .55, l)), .55 * warm); col = mix(vec3(l), col, 1.09);
        col *= 1. - vig * smoothstep(.18, 1.05, r2 * 1.25);
        vec3 o = lin2s(max(col, 0.)); uvec3 gv = uvec3(uvec2(gl_FragCoord.xy), uint(time * 24.)) * 1664525u + 1013904223u; gv.x += gv.y * gv.z; gv.y += gv.z * gv.x; gv.z += gv.x * gv.y; gv ^= gv >> 16u; gv.x += gv.y * gv.z; gv.y += gv.z * gv.x; float g1 = (float(gv.x >> 8u) + float(gv.y >> 8u)) / 16777216. - 1.; o += g1 * grain * (1. - .72 * l); o += (ign(gl_FragCoord.xy) - .5) / 255.;
        gl_FragColor = vec4(mix(o, vec3(0.), cut), 1.); }`,
        { tC: V(null), tBloom: V(null), tRays: V(null), tWide: V(null), px: v2(), sun: v2(), exposure: V(1), bloom: V(.2), ray: V(.3), time: V(0), aspect: V(1), sunOn: V(0), grain: V(.03), fade: V(0), vig: V(.35), fx: V(1), warm: V(1), cut: V(0), heat: V([new THREE.Vector4(), new THREE.Vector4()]), heatOn: V(0) });

    // ---------------------------------------------------------------- picture sizes
    const T = {}; let W = 0, H = 0, level = null;
    const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
    function free() { for (const k in T) { const t = T[k]; (Array.isArray(t) ? t : [t]).forEach(x => { if (x && x.depthTexture) x.depthTexture.dispose(); if (x) x.dispose(); }); delete T[k]; } }
    function size(w, h, q) {
        if (w === W && h === H && level === q.name) return;
        W = w; H = h; level = q.name; free();
        const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
        T.hdr = target(w, h, { samples: q.samples, depthBuffer: true, depthTexture });
        T.a = target(w, h); T.b = target(w, h);
        if (q.ao) { T.ao = target(w / 2, h / 2, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat }); T.ao2 = T.ao.clone(); }
        T.ray = target(w / 4, h / 4); T.ray2 = target(w / 4, h / 4);
        if (q.dof) { T.coc = target(w / 2, h / 2); T.bok = target(w / 2, h / 2); }
        T.bloom = []; let bw = w / 2, bh = h / 2; for (let i = 0; i < q.bloom; i++) { T.bloom.push(target(bw, bh)); bw /= 2; bh /= 2; }
    }
    const prev = new THREE.Matrix4(), vp = new THREE.Matrix4(), heroWas = new THREE.Vector3(), heroNow = new THREE.Vector3(), sunNdc = new THREE.Vector3(); let fresh = true;

    return {
        target: () => T.hdr,
        size,
        cut() { fresh = true; },
        develop(scene, camera, o, q) {
            const hdr = T.hdr, depth = hdr.depthTexture, cam = [camera.projectionMatrixInverse, camera.matrixWorld];
            const old = renderer.autoClear; renderer.autoClear = true;
            renderer.setRenderTarget(hdr); renderer.clear(); renderer.render(scene, camera);
            renderer.autoClear = false;
            const setView = m => { const x = m.uniforms; x.tDepth.value = depth; x.iProj.value.copy(cam[0]); x.camWorld.value.copy(cam[1]); x.eye.value.setFromMatrixPosition(cam[1]); };
            vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); heroNow.copy(o.hero);
            if (q.ao) {
                setView(ao); ao.uniforms.px.value.set(2 / W, 2 / H); ao.uniforms.scale.value = camera.projectionMatrix.elements[5] * .5; pass(ao, T.ao);
                const x = aoBlur.uniforms; x.tDepth.value = depth; x.near.value = camera.near; x.far.value = camera.far;
                x.tA.value = T.ao.texture; x.dir.value.set(2 / W, 0); pass(aoBlur, T.ao2); x.tA.value = T.ao2.texture; x.dir.value.set(0, 2 / H); pass(aoBlur, T.ao);
            }
            const A = air.uniforms; setView(air); A.tC.value = hdr.texture; A.aoOn.value = q.ao ? 1 : 0; A.tAO.value = q.ao ? T.ao.texture : black; A.dens.value = o.dens; A.fall.value = o.fall; A.veil.value = o.veil; A.time.value = o.time; A.sunDir.value.copy(o.sunDir); A.sunCol.value.copy(o.sunCol); A.veilCol.value.copy(o.veilCol); o.horizon.forEach((c, i) => A.hor.value[i].copy(c));
            pass(air, T.a); let now = T.a, spare = T.b;
            // where the sun is in the picture
            sunNdc.copy(o.sunDir).multiplyScalar(1000).add(camera.position).project(camera);
            const behind = o.sunDir.dot(o.forward) <= 0.02, sx = sunNdc.x * .5 + .5, sy = sunNdc.y * .5 + .5, edge = Math.max(Math.abs(sx - .5), Math.abs(sy - .5)), seen = behind ? 0 : Math.max(0, Math.min(1, (1.0 - edge) / .45)) * (1 - o.veil);
            if (seen > .01 && o.rays > 0) { mask.uniforms.tC.value = now.texture; mask.uniforms.tDepth.value = depth; mask.uniforms.sun.value.set(sx, sy); mask.uniforms.aspect.value = W / H; pass(mask, T.ray); rays.uniforms.sun.value.set(sx, sy); rays.uniforms.tC.value = T.ray.texture; rays.uniforms.span.value = .95; rays.uniforms.jit.value = 1; pass(rays, T.ray2); rays.uniforms.tC.value = T.ray2.texture; rays.uniforms.span.value = .10; rays.uniforms.jit.value = .35; pass(rays, T.ray); }
            if (q.motion && !fresh && o.shutter > 0) { const x = blur.uniforms; setView(blur); x.tC.value = now.texture; x.prevVP.value.copy(prev); x.hero.value.copy(heroNow); x.carried.value.copy(heroNow).sub(heroWas); x.shutter.value = o.shutter; pass(blur, spare); [now, spare] = [spare, now]; }
            prev.copy(vp); heroWas.copy(heroNow); fresh = false;
            if (q.dof && o.aperture > 0) {
                for (const m of [cocPass, focusMix]) { m.uniforms.near.value = camera.near; m.uniforms.far.value = camera.far; m.uniforms.focus.value = o.focus; m.uniforms.range.value = o.aperture; m.uniforms.tDepth.value = depth; m.uniforms.tC.value = now.texture; }
                pass(cocPass, T.coc); bokeh.uniforms.tC.value = T.coc.texture; bokeh.uniforms.px.value.set(2 / W, 2 / H); bokeh.uniforms.radius.value = H / 2 * .0105 * 1.0; pass(bokeh, T.bok); focusMix.uniforms.tB.value = T.bok.texture; pass(focusMix, spare); [now, spare] = [spare, now];
            }
            const B = T.bloom; let src = now, sw = W, sh = H;
            B.forEach((t, i) => { down.uniforms.tC.value = src.texture; down.uniforms.px.value.set(1 / sw, 1 / sh); down.uniforms.first.value = i ? 0 : 1; pass(down, t); src = t; sw = t.width; sh = t.height; });
            for (let i = B.length - 2; i >= 0; i--) { up.uniforms.tC.value = B[i + 1].texture; up.uniforms.px.value.set(1 / B[i + 1].width, 1 / B[i + 1].height); up.uniforms.k.value = .92; pass(up, B[i]); }
            const x = print.uniforms; x.tC.value = now.texture; x.tBloom.value = B[0].texture; x.tWide.value = B[B.length - 1].texture; x.tRays.value = seen > .01 && o.rays > 0 ? T.ray.texture : black; x.ray.value = o.rays * seen; x.px.value.set(1 / W, 1 / H); x.sun.value.set(sx, sy); x.sunOn.value = seen * o.flare; x.exposure.value = o.exposure; x.bloom.value = o.bloom; x.time.value = o.time; x.aspect.value = W / H; x.grain.value = o.grain; x.vig.value = o.vignette; x.warm.value = o.warm; x.fx.value = q.fx; x.heatOn.value = o.heat ? o.heatOn : 0; if (o.heat) o.heat.forEach((h, i) => x.heat.value[i].copy(h));
            pass(print, null); renderer.setRenderTarget(null); renderer.autoClear = old;
        },
        dispose: free
    };
}
