/* Smooth scroll, the exit from the tunnel, reveals and the folder stack. */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasMotion = !reduced && window.gsap && window.ScrollTrigger;
  let lenis = null;

  if (hasMotion) {
    root.classList.add('has-motion');
    gsap.registerPlugin(ScrollTrigger);
    /* A phone's address bar sliding away is not a layout change. */
    ScrollTrigger.config({ ignoreMobileResize: true });

    /* Smooth scroll is for wheels. A finger gets the phone's own scrolling, which nothing can delay. */
    if (window.Lenis && !window.matchMedia('(pointer: coarse)').matches) {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* In-page links travel through the same smooth scroll. */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.8 });
      else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  });

  /* On a phone the player's own buttons would cover the words in a video's cover picture, so they wait
     until it is played. Without this script the video simply keeps its usual controls. */
  if (window.innerWidth < 860 || window.innerHeight < 500) {
    document.querySelectorAll('.explainer__video').forEach(function (video) {
      const frame = document.createElement('div'), play = document.createElement('button');
      const middle = video.dataset.phoneCover || video.classList.contains('explainer__video--tall');
      if (video.dataset.phoneCover) { video.poster = video.dataset.phoneCover; video.style.objectFit = 'cover'; }
      frame.className = 'explainer__frame' + (video.classList.contains('explainer__video--tall') ? ' explainer__frame--tall' : '');
      play.type = 'button';
      play.className = 'explainer__play' + (middle ? ' explainer__play--middle' : '');
      play.setAttribute('aria-label', 'Play video');
      play.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#E9A15B"/><path d="M16 12.5v15l12-7.5z" fill="#0A141B"/></svg>';
      video.before(frame); frame.append(video, play);
      video.controls = false;
      const start = function () { video.controls = true; play.remove(); };
      play.addEventListener('click', function () {
        start(); video.tabIndex = -1; video.focus();
        const begun = video.play(); if (begun) begun.catch(function () {});
      });
      video.addEventListener('play', start, { once: true });
    });
  }

  /* The nav steps aside while reading downwards, so it never sits on top of the text,
     and returns on the way back up. */
  const nav = document.querySelector('.nav');
  const hero = document.querySelector('.hero');
  if (nav) {
    let lastY = window.scrollY;
    const update = function () {
      const y = window.scrollY;
      nav.classList.toggle('nav--over-content', y > window.innerHeight * 0.5);
      if (Math.abs(y - lastY) > 6) {
        nav.classList.toggle('nav--hidden', !nav.classList.contains('nav--stay') && y > lastY && y > window.innerHeight * 0.5);
        lastY = y;
      }
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* Back returns to the exact place on the home page when that is where the visitor came from. */
  const back = document.querySelector('.back');
  if (back) {
    back.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !document.referrer) return;
      const from = new URL(document.referrer);
      if (from.origin === location.origin && !from.pathname.includes('/projects/')) {
        e.preventDefault();
        history.back();
      }
    });
  }

  /* Opening a folder grows a window from it over the project's first view, then hands over
     to the real page. Links with data-hero reveal that page's opening photo in its exact place. */
  let opening = null;
  function openFolder(link, from) {
    const mine = opening = {};
    const rect = from.getBoundingClientRect();
    const stock = getComputedStyle(from).backgroundColor;
    const heroSrc = link.dataset.hero;
    const layer = document.createElement('div');
    layer.className = 'folder-opening' + (heroSrc ? ' doc-head--photo' : '');
    layer.style.backgroundColor = stock;
    layer.setAttribute('aria-hidden', 'true');

    const clone = from.cloneNode(true);
    clone.classList.add('folder-opening__from');
    clone.style.cssText = 'left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px;background-color:' + stock;
    layer.appendChild(clone);

    let photo = null;
    if (heroSrc) {
      photo = new Image();
      photo.className = 'doc-head__photo';
      photo.alt = '';
      photo.src = heroSrc;
      photo.style.opacity = 0;
      layer.appendChild(photo);
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    layer.style.clipPath = 'inset(' + Math.max(rect.top, 0) + 'px ' + (w - rect.right) + 'px ' + Math.max(h - rect.bottom, 0) + 'px ' + rect.left + 'px round 8px)';
    /* The page behind dims, and light crosses the folder as it opens. */
    const dim = document.createElement('div');
    dim.className = 'folder-dim';
    dim.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dim);
    const light = document.createElement('div');
    light.className = 'folder-opening__light';
    layer.appendChild(light);
    document.body.appendChild(layer);
    if (lenis) lenis.stop();

    const run = function () {
      if (opening !== mine) return;
      const tl = mine.tl = gsap.timeline({ onComplete: function () { window.location.href = link.href; } });
      tl.to(layer, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.75, ease: 'expo.inOut' }, 0);
      tl.to(clone, { opacity: 0, y: -26, duration: 0.34, ease: 'power2.in' }, 0);
      tl.to(dim, { opacity: 1, duration: 0.4, ease: 'none' }, 0);
      tl.fromTo(light, { xPercent: -70, opacity: 0 }, { xPercent: 70, duration: 0.75, ease: 'power2.inOut' }, 0);
      tl.to(light, { opacity: 1, duration: 0.3, ease: 'none' }, 0.05);
      tl.to(light, { opacity: 0, duration: 0.25, ease: 'none' }, 0.5);
      if (photo) {
        tl.to(layer, { backgroundColor: 'rgb(10, 20, 27)', duration: 0.38, ease: 'none' }, 0.07);
        tl.to(photo, { opacity: 1, duration: 0.45, ease: 'power1.inOut' }, 0.09);
        tl.fromTo(photo, { scale: 1.07 }, { scale: 1, duration: 0.66, ease: 'power3.out' }, 0.09);
      }
    };
    /* A photo that is not ready yet gets a moment to decode, without making the click feel slow. */
    if (photo && photo.decode) {
      Promise.race([photo.decode().catch(function () {}), new Promise(function (r) { setTimeout(r, 250); })]).then(run);
    } else {
      run();
    }
  }

  document.querySelectorAll('.folder, .next').forEach(function (link) {
    const from = link.querySelector('.folder__front, .next__body');
    const preload = function () { if (link.dataset.hero) new Image().src = link.dataset.hero; };
    link.addEventListener('pointerenter', preload, { once: true });
    link.addEventListener('focus', preload, { once: true });
    link.addEventListener('click', function (e) {
      if (!hasMotion || !from || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      openFolder(link, from);
    });
  });

  /* Coming back from a project restores this page as it was left. */
  window.addEventListener('pageshow', function () {
    /* Back pressed while a folder was still opening: that opening is over. */
    if (opening && opening.tl) opening.tl.kill();
    opening = null;
    document.querySelectorAll('.folder-opening, .folder-dim').forEach(function (l) { l.remove(); });
    if (lenis) lenis.start();
  });

  /* The replay frame takes the height of its content, so it never scrolls inside the page. */
  const replay = document.querySelector('.embed iframe');
  if (replay) {
    const fit = function () {
      try {
        const doc = replay.contentDocument.documentElement;
        const size = function () {
          replay.style.height = doc.scrollHeight + 'px';
          if (hasMotion) ScrollTrigger.refresh();
        };
        replay.style.height = '';
        size();
        new ResizeObserver(function () {
          if (Math.abs(doc.scrollHeight - replay.offsetHeight) > 1) size();
        }).observe(doc);
      } catch (err) { /* Opened from disk: the fixed height in the stylesheet stands. */ }
    };
    replay.addEventListener('load', fit);
  }

  if (!hasMotion) return;

  /* On phones scroll-linked motion stays close behind the finger. */
  const phone = window.innerWidth < 860;
  const follow = phone ? 0.25 : 0.6;

  /* Leaving the tunnel: the whole scene scrolls away at the page's own pace while the flow dims,
     with About directly behind it, so there is never an empty screen between the two. */
  if (hero) {
    gsap.fromTo('.hero__exit', { opacity: 0 }, {
      opacity: 0.75, ease: 'none',
      scrollTrigger: {
        trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
        onUpdate: function (st) {
          if (window.FlowHero) window.FlowHero.setScrollPaused(st.progress > (phone ? 0.6 : 0.97));
        }
      }
    });
  }

  /* Lead sentence in About: words come up to full strength as they are read. */
  document.querySelectorAll('[data-words]').forEach(function (el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.textContent = '';
    const spans = words.map(function (w) {
      const s = document.createElement('span');
      s.textContent = w;
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
      el.appendChild(document.createTextNode(' '));
      return s;
    });
    gsap.fromTo(spans, { opacity: 0.42 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 55%', scrub: follow }
    });
  });

  /* Skills: each rule draws across and its row follows. */
  document.querySelectorAll('[data-row]').forEach(function (el) {
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
      .fromTo(el, { '--drawn': 0 }, { '--drawn': 1, duration: 1.1, ease: 'expo.out' }, 0)
      .from(el.children, { y: 14, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'expo.out' }, 0.08);
  });

  /* Section titles are uncovered from below their own baseline; everything else rises a little. */
  document.querySelectorAll('.section-title, .doc__part-title, .contact__line').forEach(function (el) {
    gsap.fromTo(el, { yPercent: 40, clipPath: 'inset(-10% -4% 100% -4%)' }, {
      yPercent: 0, clipPath: 'inset(-10% -4% -30% -4%)', duration: 1.2, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true }
    });
  });
  document.querySelectorAll('[data-rise]:not(.section-title):not(.contact__line)').forEach(function (el) {
    gsap.from(el, {
      y: 22, opacity: 0, duration: 0.9, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });

  /* Folder stack */
  const section = document.querySelector('.folders');
  if (section) {
    const folders = gsap.utils.toArray('.folders .folder');
    const mm = gsap.matchMedia();

    mm.add('(min-width: 860px) and (min-height: 500px)', function () {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true
        },
        defaults: { ease: 'power2.out' }
      });
      /* The first folder is already in place when the section arrives, so the Projects link
         never lands on an empty stage. The others slide in over it. */
      const settled = [0];
      folders.forEach(function (f, i) {
        if (i === 0) return;
        const at = 0.5 + (i - 1) * 1.6;
        tl.fromTo(f, { y: function () { return window.innerHeight; }, rotationX: -7 }, { y: 0, rotationX: 0, duration: 1 }, at);
        /* The folder underneath falls into shadow as it is covered, and the line drawing on this one is uncovered. */
        tl.fromTo(folders[i - 1], { '--shade': 0 }, { '--shade': 0.55, duration: 0.8, ease: 'none' }, at + 0.1);
        const sketch = f.querySelector('svg.folder__art, .folder__art svg');
        if (sketch) tl.fromTo(sketch, { clipPath: 'inset(-6% 100% -6% -2%)' }, { clipPath: 'inset(-6% -2% -6% -2%)', duration: 0.55, ease: 'power1.inOut' }, at + 0.45);
        settled[i] = at + 1;
      });
      tl.to({}, { duration: 0.8 });

      /* Keyboard users land on a folder that has not slid in yet: bring it in. */
      const onFocus = [];
      folders.forEach(function (f, i) {
        const fn = function () {
          const st = tl.scrollTrigger;
          const at = st.start + (st.end - st.start) * (settled[i] / tl.duration());
          if (window.scrollY < at) {
            if (lenis) lenis.scrollTo(at, { duration: 1 });
            else window.scrollTo(0, at);
          }
        };
        f.addEventListener('focus', fn);
        onFocus.push([f, fn]);
      });
      return function () {
        onFocus.forEach(function (p) { p[0].removeEventListener('focus', p[1]); });
      };
    });

  }

  /* Formula Student: the opening photo settles slowly as the page starts to move. */
  const headPhoto = document.querySelector('.doc-head__photo');
  if (headPhoto && !phone && window.innerHeight >= 500) {
    gsap.to(headPhoto, {
      yPercent: 5, scale: 1.06, transformOrigin: '50% 100%', ease: 'none',
      scrollTrigger: { trigger: '.doc-head--photo', start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  /* The three events run sideways while the section is pinned. */
  const events = document.querySelector('.events');
  if (events) {
    gsap.matchMedia().add('(min-width: 860px) and (min-height: 500px)', function () {
      const track = events.querySelector('.events__track');
      const tl = gsap.timeline({
        scrollTrigger: { trigger: events, start: 'top top', end: 'bottom bottom', scrub: follow, invalidateOnRefresh: true },
        defaults: { ease: 'none' }
      })
        .to(track, { x: function () { return window.innerWidth - track.scrollWidth; }, duration: 1 }, 0)
        .to('.events__progress span', { scaleX: 1, duration: 1 }, 0);
      /* Each photo drifts inside its frame, as if seen through a window, and its result follows it in. */
      events.querySelectorAll('.event').forEach(function (event, i) {
        tl.fromTo(event.querySelector('img'), { scale: 1.12, xPercent: -2.9 * i }, { scale: 1.12, xPercent: 5.8 - 2.9 * i, duration: 1 }, 0);
        if (i) tl.fromTo(event.querySelectorAll('figcaption span'), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.04, ease: 'power2.out' }, i * 0.5 - 0.3);
      });
    });
  }

  /* The wide photo settles back as it passes, and the others open like a shutter. */
  const wide = document.querySelector('.bleed__frame img');
  if (wide && !phone) {
    gsap.fromTo(wide, { scale: 1.16, yPercent: -4 }, { scale: 1.02, yPercent: 1, ease: 'none', scrollTrigger: { trigger: wide.parentNode, start: 'top bottom', end: 'bottom top', scrub: follow } });
  }
  document.querySelectorAll('.doc-fig[data-rise] img').forEach(function (img) {
    gsap.fromTo(img, { clipPath: 'inset(12% 9% 12% 9%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: img.parentNode, start: 'top 88%', once: true }
    });
  });

  /* The correlation loop: a light runs round it, and each step brightens as it arrives. */
  const loop = document.querySelector('.loop');
  if (loop) {
    const path = loop.querySelector('.loop__way'), trail = loop.querySelector('.loop__trail'), spark = loop.querySelector('.loop__spark');
    const nodes = loop.querySelectorAll('.loop__node'), length = path.getTotalLength(), TAIL = 90;
    const places = [0, 280, 574, 983].map(function (v) { return v / 1406 * length; });
    const run = { at: 0 };
    trail.style.strokeDasharray = TAIL + ' ' + (length - TAIL);
    gsap.to(run, {
      at: length, duration: 9, ease: 'none', repeat: -1,
      onUpdate: function () {
        const p = path.getPointAtLength(run.at);
        spark.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
        trail.style.strokeDashoffset = TAIL - run.at;
        nodes.forEach(function (n, i) { let d = Math.abs(run.at - places[i]); d = Math.min(d, length - d); n.style.setProperty('--lit', Math.exp(-d * d / 9000).toFixed(3)); });
      },
      scrollTrigger: { trigger: loop, start: 'top bottom', end: 'bottom top', toggleActions: 'play pause resume pause' }
    });
  }

  /* The next folder rises from the bottom of each project page. */
  const next = document.querySelector('.next');
  if (next) {
    gsap.from(next, {
      y: 60, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: next, start: 'top 100%', once: true }
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
