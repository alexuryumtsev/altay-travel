document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Цены из config.js ---------- */
  const prices = (window.SITE_CONFIG && window.SITE_CONFIG.prices) || {};
  $$('[data-price]').forEach((el) => {
    const value = prices[el.dataset.price];
    if (typeof value === 'number') {
      // неразрывные пробелы между разрядами: 10 000
      el.textContent = value.toLocaleString('ru-RU').replace(/\s/g, ' ');
    }
  });

  /* ---------- Шапка: фон при прокрутке ---------- */
  const header = $('#header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Мобильное меню ---------- */
  const burger = $('#burger');
  const nav = $('#main-nav');

  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
  };

  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* ---------- Подсветка пункта меню по скроллу ---------- */
  const navLinks = $$('.main-nav a');
  const sections = navLinks
    .map((a) => $(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((a) =>
              a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`)
            );
          }
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Появление блоков при прокрутке ---------- */
  const revealEls = $$('.reveal');
  // небольшая задержка для соседних карточек
  $$('.tours-grid').forEach((grid) =>
    $$('.reveal', grid).forEach((el, i) => el.style.setProperty('--d', `${i * 0.1}s`))
  );

  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- Карусель в блоке «О регионе» ---------- */
  const carouselSlides = $$('#hero-carousel .carousel-slide');
  if (carouselSlides.length > 1 && !reduceMotion) {
    let c = 0;
    setInterval(() => {
      carouselSlides[c].classList.remove('active');
      c = (c + 1) % carouselSlides.length;
      carouselSlides[c].classList.add('active');
    }, 5000);
  }

  /* ---------- Отзывы ---------- */
  const tSlides = $$('.testimonial-slide');
  const tDots = $$('.testimonials .dots .dot');
  const tPrev = $('.prev-btn');
  const tNext = $('.next-btn');
  let tCurrent = 0;
  let tTimer;

  const showTestimonial = (n) => {
    tCurrent = (n + tSlides.length) % tSlides.length;
    tSlides.forEach((s, i) => s.classList.toggle('is-active', i === tCurrent));
    tDots.forEach((d, i) => d.classList.toggle('active', i === tCurrent));
  };

  const restartTimer = () => {
    clearInterval(tTimer);
    if (!reduceMotion) tTimer = setInterval(() => showTestimonial(tCurrent + 1), 6000);
  };

  if (tSlides.length) {
    showTestimonial(0);
    restartTimer();
    tPrev.addEventListener('click', () => { showTestimonial(tCurrent - 1); restartTimer(); });
    tNext.addEventListener('click', () => { showTestimonial(tCurrent + 1); restartTimer(); });
    tDots.forEach((d, i) => d.addEventListener('click', () => { showTestimonial(i); restartTimer(); }));
  }

  /* ---------- Слайдеры в модальных окнах (инициализируются один раз) ---------- */
  const sliders = new Map();

  $$('.modal-image-slider').forEach((root) => {
    const slides = $$('.slide', root);
    const dotsBox = $('.slider-dots', root);
    let current = 0;

    const dots = slides.map((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'dot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', `Фото ${i + 1}`);
      d.addEventListener('click', () => show(i));
      dotsBox.appendChild(d);
      return d;
    });

    function show(n) {
      current = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('active', i === current));
      dots.forEach((d, i) => d.classList.toggle('active', i === current));
    }

    $('.prev-slide', root).addEventListener('click', () => show(current - 1));
    $('.next-slide', root).addEventListener('click', () => show(current + 1));

    // свайп
    let startX = 0;
    root.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; }, { passive: true });
    root.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    sliders.set(root, { show, next: () => show(current + 1), prev: () => show(current - 1) });
  });

  /* ---------- Модальные окна туров ---------- */
  let openModal = null;
  let lastFocus = null;

  const openTour = (modal) => {
    lastFocus = document.activeElement;
    modal.hidden = false;
    modal.classList.add('open');
    document.body.classList.add('no-scroll');
    modal.scrollTop = 0;
    const slider = $('.modal-image-slider', modal);
    if (slider) sliders.get(slider).show(0);
    openModal = modal;
    $('.close-modal', modal).focus({ preventScroll: true });
  };

  const closeTour = () => {
    if (!openModal) return;
    openModal.classList.remove('open');
    openModal.hidden = true;
    document.body.classList.remove('no-scroll');
    openModal = null;
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };

  $$('.tour-card').forEach((card) => {
    card.addEventListener('click', () => {
      const modal = document.getElementById(`${card.dataset.tour}-modal`);
      if (modal) openTour(modal);
    });
  });

  $$('.tour-modal').forEach((modal) => {
    $('.close-modal', modal).addEventListener('click', closeTour);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeTour(); });
  });

  /* ---------- Лайтбокс галереи ---------- */
  const lightbox = $('#lightbox');
  const lbImg = $('img', lightbox);
  const galleryImgs = $$('.gallery .g-item img');
  let lbIndex = 0;

  const showLb = (i) => {
    lbIndex = (i + galleryImgs.length) % galleryImgs.length;
    lbImg.src = galleryImgs[lbIndex].src;
    lbImg.alt = galleryImgs[lbIndex].alt;
  };

  const openLb = (i) => {
    showLb(i);
    lightbox.hidden = false;
    lightbox.classList.add('open');
    document.body.classList.add('no-scroll');
  };

  const closeLb = () => {
    lightbox.classList.remove('open');
    lightbox.hidden = true;
    document.body.classList.remove('no-scroll');
  };

  galleryImgs.forEach((img, i) => img.closest('.g-item').addEventListener('click', () => openLb(i)));
  $('.lb-close', lightbox).addEventListener('click', closeLb);
  $('.lb-prev', lightbox).addEventListener('click', () => showLb(lbIndex - 1));
  $('.lb-next', lightbox).addEventListener('click', () => showLb(lbIndex + 1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLb(); });

  /* ---------- Клавиатура ---------- */
  document.addEventListener('keydown', (e) => {
    if (lightbox.classList.contains('open')) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
      if (e.key === 'ArrowRight') showLb(lbIndex + 1);
      return;
    }
    if (openModal) {
      if (e.key === 'Escape') closeTour();
      const slider = sliders.get($('.modal-image-slider', openModal));
      if (slider && e.key === 'ArrowLeft') slider.prev();
      if (slider && e.key === 'ArrowRight') slider.next();
    } else if (e.key === 'Escape') {
      setMenu(false);
    }
  });

  /* ---------- Видео: если автозапуск заблокирован — остаётся постер ---------- */
  const video = $('.hero-video');
  if (video) {
    if (reduceMotion) {
      video.removeAttribute('autoplay');
      video.pause();
    } else {
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }
});
