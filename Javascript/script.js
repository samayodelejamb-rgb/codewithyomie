/* =========================================================
   Code With Yomie — Minimalist Interactive Runtime
   Zero render-blocking preloader · Compositor motion
   ========================================================= */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Toast & Clipboard ---------- */
let toastTimer;
function showToast(message) {
    const toast = document.getElementById('toast');
    const text = document.getElementById('toast-text');
    if (!toast || !text) return;
    text.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-shown'), 2600);
}

function copyEmailAddress() {
    const email = 'Samayodelejamb@gmail.com';
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(email).then(
            () => showToast(`Copied ${email}`),
            () => showToast(`Email: ${email}`)
        );
    } else {
        showToast(`Email: ${email}`);
    }
}

/* ---------- Navigation & Scroll-Spy ---------- */
function initNavigation() {
    const header = document.getElementById('site-header');
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('nav-menu');
    const navLinks = Array.from(document.querySelectorAll('.nav__links a'));

    const setMenuOpen = (open) => {
        if (!toggle || !menu) return;
        toggle.classList.toggle('active', open);
        menu.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
    };

    if (toggle && menu) {
        toggle.addEventListener('click', () => {
            setMenuOpen(!menu.classList.contains('is-open'));
        });

        navLinks.forEach((link) => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('click', (event) => {
            if (!menu.classList.contains('is-open')) return;
            if (!menu.contains(event.target) && !toggle.contains(event.target)) {
                setMenuOpen(false);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                setMenuOpen(false);
                toggle.focus();
            }
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            document.body.classList.add('is-resizing');
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => document.body.classList.remove('is-resizing'), 160);
            if (window.innerWidth > 920) setMenuOpen(false);
        });
    }

    const onScrollHeader = () => {
        if (!header) return;
        header.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    onScrollHeader();
    window.addEventListener('scroll', onScrollHeader, { passive: true });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (event) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (!target) return;

            event.preventDefault();
            target.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth',
                block: 'start'
            });

            if (anchor.classList.contains('skip-link')) {
                target.setAttribute('tabindex', '-1');
                target.focus({ preventScroll: true });
            }

            if (window.location.hash) {
                history.replaceState(null, '', window.location.pathname + window.location.search);
            }
        });
    });

    const sections = navLinks
        .map((link) => {
            const id = link.getAttribute('href');
            return id && id.startsWith('#') ? document.querySelector(id) : null;
        })
        .filter(Boolean);

    if (sections.length && 'IntersectionObserver' in window) {
        const spy = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = `#${entry.target.id}`;
                    navLinks.forEach((link) => {
                        link.classList.toggle('is-active', link.getAttribute('href') === id);
                    });
                });
            },
            { rootMargin: '-40% 0px -50% 0px' }
        );
        sections.forEach((sec) => spy.observe(sec));
    }
}

/* ---------- Scroll Progress Fallback ---------- */
function initScrollProgressFallback() {
    if (prefersReducedMotion) return;
    if (CSS.supports('animation-timeline', 'scroll()')) return;

    const progress = document.getElementById('scroll-progress');
    if (!progress) return;

    const update = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const pct = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        progress.style.transform = `scaleX(${pct})`;
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
}

/* ---------- Scroll Reveals & Stat Counters ---------- */
function animateCount(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    const suffix = el.dataset.suffix || '';

    if (prefersReducedMotion) {
        el.textContent = `${target}${suffix}`;
        return;
    }

    const duration = 700;
    const start = performance.now();

    function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${Math.round(eased * target)}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

function initReveals() {
    const items = document.querySelectorAll('[data-reveal]');
    const statsBlock = document.querySelector('.stats');

    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
        items.forEach((el) => el.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        },
        { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );

    items.forEach((el) => observer.observe(el));

    if (statsBlock) {
        const statsObs = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    statsBlock.querySelectorAll('[data-count]').forEach(animateCount);
                    statsObs.disconnect();
                });
            },
            { threshold: 0.35 }
        );
        statsObs.observe(statsBlock);
    }
}

/* ---------- Editorial Experience Focus ---------- */
function initExperienceFocus() {
    const rows = Array.from(document.querySelectorAll('.exp-list .exp-row'));
    if (!rows.length) return;

    rows.forEach((row) => {
        const activate = () => {
            rows.forEach((r) => r.classList.remove('is-active'));
            row.classList.add('is-active');
        };
        row.addEventListener('pointerenter', activate);
        row.addEventListener('focusin', activate);
    });

    if (!('IntersectionObserver' in window)) return;
    const obs = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                rows.forEach((r) => r.classList.remove('is-active'));
                entry.target.classList.add('is-active');
            });
        },
        { rootMargin: '-32% 0px -48% 0px', threshold: 0.01 }
    );
    rows.forEach((row) => obs.observe(row));
}

/* ---------- Project Category Filters ---------- */
function initProjectFilters() {
    const buttons = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
    const items = Array.from(document.querySelectorAll('.project-item[data-category]'));
    if (!buttons.length || !items.length) return;

    function applyFilter(filter) {
        buttons.forEach((btn) => {
            btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
        });
        items.forEach((item) => {
            const cats = (item.dataset.category || '').split(/\s+/);
            const show = filter === 'all' || cats.includes(filter);
            item.classList.toggle('is-filtered-out', !show);
            if (show) item.classList.add('is-visible');
        });
    }

    let activeTransition = null;

    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter || 'all';
            if (btn.getAttribute('aria-pressed') === 'true') return;
            if (document.startViewTransition && !prefersReducedMotion) {
                activeTransition?.skipTransition?.();
                const vt = document.startViewTransition(() => applyFilter(filter));
                activeTransition = vt;
                vt.ready.catch(() => {});
                vt.finished.catch(() => {}).finally(() => {
                    if (activeTransition === vt) activeTransition = null;
                });
            } else {
                applyFilter(filter);
            }
        });
    });
}

/* ---------- About Photo Switcher ---------- */
function initPhotoDeck() {
    const stage = document.getElementById('photo-deck');
    const nextBtn = document.getElementById('deck-next');
    const captionEl = document.getElementById('deck-caption');
    const counterEl = document.getElementById('deck-counter');
    const dots = Array.from(document.querySelectorAll('#deck-dots .deck-dot'));
    if (!stage) return;

    const slides = Array.from(stage.querySelectorAll('.deck-slide'));
    if (!slides.length) return;
    let index = 0;

    function showSlide(nextIdx) {
        index = (nextIdx + slides.length) % slides.length;
        slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
        dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
        if (captionEl) captionEl.textContent = slides[index].dataset.caption || '';
        if (counterEl) {
            counterEl.textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
        }
    }

    if (nextBtn) nextBtn.addEventListener('click', () => showSlide(index + 1));
    stage.addEventListener('click', () => showSlide(index + 1));
}

/* ---------- Contact Form (Web3Forms + mailto fallback) ---------- */
function initContactForm() {
    const form = document.getElementById('contact-form');
    const status = document.getElementById('form-status');
    const submitBtn = document.getElementById('contact-submit');
    const keyInput = document.getElementById('web3forms-key');
    if (!form || !status) return;

    const btnLabel = submitBtn?.querySelector('span');
    const defaultLabel = btnLabel ? btnLabel.textContent : 'Send Message';

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const data = new FormData(form);
        const accessKey = String(keyInput?.value || data.get('access_key') || '').trim();
        const name = String(data.get('name') || '').trim();
        const email = String(data.get('email') || '').trim();
        const subject = String(data.get('subject') || '').trim();
        const message = String(data.get('message') || '').trim();

        const openMailtoFallback = (reason) => {
            const body = `Hi Samuel,\n\n${message}\n\nBest,\n${name} (${email})`;
            const mailtoUrl = `mailto:Samayodelejamb@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            status.classList.remove('is-error');
            status.textContent = reason;
            window.location.href = mailtoUrl;
            navigator.clipboard?.writeText(`Subject: ${subject}\n\n${body}`).catch(() => {});
        };

        if (!accessKey || accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY') {
            openMailtoFallback('Web3Forms key not configured yet — opening your email app instead.');
            return;
        }

        status.classList.remove('is-error');
        status.textContent = 'Sending message...';
        if (submitBtn) submitBtn.disabled = true;
        if (btnLabel) btnLabel.textContent = 'Sending...';

        try {
            const payload = Object.fromEntries(data.entries());
            const response = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify(payload),
            });
            const result = await response.json().catch(() => ({}));

            if (response.ok && result.success) {
                status.textContent = 'Message sent! Thanks for reaching out — I will reply soon.';
                showToast('Message sent to Samuel!');
                form.reset();
            } else {
                throw new Error(result.message || 'Submission failed');
            }
        } catch (err) {
            status.classList.add('is-error');
            status.textContent = `${err.message || 'Could not send directly.'} Please email Samayodelejamb@gmail.com directly.`;
            showToast('Could not send form — check status below.');
        } finally {
            if (submitBtn) submitBtn.disabled = false;
            if (btnLabel) btnLabel.textContent = defaultLabel;
        }
    });
}

/* ---------- Top-Layer Dialog Helpers ---------- */
let supportsDisplayTransition;
function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
        return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
}

function supportsTopLayerExit() {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
            await Promise.race([
                Promise.allSettled(animations.map((a) => a.finished)),
                new Promise((r) => setTimeout(r, 400)),
            ]);
        }
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
    }
    dialog.close();
}

function setupModalDialog(dialog) {
    if (!dialog) return;
    dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
        btn.addEventListener('click', () => closeTopLayer(dialog));
    });

    dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeTopLayer(dialog);
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
        dialog.addEventListener('click', (event) => {
            if (event.target !== dialog) return;
            const rect = dialog.getBoundingClientRect();
            const inside =
                rect.top <= event.clientY &&
                event.clientY <= rect.top + rect.height &&
                rect.left <= event.clientX &&
                event.clientX <= rect.left + rect.width;
            if (!inside) closeTopLayer(dialog);
        });
    }
}

/* ---------- Project Case Studies ---------- */
const CASE_STUDIES = {
    explorefunaab: {
        title: 'Explore FUNAAB — Architecture Case Study',
        role: 'Founder & Full-Stack Developer · 2026 – Present',
        summary: 'Split-tier campus super-app engineered for FUNAAB students, campus vendors, college presidents, and administrators across academics, marketplace, navigation, events, and AI assistance.',
        points: [
            'Frontend Tier (Vercel): Next.js 16.3.5 App Router, React 19.2.8, Tailwind CSS 4, Recharts analytics, and Lucide icons.',
            'Backend Tier (Render): Modular Django 5 + DRF API (accounts, academics, marketplace, events, places, moderation) with OpenAPI 3 docs via drf-spectacular.',
            'Authentication & Security: Neon Auth (Managed Better Auth) issuing 15-minute EdDSA JWTs verified statelessly via public JWKS (PyJWT + cryptography), plus 6-digit Email OTP verification.',
            'Data & Object Storage: 37-table Neon Postgres schema paired with S3-compatible Neon Object Storage using boto3 120s presigned POST uploads and 5-minute presigned GET downloads.',
            'AI Campus Assistant: Streaming conversational assistant powered by Vercel AI SDK and Zod schema validation.'
        ],
        tags: ['Next.js 16', 'React 19', 'Tailwind CSS 4', 'Django 5 / DRF', 'Neon Postgres', 'EdDSA JWT / JWKS', 'boto3 S3', 'Vercel AI SDK'],
        links: [
            { label: 'Open Live App', href: 'https://explorefunaab.vercel.app', primary: true },
            { label: 'GitHub Repository', href: 'https://github.com/samayodelejamb-rgb/Explorefunaab', primary: false }
        ]
    },
    bikeblitz: {
        title: 'BikeBlitz — Campus Delivery & Fintech Logistics',
        role: 'Founder & Full-Stack Developer · Dec 2026 – Present',
        summary: 'Multi-role campus courier, vendor marketplace, and errand dispatch platform serving FUNAAB & UNILORIN with Paystack payments, double-entry ledger accounting, and dual-PIN delivery verification.',
        points: [
            'Full-Stack Next.js 16.5 & TypeScript App: Role-specific portals for Students, Vendors, Riders, and Admins (/store, /errands, /orders, /vendor, /rider, /admin).',
            'Database & Auth: Type-safe Drizzle ORM schema on Neon Postgres with Neon Auth (@neon/auth), Jose JWTs, bcryptjs hashing, and Nodemailer verification.',
            'Payments & Double-Entry Ledger: Integrated Paystack checkout and transfer payouts tracking order debits, 80% vendor payouts, 70% rider delivery shares, and instant bank cashouts.',
            'Security & Dispatch: Zone-aware rider matching (dispatch.ts, zones.ts), dual-PIN handoff verification (order-security.ts), and @vercel/functions telemetry.'
        ],
        tags: ['Next.js 16.5', 'React 19', 'TypeScript', 'Drizzle ORM', 'Neon Postgres', 'Paystack', 'Neon Auth', 'Tailwind CSS 4'],
        links: [
            { label: 'Open Live App', href: 'https://bikeblitzapp.vercel.app', primary: true },
            { label: 'GitHub Repository', href: 'https://github.com/samayodelejamb-rgb/bikeblitz', primary: false }
        ]
    },
    fandahom: {
        title: 'FANDAHOM — Frontend Architecture',
        role: 'Frontend Developer & Lead · 2026 – Present',
        summary: 'Real estate web platform making property discovery, buying, renting, and listing fast and responsive across mobile and desktop.',
        points: [
            'Led frontend layout architecture and user-facing property browsing views using semantic HTML5, CSS3, and modular JavaScript.',
            'Implemented interactive listing filtering, search UX, and client-side form handling.',
            'Managed source code, branching, and continuous MVP refinement in Git & GitHub.'
        ],
        tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI', 'Git & GitHub'],
        links: [
            { label: 'Visit FANDAHOM', href: 'https://fandahom.com/', primary: true },
            { label: 'GitHub Profile', href: 'https://github.com/samayodelejamb-rgb', primary: false }
        ]
    },
    signalloop: {
        title: 'SignalLoop — Team Byteforce Frontend',
        role: 'Frontend Developer (Team Project) · 2026',
        summary: 'Campus infrastructure issue-reporting platform enabling students to report broken facilities with photos and track fixes while admins triage incidents.',
        points: [
            'Authored the zero-dependency HTML5, CSS3, and vanilla JavaScript frontend client.',
            'Integrated student registration/login with session-managed JWT authentication against the Flask + PostgreSQL backend.',
            'Implemented incident reporting forms, photo upload & viewing flows, status tracking, and admin triage interfaces.'
        ],
        tags: ['HTML5', 'CSS3', 'Vanilla JS', 'JWT Auth', 'Flask + PostgreSQL API'],
        links: [
            { label: 'View Repository', href: 'https://github.com/samayodelejamb-rgb/signalloop', primary: true }
        ]
    },
    coupled: {
        title: 'Coupled — AI-Assisted PCB Design Platform',
        role: 'Frontend & 3D Web Developer · 2026',
        summary: 'Interactive web application for Coupled (AI-assisted PCB design), showcasing KiCad board placement, routing, and a scroll-choreographed Three.js 3D circuit board.',
        points: [
            'Built with React 19, TypeScript, React Router 7, Tailwind CSS 4, and Vite 8.',
            'Engineered a pinned scroll-choreographed 3D PCB stage (Three.js) loading compact binary board models converted from KiCad VRML via Node.',
            'Implemented persistent light/dark theming with zero flash on load, plus TypeScript tests covering build modes and layout presets.'
        ],
        tags: ['React 19', 'TypeScript', 'Three.js', 'Tailwind CSS 4', 'React Router 7', 'Vite'],
        links: [
            { label: 'GitHub Repository', href: 'https://github.com/samayodelejamb-rgb/coupled', primary: true }
        ]
    },
    devconnect: {
        title: 'DevConnect — Developer Showcase Platform',
        role: 'Frontend Developer · 2026',
        summary: 'Clean developer community interface for showcasing software projects, highlighting technical skills, and finding collaborators.',
        points: [
            'Built responsive profile and project showcase cards using semantic HTML5, CSS Grid/Flexbox, and JavaScript.',
            'Focused on clean typography, visual hierarchy, and cross-viewport responsiveness.'
        ],
        tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI'],
        links: [
            { label: 'GitHub Profile', href: 'https://github.com/samayodelejamb-rgb', primary: true }
        ]
    }
};

function openCaseStudy(key) {
    const data = CASE_STUDIES[key];
    const dialog = document.getElementById('case-dialog');
    if (!data || !dialog) return;

    document.getElementById('case-title').textContent = data.title;
    document.getElementById('case-role').textContent = data.role;
    document.getElementById('case-summary').textContent = data.summary;

    const pointsEl = document.getElementById('case-points');
    pointsEl.innerHTML = '';
    data.points.forEach((pt) => {
        const li = document.createElement('li');
        li.textContent = pt;
        pointsEl.appendChild(li);
    });

    const tagsEl = document.getElementById('case-tags');
    tagsEl.innerHTML = '';
    data.tags.forEach((tag) => {
        const span = document.createElement('span');
        span.textContent = tag;
        tagsEl.appendChild(span);
    });

    const linksEl = document.getElementById('case-links');
    linksEl.innerHTML = '';
    data.links.forEach((lnk) => {
        const a = document.createElement('a');
        a.href = lnk.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = lnk.primary ? 'work-link work-link--primary' : 'work-link';
        a.innerHTML = `<span>${lnk.label}</span><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>`;
        linksEl.appendChild(a);
    });

    dialog.showModal();
}

function initCaseStudies() {
    const dialog = document.getElementById('case-dialog');
    setupModalDialog(dialog);

    document.querySelectorAll('[data-case]').forEach((btn) => {
        btn.addEventListener('click', () => openCaseStudy(btn.dataset.case));
    });
}

/* ---------- Command Palette (Ctrl+K) ---------- */
function initCommandPalette() {
    const dialog = document.getElementById('cmd-dialog');
    const trigger = document.getElementById('cmd-trigger');
    const input = document.getElementById('cmd-input');
    const items = Array.from(document.querySelectorAll('#cmd-list .cmd-item'));
    if (!dialog) return;

    setupModalDialog(dialog);

    const openPalette = () => {
        if (input) {
            input.value = '';
            items.forEach((li) => (li.hidden = false));
        }
        dialog.showModal();
        if (input) input.focus();
    };

    if (trigger) trigger.addEventListener('click', openPalette);

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (dialog.open) closeTopLayer(dialog);
            else openPalette();
        }
    });

    if (input) {
        input.addEventListener('input', () => {
            const q = input.value.trim().toLowerCase();
            items.forEach((li) => {
                const hay = (li.dataset.search || li.textContent || '').toLowerCase();
                li.hidden = q.length > 0 && !hay.includes(q);
            });
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const first = items.find((li) => !li.hidden)?.querySelector('button');
                if (first) first.focus();
            } else if (e.key === 'Enter') {
                const first = items.find((li) => !li.hidden)?.querySelector('button');
                if (first) {
                    e.preventDefault();
                    first.click();
                }
            }
        });
    }

    dialog.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const visibleBtns = items.filter((li) => !li.hidden).map((li) => li.querySelector('button')).filter(Boolean);
        const idx = visibleBtns.indexOf(document.activeElement);
        if (idx === -1) return;
        e.preventDefault();
        if (e.key === 'ArrowDown') {
            visibleBtns[(idx + 1) % visibleBtns.length].focus();
        } else if (idx === 0 && input) {
            input.focus();
        } else {
            visibleBtns[(idx - 1 + visibleBtns.length) % visibleBtns.length].focus();
        }
    });

    items.forEach((li) => {
        const btn = li.querySelector('button[data-cmd]');
        if (!btn) return;
        btn.addEventListener('click', async () => {
            const cmd = btn.dataset.cmd || '';
            await closeTopLayer(dialog);

            if (cmd.startsWith('case:')) {
                openCaseStudy(cmd.slice(5));
            } else if (cmd.startsWith('jump:')) {
                const target = document.querySelector(cmd.slice(5));
                if (target) target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            } else if (cmd.startsWith('open:')) {
                window.open(cmd.slice(5), '_blank', 'noopener,noreferrer');
            } else if (cmd === 'copy:email') {
                copyEmailAddress();
            }
        });
    });
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('is-ready');
    initNavigation();
    initScrollProgressFallback();
    initReveals();
    initExperienceFocus();
    initProjectFilters();
    initPhotoDeck();
    initContactForm();
    initCaseStudies();
    initCommandPalette();

    const copyBtn = document.getElementById('copy-email');
    if (copyBtn) copyBtn.addEventListener('click', copyEmailAddress);
});
