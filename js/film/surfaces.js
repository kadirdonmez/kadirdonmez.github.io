// ------------------------------------------------------------
// What things in the journey are made of: sky, land, water, asphalt,
// concrete, glass with rooms behind it, trees and grass.
// The skies, land maps and textures are in photos/film.
// ------------------------------------------------------------
import * as THREE from '../vendor/three.module.min.js';

const { sin, cos, PI, max, min, floor } = Math, rad = d => d * PI / 180;
const HERE = new URL('../../photos/film/', import.meta.url).href;
export const LOOKS = {
    'kco-day': {az: 66.0, el: 9.0, light: [8.4745, 5.0385, 2.152], amb: [0.313, 0.2962, 0.3335], hor: [[0.1079, 0.1178, 0.1079], [0.2725, 0.2297, 0.1765], [0.3359, 0.2931, 0.2214], [0.0823, 0.0942, 0.083], [0.1867, 0.1841, 0.128], [0.3426, 0.3347, 0.2505], [0.5068, 0.5287, 0.3826], [0.4176, 0.363, 0.2728]]},
    'esk-day': {az: 222.0, el: 40.0, light: [5.4604, 4.6306, 3.5975], amb: [0.1513, 0.1989, 0.307], hor: [[0.4332, 0.4045, 0.281], [0.4341, 0.4023, 0.301], [0.3626, 0.4037, 0.3537], [0.3149, 0.296, 0.2015], [0.3564, 0.3892, 0.4121], [0.3774, 0.4128, 0.4089], [0.3487, 0.3693, 0.3458], [0.3968, 0.4062, 0.4052]]},
    'szf-day': {az: 246.0, el: 33.0, light: [5.7272, 4.7507, 3.5614], amb: [0.1544, 0.1995, 0.3032], hor: [[0.3754, 0.4546, 0.4772], [0.4423, 0.5121, 0.5339], [0.332, 0.3978, 0.3959], [0.2183, 0.2476, 0.1999], [0.117, 0.1579, 0.1755], [0.329, 0.4008, 0.4063], [0.582, 0.6148, 0.5843], [0.4045, 0.4553, 0.4719]]},
    'sin-day': {az: 288.0, el: -1.0, light: [0.0, 0.0, 0.0], amb: [0.3342, 0.1469, 0.1449], hor: [[0.3977, 0.1589, 0.0885], [0.2513, 0.0859, 0.0717], [0.2057, 0.0647, 0.066], [0.2178, 0.0671, 0.0675], [0.1916, 0.0744, 0.0722], [0.3056, 0.107, 0.0794], [0.7815, 0.2178, 0.0891], [0.4088, 0.1113, 0.0797]]},
    'szf-gold': {az: 301.0, el: 4.6, light: [8.6949, 3.6649, 0.814], amb: [0.2807, 0.2463, 0.2666], hor: [[0.409, 0.3126, 0.1899], [0.3245, 0.2566, 0.1662], [0.5603, 0.3841, 0.1996], [0.3176, 0.2205, 0.1256], [0.1159, 0.0877, 0.0494], [0.2182, 0.1855, 0.1149], [0.1794, 0.1315, 0.0913], [1.8731, 0.9201, 0.3242]]},
    'kco-night': {az: 160.0, el: 34.0, light: [0.7577, 0.7599, 0.719], amb: [0.0247, 0.036, 0.0653], hor: [[0.0315, 0.0478, 0.0438], [0.0259, 0.0391, 0.0398], [0.0208, 0.0314, 0.0431], [0.0212, 0.0315, 0.0342], [0.0254, 0.0373, 0.0534], [0.0342, 0.0489, 0.0631], [0.0506, 0.0633, 0.085], [0.0654, 0.0778, 0.0976]]},
    'esk-night': {az: 170.0, el: 40.0, light: [0.7696, 0.7858, 0.766], amb: [0.0155, 0.0277, 0.0596], hor: [[0.0629, 0.083, 0.0999], [0.0524, 0.0696, 0.0777], [0.0447, 0.0683, 0.0896], [0.0469, 0.0638, 0.0758], [0.0715, 0.0975, 0.1197], [0.0503, 0.0573, 0.0613], [0.0545, 0.0593, 0.0461], [0.0584, 0.0676, 0.0649]]},
    'szf-night': {az: 150.0, el: 36.0, light: [0.7625, 0.77, 0.737], amb: [0.015, 0.0269, 0.0578], hor: [[0.0616, 0.0877, 0.1152], [0.0511, 0.0711, 0.0946], [0.0452, 0.0613, 0.0744], [0.0376, 0.0482, 0.0561], [0.0191, 0.0313, 0.0434], [0.0355, 0.0522, 0.0689], [0.0584, 0.0712, 0.0924], [0.0687, 0.0866, 0.1154]]},
    'sin-night': {az: 140.0, el: 38.0, light: [0.7652, 0.777, 0.7511], amb: [0.0172, 0.0295, 0.061], hor: [[0.0557, 0.0853, 0.1137], [0.0498, 0.0711, 0.0967], [0.0598, 0.0856, 0.1127], [0.0902, 0.1135, 0.1357], [0.0708, 0.0956, 0.1195], [0.0547, 0.0745, 0.0985], [0.0535, 0.0716, 0.0988], [0.0615, 0.0815, 0.1125]]}
};
// the part of the world each land map shows: west, north, width, depth in metres
export const MAPS = { kco: [-3200, -4600, 9200, 9200], esk: [-6500, -4600, 13000, 9200], szf: [-10800, -5400, 17400, 10800], sin: [-6500, -4600, 13000, 9200] };

// decoded in the background, so that the page keeps scrolling
export async function picture(name, o = {}) {
    const url = HERE + name + '.webp'; let t;
    try {
        const r = await fetch(url); if (!r.ok) throw new Error(url);
        t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.needsUpdate = true;
    } catch (e) { t = await new THREE.TextureLoader().loadAsync(url); }
    t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.anisotropy = o.aniso || 8; if (o.flat) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    return t;
}
export const blank = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })();

// shared by every surface: set once per frame
export const world = {
    time: { value: 0 }, tMirror: { value: blank }, mirrorOn: { value: 0 }, screen: { value: new THREE.Vector2(1, 1) }, wet: { value: 0 },
    sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Vector3(1, 1, 1) }, amb: { value: new THREE.Vector3(.3, .3, .3) }, lights: { value: 0 },
    pools: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -999, 0, 1)) }, poolCol: { value: new THREE.Vector3(1, .78, .5) }, hero: { value: new THREE.Vector3() }, tNoise: { value: blank }
};
export const NOISE = `float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float a = .5, r = 0.; for (int i = 0; i < 4; i++) { r += a * vn(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 7.3; a *= .5; } return r; }`;
const SHARED = `uniform float time, mirrorOn, wet, lights; uniform sampler2D tMirror; uniform vec2 screen; uniform vec4 pools[10]; uniform vec3 poolCol, hero; varying vec3 wp; ${NOISE}
vec3 poolLight(vec3 p){ vec3 s = vec3(0.); if (lights > .01) for (int i = 0; i < 10; i++) { vec3 d = pools[i].xyz - p; float l2 = dot(d, d); s += pools[i].w * max(d.y, 0.) / sqrt(l2) / (l2 * .012 + 1.); } return s * poolCol * lights; }`;
const WORLD_VERT = s => s.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq = vec4(position, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nwp = (modelMatrix * wq).xyz;');
const share = s => { for (const k of ['time', 'tMirror', 'mirrorOn', 'screen', 'wet', 'pools', 'poolCol', 'hero', 'lights']) s.uniforms[k] = world[k]; };

// ---------------------------------------------------------------- the sky, painted around the scene
export function skyDome() {
    const m = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
        uniforms: { map: { value: blank }, k: { value: .55 }, gain: { value: 1 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Vector3() }, disc: { value: 1 }, stars: { value: 0 }, time: world.time, tint: { value: new THREE.Vector3(1, 1, 1) } },
        vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec3 d; uniform sampler2D map; uniform float k, gain, disc, stars, time; uniform vec3 sunDir, sunCol, tint;
            float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
            void main(){ vec3 n = normalize(d); float el = degrees(asin(clamp(n.y, -1., 1.))), t = pow(clamp((el + 4.) / 94., 0.0002, 1.), 1. / 1.7), a = atan(n.x, -n.z) / 6.2831853;
            vec3 e = textureLod(map, vec2(a, t), 0.).rgb; vec3 c = -log(max(1. - pow(e, vec3(2.2)), 1e-3)) / k * gain * tint;
            float s = dot(n, sunDir), open = 1. - smoothstep(.5, 1.5, dot(c, vec3(.3, .6, .1)) * .0);
            c += sunCol * (smoothstep(.99994, .999975, s) * 26. + pow(max(s, 0.), 2600.) * 1.6) * disc;
            if (stars > .01 && n.y > .02) { vec2 q = vec2(a * 6.2831853 * cos(radians(el)), radians(el)) * 150.; vec2 g = floor(q), f = fract(q) - .5; float h = hs(g); vec2 o = (vec2(hs(g + 3.1), hs(g + 7.7)) - .5) * .7; float b = smoothstep(.10, .0, length(f - o)) * step(.955, h) * (.25 + 1.8 * pow(hs(g + 1.7), 5.)); c += b * stars * smoothstep(.02, .3, n.y) * smoothstep(.16, .05, dot(c, vec3(.33))) * mix(vec3(.75, .85, 1.), vec3(1., .85, .7), hs(g + 5.5)) * (.8 + .2 * sin(time * 3. + h * 90.)); }
            gl_FragColor = vec4(c, 1.); }`
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), m);
    dome.renderOrder = -10; dome.frustumCulled = false;
    return dome;
}

// ---------------------------------------------------------------- the land and the water in it: one plane, one map
export function landMaterial(site, tex, o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, transparent: true });
    const u = m.userData.u = { tLand: { value: tex.land }, tWater: { value: tex.water }, ext: { value: new THREE.Vector4(...MAPS[site]) }, tGrass: { value: tex.grass }, tGrassN: { value: tex.grassN }, tWave: { value: tex.wave }, rim: { value: new THREE.Vector2(4200, 6200) }, deep: { value: new THREE.Color(o.deep || 0x0b3a48) }, shoal: { value: new THREE.Color(o.shoal || 0x2f8f8c) }, chop: { value: o.chop || 1 }, eyeAt: { value: new THREE.Vector3() }, lush: { value: o.lush === undefined ? 1 : o.lush } };
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u); share(s);
        s.vertexShader = WORLD_VERT(s.vertexShader);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}\nuniform sampler2D tLand, tWater, tGrass, tGrassN, tWave; uniform vec4 ext; uniform vec2 rim; uniform vec3 deep, shoal, eyeAt; uniform float chop, lush; float wat, foam, dist; vec3 waveN;`)
            .replace('#include <map_fragment>', `
                vec2 q = (wp.xz - ext.xy) / ext.zw; vec2 uvm = vec2(q.x, 1. - q.y); dist = distance(wp, eyeAt);
                float raw = texture2D(tWater, uvm).r * 255. - 128.; vec2 edge = smoothstep(vec2(0.), vec2(.01), q) * smoothstep(vec2(1.), vec2(.99), q); float sd = raw * 2. + (vn(wp.xz * .09) - .5) * 7. + (vn(wp.xz * .4) - .5) * 2.2; wat = smoothstep(-1.2, 1.2, sd);
                vec3 macro = pow(texture2D(tLand, uvm).rgb, vec3(2.2));
                float nearK = smoothstep(420., 30., dist), midK = smoothstep(2600., 300., dist);
                vec3 g1 = pow(texture2D(tGrass, wp.xz / 5.2).rgb, vec3(2.2)), g2 = pow(texture2D(tGrass, mat2(.8, .6, -.6, .8) * wp.xz / 23.).rgb, vec3(2.2)); float lum1 = dot(g1, vec3(.3, .6, .1)) / .105, lum2 = dot(g2, vec3(.3, .6, .1)) / .105;
                float big = fb(wp.xz * .021), mid = fb(wp.xz * .13);
                vec3 land = macro * (.62 + .76 * big) * mix(1., lum2, .45 * midK) * mix(1., lum1, .72 * nearK); land = mix(land, land * vec3(1.16, 1.04, .72), smoothstep(.45, .75, mid) * .55); land = mix(vec3(dot(land, vec3(.3, .6, .1))), land, .74) * vec3(.60, .58, .62);
                // mown in lanes beside the runway
                float strip_ = smoothstep(190., 120., abs(wp.z)) * step(-1700., wp.x) * step(wp.x, 2200.); land *= 1. + .13 * smoothstep(-.35, .35, sin(wp.z * .30 + (big - .5) * .8)) * strip_ - .06 * strip_;
                float dry = smoothstep(.52, .78, fb(wp.xz * .0085 + 7.)), dirt = smoothstep(.70, .82, fb(wp.xz * .055 + 31.)) * nearK; land = mix(land, land * vec3(1.34, 1.10, .78), dry * .6); land = mix(land, vec3(.115, .088, .058) * (.7 + .5 * lum1), dirt * .55); land *= 1. - .30 * smoothstep(.55, .85, vn(wp.xz * .045 + 3.)) * smoothstep(1400., 60., dist);
                vec2 wv = wp.xz / 46.; vec3 w1 = texture2D(tWave, wv + vec2(time * .011, time * .004)).rgb, w2 = texture2D(tWave, mat2(.6, .8, -.8, .6) * wv * 3.1 + vec2(-time * .021, time * .017)).rgb, w3 = texture2D(tWave, mat2(.3, -.95, .95, .3) * wv * .23 + vec2(time * .003, 0.)).rgb;
                vec2 wn = ((w1.xy - .5) * 1.1 + (w2.xy - .5) * .9 * smoothstep(1300., 120., dist) + (w3.xy - .5) * 1.3) * chop; waveN = normalize(vec3(wn.x, 1.9 + dist * .0009, wn.y));
                float shore = smoothstep(58., 0., sd), roll = sin(sd * .23 + time * .8 + vn(wp.xz * .03) * 7.); foam = wat * shore * smoothstep(.35, .95, roll * .5 + .5 * vn(wp.xz * .35 + time * .2)) * smoothstep(62., 12., sd) + wat * smoothstep(5., .5, sd) * .8; foam += wat * smoothstep(.80, .92, w1.b * .55 + w3.b * .6) * .22 * smoothstep(1800., 200., dist); foam = clamp(foam * (.55 + .7 * vn(wp.xz * 1.7 + time * .1)), 0., 1.);
                vec3 sea = mix(deep, shoal, smoothstep(110., 6., sd) * .75); sea *= .55 + .5 * w3.b;
                diffuseColor.rgb = mix(land, mix(sea, vec3(.78), foam), wat);
                diffuseColor.a = smoothstep(rim.y, rim.x, length(wp.xz - eyeAt.xz)) ;`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, mix(.10 + min(dist * .00006, .22), .8, foam), wat);')
            .replace('#include <normal_fragment_maps>', `vec3 gn = texture2D(tGrassN, wp.xz / 5.2).rgb * 2. - 1.; vec3 up = normalize(mix(vec3(gn.x * .85 * smoothstep(260., 20., dist), 1., gn.y * .85 * smoothstep(260., 20., dist)), waveN, wat)); normal = normalize((viewMatrix * vec4(up, 0.)).xyz);`)
            .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * poolLight(wp) * (1. - wat);
                if (mirrorOn > .01 && wat > .01) { vec2 sc = gl_FragCoord.xy / screen; vec2 off = waveN.xz * vec2(.10, .16) * smoothstep(1500., 40., dist); vec4 r = textureLod(tMirror, vec2(1. - sc.x, sc.y) + vec2(-off.x, off.y), 1.6 + min(dist * .004, 2.)); vec3 vd = normalize(eyeAt - wp); float F = .03 + .97 * pow(1. - max(dot(vd, waveN), 0.), 5.); outgoingLight = mix(outgoingLight, r.rgb * min(F, .85) + diffuseColor.rgb * .5 * outgoingLight, r.a * wat * mirrorOn * (1. - foam)); }
                #include <opaque_fragment>`);
    };
    return m;
}

// ---------------------------------------------------------------- runway, taxiway, apron
export function tarmac(kind, tex, base = {}) {
    const con = kind === 'concrete';
    const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .9, metalness: 0 }, base));
    m.customProgramCacheKey = () => 'tarmac-' + kind;
    m.onBeforeCompile = s => {
        share(s); s.uniforms.tA = { value: con ? tex.concrete : tex.asphalt }; s.uniforms.tN = { value: con ? tex.concreteN : tex.asphaltN }; s.uniforms.tWave = { value: tex.wave };
        s.vertexShader = WORLD_VERT(s.vertexShader);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}\nuniform sampler2D tA, tN, tWave; float pud, rough, dist; vec3 upN;`)
            .replace('#include <color_fragment>', `
                dist = distance(wp, cameraPosition); vec2 p = wp.xz; float far = smoothstep(260., 40., dist), fine = smoothstep(90., 12., dist);
                vec3 t1 = pow(texture2D(tA, p / ${con ? '4.6' : '2.7'}).rgb, vec3(2.2)), t2 = pow(texture2D(tA, mat2(.75, .66, -.66, .75) * p / ${con ? '17.' : '11.'}).rgb, vec3(2.2)); float m1 = dot(t1, vec3(.333)) / ${con ? '.345' : '.052'}, m2 = dot(t2, vec3(.333)) / ${con ? '.345' : '.052'};
                float cloud = fb(p * .035), patchy = fb(p * .21 + 31.), streak = fb(vec2(p.x * .02, p.y * .9)), n3 = fb(p * 1.3);
                vec3 base = vColor * ${con ? '.72' : '.62'}; base *= (.74 + .52 * cloud) * (.86 + .28 * patchy) * mix(1., m2, .5 * far) * mix(1., m1, ${con ? '.55' : '.75'} * fine);
                vec3 tn = texture2D(tN, p / ${con ? '4.6' : '2.7'}).rgb; vec2 nx = (tn.xy * 2. - 1.) * fine * ${con ? '.55' : '.8'}; rough = ${con ? '.78' : '.86'} + (tn.z - .6) * .3;
                ${con ? `vec2 sl = p / 7.5, id = floor(sl), e = abs(fract(sl) - .5) * 7.5; float joint = smoothstep(3.75 - .10 - dist * .0009, 3.75 - .02, max(e.x, e.y)); base *= (.90 + .20 * hs(id)) * mix(1., .42, joint * smoothstep(420., 60., dist)); base = mix(base, base * vec3(1.05, 1., .90), hs(id + 9.) * .6);
                    // oil under the engines and gear, tyre arcs
                    float spill = smoothstep(.66, .80, fb(p * .16 + 5.)) * smoothstep(.35, .7, n3); base *= 1. - .62 * spill; rough -= .30 * spill;`
                : `// tar in the cracks, patches, rubber where aircraft touch down
                    float cr = abs(fb(p * .11) - .5), cr2 = abs(fb(p * .19 + 70.) - .47); float crack = smoothstep(.0045 + dist * .00002, .0015, min(cr, cr2)) * smoothstep(300., 60., dist); base *= 1. - .55 * crack; rough -= .35 * crack;
                    float rw = smoothstep(23.5, 22.5, abs(p.y)); float lane = exp(-pow((abs(p.y) - 3.9) / 2.6, 2.)) + .45 * exp(-pow(p.y / 1.5, 2.)); float zone = smoothstep(-960., -640., p.x) * smoothstep(120., -420., p.x) + .22; float rub = rw * lane * zone * (.35 + .9 * streak); base *= 1. - .66 * clamp(rub, 0., 1.); rough -= .16 * rub;
                    float seam = smoothstep(.10 + dist * .0008, .02, abs(mod(p.y + 1.9, 7.6) - 3.8)) * smoothstep(360., 60., dist); base *= 1. - .22 * seam * (1. - rw * .3);`}
                pud = 0.; if (wet > .01) { float w = fb(p * vec2(.055, .075) + 3.) * .66 + n3 * .20 + tn.z * .12; pud = smoothstep(1. - wet * .72, 1.10 - wet * .72, w + .26); float damp = smoothstep(.0, .5, wet); base *= mix(1., .52, damp * (.55 + .45 * pud)); rough = mix(mix(rough, .42, damp * .75), .045, pud); nx *= 1. - pud; vec2 rp = (texture2D(tWave, p / 5. + time * .03).xy - .5) * .05 * pud; nx += rp; }
                upN = normalize(vec3(nx.x, 1., nx.y)); diffuseColor.rgb = base;`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, .04, 1.);')
            .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(upN, 0.)).xyz);')
            .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * poolLight(wp);
                if (mirrorOn > .01 && wet > .01) { vec2 sc = gl_FragCoord.xy / screen; vec3 vd = normalize(cameraPosition - wp); float cs = max(vd.y, 0.), F = .035 + .965 * pow(1. - cs, 5.); vec4 r = textureLod(tMirror, vec2(1. - sc.x, sc.y) + vec2(-upN.x, upN.z) * .10, mix(5.2, .6, pud)); float k = F * mix(.30 * smoothstep(0., .6, wet), 1., pud) * mirrorOn; outgoingLight = mix(outgoingLight, r.rgb, clamp(k, 0., .9)); }
                #include <opaque_fragment>`);
    };
    return m;
}
// painted lines: worn by tyres and weather
export function paintLine(base = {}) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .62, transparent: true }, base));
    m.onBeforeCompile = s => { share(s); s.vertexShader = WORLD_VERT(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}`)
        .replace('#include <color_fragment>', 'float w0 = fb(wp.xz * vec2(1.1, 2.3)), w1 = vn(wp.xz * 9.), d0 = distance(wp, cameraPosition); diffuseColor.rgb = vColor * (.62 + .42 * fb(wp.xz * .4)); float tyre = exp(-pow((abs(wp.z) - 3.9) / 2.8, 2.)) * step(-1000., wp.x) * step(wp.x, -100.); diffuseColor.rgb *= 1. - .5 * tyre * step(abs(wp.z), 23.); diffuseColor.a *= clamp(mix(1., smoothstep(.20, .42, w0 * .75 + w1 * .32), smoothstep(160., 20., d0) * .8) * .95, 0., 1.); if (wet > .01) diffuseColor.rgb *= 1. - .25 * wet;')
        .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * poolLight(wp);\n#include <opaque_fragment>'); };
    return m;
}
// everything else that stands around: a little dirt and the light of the lamps
export function weathered(m) {
    m.onBeforeCompile = s => { share(s); s.vertexShader = WORLD_VERT(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat dirt = fb(wp.xy * .5 + wp.zx * .37); diffuseColor.rgb *= .80 + .30 * dirt; diffuseColor.rgb *= mix(.72, 1., smoothstep(0., 2.6, wp.y + dirt));')
        .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * poolLight(wp) * .55;\n#include <opaque_fragment>'); };
    return m;
}

// ---------------------------------------------------------------- glass fronts with rooms behind them
// kind 'rooms': an office in every pane. 'hall': one tall hall behind the whole front, with lamps, columns, boards
// and people. 'city': a tower far away, lit here and there. size: the front in metres.
export function rooms(cols, rows, o = {}) {
    const kind = o.kind || 'rooms', [w, h] = o.size || [cols * 3, rows * 3.4];
    const m = new THREE.MeshStandardMaterial({ color: kind === 'city' ? 0x59656d : 0x76858c, roughness: kind === 'city' ? .16 : .045, metalness: .92, envMapIntensity: 1 });
    const u = m.userData.u = { grid: { value: new THREE.Vector2(cols, rows) }, size: { value: new THREE.Vector2(w, h) }, lit: { value: 0 }, warm: { value: new THREE.Color(o.warm || 0xffc98a) } };
    m.defines = { USE_UV: '', ['KIND_' + kind.toUpperCase()]: '' }; m.customProgramCacheKey = () => 'front-' + kind;
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u); share(s);
        s.vertexShader = WORLD_VERT(s.vertexShader).replace('varying vec3 wp;', 'varying vec3 wp; varying vec3 tv; varying vec2 ru; varying float seed;').replace('#include <project_vertex>', `#include <project_vertex>
            vec3 N0 = normal, T0 = abs(N0.y) > .9 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N0)), B0 = cross(N0, T0); mat4 M0 = modelMatrix; seed = 0.;
            #ifdef USE_INSTANCING
            M0 = modelMatrix * instanceMatrix; seed = fract(instanceMatrix[3].x * .137 + instanceMatrix[3].z * .071);
            #endif
            vec3 ve = wp - cameraPosition; tv = vec3(dot(ve, normalize(mat3(M0) * T0)), dot(ve, normalize(mat3(M0) * B0)), dot(ve, normalize(mat3(M0) * N0))); ru = uv;`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}\nvarying vec3 tv; varying vec2 ru; varying float seed; uniform vec2 grid, size; uniform float lit; uniform vec3 warm;
            float person(vec2 q, float H, float k){ float b = smoothstep(.27, .20, abs(q.x) / (H / 1.75)) * step(0., q.y) * step(q.y, H * .84), legs = 1. - step(q.y, H * .44) * step(abs(q.x), .035); float head = smoothstep(.14, .11, length(vec2(q.x, q.y - H * .92))); return max(b * legs, head); }
            vec3 office(vec2 g, vec3 d, out float on){ vec2 id = floor(g), f = fract(g), cell = size / grid; vec3 p = vec3(f * cell, 0.), dir = normalize(vec3(d.xy, min(d.z, -.02))); float D = 5.2; vec3 t3 = vec3(((dir.x > 0. ? cell.x : 0.) - p.x) / dir.x, ((dir.y > 0. ? cell.y : 0.) - p.y) / dir.y, -D / dir.z); float t = min(t3.x, min(t3.y, t3.z)); vec3 h = p + dir * t; float r1 = hs(id + seed * 31.), r2 = hs(id + 3.7); on = step(.34, r1) * (.45 + .75 * r2); vec3 c;
                if (t == t3.y) c = dir.y > 0. ? vec3(.30) + step(abs(fract(h.x / 1.2) - .5), .16) * step(abs(fract(-h.z / 2.4) - .5), .36) * vec3(3.) * step(.01, on) : vec3(.15, .13, .11);
                else if (t == t3.z) { c = mix(vec3(.40, .39, .37), vec3(.48, .38, .27), step(.62, r2)); c *= 1. - .55 * step(.5, r1) * step(abs(h.y - 1.7), .55) * step(abs(h.x - cell.x * .5), .8); } else c = vec3(.36, .345, .32);
                float tf = -1.9 / dir.z; if (tf < t) { vec3 q = p + dir * tf; float desk = step(q.y, .76) * step(.68, q.y); c = mix(c, vec3(.1, .08, .06), desk); if (r2 > .45) c = mix(c, vec3(.03, .035, .05), person(vec2(q.x - cell.x * (.25 + .5 * r1), q.y), 1.25 + .5 * step(.8, r1), r1)); }
                return c * (.4 + .7 * exp(h.z * .16)); }
            vec3 hallway(vec2 m, vec3 d, out float on){ on = 1.; float dm0 = length(d); vec3 p = vec3(m, 0.), dir = normalize(vec3(d.xy, min(d.z, -.02))); float D = 21., top = size.y - .4; float ty = ((dir.y > 0. ? top : 0.) - p.y) / dir.y, tz = -D / dir.z, t = min(ty, tz); vec3 h = p + dir * t; vec3 c;
                if (ty < tz) { if (dir.y > 0.) { float fw = clamp(dm0 * .0022 / max(abs(dir.y), .05), .01, .6), strip = mix(smoothstep(.055 + fw, .055 - fw * .3, abs(fract(-h.z / 3.6) - .5)), .11, smoothstep(.25, .5, fw)), rib = step(abs(fract(h.x / 7.8) - .5), .04); c = vec3(.26, .25, .24) * (1. - .4 * rib) + strip * vec3(3.4); } else { c = vec3(.30, .28, .25) * (.75 + .25 * step(.02, abs(fract(h.x / 1.2) - .5)) * step(.02, abs(fract(h.z / 1.2) - .5))); c += .16 * exp(-pow(abs(fract(-h.z / 3.6) - .5) * 5., 2.)); } }
                else { c = vec3(.44, .43, .41) * (.8 + .2 * step(.5, fract(h.y / 3.6))); float shop = step(h.y, 3.4) * step(.18, fract(h.x / 11.)); float sid = floor(h.x / 11.), sx = fract(h.x / 11.); vec3 sc = .5 + .5 * cos(6.283 * (hs(vec2(sid, 2.)) + vec3(0., .33, .67))); vec3 goods = vec3(1.15, .96, .74) * (.42 + .38 * smoothstep(3.2, .6, h.y)) * (1. - .45 * smoothstep(.62, .80, fract(h.y * 1.55)) ) * (.82 + .30 * hs(vec2(floor(h.x * 5.), floor(h.y * 1.55) + sid))); goods *= .60 + .55 * smoothstep(.41, .30, abs(sx - .59)); goods = mix(goods, sc * .55 + vec3(.95, .9, .82), smoothstep(2.72, 2.80, h.y) * smoothstep(3.34, 3.26, h.y)); c = mix(c, goods, shop); float brd = step(abs(h.y - 4.3), .42) * step(abs(fract(h.x / 11.) - .6), .28); c = mix(c, vec3(1.25, .86, .04) * (.7 + .3 * step(.5, fract(h.x * 1.9)) * step(abs(h.y - 4.3), .2)), brd); }
                // columns, then travellers in three rows
                for (int k = 0; k < 4; k++) { float zf = k == 0 ? -11. : k == 1 ? -8.5 : k == 2 ? -5. : -2.2, tf = zf / dir.z; if (tf > t) continue; vec3 q = p + dir * tf; if (k == 0) { float cx = abs(fract(q.x / 15.6) - .5) * 15.6; if (cx < .42) c = vec3(.5, .49, .47) * (1.1 - cx * 1.2); } else { float w0 = k == 1 ? 1.7 : k == 2 ? 2.3 : 3.6; float wk = q.x + (k == 2 ? time * .5 : 0.), id = floor(wk / w0), s1 = hs(vec2(id, float(k))); if (s1 > .36 && q.y < 2.) { vec2 l = vec2((fract(wk / w0) - .3 - .4 * hs(vec2(id, 7.))) * w0, q.y); float b = person(l, 1.58 + .28 * hs(vec2(id, 5.)), s1), bag = step(abs(l.x - .42), .15) * step(l.y, .62) * step(.6, s1); c = mix(c, vec3(.035) + .10 * vec3(hs(vec2(id, 1.)), hs(vec2(id, 2.)), hs(vec2(id, 3.))), max(b, bag)); } } }
                return c * (.45 + .6 * exp(h.z * .05)); }`)
            .replace('#include <emissivemap_fragment>', `vec2 g = ru * grid, cell_ = size / grid; float dm = distance(wp, cameraPosition); float face = abs(normalize(tv).z), vis = 1. - pow(1. - face, 3.), on = 0.; vec3 rc;
                vec2 e = min(fract(g), 1. - fract(g)) * cell_;
                #ifdef KIND_CITY
                float px = max(fwidth(g.x), fwidth(g.y)), far = smoothstep(.35, 1.2, px); float r = hs(floor(g) + seed * 97.), rowOn = step(.72, hs(vec2(floor(g.y), seed * 13.))); on = step(mix(.66, .2, rowOn), r); vec2 q = abs(fract(g) - .5); float pane = step(q.x, .36) * step(q.y, .32); vec3 tint = mix(warm, vec3(.72, .86, 1.), step(.6, hs(floor(g * .5) + seed * 7.))); rc = tint * mix(on * pane * (.35 + r), .17 + .10 * rowOn, far); totalEmissiveRadiance += rc * lit * .95 * step(.01, abs(normalize(tv).y) + 1.);
                #else
                #ifdef KIND_HALL
                rc = hallway(ru * size, tv, on); rc = mix(rc, vec3(.46, .40, .32), smoothstep(.40, .16, face)); float mull = 1. - smoothstep(.05, .05 + .012 + dm * .0007, min(e.x, e.y * 1.4));
                #else
                rc = office(g, tv, on); float mull = 1. - smoothstep(.07, .07 + .012 + dm * .0007, min(e.x, e.y));
                #endif
                totalEmissiveRadiance += (rc * mix(vec3(1.), warm, .45) * on * lit + rc * .035 * (1. - min(lit, 1.))) * vis * (1. - mull); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .65), mull);
                #endif`)
            .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
                #ifndef KIND_CITY
                { vec2 g0 = ru * grid, e0 = min(fract(g0), 1. - fract(g0)) * size / grid; roughnessFactor = mix(roughness, .45, step(min(e0.x, e0.y), .06)); }
                #endif`)
            .replace('#include <normal_fragment_maps>', 'vec2 pane_ = vec2(hs(floor(ru * grid)), hs(floor(ru * grid) + 5.)) - .5; normal = normalize(normal + vec3(pane_ * .016, 0.));');
    };
    return m;
}

// ---------------------------------------------------------------- trees: painted cards that turn to the camera and take the light
export function treeMesh(tex, list) {     // [x, z, height, kind]
    const g = new THREE.InstancedBufferGeometry(), n = list.length;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = new Float32Array(n * 4), va = new Float32Array(n * 3);
    list.forEach(([x, z, h, k], i) => { at.set([x, 0, z, h], i * 4); va.set([k, Math.random() < .5 ? -1 : 1, Math.random()], i * 3); });
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('va', new THREE.InstancedBufferAttribute(va, 3)); g.instanceCount = n;
    const VS = `attribute vec4 at; attribute vec3 va; uniform float time; varying vec2 tu; varying vec3 rt, fw, wpos; varying float vr, up;
        void main(){ vec3 c = vec3(at.x, 0., at.z); vec3 to = TOWARD; to.y = 0.; to = normalize(to + 1e-5); rt = vec3(to.z, 0., -to.x); fw = to; float flip = va.y; vec3 p = position; float sway = sin(time * 1.1 + at.x * .3 + at.z * .2) * .006 * p.y * p.y; vec3 q = c + rt * (p.x * flip + sway) * at.w + vec3(0., p.y * at.w - .1, 0.); tu = vec2((uv.x + va.x) / 4., uv.y); rt *= flip; vr = va.z; up = p.y; wpos = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
    const uni = { tMap: { value: tex.trees }, tNor: { value: tex.treesN }, time: world.time, sunDir: world.sunDir, sunCol: world.sunCol, amb: world.amb, lights: world.lights, pools: world.pools, poolCol: world.poolCol };
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: uni, vertexShader: VS.replace('TOWARD', 'cameraPosition - c'), alphaToCoverage: true,
        fragmentShader: `uniform sampler2D tMap, tNor; uniform vec3 sunDir, sunCol, amb, poolCol; uniform float lights; varying vec2 tu; varying vec3 rt, fw, wpos; varying float vr, up;
            void main(){ vec4 t = texture2D(tMap, tu); float a = (t.a - .42) / max(fwidth(t.a), .02) + .5; if (a < .05) discard; vec3 n = texture2D(tNor, tu).rgb * 2. - 1.; vec3 N = normalize(rt * n.x + vec3(0., 1., 0.) * n.y + fw * n.z); vec3 al = pow(t.rgb, vec3(2.2)) * mix(vec3(.80, .9, .72), vec3(1.2, 1.06, .82), vr);
            float nl = max(dot(N, sunDir), 0.), back = pow(max(dot(-fw, sunDir) * .5 + .5, 0.), 3.); float self = smoothstep(-.35, .55, dot(N, sunDir)) * mix(.45, 1., up);
            vec3 c = al * (sunCol * (nl * self * 1.25 + vec3(.50, .62, .22) * back * .5 * up) + amb * (.5 + .8 * max(N.y, 0.)) * 3.3); gl_FragColor = vec4(c, clamp(a, 0., 1.)); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = true;
    mesh.customDepthMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni, vertexShader: `uniform vec3 sunDir; ${VS.replace('TOWARD', 'sunDir')}`, fragmentShader: '#include <packing>\nuniform sampler2D tMap; varying vec2 tu; void main(){ if (texture2D(tMap, tu).a < .42) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' });
    return mesh;
}

// ---------------------------------------------------------------- grass that stands up, around the camera only
export function grassField(count, colour, bare) {
    const g = new THREE.InstancedBufferGeometry(), pos = [], tip = [];
    for (let b = 0; b < 5; b++) { const a = b * 2.4 + .3, r = .05 + .05 * (b % 3), x = cos(a) * r, z = sin(a) * r, h = .55 + .45 * ((b * 37) % 10) / 10, lx = cos(a + .5) * .16 * h, lz = sin(a + .5) * .16 * h, w = .011, px = -sin(a) * w, pz = cos(a) * w; pos.push(x - px, 0, z - pz, x + px, 0, z + pz, x + lx * .45 - px * .7, h * .55, z + lz * .45 - pz * .7, x + px, 0, z + pz, x + lx * .45 + px * .7, h * .55, z + lz * .45 + pz * .7, x + lx * .45 - px * .7, h * .55, z + lz * .45 - pz * .7, x + lx * .45 - px * .7, h * .55, z + lz * .45 - pz * .7, x + lx * .45 + px * .7, h * .55, z + lz * .45 + pz * .7, x + lx * 1.5, h, z + lz * 1.5); tip.push(0, 0, .55, 0, .55, .55, .55, .55, 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
    const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) o.set([Math.random(), Math.random(), Math.random() * 6.283, Math.random()], i * 4);
    g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { time: world.time, sunDir: world.sunDir, sunCol: world.sunCol, amb: world.amb, tBare: { value: bare.map }, box: { value: bare.box }, span: { value: 92 }, col: { value: new THREE.Color(colour) }, at: { value: new THREE.Vector2() }, tall: { value: .42 } },
        vertexShader: `attribute vec4 o; attribute float tip; uniform float time, span, tall; uniform vec2 at; uniform sampler2D tBare; uniform vec4 box; varying float t, r, sh; varying vec3 wq;
            void main(){ vec2 c = at + (fract(o.xy - at / span) - .5) * span; vec2 q = (c - box.xy) / box.zw; float bare = texture2D(tBare, vec2(q.x, 1. - q.y)).r; float d = distance(c, cameraPosition.xz), k = smoothstep(span * .5, span * .34, d) * step(bare, .35) * step(cameraPosition.y, 60.); float a = o.z, ca = cos(a), sa = sin(a); vec3 p = position; p.xz = mat2(ca, sa, -sa, ca) * p.xz * (1.4 + o.w); float w = sin(time * 1.7 + c.x * .21 + c.y * .13) * .6 + sin(time * 3.9 + c.x * .9) * .25; p.x += w * .10 * p.y * p.y; p *= tall * (.6 + .8 * o.w) * k * vec3(1.6, 1., 1.6); t = tip; r = fract(o.w * 7.3); wq = vec3(c.x, 0., c.y) + p; gl_Position = projectionMatrix * viewMatrix * vec4(wq, 1.); if (k < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
        fragmentShader: `uniform vec3 sunDir, sunCol, amb, col; varying float t, r; varying vec3 wq; void main(){ vec3 a = col * .62 * mix(vec3(.55, .62, .5), vec3(1.35, 1.25, .95), t) * mix(vec3(.85, 1., .8), vec3(1.25, 1.08, .7), r); vec3 v = normalize(cameraPosition - wq); float back = pow(max(dot(-v, sunDir), 0.), 4.); gl_FragColor = vec4(a * (sunCol * (.42 + .30 * t + back * 1.1 * t) * max(sunDir.y + .22, .1) + amb * 2.4 * (.4 + .6 * t)), 1.); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
    return mesh;
}
