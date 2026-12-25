/* Recurrences link to one canonical note; only its first marker enters the rail. */
(function () {
  document.body.classList.add('lap-has-js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.writing-citation__mark').forEach(function (mark) {
    mark.addEventListener('click', function (event) {
      var note = document.getElementById(mark.hash.slice(1));
      if (!note) return;
      var isRail = note.classList.contains('is-rail');
      if (!isRail) return; // Native endnote navigation on mobile and without JS.
      event.preventDefault();
      if (note.classList.contains('note-collapsed')) {
        var toggle = note.querySelector('.note-toggle');
        if (toggle) toggle.click();
      }
      if (mark.closest('.lap-citation-repeat')) {
        note.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'instant' : 'smooth' });
      }
      // Keyboard readers can enter the source link and return to any occurrence.
      note.focus({ preventScroll: true });
    });
  });
  document.querySelectorAll('.writing-note-return').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var mark = document.getElementById(link.hash.slice(1));
      if (!mark) return;
      event.preventDefault();
      history.replaceState(null, '', link.hash);
      mark.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'instant' : 'smooth' });
      mark.focus({ preventScroll: true });
    });
  });
})();


/* One finite replayable explanation. The SVG's static track is never hidden. */
(function () {
  var art = document.getElementById('lap-loop-art');
  var replay = art && art.querySelector('.lap-loop-replay');
  if (!art || !replay) return;

  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var timer = null;
  var observer = null;

  function stop() {
    window.clearTimeout(timer);
    art.classList.remove('is-playing');
    replay.setAttribute('aria-busy', 'false');
    replay.textContent = 'Replay cycle';
  }

  function play() {
    if (motion.matches || document.hidden) return;
    stop();
    // Restart the CSS sequence on replay without rebuilding any SVG content.
    void art.offsetWidth;
    art.classList.add('is-playing');
    replay.setAttribute('aria-busy', 'true');
    replay.textContent = 'Playing cycle…';
    timer = window.setTimeout(stop, 3600);
  }

  function syncMotion() {
    stop();
    replay.hidden = motion.matches;
    if (motion.matches && observer) observer.disconnect();
  }

  replay.addEventListener('click', play);
  motion.addEventListener('change', syncMotion);
  window.addEventListener('beforeprint', stop);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
  });
  syncMotion();
  if (!motion.matches && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      observer.disconnect();
      play();
    }, { threshold: 0.5 });
    observer.observe(art);
  }
})();
