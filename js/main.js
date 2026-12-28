// ------------------------------------------------------------
// Kadir Dönmez: page behaviour
// The airfield in the hero lives in js/airfield.js.
// ------------------------------------------------------------
'use strict';


// ------------------------------------------------------------
// News items (newest first). Add a new item at the top.
// Preview images live in photos/news-previews/.
// ------------------------------------------------------------
const NEWS_ITEMS = [
    {
        source: 'LinkedIn',
        meta: 'Research Recognition · 2026',
        title: 'Scholarly Index 2026: World #55, Türkiye #1',
        summary: 'In Aviation Industry Analysis and Trends, I ranked #55 worldwide and #1 in Türkiye. In Air Traffic Management and Optimization, I ranked #57 worldwide and #2 in Türkiye, based on the 2021–2025 impact window.',
        url: 'https://lnkd.in/p/d4Fp32ge',
        ranking: true,
        ranks: [
            { field: 'Aviation Industry Analysis and Trends', world: 55, national: 1 },
            { field: 'Air Traffic Management and Optimization', world: 57, national: 2 }
        ]
    },
    {
        source: 'Samsun University',
        meta: 'Project Award',
        title: 'TUBITAK 1501 Project Accepted for Drone-Based Damage Detection',
        summary: 'Our project on a drone-based damage detection platform for aircraft maintenance was accepted under the TUBITAK 1501 Industrial R&D Support Program.',
        url: 'https://samsun.edu.tr/ogretim-elemanlarimizdan-tubitak-proje-basarisi/',
        image: 'photos/news-previews/samsun-tubitak-1501.png'
    },
    {
        source: 'Samsun University',
        meta: 'International Recognition',
        title: 'Accepted to the CA24122 mSPACE Action Working Group',
        summary: 'I was accepted to the CA24122 mSPACE Action Working Group, marking a new step in my international academic collaboration activities.',
        url: 'https://samsun.edu.tr/ogretim-uyemiz-dr-ogr-uyesi-doc-dr-kadir-donmezden-uluslararasi-calismalara-katki/',
        image: 'photos/news-previews/samsun-mspace.png'
    },
    {
        source: 'Samsun University',
        meta: 'Project Award',
        title: 'TUBITAK 1002 Project Awarded for UAV-Based Aircraft Damage Detection',
        summary: 'My project was accepted under the TUBITAK 1002 program, supporting research on UAV-assisted deep learning for aircraft damage detection.',
        url: 'https://samsun.edu.tr/doc-dr-kadir-donmezden-tubitak-proje-basarisi/',
        image: 'photos/news-previews/samsun-tubitak.png'
    },
    {
        source: 'LinkedIn',
        meta: 'Teaching Mobility',
        title: 'Erasmus+ Teaching Mobility Visit to UPC',
        summary: 'I visited UPC as part of an Erasmus+ teaching mobility program and contributed to academic exchange in air traffic management education.',
        url: 'https://www.linkedin.com/posts/kadir-d%C3%B6nmez-4b99b2174_erasmusplus-academiccollaboration-airtrafficmanagement-activity-7452704682860351488-QRZa?utm_source=share&utm_medium=member_desktop&rcm=ACoAAClwN00Bosdl-eYhYzagMpD7Pna8nQxQEsQ',
        image: 'photos/news-previews/linkedin-erasmus.png'
    },
    {
        source: 'LinkedIn',
        meta: 'Invited Speaker',
        title: 'Invited Speaker at TSI for International Civil Aviation Day',
        summary: 'I took part as an invited speaker at TSI during the International Civil Aviation Day program, sharing perspectives on aviation and air traffic management.',
        url: 'https://www.linkedin.com/posts/kadir-d%C3%B6nmez-4b99b2174_internationalcivilaviationday-aviation-atm-activity-7403830846853615616-7rLo?utm_source=share&utm_medium=member_desktop&rcm=ACoAAClwN00Bosdl-eYhYzagMpD7Pna8nQxQEsQ',
        image: 'photos/news-previews/linkedin-civil-aviation.png'
    },
    {
        source: 'LinkedIn',
        meta: 'Professional Training',
        title: 'UAV Training Delivered in Two Cities for the General Directorate of Forestry',
        summary: 'Within the IHA-1 Commercial UAV Pilot Course scope, I delivered training programs for the General Directorate of Forestry in two different cities.',
        url: 'https://www.linkedin.com/posts/kadir-d%C3%B6nmez-4b99b2174_i%CC%87ha-1-ticari-i%CC%87nsans%C4%B1z-hava-arac%C4%B1-pilotu-kurs-activity-7294688054672318464-cv3I?utm_source=share&utm_medium=member_desktop&rcm=ACoAAClwN00Bosdl-eYhYzagMpD7Pna8nQxQEsQ',
        image: 'photos/news-previews/linkedin-pilot-course.png'
    },
    {
        source: 'LinkedIn',
        meta: 'Conference Presentation',
        title: 'Presented a Poster at SESAR Innovation Days',
        summary: 'I participated in SESAR Innovation Days with a poster presentation focused on air traffic management research and innovation.',
        url: 'https://www.linkedin.com/posts/kadir-d%C3%B6nmez-4b99b2174_sesarinnovationdays-airtrafficmanagement-activity-7262490023206256641-lHVQ?utm_source=share&utm_medium=member_desktop&rcm=ACoAAClwN00Bosdl-eYhYzagMpD7Pna8nQxQEsQ',
        image: 'photos/news-previews/linkedin-sesar.png'
    },
    {
        source: 'LinkedIn',
        meta: 'Media Appearance',
        title: 'Joined TRT Trabzon Radio to Introduce Our Department',
        summary: 'I took part in a TRT Trabzon Radio program to share information about our department, its academic structure, and its educational focus.',
        url: 'https://www.linkedin.com/posts/kadir-d%C3%B6nmez-4b99b2174_uaexakbakaftmveonaraftm-aircraftmaintenance-activity-7198251772535046144-C38e?utm_source=share&utm_medium=member_desktop&rcm=ACoAAClwN00Bosdl-eYhYzagMpD7Pna8nQxQEsQ',
        image: 'photos/news-previews/linkedin-maintenance.png'
    }
];

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
};
const number = n => Number(n).toLocaleString('en-US');
const night = () => document.documentElement.getAttribute('data-theme') === 'dark';
const clampTo = (v, a, b) => Math.min(b, Math.max(a, v));

// ------------------------------------------------------------
// Signs: the black sign shows where you are, the yellow one
// lists the places you can go from here.
// ------------------------------------------------------------
function initSigns() {
    const here = $('[data-here]');
    const links = $$('.sign-way a');
    const sections = $$('main > section[data-name]');
    let current = null;
    const update = () => {
        const y = window.innerHeight * .34;
        let now = sections[0];
        for (const s of sections) if (s.getBoundingClientRect().top <= y) now = s;
        if (now === current) return;
        current = now;
        here.textContent = now.dataset.name;
        links.forEach(a => {
            const on = a.hash === '#' + now.id;
            if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('load', update);
    update();

    const drawer = $('#drawer'), open = $('#menuBtn'), close = $('#closeDrawer');
    const set = on => {
        drawer.hidden = !on;
        open.setAttribute('aria-expanded', String(on));
        document.body.style.overflow = on ? 'hidden' : '';
        (on ? close : open).focus({ preventScroll: true });
    };
    open.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    $$('a', drawer).forEach(a => a.addEventListener('click', () => set(false)));
    drawer.addEventListener('keydown', e => {
        if (e.key === 'Escape') set(false);
        if (e.key !== 'Tab') return;
        const stops = [close, ...$$('a', drawer)];
        const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
        if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus(); }
    });
}

// ------------------------------------------------------------
// Citation metrics feed
// data/metrics.json is refreshed by .github/workflows/update-metrics.yml.
// Values written in the HTML stay as the fallback.
// ------------------------------------------------------------
let citationsByYear = { 2018: 6, 2019: 8, 2020: 16, 2021: 23, 2022: 31, 2023: 57, 2024: 65, 2025: 104, 2026: 146 };

async function loadMetrics() {
    if (location.protocol === 'file:') return;
    try {
        const res = await fetch('data/metrics.json', { cache: 'no-cache' });
        if (!res.ok) return;
        const data = await res.json();
        $$('[data-metric]').forEach(n => {
            const value = n.dataset.metric.split('.').reduce((o, k) => (o ? o[k] : undefined), data);
            if (typeof value === 'number' && Number.isFinite(value)) n.textContent = number(value);
        });
        const month = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
        $$('[data-metric-updated]').forEach(n => {
            const src = n.dataset.metricUpdated;
            const iso = src === 'any' ? data.updated : (data[src] && data[src].updated) || data.updated;
            if (iso) n.textContent = month(iso);
        });
        if (data.scholar && data.scholar.by_year) { citationsByYear = data.scholar.by_year; drawCitations(); }
    } catch (e) { /* keep the values in the HTML */ }
}

// ------------------------------------------------------------
// Citations per year
// ------------------------------------------------------------
function drawCitations() {
    const host = $('[data-chart="citations"]');
    if (!host) return;
    const thisYear = new Date().getFullYear();
    const years = Object.keys(citationsByYear).sort();
    const max = Math.max(...years.map(y => citationsByYear[y]));
    const wide = host.clientWidth > 460;
    const box = el('div', 'cols');
    const say = y => `${y}: ${citationsByYear[y]} citations${+y === thisYear ? ' so far' : ''}`;
    years.forEach((y, n) => {
        const col = el('div');
        const bar = el('i', +y === thisYear ? 'is-part' : '');
        bar.style.setProperty('--v', (citationsByYear[y] / max).toFixed(4));
        bar.style.setProperty('--n', n);
        col.title = say(y);
        col.append(el('b', '', String(citationsByYear[y])), bar, el('small', '', wide ? y : '’' + y.slice(2)));
        box.append(col);
    });
    host.replaceChildren(box);
    host.setAttribute('role', 'img');
    host.setAttribute('aria-label', years.map(say).join('; '));
}

// ------------------------------------------------------------
// Publication list: type, quartile and free-text search
// ------------------------------------------------------------
function initPublications() {
    const tabs = $$('.pub-tab[data-target]'), qs = $$('.pub-tab[data-q]');
    const input = $('#pubSearch'), count = $('[data-pub-count]');
    const panels = ['journals', 'proceedings', 'books'].map(id => document.getElementById(id));
    const fold = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
    const entries = [];
    panels.forEach(p => $$(p.id === 'books' ? '.bento-card' : '.pub-item', p).forEach(node => entries.push({
        node, panel: p, text: fold(node.textContent.replace(/\s+/g, ' ')), q: ($('.pub-q', node) || { textContent: '' }).textContent.trim()
    })));
    const names = { journals: 'Journal papers', proceedings: 'Conference papers', books: 'Books and other' };
    panels.forEach(p => {
        const h = el('h3', 'pub-group', names[p.id]);
        h.hidden = true;
        p.prepend(h);
    });
    entries.forEach(e => { e.selected = Boolean($('.selected-badge', e.node)); });
    let target = 'journals', q = '', all = false;
    const more = el('button', 'btn list-more');
    more.type = 'button';
    more.addEventListener('click', () => {
        all = !all;
        if (all) apply(); else settle();
    });
    panels[panels.length - 1].after(more);

    function apply() {
        const words = fold(input.value).split(/\s+/).filter(Boolean);
        const searching = words.length > 0 || q !== '';
        let shown = 0;
        entries.forEach(e => {
            const ok = words.every(w => e.text.includes(w)) && (!q || e.q === q);
            e.node.hidden = !ok;
            if (ok && (searching || e.panel.id === target)) shown++;
        });
        tabs.forEach(t => t.setAttribute('aria-pressed', String(!searching && t.dataset.target === target)));
        qs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.q === q)));
        // the first view shows only the papers marked "Selected Work"
        const here = entries.filter(e => e.panel.id === target);
        const chosen = here.filter(e => e.selected);
        const canFold = !searching && chosen.length > 0;
        const folded = canFold && !all;
        if (folded) here.forEach(e => { e.node.hidden = !e.selected; });
        document.getElementById('papers').classList.toggle('is-folded', folded);
        more.hidden = !canFold;
        more.textContent = folded ? `Show all ${here.length} ${names[target].toLowerCase()}` : 'Show only the selected ones';
        panels.forEach(p => {
            const any = entries.some(e => e.panel === p && !e.node.hidden);
            p.hidden = searching ? !any : p.id !== target;
            $('.pub-group', p).hidden = !searching;
            let last = '';
            $$('.pub-item', p).forEach(li => {
                if (li.hidden) return;
                const y = $('.pub-year', li).textContent;
                li.classList.toggle('same-year', y === last);
                last = y;
            });
        });
        count.textContent = folded ? `${chosen.length} selected of ${here.length}` : !searching ? '' : shown === 0 ? 'Nothing matches. Try a co-author’s surname or a year.' : `${shown} of ${entries.length} records`;
    }
    // a shorter list must not end up behind the toolbar, which sticks to the top
    function settle() {
        apply();
        const bar = $('#list').getBoundingClientRect();
        const first = panels.find(p => !p.hidden);
        const hiddenBy = first ? bar.bottom - first.getBoundingClientRect().top : 0;
        if (hiddenBy > 1) scrollBy({ top: -hiddenBy, behavior: 'instant' });
    }
    tabs.forEach(t => t.addEventListener('click', () => { target = t.dataset.target; q = ''; all = false; input.value = ''; settle(); }));
    qs.forEach(t => t.addEventListener('click', () => { q = t.dataset.q; settle(); }));
    input.addEventListener('input', settle);
    $$('[data-find]').forEach(a => a.addEventListener('click', () => { q = ''; input.value = a.dataset.find; apply(); }));
    apply();
}

// ------------------------------------------------------------
// Projects: the ones marked data-lead first, the rest on request
// ------------------------------------------------------------
function initProjects() {
    const list = $('.project-list');
    const cards = $$('.project', list), rest = cards.filter(c => !('lead' in c.dataset));
    if (!rest.length || rest.length === cards.length) return;
    const more = el('button', 'btn list-more');
    more.type = 'button';
    let open = false;
    const show = () => {
        rest.forEach(c => { c.hidden = !open; });
        more.textContent = open ? 'Show fewer projects' : `Show all ${cards.length} projects`;
        more.setAttribute('aria-expanded', String(open));
    };
    more.addEventListener('click', () => {
        open = !open;
        show();
        if (!open) $('#projects').scrollIntoView({ block: 'start' });
    });
    list.after(more);
    show();
}

// ------------------------------------------------------------
// News
// ------------------------------------------------------------
function buildNews() {
    const host = $('[data-news]');
    if (!host) return;
    const link = (a, item) => { a.href = item.url; a.target = '_blank'; a.rel = 'noopener'; return a; };
    const lead = NEWS_ITEMS.find(n => n.ranks);
    if (lead) {
        const box = el('div', 'rank');
        const intro = el('div', 'rank-intro');
        intro.append(el('h3', '', 'News'), el('p', '', 'Scholarly Index 2026, based on the 2021–2025 impact window. My rank in two fields:'), link(el('a', '', 'Read the announcement'), lead));
        const board = el('div', 'rank-board');
        lead.ranks.forEach(r => {
            const row = el('div');
            const dl = el('dl');
            [[r.world, 'in the world'], [r.national, 'in Türkiye']].forEach(([n, where]) => {
                const d = el('div');
                d.append(el('dt', '', where), el('dd', '', '#' + n));
                dl.append(d);
            });
            row.append(el('p', '', r.field), dl);
            board.append(row);
        });
        box.append(intro, board);
        host.append(box);
    }
    const wrap = el('div', 'bulletins');
    const list = el('ol');
    const view = el('div', 'b-view');
    view.setAttribute('aria-hidden', 'true');
    NEWS_ITEMS.filter(n => n !== lead).forEach((item, i) => {
        const li = el('li');
        const a = link(el('a'), item);
        const src = el('span', 'b-src', item.meta);
        src.append(el('br'), item.source);
        a.append(src, el('strong', '', item.title), el('p', '', item.summary));
        li.append(a);
        list.append(li);
        if (!item.image) return;
        const img = el('img', i === 0 ? 'is-on' : '');
        img.src = item.image; img.alt = ''; img.loading = 'lazy';
        view.append(img);
        const show = () => $$('img', view).forEach(x => x.classList.toggle('is-on', x === img));
        a.addEventListener('pointerenter', show);
        a.addEventListener('focus', show);
    });
    wrap.append(list, view);
    host.append(wrap);
}

// ------------------------------------------------------------
// The taxiway centreline: a path in the page margins that swings
// across between sections, with an aircraft that follows the scroll.
// ------------------------------------------------------------
function initTaxiLine() {
    const wrap = $('.taxi'), main = $('main'), air = window.KDAir;
    if (!wrap || !air) return;
    const paths = $$('path', wrap), svg = $('svg', wrap), plane = $('canvas', wrap);
    let table = [], pos = null, want = 0, at = 0, heading = Math.PI / 2, facing = 1, raf = 0, top0 = 0;

    function build() {
        if (getComputedStyle(wrap).display === 'none') { table = []; return; }
        const W = main.clientWidth, H = main.scrollHeight;
        const box = $('.figures dl').getBoundingClientRect();
        const L = Math.max(24, box.left * .5), R = W - L;
        const scroll = window.scrollY, y = n => n.getBoundingClientRect().top + scroll - main.offsetTop;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        top0 = y($('.figures'));
        const stops = ['#papers', '#projects', '#courses', '#labs', '#news'].map(s => y($(s)));
        const end = y($('.runway-strip')) + $('.runway-strip').offsetHeight / 2;
        let x = L, d = `M${x} ${top0}`;
        stops.forEach((s, i) => {
            if (i % 2) return;           // swing across at every other boundary
            const to = x === L ? R : L, r = 46, m = to > x ? 1 : -1;
            d += `L${x} ${s - r}A${r} ${r} 0 0 ${m > 0 ? 0 : 1} ${x + m * r} ${s}L${to - m * r} ${s}A${r} ${r} 0 0 ${m > 0 ? 1 : 0} ${to} ${s + r}`;
            x = to;
        });
        if (x === L) { const s = stops[stops.length - 1], r = 46; d += `L${x} ${s - r}A${r} ${r} 0 0 0 ${x + r} ${s}L${R - r} ${s}A${r} ${r} 0 0 1 ${R} ${s + r}`; x = R; }
        d += `L${x} ${end - 46}A46 46 0 0 1 ${x - 46} ${end}L${x - 90} ${end}`;
        paths.forEach(p => p.setAttribute('d', d));
        const len = paths[0].getTotalLength();
        // read the path by scroll position: horizontal runs get 420 px of scroll
        table = [];
        const step = 12;
        let v = 0, prev = paths[0].getPointAtLength(0);
        for (let s = 0; s <= len; s += step) {
            const p = paths[0].getPointAtLength(s);
            table.push({ s, x: p.x, y: p.y });
            prev = p;
        }
        table.end = end;
        const px = 54;
        const sp = air.sprite('B738', '#c8102e', px * 1.2, night());
        plane.width = sp.top.width; plane.height = sp.top.height;
        plane.style.width = plane.style.height = sp.css + 'px';
        plane.dataset.half = sp.css / 2;
        const c = plane.getContext('2d');
        c.globalAlpha = .34; c.drawImage(sp.under, 5, 8); c.globalAlpha = 1; c.drawImage(sp.top, 0, 0);
        aim();
        at = want;
        place();
    }
    // aircraft sits near the middle of the window; on a crossing it moves
    // sideways while the window scrolls the last and next 160 px
    function aim() {
        if (!table.length) return;
        const target = window.scrollY - main.offsetTop + window.innerHeight * .52;
        let lo = 0, hi = table.length - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; if (table[m].y < target) lo = m + 1; else hi = m; }
        let i = lo;
        const y = table[i].y;
        let a = i, b = i;
        while (a > 0 && Math.abs(table[a - 1].y - y) < 1) a--;
        while (b < table.length - 1 && Math.abs(table[b + 1].y - y) < 1) b++;
        want = table[i].s;
        if (b - a > 6) want = table[b].s;
    }
    function place() {
        if (!table.length) return;
        const f = clampTo(at / 12, 0, table.length - 1.001), i = Math.floor(f), u = f - i;
        const p = table[i], n = table[i + 1];
        const x = p.x + (n.x - p.x) * u, y = p.y + (n.y - p.y) * u;
        const h = Math.atan2(n.y - p.y, n.x - p.x) + (facing < 0 ? Math.PI : 0);
        let d = (h - heading) % (Math.PI * 2);
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        heading += d * (reducedMotion ? 1 : .16);
        const half = +plane.dataset.half || 0;
        plane.style.transform = `translate(${x - half}px, ${y - half}px) rotate(${heading}rad)`;
        plane.style.opacity = y > table.end - 30 || at < 4 ? 0 : 1;
        return Math.abs(d) > .01;
    }
    function run() {
        const gap = want - at;
        const v = clampTo(gap * .09, -46, 46);
        if (Math.abs(gap) > 3) facing = gap > 0 ? 1 : -1;
        at += Math.abs(gap) < .5 ? gap : v;
        const turning = place();
        raf = Math.abs(want - at) > .5 || turning ? requestAnimationFrame(run) : 0;
    }
    addEventListener('scroll', () => {
        aim();
        if (reducedMotion) { at = want; place(); return; }
        // after a jump the aircraft is simply there
        if (Math.abs(want - at) > 2600) at = want;
        if (!raf) raf = requestAnimationFrame(run);
    }, { passive: true });
    let t = 0, seen = '';
    new ResizeObserver(() => {
        const key = main.clientWidth + 'x' + main.scrollHeight;
        if (key === seen) return;
        seen = key;
        clearTimeout(t); t = setTimeout(build, 140);
    }).observe(main);
    new MutationObserver(build).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    build();
}

// ------------------------------------------------------------
// Contact: the same aircraft lines up and takes off with the scroll
// ------------------------------------------------------------
function initRunway() {
    const section = $('#contact'), canvas = $('.runway-plane'), strip = $('.runway-strip'), air = window.KDAir;
    if (!section || !air) return;
    const c = canvas.getContext('2d');
    let shown = 0, want = 0, raf = 0;
    function draw() {
        const W = section.clientWidth, H = section.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, W, H);
        const y0 = strip.offsetTop + strip.offsetHeight / 2;
        const px = clampTo(strip.offsetHeight * 1.5, 120, 250);
        const p = shown;
        const roll = Math.min(1, p / .62), climb = clampTo((p - .5) / .5, 0, 1);
        const x = W - px * .62 - roll * roll * W * .52 - climb * W * .3;
        const y = y0 - climb * climb * H * .62;
        const a = Math.PI + Math.atan2(climb * climb * H * .62 * 1.2, W * .42) * Math.min(1, climb * 1.6);
        const big = 1 + climb * .5, sp = air.sprite('B738', '#c8102e', px * 1.5, night());
        const d = sp.css / 1.5 * big, sh = 5 + climb * 130;
        c.save(); c.globalAlpha = .34 - climb * .14; c.translate(x + sh * .72, y + sh); c.rotate(a); c.drawImage(sp.under, -d / 2, -d / 2, d, d); c.restore();
        c.save(); c.translate(x, y); c.rotate(a); c.drawImage(sp.top, -d / 2, -d / 2, d, d);
        if (night()) {
            c.globalCompositeOperation = 'lighter';
            const L = px * big, s = L * .16, tip = sp.half * L;
            for (const [img, lx, ly] of [[air.LIGHT.red, -.13, -tip], [air.LIGHT.green, -.13, tip], [air.LIGHT.white, -.5, 0]]) c.drawImage(img, lx * L - s / 2, ly - s / 2, s, s);
        }
        c.restore();
    }
    function aim() {
        const r = strip.getBoundingClientRect(), vh = window.innerHeight;
        const room = document.documentElement.scrollHeight - vh - window.scrollY;   // left to scroll
        const travelled = vh * .92 - r.top;
        want = clampTo(travelled / Math.max(1, travelled + room), 0, 1);
        if (travelled < 0) want = 0;
    }
    function run() {
        shown += (want - shown) * .1;
        if (Math.abs(want - shown) < .001) shown = want;
        draw();
        raf = shown !== want ? requestAnimationFrame(run) : 0;
    }
    addEventListener('scroll', () => {
        if (reducedMotion) return;
        aim();
        if (!raf && Math.abs(want - shown) > .001) raf = requestAnimationFrame(run);
    }, { passive: true });
    new ResizeObserver(() => { if (reducedMotion) shown = .12; draw(); }).observe(section);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

// ------------------------------------------------------------
// Links within the page: a near target is scrolled to, a far one is
// jumped to, so that nobody has to watch the journey fly past on the
// way to the projects or back to the top.
// ------------------------------------------------------------
const tooFar = top => reducedMotion || Math.abs(top - window.scrollY) > window.innerHeight * 1.7;
function initLinks() {
    let t = 0;
    document.addEventListener('click', e => {
        const a = e.target.closest('a[href^="#"]'), to = a && (a.hash === '#top' || a.hash === '' ? document.body : document.getElementById(a.hash.slice(1)));
        if (!to) return;
        const root = document.documentElement;
        root.style.scrollBehavior = tooFar(to === document.body ? 0 : to.getBoundingClientRect().top + window.scrollY) ? 'auto' : 'smooth';
        clearTimeout(t); t = setTimeout(() => { root.style.scrollBehavior = ''; }, 1000);
    }, true);
}

// ------------------------------------------------------------
// The journey: scrolling flies the aircraft from stop to stop. Each
// stop has a card; the clearances show on the small radio, the place
// on the map on the small radar (js/radar.js).
// The 3D scene (js/journey.js and three.js) is loaded only when the
// section comes near. Without WebGL, or with reduced motion, the
// section is a plain list.
// ------------------------------------------------------------
function initJourney() {
    const root = $('.journey');
    if (!root) return;
    const stops = $$('.stop', root), last = stops.length - 1;
    const bar = $('.route-stops', root), back = $('[data-step="-1"]', root), next = $('[data-step="1"]', root), play = $('[data-play]', root), loud = $('[data-sound]', root), asList = $('[data-as-list]', root);
    let scene = null, scope = null, loading = false, current = -1, near = false;
    const isList = () => root.classList.contains('is-list');

    // a stop that lies a flight away gets more of the page than one down the taxiway
    const starts = [0], flown = { master: 1.1, merge: 1.1, samsun: .8, singapore: 1.4, dean: 1.4 };
    for (let i = 1; i <= last; i++) starts.push(starts[i - 1] + 1 + (flown[stops[i].dataset.scene] || 0));
    const total = starts[last];
    root.style.setProperty('--length', total);
    const unit = () => (root.offsetHeight - window.innerHeight) / total;
    const toPage = f => { const i = Math.min(last - 1, Math.floor(f)); return root.offsetTop + (starts[i] + (starts[i + 1] - starts[i]) * (f - i)) * unit(); };
    const where = () => {
        const u = clampTo((window.scrollY - root.offsetTop) / unit(), 0, total);
        let i = 0; while (i < last - 1 && starts[i + 1] <= u) i++;
        return i + (u - starts[i]) / (starts[i + 1] - starts[i]);
    };

    // the route: the airports, with their stops in between
    let group = null;
    const dots = stops.map((li, i) => {
        if (li.dataset.place) {
            const leg = el('li', 'leg'), name = el('span', 'leg-name', li.dataset.place + ' ');
            name.append(el('small', '', li.dataset.years));
            leg.append(name, group = el('ol'));
            bar.append(leg);
        }
        const item = el('li'), b = el('button');
        b.type = 'button';
        b.setAttribute('aria-label', `${$('.when', li).textContent}: ${$('h2, h3', li).textContent}`);
        b.addEventListener('click', () => { stopPlaying(); fly(i); });
        item.append(b);
        group.append(item);
        return item;
    });
    $$('.leg', bar).forEach(g => { g.style.flexGrow = Math.max(4, $$('li', g).length); });
    // where the dots are along the bar, 0 to 1
    let spots = [];
    const measure = () => { const b = bar.getBoundingClientRect(), w = Math.max(1, b.width - 16); spots = dots.map(d => { const q = d.getBoundingClientRect(); return (q.left + q.width / 2 - b.left - 8) / w; }); };
    measure();

    // ---- moving along the route
    let trip = 0;
    function halt() { cancelAnimationFrame(trip); trip = 0; }
    function fly(to, done) {
        halt();
        to = clampTo(to, 0, last);
        const from = where(), far = Math.abs(to - from);
        if (reducedMotion || !scene || far > 1.6) {
            // too far to fly: cut
            root.classList.add('is-cut');
            setTimeout(() => { scrollTo({ top: Math.round(toPage(to)) + 1, behavior: 'instant' }); if (scene) { scene.jump(to); chart(true); } root.classList.remove('is-cut'); if (done) done(); }, 260);
            return;
        }
        const i = Math.min(last - 1, Math.floor(Math.min(from, to) + .001)), time = Math.max(700, far * (starts[i + 1] - starts[i]) * 2900), t0 = performance.now();
        (function tick(now) {
            const t = clampTo((now - t0) / time, 0, 1), k = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
            scrollTo({ top: toPage(from + (to - from) * (t * .6 + k * .4)), behavior: 'instant' });
            if (t < 1) trip = requestAnimationFrame(tick); else { trip = 0; if (done) done(); }
        })(t0);
    }
    back.addEventListener('click', () => { stopPlaying(); fly(current - 1); });
    next.addEventListener('click', () => { stopPlaying(); if (current < last) fly(current + 1); else $('#papers').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }); });
    // the reader takes over at any time
    for (const type of ['wheel', 'touchstart']) addEventListener(type, () => { if (trip || playing) { halt(); stopPlaying(); } }, { passive: true });
    addEventListener('keydown', e => { if ((trip || playing) && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('button, a')) { halt(); stopPlaying(); } });

    // ---- play: time to read the card, then on to the next stop
    let playing = false, pause = 0;
    function stopPlaying() { playing = false; clearTimeout(pause); play.setAttribute('aria-pressed', 'false'); $('b', play).textContent = 'Play'; }
    function goOn() {
        clearTimeout(pause);
        if (!playing) return;
        const words = stops[current].innerText.trim().split(/\s+/).length;
        pause = setTimeout(() => { if (!playing) return; if (current >= last) stopPlaying(); else fly(current + 1, goOn); }, clampTo(1400 + words * 230, 3200, 15000));
    }
    play.addEventListener('click', () => {
        if (playing) { stopPlaying(); halt(); return; }
        playing = true; play.setAttribute('aria-pressed', 'true'); $('b', play).textContent = 'Pause';
        if (current >= last) fly(0, goOn); else fly(current + 1, goOn);
    });

    // ---- the radio: the last clearance given, then its readback
    const radio = $('.radio', root), said = [$('.radio-unit', radio), $('.radio-atc', radio), $('.radio-back', radio)];
    let message = null, timers = [];
    function transmit(i) {
        while (i > 0 && !stops[i].dataset.atc) i--;
        const d = stops[i].dataset;
        if (message === i) return;
        message = i; timers.forEach(clearTimeout);
        [d.unit, d.atc, d.back].forEach((text, k) => { said[k].textContent = text.replace('TC-KD', 'TC-\u2060KD').replace(/runway (\d)/g, 'runway\u00a0$1'); });
        said[2].classList.remove('is-in'); radio.classList.add('is-live');
        const spoken = noise && noise.on;      // the voices take longer than the eye
        timers = [setTimeout(() => said[2].classList.add('is-in'), spoken ? 4900 : 1500), setTimeout(() => radio.classList.remove('is-live'), spoken ? 9200 : 3400)];
    }

    // ---- the sound, off until somebody asks for it (js/sound.js)
    let maker = null, noise = null, wanted = false, hearing = false, heard = 0;
    const speak = () => { if (noise && noise.on && current >= 0) noise.say(stops[current].dataset.scene, Boolean(stops[current].dataset.atc)); };
    function hear(ms) {
        if (!noise || !noise.on || !scene) { hearing = false; return; }
        if (ms - heard > 32) { noise.update(scene.motion(), Math.min(.12, (ms - heard) / 1000)); heard = ms; }
        requestAnimationFrame(hear);
    }
    function ears() {
        const should = Boolean(wanted && scene && near && !isList() && !document.hidden);
        if (!noise || should === noise.on) return;
        if (!should) { noise.stop(); return; }
        noise.start(); speak();
        if (!hearing) { hearing = true; heard = performance.now(); requestAnimationFrame(hear); }
    }
    loud.addEventListener('click', () => {
        wanted = !wanted;
        loud.setAttribute('aria-pressed', String(wanted));
        if (wanted && !noise) noise = maker();
        ears();
    });
    document.addEventListener('visibilitychange', ears);

    // ---- the radar
    const range = $('.scope-range', root);
    let turning = false, clock = 0;
    function chart(cut) { if (scope && scene) { scope.set(scene.flight()); if (cut) scope.jump(); } }
    function sweep(ms) {
        if (!near || isList() || !scope) { turning = false; return; }
        if (ms - clock > 30) { clock = ms; chart(); const nm = `${scope.draw(ms / 1000)} NM`; if (range.textContent !== nm) range.textContent = nm; }
        requestAnimationFrame(sweep);
    }
    function look() { if (!turning && near && scope && !isList()) { turning = true; requestAnimationFrame(sweep); } }

    function mark(f) {
        const i = Math.round(f), k = Math.min(last - 1, Math.floor(f));
        bar.style.setProperty('--at', (spots[k] + (spots[k + 1] - spots[k]) * (f - k)).toFixed(4));
        if (i === current) return;
        current = i;
        stops.forEach((s, n) => s.classList.toggle('is-on', n === i));
        stops[i].scrollTop = 0;
        transmit(i); speak();
        dots.forEach((d, n) => {
            d.classList.toggle('is-past', n < i);
            if (n === i) d.firstChild.setAttribute('aria-current', 'step'); else d.firstChild.removeAttribute('aria-current');
        });
        $$('.leg', bar).forEach(g => g.classList.toggle('is-here', g.contains(dots[i])));
        back.disabled = i === 0;
        next.textContent = i === last ? 'Papers' : 'Next';
    }
    let seen = 0;
    function sync() {
        if (isList()) return;
        const f = where(), leap = Math.abs(f - seen) > 2.2;
        seen = f;
        if (!scene) mark(f);
        else if (leap) { scene.jump(f); mark(f); chart(true); }     // a jump, not a flight
        else scene.to(f);
    }
    async function load() {
        if (scene || loading || isList()) return;
        loading = true;
        try {
            const [{ start }, { radar }] = await Promise.all([import('./journey.js?v=2'), import('./radar.js?v=1')]);
            import('./sound.js?v=1').then(({ sound }) => { if (window.AudioContext || window.webkitAudioContext) { maker = sound; loud.hidden = false; measure(); mark(where()); } }).catch(() => {});
            scene = await start(root);
            scope = radar($('.scope canvas', root));
            scene.onmove = mark;
            scene.onlost = () => { list(true); asList.hidden = true; };
            scene.jump(where());
            chart(true); scope.draw(0);
            root.classList.add('is-live');
            scene.show(near); look();
            setTimeout(() => root.classList.add('is-open'), 900);
        } catch (e) { list(true); }
    }
    function list(on) {
        root.classList.toggle('is-list', on);
        asList.setAttribute('aria-pressed', String(on));
        asList.textContent = on ? 'Fly through it instead' : 'List';
        stopPlaying(); halt();
        if (scene) scene.show(!on && near);
        ears();
        if (!on) { current = -1; measure(); mark(0); load(); look(); }
    }
    asList.addEventListener('click', () => { list(!isList()); root.scrollIntoView({ behavior: 'instant' }); });

    new IntersectionObserver(es => { if (es[0].isIntersecting) load(); }, { rootMargin: '1200px 0px' }).observe(root);
    new IntersectionObserver(es => {
        near = es[es.length - 1].isIntersecting;
        if (scene) scene.show(near && !isList());
        if (near) { chart(true); look(); } else stopPlaying();
        ears();
    }).observe(root);
    addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', () => { measure(); sync(); if (scope) scope.resize(); });
    mark(0);
    const gl = (() => { try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch (e) { return false; } })();
    if (!gl) { list(true); asList.hidden = true; } else if (reducedMotion) list(true);
}

document.addEventListener('DOMContentLoaded', () => {
    buildNews();
    drawCitations();
    initPublications();
    initProjects();
    initJourney();
    initSigns();
    initTaxiLine();
    initRunway();
    loadMetrics();

    initLinks();
    $('.back-to-top').addEventListener('click', () => scrollTo({ top: 0, behavior: tooFar(0) ? 'instant' : 'smooth' }));
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
        const label = b.textContent;
        try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch (e) { b.textContent = b.dataset.copy; }
        setTimeout(() => { b.textContent = label; }, 1800);
    }));

    const seen = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
    }), { threshold: .04 });
    $$('.chart').forEach(n => seen.observe(n));
});

addEventListener('load', () => {
    if (typeof window.generateCV === 'function') $$('[data-cv]').forEach(b => { b.hidden = false; });
});
