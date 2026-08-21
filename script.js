/* ===================================================================
   CSS ANIMATION DICTIONARY — script.js
   Modules: Cursor, ParticleField, HeroSearch, Filter, CardTilt,
            IntersectionAnim, CopyManager, TimelineViz, PlaygroundEngine,
            MatrixRain, Typewriter, Ripple, Ticker, Konami, Collections,
            CommandPalette, BezierSandbox, DetailsDrawer
   =================================================================== */

'use strict';

/* -------------------------------------------------------------------
   UTILITY HELPERS
   ------------------------------------------------------------------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const cssTimeToMs = (value, fallback = 1000) => {
  if (!value) return fallback;
  const first = String(value).split(',')[0].trim();
  const n = parseFloat(first);
  if (!Number.isFinite(n)) return fallback;
  return first.endsWith('ms') ? n : n * 1000;
};
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

/* -------------------------------------------------------------------
   MODULE: CUSTOM CURSOR
   ------------------------------------------------------------------- */
const CursorModule = (() => {
  const cursor = $('#cursor');
  const ring   = $('#cursorRing');
  if (!cursor || !ring) return;

  // Touch device check
  if (window.matchMedia('(pointer: coarse)').matches) {
    cursor.style.display = 'none';
    ring.style.display   = 'none';
    return;
  }

  let mx = 0, my = 0;
  let rx = 0, ry = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top  = my + 'px';
  });

  function animateRing() {
    rx = lerp(rx, mx, 0.16);
    ry = lerp(ry, my, 0.16);
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  const hoverEls = 'a, button, input, [role="button"], .anim-card, .collection-card, .pill, .bz-preset-btn, .cmd-item';
  document.addEventListener('mouseover', e => {
    if (e.target.closest(hoverEls)) {
      cursor.classList.add('is-hover');
      ring.classList.add('is-hover');
    }
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest(hoverEls)) {
      cursor.classList.remove('is-hover');
      ring.classList.remove('is-hover');
    }
  });

  document.addEventListener('mousedown', () => cursor.classList.add('is-click'));
  document.addEventListener('mouseup',   () => cursor.classList.remove('is-click'));
  document.addEventListener('mouseleave', () => { cursor.style.opacity='0'; ring.style.opacity='0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity=''; ring.style.opacity=''; });
})();

/* -------------------------------------------------------------------
   MODULE: HERO PARTICLE CANVAS
   ------------------------------------------------------------------- */
const ParticleModule = (() => {
  const canvas = $('#heroCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, particles = [], mouse = { x: -999, y: -999 };

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function createParticle() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6,
      alpha: Math.random() * 0.5 + 0.15,
      color: ['rgba(124,108,248,', 'rgba(44,206,181,', 'rgba(255,107,107,'][Math.random() * 3 | 0]
    };
  }

  function init() {
    resize();
    particles = Array.from({ length: 110 }, createParticle);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    particles.forEach(p => {
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0 && dist < 160) {
        p.vx += (dx / dist) * 0.025;
        p.vy += (dy / dist) * 0.025;
      }

      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (speed > 0.9) { p.vx *= 0.9 / speed; p.vy *= 0.9 / speed; }

      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color + p.alpha + ')';
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 85) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(124,108,248,${0.07 * (1 - d / 85)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  document.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  window.addEventListener('resize', init);

  init();
  draw();
})();

/* -------------------------------------------------------------------
   MODULE: NAV SCROLL BEHAVIOR
   ------------------------------------------------------------------- */
const NavModule = (() => {
  const nav = $('#mainNav');
  if (!nav) return;

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 50);
  }, { passive: true });
})();

/* -------------------------------------------------------------------
   MODULE: HERO SEARCH ANIMATED PLACEHOLDER
   ------------------------------------------------------------------- */
const HeroSearchModule = (() => {
  const input = $('#heroSearch');
  if (!input) return;

  const terms = ['"fade in"', '"bounce"', '"3D cube"', '"glitch"', '"liquid"', '"matrix rain"', '"blob morph"', '"shimmer"'];
  let idx = 0, charIdx = 0, deleting = false, timeout;

  input.addEventListener('input', () => {
    const filterInput = $('#filterSearch');
    if (filterInput) {
      filterInput.value = input.value;
      filterInput.dispatchEvent(new Event('input'));
    }
  });

  input.addEventListener('focus', () => { clearTimeout(timeout); input.placeholder = 'Search animations...'; });
  input.addEventListener('blur', () => { if (!input.value) startTyping(); });

  function startTyping() {
    const term = terms[idx];
    if (deleting) {
      if (charIdx > 0) {
        charIdx--;
        input.placeholder = `Search ${term.slice(0, charIdx)}...`;
        timeout = setTimeout(startTyping, 50);
      } else {
        deleting = false;
        idx = (idx + 1) % terms.length;
        timeout = setTimeout(startTyping, 350);
      }
    } else {
      if (charIdx < term.length) {
        charIdx++;
        input.placeholder = `Search ${term.slice(0, charIdx)}...`;
        timeout = setTimeout(startTyping, 90);
      } else {
        timeout = setTimeout(() => { deleting = true; startTyping(); }, 1800);
      }
    }
  }

  startTyping();

  const browseBtn = $('#heroBrowseBtn');
  if (browseBtn) {
    browseBtn.addEventListener('click', () => {
      document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
})();

/* -------------------------------------------------------------------
   MODULE: FILTER & SEARCH
   ------------------------------------------------------------------- */
const FilterModule = (() => {
  const filterInput = $('#filterSearch');
  const heroInput   = $('#heroSearch');
  const pillBtns    = $$('.filter-pills .pill');
  const emptyState  = $('#emptyState');
  const allCards    = $$('article.anim-card');
  const volumeLabels = $$('.volume-label');

  let activeFilter = 'all';
  let searchQuery  = '';

  const difficultyFilters = new Set(['all', 'dasar', 'menengah', 'lanjutan']);

  function applyFilters() {
    let visible = 0;

    allCards.forEach(card => {
      const cat  = card.dataset.category || '';
      const name = (card.dataset.name || '').toLowerCase();
      const tags = (card.dataset.tags || '').toLowerCase();
      const combined = name + ' ' + tags + ' ' + cat;
      const favId = card.querySelector('[data-fav]')?.dataset.fav;

      let matchFilter;
      if (activeFilter === 'all') {
        matchFilter = true;
      } else if (activeFilter === 'favs') {
        matchFilter = FavModule.isFav(favId);
      } else if (difficultyFilters.has(activeFilter)) {
        matchFilter = cat === activeFilter;
      } else {
        matchFilter = tags.split(' ').includes(activeFilter);
      }

      const matchSearch = !searchQuery || combined.includes(searchQuery.toLowerCase());
      const show = matchFilter && matchSearch;
      card.hidden = !show;
      if (show) visible++;
    });

    volumeLabels.forEach(label => {
      const sibling = label.nextElementSibling;
      if (!sibling) return;
      const hasVisible = $$('article.anim-card:not([hidden])', sibling).length > 0;
      label.hidden = !hasVisible;
    });

    if (emptyState) emptyState.hidden = visible > 0;
  }

  pillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      pillBtns.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeFilter = btn.dataset.filter;
      applyFilters();
    });
  });

  if (filterInput) {
    filterInput.addEventListener('input', e => {
      searchQuery = e.target.value;
      if (heroInput && heroInput !== document.activeElement) heroInput.value = searchQuery;
      applyFilters();
    });
  }

  if (heroInput) {
    heroInput.addEventListener('input', e => {
      searchQuery = e.target.value;
      if (filterInput) filterInput.value = searchQuery;
      applyFilters();
    });
  }

  $$('[data-filter-link]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const f = link.dataset.filterLink;
      const btn = $(`.pill[data-filter="${f}"]`);
      if (btn) btn.click();
      document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  $('#navFavsLink')?.addEventListener('click', e => {
    e.preventDefault();
    const favPill = $('.pill[data-filter="favs"]');
    if (favPill) favPill.click();
    document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth' });
  });

  applyFilters();

  return {
    applyFilters,
    setFilter(f) {
      activeFilter = f;
      applyFilters();
    }
  };
})();

/* -------------------------------------------------------------------
   MODULE: COLLECTIONS
   ------------------------------------------------------------------- */
const CollectionsModule = (() => {
  const cards = $$('.collection-card');
  const animCards = $$('article.anim-card');

  cards.forEach(card => {
    const collection = card.dataset.collection;
    const countEl = card.querySelector('.collection-count');
    if (!countEl || !collection) return;

    const count = collection === 'all'
      ? animCards.length
      : animCards.filter(anim => {
          const tags = (anim.dataset.tags || '').split(/\s+/).filter(Boolean);
          return anim.dataset.category === collection || tags.includes(collection);
        }).length;

    countEl.textContent = `${count} animation${count === 1 ? '' : 's'}`;
  });

  cards.forEach(card => {
    card.addEventListener('click', () => {
      cards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      const col = card.dataset.collection;
      const targetPill = $(`.pill[data-filter="${col}"]`);
      if (targetPill) {
        targetPill.click();
      } else {
        $$('.filter-pills .pill').forEach(p => p.classList.remove('is-active'));
        $('.pill[data-filter="all"]')?.classList.add('is-active');
        FilterModule.setFilter(col);
      }

      setTimeout(() => {
        document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    });
  });
})();


/* -------------------------------------------------------------------
   MODULE: CARD TILT (3D mouse tracking)
   ------------------------------------------------------------------- */
const TiltModule = (() => {
  $$('.anim-card').forEach(card => {
    let frame;
    card.addEventListener('mousemove', e => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -7;
        const ry = ((x / rect.width) - 0.5) * 7;
        card.style.transform = `translateY(0) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.008)`;
      });
    });

    card.addEventListener('mouseleave', () => {
      cancelAnimationFrame(frame);
      card.style.transform = '';
      card.style.transitionDelay = '0ms';
    });
  });
})();

/* -------------------------------------------------------------------
   MODULE: COPY MANAGER + TOAST
   ------------------------------------------------------------------- */
const CopyModule = (() => {
  const container = $('#toastContainer');

  function showToast(msg, icon = '✓') {
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span> ${msg}`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('leaving');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 2200);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      return true;
    } catch { return false; }
  }

  document.addEventListener('click', async e => {
    const btn = e.target.closest('.code-copy-btn');
    if (!btn) return;
    const codeId = btn.dataset.copy;
    const codeEl = codeId ? $('#' + codeId) : btn.closest('.code-header')?.nextElementSibling?.querySelector('code');
    if (!codeEl) return;

    const ok = await copyText(codeEl.textContent);
    if (ok) {
      const orig = btn.textContent;
      btn.textContent = '✓ Copied!';
      btn.classList.add('copied');
      showToast('Code copied to clipboard!');
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove('copied');
      }, 2000);
    }
  });

  return { showToast, copyText };
})();

/* -------------------------------------------------------------------
   MODULE: ANIMATION REPLAY
   ------------------------------------------------------------------- */
const ReplayModule = (() => {
  function restartAnim(container) {
    if (!container) return;
    const nodes = [container, ...$$('*', container)];

    // Phase 1: strip every animation class / inline animation,
    //          force a reflow on EACH element so the browser registers
    //          the "no animation" state before we re-add the trigger.
    nodes.forEach(el => {
      const animCls = [...el.classList].find(c => c.startsWith('anim-'));
      if (animCls) {
        el.classList.remove(animCls);
        // Reflow on this specific element — critical for reset
        void el.offsetWidth;
        el.classList.add(animCls);
        return;
      }

      const cs = getComputedStyle(el);
      if (cs.animationName && cs.animationName !== 'none') {
        el.style.animationName = 'none';
        void el.offsetWidth;        // flush
        el.style.animationName = '';
      }
    });

    container.dispatchEvent(new CustomEvent('animationrestarted'));
  }

  $$('[data-replay]').forEach(btn => {
    btn.addEventListener('click', () => {
      const demoId = btn.dataset.replay;
      const demo = document.getElementById(demoId);
      if (!demo) return;
      if (demo.dataset.special === 'typewriter') TypewriterModule.run(demo);
      else restartAnim(demo);
    });
  });

  return { restartAnim };
})();

/* -------------------------------------------------------------------
   MODULE: CODE PANEL TOGGLE
   ------------------------------------------------------------------- */
const CodeToggleModule = (() => {
  $$('[data-toggle-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      const panelId = btn.dataset.toggleCode;
      const panel = document.getElementById(panelId);
      if (!panel) return;

      const isOpen = panel.classList.toggle('open');
      btn.textContent = isOpen ? '⟨⟩ Hide' : '⟨⟩ Code';

      const timelineId = panelId.replace('code-panel-', 'timeline-');
      const timeline = document.getElementById(timelineId);
      if (timeline) timeline.classList.toggle('visible', isOpen);
    });
  });
})();

/* -------------------------------------------------------------------
   MODULE: INTERACTIVE DRAGGABLE TIMELINE SCRUBBER
   ------------------------------------------------------------------- */
const TimelineModule = (() => {
  const timelines = $$('.timeline-wrap');

  timelines.forEach(tl => {
    const id = tl.id.replace('timeline-', '');
    const fill    = $(`#tl-fill-${id}`);
    const scrub   = $(`#tl-scrub-${id}`);
    const stops   = $$('.timeline-stop', tl);
    const preview = $(`#demo-${id}`);
    const track   = tl.querySelector('.timeline-track');

    if (!fill || !scrub || !preview || !track) return;

    let animDuration = 1000;
    let isInfinite = false;
    let startTime = null;
    let frame;
    let isDragging = false;

    function getAnimInfo() {
      const candidates = [preview, ...preview.querySelectorAll('*')];
      const el = candidates.find(node => {
        const cs = getComputedStyle(node);
        return cs.animationName && cs.animationName !== 'none';
      });
      if (!el) {
        animDuration = 1000;
        isInfinite = false;
        return;
      }

      const cs = getComputedStyle(el);
      animDuration = cssTimeToMs(cs.animationDuration, 1000);
      isInfinite = cs.animationIterationCount.split(',')[0].trim() === 'infinite';
    }

    function animate(ts) {
      if (isDragging) return;
      if (!startTime) startTime = ts;
      const elapsed = ts - startTime;
      const total = animDuration;
      const pct = isInfinite
        ? ((elapsed % total) / total) * 100
        : Math.min((elapsed / total) * 100, 100);

      fill.style.width = pct + '%';
      scrub.style.left = pct + '%';

      stops.forEach(stop => {
        const stopPct = parseFloat(stop.dataset.pct);
        const diff = Math.abs(pct - stopPct);
        stop.classList.toggle('active', diff < 8);
      });

      if (isInfinite || elapsed < total + 100) {
        frame = requestAnimationFrame(animate);
      } else {
        fill.style.width = '100%';
        scrub.style.left = '100%';
      }
    }

    function startTimeline() {
      if (isDragging) return;
      cancelAnimationFrame(frame);
      startTime = null;
      getAnimInfo();
      frame = requestAnimationFrame(animate);
    }

    function handleScrub(e) {
      const rect = track.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const pct = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
      
      fill.style.width = pct + '%';
      scrub.style.left = pct + '%';

      stops.forEach(stop => {
        const stopPct = parseFloat(stop.dataset.pct);
        stop.classList.toggle('active', Math.abs(pct - stopPct) < 8);
      });
    }

    track.addEventListener('mousedown', e => {
      isDragging = true;
      track.classList.add('is-dragging');
      cancelAnimationFrame(frame);
      handleScrub(e);

      function onMove(me) { handleScrub(me); }
      function onUp() {
        isDragging = false;
        track.classList.remove('is-dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        startTimeline();
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) startTimeline();
      else cancelAnimationFrame(frame);
    }, { threshold: 0.2 });
    obs.observe(tl);

    preview.addEventListener('animationrestarted', startTimeline);

    stops.forEach(stop => {
      stop.addEventListener('click', () => {
        const pct = parseFloat(stop.dataset.pct);
        fill.style.width = pct + '%';
        scrub.style.left = pct + '%';
      });
    });
  });
})();

/* -------------------------------------------------------------------
   MODULE: FAVORITES
   ------------------------------------------------------------------- */
const FavModule = (() => {
  let favs = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem('theolibrary_favs') || '[]');
    if (Array.isArray(saved)) favs = new Set(saved.map(String));
  } catch {
    favs = new Set();
  }

  function updateCounters() {
    const count = favs.size;
    const badge = $('#favCountBadge');
    const navBadge = $('#navFavCount');
    if (badge) badge.textContent = count;
    if (navBadge) navBadge.textContent = count;
  }

  function save() {
    try {
      localStorage.setItem('theolibrary_favs', JSON.stringify([...favs]));
    } catch {
      // Storage can be unavailable in private/sandboxed contexts.
    }
    updateCounters();
  }

  $$('.card-fav').forEach(btn => {
    const id = btn.dataset.fav;
    if (favs.has(id)) {
      btn.classList.add('active');
      btn.textContent = '♥';
      btn.setAttribute('aria-pressed', 'true');
    }

    btn.addEventListener('click', () => {
      if (favs.has(id)) {
        favs.delete(id);
        btn.classList.remove('active');
        btn.textContent = '♡';
        btn.setAttribute('aria-pressed', 'false');
      } else {
        favs.add(id);
        btn.classList.add('active');
        btn.textContent = '♥';
        btn.setAttribute('aria-pressed', 'true');
        btn.animate([
          { transform: 'scale(0.6)' },
          { transform: 'scale(1.4)' },
          { transform: 'scale(1)' }
        ], { duration: 280, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
      }
      save();
      FilterModule.applyFilters();
    });
  });

  updateCounters();

  return {
    isFav(id) { return favs.has(id); }
  };
})();

/* -------------------------------------------------------------------
   MODULE: MOTION DETAILS DRAWER
   ------------------------------------------------------------------- */
const DetailsDrawerModule = (() => {
  const overlay = $('#drawerOverlay');
  const drawer  = $('#detailsDrawer');
  const closeBtn = $('#drawerClose');

  const metaDict = {
    '1': { title: 'Fade In', number: 'No. 01', category: 'Basic', desc: 'Elements smoothly transition from fully transparent to completely visible.', props: 'opacity', gpu: '⚡ 60 FPS (Hardware Accelerated)', useCases: ['Modals & Dialogs', 'Toast Notifications', 'Page Loading Transitions'], tailwind: 'animate-fade-in' },
    '2': { title: 'Slide In', number: 'No. 02', category: 'Basic', desc: 'Elements glide into the viewport from an off-screen offset.', props: 'transform (translateX)', gpu: '⚡ 60 FPS (Composited)', useCases: ['Sidebar Navigation', 'Mobile Drawers', 'Dropdown Menus'], tailwind: 'animate-slide-in' },
    '3': { title: 'Zoom In', number: 'No. 03', category: 'Basic', desc: 'Elements scale up smoothly from zero size to full dimension.', props: 'transform (scale)', gpu: '⚡ 60 FPS (Hardware Accelerated)', useCases: ['Modal Popups', 'Tooltip Reveals', 'Icon Animations'], tailwind: 'animate-zoom-in' },
    '4': { title: 'Infinite Spin', number: 'No. 04', category: 'Basic', desc: '360 degree endless rotation loop commonly used for spinners.', props: 'transform (rotate)', gpu: '⚡ 60 FPS (Composited)', useCases: ['Loading Spinners', 'Syncing Indicators', 'Refresh Buttons'], tailwind: 'animate-spin' },
    '5': { title: 'Bounce', number: 'No. 05', category: 'Basic', desc: 'Vertical springing pulse mimicking natural surface impact.', props: 'transform (translateY)', gpu: '⚡ 60 FPS (Composited)', useCases: ['Call-to-Action Indicators', 'Scroll Arrow Alerts', 'Badge Highlights'], tailwind: 'animate-bounce' },
    '6': { title: 'Color Cycle', number: 'No. 06', category: 'Basic', desc: 'Background color shifts seamlessly between vibrant spectrum points.', props: 'background-color', gpu: '🎨 Paint Layer Pass', useCases: ['Ambient Card Headers', 'Hero Badges', 'Feature Highlight Cards'], tailwind: 'animate-color-cycle' },
    '7': { title: 'Pulse', number: 'No. 07', category: 'Basic', desc: 'Heartbeat scaling paired with expanding outer light glow.', props: 'transform, box-shadow', gpu: '⚡ 60 FPS (Composited)', useCases: ['Live Indicators', 'Notification Markers', 'Active Status Pins'], tailwind: 'animate-pulse' },
    '8': { title: 'Shake', number: 'No. 08', category: 'Basic', desc: 'Rapid horizontal vibration signalling validation error.', props: 'transform (translateX)', gpu: '⚡ 60 FPS (Composited)', useCases: ['Form Validation Errors', 'Password Warning', 'Invalid Drop Triggers'], tailwind: 'animate-shake' },
    '9': { title: 'Underline Reveal', number: 'No. 09', category: 'Basic', desc: 'Pseudo-element border grows from left to right on link focus/hover.', props: 'width (transition)', gpu: '⚡ Smooth Transition', useCases: ['Navigation Links', 'Inline Article Links', 'Header Tabs'], tailwind: 'group-hover:w-full' },
    '10': { title: '3D Card Flip', number: 'No. 10', category: 'Mid', desc: 'Card rotates 180 degrees along the Y-axis revealing the reverse face.', props: 'transform (rotateY), perspective', gpu: '⚡ 3D Composited Layer', useCases: ['Flashcards', 'Pricing Plan Toggles', 'Product Showcase Cards'], tailwind: 'rotate-y-180' },
    '11': { title: 'Progress Bar Fill', number: 'No. 11', category: 'Mid', desc: 'Gradient bar expands linearly to represent completion percentage.', props: 'width', gpu: '⚡ Animated Width Pass', useCases: ['File Upload Progress', 'Step Indicators', 'Skill Metrics'], tailwind: 'animate-progress' },
    '12': { title: 'Skeleton Shimmer', number: 'No. 12', category: 'Mid', desc: 'Sweeping light sheen indicating incoming skeleton data content.', props: 'background-position', gpu: '⚡ GPU Shimmer Shader', useCases: ['Content Loading Placeholders', 'Card Skeletons', 'Feed Preloaders'], tailwind: 'animate-shimmer' },
    '13': { title: 'Ripple Click', number: 'No. 13', category: 'Mid', desc: 'Expanding water ripple ring radiating outwards from cursor click position.', props: 'transform (scale), opacity', gpu: '⚡ Hardware Accelerated Pulse', useCases: ['Material Buttons', 'Interactive Chips', 'Card Action Clicks'], tailwind: 'animate-ripple' },
    '14': { title: 'Typewriter', number: 'No. 14', category: 'Mid', desc: 'Characters appear sequentially accompanied by a blinking caret cursor.', props: 'text-content, opacity', gpu: '⚡ Smooth JS Stepper', useCases: ['Hero Headlines', 'Interactive Terminals', 'AI Response Streams'], tailwind: 'animate-typewriter' },
    '15': { title: 'Floating Bob', number: 'No. 15', category: 'Mid', desc: 'Gentle ambient vertical floating motion giving weightless illusion.', props: 'transform (translateY)', gpu: '⚡ 60 FPS (Hardware Layer)', useCases: ['Hero Illustrations', '3D Badges', 'Floating Avatars'], tailwind: 'animate-float' },
    '16': { title: 'Running Border', number: 'No. 16', category: 'Mid', desc: 'Conic gradient border angle rotates seamlessly around component bounding box.', props: '--angle (CSS @property)', gpu: '⚡ Modern Shader Pass', useCases: ['Pro Tier Cards', 'AI Feature Badges', 'Focused Inputs'], tailwind: 'animate-border-spin' },
    '17': { title: 'Elastic Button', number: 'No. 17', category: 'Mid', desc: 'Spring overshoot bounce effect creating tactile rubbery responsiveness.', props: 'transform (scale cubic-bezier)', gpu: '⚡ 60 FPS (Spring Curve)', useCases: ['Primary CTA Buttons', 'Like Heart Reactions', 'Cart Triggers'], tailwind: 'animate-elastic' },
    '18': { title: 'Badge Ping', number: 'No. 18', category: 'Mid', desc: 'Expanding radar ring dissipating outwards around a status badge.', props: 'transform (scale), opacity', gpu: '⚡ 60 FPS (Hardware Layer)', useCases: ['Unread Message Badges', 'Live Stream Status', 'Alert Markers'], tailwind: 'animate-ping' },
    '19': { title: 'Blob Morph', number: 'No. 19', category: 'Advanced', desc: 'Organic fluid shape shifting continuous border-radius curvature.', props: 'border-radius', gpu: '⚡ Hardware Accelerated Path', useCases: ['Hero Background Blobs', 'Creative Avatars', 'Modern Brand Visuals'], tailwind: 'animate-blob' },
    '20': { title: '3D Cube Spin', number: 'No. 20', category: 'Advanced', desc: 'Six distinct HTML faces arranged into a 3D isometric rotating cube.', props: 'transform (rotateX/Y), preserve-3d', gpu: '⚡ 3D Hardware Accelerated', useCases: ['Interactive Product Viewers', 'Hero Graphics', 'Creative Portfolios'], tailwind: 'preserve-3d animate-cube' },
    '21': { title: 'Glitch Text', number: 'No. 21', category: 'Advanced', desc: 'RGB channel split twitching rapidly via clip-path keyframe slices.', props: 'clip-path, transform', gpu: '⚡ GPU Clip Shader Pass', useCases: ['Cyberpunk Aesthetics', '404 Error Pages', 'Gaming Headers'], tailwind: 'animate-glitch' },
    '22': { title: 'Liquid Button', number: 'No. 22', category: 'Advanced', desc: 'Flowing gradient background coupled with liquid border deformation.', props: 'background-position, border-radius', gpu: '⚡ Smooth Blend Pass', useCases: ['High-Impact Landing CTAs', 'Gaming Buttons', 'Special Promos'], tailwind: 'animate-liquid' },
    '23': { title: 'SVG Path Draw', number: 'No. 23', category: 'Advanced', desc: 'SVG vector stroke unrolls as if drawn by hand in real time.', props: 'stroke-dashoffset', gpu: '⚡ Vector GPU Path Render', useCases: ['Checkmark Confirmations', 'Icon Animations', 'Illustration Tracing'], tailwind: 'animate-draw' },
    '24': { title: 'Neon Glow Pulse', number: 'No. 24', category: 'Advanced', desc: 'Multi-layered text shadow intensity pulsing like vintage neon tube lighting.', props: 'text-shadow', gpu: '⚡ Glow Shader Pass', useCases: ['Dark Mode Titles', 'Nightlife Branding', 'Arcade Themes'], tailwind: 'animate-neon' },
    '25': { title: '3D Mouse Tilt', number: 'No. 25', category: 'Advanced', desc: 'Card leans dynamically towards active cursor position with 3D depth.', props: 'transform (rotateX/Y)', gpu: '⚡ 60 FPS (JS Mouse Lerp)', useCases: ['Feature Cards', 'Interactive Banners', 'Showcase Items'], tailwind: 'tilt-3d' },
    '26': { title: 'Matrix Rain', number: 'No. 26', category: 'Advanced', desc: 'Falling digital Katakana green characters canvas matrix particle stream.', props: '2D Canvas Context', gpu: '⚡ HTML5 Canvas Shader', useCases: ['Developer Hero Section', 'Hacker Aesthetics', 'Loading Screens'], tailwind: 'canvas-matrix' },
    '27': { title: 'Floating Particles', number: 'No. 27', category: 'Advanced', desc: 'Ambient luminous dust particles drifting slowly upwards and fading out.', props: 'transform (translateY), opacity', gpu: '⚡ 60 FPS (Composited Dots)', useCases: ['Atmospheric Header Glow', 'Modal Backgrounds', 'Space Themes'], tailwind: 'animate-particles' }
  };

  $$('article.anim-card').forEach(card => {
    const actions = card.querySelector('.card-actions');
    if (!actions) return;

    const favBtn = actions.querySelector('.card-fav');
    const id = favBtn?.dataset.fav;
    if (!id) return;

    if (!actions.querySelector(`[data-info="${id}"]`)) {
      const infoBtn = document.createElement('button');
      infoBtn.className = 'card-btn card-btn-info';
      infoBtn.dataset.info = id;
      infoBtn.setAttribute('aria-label', 'View motion details');
      infoBtn.innerHTML = 'ℹ Specs';
      if (favBtn) actions.insertBefore(infoBtn, favBtn);
      else actions.appendChild(infoBtn);
    }
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-info]');
    if (!btn) return;
    const id = btn.dataset.info;
    const meta = metaDict[id];
    if (!meta) return;

    $('#drawerNumber').textContent = meta.number;
    $('#drawerTitle').textContent = meta.title;
    const badgeClass = meta.category === 'Basic' ? 'badge-basic' : meta.category === 'Mid' ? 'badge-mid' : 'badge-advanced';
    $('#drawerBadges').innerHTML = `<span class="badge ${badgeClass}">${meta.category}</span>`;
    $('#drawerDesc').textContent = meta.desc;
    $('#drawerGpuBadge').textContent = meta.gpu;
    $('#drawerProps').textContent = meta.props;
    $('#drawerTailwindCode').textContent = meta.tailwind;

    const useCasesUl = $('#drawerUseCases');
    if (useCasesUl) {
      useCasesUl.innerHTML = meta.useCases.map(uc => `<li>${uc}</li>`).join('');
    }

    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  });

  function close() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  if (closeBtn) closeBtn.addEventListener('click', close);
  overlay?.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay?.classList.contains('open')) close(); });

  $('#drawerCopyTailwind')?.addEventListener('click', async () => {
    const code = $('#drawerTailwindCode')?.textContent;
    if (code) {
      const ok = await CopyModule.copyText(code);
      if (ok) CopyModule.showToast('Tailwind class copied!');
    }
  });
})();

/* -------------------------------------------------------------------
   MODULE: CUBIC-BEZIER SANDBOX
   ------------------------------------------------------------------- */
const BezierModule = (() => {
  const canvas = $('#bezierCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const padding = 50;
  const graphSize = size - padding * 2;

  let p1 = { x: 0.25, y: 0.1 };
  let p2 = { x: 0.25, y: 1.0 };
  let activeHandle = null;

  function toCanvasCoords(p) {
    return {
      x: padding + p.x * graphSize,
      y: size - padding - p.y * graphSize
    };
  }

  function toNormalizedCoords(cx, cy) {
    return {
      x: clamp((cx - padding) / graphSize, 0, 1),
      y: clamp((size - padding - cy) / graphSize, -0.5, 1.5)
    };
  }

  function draw() {
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(140, 130, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const step = padding + (graphSize / 4) * i;
      ctx.beginPath(); ctx.moveTo(step, padding); ctx.lineTo(step, size - padding); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padding, step); ctx.lineTo(size - padding, step); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padding, size - padding);
    ctx.lineTo(size - padding, padding);
    ctx.stroke();
    ctx.setLineDash([]);

    const c1 = toCanvasCoords(p1);
    const c2 = toCanvasCoords(p2);
    const pStart = { x: padding, y: size - padding };
    const pEnd   = { x: size - padding, y: padding };

    ctx.strokeStyle = 'rgba(124, 108, 248, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pStart.x, pStart.y); ctx.lineTo(c1.x, c1.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pEnd.x, pEnd.y);     ctx.lineTo(c2.x, c2.y); ctx.stroke();

    ctx.strokeStyle = '#7C6CF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, pEnd.x, pEnd.y);
    ctx.stroke();

    ctx.fillStyle = '#FF6B6B';
    ctx.beginPath(); ctx.arc(c1.x, c1.y, 7, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#2CCEB5';
    ctx.beginPath(); ctx.arc(c2.x, c2.y, 7, 0, Math.PI * 2); ctx.fill();
  }

  function updateOutput() {
    const valStr = `cubic-bezier(${p1.x.toFixed(2)}, ${p1.y.toFixed(2)}, ${p2.x.toFixed(2)}, ${p2.y.toFixed(2)})`;
    const codeText = $('#bzCodeText');
    if (codeText) codeText.textContent = `transition-timing-function: ${valStr};`;

    const customBox = $('#bzCustomBox');
    if (customBox) customBox.style.transitionTimingFunction = valStr;
  }

  function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * (size / rect.width),
      y: (clientY - rect.top)  * (size / rect.height)
    };
  }

  canvas.addEventListener('mousedown', e => {
    const pos = getPointerPos(e);
    const c1 = toCanvasCoords(p1);
    const c2 = toCanvasCoords(p2);

    const d1 = Math.hypot(pos.x - c1.x, pos.y - c1.y);
    const d2 = Math.hypot(pos.x - c2.x, pos.y - c2.y);

    if (d1 < 16) activeHandle = 'p1';
    else if (d2 < 16) activeHandle = 'p2';
    else activeHandle = null;
  });

  window.addEventListener('mousemove', e => {
    if (!activeHandle) return;
    const pos = getPointerPos(e);
    const norm = toNormalizedCoords(pos.x, pos.y);
    if (activeHandle === 'p1') p1 = norm;
    else if (activeHandle === 'p2') p2 = norm;
    draw();
    updateOutput();
  });

  window.addEventListener('mouseup', () => { activeHandle = null; });

  canvas.addEventListener('touchstart', e => {
    const pos = getPointerPos(e);
    const c1 = toCanvasCoords(p1);
    const c2 = toCanvasCoords(p2);
    if (Math.hypot(pos.x - c1.x, pos.y - c1.y) < 22) activeHandle = 'p1';
    else if (Math.hypot(pos.x - c2.x, pos.y - c2.y) < 22) activeHandle = 'p2';
  }, { passive: true });

  window.addEventListener('touchmove', e => {
    if (!activeHandle) return;
    const pos = getPointerPos(e);
    const norm = toNormalizedCoords(pos.x, pos.y);
    if (activeHandle === 'p1') p1 = norm;
    else if (activeHandle === 'p2') p2 = norm;
    draw();
    updateOutput();
  }, { passive: true });

  window.addEventListener('touchend', () => { activeHandle = null; });

  $$('.bz-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.bz-preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const parts = btn.dataset.bz.split(',').map(Number);
      p1 = { x: parts[0], y: parts[1] };
      p2 = { x: parts[2], y: parts[3] };
      draw();
      updateOutput();
    });
  });

  $('#bzPlayBtn')?.addEventListener('click', () => {
    const customBox = $('#bzCustomBox');
    const linearBox = $('#bzLinearBox');
    if (!customBox || !linearBox) return;

    customBox.style.transition = 'none';
    linearBox.style.transition = 'none';
    customBox.style.transform  = 'translateX(0)';
    linearBox.style.transform  = 'translateX(0)';

    void customBox.offsetWidth;

    const valStr = `cubic-bezier(${p1.x.toFixed(2)}, ${p1.y.toFixed(2)}, ${p2.x.toFixed(2)}, ${p2.y.toFixed(2)})`;
    const targetW = ($('.bezier-demo-box-area').offsetWidth || 300) - 70;

    customBox.style.transition = `transform 1.2s ${valStr}`;
    linearBox.style.transition = 'transform 1.2s linear';
    customBox.style.transform  = `translateX(${targetW}px)`;
    linearBox.style.transform  = `translateX(${targetW}px)`;
  });

  $('#bzCopyBtn')?.addEventListener('click', async () => {
    const code = $('#bzCodeText')?.textContent;
    if (code) {
      const ok = await CopyModule.copyText(code);
      if (ok) CopyModule.showToast('Cubic-bezier code copied!');
    }
  });

  draw();
  updateOutput();
})();

/* -------------------------------------------------------------------
   MODULE: COMMAND PALETTE (⌘K)
   ------------------------------------------------------------------- */
const CommandPaletteModule = (() => {
  const overlay = $('#cmdOverlay');
  const input   = $('#cmdInput');
  const results = $('#cmdResults');
  const triggerBtn = $('#navCmdBtn');

  if (!overlay || !input || !results) return;

  let selectedIdx = 0;
  let items = [];

  function buildItems() {
    items = [];
    $$('article.anim-card').forEach(card => {
      const id = card.querySelector('[data-playground]')?.dataset.playground;
      const title = card.querySelector('.card-title')?.textContent || '';
      const cat = card.dataset.category || 'Animation';
      if (id && title) {
        items.push({ type: 'anim', id, title, category: cat, el: card });
      }
    });

    items.push({ type: 'nav', title: 'Open Curve Sandbox', targetId: 'bezierSandbox', category: 'Tool' });
    items.push({ type: 'nav', title: 'Open Playground', action: () => PlaygroundModule.open('1'), category: 'Tool' });
    items.push({ type: 'nav', title: 'View Basic Animations', filter: 'dasar', category: 'Collection' });
    items.push({ type: 'nav', title: 'View Intermediate Animations', filter: 'menengah', category: 'Collection' });
    items.push({ type: 'nav', title: 'View Advanced Animations', filter: 'lanjutan', category: 'Collection' });
  }

  function render(query = '') {
    const q = query.toLowerCase().trim();
    const filtered = items.filter(it => it.title.toLowerCase().includes(q) || it.category.toLowerCase().includes(q));

    if (filtered.length === 0) {
      results.innerHTML = `<div style="padding:1.5rem;text-align:center;color:var(--text-3);font-size:0.85rem">No results found for "${escapeHTML(query)}"</div>`;
      return;
    }

    selectedIdx = clamp(selectedIdx, 0, filtered.length - 1);

    results.innerHTML = filtered.map((it, idx) => `
      <div class="cmd-item ${idx === selectedIdx ? 'active' : ''}" data-cmd-idx="${idx}">
        <div class="cmd-item-left">
          <div class="cmd-item-icon">${it.type === 'anim' ? '✦' : '⚙'}</div>
          <span class="cmd-item-title">${it.title}</span>
        </div>
        <span class="cmd-item-category">${it.category}</span>
      </div>
    `).join('');

    $$('.cmd-item', results).forEach(el => {
      el.addEventListener('click', () => {
        const idx = +el.dataset.cmdIdx;
        executeItem(filtered[idx]);
      });
    });
  }

  function executeItem(item) {
    if (!item) return;
    close();
    if (item.type === 'anim' && item.el) {
      item.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      item.el.animate([
        { boxShadow: '0 0 0 0 rgba(124,108,248,0.8)' },
        { boxShadow: '0 0 0 12px rgba(124,108,248,0)' }
      ], { duration: 800 });
    } else if (item.filter) {
      const pill = $(`.pill[data-filter="${item.filter}"]`);
      if (pill) pill.click();
      document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth' });
    } else if (item.targetId) {
      document.getElementById(item.targetId)?.scrollIntoView({ behavior: 'smooth' });
    } else if (item.action) {
      item.action();
    }
  }

  function open() {
    buildItems();
    selectedIdx = 0;
    render();
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    input.value = '';
    setTimeout(() => input.focus(), 50);
  }

  function close() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  triggerBtn?.addEventListener('click', open);

  input.addEventListener('input', e => {
    selectedIdx = 0;
    render(e.target.value);
  });

  input.addEventListener('keydown', e => {
    const q = input.value.toLowerCase().trim();
    const filtered = items.filter(it => it.title.toLowerCase().includes(q) || it.category.toLowerCase().includes(q));

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % Math.max(1, filtered.length);
      render(input.value);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + filtered.length) % Math.max(1, filtered.length);
      render(input.value);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIdx]) executeItem(filtered[selectedIdx]);
    } else if (e.key === 'Escape') {
      close();
    }
  });

  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      if (overlay.classList.contains('open')) close();
      else open();
    }
  });
})();

/* -------------------------------------------------------------------
   MODULE: TYPEWRITER
   ------------------------------------------------------------------- */
const TypewriterModule = {
  run(demo) {
    const p = demo.querySelector('[data-text]');
    if (!p) return;
    const span = p.querySelector('.tw-text');
    if (!span) return;
    const text = p.dataset.text || '';
    clearInterval(demo._tw);
    span.textContent = '';
    let i = 0;
    demo._tw = setInterval(() => {
      span.textContent += text[i++];
      if (i >= text.length) clearInterval(demo._tw);
    }, 75);
  }
};

/* -------------------------------------------------------------------
   MODULE: INTERSECTION OBSERVER (Trigger animations on scroll/viewport enter)
   ------------------------------------------------------------------- */
const IntersectionModule = (() => {
  const cards = $$('.anim-card');

  // Strip only specific one-shot entrance animation classes at init so they start hidden/invisible.
  // We avoid stripping loop/loading states like anim-shimmer, anim-progress, anim-float, etc.
  cards.forEach(card => {
    const demo = card.querySelector('.card-preview');
    if (!demo) return;
    $$('*', demo).forEach(el => {
      const animCls = [...el.classList].find(c => 
        c === 'anim-fade-in' || c === 'anim-slide-in' || c === 'anim-zoom-in'
      );
      if (animCls) {
        el.dataset.pendingAnim = animCls;
        el.classList.remove(animCls);
        el.style.opacity = '0';
      }
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const card = entry.target;
        const siblings = [...card.parentElement.children];
        const idx = siblings.indexOf(card);
        card.style.transitionDelay = (idx % 3) * 70 + 'ms';
        card.classList.add('revealed');

        const demo = card.querySelector('.card-preview');
        if (demo) {
          if (demo.dataset.special === 'typewriter') {
            TypewriterModule.run(demo);
          } else {
            // Re-attach pending animation classes so animations fire
            // now that the element is in view
            $$('*', demo).forEach(el => {
              if (el.dataset.pendingAnim) {
                el.style.opacity = '';
                el.classList.add(el.dataset.pendingAnim);
                delete el.dataset.pendingAnim;
              }
            });
            // Also handle any elements without pending classes
            ReplayModule.restartAnim(demo);
          }
        }
        observer.unobserve(card);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  cards.forEach(card => observer.observe(card));

  // Replay on hover
  cards.forEach(card => {
    card.addEventListener('mouseenter', () => {
      const demo = card.querySelector('.card-preview');
      if (demo) {
        if (demo.dataset.special === 'typewriter') TypewriterModule.run(demo);
        else ReplayModule.restartAnim(demo);
      }
    });
  });
})();

/* -------------------------------------------------------------------
   MODULE: RIPPLE EFFECT
   ------------------------------------------------------------------- */
const RippleModule = (() => {
  const btn = $('#rippleBtn');
  if (!btn) return;

  btn.addEventListener('click', e => {
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const span = document.createElement('span');
    span.className = 'ripple-span';
    span.style.width  = size + 'px';
    span.style.height = size + 'px';
    span.style.left   = (e.clientX - rect.left - size / 2) + 'px';
    span.style.top    = (e.clientY - rect.top  - size / 2) + 'px';
    btn.appendChild(span);
    span.addEventListener('animationend', () => span.remove(), { once: true });
  });
})();

/* -------------------------------------------------------------------
   MODULE: MATRIX RAIN CANVAS
   ------------------------------------------------------------------- */
const MatrixModule = (() => {
  const canvas = $('#matrixCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const fontSize = 14;
  const cols = Math.floor(w / fontSize);
  const chars = 'アイウエオカキ01ABCDEFXYZ';
  const drops = new Array(cols).fill(1);

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  function draw() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2CCEB5';
    ctx.font = fontSize + 'px monospace';

    drops.forEach((y, i) => {
      const ch = chars[Math.random() * chars.length | 0];
      ctx.fillText(ch, i * fontSize, y * fontSize);
      if (y * fontSize > h && Math.random() > 0.975) drops[i] = 0;
      else drops[i] = y + 1;
    });
  }

  setInterval(draw, 55);
})();

/* -------------------------------------------------------------------
   MODULE: INTERACTIVE PLAYGROUND OVERLAY
   ------------------------------------------------------------------- */
const PlaygroundModule = (() => {
  const overlay   = $('#playgroundOverlay');
  const closeBtn  = $('#pgClose');
  const pgName    = $('#pgAnimName');
  const iframe    = $('#playgroundIframe');
  const runBtn    = $('#pgRun');
  const resetBtn  = $('#pgReset');
  const copyAllBtn = $('#pgCopy');
  const tabs      = $$('.pg-tab');
  const panels    = $$('.pg-editor-panel');

  let monacoLoaded = false;
  let editors = { html: null, css: null, js: null };
  let fallbackEditors = { html: null, css: null, js: null };
  let defaultCode = { html: '', css: '', js: '' };
  let currentCode = { html: '', css: '', js: '' };

  const presets = {};

  $$('article.anim-card').forEach(card => {
    const btn = card.querySelector('[data-playground]');
    if (!btn) return;
    const id = btn.dataset.playground;
    const cssEl = card.querySelector(`#code-${id}`);
    const title = card.querySelector('.card-title')?.textContent || `Animation #${id}`;
    const codeText = cssEl ? cssEl.textContent.trim() : '';

    let cssPart = codeText;
    let jsPart = '';

    const jsIndex = codeText.indexOf('/* JS');
    const jsIndex2 = codeText.indexOf('// JS');
    const splitIndex = jsIndex !== -1 ? jsIndex : jsIndex2;

    if (splitIndex !== -1) {
      cssPart = codeText.slice(0, splitIndex).trim();
      jsPart  = codeText.slice(splitIndex).trim().replace(/^\/\*\s*JS[^*]*\*\//i, '').replace(/^\/\/\s*JS.*/i, '').trim();
    }

    const previewEl = document.getElementById(`demo-${id}`);
    let htmlPart = '<div class="demo-box"></div>';
    if (previewEl) {
      const clone = previewEl.cloneNode(true);
      clone.removeAttribute('id');
      clone.removeAttribute('style');
      clone.removeAttribute('data-special');
      
      // If IntersectionModule stripped the entrance animations,
      // restore them on the clone so the playground preset has them.
      clone.querySelectorAll('*').forEach(c => {
        if (c.dataset.pendingAnim) {
          c.style.removeProperty('opacity');
          c.classList.add(c.dataset.pendingAnim);
          c.removeAttribute('data-pending-anim');
        }
      });
      if (clone.dataset.pendingAnim) {
        clone.classList.add(clone.dataset.pendingAnim);
        clone.removeAttribute('data-pending-anim');
      }
      
      htmlPart = clone.innerHTML.trim();
    }

    const cssTemplate = `:root {
  --violet: #7C6CF8;
  --coral:  #FF6B6B;
  --teal:   #2CCEB5;
}

body {
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #06060F;
  color: #DDDAF0;
  font-family: Inter, sans-serif;
  overflow: hidden;
}

.demo-box {
  width: 80px;
  height: 80px;
  border-radius: 12px;
  background: var(--violet);
}

${cssPart}`;

    const jsTemplate = jsPart ? `// JavaScript interaction logic
${jsPart}` : `// Click element to replay animation
const el = document.querySelector('.demo-box') || document.querySelector('[class*="anim-"]') || document.querySelector('div');
if (el) {
  el.addEventListener('click', () => {
    const cls = [...el.classList].find(c => c.startsWith('anim-'));
    if (cls) {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    }
  });
}`;

    presets[id] = { title, html: htmlPart, css: cssTemplate, js: jsTemplate };
  });

  function initFallbackEditors(code) {
    ['html', 'css', 'js'].forEach(lang => {
      const container = $(`#monaco${lang.charAt(0).toUpperCase() + lang.slice(1)}`);
      if (!container) return;

      container.replaceChildren();
      const ta = document.createElement('textarea');
      ta.className = 'fallback-textarea';
      ta.spellcheck = false;
      ta.value = code[lang] || '';
      ta.style.cssText = [
        'width:100%', 'height:100%', 'background:#06060F', 'color:#DDDAF0',
        'border:none', 'padding:10px 16px', 'font-family:Consolas,"Courier New",monospace',
        'font-size:13px', 'line-height:20px', 'letter-spacing:0',
        'resize:none', 'outline:none', 'tab-size:2'
      ].join(';');
      container.appendChild(ta);

      fallbackEditors[lang] = ta;
      ta.addEventListener('input', () => { currentCode[lang] = ta.value; });
    });
  }

  function loadMonaco() {
    return new Promise((resolve) => {
      if (monacoLoaded) { resolve(true); return; }

      const script = document.createElement('script');
      script.src = `${window.MONACO_REQUIRE_URL}/loader.js`;
      script.onerror = () => { resolve(false); };
      script.onload = () => {
        window.require.config({ paths: { vs: window.MONACO_REQUIRE_URL } });
        window.require(['vs/editor/editor.main'], () => {
          monacoLoaded = true;
          monaco.editor.defineTheme('theolibrary', {
            base: 'vs-dark',
            inherit: true,
            rules: [
              { token: 'keyword', foreground: '7C6CF8', fontStyle: 'bold' },
              { token: 'string', foreground: '2CCEB5' },
              { token: 'comment', foreground: '5A5870' },
              { token: 'number', foreground: 'F5A623' },
            ],
            colors: {
              'editor.background': '#06060F',
              'editor.foreground': '#DDDAF0',
              'editor.lineHighlightBackground': '#12121F',
              'editorLineNumber.foreground': '#3A3A5C',
              'editorCursor.foreground': '#7C6CF8',
              'editor.selectionBackground': '#7C6CF840'
            }
          });
          monaco.editor.setTheme('theolibrary');
          resolve(true);
        }, () => resolve(false));
      };
      document.head.appendChild(script);
    });
  }

  function createEditors(code) {
    const opts = {
      theme: 'theolibrary',
      minimap: { enabled: false },
      fontSize: 13,
      lineHeight: 20,
      // Use 'monospace' as primary — avoids cursor desync caused by
      // custom web fonts (JetBrains Mono) loading asynchronously.
      // Monaco measures char widths at init time; if the font hasn't
      // painted yet the cursor drifts. 'monospace' always resolves
      // to a pre-loaded system font so measurements are immediate.
      fontFamily: 'Consolas, "Courier New", monospace',
      fontLigatures: false,   // ligatures shift glyph widths -> cursor drift
      automaticLayout: true,
      wordWrap: 'on',
      padding: { top: 10, bottom: 10 },
      renderWhitespace: 'none',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
    };

    editors.html = monaco.editor.create($('#monacoHtml'), { ...opts, language: 'html', value: code.html });
    editors.css  = monaco.editor.create($('#monacoCss'),  { ...opts, language: 'css',  value: code.css });
    editors.js   = monaco.editor.create($('#monacoJs'),   { ...opts, language: 'javascript', value: code.js });

    ['html', 'css', 'js'].forEach(lang => {
      editors[lang].onDidChangeModelContent(() => {
        currentCode[lang] = editors[lang].getValue();
      });
    });

    // Re-measure fonts after a short delay so any loaded web font
    // doesn't cause cursor drift when it replaces the fallback.
    setTimeout(() => {
      monaco.editor.remeasureFonts();
      Object.values(editors).forEach(ed => ed && ed.layout());
    }, 300);
  }

  function updateEditors(code) {
    if (editors.html) {
      editors.html.setValue(code.html);
      editors.css.setValue(code.css);
      editors.js.setValue(code.js);
      // Re-measure on each open in case font changed between opens
      setTimeout(() => {
        monaco.editor.remeasureFonts();
        Object.values(editors).forEach(ed => ed && ed.layout());
      }, 150);
    } else {
      ['html', 'css', 'js'].forEach(lang => {
        if (fallbackEditors[lang]) fallbackEditors[lang].value = code[lang];
      });
    }
  }

  function setSliderValue(id, val) {
    const input = $(`#${id}`);
    const valEl = $(`#${id}Val`);
    if (input) input.value = val;
    if (valEl) {
      const unit = id.includes('Duration') || id.includes('Delay') ? 's' : '';
      valEl.textContent = parseFloat(val).toFixed(1) + unit;
    }
  }

  function resetSliders() {
    setSliderValue('pgDuration', '1.0');
    setSliderValue('pgDelay', '0.0');
    setSliderValue('pgScale', '1.0');
    setSliderValue('pgOpacity', '1.0');
  }

  function getCurrentCode() {
    return {
      html: editors.html ? editors.html.getValue() : (fallbackEditors.html?.value ?? currentCode.html),
      css:  editors.css  ? editors.css.getValue()  : (fallbackEditors.css?.value  ?? currentCode.css),
      js:   editors.js   ? editors.js.getValue()   : (fallbackEditors.js?.value   ?? currentCode.js),
    };
  }

  function buildIframeDoc(code) {
    const dur  = $('#pgDuration')?.value || 1;
    const del  = $('#pgDelay')?.value || 0;
    const scl  = $('#pgScale')?.value || 1;
    const opc  = $('#pgOpacity')?.value || 1;

    return `<!DOCTYPE html>
<html lang="en">
<!-- reset token: ${Date.now()} -->
<head>
<meta charset="UTF-8">
<style>
:root {
  --playground-duration: ${dur}s;
  --playground-delay: ${del}s;
  --playground-scale: ${scl};
  --playground-opacity: ${opc};
}
${code.css}

/* Playground controls compose without overwriting animation transforms/opacity. */
body > :not(script):not(style) {
  scale: var(--playground-scale, 1);
  filter: opacity(var(--playground-opacity, 1));
  transform-origin: center;
}

/* Applied only after original per-element delays have been measured. */
html.pg-runtime body * {
  animation-duration: var(--playground-duration) !important;
  animation-delay: calc(var(--playground-delay, 0s) + var(--original-delay, 0s)) !important;
  animation-fill-mode: both !important;
}
</style>
</head>
<body>
${code.html}
<script>
(function() {
  document.querySelectorAll('body *').forEach(el => {
    const computed = window.getComputedStyle(el);
    const delay = computed.animationDelay.split(',')[0].trim();
    if (delay && delay !== '0s' && delay !== '0ms') {
      el.style.setProperty('--original-delay', delay);
    }
  });
  document.documentElement.classList.add('pg-runtime');
})();
</script>
<script>
try { ${code.js} } catch(e) {}
<\/script>
</body>
</html>`;
  }

  function runPreview() {
    const code = getCurrentCode();
    currentCode = { ...code };
    iframe.srcdoc = buildIframeDoc(code);
  }

  async function openPlayground(id) {
    const preset = presets[id] || presets['1'];
    defaultCode = { ...preset };
    currentCode = { ...preset };

    // Reset sliders to default values to avoid preserving stale values
    resetSliders();

    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (pgName) pgName.textContent = preset.title;

    // Wait one animation frame so the overlay CSS transition has
    // started and the editor containers have non-zero dimensions
    // before Monaco measures them. Without this, automaticLayout
    // gets a 0x0 rect and the cursor ends up at position (0,0).
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    const ok = await loadMonaco();
    if (ok) {
      if (!editors.html) createEditors(preset);
      else updateEditors(preset);
    } else {
      initFallbackEditors(preset);
    }

    runPreview();
  }

  $$('[data-playground]').forEach(btn => {
    btn.addEventListener('click', () => openPlayground(btn.dataset.playground));
  });

  $$('#navPlaygroundBtn, #heroPlaygroundBtn, #footerPlayground, #navPlaygroundLink').forEach(btn => {
    if (btn) btn.addEventListener('click', e => { e.preventDefault(); openPlayground('1'); });
  });

  function close() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (closeBtn) closeBtn.addEventListener('click', close);
  overlay?.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  if (runBtn) runBtn.addEventListener('click', runPreview);

  document.addEventListener('keydown', e => {
    if (!overlay?.classList.contains('open')) return;

    const runShortcut = (e.ctrlKey || e.metaKey) &&
      (e.key === 'Enter' || e.key.toLowerCase() === 's');

    if (runShortcut) {
      e.preventDefault();
      runPreview();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetSliders();
      updateEditors(defaultCode);
      runPreview();
    });
  }

  if (copyAllBtn) {
    copyAllBtn.addEventListener('click', async () => {
      const code = getCurrentCode();
      currentCode = { ...code };
      const all = `<!-- HTML -->\n${code.html}\n\n/* CSS */\n${code.css}\n\n// JS\n${code.js}`;
      const ok = await CopyModule.copyText(all);
      if (ok) CopyModule.showToast('All code copied!');
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const panel = $(`#editor-${tab.dataset.tab}`);
      if (panel) panel.classList.add('active');

      const lang = tab.dataset.tab;
      if (editors[lang]) {
        editors[lang].layout();
        // Remeasure fonts on tab switch — switching panels can cause the
        // editor viewport to lose its cached glyph widths, shifting the cursor.
        requestAnimationFrame(() => {
          monaco.editor.remeasureFonts();
          editors[lang].layout();
        });
      }
    });
  });

  ['pgDuration', 'pgDelay', 'pgScale', 'pgOpacity'].forEach(id => {
    const input = $(`#${id}`);
    const val   = $(`#${id}Val`);
    if (!input || !val) return;
    input.addEventListener('input', () => {
      const unit = id.includes('Duration') || id.includes('Delay') ? 's' : '';
      val.textContent = (+input.value).toFixed(1) + unit;
      runPreview();
    });
  });

  return { open: openPlayground };
})();

/* -------------------------------------------------------------------
   MODULE: KONAMI CODE EASTER EGG
   ------------------------------------------------------------------- */
const KonamiModule = (() => {
  const code = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0;

  document.addEventListener('keydown', e => {
    if (e.key === code[pos]) {
      pos++;
      if (pos === code.length) {
        pos = 0;
        launchConfetti();
      }
    } else pos = 0;
  });

  function launchConfetti() {
    const colors = ['#7C6CF8', '#FF6B6B', '#2CCEB5', '#F5A623', '#4ADE80'];
    for (let i = 0; i < 110; i++) {
      spawnPiece(colors[Math.random() * colors.length | 0]);
    }
    CopyModule.showToast('🎉 Konami Code Unlocked!', '★');
  }

  function spawnPiece(color) {
    const div = document.createElement('div');
    div.style.cssText = `
      position:fixed;
      width:${6 + Math.random() * 8}px;
      height:${6 + Math.random() * 8}px;
      background:${color};
      border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      left:${Math.random() * 100}vw;
      top:-20px;
      z-index:9999;
      pointer-events:none;
    `;
    document.body.appendChild(div);

    const tx = (Math.random() - 0.5) * 220;
    const rot = Math.random() * 720;
    div.animate([
      { transform: `translate(0,0) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${tx}px, ${100 + Math.random() * 80}vh) rotate(${rot}deg)`, opacity: 0 }
    ], {
      duration: 1800 + Math.random() * 1200,
      easing: 'cubic-bezier(0.25,0.46,0.45,0.94)',
      delay: Math.random() * 500,
    }).finished.then(() => div.remove());
  }
})();