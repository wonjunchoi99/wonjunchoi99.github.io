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

    // 수피젠 데모: 실제 TOP SELECTION 상품 데이터 (수피젠pc.jpg 캡처에서 그대로 가져옴)
    const DEMO_PRODUCTS = [
        { brand: '키돈', name: '라이트 윈드 브레이커_카모그롬', price: '98,000원', img: 'img/prod1.jpg' },
        { brand: '키돈', name: '라이트 윈드 브레이커_코요테', price: '75,000원', img: 'img/prod2.jpg' },
        { brand: '키돈', name: '라이트 윈드 브레이커_블랙', price: '75,000원', img: 'img/prod3.jpg' },
        { brand: '반스플라이', name: '링스 피스톨 택 탄창 파우치_멀티캠', price: '29,000원', img: 'img/prod4.jpg' },
        { brand: '반스플라이', name: '링스 피스톨 택 탄창 파우치_코요테', price: '26,000원', img: 'img/prod5.jpg' },
        { brand: '반스플라이', name: '링스 피스톨 택 탄창 파우치_블랙', price: '26,000원', img: 'img/prod6.jpg' },
        { brand: '키돈', name: '콜드 웨더 스카프 플리스_올리브그린', price: '12,000원', img: 'img/prod7.jpg' },
        { brand: '키돈', name: '콜드 웨더 스카프 플리스_폴란드우드랜드', price: '13,000원', img: 'img/prod8.jpg' },
        { brand: '키돈', name: '콜드 웨더 스카프 플리스_코요테', price: '12,000원', img: 'img/prod9.jpg' },
        { brand: '키돈', name: '콜드 웨더 스카프 플리스_카모그롬', price: '13,000원', img: 'img/prod10.jpg' },
        { brand: '수피젠', name: '포지패스 러기지 택', price: '8,000원', img: 'img/prod11.jpg' },
        { brand: '수피젠', name: '수티 트레일 러기지 택', price: '8,000원', img: 'img/prod12.jpg' },
    ];

    const productCardHTML = (p, tag) => `
        <${tag} class="demo-prodcard" data-brand="${p.brand}">
            <img src="${p.img}" alt="${p.name}">
            <span class="demo-prodcard__brand">${p.brand}</span>
            <p>${p.name}</p>
            <span>${p.price}</span>
        </${tag}>`;

    const fillProductList = (elId, tag, extraClass) => {
        const el = document.getElementById(elId);
        if (!el) return;
        el.innerHTML = DEMO_PRODUCTS.map((p) => productCardHTML(p, tag)).join('');
        if (extraClass) el.querySelectorAll(`.${tag === 'li' ? 'demo-prodcard' : ''}`);
    };

    fillProductList('demoProdGridPc', 'li');
    fillProductList('demoProdGridM', 'li');
    fillProductList('demoBrandGridPc', 'li');
    fillProductList('demoBrandGridM', 'li');
    document.querySelectorAll('#demoProdGridPc .demo-prodcard').forEach((el) => el.classList.add('swiper-slide'));

    // 수피젠 데모: 헤더 카테고리 스와이프 (PC)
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

    // 수피젠 데모: 헤더 카테고리 스와이프 (모바일)
    const demoCateElM = document.getElementById('demoCateSwiperM');
    if (demoCateElM && window.Swiper) {
        new window.Swiper(demoCateElM, {
            slidesPerView: 'auto',
            spaceBetween: 20,
            freeMode: true,
            observer: true,
            observeParents: true,
        });
    }

    document.querySelectorAll('.demo-cate__item a').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            link.closest('.demo-cate').querySelectorAll('.demo-cate__item a').forEach((el) => el.classList.remove('is-active'));
            link.classList.add('is-active');
        });
    });

    // 수피젠 데모: 메인 배너 스와이퍼 (PC) - 3장 동시 노출, 가운데만 밝게
    const demoBannerEl = document.getElementById('demoBannerSwiper');
    if (demoBannerEl && window.Swiper) {
        const demoCurrentEl = demoBannerEl.querySelector('.demo-banner__current');
        const demoTotalEl = demoBannerEl.querySelector('.demo-banner__total');

        new window.Swiper(demoBannerEl, {
            slidesPerView: 3,
            spaceBetween: 16,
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
                el: '#demoBannerSwiper .demo-banner__pagination',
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

    // 수피젠 데모: 메인 배너 스와이퍼 (모바일) - 1장씩 peek 스타일
    const demoBannerElM = document.getElementById('demoBannerSwiperM');
    if (demoBannerElM && window.Swiper) {
        const demoCurrentElM = demoBannerElM.querySelector('.demo-banner__current');
        const demoTotalElM = demoBannerElM.querySelector('.demo-banner__total');

        new window.Swiper(demoBannerElM, {
            slidesPerView: 1.15,
            spaceBetween: 10,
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
                el: '#demoBannerSwiperM .demo-banner__pagination',
                type: 'progressbar',
            },
            on: {
                init(swiper) {
                    const total = swiper.slides.filter((slide) => !slide.classList.contains('swiper-slide-duplicate')).length;
                    if (demoTotalElM) demoTotalElM.textContent = String(total).padStart(2, '0');
                    if (demoCurrentElM) demoCurrentElM.textContent = String(swiper.realIndex + 1).padStart(2, '0');
                },
                slideChange(swiper) {
                    if (demoCurrentElM) demoCurrentElM.textContent = String(swiper.realIndex + 1).padStart(2, '0');
                },
            },
        });
    }

    // 수피젠 데모: TOP SELECTION 상품 스와이퍼
    const demoTopselEl = document.getElementById('demoTopselSwiper');
    if (demoTopselEl && window.Swiper) {
        new window.Swiper(demoTopselEl, {
            slidesPerView: 'auto',
            spaceBetween: 16,
            observer: true,
            observeParents: true,
            navigation: {
                prevEl: '#demoTopselPrev',
                nextEl: '#demoTopselNext',
            },
        });
    }

    // 수피젠 데모: 탭 전환 (메인화면 / 브랜드페이지), 다시 누르면 접힘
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

    // 수피젠 데모: 브랜드페이지 탭 - PC 브랜드 필터
    document.querySelectorAll('.demo-brandnav__item').forEach((btn) => {
        btn.addEventListener('click', () => {
            btn.parentElement.querySelectorAll('.demo-brandnav__item').forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');

            const brand = btn.dataset.brand;
            document.querySelectorAll('#demoBrandGridPc .demo-prodcard').forEach((card) => {
                card.style.display = brand === 'all' || card.dataset.brand === brand ? '' : 'none';
            });
        });
    });

    // 수피젠 데모: 브랜드페이지 탭 - 모바일 좌측 카테고리 (브랜드 ↔ 상품)
    document.querySelectorAll('.demo-brandmenu-m__nav button').forEach((btn) => {
        btn.addEventListener('click', () => {
            btn.parentElement.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');

            const content = btn.closest('.demo-brandmenu-m').querySelector('.demo-brandmenu-m__content');
            const isBrandTab = btn.textContent.trim() === '브랜드';
            content.classList.toggle('is-showing-products', !isBrandTab);
        });
    });
})();
