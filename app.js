// Lawrence Su — Stacked Rising Sheets, Word Scrubbing & Live Bay Area Clock

(function () {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const progressBar = document.getElementById('scroll-progress');
  const scrollHint = document.getElementById('scroll-hint');
  const clockEl = document.getElementById('bay-clock');
  const sheets = Array.from(document.querySelectorAll('.sheet'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Live San Francisco Bay Area clock
  function updateClock() {
    if (!clockEl) return;
    try {
      const time = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(new Date());
      clockEl.textContent = `San Francisco Bay Area · ${time} PT`;
    } catch (_) {
      clockEl.textContent = 'San Francisco Bay Area';
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  // 2. Theme toggle
  function applyTheme(mode) {
    if (mode === 'dark') {
      root.setAttribute('data-theme', 'dark');
      if (themeBtn) themeBtn.textContent = '☀';
    } else {
      root.removeAttribute('data-theme');
      if (themeBtn) themeBtn.textContent = '☾';
    }
  }
  const saved = localStorage.getItem('lawrencesu-theme');
  if (saved) applyTheme(saved);
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem('lawrencesu-theme', next);
      applyTheme(next);
    });
  }

  // 3. Prepare scroll-scrubbed word illumination blocks
  const scrubBlocks = Array.from(document.querySelectorAll('[data-scrub-text]')).map((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="scrub-word">${w}</span>`).join(' ');
    return { el, spans: Array.from(el.querySelectorAll('.scrub-word')) };
  });

  // 4. Staggered row entrance (snappy on mobile fast-scroll)
  const rowItems = document.querySelectorAll('.row-item');
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const isMobInit = window.innerWidth <= 680;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: isMobInit ? 0.04 : 0.12, rootMargin: isMobInit ? '0px 0px 40px 0px' : '0px 0px -24px 0px' }
    );
    rowItems.forEach((el) => io.observe(el));
  } else {
    rowItems.forEach((el) => el.classList.add('in-view'));
  }

  // 5. Smart sticky offsets (never clip tall sheets)
  function updateStickyOffsets() {
    const isMobile = window.innerWidth <= 680;
    const vh = window.innerHeight;
    sheets.forEach((sheet) => {
      if (isMobile || prefersReduced) {
        sheet.style.top = '';
        return;
      }
      const overflow = sheet.offsetHeight - vh;
      sheet.style.top = overflow > 2 ? `${-overflow}px` : '0px';
    });
  }

  // 6. Continuous scroll-driven depth recess + word scrub + chapter rail
  let ticking = false;
  function renderFrame() {
    ticking = false;
    const vh = window.innerHeight;
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const totalProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

    if (progressBar) progressBar.style.transform = `scaleX(${totalProgress})`;
    if (scrollHint) scrollHint.style.opacity = scrollY > 60 ? '0' : '1';

    const isDesktop = window.innerWidth > 680 && !prefersReduced;
    let activeId = sheets[0] ? sheets[0].id : '';

    sheets.forEach((sheet, i) => {
      const rect = sheet.getBoundingClientRect();
      if (rect.top <= vh * 0.45) activeId = sheet.id;

      const inner = sheet.querySelector('.sheet-inner');
      if (!inner) return;

      if (!isDesktop || i === sheets.length - 1) {
        inner.style.transform = '';
        inner.style.opacity = '';
        return;
      }

      const nextRect = sheets[i + 1].getBoundingClientRect();
      const cover = Math.min(1, Math.max(0, (vh - nextRect.top) / vh));
      const scale = 1 - cover * 0.06;
      const shiftY = -cover * 26;
      const opacity = 1 - cover * 0.56;
      inner.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      inner.style.opacity = opacity.toFixed(3);
    });

    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href').slice(1) === activeId));
    railDots.forEach((b) => b.classList.toggle('active', b.dataset.target === activeId));

    if (!prefersReduced) {
      const startRatio = isDesktop ? 0.88 : 0.94;
      const endRatio = isDesktop ? 0.30 : 0.48;
      scrubBlocks.forEach(({ el, spans }) => {
        const rect = el.getBoundingClientRect();
        const start = vh * startRatio;
        const end = vh * endRatio;
        const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
        const litCount = Math.round(progress * spans.length);
        for (let j = 0; j < spans.length; j++) {
          spans[j].classList.toggle('lit', j < litCount);
        }
      });
    } else {
      scrubBlocks.forEach(({ spans }) => spans.forEach((s) => s.classList.add('lit')));
    }
  }

  const requestTick = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(renderFrame);
    }
  };

  function jumpToSection(id) {
    const idx = sheets.findIndex((s) => s.id === id);
    if (idx >= 0 && window.innerWidth > 680 && !prefersReduced) {
      let y = 0;
      for (let k = 0; k < idx; k++) y += sheets[k].offsetHeight;
      window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  railDots.forEach((b) => b.addEventListener('click', () => jumpToSection(b.dataset.target)));
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href').slice(1);
      if (id && document.getElementById(id)) {
        e.preventDefault();
        jumpToSection(id);
      }
    });
  });

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', () => {
    updateStickyOffsets();
    requestTick();
  });

  updateStickyOffsets();
  renderFrame();

  // 7. One-click email copy
  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = 'lawrence.su123@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        const orig = copyBtn.textContent;
        copyBtn.textContent = 'Copied to clipboard';
        setTimeout(() => { copyBtn.textContent = orig; }, 1600);
      } catch (_) {
        window.location.href = 'mailto:' + email;
      }
    });
  }
})();
