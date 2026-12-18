// Home page: scroll reveal and plan buttons. Menu, cookie notice and the form live in site.js.
(function () {
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.head, .statement p, .svc .card, .compare .col, .steps li, .plan, .founder, .cta-box, .chapter, .life-item, .review')
      .forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  }

  var phone = matchMedia('(max-width: 760px)').matches;

  // Phones get the lighter 540p copies of the reels (about half the size)
  if (phone) document.querySelectorAll('.reel video').forEach(function (v) {
    var src = v.getAttribute('src');
    if (src && /\.mp4$/.test(src) && !/-m\.mp4$/.test(src)) v.src = src.replace(/\.mp4$/, '-m.mp4');
  });

  // Our Work: looping carousel. The middle video is the focus; drag or swipe to spin it,
  // tap a side video, a dot or an arrow to bring it to the middle. Only the middle video plays (muted),
  // and only while on screen; reduced-motion visitors press play themselves.
  var stage = document.querySelector('.reels');
  if (stage) {
    var cards = [].slice.call(stage.querySelectorAll('.reel')), n = cards.length, pos = 0, drag = null, dragged = false, seen = false;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var packed = !still && 'IntersectionObserver' in window;
    if (packed) stage.classList.add('packed');
    // Dots under the videos (tap one to jump to it), with arrows on each end
    var dots = document.createElement('div');
    dots.className = 'reel-dots';
    cards.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show video ' + (i + 1) + ' of ' + n + ': ' + c.querySelector('figcaption b').textContent);
      b.addEventListener('click', function () { go(i); });
      dots.appendChild(b);
    });
    var ctrl = document.createElement('div');
    ctrl.className = 'reel-ctrl';
    var arrow = function (dir, label) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = dir < 0 ? 'prev' : 'next';
      btn.setAttribute('aria-label', label);
      btn.innerHTML = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
      btn.addEventListener('click', function () { pos = Math.round(pos) + dir; render(); });
      return btn;
    };
    ctrl.append(arrow(-1, 'Previous video'), dots, arrow(1, 'Next video'));
    stage.after(ctrl);
    stage.tabIndex = 0;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    stage.setAttribute('aria-label', 'Our work videos. Use the left and right arrow keys to browse.');

    // Shortest way around the loop from the middle to card i: -n/2 .. n/2
    var wrap = function (d) { return ((d % n) + n * 1.5) % n - n / 2; };
    var render = function () {
      var active = ((Math.round(pos) % n) + n) % n;
      cards.forEach(function (c, i) {
        var d = wrap(i - pos), a = Math.abs(d);
        c.style.zIndex = String(10 - Math.round(a * 2));
        if (packed) {
          // Before the burst: a tight, slightly fanned stack in the middle
          c.style.transform = 'translateX(' + d * 5 + '%) scale(.6) rotate(' + d * 5 + 'deg)';
          c.style.opacity = a > 2.5 ? '0' : '1';
          c.style.filter = 'brightness(.7)';
        } else {
          c.style.transform = 'translateX(' + d * 82 + '%) scale(' + Math.max(1 - a * 0.16, 0.5) + ')';
          c.style.opacity = String(Math.max(0, Math.min(1, 1.6 - 0.6 * a)));
          c.style.filter = 'brightness(' + (1 - 0.45 * Math.min(a, 1)) + ')';
          c.style.transitionDelay = stage.classList.contains('burst') ? a * 0.07 + 's' : '';
        }
        c.classList.toggle('on', i === active);
        var v = c.querySelector('video');
        if (!v) return;
        v.controls = i === active;
        if (i === active && seen && !still) v.play().catch(function () {});
        else if (i !== active) v.pause();
      });
      [].forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', String(i === active)); });
    };
    var go = function (i) { pos = Math.round(pos + wrap(i - pos)); render(); };

    stage.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, start: pos, id: e.pointerId, moved: false };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 8) return;
        if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; } // vertical: let the page scroll
        drag.moved = true;
        stage.setPointerCapture(drag.id);
        stage.classList.add('dragging');
      }
      pos = drag.start - dx / (cards[0].offsetWidth * 0.82);
      render();
    });
    var end = function () {
      if (!drag) return;
      if (drag.moved) {
        dragged = true;
        setTimeout(function () { dragged = false; }, 0);
        stage.classList.remove('dragging');
        pos = Math.round(pos);
        render();
      }
      drag = null;
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    // A drag isn't a click; a click on a side video brings it to the middle
    stage.addEventListener('click', function (e) {
      var card = e.target.closest('.reel');
      if (dragged || (card && !card.classList.contains('on'))) {
        e.preventDefault();
        e.stopPropagation();
        if (!dragged && card) go(cards.indexOf(card));
      }
    }, true);
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        pos = Math.round(pos) + (e.key === 'ArrowRight' ? 1 : -1);
        render();
      }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        seen = entries[0].isIntersecting;
        if (!seen) cards.forEach(function (c) { var v = c.querySelector('video'); if (v) v.pause(); });
        if (seen && packed) {
          // First time on screen: burst the stack out into the carousel
          packed = false;
          stage.classList.remove('packed');
          stage.classList.add('burst');
          setTimeout(function () { stage.classList.remove('burst'); render(); }, 1500);
        }
        render();
      }, { threshold: 0.4 }).observe(stage);
    }
    render();
  }

  // Process: the step cards start stacked like a deck and spread into place as you scroll.
  // Computers: the section pins while they spread. Phones: they spread as the list scrolls in.
  var proc = document.getElementById('process');
  var cardsP = proc ? [].slice.call(proc.querySelectorAll('.steps li')) : [];
  if (cardsP.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var pin = document.createElement('div');
    pin.className = 'stack-pin';
    while (proc.firstChild) pin.appendChild(proc.firstChild);
    proc.appendChild(pin);
    proc.classList.add('stack-on');
    var list = proc.querySelector('.steps'), wide = matchMedia('(min-width: 761px)'), spots = [];
    cardsP.forEach(function (c, i) { c.classList.remove('rv'); c.style.zIndex = String(cardsP.length - i); });
    // Where each card sits when spread out, and how far it is from the deck
    var measure = function () {
      cardsP.forEach(function (c) { c.style.transform = 'none'; });
      var w = list.offsetWidth, h = list.offsetHeight;
      spots = cardsP.map(function (c) {
        return {
          x: (w - c.offsetWidth) / 2 - c.offsetLeft,
          y: (wide.matches ? (h - c.offsetHeight) / 2 : 0) - c.offsetTop
        };
      });
      deal();
    };
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    var dealing = false;
    var deal = function () {
      dealing = false;
      var p;
      if (wide.matches) {
        var r = proc.getBoundingClientRect();
        p = -r.top / (r.height - innerHeight);
      } else {
        p = (innerHeight * 0.8 - list.getBoundingClientRect().top) / (innerHeight * 1.1);
      }
      cardsP.forEach(function (c, i) {
        var gap = wide.matches ? 0.07 : 0.12, k = 1 - ease((p - 0.05 - i * gap) / (wide.matches ? 0.6 : 0.5)), s = spots[i];
        if (!s) return;
        c.style.transform = 'translate(' + s.x * k + 'px,' + (s.y + i * 10) * k + 'px) rotate(' + (i - 1.5) * 3 * k + 'deg) scale(' + (1 - i * 0.04 * k) + ')';
      });
    };
    addEventListener('scroll', function () { if (!dealing) { dealing = true; requestAnimationFrame(deal); } }, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    measure();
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
      b.addEventListener('click', function () { show(i); });
      dots.appendChild(b);
    });
    // Arrows on each side of the dots (phones only, like the video carousel)
    var best = 0;
    var show = function (i) {
      var item = items[Math.max(0, Math.min(items.length - 1, i))];
      track.scrollTo({ left: item.offsetLeft - track.offsetLeft - (track.clientWidth - item.offsetWidth) / 2 });
    };
    var ctrl = document.createElement('div');
    ctrl.className = 'reel-ctrl swipe-ctrl';
    var arrow = function (dir) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = dir < 0 ? 'prev' : 'next';
      btn.setAttribute('aria-label', dir < 0 ? 'Previous card' : 'Next card');
      btn.innerHTML = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
      btn.addEventListener('click', function () { show(best + dir); });
      return btn;
    };
    var prevB = arrow(-1), nextB = arrow(1);
    ctrl.append(prevB, dots, nextB);
    track.after(ctrl);
    var mark = function () {
      var mid = track.scrollLeft + track.clientWidth / 2, bestD = Infinity;
      best = 0;
      items.forEach(function (item, i) {
        var d = Math.abs(item.offsetLeft - track.offsetLeft + item.offsetWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      [].forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', String(i === best)); });
      prevB.disabled = best === 0;
      nextB.disabled = best === items.length - 1;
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
