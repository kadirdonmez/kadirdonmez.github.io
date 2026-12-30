#!/usr/bin/env python3
"""Publish the weekly course pages on the site.

usage: python3 scripts/build_courses.py <dersler-folder> [site-repo]

<dersler-folder> is the Google Drive folder that holds the course folders
(AEROSPACE INSTRUMENTS/2027, MÜHENDİSLİKTE OPTİMİZASYON TEKNİKLERİ/2027,
İŞ HAYATI İÇİN İNGİLİZCE). Run it again after updating a presentation:

* copies each course's weekly HTML pages (unchanged) to courses/<slug>/week-NN.html;
  when a week has several files (e.g. "week 3.html" and "week 3 (1).html")
  the most recently modified one is used
* publishes the listed English editions alongside their originals only while open
* writes a course page courses/<slug>/index.html in the site design
* rewrites the Courses section of index.html

Which pages are open is set in data/courses.json:
  {"aerospace-instruments": {"open_weeks": 1, "open_accidents": 1}, ...}
Accident case studies unlock independently, in the order listed in Kazalar.
Only open pages are copied into the site; locked weeks appear as "locked" cards
(titles and summaries only, no link) and their files are not published at all.
English text missing from the original week headings lives in data/weekly-topics-en.json.

The styles for these pages live in styles/main.css ("Courses & course materials").
"""

import glob
import html
import json
import os
import re
import shutil
import sys

SRC = sys.argv[1]
REPO = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def text(fragment):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def esc(value):
    return html.escape(value, quote=True)


def head_info(path):
    """Return (h1 text, first paragraph after the h1)."""
    with open(path, encoding="utf-8") as fh:
        s = fh.read()
    m = re.search(r"<h1[^>]*>(.*?)</h1>(.*?)(?=<h2|<section)", s, re.S)
    if not m:
        raise SystemExit(f"no <h1> in {path}")
    paras = [text(p) for p in re.findall(r"<(?:p|div)[^>]*>(.*?)</(?:p|div)>", m.group(2), re.S)]
    paras = [p for p in paras if p]
    return text(m.group(1)), (paras[0] if paras else "")


def newest(paths):
    return max(paths, key=os.path.getmtime)


def collect(pattern, number_re):
    """Map week number -> newest source file matching pattern."""
    by_week = {}
    for path in glob.glob(os.path.join(SRC, pattern)):
        m = re.search(number_re, os.path.basename(path))
        if m:
            by_week.setdefault(int(m.group(1)), []).append(path)
    return {n: newest(paths) for n, paths in sorted(by_week.items())}


# ------------------------------------------------------------------ courses

# Keep the order from the teaching plan in Kazalar, regardless of filename or mtime.
ACCIDENTS = [
    "Birgenair 301", "Northwest 6231", "Aeroperu 603", "American Airlines 1572",
    "Varig 254", "Korean Air Cargo 8509", "Air France 447", "XL Airways Germany 888T", "THY 1951",
]

COURSES = [
    {
        "slug": "aerospace-instruments",
        "title_html": "Aerospace <i>Instruments</i>",
        "title": "Aerospace Instruments",
        "trailer": {"width": 1080, "height": 1350, "duration": "1:00"},
        "native": "Uçuş Gösterge Sistemleri",
        "level": "Undergraduate · UUM-421",
        "status": "Ongoing",
        "facts": ["Since 2022", "3 hrs / week", "Turkish & English"],
        "lede": ("How the instruments in a cockpit work: from the pitot-static system and the standard atmosphere "
                 "to gyroscopic instruments, the magnetic compass, the air data computer, and AHRS/IRS. Each week is "
                 "an interactive page with a hands-on lab, a self-test, a glossary and sources."),
        "meta": [("Open", "{open}"), ("Level", "Undergraduate"), ("Since", "2022"), ("Materials", "TR / EN")],
        "pages_lang": "tr",
        "weeks_src": ("AEROSPACE INSTRUMENTS/2027/*.html", r"\(Hafta (\d+)\)"),
        "english_editions": {
            "week-01.html": "AEROSPACE INSTRUMENTS/2027/English/Pitot-static system - Week 1.html",
            "accident-birgenair-301.html": "AEROSPACE INSTRUMENTS/2027/English/Birgenair 301 - Accident case study.html",
        },
        "week_label": "Week",
        "extras_title": "Accident case studies",
        "extras_key": "open_accidents",
        "extras_sub_lang": "en",
        "extras": [
            (f"AEROSPACE INSTRUMENTS/2027/Kazalar/{name} (Kaza incelemesi).html",
             f"accident-{name.lower().replace(' ', '-')}.html", f"Case {i:02d}")
            for i, name in enumerate(ACCIDENTS, 1)
        ],
    },
    {
        "slug": "business-english",
        "title_html": "Business English <i>for Aviation</i>",
        "title": "Business English for Aviation",
        "trailer": {"width": 1080, "height": 1080, "duration": "0:56"},
        "native": "İş Hayatı İçin İngilizce (Havacılık)",
        "level": "Undergraduate",
        "status": "From 2027",
        "status_new": True,
        "facts": ["Starts 2027", "B1 → C1", "In English", "+ Midterm review"],
        "lede": ("English for aviation careers. Each week pairs three short readings (a real incident, a new "
                 "technology and a career skill) with grammar, listening and speaking practice, YDS-style questions "
                 "and a word bank. The course builds from B1 to C1."),
        "meta": [("Open", "{open}"), ("Level", "B1 → C1"), ("Starts", "2027"), ("Language", "English")],
        "pages_lang": "en",
        "weeks_src": ("İŞ HAYATI İÇİN İNGİLİZCE/Aviation reader week *.html", r"week (\d+)(?: \(\d+\))?\.html$"),
        "english_editions": {
            "week-01.html": "İŞ HAYATI İÇİN İNGİLİZCE/Aviation reader week 1 (English edition).html",
        },
        "week_label": "Week",
        "levels": [("B1", 1, 5), ("B2", 6, 10), ("C1", 11, 15)],
        "midterm": ("İŞ HAYATI İÇİN İNGİLİZCE/Aviation reader midterm review*.html", "midterm-review.html", 8),
    },
    {
        "slug": "optimization",
        "title_html": "Optimization Techniques <i>in Engineering</i>",
        "title": "Optimization Techniques in Engineering",
        "trailer": {"width": 1920, "height": 1080, "duration": "1:03"},
        "native": "Mühendislikte Optimizasyon Teknikleri",
        "level": "Graduate",
        "status": "Ongoing",
        "facts": ["Since 2022", "3 hrs / week", "Turkish & English"],
        "lede": ("Operations research from first principles: modelling, linear programming, the simplex method, "
                 "integer and scheduling models, then optimisation in Python with Pyomo for linear, integer, "
                 "nonlinear and mixed-integer problems. Every week opens with a hands-on puzzle."),
        "meta": [("Open", "{open}"), ("Level", "Graduate"), ("Since", "2022"), ("Materials", "TR / EN")],
        "pages_lang": "tr",
        "weeks_src": ("MÜHENDİSLİKTE OPTİMİZASYON TEKNİKLERİ/2027/Haftalık sayfalar/Hafta_*.html", r"Hafta_(\d+)"),
        "english_editions": {
            "week-01.html": "MÜHENDİSLİKTE OPTİMİZASYON TEKNİKLERİ/2027/Haftalık sayfalar/Week_01.html",
        },
        "week_label": "Week",
        "strip_prefix": r"^\d+\.\s*hafta:\s*",
    },
    {
        "slug": "advanced-optimization",
        "poster": "poster.svg",
        "title_html": "Advanced Optimization <i>Techniques</i>",
        "title": "Advanced Optimization Techniques",
        "native": "Aeronautical and Aerospace Engineering · PhD programme",
        "level": "PhD",
        "status": "From 2027",
        "status_new": True,
        "facts": ["Starts 2027", "3 hrs / week", "Turkish & English"],
        "lede": ("Doctoral course in the Aeronautical and Aerospace Engineering programme. The course readings follow "
                 "the classic papers behind the methods in Hillier & Lieberman and Winston, and the real-world "
                 "applications that show what these models achieved in practice."),
        "meta": [("Open", "{open}"), ("Level", "PhD"), ("Starts", "2027"), ("Materials", "TR / EN")],
        "pages_lang": "tr",
        "extras_title": "Course readings",
        "english_editions": {
            "reading-classic-papers.html": "MÜHENDİSLİKTE OPTİMİZASYON TEKNİKLERİ/2027/Doktora okumaları/Classic_Papers.html",
        },
        "extras": [
            ("MÜHENDİSLİKTE OPTİMİZASYON TEKNİKLERİ/2027/Doktora okumaları/Klasik_Makaleler.html",
             "reading-classic-papers.html", "Reading"),
            ("MÜHENDİSLİKTE OPTİMİZASYON TEKNİKLERİ/2027/Doktora okumaları/Basari_Hikayeleri.html",
             "reading-success-stories.html", "Reading"),
        ],
    },
]

PAST_COURSES = [
    ("Basic Aircraft Knowledge", "2022 – 2024", "English · 2 hrs"),
    ("Basic Aerodynamics", "2022 – 2024", "English · 7 hrs"),
]


def level_of(course, n):
    for name, lo, hi in course.get("levels", []):
        if lo <= n <= hi:
            return name
    return None


# ------------------------------------------------------------------ open / locked pages

CONFIG_PATH = os.path.join(REPO, "data", "courses.json")
with open(os.path.join(os.path.dirname(__file__), "..", "data", "weekly-topics-en.json"), encoding="utf-8") as fh:
    TOPICS_EN = json.load(fh)
DEFAULT_CONFIG = {
    "aerospace-instruments": {"open_weeks": 1, "open_accidents": 1},
    "business-english": {"open_weeks": 1, "midterm_open": False},
    "optimization": {"open_weeks": 1},
    "advanced-optimization": {"open_readings": 1},
}
if os.path.exists(CONFIG_PATH):
    with open(CONFIG_PATH, encoding="utf-8") as fh:
        CONFIG = json.load(fh)
else:
    CONFIG = DEFAULT_CONFIG
    os.makedirs(os.path.dirname(CONFIG_PATH), exist_ok=True)
    with open(CONFIG_PATH, "w", encoding="utf-8") as fh:
        json.dump(CONFIG, fh, indent=2)
        fh.write("\n")

# ------------------------------------------------------------------ copy + metadata

for c in COURSES:
    cfg = CONFIG.get(c["slug"], {})
    open_weeks = int(cfg.get("open_weeks", 0))
    open_extras = int(cfg.get(c.get("extras_key", "open_readings"), 0))
    out_dir = os.path.join(REPO, "courses", c["slug"])
    os.makedirs(out_dir, exist_ok=True)
    weeks = {}
    if c.get("weeks_src"):
        pattern, number_re = c["weeks_src"]
        weeks = collect(pattern, number_re)
        if sorted(weeks) != list(range(1, 16)):
            raise SystemExit(f"{c['slug']}: expected weeks 1-15, found {sorted(weeks)}")
    c["weeks"] = []
    for n, src in weeks.items():
        target = f"week-{n:02d}.html"
        is_open = n <= open_weeks
        if is_open:
            shutil.copyfile(src, os.path.join(out_dir, target))
        title, sub = head_info(src)
        if c.get("strip_prefix"):
            sub = re.sub(c["strip_prefix"], "", sub, flags=re.I)
        if c["pages_lang"] == "en":
            en_title, description = title, sub
            if target in c.get("english_editions", {}):
                description = sub.split(" Read, listen,")[0]
        else:
            topic = TOPICS_EN[c["slug"]][str(n)]
            en_title = topic.get("title", sub)
            description = topic["description"]
        c["weeks"].append({"n": n, "file": target, "title": title, "sub": sub, "level": level_of(c, n),
                           "en_title": en_title, "description": description,
                           "open": is_open, "source": os.path.relpath(src, SRC)})
    c["extra_items"] = []
    for i, (src_rel, target, kind) in enumerate(c.get("extras", []), start=1):
        src = os.path.join(SRC, src_rel)
        is_open = i <= open_extras
        if is_open:
            shutil.copyfile(src, os.path.join(out_dir, target))
        title, sub = head_info(src)
        c["extra_items"].append({"file": target, "title": title, "sub": sub, "kind": kind, "open": is_open,
                                 "source": src_rel})
    if c.get("midterm"):
        pattern, target, after = c["midterm"]
        src = newest(glob.glob(os.path.join(SRC, pattern)))
        is_open = bool(cfg.get("midterm_open", False))
        if is_open:
            shutil.copyfile(src, os.path.join(out_dir, target))
        title, sub = head_info(src)
        c["midterm_item"] = {"file": target, "title": title, "sub": sub, "after": after, "open": is_open,
                             "source": os.path.relpath(src, SRC)}
    c["extras_open"] = sum(item["open"] for item in c["extra_items"])
    if c["weeks"]:
        c["open_count"], c["total_count"] = sum(w["open"] for w in c["weeks"]), len(c["weeks"])
    else:
        c["open_count"], c["total_count"] = c["extras_open"], len(c["extra_items"])
    # only open pages stay in the site; locked or moved pages are removed
    keep = {w["file"] for w in c["weeks"] if w["open"]} | {i["file"] for i in c["extra_items"] if i["open"]}
    for item in c["weeks"] + c["extra_items"]:
        edition = c.get("english_editions", {}).get(item["file"])
        if item["open"] and edition:
            target = item["file"].removesuffix(".html") + "-en.html"
            shutil.copyfile(os.path.join(SRC, edition), os.path.join(out_dir, target))
            item["english_file"] = target
            if item.get("kind") == "Reading":
                item["sub"], _ = head_info(os.path.join(out_dir, target))
            keep.add(target)
    keep.add("index.html")
    if c.get("midterm_item") and c["midterm_item"]["open"]:
        keep.add(c["midterm_item"]["file"])
    for old in glob.glob(os.path.join(out_dir, "*.html")):
        if os.path.basename(old) not in keep:
            os.remove(old)
            print(f"removed courses/{c['slug']}/{os.path.basename(old)} (locked or no longer in the course)")

# ------------------------------------------------------------------ shared bits

ARROW = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
         'stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>')
LOCK = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
        'stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/>'
        '<path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>')
BACK = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
        'stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>')

with open(os.path.join(REPO, "index.html"), encoding="utf-8", newline="") as fh:
    INDEX_RAW = fh.read()
CRLF = "\r\n" in INDEX_RAW
FAVICON = re.search(r'<link rel="icon"[^>]*>', INDEX_RAW).group(0)
CSS_VERSION = "27"


def edition_labels(c):
    return ("Türkçe", "English") if c["pages_lang"] == "tr" else ("With Turkish help", "English only")


def card_text(c, item):
    lang = c["pages_lang"]
    lines = [f'<h3 lang="{lang}">{esc(item["title"])}</h3>']
    if "n" not in item:
        lines.append(f'<p lang="en">{esc(item["sub"])}</p>')
    else:
        if lang == "tr":
            if item["sub"] != item["en_title"]:
                lines.append(f'<p class="week-subject" lang="tr">{esc(item["sub"])}</p>')
            lines.append(f'<h4 lang="en">{esc(item["en_title"])}</h4>')
        lines.append(f'<p class="week-description" lang="en">{esc(item["description"])}</p>')
    return "\n                    ".join(lines)


def edition_card(c, item, tag, level=""):
    original, english = edition_labels(c)
    lang = c["pages_lang"]
    special = " is-special" if "kind" in item else ""
    return f'''                <article class="week-card{special}">
                    <span class="week-num"><span>{esc(tag)}</span>{level}</span>
                    {card_text(c, item)}
                    <div class="week-editions">
                        <a href="{item["file"]}" lang="{lang}" hreflang="{lang}">{original}</a>
                        <a href="{item["english_file"]}" hreflang="en">{english}</a>
                    </div>
                </article>'''


def week_card(c, w):
    level = f'<span class="week-level">{w["level"]}</span>' if w.get("level") else ""
    if w.get("english_file"):
        return edition_card(c, w, f'{c["week_label"]} {w["n"]:02d}', level)
    if not w["open"]:
        return f'''                <div class="week-card is-locked" aria-disabled="true">
                    <span class="week-num"><span>{esc(c["week_label"])} {w["n"]:02d}</span>{level}</span>
                    {card_text(c, w)}
                    <span class="week-open">{LOCK} Opens later</span>
                </div>'''
    return f'''                <a class="week-card" href="{w["file"]}">
                    <span class="week-num"><span>{esc(c["week_label"])} {w["n"]:02d}</span>{level}</span>
                    {card_text(c, w)}
                    <span class="week-open">Open {ARROW}</span>
                </a>'''


def special_card(c, item, tag):
    if item.get("english_file"):
        return edition_card(c, item, tag)
    lang = c["pages_lang"] if tag != "Reading" else "tr"
    sub_lang = c.get("extras_sub_lang", lang)
    if not item["open"]:
        return f'''                <div class="week-card is-special is-locked" aria-disabled="true">
                    <span class="week-num"><span>{esc(tag)}</span></span>
                    <h3 lang="{lang}">{esc(item["title"])}</h3>
                    <p lang="{sub_lang}">{esc(item["sub"])}</p>
                    <span class="week-open">{LOCK} Opens later</span>
                </div>'''
    return f'''                <a class="week-card is-special" href="{item["file"]}">
                    <span class="week-num"><span>{esc(tag)}</span></span>
                    <h3 lang="{lang}">{esc(item["title"])}</h3>
                    <p lang="{sub_lang}">{esc(item["sub"])}</p>
                    <span class="week-open">Open {ARROW}</span>
                </a>'''


def course_page(c):
    blocks = []
    if c.get("levels"):
        for name, lo, hi in c["levels"]:
            cards = []
            for w in c["weeks"]:
                if lo <= w["n"] <= hi:
                    cards.append(week_card(c, w))
                    mid = c.get("midterm_item")
                    if mid and w["n"] == mid["after"]:
                        cards.append(special_card(c, mid, "Midterm review"))
            blocks.append(f'''            <div class="week-group">
                <h2 class="week-group-title"><span class="label">Level {name}</span><span class="week-group-range">Weeks {lo}–{hi}</span></h2>
                <div class="week-grid">
{chr(10).join(cards)}
                </div>
            </div>''')
    elif c["weeks"]:
        cards = "\n".join(week_card(c, w) for w in c["weeks"])
        blocks.append(f'''            <div class="week-group">
                <h2 class="week-group-title"><span class="label">Weekly lecture pages</span><span class="week-group-range">Weeks 1–15</span></h2>
                <div class="week-grid">
{cards}
                </div>
            </div>''')
    if c.get("extra_items"):
        cards = "\n".join(special_card(c, item, item["kind"]) for item in c["extra_items"])
        group_id = ' id="accidents"' if c["weeks"] else ""
        group_note = c.get("extras_note", f'{c["extras_open"]} / {len(c["extra_items"])} open')
        blocks.append(f'''            <div class="week-group"{group_id}>
                <h2 class="week-group-title"><span class="label">{esc(c["extras_title"])}</span><span class="week-group-range">{esc(group_note)}</span></h2>
                <div class="week-grid">
{cards}
                </div>
            </div>''')

    opened = f'{c["open_count"]} / {c["total_count"]}'
    if c["weeks"] and c["extra_items"]:
        opened += " weeks"
    meta = "\n".join(f'                    <div><dt>{esc(k)}</dt><dd>{esc(v.replace("{open}", opened))}</dd></div>'
                     for k, v in c["meta"])
    if not c["weeks"]:
        note = ("Choose Türkçe or English to explore the stories behind 18 classic papers. "
                "Select a volume on the bookshelf to read its story and find the original reference. "
                "Further readings open during the semester.")
    elif c["pages_lang"] == "tr" and c.get("english_editions"):
        note = ("Choose Türkçe or English where both editions are available. Use presentation mode in class "
                "or work through the interactive exercises at your own pace. Your answers stay in your browser. "
                "New weeks open as the semester progresses.")
    elif c["pages_lang"] == "tr":
        note = ("Each week is a self-contained interactive page that runs in the browser on a laptop, tablet or phone. "
                "Pages are in Turkish; use the presentation view on the page to show it in class. Answers you enter "
                "stay in your own browser. New weeks open as the semester progresses.")
    else:
        note = ("Choose <b>With Turkish help</b> for Turkish translations or <b>English only</b> where available. "
                "Listen to the readings, click a word for its meaning and check your answers. Your answers and "
                "scores stay in your browser. New weeks open as the semester progresses.")
    if c["weeks"] and c["extra_items"]:
        note += ' <a href="#accidents"><strong><u>Accident case studies</u> ↓</strong></a>'
    title = esc(c["title"])
    trailer = c.get("trailer")
    video = ""
    if trailer:
        video = f'''
                <figure class="course-trailer">
                    <figcaption>
                        <span class="label">Course trailer</span>
                        <span>{trailer["duration"]}</span>
                    </figcaption>
                    <video controls playsinline preload="none" poster="trailer.jpg"
                        width="{trailer["width"]}" height="{trailer["height"]}"
                        aria-label="{title} course trailer" src="trailer.mp4">
                        <a href="trailer.mp4">Watch the {title} course trailer</a>
                    </video>
                </figure>'''
    elif c.get("poster"):
        video = f'''
                <figure class="course-trailer">
                    <img src="{c["poster"]}" alt="" width="1600" height="940">
                </figure>'''
    return f'''<!DOCTYPE html>
<html lang="en" data-theme="light">

<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#4b7040" />
    <title>{title} — Course materials | Kadir Dönmez</title>
    <meta name="description" content="{esc(c["lede"])}" />
    <meta property="og:title" content="{title} — Course materials" />
    <meta property="og:description" content="{esc(c["lede"])}" />
    <meta property="og:type" content="website" />
    {FAVICON}
    <link rel="preload" href="../../styles/fonts/overpass-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
    <!-- Day and night: applied before first paint -->
    <script src="../../js/theme.js?v=1"></script>
    <link rel="stylesheet" href="../../styles/main.css?v={CSS_VERSION}">
    <link rel="stylesheet" href="../../styles/reviews.css?v=2">
</head>

<body class="course-page">
    <header class="signs">
        <nav class="sign-row" aria-label="Main">
            <a class="sign sign-here" href="../../" aria-label="Kadir Dönmez, home page"><b>KD</b><span>Teaching</span></a>
            <div class="sign sign-way menu">
                <a href="../../#courses">All courses</a>
                <a href="../../">Home</a>
            </div>
        </nav>
        <div class="sign-tools">
            <button id="themeBtn" class="tool theme-toggle" type="button" aria-label="Switch between day and night">
                <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M5.3 5.3 7 7M17 17l1.7 1.7M2.5 12h2.4M19.1 12h2.4M5.3 18.7 7 17M17 7l1.7-1.7"/></svg>
                <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.6A8.4 8.4 0 0 1 9.4 4 8.4 8.4 0 1 0 20 14.6z"/></svg>
                <span data-samsun-clock></span>
            </button>
        </div>
    </header>

    <main>
        <section class="course-hero">
            <div class="container">
                <a class="course-back" href="../../#courses">{BACK}All courses</a>
                <span class="label">{esc(c["level"])} · Course materials</span>
                <h1>{c["title_html"]}</h1>
                <p class="course-native">{esc(c["native"])}</p>
                <p class="course-lede">{esc(c["lede"])}</p>
                <dl class="course-meta-strip">
{meta}
                </dl>{video}
            </div>
        </section>

        <section class="course-weeks-section">
            <div class="container">
                <p class="course-note">{note}</p>
{chr(10).join(blocks)}
                <section class="course-reviews" data-course="{esc(c['slug'])}" aria-labelledby="reviews-title" hidden></section>
            </div>
        </section>
    </main>

    <footer class="site-foot">
        <div class="container footer-flex">
            <p>© <span id="year">2026</span> Assoc. Prof. Kadir Dönmez, Samsun University</p>
            <nav aria-label="Footer">
                <a href="../../">Home</a>
                <a href="../../#courses">Courses</a>
                <a href="../../#contact">Contact</a>
            </nav>
        </div>
    </footer>

    <script src="../../js/reviews.js"></script>
</body>

</html>
'''


for c in COURSES:
    with open(os.path.join(REPO, "courses", c["slug"], "index.html"), "w", encoding="utf-8") as fh:
        fh.write(course_page(c))

# ------------------------------------------------------------------ homepage section


def edition_list_item(c, item, number, topic_html):
    original, english = edition_labels(c)
    base = f'courses/{c["slug"]}/'
    return (f'                            <li class="topic-editions"><span class="wk">{number}</span>'
            f'<div>{topic_html}<div class="week-editions">'
            f'<a href="{base}{item["file"]}" lang="{c["pages_lang"]}">{original}</a>'
            f'<a href="{base}{item["english_file"]}">{english}</a></div></div></li>')


def week_list_item(c, w):
    original = f'<span lang="tr">{esc(w["title"])}</span>' if c["pages_lang"] == "tr" else ""
    # titles only: the description of each week is on the course page
    topic = f'<span class="week-topic">{original}<strong lang="en">{esc(w["en_title"])}</strong></span>'
    if w.get("english_file"):
        return edition_list_item(c, w, f'{w["n"]:02d}', topic)
    if not w["open"]:
        return (f'                            <li><span class="is-locked" title="Opens later">'
                f'<span class="wk">{w["n"]:02d}</span>{topic}{LOCK}</span></li>')
    return (f'                            <li><a href="courses/{c["slug"]}/{w["file"]}">'
            f'<span class="wk">{w["n"]:02d}</span>{topic}</a></li>')


def course_cover(c):
    trailer = c.get("trailer")
    poster = c.get("poster") or ("trailer.jpg" if trailer else "")
    if not poster:
        return ""
    folder = f'courses/{c["slug"]}/'
    title = esc(c["title"])
    if trailer:
        duration = esc(trailer["duration"])
        return f'''
                    <a class="course-poster" href="{folder}trailer.mp4" aria-label="Play {title} trailer ({duration})">
                        <img src="{folder}{poster}" alt="" loading="lazy">
                        <span class="course-play" aria-hidden="true"></span>
                        <span class="course-duration">{duration}</span>
                    </a>'''
    return f'''
                    <a class="course-poster" href="{folder}" aria-label="Open {title} course materials"><img src="{folder}{poster}" alt="" loading="lazy"></a>'''


def course_card(c):
    items = []
    for w in c["weeks"]:
        items.append(week_list_item(c, w))
        mid = c.get("midterm_item")
        if mid and w["n"] == mid["after"]:
            if mid["open"]:
                items.append(f'                            <li><a href="courses/{c["slug"]}/{mid["file"]}">'
                             f'<span class="wk">MT</span><span>Midterm review</span></a></li>')
            else:
                items.append(f'                            <li><span class="is-locked" title="Opens later">'
                             f'<span class="wk">MT</span><span>Midterm review</span>{LOCK}</span></li>')
    extras = []
    prefix = "C" if c["weeks"] else "R"
    for i, item in enumerate(c["extra_items"], start=1):
        if item.get("english_file"):
            extras.append(edition_list_item(c, item, f"{prefix}{i}", esc(item["sub"])))
        elif item["open"]:
            extras.append(f'                            <li><a href="courses/{c["slug"]}/{item["file"]}">'
                          f'<span class="wk">{prefix}{i}</span><span lang="tr">{esc(item["title"])}</span></a></li>')
        else:
            extras.append(f'                            <li><span class="is-locked" title="Opens later">'
                          f'<span class="wk">{prefix}{i}</span><span lang="tr">{esc(item["title"])}</span>{LOCK}</span></li>')
    facts = "".join(f"<li>{esc(f)}</li>" for f in c["facts"])
    unit = "weeks" if c["weeks"] else "readings"
    progress = f'<strong>{c["open_count"]}</strong> / {c["total_count"]} {unit} open'
    groups = [("Weekly topics", items)] if c["weeks"] else []
    if extras:
        summary = f'{c["extras_title"]} · {c["extras_open"]} / {len(extras)} open' if c["weeks"] else "Readings"
        groups.append((summary, extras))
    details = "\n".join(f'''                    <details class="course-weeks">
                        <summary>{esc(summary)}</summary>
                        <ol>
{chr(10).join(entries)}
                        </ol>
                    </details>''' for summary, entries in groups)
    status_cls = "course-status is-new" if c.get("status_new") else "course-status"
    return f'''                <article class="bento-card course-card" id="course-{c["slug"]}">{course_cover(c)}
                    <div class="course-card-top">
                        <span class="label">{esc(c["level"])}</span>
                        <span class="{status_cls}">{esc(c["status"])}</span>
                    </div>
                    <h3>{c["title_html"]}</h3>
                    <p class="course-progress">{progress}</p>
                    <div class="course-actions">
                        <a class="btn primary" href="courses/{c["slug"]}/">Course materials {ARROW}</a>
                    </div>
                    <details class="course-weeks course-overview">
                        <summary>Course overview</summary>
                        <p class="course-native">{esc(c["native"])}</p>
                        <p>{esc(c["lede"])}</p>
                        <ul class="course-facts">{facts}</ul>
                    </details>
{details}
                </article>'''


past = "\n".join(f'''                        <div class="course-row">
                            <span class="course-name">{esc(name)}</span>
                            <span class="course-meta"><strong>{esc(years)}</strong> · {esc(meta)}</span>
                        </div>''' for name, years, meta in PAST_COURSES)

SECTION = f'''    <section id="courses" data-name="Teaching">
        <div class="container">
            <div class="section-title">
                <h2>Teaching</h2>
                <div class="label">Course pages open week by week during the semester. Every open page works in the browser, with exercises you can try.</div>
            </div>

            <div class="course-grid">
{chr(10).join(course_card(c) for c in COURSES)}
            </div>

            <dialog class="trailer-dialog" aria-labelledby="trailer-title">
                <div class="trailer-head">
                    <h3 id="trailer-title"></h3>
                    <button type="button" aria-label="Close trailer">×</button>
                </div>
                <video controls playsinline preload="none" aria-labelledby="trailer-title"></video>
            </dialog>

            <div class="bento-card past-courses">
                <span class="label">Past courses</span>
                <div class="course-list">
{past}
                </div>
            </div>
        </div>
    </section>
'''

s = INDEX_RAW.replace("\r\n", "\n")
new, n = re.subn(r'    <section id="courses"[^>]*>.*?\n    </section>\n', SECTION.replace("\\", "\\\\"), s, count=1, flags=re.S)
if n != 1:
    raise SystemExit("could not find the Courses section in index.html")
new = re.sub(r'styles/main\.css\?v=\d+', f'styles/main.css?v={CSS_VERSION}', new)
with open(os.path.join(REPO, "index.html"), "w", encoding="utf-8", newline="") as fh:
    fh.write(new.replace("\n", "\r\n") if CRLF else new)

# ------------------------------------------------------------------ report
for c in COURSES:
    print(c["slug"])
    for w in c["weeks"]:
        print(f'  {w["n"]:02d}  {"open  " if w["open"] else "locked"}  {w["title"][:52]:52}  <- {w["source"]}')
    if c.get("midterm_item"):
        print(f'  MT  {"open  " if c["midterm_item"]["open"] else "locked"}  {c["midterm_item"]["title"][:52]:52}')
    for item in c.get("extra_items", []):
        print(f'  {item["kind"]}  {"open  " if item["open"] else "locked"}  {item["title"][:52]:52}  <- {item["source"]}')
