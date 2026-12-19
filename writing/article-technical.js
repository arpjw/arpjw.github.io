/* ==========================================================================
   Technical Research Note Enhancements (opt-in via body.writing-technical)
   Inspired by Thinking Machines Lab (Connectionism) & Distill.pub:
   - Whisper-thin top reading progress hairline
   - Calm centered header with quiet Home link, byline, exhibition hero figure,
     and Distill-style spec bar positioned below the hero figure
   - Heading anchors, numbered equations, Figure N captions, copy buttons
   - Quiet dot-indicator sticky desktop TOC + auto-scroll + mobile FAB
   - Borderless collapsible right-rail sidenotes with live reflow
   ========================================================================== */

(function () {
  if (!document.body || !document.body.classList.contains('writing-technical')) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var content = document.querySelector('.writing-post__content');
  var body = document.querySelector('.writing-post__body');
  var header = document.querySelector('.writing-post__header');
  if (!content || !body || !header) return;

  /* ------------------------------------------------------------------------
     1. Top reading-progress hairline
     ------------------------------------------------------------------------ */
  var progressWrap = document.createElement('div');
  progressWrap.className = 'tech-progress';
  progressWrap.setAttribute('aria-hidden', 'true');
  var progressBar = document.createElement('div');
  progressBar.className = 'tech-progress__bar';
  progressWrap.appendChild(progressBar);
  document.body.appendChild(progressWrap);

  function updateProgress() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var pct = Math.max(0, Math.min(100, (scrollTop / maxScroll) * 100));
    progressBar.style.width = pct.toFixed(2) + '%';
  }

  /* ------------------------------------------------------------------------
     2. Header structure: quiet Home link, centered byline, hero figure, then
        Distill-style spec bar below the hero figure
     ------------------------------------------------------------------------ */
  var volumeEl = header.querySelector('.writing-post__volume');
  var volumeText = volumeEl ? volumeEl.textContent.trim() : '';
  var proseWords = (body.textContent || '').trim().split(/\s+/).filter(Boolean).length;
  var readMins = Math.max(1, Math.round(proseWords / 220));

  var topbar = document.createElement('div');
  topbar.className = 'tech-topbar';
  var homeLink = document.querySelector('.writing-rail > .site-home-link');
  if (homeLink) {
    topbar.appendChild(homeLink);
  } else {
    var fallbackHome = document.createElement('a');
    fallbackHome.className = 'site-home-link';
    fallbackHome.href = '/';
    fallbackHome.textContent = '← Home';
    topbar.appendChild(fallbackHome);
  }
  header.insertBefore(topbar, header.firstChild);

  var dek = header.querySelector('.writing-post__dek');
  var byline = document.createElement('div');
  byline.className = 'tech-byline';
  var parts = [];
  if (volumeText) parts.push('<span>' + volumeText + '</span>');
  parts.push('<span>Research Note</span>');
  parts.push('<span>' + readMins + ' min read</span>');
  byline.innerHTML = parts.join('<span class="tech-byline__sep" aria-hidden="true">·</span>');
  if (dek && dek.parentNode === header) {
    dek.insertAdjacentElement('afterend', byline);
  } else {
    header.appendChild(byline);
  }

  // Move spec strip below the hero figure (Distill-style metadata bar)
  var spec = header.querySelector('.tech-spec');
  var heroFig = header.querySelector('.pg-hero, .qg-hero, .tk-hero');
  if (spec && heroFig && spec.parentNode === header && heroFig.parentNode === header) {
    heroFig.insertAdjacentElement('afterend', spec);
  }

  /* ------------------------------------------------------------------------
     3. Heading anchors, numbered equations, Figure N captions, BibTeX & code copy
     ------------------------------------------------------------------------ */
  var h2s = Array.from(body.querySelectorAll('h2')).filter(function (h) {
    return !h.closest('.writing-post__notes') && !h.closest('.writing-post__cite') && h.id !== 'article-notes';
  });
  h2s.forEach(function (h) {
    if (h.id && !h.querySelector('.heading-anchor')) {
      var anchor = document.createElement('a');
      anchor.className = 'heading-anchor';
      anchor.href = '#' + h.id;
      anchor.setAttribute('aria-label', 'Link to section ' + h.textContent.trim());
      anchor.textContent = '#';
      h.appendChild(anchor);
    }
  });

  var bibBtn = document.querySelector('.writing-post__copy');
  var bibPre = document.querySelector('.writing-post__cite pre');
  if (bibBtn && bibPre) {
    bibBtn.addEventListener('click', function () {
      var txt = (bibPre.textContent || '').trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          var orig = bibBtn.textContent;
          bibBtn.textContent = 'Copied';
          setTimeout(function () { bibBtn.textContent = orig; }, 1600);
        });
      }
    });
  }

  var eqs = Array.from(body.querySelectorAll('.pg-eq, .tk-eq'));
  eqs.forEach(function (eq, idx) {
    eq.setAttribute('data-eq', '(' + (idx + 1) + ')');
  });

  var figs = Array.from(body.querySelectorAll('figure.writing-figure:not(.writing-table)'));
  figs.forEach(function (fig, idx) {
    var cap = fig.querySelector('figcaption');
    if (cap && !cap.hasAttribute('data-fig')) {
      cap.setAttribute('data-fig', 'Figure ' + (idx + 1));
    }
  });

  var pres = Array.from(body.querySelectorAll('pre')).filter(function (pre) {
    return !pre.closest('.pg-rcard') && !pre.closest('.writing-post__cite') && !pre.closest('.pg-exp');
  });
  pres.forEach(function (pre) {
    var wrap = document.createElement('div');
    wrap.className = 'tech-code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tech-code-copy';
    btn.textContent = 'Copy';
    btn.addEventListener('click', function () {
      var txt = pre.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          btn.textContent = 'Copied';
          setTimeout(function () { btn.textContent = 'Copy'; }, 1600);
        });
      }
    });
    wrap.appendChild(btn);
  });

  /* ------------------------------------------------------------------------
     4. Quiet dot-indicator sticky desktop TOC + auto-scroll + mobile FAB
     ------------------------------------------------------------------------ */
  var toc = document.querySelector('.writing-toc');
  var tocList = toc ? toc.querySelector('ul') : null;
  var tocLinks = toc ? Array.from(toc.querySelectorAll('a[href^="#"]')) : [];
  var tocSections = [];
  var indicator = null;
  var mobileLinks = [];

  if (toc && tocList && tocLinks.length) {
    tocLinks.forEach(function (link) {
      var targetId = link.getAttribute('href').slice(1);
      tocSections.push(document.getElementById(targetId));
    });

    indicator = document.createElement('span');
    indicator.className = 'tech-toc-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    tocList.appendChild(indicator);

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'tech-toc-fab';
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'tech-toc-popover');
    fab.innerHTML = '<span aria-hidden="true">≡</span><span>Contents</span>';

    var popover = document.createElement('nav');
    popover.id = 'tech-toc-popover';
    popover.className = 'tech-toc-popover';
    popover.setAttribute('aria-label', 'On this page');

    var popUl = document.createElement('ul');
    tocLinks.forEach(function (link) {
      var li = document.createElement('li');
      var clone = link.cloneNode(true);
      clone.addEventListener('click', function () {
        popover.classList.remove('is-open');
        fab.setAttribute('aria-expanded', 'false');
      });
      li.appendChild(clone);
      popUl.appendChild(li);
      mobileLinks.push(clone);
    });
    popover.appendChild(popUl);

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = popover.classList.toggle('is-open');
      fab.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('click', function (e) {
      if (popover.classList.contains('is-open') && !popover.contains(e.target) && e.target !== fab) {
        popover.classList.remove('is-open');
        fab.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && popover.classList.contains('is-open')) {
        popover.classList.remove('is-open');
        fab.setAttribute('aria-expanded', 'false');
        fab.focus();
      }
    });

    document.body.appendChild(fab);
    document.body.appendChild(popover);
  }

  function updateTocMask() {
    if (!toc) return;
    var overflow = toc.scrollHeight > toc.clientHeight + 2;
    toc.classList.toggle('is-masked-top', overflow && toc.scrollTop > 6);
    toc.classList.toggle('is-masked-bottom', overflow && (toc.scrollTop + toc.clientHeight < toc.scrollHeight - 6));
  }

  if (toc) {
    toc.addEventListener('scroll', updateTocMask, { passive: true });
  }

  var lastActiveIndex = -1;
  function updateActiveSection() {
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
        // Align 5px dot with the vertical center of the link's first line
        var dotY = linkRect.top - listRect.top + 11;
        indicator.style.transform = 'translateY(' + dotY.toFixed(1) + 'px)';
        indicator.classList.add('is-ready');
      }
      if (current !== lastActiveIndex && toc && toc.scrollHeight > toc.clientHeight + 2) {
        var tocRect = toc.getBoundingClientRect();
        var pad = 48;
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

  /* ------------------------------------------------------------------------
     5. Collapsible Right-Rail Sidenotes with Live Reflow
     ------------------------------------------------------------------------ */
  var notesSection = document.querySelector('[data-writing-endnotes]');
  var sidenoteEntries = [];
  var sidenoteContainer = null;

  function buildSidenotes() {
    if (!notesSection) return;
    var items = Array.from(notesSection.querySelectorAll('ol > li'));
    if (!items.length) return;

    sidenoteContainer = document.createElement('aside');
    sidenoteContainer.className = 'tech-sidenotes';
    sidenoteContainer.setAttribute('aria-label', 'Sidenotes');

    items.forEach(function (li, idx) {
      var num = idx + 1;
      var noteSpan = li.querySelector('.writing-citation__note');
      var noteId = noteSpan ? noteSpan.id : '';
      var trigger = null;
      if (noteId) {
        trigger = body.querySelector('a.writing-citation__trigger[href="#' + noteId + '"]');
      }
      if (!trigger) {
        trigger = document.getElementById('note-ref-' + num);
      }
      if (!trigger) return;

      var noteEl = document.createElement('div');
      noteEl.className = 'tech-sidenote';
      noteEl.setAttribute('data-note-num', String(num));

      var bodyDiv = document.createElement('div');
      bodyDiv.className = 'tech-sidenote__body';
      var clone = noteSpan ? noteSpan.cloneNode(true) : li.cloneNode(true);
      clone.removeAttribute('id');
      var ret = clone.querySelector('.writing-note-return');
      if (ret) ret.remove();

      var numBadge = document.createElement('span');
      numBadge.className = 'tech-sidenote__num';
      numBadge.textContent = String(num);
      bodyDiv.appendChild(numBadge);
      while (clone.firstChild) bodyDiv.appendChild(clone.firstChild);
      noteEl.appendChild(bodyDiv);

      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'tech-sidenote__toggle';
      toggleBtn.textContent = 'show more';
      toggleBtn.hidden = true;
      toggleBtn.addEventListener('click', function () {
        var expanded = noteEl.classList.toggle('is-expanded');
        toggleBtn.textContent = expanded ? 'show less' : 'show more';
        layoutSidenotes();
      });
      noteEl.appendChild(toggleBtn);

      trigger.addEventListener('click', function (e) {
        if (window.innerWidth >= 1248) {
          e.preventDefault();
          sidenoteEntries.forEach(function (entry) {
            entry.noteEl.classList.remove('is-highlighted');
          });
          noteEl.classList.add('is-highlighted');
          if (noteEl.classList.contains('is-collapsible') && !noteEl.classList.contains('is-expanded')) {
            noteEl.classList.add('is-expanded');
            toggleBtn.textContent = 'show less';
            layoutSidenotes();
          }
          setTimeout(function () {
            noteEl.classList.remove('is-highlighted');
          }, 2600);
        }
      });

      sidenoteContainer.appendChild(noteEl);
      sidenoteEntries.push({ trigger: trigger, noteEl: noteEl, bodyDiv: bodyDiv, toggleBtn: toggleBtn });
    });

    if (sidenoteEntries.length) {
      content.appendChild(sidenoteContainer);
      document.body.classList.add('has-tech-sidenotes');
    }
  }

  function layoutSidenotes() {
    if (!sidenoteContainer || !sidenoteEntries.length || window.innerWidth < 1248) return;
    var contentRect = content.getBoundingClientRect();
    var cursor = 0;
    var gap = 18;

    sidenoteEntries.forEach(function (entry) {
      var wasExpanded = entry.noteEl.classList.contains('is-expanded');
      entry.noteEl.classList.remove('is-collapsible');
      var fullHeight = entry.bodyDiv.scrollHeight;
      if (fullHeight > 125) {
        entry.noteEl.classList.add('is-collapsible');
        entry.toggleBtn.hidden = false;
        if (wasExpanded) {
          entry.noteEl.classList.add('is-expanded');
          entry.toggleBtn.textContent = 'show less';
        } else {
          entry.toggleBtn.textContent = 'show more';
        }
      } else {
        entry.toggleBtn.hidden = true;
      }

      var trigRect = entry.trigger.getBoundingClientRect();
      var desiredTop = Math.max(0, trigRect.top - contentRect.top - 4);
      var top = Math.max(cursor, desiredTop);
      entry.noteEl.style.top = top.toFixed(1) + 'px';
      cursor = top + entry.noteEl.offsetHeight + gap;
    });
  }

  /* ------------------------------------------------------------------------
     6. Back-to-top button
     ------------------------------------------------------------------------ */
  var backTop = document.createElement('button');
  backTop.type = 'button';
  backTop.className = 'tech-back-top';
  backTop.setAttribute('aria-label', 'Back to top');
  backTop.textContent = '↑ Top';
  backTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  document.body.appendChild(backTop);

  function updateBackTop() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    backTop.classList.toggle('is-visible', y > 480);
  }

  /* ------------------------------------------------------------------------
     7. Scroll & Resize Orchestration
     ------------------------------------------------------------------------ */
  var rafPending = false;
  function onScroll() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      updateProgress();
      updateActiveSection();
      updateBackTop();
    });
  }

  buildSidenotes();
  updateProgress();
  updateActiveSection();
  updateBackTop();
  layoutSidenotes();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    updateProgress();
    updateActiveSection();
    layoutSidenotes();
  }, { passive: true });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      updateActiveSection();
      layoutSidenotes();
    });
  }
  window.addEventListener('load', function () {
    updateActiveSection();
    layoutSidenotes();
  });
})();
