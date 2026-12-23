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

            let annotations = [];
            if (item.dataset.annotations) {
                try {
                    annotations = JSON.parse(item.dataset.annotations);
                } catch (err) {
                    annotations = [];
                }
            }

            if (source && annotations.length && source.tagName === 'IMG') {
                const layout = document.createElement('div');
                layout.className = 'lightbox__annotated';

                const media = document.createElement('div');
                media.className = 'lightbox__media';
                media.appendChild(source.cloneNode(true));

                const detail = document.createElement('div');
                detail.className = 'lightbox__detail';
                const detailZoom = document.createElement('div');
                detailZoom.className = 'lightbox__detail-zoom';
                const detailLabel = document.createElement('p');
                detailLabel.className = 'lightbox__detail-label';
                detail.appendChild(detailZoom);
                detail.appendChild(detailLabel);

                // 영역(x,y,w,h, %)을 비율 그대로 - 잘라내지 않고 가로/세로 꽉 채워서 보여줌
                const renderZoomRegion = (region) => {
                    const naturalW = source.naturalWidth || source.width || 1;
                    const naturalH = source.naturalHeight || source.height || 1;
                    const regionWpx = (region.w / 100) * naturalW;
                    const regionHpx = (region.h / 100) * naturalH;

                    detailZoom.style.aspectRatio = `${regionWpx} / ${regionHpx}`;
                    detailZoom.innerHTML = '';

                    const zoomImg = document.createElement('img');
                    zoomImg.className = 'lightbox__detail-zoom-img';
                    zoomImg.alt = '';

                    const position = () => {
                        const cw = detailZoom.clientWidth || 1;
                        const scale = cw / regionWpx;
                        zoomImg.style.width = `${naturalW * scale}px`;
                        zoomImg.style.height = `${naturalH * scale}px`;
                        zoomImg.style.left = `${-(region.x / 100) * naturalW * scale}px`;
                        zoomImg.style.top = `${-(region.y / 100) * naturalH * scale}px`;
                    };

                    zoomImg.src = source.src;
                    if (zoomImg.complete && zoomImg.naturalWidth) {
                        requestAnimationFrame(position);
                    } else {
                        zoomImg.addEventListener('load', position);
                    }

                    detailZoom.appendChild(zoomImg);
                };

                const showDetail = (a) => {
                    renderZoomRegion(a);
                    detailLabel.textContent = a.label;
                };

                annotations.forEach((a, i) => {
                    const cx = a.x + a.w / 2;
                    const cy = a.y + a.h / 2;

                    const marker = document.createElement('button');
                    marker.type = 'button';
                    marker.className = 'lightbox-annotation' + (cx > 55 ? ' lightbox-annotation--flip' : '');
                    marker.style.left = cx + '%';
                    marker.style.top = cy + '%';
                    marker.setAttribute('aria-label', a.label);

                    const label = document.createElement('span');
                    label.className = 'lightbox-annotation__label';
                    label.textContent = a.label;
                    marker.appendChild(label);

                    marker.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const wasActive = marker.classList.contains('is-active');
                        media.querySelectorAll('.lightbox-annotation.is-active').forEach((m) => m.classList.remove('is-active'));
                        if (!wasActive) {
                            marker.classList.add('is-active');
                            showDetail(a);
                        }
                    });

                    media.appendChild(marker);

                    if (i === 0) {
                        marker.classList.add('is-active');
                        showDetail(a);
                    }
                });

                layout.appendChild(media);
                layout.appendChild(detail);
                lightboxStage.appendChild(layout);
            } else if (source) {
                lightboxStage.appendChild(source.cloneNode(true));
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
