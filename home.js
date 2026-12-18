// Home page: scroll reveal and plan buttons. Menu, cookie notice and the form live in site.js.
(function () {
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.head, .reel, .statement p, .svc .card, .compare .col, .steps li, .plan, .founder, .cta-box, .chapter, .life-item, .review')
      .forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  }

  var phone = matchMedia('(max-width: 760px)').matches;

  // Phones get the lighter 540p copies of the reels (about half the size)
  if (phone) document.querySelectorAll('.reel video').forEach(function (v) {
    var src = v.getAttribute('src');
    if (src && /\.mp4$/.test(src) && !/-m\.mp4$/.test(src)) v.src = src.replace(/\.mp4$/, '-m.mp4');
  });

  // Reels autoplay (muted) while on screen and pause when scrolled away.
  // Skipped for visitors who ask for reduced motion; they can press play themselves.
  var reels = document.querySelectorAll('.reel video');
  if (reels.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) en.target.play().catch(function () {});
        else en.target.pause();
      });
    }, { threshold: 0.5 });
    reels.forEach(function (v) { vo.observe(v); });
  }

  // Our Work arrows scroll the reel row one video at a time
  var row = document.querySelector('.reels'), nav = document.querySelector('.reels-nav');
  if (row && nav) {
    var prev = nav.querySelector('.prev'), next = nav.querySelector('.next');
    var step = function () { var r = row.querySelector('.reel'); return r ? r.offsetWidth + 20 : row.clientWidth; };
    var sync = function () {
      prev.disabled = row.scrollLeft < 5;
      next.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 5;
      nav.hidden = row.scrollWidth <= row.clientWidth + 5;
    };
    prev.addEventListener('click', function () { row.scrollBy({ left: -step() }); });
    next.addEventListener('click', function () { row.scrollBy({ left: step() }); });
    row.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
  }

  // Add-on buttons tick the matching checkbox in the form
  document.querySelectorAll('[data-addon]').forEach(function (a) {
    a.addEventListener('click', function () {
      var box = document.getElementById(a.dataset.addon);
      if (box) box.checked = true;
    });
  });

  // Plan buttons pre-select the matching package in the form
  document.querySelectorAll('[data-package]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = document.querySelector('#book-form input[name="package"][value="' + a.dataset.package + '"]');
      if (r) r.checked = true;
    });
  });
  // Dots under the swipeable plans and add-ons (phones)
  document.querySelectorAll('[data-swipe]').forEach(function (track) {
    var items = [].slice.call(track.children);
    if (items.length < 2) return;
    var dots = document.createElement('div');
    dots.className = 'dots';
    items.forEach(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show card ' + (i + 1) + ' of ' + items.length);
      b.addEventListener('click', function () {
        track.scrollTo({ left: item.offsetLeft - track.offsetLeft - (track.clientWidth - item.offsetWidth) / 2 });
      });
      dots.appendChild(b);
    });
    track.after(dots);
    var mark = function () {
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bestD = Infinity;
      items.forEach(function (item, i) {
        var d = Math.abs(item.offsetLeft - track.offsetLeft + item.offsetWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      [].forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', String(i === best)); });
    };
    track.addEventListener('scroll', mark, { passive: true });
    mark();
  });

  // Sticky Call / Book bar steps aside while the booking form is on screen
  var bar = document.getElementById('mbar'), contact = document.getElementById('contact');
  if (bar && contact && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      bar.classList.toggle('away', entries[0].isIntersecting);
    }, { threshold: 0.15 }).observe(contact);
  }

  // Back to top appears after a few screens of scrolling
  var top = document.getElementById('totop');
  if (top) {
    var check = function () { top.hidden = window.scrollY < 1600; };
    addEventListener('scroll', check, { passive: true });
    check();
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      var brand = document.querySelector('.brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  // FAQ search: filters the questions as you type
  var q = document.getElementById('faq-q');
  if (q) {
    var items2 = [].slice.call(document.querySelectorAll('.faq details'));
    var empty = document.getElementById('faq-empty');
    q.addEventListener('input', function () {
      var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
      items2.forEach(function (d) {
        var text = d.textContent.toLowerCase();
        var hit = words.every(function (w) { return text.indexOf(w) >= 0; });
        d.hidden = !hit;
        if (hit) shown++;
      });
      empty.hidden = shown > 0;
    });
  }
})();
