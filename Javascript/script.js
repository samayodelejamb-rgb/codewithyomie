/* =========================================================
   Code With Yomie — Interactive 3D Hero & Motion System
   ========================================================= */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = window.matchMedia('(pointer: fine)').matches;

/* ---------- Preloader ---------- */
function initPreloader() {
    const preloader = document.getElementById('preloader');
    const countEl = document.getElementById('preloader-count');
    const barEl = document.getElementById('preloader-bar');

    const finish = () => {
        document.body.classList.remove('is-loading');
        document.body.classList.add('is-ready');
        if (preloader) preloader.classList.add('is-done');
    };

    if (!preloader || prefersReducedMotion) {
        finish();
        return;
    }

    const duration = 680;
    const start = performance.now();

    function step(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const val = Math.round(eased * 100);

        if (countEl) countEl.textContent = String(val).padStart(3, '0');
        if (barEl) barEl.style.scale = `${eased} 1`;

        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            setTimeout(finish, 120);
        }
    }

    requestAnimationFrame(step);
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

    const duration = 900;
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
            { threshold: 0.4 }
        );
        statsObs.observe(statsBlock);
    }
}

/* ---------- Spotlight Hover & 3D Portrait Tilt ---------- */
function initSpotlightAndTilt() {
    if (!isFinePointer) return;

    document.querySelectorAll('.spot').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        });
    });

    if (prefersReducedMotion) return;

    document.querySelectorAll('[data-tilt]').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
            card.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
            card.style.transform = `rotateX(${(-py * 10).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg)`;
        });

        card.addEventListener('pointerleave', () => {
            card.style.transform = 'rotateX(0deg) rotateY(0deg)';
        });
    });
}

/* ---------- Custom Cursor ---------- */
function initCursor() {
    if (!isFinePointer || prefersReducedMotion) return;

    const ring = document.querySelector('.cursor');
    const dot = document.querySelector('.cursor-dot');
    if (!ring || !dot) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let active = false;

    window.addEventListener('pointermove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.left = `${mouseX}px`;
        dot.style.top = `${mouseY}px`;
        if (!active) {
            ringX = mouseX;
            ringY = mouseY;
            active = true;
            ring.classList.remove('is-hidden');
            dot.classList.remove('is-hidden');
        }
    });

    document.addEventListener('pointerleave', () => {
        ring.classList.add('is-hidden');
        dot.classList.add('is-hidden');
    });

    document.querySelectorAll('a, button, .chip, .spot').forEach((el) => {
        el.addEventListener('pointerenter', () => ring.classList.add('is-hover'));
        el.addEventListener('pointerleave', () => ring.classList.remove('is-hover'));
    });

    function loop() {
        ringX += (mouseX - ringX) * 0.16;
        ringY += (mouseY - ringY) * 0.16;
        ring.style.left = `${ringX}px`;
        ring.style.top = `${ringY}px`;
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
}

/* ---------- Typed Role Cycler ---------- */
function initTypedRole() {
    const target = document.getElementById('typed-role');
    if (!target || prefersReducedMotion) return;

    const roles = [
        'Full-Stack Software Developer',
        'Founder @ Explore FUNAAB & BikeBlitz',
        'Next.js, Django & Drizzle Engineer',
        '300L CS Student @ FUNAAB'
    ];

    let roleIndex = 0;
    let charIndex = roles[0].length;
    let deleting = false;

    function tick() {
        const current = roles[roleIndex];

        if (!deleting) {
            charIndex++;
            target.textContent = current.slice(0, charIndex);
            if (charIndex === current.length) {
                deleting = true;
                setTimeout(tick, 2200);
                return;
            }
            setTimeout(tick, 52);
        } else {
            charIndex--;
            target.textContent = current.slice(0, charIndex);
            if (charIndex === 0) {
                deleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                setTimeout(tick, 320);
                return;
            }
            setTimeout(tick, 28);
        }
    }

    setTimeout(() => {
        deleting = true;
        tick();
    }, 2400);
}

/* ---------- Marquee Pause Control (WCAG 2.2.2) ---------- */
function initMarqueeToggle() {
    const marquee = document.getElementById('tech-marquee');
    const toggle = document.getElementById('marquee-toggle');
    if (!marquee || !toggle) return;

    const icon = toggle.querySelector('i');

    toggle.addEventListener('click', () => {
        const paused = marquee.classList.toggle('is-paused');
        toggle.setAttribute('aria-label', paused ? 'Play technology marquee' : 'Pause technology marquee');
        if (icon) {
            icon.className = paused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
        }
    });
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

/* ---------- 3D Hero Scene (Three.js) ---------- */
async function initHero3D() {
    const container = document.getElementById('hero-canvas');
    if (!container) return;

    try {
        const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.appendChild(renderer.domElement);
        container.classList.add('has-webgl');

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
        camera.position.set(0, 0, 7.2);

        const group = new THREE.Group();
        const positionGroupForViewport = () => {
            group.position.set(0, 0, 0);
            const s = window.innerWidth > 920 ? 1.05 : 1.0;
            group.scale.set(s, s, s);
        };
        positionGroupForViewport();
        scene.add(group);

        // Lighting
        const ambient = new THREE.AmbientLight(0xffffff, 0.45);
        scene.add(ambient);

        const lightEmerald = new THREE.PointLight(0x34d399, 18, 20);
        lightEmerald.position.set(3, 3, 4);
        scene.add(lightEmerald);

        const lightCyan = new THREE.PointLight(0x22d3ee, 14, 20);
        lightCyan.position.set(-4, -2, 3);
        scene.add(lightCyan);

        // Inner faceted core
        const coreGeo = new THREE.IcosahedronGeometry(1.18, 1);
        const coreMat = new THREE.MeshStandardMaterial({
            color: 0x0b221c,
            emissive: 0x104d3a,
            emissiveIntensity: 0.7,
            roughness: 0.28,
            metalness: 0.75,
            flatShading: true,
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        group.add(core);

        // Outer wireframe geodesic shell
        const shellGeo = new THREE.IcosahedronGeometry(1.58, 1);
        const shellMat = new THREE.MeshBasicMaterial({
            color: 0x34d399,
            wireframe: true,
            transparent: true,
            opacity: 0.34,
        });
        const shell = new THREE.Mesh(shellGeo, shellMat);
        group.add(shell);

        // Orbital rings
        const ring1 = new THREE.Mesh(
            new THREE.TorusGeometry(2.15, 0.014, 16, 100),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.42 })
        );
        ring1.rotation.set(Math.PI / 3, Math.PI / 6, 0);
        group.add(ring1);

        const ring2 = new THREE.Mesh(
            new THREE.TorusGeometry(2.55, 0.01, 16, 100),
            new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.25 })
        );
        ring2.rotation.set(-Math.PI / 4, -Math.PI / 5, 0);
        group.add(ring2);

        // Particle constellation
        const particleCount = 160;
        const positions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount; i++) {
            const radius = 2.4 + Math.random() * 2.6;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);
        }
        const particlesGeo = new THREE.BufferGeometry();
        particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const particlesMat = new THREE.PointsMaterial({
            color: 0x34d399,
            size: 0.045,
            transparent: true,
            opacity: 0.72,
        });
        const particles = new THREE.Points(particlesGeo, particlesMat);
        group.add(particles);

        // Pointer parallax
        let targetX = 0;
        let targetY = 0;
        if (isFinePointer && !prefersReducedMotion) {
            window.addEventListener('pointermove', (e) => {
                targetX = (e.clientX / window.innerWidth - 0.5) * 0.65;
                targetY = (e.clientY / window.innerHeight - 0.5) * 0.45;
            });
        }

        // Resize handling
        window.addEventListener('resize', () => {
            const w = container.clientWidth;
            const h = container.clientHeight;
            if (!w || !h) return;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
            positionGroupForViewport();
        });

        // Pause loop when hero scrolls out of view
        let inView = true;
        if ('IntersectionObserver' in window) {
            const heroObs = new IntersectionObserver(
                (entries) => {
                    inView = entries[0].isIntersecting;
                },
                { threshold: 0.05 }
            );
            heroObs.observe(container);
        }

        if (prefersReducedMotion) {
            group.rotation.set(0.25, -0.4, 0);
            renderer.render(scene, camera);
            return;
        }

        const clock = new THREE.Clock();
        function animate() {
            requestAnimationFrame(animate);
            if (!inView || window.innerWidth <= 920) return;

            const t = clock.getElapsedTime();
            const scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
            core.rotation.y = t * 0.28 + scrollFactor * 1.4;
            core.rotation.x = t * 0.14 + scrollFactor * 0.5;
            shell.rotation.y = -t * 0.18 - scrollFactor * 0.9;
            shell.rotation.z = t * 0.1;
            ring1.rotation.z = t * 0.22 + scrollFactor * 0.6;
            ring2.rotation.z = -t * 0.16;
            particles.rotation.y = t * 0.06 + scrollFactor * 0.4;

            group.position.z = -scrollFactor * 1.6;
            group.rotation.y += (targetX - group.rotation.y) * 0.04;
            group.rotation.x += (targetY - group.rotation.x) * 0.04;

            renderer.render(scene, camera);
        }
        animate();
    } catch {
        // Fallback CSS orb remains visible automatically when .has-webgl is absent
    }
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initNavigation();
    initScrollProgressFallback();
    initReveals();
    initSpotlightAndTilt();
    initCursor();
    initTypedRole();
    initMarqueeToggle();
    initContactForm();
    initHero3D();
});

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

function initCopyEmail() {
    const btn = document.getElementById('copy-email');
    if (btn) btn.addEventListener('click', copyEmailAddress);
}

/* ---------- Interactive 3D Photo Deck ---------- */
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

/* ---------- Project Mockup Architecture Tabs ---------- */
function initMockTabs() {
    document.querySelectorAll('.mock').forEach((mock) => {
        const tablist = mock.querySelector('.mock__tabs[role="tablist"]');
        if (!tablist) return;

        const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
        const panels = Array.from(mock.querySelectorAll('.mock__panel[role="tabpanel"]'));

        function activateTab(tab) {
            tabs.forEach((t) => {
                const selected = t === tab;
                t.setAttribute('aria-selected', String(selected));
                t.setAttribute('tabindex', selected ? '0' : '-1');
            });
            panels.forEach((panel) => {
                const matches = panel.getAttribute('aria-labelledby') === tab.id;
                panel.hidden = !matches;
                if (matches) panel.setAttribute('tabindex', '0');
                else panel.removeAttribute('tabindex');
            });
        }

        tabs.forEach((tab, idx) => {
            tab.addEventListener('click', () => activateTab(tab));
            tab.addEventListener('keydown', (e) => {
                let next = idx;
                if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
                else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
                else if (e.key === 'Home') next = 0;
                else if (e.key === 'End') next = tabs.length - 1;
                else return;
                e.preventDefault();
                tabs[next].focus();
                activateTab(tabs[next]);
            });
        });
    });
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
        summary: 'A split-tier campus super-app engineered for FUNAAB students, campus vendors, college presidents, and administrators across academics, marketplace, campus navigation, events, and AI assistance.',
        points: [
            'Frontend Tier (Vercel): Next.js 16.3.5 App Router, React 19.2.8, Tailwind CSS 4, Recharts analytics, Lucide icons, and offline/PWA routes.',
            'Backend Tier (Render): Modular Django 5 + DRF API (accounts, academics, marketplace, events, places, moderation) with OpenAPI 3 docs via drf-spectacular.',
            'Authentication & Security: Neon Auth (Managed Better Auth) issuing 15-minute EdDSA JWTs verified statelessly by Django via public JWKS (PyJWT + cryptography), plus 6-digit Email OTP verification.',
            'Data & Object Storage: 37-table Neon Postgres schema (neon_auth + public) paired with S3-compatible Neon Object Storage using boto3 120s presigned POST uploads and 5-minute presigned GET downloads.',
            'AI Campus Assistant: Streaming conversational assistant powered by Vercel AI SDK (@ai-sdk/google, @ai-sdk/groq) and Zod schema validation.'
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
            'Full-Stack Next.js 16.5 & TypeScript App: Built role-specific portals for Students, Campus Vendors, Dispatch Riders, and Admins (/store, /errands, /orders, /vendor, /rider, /admin).',
            'Database & Auth: Type-safe Drizzle ORM schema on Neon Postgres with Neon Auth (@neon/auth), Jose JWTs, bcryptjs hashing, and Nodemailer email verification.',
            'Payments & Double-Entry Ledger: Integrated Paystack checkout and transfer payouts tracking order debits, 80% vendor payouts, 70% rider delivery shares, and instant bank cashouts.',
            'Security & Dispatch: Implemented campus-zone dispatch matching (dispatch.ts, zones.ts), dual-PIN order handoff verification (order-security.ts), and @vercel/functions observability.'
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
        summary: 'Real estate web platform designed to make property discovery, buying, renting, and listing intuitive and responsive across mobile and desktop devices.',
        points: [
            'Led frontend layout architecture and user-facing property browsing views using semantic HTML5, CSS3, and modular JavaScript.',
            'Implemented interactive listing filtering, search UX, and client-side form handling.',
            'Managed source code, branching, and continuous MVP refinement through Git and GitHub.'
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
        summary: 'Campus infrastructure issue-reporting platform enabling students to report broken facilities with photos and track fixes while campus admins triage, assign, and resolve incidents.',
        points: [
            'Authored the zero-dependency HTML5, CSS3, and vanilla JavaScript frontend client.',
            'Integrated student registration/login with session-managed JWT authentication against the team’s Flask + PostgreSQL backend.',
            'Implemented incident reporting forms, photo upload & viewing flows, status tracking, and admin triage interfaces alongside backend teammates.'
        ],
        tags: ['HTML5', 'CSS3', 'Vanilla JS', 'JWT Auth', 'Flask + PostgreSQL API'],
        links: [
            { label: 'View Repository', href: 'https://github.com/samayodelejamb-rgb/signalloop', primary: true }
        ]
    },
    coupled: {
        title: 'Coupled — AI-Assisted PCB Design Platform',
        role: 'Frontend & 3D Web Developer · 2026',
        summary: 'Interactive web application for Coupled (AI-assisted PCB design), showcasing KiCad board placement, rule-compliant routing, and a scroll-choreographed 3D circuit board built in Three.js.',
        points: [
            'Built with React 19, TypeScript, React Router 7, Tailwind CSS 4, and Vite 8.',
            'Engineered a pinned scroll-choreographed 3D PCB stage (Three.js) loading compact binary board models converted from KiCad VRML via a custom Node conversion pipeline.',
            'Implemented persistent light/dark theme switching with zero flash on load, plus TypeScript unit tests covering build modes, PCB layout presets, and scroll stages.'
        ],
        tags: ['React 19', 'TypeScript', 'Three.js', 'Tailwind CSS 4', 'React Router 7', 'Vite'],
        links: [
            { label: 'GitHub Repository', href: 'https://github.com/samayodelejamb-rgb/coupled', primary: true }
        ]
    },
    devconnect: {
        title: 'DevConnect — Developer Showcase Platform',
        role: 'Frontend Developer · 2026',
        summary: 'A clean community interface where developers can showcase projects, highlight technical skills, and discover collaborators.',
        points: [
            'Built responsive profile and project showcase cards using semantic HTML5, modern CSS layout, and JavaScript.',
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
        a.className = lnk.primary ? 'btn btn--sm btn--primary' : 'link-arrow';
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

/* ---------- Command Palette ---------- */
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

document.addEventListener('DOMContentLoaded', () => {
    initCopyEmail();
    initPhotoDeck();
    initMockTabs();
    initProjectFilters();
    initCaseStudies();
    initCommandPalette();
});
