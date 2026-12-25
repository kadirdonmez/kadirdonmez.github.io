// Course materials pages: theme toggle and footer year.
(function () {
    var root = document.documentElement;
    var btn = document.getElementById('themeBtn');
    var meta = document.querySelector('meta[name="theme-color"]');

    function current() {
        return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }

    function apply(theme) {
        root.setAttribute('data-theme', theme);
        try { localStorage.setItem('kd_theme_v2', theme); } catch (e) { /* storage unavailable */ }
        if (meta) meta.setAttribute('content', theme === 'light' ? '#f3f6fb' : '#050a16');
        if (btn) {
            btn.setAttribute('aria-pressed', String(theme === 'light'));
            btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
        }
    }

    if (meta) meta.setAttribute('content', current() === 'light' ? '#f3f6fb' : '#050a16');
    if (btn) btn.addEventListener('click', function () { apply(current() === 'light' ? 'dark' : 'light'); });

    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
