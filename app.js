/* ============================================================
   PORTAL EDUCAÇÃO DIGITAL — Porto Feliz, SP
   app.js — Interatividade e comportamentos
   ============================================================ */

'use strict';

// ============================================================
// 1. UTILITIES
// ============================================================

/** Seleciona um elemento com fallback silencioso */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/** Executa callback quando o DOM estiver pronto */
function ready(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

// ============================================================
// 2. THEME TOGGLE (Dark ↔ Light)
// ============================================================

const THEME_KEY = 'portofeliz-theme';

function initTheme() {
  const toggle   = $('#themeToggle');
  const icon     = $('#themeIcon');
  const saved    = localStorage.getItem(THEME_KEY);

  // Apply saved preference or system default
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = saved ? saved === 'dark' : prefersDark;
  if (!isDark) applyLight();

  toggle?.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light');
    localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
    if (icon) icon.textContent = isLight ? 'light_mode' : 'dark_mode';
  });
}

function applyLight() {
  document.body.classList.add('light');
  const icon = $('#themeIcon');
  if (icon) icon.textContent = 'light_mode';
}

// ============================================================
// 3. HEADER — scroll shadow + active nav highlight
// ============================================================

function initHeader() {
  const header   = $('#header');
  const navLinks = $$('.nav-link');
  const sections = $$('section[id]');

  // Shadow on scroll
  window.addEventListener('scroll', () => {
    header?.classList.toggle('scrolled', window.scrollY > 24);
    highlightNav(sections, navLinks);
  }, { passive: true });

  // Smooth scroll on click
  navLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const id = link.getAttribute('href').slice(1);
      $('#' + id)?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function highlightNav(sections, links) {
  const offset = 120;
  const scrollY = window.scrollY;

  let current = '';
  sections.forEach(sec => {
    if (scrollY >= sec.offsetTop - offset) current = sec.id;
  });

  links.forEach(link => {
    const isActive = link.getAttribute('href') === '#' + current;
    link.classList.toggle('active', isActive);
  });
}

// ============================================================
// 4. MOBILE NAVIGATION DRAWER
// ============================================================

function initMobileNav() {
  const btn    = $('#mobileMenuBtn');
  const drawer = $('#mobileNav');
  if (!btn || !drawer) return;

  btn.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    drawer.setAttribute('aria-hidden', String(!open));
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.material-symbols-rounded').textContent = open ? 'close' : 'menu';
  });

  // Close drawer when a link is clicked
  $$('.mobile-nav-link', drawer).forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const id = link.getAttribute('href').slice(1);
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      btn.querySelector('.material-symbols-rounded').textContent = 'menu';
      setTimeout(() => $('#' + id)?.scrollIntoView({ behavior: 'smooth' }), 100);
    });
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (!drawer.contains(e.target) && !btn.contains(e.target)) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    }
  });
}

// ============================================================
// 5. APP SEARCH / FILTER
// ============================================================

function initSearch() {
  const input      = $('#searchInput');
  const noResults  = $('#noResults');
  const noQuery    = $('#noResultsQuery');
  const categories = $$('.app-category');
  const cards      = $$('.app-card');

  if (!input) return;

  function filter(raw) {
    const q = raw.trim().toLowerCase();
    let visible = 0;

    cards.forEach(card => {
      const name = (card.dataset.name || '').toLowerCase();
      const match = !q || name.includes(q);
      card.style.display = match ? '' : 'none';
      if (match) visible++;
    });

    // Hide categories with no visible cards
    categories.forEach(cat => {
      const hasVisible = $$('.app-card', cat).some(c => c.style.display !== 'none');
      cat.style.display = hasVisible ? '' : 'none';
    });

    if (noResults) {
      noResults.style.display = (visible === 0 && q) ? 'flex' : 'none';
      if (noQuery) noQuery.textContent = raw;
    }
  }

  input.addEventListener('input', e => filter(e.target.value));

  $('#searchBtn')?.addEventListener('click', () => {
    filter(input.value);
    input.focus();
  });

  // Keyboard: "/" opens search, Escape clears it
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (e.key === 'Escape' && document.activeElement === input) {
      input.value = '';
      filter('');
      input.blur();
    }
  });
}

// ============================================================
// 6. INTERSECTION OBSERVER — entrance animations
// ============================================================

function initEntrance() {
  const targets = $$('.app-card, .kpi-card');

  const observer = new IntersectionObserver(entries => {
    entries.forEach((entry, idx) => {
      if (!entry.isIntersecting) return;

      const el = entry.target;
      // Stagger by position within its parent grid
      const siblings = $$('.app-card, .kpi-card',
        el.closest('.apps-grid, .kpi-grid') || document);
      const i = siblings.indexOf(el);
      const delay = Math.min(i * 65, 500);

      setTimeout(() => {
        el.style.animation = `cardIn 0.45s cubic-bezier(0.4,0,0.2,1) both`;
      }, delay);

      observer.unobserve(el);
    });
  }, { threshold: 0.08 });

  targets.forEach(el => observer.observe(el));
}

// ============================================================
// 7. HERO COUNTER ANIMATIONS
// ============================================================

function initCounters() {
  const counters = $$('[data-count]');
  const textEls  = $$('[data-text]');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;

      // Numeric counter
      if (el.dataset.count) {
        const target   = parseInt(el.dataset.count, 10);
        const duration = 900;
        const start    = performance.now();

        const tick = now => {
          const progress = Math.min((now - start) / duration, 1);
          const ease     = 1 - Math.pow(1 - progress, 3); // ease-out cubic
          el.textContent = Math.round(ease * target).toLocaleString('pt-BR');
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }

      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  counters.forEach(el => observer.observe(el));

  // Text-type stats (e.g. "24/7") — just reveal with a tiny delay
  textEls.forEach(el => {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        setTimeout(() => { el.textContent = el.dataset.text; }, 600);
        reveal.unobserve(el);
      });
    }, { threshold: 0.5 });
    reveal.observe(el);
  });
}

// ============================================================
// 8. LOOKER STUDIO — refresh button
// ============================================================

function initLooker() {
  $('#refreshDashBtn')?.addEventListener('click', () => {
    const iframe = $('iframe', $('#lookerBody'));
    if (iframe) {
      const src = iframe.src;
      iframe.src = '';
      requestAnimationFrame(() => { iframe.src = src; });
    }
  });
}

// ============================================================
// 9. MOBILE NAV — inject styles (drawer)
// ============================================================

function injectMobileNavStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .mobile-nav {
      position: fixed;
      top: 68px;
      left: 0;
      right: 0;
      z-index: 800;
      background: rgba(8, 15, 30, 0.97);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid rgba(255,255,255,0.08);
      display: flex;
      flex-direction: column;
      padding: 8px 0 16px;
      transform: translateY(-110%);
      opacity: 0;
      transition: transform 0.3s cubic-bezier(0.4,0,0.2,1),
                  opacity 0.3s cubic-bezier(0.4,0,0.2,1);
      pointer-events: none;
    }

    body.light .mobile-nav {
      background: rgba(240, 244, 255, 0.97);
    }

    .mobile-nav.open {
      transform: translateY(0);
      opacity: 1;
      pointer-events: auto;
    }

    .mobile-nav-link {
      display: block;
      padding: 13px 28px;
      font-size: 15px;
      font-weight: 600;
      color: var(--text-mid);
      border: none;
      background: none;
      text-align: left;
      cursor: pointer;
      transition: color 0.18s ease, background 0.18s ease;
    }

    .mobile-nav-link:hover {
      color: var(--text-high);
      background: var(--bg-card-hover);
    }
  `;
  document.head.appendChild(style);
}

// ============================================================
// 10. BOOT
// ============================================================

ready(() => {
  injectMobileNavStyles();
  initTheme();
  initHeader();
  initMobileNav();
  initSearch();
  initEntrance();
  initCounters();
  initLooker();

  console.log('%c🎓 Portal Educação Porto Feliz', 'color:#4285F4;font-weight:700;font-size:14px;');
  console.log('%cDesenvolvido com Google Workspace for Education', 'color:#34A853;font-size:12px;');
});
