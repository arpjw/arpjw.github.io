(function () {
  if (!document.body.classList.contains('writing-editorial')) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.querySelector('.writing-post__body');
  var header = document.querySelector('.writing-post__header');
  var rail = document.querySelector('.writing-rail');

  // 1. Place the ← Home link directly above the title (matching editorial header flow).
  var homeLink = rail && rail.querySelector('.site-home-link');
  if (homeLink && header) {
    header.insertBefore(homeLink, header.firstChild);
  }

  // 2. Compute and display reading time alongside the Roman-numeral volume label.
  var meta = header && header.querySelector('.writing-post__meta');
  if (body && meta && !meta.querySelector('.writing-post__readtime')) {
    var clone = body.cloneNode(true);
    clone.querySelectorAll('header, figure, .writing-post__notes, .writing-toc-mobile, script, style').forEach(function (el) {
      el.remove();
    });
    var words = (clone.textContent || '').trim().split(/\s+/).filter(Boolean).length;
    var minutes = Math.max(1, Math.round(words / 230));
    var rt = document.createElement('span');
    rt.className = 'writing-post__readtime';
    rt.textContent = ' · ' + minutes + ' min read';
    meta.appendChild(rt);
  }

  // 2b. Attach illuminated drop cap to the first narrative paragraph (unless opted out).
  if (body && !document.body.hasAttribute('data-no-drop-cap')) {
    var directParagraphs = Array.from(body.children).filter(function (el) {
      return el.tagName === 'P' && !el.classList.contains('writing-post__origin');
    });
    for (var pIdx = 0; pIdx < directParagraphs.length; pIdx++) {
      var p = directParagraphs[pIdx];
      var text = (p.textContent || '').trim();
      // Skip italic companion prefaces (e.g. "A companion to the essay...")
      var firstEl = p.firstElementChild;
      var isPureEmphasis = firstEl && firstEl.tagName === 'EM' && firstEl.textContent.trim().length > text.length * 0.85;
      if (isPureEmphasis) continue;
      if (text.length >= 25 && /^[A-Za-z]/.test(text)) {
        p.classList.add('editorial-drop-cap');
        break;
      }
    }
  }

  // 3. Generative ambient ASCII header banner — bespoke thematic field per essay.
  (function initAsciiBanner() {
    var theme = (document.body.getAttribute('data-banner') || 'drift').toLowerCase();
    var banner = document.createElement('div');
    banner.className = 'editorial-banner';
    banner.setAttribute('aria-hidden', 'true');
    var canvas = document.createElement('canvas');
    canvas.className = 'editorial-banner__canvas';
    banner.appendChild(canvas);
    document.body.insertBefore(banner, document.body.firstChild);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var CELL_W = 8;
    var CELL_H = 12;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var cols = 0;
    var rows = 0;

    function hash(x, y) {
      var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }

    function noise(x, y) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      var fx = x - ix;
      var fy = y - iy;
      var ux = fx * fx * (3 - 2 * fx);
      var uy = fy * fy * (3 - 2 * fy);
      var a = hash(ix, iy);
      var b = hash(ix + 1, iy);
      var c = hash(ix, iy + 1);
      var d = hash(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }

    function fbm(x, y) {
      var v = 0;
      var amp = 0.56;
      var freq = 1;
      for (var i = 0; i < 3; i++) {
        v += amp * noise(x * freq, y * freq);
        freq *= 2.1;
        amp *= 0.48;
      }
      return v;
    }

    // Distance from point (px, py) to segment (ax, ay)-(bx, by)
    function distToSegment(px, py, ax, ay, bx, by) {
      var dx = bx - ax;
      var dy = by - ay;
      var lenSq = dx * dx + dy * dy || 1e-6;
      var t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
      var sx = ax + t * dx;
      var sy = ay + t * dy;
      return { d: Math.hypot(px - sx, py - sy), t: t };
    }

    // Pre-defined relational nodes for the "network" (Handshake Moat) banner
    var NET_NODES = [
      { x: 0.14, y: 0.28, ph: 0.2 },
      { x: 0.26, y: 0.58, ph: 1.1 },
      { x: 0.36, y: 0.22, ph: 2.3 },
      { x: 0.49, y: 0.46, ph: 0.7 },
      { x: 0.58, y: 0.19, ph: 3.1 },
      { x: 0.67, y: 0.54, ph: 1.9 },
      { x: 0.77, y: 0.27, ph: 4.0 },
      { x: 0.87, y: 0.48, ph: 2.7 },
      { x: 0.41, y: 0.68, ph: 3.6 },
      { x: 0.22, y: 0.14, ph: 0.9 },
      { x: 0.71, y: 0.14, ph: 4.8 }
    ];
    var NET_EDGES = [
      [0, 1], [0, 2], [0, 9], [1, 2], [1, 8], [2, 3], [2, 4],
      [3, 4], [3, 5], [3, 8], [4, 5], [4, 6], [4, 10],
      [5, 6], [5, 7], [6, 7], [6, 10], [8, 5], [9, 2]
    ];

    var CHAR_RAMPS = {
      network: ' .:-=+*oO#@',
      grid: ' .,:;-=+~*#%@',
      horizon: ' .,:;~=+*oO#@',
      interference: ' .,:;-~+*oO#@',
      constellation: ' .·:+*oO#@',
      drift: ' .:+-*oO#@'
    };
    var CHARS = CHAR_RAMPS[theme] || CHAR_RAMPS.drift;

    function sampleField(c, r, nx, ny, time) {
      if (theme === 'network') {
        // Relational supply-chain constellation: pulsing supplier hubs + tension threads
        var aspect = width / Math.max(1, height);
        var px = nx * aspect;
        var py = ny;
        var val = 0;

        // Subtle underlying relational field
        val += Math.max(0, (fbm(c * 0.055 + time * 0.6, r * 0.14) - 0.45) * 0.65);

        // Gently drifting node coordinates
        var pts = [];
        for (var i = 0; i < NET_NODES.length; i++) {
          var nd = NET_NODES[i];
          var x = (nd.x + Math.sin(time * 1.4 + nd.ph) * 0.016) * aspect;
          var y = nd.y + Math.cos(time * 1.1 + nd.ph * 1.3) * 0.032;
          pts.push({ x: x, y: y, ph: nd.ph });
          var dist = Math.hypot(px - x, py - y);
          var hub = Math.exp(-dist * dist * 46) * (0.78 + 0.22 * Math.sin(time * 2.2 + nd.ph));
          var halo = Math.exp(-Math.pow((dist - 0.19) * 11, 2)) * 0.28;
          val = Math.max(val, hub + halo);
        }

        // Tension threads with traveling supply-commitment pulses
        for (var e = 0; e < NET_EDGES.length; e++) {
          var a = pts[NET_EDGES[e][0]];
          var b = pts[NET_EDGES[e][1]];
          var seg = distToSegment(px, py, a.x, a.y, b.x, b.y);
          if (seg.d < 0.08) {
            var line = Math.exp(-seg.d * seg.d * 780) * 0.56;
            var pulsePos = (time * 0.55 + e * 0.19) % 1;
            var pulse = Math.exp(-Math.pow((seg.t - pulsePos) * 7, 2)) * 0.45;
            val = Math.max(val, line * (0.7 + pulse));
          }
        }
        return val;
      }

      if (theme === 'grid') {
        // Power grid: AC transmission harmonics + substation lattice intersections
        var wave1 = Math.sin(nx * 18 - time * 2.4 + Math.sin(ny * 4.5) * 0.85);
        var wave2 = Math.sin(nx * 9.5 + time * 1.5 + ny * 3.8);
        var carrier = Math.pow((wave1 * 0.55 + wave2 * 0.45) * 0.5 + 0.5, 1.5);

        // Horizontal transmission bus lines + vertical tower/substation columns
        var hBus = Math.pow(Math.max(0, Math.cos((ny * 5.2 + Math.sin(nx * 4.0 - time * 0.85) * 0.14) * Math.PI)), 4.5);
        var vBus = Math.pow(Math.max(0, Math.cos((nx * 14 + Math.cos(ny * 2.5 + time * 0.35) * 0.06) * Math.PI)), 7);
        var node = Math.min(1, hBus * vBus * 2.4);

        // Traveling load surge along the grid
        var surgePos = ((time * 0.22) % 1.4) - 0.2;
        var surge = Math.exp(-Math.pow((nx - surgePos) * 4.6, 2)) * 0.55;
        var amb = Math.max(0, (fbm(c * 0.06 + time * 0.7, r * 0.16) - 0.36) * 1.35);

        return Math.min(1, hBus * 0.72 + vBus * 0.44 + node * 0.55 + carrier * 0.32 + surge * (0.35 + hBus) + amb * 0.35);
      }

      if (theme === 'horizon') {
        // Scaling curves & forecast trajectories: rising logarithmic/exponential contour bands
        var climb = Math.pow(nx, 1.55) * 0.52;
        var yShifted = ny + climb - 0.22;
        var warp = fbm(nx * 3.8 + time * 0.45, ny * 2.6 - time * 0.25) * 0.34;
        var contour = Math.sin((yShifted * 16 + warp * 9 - time * 1.3));
        var ridge = Math.pow(contour * 0.5 + 0.5, 3.2);

        // Secondary diverging trajectory fans from left origin
        var fan = Math.sin((ny - 0.65) / (0.18 + nx * 0.85) * 9 - time * 0.9);
        var fanRidge = Math.pow(fan * 0.5 + 0.5, 4.5) * (0.35 + nx * 0.55);

        return Math.min(1, ridge * 0.78 + fanRidge * 0.46);
      }

      if (theme === 'interference') {
        // Signal vs. noise: dual-source harmonic wave interference resolving into calm rings
        var aspect2 = width / Math.max(1, height);
        var px2 = nx * aspect2;
        var py2 = ny;
        var s1x = (0.31 + Math.sin(time * 0.7) * 0.03) * aspect2;
        var s1y = 0.36 + Math.cos(time * 0.6) * 0.05;
        var s2x = (0.69 + Math.cos(time * 0.65) * 0.03) * aspect2;
        var s2y = 0.42 + Math.sin(time * 0.55) * 0.05;

        var d1 = Math.hypot(px2 - s1x, py2 - s1y);
        var d2 = Math.hypot(px2 - s2x, py2 - s2y);
        var w1 = Math.sin(d1 * 21 - time * 2.4);
        var w2 = Math.sin(d2 * 21 - time * 2.1 + 1.1);
        var interf = (w1 + w2) * 0.25 + 0.5;
        var sharp = Math.pow(Math.max(0, interf - 0.22) / 0.78, 1.85);
        var calm = fbm(c * 0.06, r * 0.14 + time * 0.3) * 0.28;
        return Math.min(1, sharp * 0.86 + calm);
      }

      if (theme === 'constellation') {
        // Epistemic Century: celestial meridian arcs, latitude curves & star-field glyphs
        var aspect3 = width / Math.max(1, height);
        var cx = (nx - 0.5) * aspect3;
        var cy = ny - 0.95;
        var rad = Math.hypot(cx, cy);
        var ang = Math.atan2(cy, cx);

        // Concentric celestial latitude arcs
        var lat = Math.pow(Math.max(0, Math.cos(rad * 15 - time * 0.8)), 9) * 0.62;
        // Sweeping meridian rays
        var lon = Math.pow(Math.max(0, Math.cos(ang * 10 + time * 0.35)), 16) * 0.46;
        // Quiet shimmering starfield
        var starSeed = hash(c * 1.37, r * 2.13);
        var star = starSeed > 0.962 ? (0.55 + 0.45 * Math.sin(time * 3.5 + starSeed * 90)) : 0;
        var nebula = Math.max(0, (fbm(c * 0.055 + time * 0.35, r * 0.13) - 0.46) * 1.4);

        return Math.min(1, Math.max(lat + lon * 0.8 + nebula * 0.45, star * 0.92));
      }

      // Default gentle engraved fBM drift
      var n = fbm(c * 0.075 + time * 1.1, r * 0.22 - time * 0.55);
      var n2 = noise(c * 0.032 - time * 0.45, r * 0.09 + time * 0.3);
      var raw = n * 0.68 + n2 * 0.32;
      return Math.max(0, Math.min(1, (raw - 0.36) * 2.45));
    }

    function resize() {
      var rect = banner.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '10.5px ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace';
      ctx.textBaseline = 'top';
      cols = Math.ceil(width / CELL_W);
      rows = Math.ceil(height / CELL_H);
    }

    function draw(t) {
      ctx.clearRect(0, 0, width, height);
      var time = t * 0.00018;
      for (var r = 0; r < rows; r++) {
        var ny = r / Math.max(1, rows);
        var vFade = 1 - Math.pow(ny, 1.7);
        for (var c = 0; c < cols; c++) {
          var nx = c / Math.max(1, cols);
          var hDist = Math.abs(nx - 0.5) * 2;
          var hFade = 1 - Math.pow(Math.max(0, hDist - 0.78) / 0.22, 2) * 0.6;

          var val = sampleField(c, r, nx, ny, time) * vFade * hFade;
          if (val < 0.08) continue;

          var clamped = Math.min(1, val);
          var idx = Math.min(CHARS.length - 1, Math.floor(clamped * CHARS.length));
          var ch = CHARS[idx];
          if (ch === ' ') continue;

          var alpha = 0.12 + Math.pow(clamped, 1.12) * 0.62;
          ctx.fillStyle = 'rgba(23, 23, 23, ' + alpha.toFixed(3) + ')';
          ctx.fillText(ch, c * CELL_W, r * CELL_H);
        }
      }
    }

    resize();
    draw(12000);

    var rafId = 0;
    var lastFrame = 0;
    var visible = true;

    function loop(ts) {
      rafId = requestAnimationFrame(loop);
      if (!visible) return;
      // ~18fps is silky for drifting ASCII and nearly zero CPU
      if (ts - lastFrame < 55) return;
      lastFrame = ts;
      draw(ts + 12000);
    }

    if (!reduceMotion) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
        }, { threshold: 0 }).observe(banner);
      }
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', function () {
      resize();
      draw(lastFrame + 12000);
    });
  })();

  // 4. Subtle staggered entrance animation for above-the-fold editorial elements.
  if (!reduceMotion) {
    var enterTargets = [
      header && header.querySelector('.site-home-link'),
      header && header.querySelector('h1'),
      header && header.querySelector('.writing-post__dek'),
      meta,
      body && body.querySelector('.writing-post__lead'),
      rail && rail.querySelector('.writing-toc')
    ].filter(Boolean);
    enterTargets.forEach(function (el, i) {
      el.style.setProperty('--enter-delay', (i * 55) + 'ms');
      el.classList.add('editorial-enter');
    });
  }

  // 5. Left Sticky TOC with sliding active indicator + scroll mask + mobile FAB popover.
  var toc = document.querySelector('.writing-toc');
  var tocList = toc && toc.querySelector('ul');
  var tocLinks = toc ? Array.from(toc.querySelectorAll('a[href^="#"]')) : [];
  var tocSections = tocLinks.map(function (link) {
    return document.getElementById(link.hash.slice(1));
  });

  // Remove any numbered spans if present, and mark H3 items as subsections.
  tocLinks.forEach(function (link, idx) {
    var num = link.querySelector('.writing-toc__number');
    if (num) num.remove();
    var target = tocSections[idx];
    if (target && target.tagName === 'H3') link.classList.add('is-subsection');
  });

  var indicator = null;
  if (tocList) {
    indicator = document.createElement('span');
    indicator.className = 'writing-toc__indicator';
    indicator.setAttribute('aria-hidden', 'true');
    tocList.appendChild(indicator);
  }

  function updateTocMask() {
    if (!toc) return;
    var maxScroll = toc.scrollHeight - toc.clientHeight;
    if (maxScroll <= 2) {
      toc.style.setProperty('--toc-fade-top', '0px');
      toc.style.setProperty('--toc-fade-bottom', '0px');
      return;
    }
    var topFade = Math.min(1, toc.scrollTop / 24);
    var bottomFade = Math.min(1, (maxScroll - toc.scrollTop) / 24);
    toc.style.setProperty('--toc-fade-top', (topFade * 40).toFixed(1) + 'px');
    toc.style.setProperty('--toc-fade-bottom', (bottomFade * 40).toFixed(1) + 'px');
  }

  // Build mobile floating TOC FAB + popover
  var mobileLinks = [];
  if (tocList) {
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'editorial-toc-fab';
    fab.setAttribute('aria-label', 'Table of contents');
    fab.setAttribute('aria-expanded', 'false');
    fab.innerHTML =
      '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">' +
      '<line class="editorial-toc-fab__line editorial-toc-fab__line--top" x1="2.5" y1="5" x2="13.5" y2="5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '<line class="editorial-toc-fab__line editorial-toc-fab__line--bottom" x1="2.5" y1="11" x2="13.5" y2="11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '</svg>';

    var popover = document.createElement('nav');
    popover.className = 'editorial-toc-popover';
    popover.setAttribute('aria-label', 'On this page');
    var clonedList = tocList.cloneNode(true);
    var clonedInd = clonedList.querySelector('.writing-toc__indicator');
    if (clonedInd) clonedInd.remove();
    popover.appendChild(clonedList);
    mobileLinks = Array.from(popover.querySelectorAll('a[href^="#"]'));

    function setOpen(open) {
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) popover.setAttribute('data-open', 'true');
      else popover.removeAttribute('data-open');
    }

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(fab.getAttribute('aria-expanded') !== 'true');
    });

    mobileLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('click', function (e) {
      if (fab.getAttribute('aria-expanded') === 'true' && !popover.contains(e.target) && e.target !== fab) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && fab.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        fab.focus();
      }
    });

    document.body.appendChild(fab);
    document.body.appendChild(popover);
  }

  var tocScheduled = false;
  var lastActiveIndex = -1;
  function updateActiveSection() {
    tocScheduled = false;
    if (!tocLinks.length) return;
    var current = 0;
    for (var i = 0; i < tocSections.length; i++) {
      var sec = tocSections[i];
      if (sec && sec.getClientRects().length && sec.getBoundingClientRect().top <= 130) {
        current = i;
      }
    }
    tocLinks.forEach(function (link, idx) {
      if (idx === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    mobileLinks.forEach(function (link, idx) {
      if (idx === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    var activeLink = tocLinks[current];
    if (indicator && activeLink && tocList) {
      var listRect = tocList.getBoundingClientRect();
      var linkRect = activeLink.getBoundingClientRect();
      if (linkRect.height > 0) {
        var inset = 5;
        var y = linkRect.top - listRect.top + inset;
        var h = Math.max(12, linkRect.height - inset * 2);
        indicator.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
        indicator.style.height = h.toFixed(1) + 'px';
        indicator.classList.add('is-ready');
      }
      // Keep the active TOC item inside the scrollable rail viewport on long essays
      if (current !== lastActiveIndex && toc && toc.scrollHeight > toc.clientHeight + 2) {
        var tocRect = toc.getBoundingClientRect();
        var pad = 52;
        var itemTop = linkRect.top - tocRect.top + toc.scrollTop;
        var itemBottom = itemTop + linkRect.height;
        if (itemTop < toc.scrollTop + pad) {
          toc.scrollTo({ top: Math.max(0, itemTop - pad), behavior: reduceMotion ? 'auto' : 'smooth' });
        } else if (itemBottom > toc.scrollTop + toc.clientHeight - pad) {
          toc.scrollTo({ top: itemBottom - toc.clientHeight + pad, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      }
      lastActiveIndex = current;
    }
    updateTocMask();
  }

  function scheduleTocUpdate() {
    if (tocScheduled) return;
    tocScheduled = true;
    requestAnimationFrame(updateActiveSection);
  }

  if (toc) {
    toc.addEventListener('scroll', updateTocMask, { passive: true });
    window.addEventListener('scroll', scheduleTocUpdate, { passive: true });
    window.addEventListener('resize', scheduleTocUpdate);
    window.addEventListener('hashchange', scheduleTocUpdate);
    updateActiveSection();
    if (document.fonts) document.fonts.ready.then(updateActiveSection);
  }

  // 6. Right-rail collapsible sidenotes with soft veil & reflow on expand/collapse.
  var citations = Array.from(document.querySelectorAll('.writing-citation'));
  var endnotes = document.querySelector('[data-writing-endnotes]');
  var noteHomes = new Map();
  var printing = false;
  var COLLAPSE_MAX_H = 112; // ~5 lines before soft veil + "show more"

  citations.forEach(function (citation) {
    var mark = citation.querySelector('.writing-citation__mark');
    var note = mark && document.getElementById(mark.hash.slice(1));
    if (note && !note.hasAttribute('data-note')) {
      note.setAttribute('data-note', mark.textContent.trim());
    }
  });

  if (endnotes) {
    endnotes.querySelectorAll('.writing-citation__note[id]').forEach(function (note) {
      noteHomes.set(note.id, { note: note, parent: note.parentElement });
    });
  }

  function ensureNoteControls(note) {
    if (note.querySelector('.note-toggle')) return;
    var veil = document.createElement('span');
    veil.className = 'note-veil';
    veil.setAttribute('aria-hidden', 'true');
    note.appendChild(veil);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'note-toggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML =
      '<span class="note-toggle__label">show more</span>' +
      '<svg class="note-toggle__chevron" viewBox="0 0 10 6" fill="none" aria-hidden="true">' +
      '<path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

    btn.addEventListener('click', function () {
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      var nextExpanded = !expanded;
      btn.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
      btn.querySelector('.note-toggle__label').textContent = nextExpanded ? 'show less' : 'show more';
      note.classList.toggle('note-collapsed', !nextExpanded);
      note.style.maxHeight = nextExpanded ? (note.scrollHeight + 24) + 'px' : COLLAPSE_MAX_H + 'px';
      // Reflow notes below smoothly
      reflowRailTops();
    });
    note.appendChild(btn);
  }

  function stripNoteControls(note) {
    note.classList.remove('note-toggleable', 'note-collapsed');
    note.style.removeProperty('max-height');
    var veil = note.querySelector('.note-veil');
    var btn = note.querySelector('.note-toggle');
    if (veil) veil.remove();
    if (btn) btn.remove();
  }

  function getActiveRailPairs() {
    var pairs = [];
    citations.forEach(function (citation) {
      var mark = endnotes && citation.querySelector('.writing-citation__mark');
      var home = mark && noteHomes.get(mark.hash.slice(1));
      var note = home ? home.note : citation.querySelector('.writing-citation__note');
      if (note) pairs.push({ citation: citation, mark: mark, home: home, note: note });
    });
    return pairs;
  }

  function reflowRailTops() {
    var useRail = body && !printing && window.matchMedia('screen and (min-width: 64rem)').matches;
    if (!useRail) return;
    var previousBottom = -Infinity;
    getActiveRailPairs().forEach(function (item) {
      var note = item.note;
      var markBox = item.citation.getBoundingClientRect();
      var targetTop = Math.max(0, previousBottom + 14 - markBox.top);
      note.style.top = targetTop + 'px';
      var effectiveHeight = note.classList.contains('note-collapsed')
        ? COLLAPSE_MAX_H
        : note.scrollHeight;
      previousBottom = markBox.top + targetTop + effectiveHeight;
    });
  }

  function positionCitations() {
    var useRail = body && !printing && window.matchMedia('screen and (min-width: 64rem)').matches;
    var railEdge = useRail ? body.getBoundingClientRect().right : 0;
    var previousBottom = -Infinity;

    getActiveRailPairs().forEach(function (item) {
      var citation = item.citation;
      var home = item.home;
      var note = item.note;

      if (home) {
        var target = useRail ? citation : home.parent;
        if (note.parentElement !== target) target.appendChild(note);
      }

      if (!useRail) {
        note.classList.remove('is-rail', 'is-highlighted');
        note.style.removeProperty('left');
        note.style.removeProperty('top');
        stripNoteControls(note);
      } else {
        note.classList.add('is-rail');
        var markBox = citation.getBoundingClientRect();
        note.style.left = 'calc(' + (railEdge - markBox.left) + 'px + var(--writing-rail-gap))';

        // Measure natural height before clamping
        var wasExpanded = note.querySelector('.note-toggle[aria-expanded="true"]') !== null;
        note.style.maxHeight = 'none';
        var naturalHeight = note.scrollHeight;

        if (naturalHeight > COLLAPSE_MAX_H + 22) {
          note.classList.add('note-toggleable');
          ensureNoteControls(note);
          if (wasExpanded) {
            note.classList.remove('note-collapsed');
            note.style.maxHeight = (note.scrollHeight + 24) + 'px';
          } else {
            note.classList.add('note-collapsed');
            note.style.maxHeight = COLLAPSE_MAX_H + 'px';
          }
        } else {
          stripNoteControls(note);
        }

        var topOffset = Math.max(0, previousBottom + 14 - markBox.top);
        note.style.top = topOffset + 'px';
        var effectiveH = note.classList.contains('note-collapsed') ? COLLAPSE_MAX_H : note.scrollHeight;
        previousBottom = markBox.top + topOffset + effectiveH;
      }
    });

    if (endnotes) endnotes.hidden = useRail;
  }

  // Clicking an inline citation mark in rail mode highlights & expands its sidenote gently.
  citations.forEach(function (citation) {
    var mark = citation.querySelector('.writing-citation__mark');
    if (!mark) return;
    mark.addEventListener('click', function (e) {
      var useRail = body && !printing && window.matchMedia('screen and (min-width: 64rem)').matches;
      if (!useRail) return;
      var home = noteHomes.get(mark.hash.slice(1));
      var note = home ? home.note : citation.querySelector('.writing-citation__note');
      if (!note) return;
      e.preventDefault();
      document.querySelectorAll('.writing-citation__note.is-highlighted').forEach(function (n) {
        n.classList.remove('is-highlighted');
      });
      note.classList.add('is-highlighted');
      if (note.classList.contains('note-collapsed')) {
        var btn = note.querySelector('.note-toggle');
        if (btn) btn.click();
      }
      setTimeout(function () {
        note.classList.remove('is-highlighted');
      }, 2200);
    });
  });

  window.addEventListener('resize', positionCitations);
  if (endnotes) {
    window.addEventListener('beforeprint', function () { printing = true; positionCitations(); });
    window.addEventListener('afterprint', function () { printing = false; positionCitations(); });
  }
  positionCitations();
  if (document.fonts) document.fonts.ready.then(positionCitations);

  // 7. Preserve SVG draw-in chart animations.
  var animated = document.querySelectorAll('[data-wa-animate]');
  if (animated.length && 'IntersectionObserver' in window && !reduceMotion) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      });
    }, { threshold: 0.45 });
    animated.forEach(function (figure) {
      var box = figure.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) return;
      figure.classList.add('wa-anim');
      reveal.observe(figure);
    });
  }

  // 8. Back-to-top button once the reader reaches the end of the article.
  var target = document.getElementById('top') || document.querySelector('main');
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'writing-back-to-top';
  button.setAttribute('aria-label', 'Back to top');
  button.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(button);

  var ticking = false;
  function updateTopBtn() {
    ticking = false;
    var doc = document.documentElement;
    var fromBottom = doc.scrollHeight - (window.scrollY + window.innerHeight);
    var nearEnd = fromBottom < Math.max(480, window.innerHeight * 0.6) && window.scrollY > window.innerHeight;
    button.classList.toggle('is-visible', nearEnd || document.activeElement === button);
  }
  function onScrollTopBtn() {
    if (!ticking) { ticking = true; requestAnimationFrame(updateTopBtn); }
  }
  window.addEventListener('scroll', onScrollTopBtn, { passive: true });
  window.addEventListener('resize', onScrollTopBtn);
  button.addEventListener('blur', onScrollTopBtn);
  button.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
  updateTopBtn();
})();
