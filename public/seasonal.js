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
     ?season=xmastour  the "tap the logo" spotlight tour every time
     ?season=newyear   New Year greeting every time
   Previews never touch the saved flags. */
(function () {
  var now = new Date();
  var month = now.getMonth();            // 0 = January, 11 = December
  var date = now.getDate();
  var year = now.getFullYear();
  var root = document.documentElement;
  var m = /[?&]season=(xmasday|xmastour|xmas|newyear)/.exec(location.search);
  var force = m ? m[1] : '';

  var isXmas = force === 'xmas' || force === 'xmasday' || force === 'xmastour' || (!force && month === 11);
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
  function toast(text) {
    var prev = document.querySelector('.xmas-toast');
    if (prev) prev.remove();
    var el = document.createElement('div');
    el.className = 'xmas-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.textContent = text;
    var hdr = document.querySelector('.header');
    if (hdr) {
      var top = Math.max(16, Math.round(hdr.getBoundingClientRect().bottom + 10));
      el.style.top = top + 'px';
    }
    function dismiss() {
      if (!el.parentNode) return;
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, reduced() ? 0 : 250);
    }
    el.addEventListener('click', dismiss);
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(dismiss, 5500);
  }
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

  /* Tap the logo: shake it like a snow globe and send a snow burst.
     Every 3 taps (persisted across visits, no time limit) triggers a big burst + rotating surprise message. */
  var TAP_KEY = 'wy_xmas_taps';
  var MSG_KEY = 'wy_xmas_msg';
  var SURPRISE_MSGS = [
    { title: '🎅 Ho ho ho!', text: '🎅 Ho ho ho! Merry Christmas & happy studying!' },
    { title: '🌟 Unto us a Savior!', text: '🌟 "Today in the town of David a Savior has been born to you." - Luke 2:11' },
    { title: '❄️ Let it snow!', text: "❄️ Snow day! Keep going, you've got this." },
    { title: '🕊️ Peace on earth!', text: '🕊️ "Glory to God in the highest, and on earth peace!" - Luke 2:14' },
    { title: '🎁 Gift of knowledge!', text: '🎁 The best gift you can give yourself is good prep!' },
    { title: '💪 You can do it!', text: '💪 "I can do all things through Christ who strengthens me." - Philippians 4:13' },
    { title: '⭐ Shine bright!', text: '⭐ One past paper at a time. Future you will thank you.' },
    { title: '📖 Ask for wisdom', text: '📖 "If any of you lacks wisdom, ask God, who gives generously to all." - James 1:5' },
    { title: '🔔 Keep ringing!', text: '🔔 Little by little, a little becomes a lot.' },
    { title: '✨ Plans for hope', text: '✨ "\'For I know the plans I have for you,\' declares the Lord, \'plans to give you hope and a future.\'" - Jer. 29:11' }
  ];

  function readInt(key, fallback) {
    try {
      var v = parseInt(localStorage.getItem(key), 10);
      return isNaN(v) ? fallback : v;
    } catch (e) { return fallback; }
  }

  function writeInt(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (e) {}
  }

  function setupLogoSnow() {
    var wrap = document.querySelector('.header .logo-wrap');
    if (!wrap || wrap.getAttribute('data-xmas')) return;
    wrap.setAttribute('data-xmas', '1');
    wrap.setAttribute('role', 'button');
    wrap.setAttribute('tabindex', '0');
    wrap.setAttribute('aria-label', 'Shake the snow');
    var memTaps = readInt(TAP_KEY, 0), memMsg = readInt(MSG_KEY, 0), lastBurst = 0;

    function pop() {
      try { localStorage.setItem(TOUR_KEY, String(year)); } catch (e) {}   // discovered the logo tap: no tour needed
      var t = Date.now();
      wrap.classList.remove('xmas-shake');
      void wrap.offsetWidth;                     // restart the animation
      wrap.classList.add('xmas-shake');

      memTaps = (readInt(TAP_KEY, memTaps) || 0) + 1;
      var idx = readInt(MSG_KEY, memMsg) % SURPRISE_MSGS.length;
      var msg = SURPRISE_MSGS[idx];

      if (memTaps >= 3) {
        memTaps = 0;
        writeInt(TAP_KEY, 0);
        memMsg = (idx + 1) % SURPRISE_MSGS.length;
        writeInt(MSG_KEY, memMsg);
        makeSnow(48, { once: true, min: 3, range: 2.5 });
        toast(msg.text);
        lastBurst = t;
      } else {
        writeInt(TAP_KEY, memTaps);
        if (memTaps === 2) titleFlip(msg.title, 3500);
        if (t - lastBurst > 500) {
          makeSnow(16, { once: true, min: 3, range: 2.5 });
          lastBurst = t;
        }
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

  /* ---------- "Tap the logo" spotlight tour ---------- */
  var TOUR_KEY = 'wy_xmas_tour';
  var TOUR_SKIPS_KEY = 'wy_xmas_tour_skips';
  var MAX_TOUR_SKIPS = 5;

  function tourDue() {
    if (force === 'xmastour') return true;
    if (window.__arrivedViaFileDeepLink) return false;       // came for a specific file: don't interrupt
    try {
      if (localStorage.getItem(TOUR_KEY) === String(year)) return false;
      return readInt(TOUR_SKIPS_KEY, 0) < MAX_TOUR_SKIPS;
    } catch (e) { return false; }
  }

  function splashActive() {
    var el = document.getElementById('splash');
    if (!el || root.classList.contains('no-splash')) return false;
    var cs = window.getComputedStyle(el);
    return !(cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0);
  }

  // True when something else (an update banner, a popup...) sits on top of the logo.
  function logoCovered() {
    var w = document.querySelector('.header .logo-wrap');
    if (!w || typeof document.elementFromPoint !== 'function') return false;
    var r = w.getBoundingClientRect();
    var hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && !w.contains(hit);
  }

  // Wait until nothing else is on screen (splash, What's New guide, install prompt, Christmas card).
  function whenClear(fn, started) {
    started = started || Date.now();
    var im = document.getElementById('installModal');
    var busy = document.hidden || splashActive() ||
      !!document.querySelector('.wn-overlay, .xmas-card-wrap, .xmas-tour, #updateToast') ||
      root.classList.contains('wn-lock') ||
      (im && !im.classList.contains('hidden')) ||
      logoCovered();
    if (busy) {
      if (Date.now() - started < 90000) setTimeout(function () { whenClear(fn, started); }, 600);
      return;                                                 // gave up: it will show on the next visit
    }
    setTimeout(fn, 700);                                      // short breather after another popup closes
  }

  function showTour() {
    var wrap = document.querySelector('.header .logo-wrap');
    if (!wrap || document.querySelector('.xmas-tour')) return;
    if (force !== 'xmastour' && window.__arrivedViaFileDeepLink) return;
    var r0 = wrap.getBoundingClientRect();
    if (r0.width < 20 || r0.height < 20 || r0.top < 0 || r0.bottom > window.innerHeight) return;   // logo not visible
    if (document.getElementById('updateToast') || logoCovered()) return;                            // something is on top of it
    if (!tourDue()) return;                                                                         // tapped or skipped 5 times

    var lastFocus = document.activeElement;
    var el = document.createElement('div');
    el.className = 'xmas-tour';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Tip: tap the logo for a surprise');
    el.innerHTML =
      '<div class="xmas-tour-ring" aria-hidden="true"></div>' +
      '<div class="xmas-tip">' +
        '<h3>🎅 Tap the logo!</h3>' +
        '<p>Give it a tap and watch the snow fall. Tap it three times for a surprise.</p>' +
        '<div class="xmas-tip-actions">' +
          '<button type="button" class="xmas-tip-btn xmas-tip-skip">Skip</button>' +
          '<button type="button" class="xmas-tip-btn xmas-tip-go">Try it</button>' +
        '</div>' +
      '</div>';
    var ring = el.querySelector('.xmas-tour-ring');
    var tip = el.querySelector('.xmas-tip');
    var goBtn = el.querySelector('.xmas-tip-go');
    var skipBtn = el.querySelector('.xmas-tip-skip');
    var open = true;
    var watcher = null;

    function place() {
      var r = wrap.getBoundingClientRect();
      var left = r.left - 12, top = r.top - 20, w = r.width + 20, h = r.height + 28;   // extra room for the hat
      ring.style.left = left + 'px'; ring.style.top = top + 'px';
      ring.style.width = w + 'px'; ring.style.height = h + 'px';
      var vw = window.innerWidth, vh = window.innerHeight;
      var tw = tip.offsetWidth, th = tip.offsetHeight;
      var tx = Math.max(12, Math.min(left, vw - tw - 12));
      var below = top + h + 14 + th <= vh - 8;
      tip.classList.toggle('above', !below);
      tip.style.left = tx + 'px';
      tip.style.top = (below ? top + h + 14 : Math.max(8, top - th - 14)) + 'px';
      tip.style.setProperty('--ax', Math.max(16, Math.min(left + w / 2 - tx - 7, tw - 30)) + 'px');
    }

    function close(tapLogo, interrupted) {
      if (!open) return;
      open = false;
      if (watcher) watcher.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('orientationchange', place);
      document.removeEventListener('keydown', onKey);
      root.classList.remove('xmas-tour-lock');
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, reduced() ? 0 : 250);
      if (force !== 'xmastour') {
        if (tapLogo) {
          try { localStorage.setItem(TOUR_KEY, String(year)); } catch (e) {}
        } else if (!interrupted) {
          writeInt(TOUR_SKIPS_KEY, readInt(TOUR_SKIPS_KEY, 0) + 1);
        }
      }
      try { if (typeof trackEvent === 'function') trackEvent(tapLogo ? 'xmas_tour_tapped' : 'xmas_tour_skipped'); } catch (e) {}
      if (tapLogo) setTimeout(function () { wrap.click(); }, 60);        // the real logo effect plays right away
      else if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(false); }
      else if (e.key === 'Tab') {                                         // keep focus on the two buttons
        e.preventDefault();
        (document.activeElement === goBtn ? skipBtn : goBtn).focus();
      }
    }

    el.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.xmas-tip-skip')) close(false);
      else if (t.closest('.xmas-tip-go') || t.closest('.xmas-tour-ring')) close(true);
      else if (t === el) close(false);                                    // tap on the dark area
    });

    document.body.appendChild(el);
    root.classList.add('xmas-tour-lock');
    place();
    window.addEventListener('resize', place);
    window.addEventListener('orientationchange', place);
    document.addEventListener('keydown', onKey);
    if (window.MutationObserver) {                  // the update banner can arrive late and cover the logo
      watcher = new MutationObserver(function () {
        if (open && document.getElementById('updateToast')) {
          close(false, true);                                       // interrupted, not skipped: try again next visit
        }
      });
      watcher.observe(document.body, { childList: true });
    }
    setTimeout(function () { if (open) place(); }, 300);                  // re-measure once images/fonts settle
    requestAnimationFrame(function () { el.classList.add('show'); try { goBtn.focus({ preventScroll: true }); } catch (e) {} });
    try { if (typeof trackEvent === 'function') trackEvent('xmas_tour_shown'); } catch (e) {}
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

    var tourPending = tourDue();
    afterSplash(function () {
      if (dayCard) {
        showDayCard();
        titleFlip('🎅 Merry Christmas!', 5000);
      } else if (welcome) {
        titleFlip('🎅 Merry Christmas!', 5000);
        if (!tourPending) {                       // with the tour, the first logo tap gives the snow instead
          makeSnow(28, { once: true, min: 4, range: 3 });
          toast('🎄 Merry Christmas from Wylibrary! Happy studying.');
        }
      }
    });

    if (tourPending) afterSplash(function () { setTimeout(function () { whenClear(showTour); }, 2000); });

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
