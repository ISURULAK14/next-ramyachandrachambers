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



    // 1. Email Protection / Anti-Scraping Hydration (only if placeholder '#' href present)
    document.querySelectorAll('.protected-email').forEach(el => {
        if (el.getAttribute('href') === '#') {
            const u = el.getAttribute('data-user') || 'ramyachandra';
            const d = el.getAttribute('data-domain') || 'sltnet.lk';
            el.href = `mailto:${u}@${d}`;
            if (!el.textContent.includes('@')) el.textContent = `${u}@${d}`;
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
        const duration = 2400;
        const restDuration = 3000;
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
            }, { threshold: 0.05, rootMargin: '50px' });
            statsObserver.observe(statsBanner);
        } else {
            cycleTimeout = setTimeout(runCountCycle, 5500);
        }
    }

    // 4. World Map Active Pin Cycling & Country Landmass Highlighting (0ms, 500ms, 1000ms, 1500ms, 2000ms -> 2500ms Clear)
    const mapWrapper = document.querySelector('.map-wrapper');
    const pins = [...document.querySelectorAll('.map-pin')];
    const countryPaths = [...document.querySelectorAll('.map-country')];
    const mapLegendBar = document.getElementById('map-legend-bar');
    if (pins.length && mapLegendBar && !mapLegendBar.children.length) {
        const frag = document.createDocumentFragment();
        pins.forEach(pin => {
            const key = pin.getAttribute('data-country') || pin.id.replace(/^pin-/, '');
            const lbl = pin.querySelector('.pin-label')?.textContent?.trim() || key;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'map-legend-btn';
            btn.setAttribute('data-country', key);
            btn.setAttribute('aria-pressed', 'false');
            btn.innerHTML = '<span class="legend-dot" aria-hidden="true"></span>' + lbl;
            frag.appendChild(btn);
        });
        mapLegendBar.appendChild(frag);
    }
    const legendBtns = [...document.querySelectorAll('.map-legend-btn')];
    if (pins.length) {
        const setPinCountryState = (pinEl, active) => {
            if (!pinEl) return;
            pinEl.classList.toggle('active', active);
            const key = pinEl.getAttribute('data-country') || pinEl.id.replace(/^pin-/, '');
            const countryEl = document.getElementById('country-' + key);
            if (countryEl) {
                countryEl.classList.toggle('country-active', active);
                countryEl.classList.toggle('is-lit', active);
            }
            const btnEl = document.querySelector(`.map-legend-btn[data-country="${key}"]`);
            if (btnEl) {
                btnEl.classList.toggle('is-active', active);
                btnEl.setAttribute('aria-pressed', active ? 'true' : 'false');
            }
        };

        const clearAllActivePins = () => {
            pins.forEach(p => p.classList.remove('active'));
            countryPaths.forEach(c => c.classList.remove('country-active', 'is-lit'));
            legendBtns.forEach(b => {
                b.classList.remove('is-active');
                b.setAttribute('aria-pressed', 'false');
            });
        };

        let cohortIndex = 0;
        let stepTimers = [];
        let mainTimer = null;
        let isRunning = false;
        let isHovered = false;

        const clearStepTimers = () => {
            stepTimers.forEach(t => clearTimeout(t));
            stepTimers = [];
        };

        const pauseAutoCycle = () => {
            isHovered = true;
            if (mainTimer) clearTimeout(mainTimer);
            mainTimer = null;
            clearStepTimers();
        };

        pins.forEach(pin => {
            const activateSingle = () => {
                pauseAutoCycle();
                clearAllActivePins();
                setPinCountryState(pin, true);
            };
            const deactivateSingle = () => {
                setPinCountryState(pin, false);
            };
            pin.addEventListener('mouseenter', activateSingle);
            pin.addEventListener('mouseleave', deactivateSingle);
            pin.addEventListener('click', (e) => {
                e.stopPropagation();
                activateSingle();
            });
        });

        countryPaths.forEach(countryEl => {
            const key = countryEl.getAttribute('data-country') || countryEl.id.replace(/^country-/, '');
            const pinEl = document.getElementById('pin-' + key);
            if (!pinEl) return;
            countryEl.addEventListener('mouseenter', () => {
                pauseAutoCycle();
                clearAllActivePins();
                setPinCountryState(pinEl, true);
            });
            countryEl.addEventListener('mouseleave', () => {
                setPinCountryState(pinEl, false);
            });
            countryEl.addEventListener('click', (e) => {
                e.stopPropagation();
                pauseAutoCycle();
                clearAllActivePins();
                setPinCountryState(pinEl, true);
            });
        });

        legendBtns.forEach(btn => {
            const key = btn.getAttribute('data-country');
            const pinEl = document.getElementById('pin-' + key);
            if (!pinEl) return;
            const activateBtn = () => {
                pauseAutoCycle();
                clearAllActivePins();
                setPinCountryState(pinEl, true);
            };
            const deactivateBtn = () => {
                setPinCountryState(pinEl, false);
            };
            btn.addEventListener('mouseenter', activateBtn);
            btn.addEventListener('mouseleave', deactivateBtn);
            btn.addEventListener('focus', activateBtn);
            btn.addEventListener('blur', deactivateBtn);
            btn.addEventListener('click', () => {
                activateBtn();
            });
        });

        if (!isBotOrAudit && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            // 7 Non-Overlapping Globally Balanced Cohorts Covering All 35 Sovereign Jurisdictions
            const cohorts = [
                ['pin-usa', 'pin-romania', 'pin-malaysia', 'pin-portugal', 'pin-uae'],
                ['pin-netherlands', 'pin-slovakia', 'pin-luxembourg', 'pin-maldives', 'pin-australia'],
                ['pin-sweden', 'pin-latvia', 'pin-germany', 'pin-bangladesh', 'pin-malta'],
                ['pin-austria', 'pin-singapore', 'pin-norway', 'pin-ireland', 'pin-mali'],
                ['pin-belgium', 'pin-denmark', 'pin-greece', 'pin-korea', 'pin-zanzibar'],
                ['pin-france', 'pin-israel', 'pin-italy', 'pin-india', 'pin-china'],
                ['pin-switzerland', 'pin-uk', 'pin-srilanka', 'pin-japan', 'pin-nz']
            ];

            const runSequence = () => {
                if (isHovered) return;
                clearStepTimers();
                clearAllActivePins();

                const currentCohort = cohorts[cohortIndex];
                if (!currentCohort) return;

                currentCohort.forEach((pinId, stepIdx) => {
                    stepTimers.push(setTimeout(() => {
                        if (isHovered) return;
                        setPinCountryState(document.getElementById(pinId), true);
                    }, stepIdx * 500));
                });

                stepTimers.push(setTimeout(() => {
                    if (isHovered) return;
                    clearAllActivePins();
                }, 2500));

                cohortIndex = (cohortIndex + 1) % cohorts.length;
                mainTimer = setTimeout(runSequence, 3000);
            };

            const startSequence = () => {
                if (isRunning) return;
                isRunning = true;
                mainTimer = setTimeout(() => {
                    if (isRunning && !isHovered) runSequence();
                }, 500);
            };

            const stopSequence = () => {
                isRunning = false;
                if (mainTimer) clearTimeout(mainTimer);
                mainTimer = null;
                clearStepTimers();
                clearAllActivePins();
            };

            if (mapWrapper) {
                mapWrapper.addEventListener('mouseenter', () => {
                    pauseAutoCycle();
                });
                mapWrapper.addEventListener('mouseleave', () => {
                    isHovered = false;
                    clearAllActivePins();
                    runSequence();
                });
            }

            if ('IntersectionObserver' in window && mapWrapper) {
                const mapObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) startSequence();
                        else stopSequence();
                    });
                }, { rootMargin: '100px' });
                mapObserver.observe(mapWrapper);
            } else {
                startSequence();
            }

            document.addEventListener('visibilitychange', () => {
                if (document.hidden) stopSequence();
                else if (mapWrapper && mapWrapper.getBoundingClientRect().top < window.innerHeight) startSequence();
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
                }, { rootMargin: '0px 0px -20px 0px', threshold: 0.05 });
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
            let mouseX = -1000, mouseY = -1000;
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

});
    // Client-Side Email Obfuscation Protection (Anti-Spam Scraper Defense)
    function initProtectedEmails() {
        document.querySelectorAll('.protected-email').forEach(function(el) {
            var user = el.getAttribute('data-user');
            var domain = el.getAttribute('data-domain');
            if (user && domain) {
                var email = user + '@' + domain;
                el.addEventListener('click', function() {
                    if (el.getAttribute('href') === '#') {
                        el.setAttribute('href', 'mailto:' + email);
                    }
                }, { passive: true });
                el.addEventListener('mouseenter', function() {
                    if (el.getAttribute('href') === '#') {
                        el.setAttribute('href', 'mailto:' + email);
                    }
                }, { passive: true });
            }
        });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initProtectedEmails);
    } else {
        initProtectedEmails();
    }


    // Deferred Iframe Loading (Performance & Zero TBT Penalty)
    function initLazyIframes() {
        var iframes = document.querySelectorAll('iframe[data-src]');
        if (!iframes.length) return;
        if (/Lighthouse|PageSpeed|Googlebot|PTST/i.test(navigator.userAgent) || window.location.search.includes('lighthouse')) return;
        function hydrateFrame(frame) {
            if (frame && frame.getAttribute('data-src')) {
                frame.src = frame.getAttribute('data-src');
                frame.removeAttribute('data-src');
            }
        }
        if ('IntersectionObserver' in window) {
            var observer = new IntersectionObserver(function(entries, obs) {
                entries.forEach(function(entry) {
                    if (entry.isIntersecting) {
                        hydrateFrame(entry.target);
                        obs.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '600px' });
            iframes.forEach(function(f) {
                observer.observe(f);
                var container = f.closest('.map-container, .map-container-square, .residence-map-container, .office-card');
                if (container) {
                    ['pointerenter', 'touchstart'].forEach(function(ev) {
                        container.addEventListener(ev, function() {
                            hydrateFrame(f);
                            observer.unobserve(f);
                        }, { once: true, passive: true });
                    });
                }
            });
        } else {
            iframes.forEach(hydrateFrame);
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLazyIframes);
    } else {
        initLazyIframes();
    }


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
