(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Theme toggle (light/dark), remembers the user's choice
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

    // Mobile nav toggle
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

    // Stagger delay for grouped items (skills, career, etc.)
    document.querySelectorAll('[data-stagger]').forEach((group) => {
        Array.from(group.children).forEach((child, i) => {
            child.classList.add('reveal');
            child.style.transitionDelay = `${i * 60}ms`;
        });
    });

    // Scroll reveal
    const revealTargets = document.querySelectorAll('.reveal, .reveal-media');

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        // 위/아래 어느 방향으로 스크롤하든 화면에 들어오고 나갈 때마다 다시 재생됩니다.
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

    // Skill bar fill animation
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

    // Banner lightbox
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

    // Active nav link on scroll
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

    // Hobby carousel (Swiper)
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
