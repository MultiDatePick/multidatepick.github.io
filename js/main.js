/* ═══════════════════════════════════════════════════
   MultiDatePick Website — main.js
   ═══════════════════════════════════════════════════ */

// Text that scripts put on screen lives in the page, in hidden .mdp-strings blocks, so the
// translated pages carry it in their own language. mdpText('close', 'Close') reads it, falling
// back to the English given when a page has no such string.
window.mdpText = function (key, fallback) {
    const el = document.querySelector('.mdp-strings [data-k="' + key + '"]');
    return el ? el.innerHTML.trim() : fallback;
};

// A dropped connection can fail an image outright and leave an empty box. Retry each failed
// image twice, a little later each time. Images that failed before this script ran are
// picked up once the page has loaded.
(function () {
    function retry(img) {
        const n = +(img.getAttribute('data-retry') || 0);
        const base = img.getAttribute('data-src0') || img.getAttribute('src');
        if (n >= 2 || !base) return;
        img.setAttribute('data-retry', n + 1);
        img.setAttribute('data-src0', base);
        setTimeout(() => { img.src = base + (base.indexOf('?') < 0 ? '?' : '&') + 'retry=' + (n + 1); }, 1500 * (n + 1));
    }
    document.addEventListener('error', (e) => { if (e.target && e.target.tagName === 'IMG') retry(e.target); }, true);
    window.addEventListener('load', () => {
        Array.prototype.forEach.call(document.images, (img) => { if (img.complete && img.naturalWidth === 0 && !/\.svg(\?|$)/i.test(img.getAttribute('src') || '')) retry(img); });
    });
})();

document.addEventListener('DOMContentLoaded', () => {

    /* ── Announcement Banner Dismiss ── */
    const banner = document.getElementById('announcementBanner');
    const bannerClose = document.getElementById('bannerClose');
    if (banner && bannerClose) {
        if (sessionStorage.getItem('bannerDismissed') === 'true') {
            banner.classList.add('hidden');
        }
        bannerClose.addEventListener('click', () => {
            banner.classList.add('hidden');
            sessionStorage.setItem('bannerDismissed', 'true');
        });
    }

    /* ── Mobile Nav Toggle ── */
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.site-header nav');
    if (toggle && nav) {
        // The open menu scrolls inside the space left below the header (style.css). The header's
        // bottom edge moves while the announcement banner scrolls away, so it is measured, not assumed.
        const header = nav.closest('.site-header');
        const fitMenu = () => {
            if (header && nav.classList.contains('open')) {
                nav.style.setProperty('--nav-top', Math.max(0, Math.round(header.getBoundingClientRect().bottom)) + 'px');
            }
        };
        if (!nav.id) nav.id = 'site-nav';
        toggle.setAttribute('aria-controls', nav.id);
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', () => {
            nav.classList.toggle('open');
            toggle.classList.toggle('active');
            toggle.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
            fitMenu();
        });
        window.addEventListener('scroll', fitMenu, { passive: true });
        window.addEventListener('resize', fitMenu);
        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('open');
                toggle.classList.remove('active');
                toggle.setAttribute('aria-expanded', 'false');
            });
        });
        // Escape closes the open phone menu and puts focus back on its button.
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' || !nav.classList.contains('open') || document.querySelector('.nav-dropdown.is-open')) return;
            nav.classList.remove('open');
            toggle.classList.remove('active');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
        });
    }

    /* ── Nav dropdowns (Product, Solutions, Docs) ──
       A disclosure: the button shows or hides a list of links, and aria-expanded always says which.
       Enter or Space toggles it and leaves focus on the button; ArrowDown (or ArrowUp) opens it on the first (or last)
       link. Inside, the arrows, Home and End move between the links, Escape closes it and puts focus back on its
       button, and Tab out of it closes it, so it never stays open behind the focus (fresh eyes F15). */
    const closeDropdowns = (except) => {
        document.querySelectorAll('.nav-dropdown.is-open').forEach(dd => {
            if (dd === except) return;
            dd.classList.remove('is-open');
            const t = dd.querySelector('.nav-dropdown-toggle');
            if (t) t.setAttribute('aria-expanded', 'false');
        });
    };
    const ddLinks = (dd) => Array.from(dd.querySelectorAll('.nav-dropdown-menu a'));
    const openDropdown = (dd) => {
        closeDropdowns(dd);
        dd.classList.add('is-open');
        dd.querySelector('.nav-dropdown-toggle').setAttribute('aria-expanded', 'true');
    };
    document.querySelectorAll('.nav-dropdown-toggle').forEach((tg, i) => {
        const dd = tg.closest('.nav-dropdown');
        const menu = dd.querySelector('.nav-dropdown-menu');
        if (menu) {
            if (!menu.id) menu.id = 'nav-menu-' + (i + 1);
            tg.setAttribute('aria-controls', menu.id);
        }
        tg.addEventListener('click', (e) => {
            e.stopPropagation();
            if (dd.classList.contains('is-open')) closeDropdowns();
            else openDropdown(dd);
        });
        tg.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            const links = ddLinks(dd);
            if (!links.length) return;
            e.preventDefault();
            openDropdown(dd);
            links[e.key === 'ArrowDown' ? 0 : links.length - 1].focus();
        });
        dd.addEventListener('keydown', (e) => {
            if (e.target === tg) {
                if (e.key === 'Escape' && dd.classList.contains('is-open')) { e.preventDefault(); e.stopPropagation(); closeDropdowns(); }
                return;
            }
            const links = ddLinks(dd);
            const at = links.indexOf(document.activeElement);
            if (at < 0) return;
            let to = null;
            if (e.key === 'ArrowDown') to = (at + 1) % links.length;
            else if (e.key === 'ArrowUp') to = (at - 1 + links.length) % links.length;
            else if (e.key === 'Home') to = 0;
            else if (e.key === 'End') to = links.length - 1;
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDropdowns(); tg.focus(); return; }
            if (to !== null) { e.preventDefault(); links[to].focus(); }
        });
        // Focus leaving the dropdown (Tab, Shift+Tab, a click elsewhere) closes it.
        dd.addEventListener('focusout', (e) => {
            if (e.relatedTarget && dd.contains(e.relatedTarget)) return;
            if (!e.relatedTarget) return;   // focus went nowhere (a click on blank page): the click handler decides
            if (dd.classList.contains('is-open')) closeDropdowns();
        });
    });
    document.addEventListener('click', (e) => { if (!e.target.closest || !e.target.closest('.nav-dropdown')) closeDropdowns(); });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const open = document.querySelector('.nav-dropdown.is-open');
        if (!open) return;
        const back = open.contains(document.activeElement) ? open.querySelector('.nav-dropdown-toggle') : null;
        closeDropdowns();
        if (back) back.focus();
    });

    /* ── FAQ Accordion ── */
    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.closest('.faq-item');
            const wasOpen = item.classList.contains('open');
            document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
            if (!wasOpen) item.classList.add('open');
        });
    });

    /* ── Fade-In on Scroll ── */
    const fadeEls = document.querySelectorAll('.fade-in');
    if (fadeEls.length) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });
        fadeEls.forEach(el => observer.observe(el));
    }

    /* ── Smooth scroll for anchor links ──
       Focus moves with the scroll (the skip link, the step lists): otherwise the next Tab would start again from the
       link, not from where the page now shows. A target that is not a control takes focus through tabindex="-1". */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href').slice(1);
            const target = id && document.getElementById(id);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (!target.matches('a[href], button, input, select, textarea, summary, [tabindex]')) target.setAttribute('tabindex', '-1');
                target.focus({ preventScroll: true });
                if (history.replaceState && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
                if (target.tagName === 'DETAILS') target.open = true;
            }
        });
    });

    /* ── Image Lightbox / Expand ── */
    // One overlay per page. A zoomed image shows its caption under it: a carousel slide's caption, otherwise the
    // figcaption of the figure it sits in, or a "no code" band step's text. Inside a carousel or a [data-zoom-group] block, previous and next (buttons, Left and Right arrow keys, a
    // swipe) step to the neighbouring slide's image without closing, and closing leaves the carousel on that slide.
    // Escape closes, Tab stays inside the overlay, and focus goes back to the slide's zoom button. Button names come
    // from the page's .mdp-strings (mdpText), so every language gets its own.
    const expandSvg = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
    const arrowSvg = (d) => '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><polyline points="' + d + '"/></svg>';
    let lbGroup = [];          // the images previous and next step through (one image: no stepping)
    let lbIndex = 0;
    let lbOpener = null;       // what had focus before the overlay opened
    let lbSwiped = false;

    function lbCaptionOf(img) {
        const slide = img.closest('.mdp-carousel__slide');
        const fig = img.closest('figure');
        // A "no code" band step has no figure: its step text is the caption.
        const step = img.closest('.nc-step');
        const cap = slide ? slide.querySelector('.mdp-carousel__caption') : (fig ? fig.querySelector('figcaption') : (step ? step.querySelector('.nc-body p') : null));
        return cap ? cap.innerHTML.trim() : '';
    }
    function lbShow(i) {
        const overlay = document.getElementById('lightbox');
        if (!overlay || !lbGroup.length) return;
        lbIndex = (i + lbGroup.length) % lbGroup.length;
        const img = lbGroup[lbIndex];
        const lbImg = overlay.querySelector('.lightbox-figure img');
        // A grouped clip still showing its poster opens as the animation it is waiting to play.
        lbImg.src = (img.closest('[data-zoom-group]') && img.getAttribute('data-gif')) || img.src;
        lbImg.alt = img.alt;
        const cap = lbCaptionOf(img);
        const fc = overlay.querySelector('.lightbox-caption');
        fc.innerHTML = cap;
        fc.hidden = !cap;
        overlay.classList.toggle('has-caption', !!cap);
        overlay.classList.toggle('has-nav', lbGroup.length > 1);
    }
    function lbOpen(img) {
        const overlay = document.getElementById('lightbox');
        if (!overlay) return;
        const car = img.closest('.mdp-carousel');
        // A [data-zoom-group] block (the Gantt page's clip rows) steps through its images the way a carousel does.
        const grp = car ? null : img.closest('[data-zoom-group]');
        lbGroup = car ? Array.from(car.querySelectorAll('.mdp-carousel__slide img[data-zoomable]'))
            : grp ? Array.from(grp.querySelectorAll('img[data-zoomable]')) : [img];
        if (lbGroup.indexOf(img) < 0) lbGroup = [img];
        lbOpener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
        overlay.classList.remove('open-svg');
        lbShow(lbGroup.indexOf(img));
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        overlay.querySelector('.lightbox-close').focus({ preventScroll: true });
    }

    // Wrap every [data-zoomable] image with a container + expand button
    document.querySelectorAll('img[data-zoomable]').forEach(img => {
        const wrap = document.createElement('div');
        wrap.className = 'zoomable-wrap';
        img.parentNode.insertBefore(wrap, img);
        wrap.appendChild(img);

        const btn = document.createElement('button');
        btn.className = 'zoom-btn';
        btn.setAttribute('aria-label', mdpText('expand-image', 'Expand image'));
        btn.innerHTML = expandSvg;
        wrap.appendChild(btn);

        // Many images share the name "Expand image", so each button is described by the caption a sighted user reads
        // under its image (a figure's figcaption or a carousel slide's caption), and a screen reader tells them apart.
        const slide = img.closest('.mdp-carousel__slide');
        const fig = img.closest('figure');
        const cap = slide ? slide.querySelector('.mdp-carousel__caption') : (fig ? fig.querySelector('figcaption') : null);
        if (cap && cap.textContent.trim()) {
            if (!cap.id) cap.id = 'zoom-cap-' + document.querySelectorAll('[id^="zoom-cap-"]').length;
            btn.setAttribute('aria-describedby', cap.id);
        }

        btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); lbOpen(img); });
        img.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); lbOpen(img); });
    });

    // Wrap every [data-zoomable-svg] SVG with a container + expand button
    // (data-shape diagrams that should open in the lightbox at full size)
    document.querySelectorAll('svg[data-zoomable-svg]').forEach(svg => {
        const wrap = document.createElement('div');
        wrap.className = 'zoomable-wrap';
        svg.parentNode.insertBefore(wrap, svg);
        wrap.appendChild(svg);

        const btn = document.createElement('button');
        btn.className = 'zoom-btn';
        btn.setAttribute('aria-label', mdpText('expand-diagram', 'Expand diagram'));
        btn.innerHTML = expandSvg;
        wrap.appendChild(btn);

        function openLightbox() {
            const overlay = document.getElementById('lightbox');
            const lbSvgHost = overlay.querySelector('.lightbox-svg-host');
            lbGroup = [];
            lbOpener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
            overlay.classList.remove('has-nav', 'has-caption');
            // Hide the image and its caption, show the SVG host
            overlay.querySelector('.lightbox-figure').style.display = 'none';
            lbSvgHost.style.display = 'flex';
            // Clone so the original stays in the page
            lbSvgHost.innerHTML = '';
            const clone = svg.cloneNode(true);
            clone.removeAttribute('data-zoomable-svg');
            clone.style.cursor = 'default';
            clone.style.maxWidth = '720px';
            clone.style.width = '100%';
            clone.style.height = 'auto';
            lbSvgHost.appendChild(clone);
            overlay.classList.add('open');
            overlay.classList.add('open-svg');
            document.body.style.overflow = 'hidden';
            overlay.querySelector('.lightbox-close').focus({ preventScroll: true });
        }

        btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openLightbox(); });
        svg.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openLightbox(); });
    });

    // Create the lightbox overlay (once) — used by both img and SVG zoom paths
    const hasAnyZoomable = document.querySelectorAll('img[data-zoomable], svg[data-zoomable-svg]').length;
    if (hasAnyZoomable) {
        const overlay = document.createElement('div');
        overlay.id = 'lightbox';
        overlay.className = 'lightbox-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', mdpText('image-viewer', 'Image viewer'));
        overlay.innerHTML = '<button type="button" class="lightbox-close" aria-label="' + mdpText('close', 'Close') + '"><svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
            '<button type="button" class="lightbox-nav lightbox-prev" aria-label="' + mdpText('prev-image', 'Previous image') + '">' + arrowSvg('15 18 9 12 15 6') + '</button>' +
            '<figure class="lightbox-figure"><img src="" alt=""><figcaption class="lightbox-caption" hidden></figcaption></figure>' +
            '<div class="lightbox-svg-host" style="display:none;"></div>' +
            '<button type="button" class="lightbox-nav lightbox-next" aria-label="' + mdpText('next-image', 'Next image') + '">' + arrowSvg('9 18 15 12 9 6') + '</button>';
        document.body.appendChild(overlay);

        function closeLightbox() {
            if (!overlay.classList.contains('open')) return;
            overlay.classList.remove('open');
            overlay.classList.remove('open-svg');
            document.body.style.overflow = '';
            // Reset display states for next open
            const lbSvgHost = overlay.querySelector('.lightbox-svg-host');
            overlay.querySelector('.lightbox-figure').style.display = '';
            lbSvgHost.style.display = 'none';
            lbSvgHost.innerHTML = '';
            // A carousel stays on the slide last shown, and its zoom button gets the focus back.
            let back = lbOpener;
            const img = lbGroup[lbIndex];
            const car = img && lbGroup.length > 1 ? img.closest('.mdp-carousel') : null;
            if (car) {
                const slides = Array.from(car.querySelectorAll('.mdp-carousel__slide'));
                const dot = car.querySelector('.mdp-carousel__dot[data-index="' + slides.indexOf(img.closest('.mdp-carousel__slide')) + '"]');
                if (dot) dot.click();
                back = img.parentNode.querySelector('.zoom-btn') || car;
            }
            lbGroup = [];
            if (back && back.focus) setTimeout(() => back.focus({ preventScroll: true }), 30);
        }
        const step = (d) => { if (lbGroup.length > 1) lbShow(lbIndex + d); };

        overlay.addEventListener('click', () => { if (lbSwiped) { lbSwiped = false; return; } closeLightbox(); });
        overlay.querySelector('.lightbox-close').addEventListener('click', e => { e.stopPropagation(); closeLightbox(); });
        overlay.querySelector('.lightbox-prev').addEventListener('click', e => { e.stopPropagation(); step(-1); });
        overlay.querySelector('.lightbox-next').addEventListener('click', e => { e.stopPropagation(); step(1); });
        overlay.querySelector('.lightbox-figure').addEventListener('click', e => e.stopPropagation());
        overlay.querySelector('.lightbox-svg-host').addEventListener('click', e => e.stopPropagation());

        // Swipe on touch screens: left for next, right for previous.
        let tx = null, ty = null;
        overlay.addEventListener('touchstart', e => {
            if (e.touches.length !== 1) { tx = null; return; }
            tx = e.touches[0].clientX; ty = e.touches[0].clientY;
        }, { passive: true });
        overlay.addEventListener('touchend', e => {
            if (tx === null || lbGroup.length < 2) return;
            const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
            tx = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                lbSwiped = true;
                setTimeout(() => { lbSwiped = false; }, 400);
                step(dx < 0 ? 1 : -1);
            }
        });

        document.addEventListener('keydown', e => {
            if (!overlay.classList.contains('open')) return;
            if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                if (lbGroup.length > 1) { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
                return;
            }
            if (e.key === 'Tab') {
                // Focus stays inside: the buttons that show, then any link in the caption.
                const all = Array.from(overlay.querySelectorAll('button, a[href]')).filter((el) => el.offsetParent !== null || el === document.activeElement);
                if (!all.length) return;
                const first = all[0], last = all[all.length - 1];
                if (!overlay.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
                else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        });
    }

});

/* ── Live demo click tracking ───────────────────────────────────────────
 * The demo links point at an external Salesforce Experience site, so the
 * UTM params on them only help if that org reports on them. This fires a
 * GA4 event on OUR side so the click is counted regardless, and records
 * which page sent it. Delegated, so it covers links added later.
 * ------------------------------------------------------------------- */
document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href*="orgfarm-71fc21cee4"]');
    if (!link) return;
    if (typeof gtag !== 'function') return;
    var src = '';
    try { src = new URL(link.href).searchParams.get('utm_content') || ''; } catch (err) { src = ''; }
    gtag('event', 'live_demo_click', {
        source_page: src || location.pathname,
        link_text: (link.textContent || '').trim().slice(0, 60)
    });
});

/* Feature-updates sign-up band (above the footer). The form posts to Salesforce on its own, so it works without
   JavaScript; this only (1) re-reads the page language from <html lang> into the Preferred Language field (the build
   already writes it), (2) treats a filled honeypot as a bot: nothing is posted, the bot just lands on the thank-you page
   (the org also ignores such a sign-up), and (3) stops a double click from posting twice. */
document.querySelectorAll('.ub-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
        var lang = (document.documentElement.lang || 'en').toLowerCase();
        var field = form.querySelector('[data-page-lang]');
        if (field) field.value = lang.indexOf('zh') === 0 ? 'zh' : lang.indexOf('pt') === 0 ? 'pt-BR' : lang.slice(0, 2);
        var hp = form.querySelector('[data-hp]');
        var ret = form.querySelector('input[name="retURL"]');
        if (hp && hp.value) { e.preventDefault(); location.href = ret ? ret.value : '/'; return; }
        if (form.mdpSent) { e.preventDefault(); return; }
        form.mdpSent = true;
        var btn = form.querySelector('button[type="submit"]');
        if (btn) setTimeout(function () { btn.disabled = true; }, 0);
    });
});
// Coming back with the Back button (page restored from the cache) lets the visitor send it again.
window.addEventListener('pageshow', function () {
    document.querySelectorAll('.ub-form').forEach(function (form) {
        form.mdpSent = false;
        var btn = form.querySelector('button[type="submit"]');
        if (btn) btn.disabled = false;
    });
});
