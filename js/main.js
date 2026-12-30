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
// Highlight the current section without moving KD or hiding destinations.
// ------------------------------------------------------------
function initSigns() {
    const bar = $('.sign-way');
    const links = $$('a', bar);
    const sections = $$('main > section[data-name]');
    let current = null;
    const update = () => {
        const y = window.innerHeight * .34;
        let now = sections[0];
        for (const s of sections) if (s.getBoundingClientRect().top <= y) now = s;
        if (now === current) return;
        current = now;
        const active = links.find(a => a.hash === '#' + now.id);
        links.forEach(a => {
            if (a === active) a.setAttribute('aria-current', 'location');
            else a.removeAttribute('aria-current');
        });
        if (now.id === 'top') bar.scrollLeft = 0;
        if (active && bar.scrollWidth > bar.clientWidth) {
            const left = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
            bar.scrollTo({ left, behavior: reducedMotion ? 'instant' : 'smooth' });
        }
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
// The full career text is always in document order. Enhance it into a route
// only when native dialogs are available.
function initCareer() {
    const root = $('.career'), dialog = $('.career-dialog', root);
    if (!root || !dialog?.showModal) return;
    const body = $('.visit-body', dialog);
    root.classList.add('has-map');
    root.addEventListener('click', e => {
        const stop = e.target.closest('.milestone');
        if (!stop) return;
        const city = $('.city span', stop.closest('.career-row')).textContent;
        $('#visit', dialog).textContent = city + ' · ' + $('strong', stop).textContent;
        body.replaceChildren(...Array.from(stop.nextElementSibling.children, item => item.cloneNode(true)));
        dialog.showModal();
        dialog.scrollTop = 0;
    });
    $('.visit-head button', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        if (!dialog.open) body.replaceChildren();
    });
    dialog.addEventListener('click', e => {
        if (e.target.closest('a[href^="#"]')) dialog.close();
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
}

// One centreline for the whole page. Each turn has a real length in the SVG
// and a scroll interval, including the straight horizontal part of each row.
function initTaxiLine() {
    const wrap = $('.taxi'), main = $('main'), air = window.KDAir;
    if (!wrap || !air) return;
    const paths = $$('path', wrap), route = paths[0], svg = $('svg', wrap), plane = $('canvas', wrap);
    let scale = [], pins = [], gates = [], want = 0, at = 0, heading = Math.PI / 2, facing = 1;
    let half = 0, length = 0, raf = 0, lastFrame = 0;

    function build() {
        const W = main.clientWidth, H = main.scrollHeight;
        if (!W || !H || !svg.clientWidth) return;
        const origin = main.getBoundingClientRect().top;
        const y = node => node.getBoundingClientRect().top - origin;
        const L = Math.max(17, $('.figures dl').getBoundingClientRect().left / 2), R = W - L;
        const rows = $$('.has-map .career-row');
        const start = y($('.figures')), end = y($('.runway-strip')) + $('.runway-strip').offsetHeight / 2;
        const centres = rows.map(row => {
            const mark = $('.pin, .degree-strip, .stand', row);
            const b = mark.getBoundingClientRect();
            return b.top - origin + (mark.classList.contains('stand') ? b.height : b.height / 2);
        });
        const pitch = rows.length > 1 ? centres[1] - centres[0] : 180;
        // Visiting #about brings the plane just past the first bend. As the
        // reader scrolls, the plane gently settles toward the viewport centre.
        const reference = window.innerHeight * .49;
        // Leave each runway entirely on the straight part of its crossing.
        const strips = $$('.has-map .degree-strip').map(node => node.getBoundingClientRect());
        const radius = Math.max(8, Math.min(pitch * .5, W * .105,
            ...strips.map(box => Math.min(box.left - L, R - box.right) - 5)));
        // Give the vertical parts of narrow turns the same speed as the
        // rest of the route. At full width the two arcs meet in a hairpin.
        const bend = R - L + (Math.PI - 2) * radius;
        const halfRun = gap => gap * .5 * bend / (bend + Math.max(0, gap - 2*radius));
        const entry = W <= 720 ? .055 : .22;
        // Align #about with the approach to the first threshold, and ease
        // back to normal scroll tracking over the next two bends.
        const shift = rows.length ? clampTo(y($('.career')) + reference - centres[0]
            + (1 - 2*entry) * halfRun(pitch), -pitch * .45, pitch * .95) : 0;
        const first = centres[0] - halfRun(pitch) + shift;
        const lead = index => shift * Math.max(0, 1 - index * .22);
        // Runways and stands have different row heights. Split the scroll
        // interval at the midpoint between adjacent centrelines.
        const size = Math.min(64.8, Math.max(34, 2 * L - 2));
        let extra = 0;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        let x = L, d = `M${L} ${start}`, distance = 0, bottom = start;
        scale = [{ y: start, s: 0 }];
        pins = []; gates = [];
        function crossing(mid, span, r, row) {
            const to = x === L ? R : L, m = to > x ? 1 : -1;
            const before = distance + mid - r - bottom, tangent = x + m * r;
            const straight = R - L - 2 * r;
            d += `V${mid - r}a${r} ${r} 0 0 ${m > 0 ? 0 : 1} ${m*r} ${r}H${to-m*r}a${r} ${r} 0 0 ${m > 0 ? 1 : 0} ${m*r} ${r}`;
            const virtualStart = before + extra;
            if (row) {
                for (const button of $$('.milestone', row)) {
                    const strip = $('.degree-strip', button);
                    const stand = $('.stand', button);
                    const b = (strip || stand || $('.pin', button)).getBoundingClientRect();
                    const along = pos => before + Math.PI * r / 2 + m * (pos - tangent) + extra;
                    if (strip) {
                        pins.push({ button: $('.started', button), s: along(m > 0 ? b.left : b.right) });
                        pins.push({ button: $('.finished', button), s: along(m > 0 ? b.right : b.left) });
                    } else if (stand) {
                        // Local coordinates match the 120 × 130 stand drawing.
                        const unit = b.height / 130, radius = 36 * unit;
                        const nose = size * .5, depth = 98 * unit - nose;
                        const cx = b.left + b.width / 2;
                        const entry = cx - m * radius;
                        const start = along(entry), travel = .56 * straight + 200;
                        gates.push({ button, entry, cx, mid, radius, depth, m, start, travel, base: start - extra });
                        pins.push({ button, s: start + travel * .34 });
                        extra += travel;
                    } else {
                        pins.push({ button, s: along(b.left + b.width/2) });
                    }
                }
            }
            distance = before + straight + Math.PI * r;
            if (row) {
                const idx = rows.indexOf(row);
                const prev = mid - centres[idx - 1];
                const next = idx+1 < rows.length ? centres[idx+1] - mid : row.offsetHeight;
                if (!idx || prev > 2*r + .01) scale.push({ y: idx ? mid - halfRun(prev) + lead(idx) : first, s: virtualStart });
                scale.push({ y: mid + halfRun(next) + lead(idx+1), s: distance + extra });
            } else {
                scale.push({ y: mid - span, s: virtualStart }, { y: mid + span, s: distance + extra });
            }
            x = to;
            bottom = mid + r;
        }
        for (const [i, centre] of centres.entries()) {
            crossing(centre, 0, radius, rows[i]);
        }
        // Five passes already leave the plane on the Publications side.
        if (x === L) crossing(y($('#papers')), 144, 46);
        for (const id of ['#courses', '#news']) crossing(y($(id)), 148, 46);
        d += `V${end - 46}a46 46 0 0 1 -46 46h-44`;
        paths.forEach(p => p.setAttribute('d', d));
        length = route.getTotalLength();
        scale.push({ y: end, s: length + extra });

        const sprite = air.sprite('B738', '#c8102e', size, night());
        plane.width = sprite.top.width; plane.height = sprite.top.height;
        plane.style.width = plane.style.height = sprite.css + 'px';
        half = sprite.css / 2;
        const ctx = plane.getContext('2d');
        ctx.globalAlpha = .34; ctx.drawImage(sprite.under, 5, 8);
        ctx.globalAlpha = 1; ctx.drawImage(sprite.top, 0, 0);
        aim();
        at = want;
        place(1);
    }

    function aim() {
        if (!scale.length) return;
        const target = window.innerHeight * .49 - main.getBoundingClientRect().top;
        let i = 1;
        while (i < scale.length - 1 && scale[i].y < target) i++;
        const a = scale[i - 1], b = scale[i];
        const t = clampTo((target - a.y) / (b.y - a.y), 0, 1);
        want = a.s + (b.s - a.s) * t;
    }
    function standPose(g) {
        // Taxi in along the quarter-circle, hold nose-in, then push back
        // over the same line. Heading stays nose-in during the pushback.
        const u = clampTo((at - g.start) / g.travel, 0, 1);
        const t = Math.min(1, Math.min(u, 1-u) / .34);
        const arc = Math.PI * g.radius / 2;
        const d = (arc + g.depth - g.radius) * (t * (2 - t));
        const angle = Math.min(Math.PI / 2, d / g.radius);
        const x = g.entry + g.m * g.radius * Math.sin(angle);
        const y = g.mid - g.radius * (1 - Math.cos(angle)) - Math.max(0, d - arc);
        return { x, y, heading: g.m === 1 ? -angle : Math.PI + angle };
    }

    function place(turn) {
        if (!length) return false;
        let s = at, stand = null;
        for (const g of gates) {
            const u = (at - g.start) / g.travel;
            g.button.classList.toggle('docked', u >= .34 && u <= .66);
            if (u >= 1) s -= g.travel;
            else if (u >= 0) { stand = g; s = g.base; }
        }
        const p = stand ? standPose(stand) : route.getPointAtLength(s);
        const a = route.getPointAtLength(Math.max(0, s - 4)), b = route.getPointAtLength(Math.min(length, s + 4));
        const direction = stand ? p.heading : Math.atan2(b.y - a.y, b.x - a.x) + (facing < 0 ? Math.PI : 0);
        const delta = Math.atan2(Math.sin(direction - heading), Math.cos(direction - heading));
        heading += delta * (stand && Math.abs(delta) < Math.PI/2 ? 1 : turn);
        plane.style.transform = `translate(${p.x - half}px, ${p.y - half}px) rotate(${heading}rad)`;
        plane.style.opacity = s < 4 || length - s < 76 ? 0 : 1;
        for (const pin of pins) pin.button.classList.toggle('passed', pin.s <= at);
        return Math.abs(delta) > .01;
    }
    function run(now) {
        const dt = clampTo(now - lastFrame, 1, 40);
        lastFrame = now;
        const gap = want - at;
        if (Math.abs(gap) > 4) facing = gap > 0 ? 1 : -1;
        // Track a fast fling without leaving the plane multiple rows behind.
        const step = gap * (1 - Math.exp(-dt / 94));
        at += Math.abs(gap) < .6 ? gap : step;
        const turning = place(1 - Math.exp(-dt / 36));
        raf = Math.abs(want - at) > .5 || turning ? requestAnimationFrame(run) : 0;
    }
    let previous = window.scrollY;
    addEventListener('scroll', () => {
        aim();
        const jump = Math.abs(window.scrollY - previous) > window.innerHeight * .9;
        previous = window.scrollY;
        if (jump || reducedMotion) {
            cancelAnimationFrame(raf); raf = 0;
            at = want; facing = 1; place(1);
        } else if (!raf) {
            lastFrame = performance.now();
            raf = requestAnimationFrame(run);
        }
    }, { passive: true });
    let pending;
    const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(build); };
    addEventListener('resize', schedule);
    const resize = new ResizeObserver(schedule);
    for (const node of [main, $('.career'), $('.figures')]) if (node) resize.observe(node);
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts.ready.then(schedule);
    addEventListener('pageshow', schedule);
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
// Course trailers load only after a click. The MP4 link also works without a dialog.
function initTrailers() {
    const dialog = $('.trailer-dialog');
    if (!dialog?.showModal) return;
    const player = $('video', dialog);
    const title = $('#trailer-title', dialog);
    $$('.course-poster[href$=".mp4"]').forEach(link => {
        link.setAttribute('aria-haspopup', 'dialog');
        link.addEventListener('click', e => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            title.textContent = $('h3', link.closest('.course-card')).textContent;
            const poster = $('img', link);
            if (poster.naturalHeight) dialog.style.setProperty('--ratio', poster.naturalWidth / poster.naturalHeight);
            player.poster = poster.src;
            player.src = link.href;
            dialog.showModal();
            player.play().catch(() => { /* Native controls remain available. */ });
        });
    });
    $('button', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
        if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
        player.pause();
        player.removeAttribute('src');
        player.load();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    buildNews();
    drawCitations();
    initPublications();
    initProjects();
    initTrailers();
    initCareer();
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
