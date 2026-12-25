// Public /exec URL of the read-only Apps Script deployment. Hide the feature until connected.
(function () {
    'use strict';
    const endpoint = 'https://script.google.com/macros/s/AKfycby1fJlAPKb-byOLT9bhoViuLJ2hSczaY20nsiO__cDVi9Wh72fwCTcBuMOuQvD8z-J6/exec';
    const section = document.querySelector('.course-reviews');
    if (!section || !endpoint) return;
    const course = section.dataset.course;

    function element(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className;
        node.textContent = text;
        return node;
    }

    function validForm(link) {
        const url = new URL(link);
        return url.origin === 'https://docs.google.com' && url.pathname.startsWith('/forms/') &&
            url.pathname.endsWith('/viewform');
    }

    function show(data) {
        const { links, reviews } = data;
        if (data.course !== course || !Array.isArray(links) || links.length !== 5 || !links.every(validForm) ||
            !Array.isArray(reviews) || !reviews.every(r => Number.isInteger(r.rating) &&
                r.rating >= 1 && r.rating <= 5 && typeof r.comment === 'string')) {
            throw new Error('Invalid review data');
        }

        section.innerHTML = `
            <h2 class="week-group-title" id="reviews-title">
                <span class="label">Course reviews</span><span class="review-summary"></span>
            </h2>
            <div class="review-panel">
                <div>
                    <h3>How was this course?</h3>
                    <p>Choose a star rating, then submit it with an optional comment in Google Forms.
                       You can respond once per course with your Google account.</p>
                    <p>The form collects no names or email addresses. Reviews appear anonymously after instructor approval.</p>
                </div>
                <div class="review-action">
                    <fieldset><legend>Your rating</legend>
                        <div class="review-stars"></div>
                    </fieldset>
                    <a class="btn primary" target="_blank" rel="noopener noreferrer" aria-disabled="true">
                        Continue to Google Forms <span aria-hidden="true">↗</span>
                    </a>
                </div>
            </div>
            <div class="review-list"></div>`;
        const summary = section.querySelector('.review-summary');
        if (reviews.length) {
            const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
            summary.append(element('strong', '', '★ ' + average.toFixed(1) + ' / 5'),
                ' · ' + reviews.length + (reviews.length === 1 ? ' rating' : ' ratings'));
        } else {
            summary.textContent = 'No ratings yet';
        }

        const stars = section.querySelector('.review-stars');
        const action = section.querySelector('.review-action a');
        links.forEach((link, i) => {
            const label = document.createElement('label');
            const input = document.createElement('input');
            input.type = 'radio';
            input.name = 'course-rating';
            input.value = String(i + 1);
            input.setAttribute('aria-label', (i + 1) + ' out of 5');
            input.addEventListener('change', () => {
                Array.from(stars.children).forEach((star, index) => star.classList.toggle('selected', index <= i));
                action.href = link;
                action.removeAttribute('aria-disabled');
            });
            const glyph = element('span', '', '★');
            glyph.setAttribute('aria-hidden', 'true');
            label.append(input, glyph);
            stars.append(label);
        });

        const comments = reviews.filter(r => r.comment.trim());
        const list = section.querySelector('.review-list');
        const more = element('button', 'btn', 'Show more comments');
        more.type = 'button';
        function nextPage() {
            more.remove();
            comments.splice(0, 4).forEach(review => {
                const card = element('article', 'review-comment', '');
                const heading = element('h3', '', 'Anonymous review');
                const score = element('span', '', '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating));
                score.setAttribute('aria-label', review.rating + ' out of 5');
                heading.append(score);
                const text = element('p', '', review.comment);
                text.dir = 'auto';
                card.append(heading, text);
                list.append(card);
            });
            if (comments.length) list.append(more);
        }
        more.addEventListener('click', nextPage);
        nextPage();
    }

    async function load() {
        section.hidden = false;
        section.replaceChildren(element('h2', 'label', 'Course reviews'), element('p', '', 'Loading reviews…'));
        section.firstChild.id = 'reviews-title';
        try {
            const url = new URL(endpoint);
            url.searchParams.set('course', course);
            const response = await fetch(url, {
                credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
                signal: AbortSignal.timeout(15000)
            });
            if (!response.ok) throw new Error('Unavailable');
            show(await response.json());
        } catch {
            const retry = element('button', 'btn', 'Try again');
            retry.type = 'button';
            retry.addEventListener('click', load);
            section.replaceChildren(element('h2', 'label', 'Course reviews'),
                element('p', '', 'Reviews are temporarily unavailable.'), retry);
            section.firstChild.id = 'reviews-title';
        }
    }
    load();
})();
