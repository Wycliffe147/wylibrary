/* Level reminder (JCE / MSCE view).
   Students forget they left the library in one level and then search the wrong one. Three nudges:
   1. A small yellow pill (top left, like the offline pill) while a JCE/MSCE view is on and the page header
      is scrolled out of sight. Tap the label to change level; tap the cross to go straight back to All.
   2. After a long break (8+ hours away) the level is KEPT, and a short bottom prompt asks
      "Still in MSCE view?" with Keep / Show all. No answer in 12 seconds = keep.
   3. window.reportLevelHidden(): the search code in app.js calls it when a search hides matches from another
      level, so GA4 gets one 'level_search_hidden' event (debounced) and you can see how big the problem is.
   Depends on app.js globals: currentLevel, LEVEL_INFO, isLevelFilterActive, setLevel, openLevelSheet, trackEvent. */
(function () {
  'use strict';

  var ACTIVE_KEY = 'wylibrary_last_active';
  var BREAK_MS = 8 * 60 * 60 * 1000;      // away this long = a new study session
  var ASK_MS = 12000;                      // how long the prompt waits before keeping the level
  var wrap = null, pill = null, mainBtn = null, askEl = null, askTimer = null;
  var headerGone = false;

  function levelOn() {
    try { return typeof isLevelFilterActive === 'function' && isLevelFilterActive(); } catch (e) { return false; }
  }
  function info() { try { return LEVEL_INFO[currentLevel]; } catch (e) { return null; } }
  function track(name, params) { try { if (typeof trackEvent === 'function') trackEvent(name, params); } catch (e) {} }
  function reduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // Level only changes what Home and folder pages show.
  function onLibraryView() {
    var h = location.hash || '';
    return h === '' || h === '#' || h === '#/' || h.indexOf('#/folder/') === 0 || h.indexOf('#/file/') === 0;
  }

  /* ---------- 1. The pill ---------- */
  function buildPill() {
    wrap = document.createElement('div');
    wrap.className = 'level-pill-wrap';
    wrap.innerHTML =
      '<div class="level-pill">' +
        '<button type="button" class="level-pill-main"></button>' +
        '<button type="button" class="level-pill-x" aria-label="Show all levels">✕</button>' +
      '</div>';
    pill = wrap.querySelector('.level-pill');
    mainBtn = wrap.querySelector('.level-pill-main');

    mainBtn.addEventListener('click', function () {
      if (typeof openLevelSheet === 'function') openLevelSheet();
      track('level_pill_open', { level: currentLevel });
    });
    wrap.querySelector('.level-pill-x').addEventListener('click', function () {
      track('level_pill_reset', { from: currentLevel });
      if (typeof setLevel === 'function') setLevel('all');
    });

    // Sit right after the offline pill so the two can stack (see the CSS sibling rule).
    var anchor = document.getElementById('offlineBanner');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    else document.body.insertBefore(wrap, document.body.firstChild);
  }

  function refreshPill() {
    if (!wrap) return;
    var i = info();
    var show = levelOn() && !!i && onLibraryView() && headerGone;
    if (show) {
      mainBtn.textContent = i.icon + ' ' + i.short + ' view';
      mainBtn.setAttribute('aria-label', 'Level: ' + i.title + '. Tap to change');
    }
    wrap.classList.toggle('show', show);
  }
  window.refreshLevelPill = refreshPill;

  function watchHeader() {
    var headerTop = document.querySelector('.header-top');
    if ('IntersectionObserver' in window && headerTop) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { headerGone = !en.isIntersecting; });
        refreshPill();
      }, { threshold: 0.15 }).observe(headerTop);
    } else {
      window.addEventListener('scroll', function () {
        headerGone = (window.scrollY || document.documentElement.scrollTop) > 160;
        refreshPill();
      }, { passive: true });
    }
  }

  function watchChanges() {
    // The level button is redrawn whenever the level changes.
    var btn = document.getElementById('levelBtn');
    if (btn && window.MutationObserver) {
      new MutationObserver(refreshPill).observe(btn, { childList: true, attributes: true });
    }
    // Every page change redraws #app.
    var app = document.getElementById('app');
    if (app && window.MutationObserver) new MutationObserver(refreshPill).observe(app, { childList: true });
    window.addEventListener('hashchange', refreshPill);
    window.addEventListener('popstate', refreshPill);
  }

  /* ---------- 2. Ask after a long break ---------- */
  function stamp() { try { localStorage.setItem(ACTIVE_KEY, String(Date.now())); } catch (e) {} }
  function lastActive() { try { return Number(localStorage.getItem(ACTIVE_KEY)) || 0; } catch (e) { return 0; } }

  function splashActive() {
    var el = document.getElementById('splash');
    if (!el || document.documentElement.classList.contains('no-splash')) return false;
    var cs = window.getComputedStyle(el);
    return !(cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0);
  }
  function somethingOnScreen() {
    var im = document.getElementById('installModal');
    var sheet = document.getElementById('levelSheet');
    return document.hidden || splashActive() ||
      !!document.querySelector('.wn-overlay, .xmas-tour, .xmas-card-wrap, #updateToast') ||
      (im && !im.classList.contains('hidden')) || (sheet && !sheet.hidden);
  }

  function closeAsk(reason) {
    if (!askEl) return;
    clearTimeout(askTimer);
    var el = askEl;
    askEl = null;
    el.classList.remove('show');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, reduced() ? 0 : 220);
    if (reason) track('level_break_' + reason, { level: currentLevel });
  }

  function showAsk() {
    var i = info();
    if (askEl || !i || !levelOn()) return;
    askEl = document.createElement('div');
    askEl.className = 'level-ask';
    askEl.setAttribute('role', 'status');
    askEl.innerHTML =
      '<span class="level-ask-text">Still in <b>' + i.icon + ' ' + i.short + '</b> view?</span>' +
      '<span class="level-ask-actions">' +
        '<button type="button" class="level-ask-keep">Keep ' + i.short + '</button>' +
        '<button type="button" class="level-ask-all">Show all</button>' +
      '</span>';
    askEl.querySelector('.level-ask-keep').addEventListener('click', function () { closeAsk('keep'); });
    askEl.querySelector('.level-ask-all').addEventListener('click', function () {
      closeAsk('all');
      if (typeof setLevel === 'function') setLevel('all');
    });
    document.body.appendChild(askEl);
    var el = askEl;
    requestAnimationFrame(function () { el.classList.add('show'); });
    askTimer = setTimeout(function () { closeAsk('timeout'); }, ASK_MS);
    track('level_break_shown', { level: currentLevel });
  }

  function askWhenClear(started) {
    started = started || Date.now();
    if (!levelOn()) return;                                   // they changed it meanwhile
    if (somethingOnScreen()) {
      if (Date.now() - started < 60000) setTimeout(function () { askWhenClear(started); }, 700);
      return;
    }
    setTimeout(showAsk, 500);
  }

  function checkBreak() {
    var last = lastActive();
    if (last && levelOn() && Date.now() - last > BREAK_MS) askWhenClear();
    stamp();
  }

  function trackActivity() {
    var lastWrite = 0;
    function bump() { var t = Date.now(); if (t - lastWrite > 60000) { lastWrite = t; stamp(); } }
    ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, bump, { passive: true, capture: true }); });
    window.addEventListener('scroll', bump, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stamp(); else checkBreak();
    });
    window.addEventListener('pagehide', stamp);
  }

  /* ---------- 3. Measure how often a search hides matches ---------- */
  var hiddenTimer = null;
  window.reportLevelHidden = function (count, kind) {
    clearTimeout(hiddenTimer);                                 // report the final state of the search, not every keystroke
    hiddenTimer = setTimeout(function () {
      track('level_search_hidden', { level: currentLevel, hidden: count, kind: kind });
    }, 1500);
  };

  /* ---------- start ---------- */
  function start() {
    buildPill();
    watchHeader();
    watchChanges();
    refreshPill();
    trackActivity();
    setTimeout(checkBreak, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
