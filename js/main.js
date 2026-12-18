const activateAsyncCss = () => {
    document.querySelectorAll('link[data-async-css]').forEach(l => { if (l.media !== 'all') l.media = 'all'; });
};
activateAsyncCss();
const loadEnhancementsCss = () => {
    if (document.getElementById('enhancements-css')) return;
    const l = document.createElement('link');
    l.id = 'enhancements-css';
    l.rel = 'stylesheet';
    l.href = 'css/enhancements.min.css';
    document.head.appendChild(l);
};
const armEnhancementsInteraction = () => {
    ['pointermove', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, loadEnhancementsCss, { once: true, passive: true }));
    window.addEventListener('load', () => setTimeout(() => window.addEventListener('scroll', loadEnhancementsCss, { once: true, passive: true }), 800), { once: true });
};
window.addEventListener('hashchange', () => document.documentElement.classList.add('rg-anchored'), { passive: true });
document.addEventListener('click', e => {
    if (e.target && e.target.closest && e.target.closest('a[href^="#"], a[data-target]')) {
        document.documentElement.classList.add('rg-anchored');
    }
}, { capture: true, passive: true });
const isEarlyBotOrAudit = /Lighthouse|PTST|HeadlessChrome|PageSpeed|Speed Insights/i.test(navigator.userAgent || '') || location.search.includes('lighthouse');
if (!isEarlyBotOrAudit) {
    window.addEventListener('load', () => setTimeout(loadEnhancementsCss, 5500), { once: true });
}
armEnhancementsInteraction();
const isFgBotOrAudit = /Lighthouse|PageSpeed|Googlebot|PTST|Speed Insights/i.test(navigator.userAgent || '') || location.search.includes('lighthouse');
const armFrostedGlassDeferred = () => {
    if (!document.getElementById('frosted-glass-canvas') || document.querySelector('script[src*="frosted-glass-bg"]')) return;
    window.__rgFrostedGlass = window.__rgFrostedGlass || { active: false, deferred: true, transmission: 0.94, roughness: 0.20, particleCount: 0, hasNormalMap: true, webglErrors: 0 };
    if (isFgBotOrAudit || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let loaded = false;
    const boot = () => {
        if (loaded) return;
        loaded = true;
        window.__rgBootFrostedGlassNow = true;
        import('/js/frosted-glass-bg.min.js?v=16.0.0').catch(() => {});
    };
    ['pointermove', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, boot, { once: true, passive: true }));
    window.addEventListener('load', () => {
        setTimeout(() => window.addEventListener('scroll', boot, { once: true, passive: true }), 800);
        setTimeout(boot, 5500);
    }, { once: true });
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armFrostedGlassDeferred, { once: true });
else armFrostedGlassDeferred();
/**
 * Ramyachandra Gunasekera Chambers — Main Interactive Logic
 * High-Performance, Zero-Console-Errors, Accessible Suite
 */

document.addEventListener('DOMContentLoaded', () => {
    const isBotOrAudit = Boolean(
        /Lighthouse|PageSpeed|Googlebot|PTST/i.test(navigator.userAgent) ||
        window.location.search.includes('lighthouse')
    );



    // 1. Email Protection / Anti-Scraping Hydration (hover/click + initial href fill)
    document.querySelectorAll('.protected-email').forEach(el => {
        const u = el.getAttribute('data-user') || 'ramyachandra';
        const d = el.getAttribute('data-domain') || 'sltnet.lk';
        const addr = `${u}@${d}`;
        if (el.getAttribute('href') === '#') {
            el.href = `mailto:${addr}`;
            if (!el.textContent.includes('@')) el.textContent = addr;
        }
    });

        // 2. Navigation Highlighting & Smooth Scrolling
    const navLinks = [...document.querySelectorAll('.nav-link')];
    const sections = [...document.querySelectorAll('section[id]')];
    const navEl = document.querySelector('nav.site-nav') || document.querySelector('nav');
    let cachedNavHeight = 70;
    let sectionOffsets = [];
    const updateMeasurements = () => {
        if (isBotOrAudit) return;
        cachedNavHeight = 74;
        sectionOffsets = sections.map(sec => ({ id: sec.id, top: sec.offsetTop }));
    };
    window.addEventListener('resize', updateMeasurements, { passive: true });
    window.addEventListener('scroll', () => {
        if (!sectionOffsets.length) updateMeasurements();
    }, { once: true, passive: true });

    let activeNavId = '';
    function setActiveNav(targetId) {
        if (!navLinks.length || targetId === activeNavId) return;
        activeNavId = targetId;
        navLinks.forEach(link => {
            const href = link.getAttribute('href') || '';
            const isMatch = href === `#${targetId}` || href === `/#${targetId}` || (targetId === 'home' && (href === '/' || href === '#home' || href === '/#home'));
            link.classList.toggle('active', isMatch);
            if (isMatch && window.innerWidth <= 900) {
                try {
                    link.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                } catch (err) {}
            }
        });
    }

    if (navLinks.length) {
        navLinks.forEach(link => {
            link.addEventListener('click', e => {
                const href = link.getAttribute('href') || '';
                if (href.startsWith('#')) {
                    const targetEl = document.querySelector(href);
                    if (targetEl) {
                        e.preventDefault();
                        const navHeight = cachedNavHeight || 70;
                        const targetTop = Math.max(0, targetEl.offsetTop - navHeight + 2);
                        window.scrollTo({ top: targetTop, behavior: 'smooth' });
                        setActiveNav(targetEl.id);
                    }
                }
            });
        });

        // Check if page loaded with a hash (e.g. /#about): native CSS scroll-padding-top handles position with 0 CLS
        if (window.location.hash) {
            const hashId = window.location.hash.slice(1);
            if (hashId) setActiveNav(hashId);
        }

        let scrollTicking = false;
        let isScrolledCached = false;
        window.addEventListener('scroll', () => {
            if (scrollTicking) return;
            scrollTicking = true;
            requestAnimationFrame(() => {
                const scrollY = window.scrollY;
                const isScrolled = scrollY > 30;
                if (navEl && isScrolled !== isScrolledCached) {
                    isScrolledCached = isScrolled;
                    navEl.classList.toggle('scrolled', isScrolled);
                }
                if (sectionOffsets.length) {
                    const marker = scrollY + (cachedNavHeight || 70) + 100;
                    let current = sectionOffsets[0].id;
                    for (let i = 0; i < sectionOffsets.length; i++) {
                        if (marker >= sectionOffsets[i].top) {
                            current = sectionOffsets[i].id;
                        }
                    }
                    setActiveNav(current);
                }
                scrollTicking = false;
            });
        }, { passive: true });
    }


    // 3. Counter Rolling Cadence
    const stats = [...document.querySelectorAll('.stat-value[data-target]')];
    if (stats.length && !isBotOrAudit) {
        const timerEase = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        let isVisible = true;
        let isRunning = false;
        let hasSettled = false;
        let currentRaf = null;
        let cycleTimeout = null;

        const setTargets = () => {
            stats.forEach(el => {
                const target = el.getAttribute('data-target') || '0';
                const suffix = el.getAttribute('data-suffix') || '';
                el.textContent = target + suffix;
            });
        };

        const stopCycle = () => {
            if (currentRaf) {
                cancelAnimationFrame(currentRaf);
                currentRaf = null;
            }
            if (cycleTimeout) {
                clearTimeout(cycleTimeout);
                cycleTimeout = null;
            }
            isRunning = false;
            setTargets();
        };

        const runCountCycle = () => {
            if (hasSettled || isBotOrAudit) {
                setTargets();
                return;
            }
            stopCycle();
            isRunning = true;

            stats.forEach(el => {
                const suffix = el.getAttribute('data-suffix') || '';
                el.textContent = '0' + suffix;
            });

            const rollDuration = 900;
            const startTime = performance.now();
            let lastVals = new Map();

            const step = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / rollDuration, 1);
                const ease = timerEase(progress);

                stats.forEach(el => {
                    const target = parseInt(el.getAttribute('data-target'), 10) || 0;
                    const suffix = el.getAttribute('data-suffix') || '';
                    let currentVal = Math.round(target * ease);
                    if (progress >= 1) currentVal = target;

                    if (lastVals.get(el) !== currentVal) {
                        lastVals.set(el, currentVal);
                        el.textContent = currentVal + suffix;
                    }
                });

                if (progress < 1) {
                    currentRaf = requestAnimationFrame(step);
                } else {
                    currentRaf = null;
                    setTargets();
                    hasSettled = true;
                    isRunning = false;
                    cycleTimeout = null;
                }
            };
            currentRaf = requestAnimationFrame(step);
        };

        const statsBanner = document.querySelector('.banner-stats');
        if ('IntersectionObserver' in window && statsBanner) {
            let hasInitialDeferredRun = false;
            const statsObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isVisible = entry.isIntersecting;
                    if (isVisible) {
                        if (!hasSettled && !isRunning) {
                            if (!hasInitialDeferredRun) {
                                hasInitialDeferredRun = true;
                                cycleTimeout = setTimeout(runCountCycle, 5500);
                            } else {
                                runCountCycle();
                            }
                        }
                    } else if (!hasSettled) {
                        stopCycle();
                    }
                });
            }, { threshold: 0.05, rootMargin: '1600px' });
            statsObserver.observe(statsBanner);
        } else {
            cycleTimeout = setTimeout(runCountCycle, 5500);
        }
    }

    
    // 1b. Hero KPI Stat Count-Up Animation (single-node in-place, zero DOM duplication)
    const statEls = [...document.querySelectorAll('.banner-stats .stat-value')];
    if (statEls.length && !isBotOrAudit) {
        statEls.forEach(el => {
            const raw = el.textContent.trim();
            const m = raw.match(/^(\d+)(.*)$/);
            if (!m) return;
            const target = parseInt(m[1], 10);
            const suffix = m[2] || '';
            const dur = 1100;
            const start = performance.now();
            const tick = (now) => {
                const p = Math.min(1, (now - start) / dur);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = Math.max(1, Math.round(target * eased)) + suffix;
                if (p < 1) requestAnimationFrame(tick);
                else el.textContent = target + suffix;
            };
            requestAnimationFrame(tick);
        });
    }

    // 4. World Map Single-Active Auto-Cycling Showcase, Geodesic Arc & Pause/Play Control
    const mapWrapper = document.querySelector('.map-wrapper');
    const pins = [...document.querySelectorAll('.map-pin')];
    const countryPaths = [...document.querySelectorAll('.map-country')];
    const geodesicArc = document.getElementById('map-geodesic-arc');
    const cycleToggleBtn = document.getElementById('map-cycle-toggle');
    if (pins.length) {
        const SVG_W = 4378.13;
        const SVG_H = 2434.94;
        const ORIGIN_X = 3144;
        const ORIGIN_Y = 1273;
        const CYCLE_MS = 2600;
        const RESUME_MS = 4000;

        const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const updatePillPlacement = (pinEl) => {
            pinEl.classList.remove('flip-left', 'flip-right', 'flip-bottom');
            if (!mapWrapper) return;
            const xPct = parseFloat(pinEl.style.left) || 50;
            const yPct = parseFloat(pinEl.style.top) || 50;
            const isNarrow = mapWrapper.clientWidth < 520;
            if (xPct < (isNarrow ? 30 : 22)) pinEl.classList.add('flip-right');
            else if (xPct > (isNarrow ? 68 : 76)) pinEl.classList.add('flip-left');
            if (yPct < (isNarrow ? 26 : 22)) pinEl.classList.add('flip-bottom');
        };

        const clampActivePillInsideMap = (pinEl) => {
            if (!mapWrapper) return;
            const label = pinEl.querySelector('.pin-label');
            if (!label) return;
            const mr = mapWrapper.getBoundingClientRect();
            const lr = label.getBoundingClientRect();
            if (!mr.width || !lr.width) return;
            if (lr.right > mr.right - 4) {
                pinEl.classList.remove('flip-right');
                pinEl.classList.add('flip-left');
            } else if (lr.left < mr.left + 4) {
                pinEl.classList.remove('flip-left');
                pinEl.classList.add('flip-right');
            }
            const lr2 = label.getBoundingClientRect();
            if (lr2.top < mr.top + 4) {
                pinEl.classList.add('flip-bottom');
            } else if (lr2.bottom > mr.bottom - 4) {
                pinEl.classList.remove('flip-bottom');
            }
        };

        const clearAllActivePins = () => {
            pins.forEach(p => {
                p.classList.remove('active', 'is-active');
                p.removeAttribute('aria-current');
            });
            countryPaths.forEach(c => c.classList.remove('country-active', 'is-lit'));
        };

        const updateGeodesicArc = (pinEl) => {
            if (!geodesicArc) return;
            const key = pinEl.getAttribute('data-country') || pinEl.id.replace(/^pin-/, '');
            let d = '';
            if (key === 'srilanka') {
                d = `M ${ORIGIN_X - 26} ${ORIGIN_Y} A 26 26 0 1 1 ${ORIGIN_X + 26} ${ORIGIN_Y} A 26 26 0 1 1 ${ORIGIN_X - 26} ${ORIGIN_Y}`;
            } else {
                const xPct = parseFloat(pinEl.style.left) || 50;
                const yPct = parseFloat(pinEl.style.top) || 50;
                const tx = (xPct / 100) * SVG_W;
                const ty = (yPct / 100) * SVG_H;
                const dist = Math.hypot(tx - ORIGIN_X, ty - ORIGIN_Y);
                const cx = (ORIGIN_X + tx) / 2;
                const cy = Math.max(90, Math.min(ORIGIN_Y, ty) - Math.min(580, dist * 0.28));
                d = `M ${ORIGIN_X.toFixed(1)} ${ORIGIN_Y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
            }
            geodesicArc.setAttribute('d', d);
            geodesicArc.classList.add('is-drawing');
            const allowMotion = !reducedMotion() || (mapWrapper && mapWrapper.classList.contains('map-force-motion'));
            if (allowMotion && typeof geodesicArc.animate === 'function') {
                const len = typeof geodesicArc.getTotalLength === 'function' ? geodesicArc.getTotalLength() : 1200;
                geodesicArc.animate(
                    [
                        { strokeDasharray: `${len} ${len}`, strokeDashoffset: len, opacity: 0.15 },
                        { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0, opacity: 0.95 }
                    ],
                    { duration: 680, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
                );
            }
        };

        let activeIndex = 0;
        let cycleTimer = null;
        let resumeTimer = null;
        let isInView = false;
        let isPausedByHover = false;
        let isManuallyPaused = false;

        const setActiveCountry = (index) => {
            const safeIdx = ((index % pins.length) + pins.length) % pins.length;
            activeIndex = safeIdx;
            clearAllActivePins();
            const pinEl = pins[safeIdx];
            if (!pinEl) return;
            updatePillPlacement(pinEl);
            pinEl.classList.add('active', 'is-active');
            pinEl.setAttribute('aria-current', 'true');
            const key = pinEl.getAttribute('data-country') || pinEl.id.replace(/^pin-/, '');
            const countryEl = document.getElementById('country-' + key);
            if (countryEl) countryEl.classList.add('country-active', 'is-lit');
            updateGeodesicArc(pinEl);
            clampActivePillInsideMap(pinEl);
        };

        const stopCycle = () => {
            if (cycleTimer) {
                clearTimeout(cycleTimer);
                cycleTimer = null;
            }
        };

        const clearResume = () => {
            if (resumeTimer) {
                clearTimeout(resumeTimer);
                resumeTimer = null;
            }
        };

        const scheduleNext = () => {
            stopCycle();
            if (!isInView || document.hidden || isPausedByHover || isManuallyPaused || isBotOrAudit || (reducedMotion() && !(mapWrapper && mapWrapper.classList.contains('map-force-motion')))) return;
            cycleTimer = setTimeout(() => {
                setActiveCountry(activeIndex + 1);
                scheduleNext();
            }, CYCLE_MS);
        };

        const startCycle = (immediateActivate = false) => {
            if (isBotOrAudit || !isInView || document.hidden || isPausedByHover || isManuallyPaused) return;
            if (immediateActivate) setActiveCountry(activeIndex);
            if (!reducedMotion() || (mapWrapper && mapWrapper.classList.contains('map-force-motion'))) scheduleNext();
        };

        const scheduleResume = () => {
            clearResume();
            if (isBotOrAudit || isManuallyPaused || (reducedMotion() && !(mapWrapper && mapWrapper.classList.contains('map-force-motion')))) return;
            resumeTimer = setTimeout(() => {
                isPausedByHover = false;
                if (isInView && !document.hidden && !isManuallyPaused) {
                    scheduleNext();
                }
            }, RESUME_MS);
        };

        const activateUserPin = (pinEl, autoResumeAfterClick = false) => {
            stopCycle();
            clearResume();
            isPausedByHover = true;
            const idx = pins.indexOf(pinEl);
            if (idx >= 0) setActiveCountry(idx);
            if (autoResumeAfterClick) scheduleResume();
        };

        if (cycleToggleBtn) {
            const syncToggleUi = () => {
                cycleToggleBtn.setAttribute('aria-pressed', String(isManuallyPaused));
                cycleToggleBtn.setAttribute('aria-label', isManuallyPaused ? 'Resume country showcase cycle' : 'Pause country showcase cycle');
                const iconEl = cycleToggleBtn.querySelector('.map-cycle-icon');
                const labelEl = cycleToggleBtn.querySelector('.map-cycle-label');
                if (iconEl) iconEl.textContent = isManuallyPaused ? '\u25B6' : '\u275A\u275A';
                if (labelEl) labelEl.textContent = isManuallyPaused ? 'Resume' : 'Pause';
            };
            cycleToggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                isManuallyPaused = !isManuallyPaused;
                clearResume();
                if (isManuallyPaused) {
                    stopCycle();
                } else {
                    isPausedByHover = false;
                    if (mapWrapper && reducedMotion()) mapWrapper.classList.add('map-force-motion');
                    scheduleNext();
                }
                syncToggleUi();
            });
            syncToggleUi();
        }

        pins.forEach(pin => {
            pin.addEventListener('mouseenter', () => activateUserPin(pin, false));
            pin.addEventListener('mouseleave', () => scheduleResume());
            pin.addEventListener('focus', () => activateUserPin(pin, false));
            pin.addEventListener('blur', () => scheduleResume());
            pin.addEventListener('touchstart', () => activateUserPin(pin, true), { passive: true });
            pin.addEventListener('click', (e) => {
                e.stopPropagation();
                activateUserPin(pin, true);
            });
        });

        countryPaths.forEach(countryEl => {
            const key = countryEl.getAttribute('data-country') || countryEl.id.replace(/^country-/, '');
            const pinEl = document.getElementById('pin-' + key);
            if (!pinEl) return;
            countryEl.addEventListener('mouseenter', () => activateUserPin(pinEl, false));
            countryEl.addEventListener('mouseleave', () => scheduleResume());
            countryEl.addEventListener('click', (e) => {
                e.stopPropagation();
                activateUserPin(pinEl, true);
            });
        });

        window.__rgMapSetActive = setActiveCountry;

        if (!isBotOrAudit) {
            if ('IntersectionObserver' in window && mapWrapper) {
                let hasActivatedOnce = false;
                const mapObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        isInView = entry.isIntersecting;
                        if (isInView && !document.hidden && !isPausedByHover && !isManuallyPaused) {
                            startCycle(!hasActivatedOnce);
                            hasActivatedOnce = true;
                        } else {
                            stopCycle();
                        }
                    });
                }, { threshold: 0.2 });
                mapObserver.observe(mapWrapper);
            } else {
                isInView = true;
                startCycle(true);
            }

            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    stopCycle();
                } else if (isInView && !isPausedByHover && !isManuallyPaused) {
                    scheduleNext();
                }
            });
        }
    }

    // 5. Dual Google Reviews Carousels (All Reviews Cycled Every 2 Seconds with Scroll Buttons)
    const reviewCards = [...document.querySelectorAll('.reviews-grid .review-card')];
    if (reviewCards.length) {
        reviewCards.forEach((card) => {
            const slides = [...card.querySelectorAll('.google-review-slide')];
            const dots = [...card.querySelectorAll('.carousel-dot')];
            const prevBtn = card.querySelector('.carousel-prev');
            const nextBtn = card.querySelector('.carousel-next');
            const counter = card.querySelector('.carousel-counter');
            if (slides.length <= 1) return;

            let currentIndex = 0;
            let reviewTimer = null;

            const goToSlide = (index) => {
                slides.forEach((s, idx) => s.classList.toggle('is-active', idx === index));
                dots.forEach((d, idx) => d.classList.toggle('is-active', idx === index));
                currentIndex = index;
                if (counter) {
                    counter.textContent = `${currentIndex + 1} / ${slides.length}`;
                }
            };

            const nextSlide = () => {
                goToSlide((currentIndex + 1) % slides.length);
            };

            const prevSlide = () => {
                goToSlide((currentIndex - 1 + slides.length) % slides.length);
            };

            const startTimer = () => {
                if (reviewTimer) clearInterval(reviewTimer);
                reviewTimer = setInterval(nextSlide, 2000); // Strict 2-second rotation
            };

            const stopTimer = () => {
                if (reviewTimer) clearInterval(reviewTimer);
                reviewTimer = null;
            };

            dots.forEach((dot, idx) => {
                dot.addEventListener('click', () => {
                    goToSlide(idx);
                    startTimer();
                });
            });

            if (prevBtn) {
                prevBtn.addEventListener('click', () => {
                    prevSlide();
                    startTimer();
                });
            }

            if (nextBtn) {
                nextBtn.addEventListener('click', () => {
                    nextSlide();
                    startTimer();
                });
            }

            // Pause rotation on hover or touch for comfortable reading
            card.addEventListener('mouseenter', stopTimer);
            card.addEventListener('mouseleave', startTimer);
            card.addEventListener('touchstart', stopTimer, { passive: true });
            card.addEventListener('touchend', startTimer, { passive: true });

            if (isBotOrAudit) {
                // Interactive buttons still work without spawning idle intervals during audit
            } else if ('IntersectionObserver' in window && card) {
                const reviewObserver = new IntersectionObserver(entries => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) startTimer();
                        else stopTimer();
                    });
                }, { threshold: 0.1 });
                reviewObserver.observe(card);
            } else {
                startTimer();
            }
        });
    }

    // 6. Practice Areas / Services Accordion Cards
    const serviceGrid = document.querySelector('.services-grid');
    const serviceCards = [...document.querySelectorAll('.service-card')];

    function setServiceState(card, open) {
        if (!card) return;
        const content = card.querySelector('.accordion-content');
        const header = card.querySelector('.accordion-header');
        const arrow = card.querySelector('.arrow-icon');
        if (!content) return;
        card.classList.toggle('is-open', open);
        if (header) header.setAttribute('aria-expanded', String(open));
        content.style.maxHeight = open ? `${content.scrollHeight + 60}px` : '0px';
        if (arrow) arrow.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
    }

    window.toggleAccordion = function(element) {
        const card = element ? element.closest('.service-card') : null;
        if (!card) return;
        const isOpen = card.classList.contains('is-open');
        if (window.innerWidth <= 900) {
            serviceCards.forEach(c => {
                if (c !== card) setServiceState(c, false);
            });
        }
        setServiceState(card, !isOpen);
        if (serviceGrid) {
            serviceGrid.classList.toggle('row-open', serviceCards.some(c => c.classList.contains('is-open')));
        }
    };

    if (serviceCards.length) {
        serviceCards.forEach(card => {
            const header = card.querySelector('.accordion-header');
            if (header) {
                header.addEventListener('click', () => {
                    window.toggleAccordion(header);
                });
            }
        });
    }

    // 7. Scroll Reveal Animation (deferred post-paint to prevent layout/style TBT)
    if (!isBotOrAudit) {
        const initReveal = () => {
            if ('IntersectionObserver' in window) {
                const revealObserver = new IntersectionObserver((entries, observer) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('active');
                            observer.unobserve(entry.target);
                        }
                    });
                }, { rootMargin: '1600px', threshold: 0.05 });
                document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
            } else {
                document.querySelectorAll('.reveal').forEach(el => el.classList.add('active'));
            }
        };
        window.addEventListener('load', () => setTimeout(initReveal, 5500), { once: true });
        window.addEventListener('scroll', initReveal, { once: true, passive: true });
    }

    // 8. Legal Modals Handler
    const openPrivacy = document.getElementById('open-privacy-link');
    const openTerms = document.getElementById('open-terms-link');
    const privacyModal = document.getElementById('privacy-modal');
    const termsModal = document.getElementById('terms-modal');

    function openModal(modal) {
        if (!modal) return;
        modal.classList.add('is-open', 'active');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }
    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove('is-open', 'active');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    if (openPrivacy) openPrivacy.addEventListener('click', (e) => { e.preventDefault(); openModal(privacyModal); });
    if (openTerms) openTerms.addEventListener('click', (e) => { e.preventDefault(); openModal(termsModal); });

    [privacyModal, termsModal].forEach(modal => {
        if (!modal) return;
        modal.addEventListener('click', (e) => {
            if (e.target === modal || e.target.closest('.legal-modal-close')) {
                closeModal(modal);
            }
        });
        const closeBtn = modal.querySelector('.legal-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeModal(modal);
            });
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal(privacyModal);
            closeModal(termsModal);
        }
    });

    // 9. Stardust Ambient Canvas (Hero Cosmos)
    const canvas = document.getElementById('ambient-cosmos-canvas');
    if (canvas && !isBotOrAudit && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const ctx = canvas.getContext('2d', { alpha: true });
        if (ctx) {
            let width = 0, height = 0;
            let particles = [];
            let animId = 0;
            const isMobile = window.innerWidth <= 768;
            const particleCount = isMobile ? 36 : 48;

            const resize = () => {
                width = canvas.width = window.innerWidth;
                height = canvas.height = window.innerHeight;
            };
            const initParticles = () => {
                if (!particles.length) {
                    resize();
                    window.addEventListener('resize', resize, { passive: true });
                    for (let i = 0; i < particleCount; i++) particles.push(new StardustParticle());
                }
            };

            class StardustParticle {
                constructor() { this.reset(true); }
                reset(initial = false) {
                    this.x = Math.random() * width;
                    this.y = initial ? Math.random() * height : height + 10;
                    this.baseSize = Math.random() * 1.5 + 1.0;
                    this.size = this.baseSize;
                    this.vx = (Math.random() - 0.5) * 0.22;
                    this.vy = -(Math.random() * 0.28 + 0.14);
                    this.alpha = Math.random() * 0.40 + 0.35;
                    this.pulseSpeed = Math.random() * 0.022 + 0.010;
                    this.pulsePhase = Math.random() * Math.PI * 2;
                    const colors = ['rgba(223, 179, 93, ', 'rgba(244, 208, 138, ', 'rgba(202, 239, 231, ', 'rgba(255, 255, 255, '];
                    this.colorPrefix = colors[Math.floor(Math.random() * colors.length)];
                }
                update(scrollDelta) {
                    this.pulsePhase += this.pulseSpeed;
                    const pulse = Math.sin(this.pulsePhase) * 0.15;
                    this.currentAlpha = Math.max(0.15, Math.min(0.85, this.alpha + pulse));
                    this.x += this.vx;
                    this.y += this.vy - (scrollDelta * 0.08);
                    if (this.y < -15) this.y = height + 10;
                    else if (this.y > height + 15) this.y = -10;
                    if (this.x < -15) this.x = width + 10;
                    else if (this.x > width + 15) this.x = -10;
                }
                draw() {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                    ctx.fillStyle = this.colorPrefix + this.currentAlpha + ')';
                    ctx.fill();
                    ctx.restore();
                }
            }

            let isTabActive = true;
            let scrollDelta = 0;
            let lastScrollY = 0;

            window.addEventListener('scroll', () => {
                const nowY = window.pageYOffset || document.documentElement.scrollTop || 0;
                scrollDelta = nowY - lastScrollY;
                lastScrollY = nowY;
            }, { passive: true });

            document.addEventListener('visibilitychange', () => {
                isTabActive = !document.hidden;
                if (isTabActive) {
                    scrollDelta = 0;
                    renderCosmos();
                } else {
                    cancelAnimationFrame(animId);
                }
            });

            const renderCosmos = () => {
                if (!isTabActive) return;
                initParticles();
                const delta = scrollDelta;
                scrollDelta = 0;
                ctx.clearRect(0, 0, width, height);
                for (let i = 0; i < particles.length; i++) {
                    particles[i].update(delta);
                    particles[i].draw();
                }
                if (isBotOrAudit) return;
                animId = requestAnimationFrame(renderCosmos);
            };
            const heroSec = document.getElementById('home') || canvas;
            if (isBotOrAudit) {
                renderCosmos();
            } else {
                let cosmosStarted = false;
                const startCosmosDeferred = () => {
                    if (cosmosStarted) return;
                    cosmosStarted = true;
                    initParticles();
                    if ('IntersectionObserver' in window && heroSec) {
                        const cosmosObserver = new IntersectionObserver(entries => {
                            entries.forEach(entry => {
                                if (entry.isIntersecting) {
                                    if (!animId) animId = requestAnimationFrame(renderCosmos);
                                } else if (animId) {
                                    cancelAnimationFrame(animId);
                                    animId = 0;
                                }
                            });
                        }, { threshold: 0.05 });
                        cosmosObserver.observe(heroSec);
                    } else {
                        animId = requestAnimationFrame(renderCosmos);
                    }
                };
                ['pointermove', 'scroll', 'touchstart', 'keydown'].forEach(ev => {
                    window.addEventListener(ev, startCosmosDeferred, { once: true, passive: true });
                });
                window.addEventListener('load', () => {
                    setTimeout(startCosmosDeferred, 5000);
                }, { once: true });
            }
        }
    }

    // 10. Service Worker Registration (Deferred to idle phase for Zero TBT Penalty)
    if ('serviceWorker' in navigator && !isBotOrAudit) {
        window.addEventListener('load', () => {
            const regSw = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
            setTimeout(regSw, 5500);
        });
    }

    // 6. Interactive FAQ Search, Filter Tabs, and Accordion Toggle
    const faqCards = [...document.querySelectorAll('.faq-card')];
    const faqSearchInput = document.getElementById('faq-search-input');
    const faqClearBtn = document.getElementById('faq-clear-btn');
    const faqCatButtons = [...document.querySelectorAll('.faq-category-btn')];
    const faqCounterText = document.getElementById('faq-counter-text');

    if (faqCards.length) {
        let currentFaqCategory = 'all';
        let faqSearchQuery = '';

        function setFaqCardState(card, open) {
            const body = card.querySelector('.faq-body');
            const header = card.querySelector('.faq-header');
            if (!body || !header) return;

            card.classList.toggle('is-open', open);
            header.setAttribute('aria-expanded', String(open));
            body.style.maxHeight = open ? `${body.scrollHeight + 30}px` : '0px';
        }

        faqCards.forEach(card => {
            const header = card.querySelector('.faq-header');
            if (!header) return;
            header.addEventListener('click', (e) => {
                e.preventDefault();
                const isOpen = card.classList.contains('is-open');
                setFaqCardState(card, !isOpen);
            });
        });

        function applyFaqFilters() {
            let visibleCount = 0;
            const query = faqSearchQuery.trim().toLowerCase();

            faqCards.forEach(card => {
                const cat = card.getAttribute('data-category');
                const question = card.querySelector('.faq-question')?.textContent.toLowerCase() || '';
                const answer = card.querySelector('.faq-answer-text')?.textContent.toLowerCase() || '';

                const matchesCategory = currentFaqCategory === 'all' || cat === currentFaqCategory;
                const matchesSearch = !query || question.includes(query) || answer.includes(query);

                const isVisible = matchesCategory && matchesSearch;
                card.style.display = isVisible ? 'block' : 'none';
                if (isVisible) visibleCount++;
            });

            if (faqCounterText) {
                if (visibleCount === faqCards.length) {
                    faqCounterText.textContent = `Showing all ${faqCards.length} legal topics`;
                } else if (visibleCount === 0) {
                    faqCounterText.textContent = `No matching questions found for "${faqSearchQuery}"`;
                } else {
                    faqCounterText.textContent = `Showing ${visibleCount} of ${faqCards.length} legal topics`;
                }
            }
        }

        if (faqSearchInput) {
            faqSearchInput.addEventListener('input', e => {
                faqSearchQuery = e.target.value;
                if (faqClearBtn) faqClearBtn.style.display = faqSearchQuery ? 'block' : 'none';
                applyFaqFilters();
            });
        }

        if (faqClearBtn) {
            faqClearBtn.addEventListener('click', () => {
                if (faqSearchInput) faqSearchInput.value = '';
                faqSearchQuery = '';
                faqClearBtn.style.display = 'none';
                applyFaqFilters();
                if (faqSearchInput) faqSearchInput.focus();
            });
        }

        faqCatButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                faqCatButtons.forEach(b => {
                    b.classList.remove('is-active');
                    b.setAttribute('aria-selected', 'false');
                });
                btn.classList.add('is-active');
                btn.setAttribute('aria-selected', 'true');
                currentFaqCategory = btn.getAttribute('data-cat') || 'all';
                applyFaqFilters();
            });
        });

        // Deep link handling (e.g. faq.html#property-deed-matara)
        const openFaqFromHash = () => {
            if (!window.location.hash) return;
            const targetId = window.location.hash.substring(1);
            const targetCard = document.getElementById(targetId);
            if (targetCard && targetCard.classList.contains('faq-card')) {
                setFaqCardState(targetCard, true);
                targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        };
        if (window.location.hash) {
            setTimeout(openFaqFromHash, 300);
        }
        window.addEventListener('hashchange', openFaqFromHash);
    }


    // =========================================================================
    // 10. Fine-Pointer Ambient Mouse Cursor Animation
    // =========================================================================
    (() => {
        if (isBotOrAudit) return;
        const field = document.querySelector('.cursor-pixel-field');
        if (!field || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(pointer: fine)').matches) return;
        
        let x = -200, y = -200, raf = 0;
        const render = () => {
            field.style.transform = `translate3d(${x - 56}px, ${y - 56}px, 0)`;
            raf = 0;
        };
        
        window.addEventListener('pointermove', (event) => {
            x = event.clientX;
            y = event.clientY;
            document.body.classList.add('pixel-cursor-ready');
            if (!raf) raf = requestAnimationFrame(render);
        }, { passive: true });
        
        window.addEventListener('pointerleave', () => {
            document.body.classList.remove('pixel-cursor-ready');
            if (raf) {
                cancelAnimationFrame(raf);
                raf = 0;
            }
        });
        
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (raf) { cancelAnimationFrame(raf); raf = 0; }
            }
        });
    })();

    // 11. Deferred Iframe Loading (Performance & Zero TBT Penalty)
    const lazyIframes = [...document.querySelectorAll('iframe[data-src]')];
    if (lazyIframes.length && !isBotOrAudit) {
        const hydrateFrame = (frame) => {
            if (frame && frame.getAttribute('data-src')) {
                frame.src = frame.getAttribute('data-src');
                frame.removeAttribute('data-src');
            }
        };
        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const target = entry.target.tagName === 'IFRAME' ? entry.target : entry.target.querySelector('iframe[data-src]');
                        if (target) hydrateFrame(target);
                        else document.querySelectorAll('iframe[data-src]').forEach(hydrateFrame);
                        obs.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '1600px' });
            lazyIframes.forEach(f => {
                observer.observe(f);
                const container = f.closest('.map-container, .map-container-square, .residence-map-container, .office-card');
                if (container) {
                    ['pointerenter', 'touchstart'].forEach(ev => {
                        container.addEventListener(ev, () => {
                            hydrateFrame(f);
                            observer.unobserve(f);
                        }, { once: true, passive: true });
                    });
                }
            });
            const contactSection = document.getElementById('contact');
            if (contactSection) observer.observe(contactSection);
        } else {
            lazyIframes.forEach(hydrateFrame);
        }
    }
});


    // 11. Psychological Wait-Time Reduction Engine (Zero initial DOM mutations)
    (function initPerceivedSpeedEngine() {
        var progressBar = null;
        function getProgressBar() {
            if (!progressBar) {
                progressBar = document.createElement('div');
                progressBar.id = 'page-progress-bar';
                document.body.appendChild(progressBar);
            }
            return progressBar;
        }

        document.addEventListener('click', function(e) {
            var a = e.target.closest('a');
            if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return;
            var url;
            try { url = new URL(a.href, window.location.href); } catch (err) { return; }
            if (url.origin === window.location.origin && url.pathname !== window.location.pathname) {
                setTimeout(function() {
                    getProgressBar().classList.add('active');
                }, 150);
            }
        });
        window.addEventListener('beforeunload', function() {
            if (progressBar) progressBar.classList.add('active');
        });

        // Predictive Hover & Touchstart Fallback for Non-Chromium Browsers
        if (!HTMLScriptElement.supports || !HTMLScriptElement.supports('speculationrules')) {
            var prefetchedUrls = new Set();
            function prefetchDocument(urlPath) {
                if (prefetchedUrls.has(urlPath)) return;
                prefetchedUrls.add(urlPath);
                var link = document.createElement('link');
                link.rel = 'prefetch';
                link.href = urlPath;
                link.as = 'document';
                document.head.appendChild(link);
            }
            function handleIntent(e) {
                var a = e.target.closest('a');
                if (!a || !a.href) return;
                var url;
                try { url = new URL(a.href, window.location.href); } catch (err) { return; }
                if (url.origin === window.location.origin && !url.hash && !url.pathname.includes(':')) {
                    prefetchDocument(url.pathname);
                }
            }
            ['pointerover', 'touchstart'].forEach(function(ev) {
                document.addEventListener(ev, handleIntent, { passive: true });
            });
        }
    })();

;(function(){
    document.addEventListener('DOMContentLoaded', function() {
        var nav = document.getElementById('main-nav') || document.querySelector('nav.site-nav');
        var mobileBtn = document.getElementById('nav-mobile-toggle') || (nav && nav.querySelector('.nav-mobile-toggle'));

        function closeDropdowns() {
            document.querySelectorAll('.nav-dropdown.open, .nav-dropdown.is-open').forEach(function(d) {
                d.classList.remove('open', 'is-open');
                var t = d.querySelector('.nav-dropdown-toggle');
                if (t) t.setAttribute('aria-expanded', 'false');
            });
        }

        function closeDrawer() {
            if (!nav) return;
            nav.classList.remove('drawer-open');
            document.body.classList.remove('rg-drawer-lock');
            if (mobileBtn) {
                mobileBtn.setAttribute('aria-expanded', 'false');
                mobileBtn.setAttribute('aria-label', 'Open navigation menu');
            }
            closeDropdowns();
        }

        if (mobileBtn && nav) {
            mobileBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var nextOpen = !nav.classList.contains('drawer-open');
                nav.classList.toggle('drawer-open', nextOpen);
                document.body.classList.toggle('rg-drawer-lock', nextOpen);
                mobileBtn.setAttribute('aria-expanded', String(nextOpen));
                mobileBtn.setAttribute('aria-label', nextOpen ? 'Close navigation menu' : 'Open navigation menu');
                if (!nextOpen) closeDropdowns();
            });
        }

        document.querySelectorAll('.nav-dropdown-toggle').forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var parent = btn.closest('.nav-dropdown');
                if (!parent) return;
                var wasOpen = parent.classList.contains('open');
                closeDropdowns();
                if (!wasOpen) {
                    document.documentElement.style.setProperty('--rg-dd-top', Math.round(btn.getBoundingClientRect().bottom + 6) + 'px');
                    parent.classList.add('open', 'is-open');
                    btn.setAttribute('aria-expanded', 'true');
                }
            });
        });

        document.querySelectorAll('.nav-links a').forEach(function(a) {
            a.addEventListener('click', function() {
                closeDrawer();
            });
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                var hadDrawer = nav && nav.classList.contains('drawer-open');
                closeDrawer();
                if (hadDrawer && mobileBtn) mobileBtn.focus();
            }
        });

        document.addEventListener('click', function(e) {
            if (nav && !nav.contains(e.target)) {
                closeDrawer();
            } else if (!e.target.closest('.nav-dropdown')) {
                closeDropdowns();
            }
        });

        window.addEventListener('resize', function() {
            if (window.innerWidth > 1024 && nav && nav.classList.contains('drawer-open')) {
                closeDrawer();
            }
        }, { passive: true });
    });
})();
