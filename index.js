(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 라이트/다크 테마 토글, 선택한 테마는 저장해둠
    const root = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const storedTheme = localStorage.getItem('theme');
    if (storedTheme) root.setAttribute('data-theme', storedTheme);

    themeToggle.addEventListener('click', () => {
        const isDark = root.getAttribute('data-theme')
            ? root.getAttribute('data-theme') === 'dark'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
        const next = isDark ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
    });

    // 모바일 메뉴 토글
    const navToggle = document.getElementById('nav-toggle');
    const navMobile = document.getElementById('nav-mobile');

    navToggle.addEventListener('click', () => {
        const isOpen = navMobile.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navMobile.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            navMobile.classList.remove('is-open');
            navToggle.setAttribute('aria-expanded', 'false');
        });
    });

    // 그룹으로 묶인 아이템(스킬, 경력 등) 순서대로 딜레이 주기
    document.querySelectorAll('[data-stagger]').forEach((group) => {
        Array.from(group.children).forEach((child, i) => {
            child.classList.add('reveal');
            child.style.transitionDelay = `${i * 60}ms`;
        });
    });

    // 스크롤 reveal
    const revealTargets = document.querySelectorAll('.reveal, .reveal-media');

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        // 스크롤 방향 상관없이 화면에 들어오고 나갈 때마다 다시 재생됨
        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    entry.target.classList.toggle('is-visible', entry.isIntersecting);
                });
            },
            { threshold: 0.2, rootMargin: '0px 0px -40px 0px' }
        );

        revealTargets.forEach((el) => revealObserver.observe(el));
    } else {
        revealTargets.forEach((el) => el.classList.add('is-visible'));
    }

    // 스킬바 채워지는 애니메이션
    const skillFills = document.querySelectorAll('.skill-bar__fill');
    const fillBar = (el) => {
        const level = el.dataset.level || 0;
        el.style.transform = `scaleX(${level / 100})`;
    };
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const skillObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        fillBar(entry.target);
                        skillObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.4 }
        );
        skillFills.forEach((el) => skillObserver.observe(el));
    } else {
        skillFills.forEach(fillBar);
    }

    // 배너 라이트박스
    const bannerItems = Array.from(document.querySelectorAll('.banner-item'));
    const lightbox = document.getElementById('lightbox');
    const lightboxStage = document.getElementById('lightbox-stage');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev');
    const lightboxNext = document.getElementById('lightbox-next');
    const lightboxZoomIn = document.getElementById('lightbox-zoom-in');
    const lightboxZoomOut = document.getElementById('lightbox-zoom-out');
    const lightboxZoomReset = document.getElementById('lightbox-zoom-reset');

    if (bannerItems.length && lightbox) {
        let currentIndex = 0;
        let lastFocused = null;
        let currentZoom = null;

        // 사진을 버튼/휠로 확대, 확대된 상태에서는 드래그로 이동
        const setupZoomPan = (img) => {
            let scale = 1;
            let tx = 0;
            let ty = 0;
            let dragging = false;
            let startX = 0;
            let startY = 0;
            let startTx = 0;
            let startTy = 0;

            const apply = () => {
                img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
                img.style.cursor = scale > 1 ? 'grab' : 'default';
            };

            const setScale = (next) => {
                scale = Math.min(4, Math.max(1, next));
                if (scale === 1) {
                    tx = 0;
                    ty = 0;
                }
                apply();
            };

            img.addEventListener('wheel', (e) => {
                e.preventDefault();
                setScale(scale + (e.deltaY < 0 ? 0.3 : -0.3));
            }, { passive: false });

            img.addEventListener('dragstart', (e) => e.preventDefault());

            img.addEventListener('pointerdown', (e) => {
                if (scale <= 1) return;
                e.preventDefault();
                dragging = true;
                startX = e.clientX;
                startY = e.clientY;
                startTx = tx;
                startTy = ty;
                img.setPointerCapture(e.pointerId);
                img.style.cursor = 'grabbing';
            });
            img.addEventListener('pointermove', (e) => {
                // 버튼을 누른 채 드래그할 때만 이동 (단순히 마우스가 지나가기만 할 때는 반응 안 함)
                if (!dragging || e.buttons === 0) {
                    if (dragging) endDrag();
                    return;
                }
                tx = startTx + (e.clientX - startX);
                ty = startTy + (e.clientY - startY);
                apply();
            });
            const endDrag = () => {
                dragging = false;
                img.style.cursor = scale > 1 ? 'grab' : 'default';
            };
            img.addEventListener('pointerup', endDrag);
            img.addEventListener('pointercancel', endDrag);
            img.addEventListener('lostpointercapture', endDrag);
            img.addEventListener('pointerleave', (e) => {
                if (dragging && e.buttons === 0) endDrag();
            });

            apply();

            return {
                zoomIn: () => setScale(scale + 0.4),
                zoomOut: () => setScale(scale - 0.4),
                reset: () => setScale(1),
            };
        };

        const renderStage = (index) => {
            const item = bannerItems[index];
            const source = item.querySelector('.placeholder-media, img');
            lightboxStage.innerHTML = '';
            currentZoom = null;

            if (source) {
                const clone = source.cloneNode(true);
                if (clone.tagName === 'IMG') clone.draggable = false;
                lightboxStage.appendChild(clone);
                if (clone.tagName === 'IMG') currentZoom = setupZoomPan(clone);
            }

            lightboxCaption.innerHTML = '';
            const title = item.dataset.title;
            const tools = (item.dataset.tools || '')
                .split(',')
                .map((tool) => tool.trim())
                .filter(Boolean);

            if (title) {
                const titleEl = document.createElement('p');
                titleEl.className = 'lightbox__caption-title';
                titleEl.textContent = title;
                lightboxCaption.appendChild(titleEl);
            }
            if (tools.length) {
                const toolsEl = document.createElement('div');
                toolsEl.className = 'lightbox__caption-tools';
                tools.forEach((tool) => {
                    const tag = document.createElement('span');
                    tag.textContent = tool;
                    toolsEl.appendChild(tag);
                });
                lightboxCaption.appendChild(toolsEl);
            }
        };

        const onKeydown = (e) => {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') showNext();
            if (e.key === 'ArrowLeft') showPrev();
        };

        function openLightbox(index) {
            currentIndex = index;
            renderStage(currentIndex);
            lastFocused = document.activeElement;
            lightbox.classList.add('is-open');
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.classList.add('lightbox-open');
            lightboxClose.focus();
            document.addEventListener('keydown', onKeydown);
        }

        function closeLightbox() {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('lightbox-open');
            document.removeEventListener('keydown', onKeydown);
            if (lastFocused) lastFocused.focus();
        }

        function showNext() {
            currentIndex = (currentIndex + 1) % bannerItems.length;
            renderStage(currentIndex);
        }

        function showPrev() {
            currentIndex = (currentIndex - 1 + bannerItems.length) % bannerItems.length;
            renderStage(currentIndex);
        }

        bannerItems.forEach((item, i) => {
            item.addEventListener('click', () => openLightbox(i));
        });
        lightboxClose.addEventListener('click', closeLightbox);
        lightboxNext.addEventListener('click', showNext);
        lightboxPrev.addEventListener('click', showPrev);
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox();
        });

        if (lightboxZoomIn) lightboxZoomIn.addEventListener('click', () => currentZoom && currentZoom.zoomIn());
        if (lightboxZoomOut) lightboxZoomOut.addEventListener('click', () => currentZoom && currentZoom.zoomOut());
        if (lightboxZoomReset) lightboxZoomReset.addEventListener('click', () => currentZoom && currentZoom.reset());
    }

    // 스크롤할 때 현재 섹션 메뉴 활성화
    const navLinks = document.querySelectorAll('[data-nav-link]');
    const sections = Array.from(navLinks)
        .map((link) => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = `#${entry.target.id}`;
                    navLinks.forEach((link) => {
                        link.classList.toggle('is-active', link.getAttribute('href') === id);
                    });
                });
            },
            { rootMargin: '-45% 0px -45% 0px' }
        );

        sections.forEach((section) => sectionObserver.observe(section));
    }

    // 취미 캐러셀 (Swiper)
    const hobbySwiperEl = document.querySelector('.hobby-swiper');
    if (hobbySwiperEl && window.Swiper) {
        new window.Swiper(hobbySwiperEl, {
            slidesPerView: 'auto',
            centeredSlides: true,
            loop: true,
            spaceBetween: 24,
            speed: 700,
            grabCursor: true,
            autoplay: prefersReducedMotion ? false : {
                delay: 2600,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
            },
            navigation: {
                prevEl: '#hobby-prev',
                nextEl: '#hobby-next',
            },
        });
    }
})();
