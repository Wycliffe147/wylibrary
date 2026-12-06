/* Seasonal touches (loads in <head>, tiny on purpose).
   - Every day of December: adds html.xmas, which switches on styles/christmas.css.
   - In January: greets each visitor with "Happy New Year" once, on their first
     visit of that January (returning users included). Remembered per year.
   Preview without waiting for the date: add ?season=xmas or ?season=newyear to the URL. */
(function () {
  var now = new Date();
  var month = now.getMonth();           // 0 = January, 11 = December
  var year = now.getFullYear();
  var m = /[?&]season=(xmas|newyear)/.exec(location.search);
  var force = m ? m[1] : '';
  var root = document.documentElement;

  if (force === 'xmas' || (!force && month === 11)) root.classList.add('xmas');

  if (force !== 'newyear' && month !== 0) return;

  var KEY = 'wy_newyear_greeted';
  var preview = force === 'newyear';

  function shouldGreet() {
    if (preview) return true;
    try {
      if (localStorage.getItem(KEY) === String(year)) return false;
      localStorage.setItem(KEY, String(year));
      // If storage did not really save, skip rather than greeting on every visit.
      return localStorage.getItem(KEY) === String(year);
    } catch (e) { return false; }
  }

  function greet() {
    var splash = document.getElementById('splash');
    var tries = 0;
    (function wait() {
      var splashDone = !splash || !document.getElementById('splash') ||
        splash.classList.contains('out') || root.classList.contains('no-splash') || tries > 40;
      if (!splashDone) { tries++; return setTimeout(wait, 100); }
      setTimeout(function () {
        if (typeof flipTitleTo === 'function') flipTitleTo('🎆 Happy New Year!', 5000);
        if (typeof showToast === 'function') showToast('🎆 Happy New Year ' + year + '! Wishing you a great year of learning.');
      }, 400);
    })();
  }

  window.addEventListener('load', function () { if (shouldGreet()) greet(); });
})();
