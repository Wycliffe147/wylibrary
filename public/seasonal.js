/* Seasonal touches. Loads in <head> so the theme class lands before first paint.

   DECEMBER (all month): html.xmas turns on styles/christmas.css
     - string lights + Santa hat + candy edge + snow in the header, festive splash
     - first visit of December: "Merry Christmas" welcome (snow burst, title flip, toast)
     - every so often the title flips to a countdown ("14 days to Christmas")
     - Dec 24 and 25 only: a bigger greeting card once per day plus gentle falling snow
   JANUARY: each visitor's first visit of the month gets "Happy New Year" (once per year).

   Preview any time with a URL param:
     ?season=xmas      theme + welcome every time
     ?season=xmasday   Christmas Day takeover every time
     ?season=newyear   New Year greeting every time
   Previews never touch the saved flags. */
(function () {
  var now = new Date();
  var month = now.getMonth();            // 0 = January, 11 = December
  var date = now.getDate();
  var year = now.getFullYear();
  var root = document.documentElement;
  var m = /[?&]season=(xmasday|xmas|newyear)/.exec(location.search);
  var force = m ? m[1] : '';

  var isXmas = force === 'xmas' || force === 'xmasday' || (!force && month === 11);
  var isBigDay = force === 'xmasday' || (!force && month === 11 && (date === 24 || date === 25));
  var isNewYear = force === 'newyear' || (!force && month === 0);

  if (isXmas) root.classList.add('xmas');
  if (isBigDay) root.classList.add('xmas-day');
  if (!isXmas && !isNewYear) return;

  /* ---------- helpers ---------- */
  function flagOnce(key, value) {
    // true the first time this value is seen; false if already seen or storage is unusable
    try {
      if (localStorage.getItem(key) === value) return false;
      localStorage.setItem(key, value);
      return localStorage.getItem(key) === value;
    } catch (e) { return false; }
  }

  function afterSplash(fn) {
    var splash = document.getElementById('splash');
    var tries = 0;
    (function wait() {
      var done = !splash || !document.getElementById('splash') ||
        splash.classList.contains('out') || root.classList.contains('no-splash') || tries > 40;
      if (!done) { tries++; return setTimeout(wait, 100); }
      setTimeout(fn, 400);
    })();
  }

  function titleFlip(text, ms) { if (typeof flipTitleTo === 'function') flipTitleTo(text, ms); }
  function toast(text) { if (typeof showToast === 'function') showToast(text); }
  function reduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function makeSnow(count, opts) {
    if (reduced()) return null;
    var layer = document.createElement('div');
    layer.className = 'xmas-snow' + (opts.once ? ' xmas-snow-once' : '');
    layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < count; i++) {
      var f = document.createElement('span');
      var size = 3 + Math.random() * 5;
      f.style.cssText =
        'left:' + (Math.random() * 100).toFixed(1) + '%;' +
        'width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;' +
        '--dur:' + (opts.min + Math.random() * opts.range).toFixed(1) + 's;' +
        '--delay:-' + (Math.random() * (opts.once ? 0 : opts.min + opts.range)).toFixed(1) + 's;' +
        '--drift:' + (Math.random() * 60 - 30).toFixed(0) + 'px;';
      if (opts.once) f.style.setProperty('--delay', (Math.random() * 1.6).toFixed(1) + 's');
      layer.appendChild(f);
    }
    document.body.appendChild(layer);
    if (opts.once) setTimeout(function () { layer.remove(); }, 9500);
    return layer;
  }

  /* ---------- December ---------- */
  function christmasText() {
    var start = new Date(year, 11, date);
    var xmas = new Date(year, 11, 25);
    var days = Math.round((xmas - start) / 86400000);
    if (force === 'xmasday' || days === 0) return '🎅 Merry Christmas!';
    if (days === 1) return '🎁 Christmas is tomorrow!';
    if (days > 1) return '⏳ ' + days + ' days to Christmas';
    var left = 31 - date;                                  // Dec 26 to 31
    if (left === 0) return '🎆 New Year starts tonight!';
    return '🎆 ' + left + (left === 1 ? ' day' : ' days') + ' to ' + (year + 1);
  }

  function addLights() {
    var header = document.querySelector('.header');
    if (!header || header.querySelector('.xmas-lights')) return;
    var lights = document.createElement('div');
    lights.className = 'xmas-lights';
    lights.setAttribute('aria-hidden', 'true');
    header.insertBefore(lights, header.firstChild);
  }

  function showDayCard() {
    var eve = (!force && date === 24);
    var card = document.createElement('div');
    card.className = 'xmas-card-wrap';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', eve ? 'Christmas Eve greeting' : 'Merry Christmas greeting');
    card.innerHTML =
      '<div class="xmas-card">' +
        '<div class="xmas-card-emoji" aria-hidden="true">' + (eve ? '🎄' : '🎅') + '</div>' +
        '<h2>' + (eve ? 'Merry Christmas Eve!' : 'Merry Christmas!') + '</h2>' +
        '<p>' + (eve
          ? 'Tomorrow is the big day. Thank you for studying with Wylibrary this year.'
          : 'Wishing you and your family a blessed Christmas. Thank you for studying with Wylibrary this year.') + '</p>' +
        '<button type="button" class="xmas-card-btn">Thank you 🎁</button>' +
      '</div>';
    function close() {
      card.classList.add('out');
      setTimeout(function () { card.remove(); }, 300);
    }
    card.addEventListener('click', function (e) {
      if (e.target === card || e.target.closest('.xmas-card-btn')) close();
    });
    document.body.appendChild(card);
    var btn = card.querySelector('.xmas-card-btn');
    if (btn) try { btn.focus({ preventScroll: true }); } catch (e) {}
    makeSnow(30, { once: true, min: 4, range: 3 });
  }

  /* Tap the logo: shake it like a snow globe and send a snow burst. Five quick taps = "Ho ho ho!" */
  function setupLogoSnow() {
    var wrap = document.querySelector('.header .logo-wrap');
    if (!wrap || wrap.getAttribute('data-xmas')) return;
    wrap.setAttribute('data-xmas', '1');
    wrap.setAttribute('role', 'button');
    wrap.setAttribute('tabindex', '0');
    wrap.setAttribute('aria-label', 'Shake the snow');
    var taps = 0, tapTimer = null, lastBurst = 0;

    function pop() {
      var t = Date.now();
      wrap.classList.remove('xmas-shake');
      void wrap.offsetWidth;                     // restart the animation
      wrap.classList.add('xmas-shake');

      taps++;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(function () { taps = 0; }, 3000);

      if (taps >= 5) {
        taps = 0;
        makeSnow(48, { once: true, min: 3, range: 2.5 });
        titleFlip('🎅 Ho ho ho!', 3000);
        toast('🎅 Ho ho ho! Merry Christmas!');
        lastBurst = t;
      } else if (t - lastBurst > 500) {
        makeSnow(16, { once: true, min: 3, range: 2.5 });
        lastBurst = t;
      }
    }

    wrap.addEventListener('animationend', function (e) {
      if (e.animationName === 'xmas-shake') wrap.classList.remove('xmas-shake');
    });
    wrap.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#offlineBadge')) return;   // leave the offline badge alone
      pop();
    });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pop(); }
    });
  }

  function startChristmas() {
    addLights();
    setupLogoSnow();

    if (isBigDay) {
      var keepSnow = makeSnow(36, { once: false, min: 9, range: 8 });
      if (keepSnow) keepSnow.classList.add('xmas-snow-soft');
    }

    var welcome = force ? true : flagOnce('wy_xmas_greeted', String(year));
    var dayCard = isBigDay && (force === 'xmasday' ? true : flagOnce('wy_xmasday_seen', year + '-12-' + date));

    afterSplash(function () {
      if (dayCard) {
        showDayCard();
        titleFlip('🎅 Merry Christmas!', 5000);
      } else if (welcome) {
        makeSnow(28, { once: true, min: 4, range: 3 });
        titleFlip('🎅 Merry Christmas!', 5000);
        toast('🎄 Merry Christmas from Wylibrary! Happy studying.');
      }
    });

    // Countdown flips: first after ~40s, then every ~2 minutes, only while the page is visible and idle.
    function countdown() {
      var busy = false;
      try { busy = isFlippingNow || !!pendingFlip; } catch (e) {}
      if (!document.hidden && !busy && document.getElementById('siteTitle')) {
        titleFlip(christmasText(), 3500);
      }
    }
    setTimeout(function () { countdown(); setInterval(countdown, 120000); }, 40000);
  }

  /* ---------- January ---------- */
  function startNewYear() {
    var greet = force === 'newyear' ? true : flagOnce('wy_newyear_greeted', String(year));
    if (!greet) return;
    afterSplash(function () {
      titleFlip('🎆 Happy New Year!', 5000);
      toast('🎆 Happy New Year ' + year + '! Wishing you a great year of learning.');
    });
  }

  window.addEventListener('load', function () {
    if (isXmas) startChristmas(); else startNewYear();
  });
})();
