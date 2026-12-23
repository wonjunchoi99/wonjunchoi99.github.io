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

    if (bannerItems.length && lightbox) {
        let currentIndex = 0;
        let lastFocused = null;

        const renderStage = (index) => {
            const item = bannerItems[index];
            const source = item.querySelector('.placeholder-media, img');
            lightboxStage.innerHTML = '';
            if (source) lightboxStage.appendChild(source.cloneNode(true));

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

    // 수피젠 데모: 카테고리 스와이프
    const demoCateEl = document.getElementById('demoCateSwiper');
    if (demoCateEl && window.Swiper) {
        new window.Swiper(demoCateEl, {
            slidesPerView: 'auto',
            spaceBetween: 20,
            freeMode: true,
            observer: true,
            observeParents: true,
        });
    }

    document.querySelectorAll('.demo-cate__item [data-cate]').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.demo-cate__item [data-cate]').forEach((el) => el.classList.remove('is-active'));
            link.classList.add('is-active');
        });
    });

    // 수피젠 데모: 메인 배너 스와이퍼
    const demoBannerEl = document.getElementById('demoBannerSwiper');
    if (demoBannerEl && window.Swiper) {
        const demoCurrentEl = demoBannerEl.querySelector('.demo-banner__current');
        const demoTotalEl = demoBannerEl.querySelector('.demo-banner__total');

        new window.Swiper(demoBannerEl, {
            slidesPerView: 1,
            centeredSlides: true,
            loop: true,
            speed: 600,
            observer: true,
            observeParents: true,
            autoplay: prefersReducedMotion ? false : {
                delay: 4000,
                disableOnInteraction: false,
            },
            pagination: {
                el: '.demo-banner__pagination',
                type: 'progressbar',
            },
            navigation: {
                prevEl: '#demoBannerPrev',
                nextEl: '#demoBannerNext',
            },
            on: {
                init(swiper) {
                    const total = swiper.slides.filter((slide) => !slide.classList.contains('swiper-slide-duplicate')).length;
                    if (demoTotalEl) demoTotalEl.textContent = String(total).padStart(2, '0');
                    if (demoCurrentEl) demoCurrentEl.textContent = String(swiper.realIndex + 1).padStart(2, '0');
                },
                slideChange(swiper) {
                    if (demoCurrentEl) demoCurrentEl.textContent = String(swiper.realIndex + 1).padStart(2, '0');
                },
            },
        });
    }

    // 수피젠 데모: 탭 전환 (메인화면 / 카테고리 / 브랜드페이지), 다시 누르면 접힘
    const demoTabBtns = document.querySelectorAll('.demo-tabs__btn');
    const demoPanel = document.getElementById('demoPanel');
    demoTabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const isAlreadyActive = btn.classList.contains('is-active');

            if (isAlreadyActive) {
                demoPanel.classList.toggle('is-collapsed');
                return;
            }

            demoPanel.classList.remove('is-collapsed');
            demoTabBtns.forEach((b) => {
                b.classList.remove('is-active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('is-active');
            btn.setAttribute('aria-selected', 'true');

            const target = btn.dataset.demoTab;
            document.querySelectorAll('.demo-tabpanel').forEach((panel) => {
                panel.classList.toggle('is-active', panel.dataset.demoTabpanel === target);
            });
        });
    });

    // 수피젠 데모: PC / 모바일 토글
    const demoFrame = document.getElementById('demoFrame');
    document.querySelectorAll('.demo-view-toggle__btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.demo-view-toggle__btn').forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');
            if (demoFrame) demoFrame.setAttribute('data-view', btn.dataset.demoView);
        });
    });

    // 수피젠 데모: 카테고리 탭 브랜드 필터
    document.querySelectorAll('.demo-brandnav__item').forEach((btn) => {
        btn.addEventListener('click', () => {
            btn.parentElement.querySelectorAll('.demo-brandnav__item').forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');
        });
    });
})();
