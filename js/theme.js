// Day and night. Without a saved choice the page follows the sun in Samsun.
// Loaded in the head, before the first paint.
(function () {
    'use strict';
    var KEY = 'kd_theme_v3';
    var LAT = 41.29, LON = 36.33;
    var root = document.documentElement;

    function daylightInSamsun(now) {
        var rad = Math.PI / 180;
        var day = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
        var tilt = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365.25) * rad;
        var lat = LAT * rad;
        var half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) / rad / 15;
        var b = 2 * Math.PI * (day - 81) / 364;
        var noon = 12 - LON / 15 - (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60;
        var t = now.getUTCHours() + now.getUTCMinutes() / 60;
        return t > noon - half && t < noon + half;
    }

    function saved() {
        try {
            var v = localStorage.getItem(KEY);
            return v === 'light' || v === 'dark' ? v : null;
        } catch (e) { return null; }
    }
    function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
    function paint(theme) {
        root.setAttribute('data-theme', theme);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d1711' : '#4b7040');
        var btn = document.getElementById('themeBtn');
        if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to day' : 'Switch to night');
    }

    paint(saved() || (daylightInSamsun(new Date()) ? 'light' : 'dark'));

    document.addEventListener('DOMContentLoaded', function () {
        var btn = document.getElementById('themeBtn');
        var clock = document.querySelector('[data-samsun-clock]');
        paint(current());
        if (btn) btn.addEventListener('click', function () {
            var next = current() === 'dark' ? 'light' : 'dark';
            paint(next);
            try { localStorage.setItem(KEY, next); } catch (e) { /* storage unavailable */ }
        });
        function tick() {
            var now = new Date();
            if (clock) clock.textContent = 'Samsun ' + now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
            if (!saved()) {
                var want = daylightInSamsun(now) ? 'light' : 'dark';
                if (want !== current()) paint(want);
            }
        }
        tick();
        setInterval(tick, 20000);
        var year = document.getElementById('year');
        if (year) year.textContent = new Date().getFullYear();
    });
})();
