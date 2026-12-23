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
