// Brine Creative: small, dependency-free site script.
// Google Analytics and the Meta Pixel load ONLY after the visitor clicks Accept,
// and never when the browser sends a Global Privacy Control signal.
(function () {
  document.documentElement.classList.add('js');

  // >>> Paste your IDs here. While both are empty, nothing loads and no notice shows.
  var GA_ID = 'G-FE8EQ3X87P';      // Google Analytics 4 Measurement ID, like 'G-XXXXXXXXXX'
  var PIXEL_ID = '1167517992469722';   // Meta Pixel ID, a 15-16 digit number
  var CONSENT_KEY = 'brine-consent';

  // Mobile menu
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && nav.classList.contains('open')) menuBtn.click();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { menuBtn.click(); menuBtn.focus(); }
    });
  }

  // The brine line fills once, on first view
  var fills = document.querySelectorAll('.brine.rise');
  if (fills.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.6 });
      fills.forEach(function (el) { io.observe(el); });
    } else {
      fills.forEach(function (el) { el.classList.add('in'); });
    }
  }

  // Cookie consent. Nothing non-essential loads until the visitor accepts.
  var notice = document.getElementById('cookie-notice');
  var tracking = !!(GA_ID || PIXEL_ID);
  var gpc = navigator.globalPrivacyControl === true;
  function getConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) { /* storage blocked: asked again next visit */ } }
  var loaded = false;
  function loadTracking() {
    if (loaded || gpc) return;
    loaded = true;
    if (GA_ID) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA_ID);
    }
    if (PIXEL_ID) {
      /* Standard Meta Pixel loader */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('set', 'autoConfig', false, PIXEL_ID); // don't auto-collect form fields or button text
      window.fbq('init', PIXEL_ID);
      window.fbq('track', 'PageView');
    }
    // A booking request just went through: count it as a lead
    if (document.body.dataset.page === 'thanks') {
      if (window.gtag) window.gtag('event', 'generate_lead');
      if (window.fbq) window.fbq('track', 'Lead');
    }
  }
  function clearTrackingCookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^(_ga|_gid|_fbp|_fbc)/.test(name)) {
        [location.hostname, '.' + location.hostname.replace(/^www\./, '')].forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/; domain=' + d;
        });
        document.cookie = name + '=; Max-Age=0; path=/';
      }
    });
  }
  if (notice) {
    if (!tracking) {
      document.querySelectorAll('[data-open-notice]').forEach(function (b) { b.hidden = true; });
    } else {
      var choice = getConsent();
      if (choice === 'granted') loadTracking();
      else if (!choice && !gpc) notice.hidden = false;
      notice.querySelectorAll('[data-consent]').forEach(function (b) {
        b.addEventListener('click', function () {
          var was = getConsent();
          setConsent(b.dataset.consent);
          notice.hidden = true;
          if (b.dataset.consent === 'granted') loadTracking();
          else if (was === 'granted') { clearTrackingCookies(); location.reload(); }
        });
      });
      document.querySelectorAll('[data-open-notice]').forEach(function (b) {
        b.addEventListener('click', function () {
          notice.hidden = false;
          notice.querySelector('[data-consent]').focus();
        });
      });
    }
  }

  // Booking form: validates, then posts to FormSubmit, which emails us the request and emails the visitor a copy.
  var form = document.getElementById('book-form');
  if (!form) return;
  var status = document.getElementById('form-status');

  function setError(input, msg) {
    var err = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg || '';
  }

  // One question at a time, with a progress bar. Without JS, every step shows as one long form.
  var steps = [].slice.call(form.querySelectorAll('.step'));
  var back = form.querySelector('.ms-back'), next = form.querySelector('.ms-next'), sendBtn = form.querySelector('.ms-send');
  var current = 0;
  function goTo(i, focus) {
    current = Math.max(0, Math.min(i, steps.length - 1));
    steps.forEach(function (s, n) { s.classList.toggle('on', n === current); });
    var last = current === steps.length - 1, auto = steps[current].hasAttribute('data-auto');
    back.hidden = current === 0;
    // Quick-pick steps move on by themselves when tapped; Continue appears once something is picked
    next.hidden = last || (auto && !steps[current].querySelector('input:checked'));
    sendBtn.hidden = !last;
    if (auto) next.firstChild.textContent = 'Continue ';
    else if (!last) next.firstChild.textContent = steps[current].querySelector('input[type=checkbox]:checked') || steps[current].querySelector('input[type=text]') ? 'Continue ' : 'Skip ';
    var pct = Math.round((current + 1) / steps.length * 100);
    document.getElementById('ms-fill').style.transform = 'scaleX(' + pct / 100 + ')';
    document.getElementById('ms-count').textContent = 'Step ' + (current + 1) + ' of ' + steps.length;
    document.getElementById('ms-pct').textContent = pct + '%';
    if (focus) steps[current].querySelector('legend').focus({ preventScroll: true });
    saveForm();
  }
  // Remember answers on this device for 7 days, so a visitor who leaves halfway can pick up where they left off.
  // Consent checkboxes are never saved. Cleared as soon as the request is sent.
  var SAVE_KEY = 'brine-form', restoring = false;
  function saveForm() {
    if (restoring || !steps.length) return;
    try {
      var d = { s: current, t: Date.now(), v: {} }, any = false;
      [].forEach.call(form.elements, function (el) {
        if (!el.name || el.name.charAt(0) === '_' || el.type === 'hidden' || el.type === 'submit' || el.type === 'button') return;
        if (el.type === 'radio') { if (el.checked) { d.v[el.name] = el.value; any = true; } }
        else if (el.type === 'checkbox') { if (el.checked && el.name.indexOf('addon_') === 0) { d.v[el.name] = el.value; any = true; } }
        else if (el.value.trim()) { d.v[el.name] = el.value; any = true; }
      });
      if (any) localStorage.setItem(SAVE_KEY, JSON.stringify(d)); else localStorage.removeItem(SAVE_KEY);
    } catch (err) { /* storage blocked: nothing saved */ }
  }
  function clearSaved() { try { localStorage.removeItem(SAVE_KEY); } catch (err) {} }
  function restoreForm() {
    try {
      var d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!d || !d.v || Date.now() - d.t > 7 * 864e5) { clearSaved(); return 0; }
      restoring = true;
      Object.keys(d.v).forEach(function (n) {
        var el = form.elements[n];
        if (!el) return;
        if (el.length !== undefined && el[0] && el[0].type === 'radio') [].forEach.call(el, function (r) { r.checked = r.value === d.v[n]; });
        else if (el.type === 'checkbox') el.checked = true;
        else el.value = d.v[n];
      });
      restoring = false;
      var note = document.getElementById('ms-resume');
      if (note) note.hidden = false;
      return Math.max(0, Math.min(d.s || 0, steps.length - 1));
    } catch (err) { restoring = false; return 0; }
  }
  form.addEventListener('input', saveForm);
  form.addEventListener('change', saveForm);

  form.goToStepOf = function (el) { var i = steps.indexOf(el.closest('.step')); if (i >= 0) goTo(i); };
  if (steps.length) {
    form.classList.add('ms');
    goTo(restoreForm());
    var restart = document.getElementById('ms-restart');
    if (restart) restart.addEventListener('click', function () {
      clearSaved(); form.reset(); document.getElementById('ms-resume').hidden = true; goTo(0, true);
    });
    back.addEventListener('click', function () { goTo(current - 1, true); });
    next.addEventListener('click', function () {
      var biz = steps[current].querySelector('#f-business');
      if (biz && !biz.value.trim()) { setError(biz, 'Enter your business name.'); biz.focus(); return; }
      goTo(current + 1, true);
    });
    var tapped = 0;
    form.addEventListener('pointerdown', function () { tapped = Date.now(); });
    form.addEventListener('click', function (e) {
      // A tap or click on a choice (even one already picked) advances; arrow keys only select
      var step = e.target.closest && e.target.closest('.step');
      if (e.target.type === 'radio' && step && step.hasAttribute('data-auto') && Date.now() - tapped < 1000) {
        var at = current;
        setTimeout(function () { if (current === at) goTo(current + 1, true); }, 250);
      }
    });
    form.addEventListener('change', function (e) {
      var step = e.target.closest('.step');
      if (step && !step.querySelector('#f-privacy')) goTo(current);
    });
    form.addEventListener('keydown', function (e) {
      // Enter in a text box moves to the next question instead of sending early
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && current < steps.length - 1) { e.preventDefault(); next.click(); }
    });
  }

  form.addEventListener('submit', function (e) {
    var f = form.elements;
    var firstBad = null;
    var checks = [
      [f.name, !f.name.value.trim(), 'Enter your name.'],
      [f.business, !f.business.value.trim(), 'Enter your business name.'],
      [f.email, !f.email.value.trim() || !f.email.checkValidity(), 'Enter an email we can reply to, like you@yourbusiness.com.'],
      [f.privacy, !f.privacy.checked, 'Please confirm you have read the Privacy Policy so we can reply.'],
      [f.adult, !f.adult.checked, 'This form is for adults booking for a business. Please confirm you are 18 or older.']
    ];
    checks.forEach(function (c) {
      setError(c[0], c[1] ? c[2] : '');
      if (c[1] && !firstBad) firstBad = c[0];
    });
    if (firstBad) {
      e.preventDefault();
      status.hidden = false;
      status.dataset.kind = 'error';
      status.textContent = 'A few details are missing. Check the highlighted fields.';
      if (form.goToStepOf) form.goToStepOf(firstBad);
      firstBad.focus();
      return;
    }

    // Send in the background so the visitor never leaves our site. The visitor is CC'd, so they get a copy.
    e.preventDefault();
    var btn = form.querySelector('button[type="submit"]');
    var data = Object.fromEntries(new FormData(form));
    // Fold the quick-pick answers into the message so they show up in every email
    var picks = [['Business type', data.industry], ['Main goal', data.goal]].filter(function (p) { return p[1]; })
      .map(function (p) { return p[0] + ': ' + p[1]; }).join('\n');
    if (picks) data.message = picks + (data.message ? '\n\n' + data.message : '');
    data.package = data.package || 'Not sure yet, help me choose';
    data._subject = 'Brine Creative consult request: ' + data.business;
    data._cc = data.email;
    btn.disabled = true;
    status.hidden = false;
    status.dataset.kind = 'ok';
    status.textContent = 'Sending your request...';

    // >>> Paste the Google Calendar appointment schedule link here (the full
    // calendar.google.com/calendar/appointments/schedules/... address). Empty = go straight to thanks.html.
    var BOOKING_URL = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3xRc2eVDtz-wV_3p-WU17BJH61Oa49qPnMDVdM-1oRIXl4uHV5vA1BvluJANTBQW3NuBugEj_F';
    function showBooking() {
      clearSaved();
      var panel = document.getElementById('book-next');
      if (!BOOKING_URL || !panel) { window.location.href = 'thanks.html'; return; }
      try {
        panel.querySelector('iframe').src = BOOKING_URL + (BOOKING_URL.indexOf('?') < 0 ? '?' : '&') + 'gv=true';
        form.classList.add('booking');
        panel.hidden = false;
        panel.querySelector('h3').focus({ preventScroll: true });
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) { window.location.href = 'thanks.html'; }
    }

    // >>> Paste the Google Apps Script web app URL here (see google-form-mailer.gs). Empty = use FormSubmit.
    var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwJNkupeDy4ooZUXIi6_1I7VUnSX8MhSbO5boVh7E5vx67xWGhakM05u5pyI2cGjO1EDw/exec';
    var send = SCRIPT_URL
      // text/plain body keeps it a "simple" request, so no CORS preflight to Google
      ? fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify(data) })
      : fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(data),
          signal: AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined
        });
    send
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (String(res.success) !== 'true') throw new Error(res.message || 'not sent');
        showBooking();
      })
      .catch(function () {
        // Background send failed (slow reply, ad blocker, flaky network). Fall back to a normal
        // form post so the request still reaches us; FormSubmit then sends the visitor to thanks.html.
        status.textContent = 'Still sending...';
        clearSaved();
        [['_subject', data._subject], ['_cc', data._cc], ['_next', new URL('thanks.html', location.href).href]].forEach(function (p) {
          var input = form.querySelector('input[name="' + p[0] + '"]') || form.appendChild(Object.assign(document.createElement('input'), { type: 'hidden', name: p[0] }));
          input.value = p[1];
        });
        HTMLFormElement.prototype.submit.call(form);
      });
  });

  form.addEventListener('input', function (e) {
    if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target, '');
  });
})();
