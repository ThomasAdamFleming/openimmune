/* ============================================================================
   OpenImmune  -  script.js
   Progressive enhancement only. The site is fully readable without JavaScript.
   Every motion effect is calm by default and respects prefers-reduced-motion.
   ----------------------------------------------------------------------------
   1. Header background on scroll
   2. Mobile navigation
   3. Scroll reveals + kinetic headings (single observer)
   4. Scroll-progress signal bar
   5. Pointer parallax (hero) and card spotlight
   6. Contact form (Web3Forms)
   7. Structure field: the light that travels down the molecule on scroll
   8. Hero film (the fallback for module 9)
   9. Live constellation: the home hero's antibody, drawn on a canvas
   ========================================================================== */
(function () {
  "use strict";

  var mqReduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)");
  var prefersReduced = mqReduced && mqReduced.matches;

  var mqFine = window.matchMedia &&
    window.matchMedia("(hover: hover) and (pointer: fine)");
  var finePointer = mqFine && mqFine.matches;

  var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };

  /* --------------------------------------------------------------------------
     1. Header: add a background once the page is scrolled
     ------------------------------------------------------------------------ */
  var header = document.getElementById("siteHeader");
  if (header && !header.classList.contains("is-scrolled")) {
    var onHeaderScroll = function () {
      if (window.scrollY > 24) header.classList.add("is-scrolled");
      else header.classList.remove("is-scrolled");
    };
    onHeaderScroll();
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
  }

  /* --------------------------------------------------------------------------
     2. Mobile navigation toggle
     ------------------------------------------------------------------------ */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("primaryNav");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (!open) {
        nav.querySelectorAll("[data-nav-group].is-open").forEach(function (g) {
          g.classList.remove("is-open");
          var b = g.querySelector(".nav-group__toggle");
          if (b) b.setAttribute("aria-expanded", "false");
        });
      }
    };
    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
  }

  /* --------------------------------------------------------------------------
     3a. Kinetic headings: split into word-spans so they can rise in sequence.
         Runs before observing. Skipped entirely for reduced motion.
     ------------------------------------------------------------------------ */
  if (!prefersReduced) {
    var kinetics = document.querySelectorAll(".kinetic");
    kinetics.forEach(function (el) {
      // Only split plain-text headings; skip if it already holds markup.
      if (el.querySelector("*")) return;
      var words = el.textContent.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      var i = 0;
      words.forEach(function (chunk) {
        if (/^\s+$/.test(chunk)) {
          frag.appendChild(document.createTextNode(chunk));
        } else if (chunk.length) {
          var span = document.createElement("span");
          span.className = "word";
          span.style.setProperty("--i", i++);
          span.textContent = chunk;
          frag.appendChild(span);
        }
      });
      el.textContent = "";
      el.appendChild(frag);
    });
  }

  /* --------------------------------------------------------------------------
     3b. Scroll reveals + kinetic + dimension ticks (single observer).
         Elements are only hidden when JS is present, so if anything here fails
         the content is still fully visible.
     ------------------------------------------------------------------------ */
  var revealEls = document.querySelectorAll(".reveal, .reveal-stagger, .kinetic, .dimension");
  if (revealEls.length) {
    if (prefersReduced || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* --------------------------------------------------------------------------
     4. Scroll-progress signal bar
     ------------------------------------------------------------------------ */
  var progress = document.querySelector(".scroll-progress");
  if (progress) {
    var ticking = false;
    var updateProgress = function () {
      var doc = document.documentElement;
      var max = (doc.scrollHeight - doc.clientHeight) || 1;
      var ratio = Math.min(1, Math.max(0, window.scrollY / max));
      progress.style.transform = "scaleX(" + ratio + ")";
      ticking = false;
    };
    var onProgressScroll = function () {
      if (!ticking) { ticking = true; raf(updateProgress); }
    };
    updateProgress();
    window.addEventListener("scroll", onProgressScroll, { passive: true });
    window.addEventListener("resize", onProgressScroll, { passive: true });
  }

  /* --------------------------------------------------------------------------
     5a. Pointer parallax on the hero: the aperture and field lean gently
         towards the cursor. Fine pointers only, and never under reduced motion.
     ------------------------------------------------------------------------ */
  var hero = document.querySelector(".hero");
  if (hero && finePointer && !prefersReduced) {
    var pending = false, px = 0, py = 0;
    var applyParallax = function () {
      hero.style.setProperty("--px", px.toFixed(3));
      hero.style.setProperty("--py", py.toFixed(3));
      pending = false;
    };
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - 0.5) * 2;   // -1 .. 1
      py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!pending) { pending = true; raf(applyParallax); }
    });
    hero.addEventListener("pointerleave", function () {
      px = 0; py = 0; raf(applyParallax);
    });
  }

  /* --------------------------------------------------------------------------
     5b. Card spotlight: a soft aurora glow follows the cursor across cards.
     ------------------------------------------------------------------------ */
  if (finePointer && !prefersReduced) {
    var spotlit = document.querySelectorAll(".card, .member, .matter-card, .matter-lead, .impact-card, .stat, .phase, .topic-nav a");
    spotlit.forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* --------------------------------------------------------------------------
     5c. "Why this matters" dropdown. On desktop, hover and focus-within open it
         via CSS; the chevron toggles it for touch and keyboard. Closes on
         Escape and on an outside click.
     ------------------------------------------------------------------------ */
  var navGroups = document.querySelectorAll("[data-nav-group]");
  navGroups.forEach(function (group) {
    var gBtn = group.querySelector(".nav-group__toggle");
    if (!gBtn) return;
    var setGroupOpen = function (open) {
      group.classList.toggle("is-open", open);
      gBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    gBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      setGroupOpen(!group.classList.contains("is-open"));
    });
    group.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && group.classList.contains("is-open")) {
        setGroupOpen(false);
        gBtn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!group.contains(e.target)) setGroupOpen(false);
    });
  });

  /* --------------------------------------------------------------------------
     5d. Figures that count up once, when they scroll into view: the evidence
         stats on "Why this matters", and the Phase I funding meter on the home
         page. The final value is already in the HTML, so without JS nothing is
         lost, and the bar itself fills through CSS off the reveal observer.
     ------------------------------------------------------------------------ */
  var animateCount = function (el) {
    var raw = el.getAttribute("data-to");
    var target = parseFloat(raw);
    if (isNaN(target)) return;
    var node = el.firstChild;                       // leading text node holds the number
    if (!node || node.nodeType !== 3) return;
    var decimals = (raw.split(".")[1] || "").length;
    var dur = 1100, start = null;
    var easeOutCubic = function (t) { return 1 - Math.pow(1 - t, 3); };
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      node.nodeValue = (target * easeOutCubic(p)).toFixed(decimals);
      if (p < 1) raf(step);
      else node.nodeValue = target.toFixed(decimals);
    };
    raf(step);
  };
  var counters = document.querySelectorAll(".stat__num[data-to], .phase__value[data-to]");
  if (counters.length && !prefersReduced && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        cio.unobserve(entry.target);
        animateCount(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* --------------------------------------------------------------------------
     6. Contact form (Web3Forms)
        Without JS the form posts straight to Web3Forms and the browser lands on
        thank-you.html, which is what the hidden "redirect" field is for. With JS
        we submit in the background and report status inline, so the redirect
        field is stripped from the payload before sending.
     ------------------------------------------------------------------------ */
  var form = document.getElementById("contactForm");
  var status = document.getElementById("formStatus");
  if (form && status) {
    var setStatus = function (state, message) {
      status.setAttribute("data-state", state);
      status.textContent = message;
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var endpoint = (form.getAttribute("action") || "").trim();
      if (!endpoint) {
        setStatus("info", "The contact form is being connected. Please check back shortly.");
        return;
      }

      var payload = new FormData(form);
      payload.delete("redirect");

      var btn = form.querySelector("button[type=submit]");
      if (btn) btn.disabled = true;
      setStatus("info", "Sending\u2026");

      fetch(endpoint, {
        method: "POST",
        body: payload,
        headers: { "Accept": "application/json" }
      })
        .then(function (response) {
          return response.json().catch(function () { return null; }).then(function (data) {
            var ok = response.ok && (!data || data.success !== false);
            if (ok) {
              form.reset();
              setStatus("success", "Thank you. Your message has been sent, and we will be in touch.");
              /* Count the enquiry in analytics. Most submissions never reach
                 thank-you.html, because with JS the confirmation appears in
                 place, so the page view alone would miss them. Guarded, so a
                 blocked or unloaded tag cannot break the form. */
              if (typeof window.gtag === "function") {
                window.gtag("event", "contact_submit");
              }
            } else {
              /* Web3Forms returns { success: false, message: "..." }. That text is
                 for diagnosis, not for visitors, so it goes to the console only. */
              if (data && data.message && window.console && console.warn) {
                console.warn("Contact form: " + data.message);
              }
              setStatus("error", "Something went wrong. Please try again, or write to us another way.");
            }
          });
        })
        .catch(function () {
          setStatus("error", "Something went wrong sending your message. Please try again in a moment.");
        })
        .then(function () {
          if (btn) btn.disabled = false;
        });
    });
  }

  /* --------------------------------------------------------------------------
     7. Structure field: a soft light travels down the complex as the page is
        read, and the form itself counter-drifts a little for depth. Both are
        transforms on a single element, set from one rAF-throttled scroll
        handler, so the cost is a compositor operation rather than a repaint.
        Without JS, and under reduced motion, the light simply holds still
        near the top of the view, which is what the CSS default gives.
     ------------------------------------------------------------------------ */
  var structure = document.querySelector(".structure");
  var beam = structure && structure.querySelector(".structure__beam");
  if (structure && beam && !prefersReduced) {
    var sTicking = false;
    /* Where the home hero carries its own film, the structure waits fully
       out of view until the reader scrolls past it. */
    var structFloor = document.querySelector(".hero--film") ? 0 : 0.3;
    var vh = window.innerHeight || 800;
    var beamH = vh * 0.62;

    var measureStructure = function () {
      vh = window.innerHeight || 800;
      beamH = beam.offsetHeight || vh * 0.62;
    };

    var updateStructure = function () {
      var doc = document.documentElement;
      var max = (doc.scrollHeight - doc.clientHeight) || 1;
      var ratio = Math.min(1, Math.max(0, window.scrollY / max));
      /* The light enters from above the fold and leaves below it, once across
         the whole document, however long the page is. */
      structure.style.setProperty("--lit",
        (ratio * (vh + beamH) - beamH).toFixed(1) + "px");
      structure.style.setProperty("--struct-drift",
        (ratio * vh * -0.05).toFixed(1) + "px");
      /* Hold the layer back over the first screen, so a hero keeps its own
         luminous moment and the structure rises into the page behind it. */
      var entered = Math.min(1, window.scrollY / (vh * 0.9));
      structure.style.setProperty("--struct-in",
        (structFloor + (1 - structFloor) * entered).toFixed(3));
      sTicking = false;
    };

    var onStructureScroll = function () {
      if (!sTicking) { sTicking = true; raf(updateStructure); }
    };

    measureStructure();
    updateStructure();
    window.addEventListener("scroll", onStructureScroll, { passive: true });
    window.addEventListener("resize", function () {
      measureStructure();
      onStructureScroll();
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     8. HERO FILM  (the fallback)
        The looping film of the same antibody. It runs only where the live
        constellation (module 9) cannot start: no canvas support, or the
        points file fails to load. Nothing is downloaded until this runs: the
        landscape or the portrait cut is chosen by viewport, and under reduced
        motion or a data-saver connection a poster stands in. The film pauses
        whenever the hero is off screen or the tab hidden, and if the browser
        refuses to play it, the poster returns.
     ------------------------------------------------------------------------ */
  function startHeroFilm() {
    var film = document.querySelector(".hero__video");
    if (!film) { return; }
    var conn = navigator.connection || {};
    var lean = prefersReduced || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
    /* The landscape cut sits beside the words on wide screens; everywhere else
       the portrait cut runs behind them. styles.css (section 26) uses the
       same query, so the film and the layout always agree. */
    var small = !window.matchMedia("(min-width: 1000px) and (min-aspect-ratio: 1/1)").matches;
    var filmPoster = (small && film.getAttribute("data-poster-small")) || film.getAttribute("data-poster");
    if (lean) {
      film.setAttribute("poster", filmPoster);
      film.classList.add("is-still");
      return;
    }
    var filmVisible = true;
    var filmBlocked = false;
    /* Fall back to the still: drop the source so nothing more downloads,
       and put the poster back, which load() makes the browser show. */
    var showStill = function () {
      filmBlocked = true;
      film.pause();
      film.removeAttribute("src");
      film.setAttribute("poster", filmPoster);
      film.load();
      film.classList.remove("is-playing");
      film.classList.add("is-still");
    };
    var playFilm = function () {
      if (filmBlocked) { return; }
      var p = film.play();
      if (p && p.catch) {
        p.catch(function (err) {
          /* A pause that interrupts play is routine; a refusal is not. */
          if (err && err.name === "AbortError") { return; }
          showStill();
        });
      }
    };
    var startFilm = function () {
      filmBlocked = false;
      film.classList.remove("is-still");
      film.removeAttribute("poster");
      film.muted = true;
      film.src = film.getAttribute(small ? "data-src-small" : "data-src");
      playFilm();
    };
    film.addEventListener("playing", function () {
      film.classList.add("is-playing");
    });
    film.addEventListener("error", function () {
      if (film.getAttribute("src")) { showStill(); }
    });
    startFilm();
    /* Where the browser refused to autoplay, one touch or key press is
       usually enough for it to allow the film, so try once more then. */
    var retryFilm = function () {
      document.removeEventListener("pointerdown", retryFilm);
      document.removeEventListener("keydown", retryFilm);
      if (filmBlocked && filmVisible && !document.hidden) { startFilm(); }
    };
    document.addEventListener("pointerdown", retryFilm, { passive: true });
    document.addEventListener("keydown", retryFilm);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        filmVisible = entries[0].isIntersecting;
        if (filmVisible && !document.hidden) { playFilm(); } else if (!filmBlocked) { film.pause(); }
      }, { threshold: 0.05 }).observe(film);
    }
    document.addEventListener("visibilitychange", function () {
      if (filmBlocked) { return; }
      if (document.hidden) { film.pause(); } else if (filmVisible) { playFilm(); }
    });
  }

  /* --------------------------------------------------------------------------
     9. LIVE CONSTELLATION  (the home hero's antibody, drawn in the browser)
        The same molecule as the film, a published antibody structure from
        the Protein Data Bank, drawn on a canvas from its atom positions:
        1,331 C-alpha atoms and 2,600 sampled heavy atoms in
        assets/igg-points.bin (a 28-byte header, then Int16 coordinates, then
        one byte per sampled atom for its place along its chain).

        A twenty-second cycle: a field of points gathers along each chain into
        the molecule, one binding tip lights, and the points return. A faint
        backbone trace follows the chains. On a mouse the molecule turns
        towards the pointer; on touch it turns a little as the page scrolls.

        Kept calm and cheap. Each frame is six filled paths and a few dozen
        strokes, drawn at no more than twice the screen's pixel ratio, about
        thirty times a second on touch screens and sixty elsewhere, and only
        while the hero is on screen and the tab is visible. If frames still
        come slowly it draws the backbone atoms alone at a lower resolution,
        and if that is slow too it runs on until the molecule is next whole
        and lit, then holds that frame. Under reduced motion or a data-saver
        connection it draws the lit molecule once and nothing moves. If it
        cannot start at all, the film takes over.
     ------------------------------------------------------------------------ */
  function startHeroLive(canvas, fallback) {
    var hero = document.querySelector(".hero");
    var ctx = canvas.getContext && canvas.getContext("2d");
    var url = canvas.getAttribute("data-points");
    if (!hero || !ctx || !url || !window.fetch || !window.DataView || !window.Float32Array) { fallback(); return; }
    var started = false;
    fetch(url).then(function (res) {
      if (!res.ok) { throw new Error("points " + res.status); }
      return res.arrayBuffer();
    }).then(function (buf) {
      runHeroLive(canvas, ctx, hero, buf);
      started = true;
    }).catch(function () {
      if (!started) { canvas.classList.remove("is-live"); hero.classList.remove("hero--live"); fallback(); }
    });
  }

  function runHeroLive(canvas, ctx, hero, buf) {
    var TAU = Math.PI * 2, CYCLE = 20, GATHER = 2.2, RELEASE = 2.6, STILL_AT = 12.5;
    /* Measured along the molecule from its lit tip, the arm that carries the
       tip gives way to the main body at this fraction of the whole length. */
    var NECK = 0.4875;
    var dv = new DataView(buf);
    if (buf.byteLength < 28 || dv.getUint32(0, false) !== 0x4F495031) { throw new Error("points header"); }
    var nCa = dv.getUint16(4, true), nAt = dv.getUint16(6, true), tip = dv.getUint16(8, true), nCh = dv.getUint16(10, true);
    var base = 12 + nCh * 4, NS = nCa + nAt, ND = 420, N = NS + ND, i, c, k;
    if (buf.byteLength < base + NS * 6 + nAt || tip >= nCa) { throw new Error("points length"); }
    var coord = function (index, axis) { return dv.getInt16(base + (index * 3 + axis) * 2, true); };

    /* Centre the molecule and scale its long axis to two units */
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (i = 0; i < NS; i++) {
      var x0 = coord(i, 0), y0 = coord(i, 1);
      if (x0 < minX) { minX = x0; } if (x0 > maxX) { maxX = x0; }
      if (y0 < minY) { minY = y0; } if (y0 > maxY) { maxY = y0; }
    }
    var ox = (minX + maxX) / 2, oy = (minY + maxY) / 2, unit = 2 / (maxX - minX), halfY = (maxY - minY) / 2 * unit;

    /* A small seeded generator, so the field is the same on every visit */
    var seed = 1971;
    var rand = function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    var F = function () { return new Float32Array(N); };
    var TX = F(), TY = F(), TZ = F(), RX = F(), RY = F(), FXN = F(), FYN = F(), FZ = F(), FWX = F(), FWY = F(),
        PH = F(), KK = F(), T0 = F(), T1 = F(), SZ = F(), NEAR = F(), SX = F(), SY = F(), SR = F(), G = F(),
        SB = new Uint8Array(N);
    var chainStart = [], delay = [0, 0.6, 1.2, 1.8], idx = 0;
    var place = function (index, along, chain, big) {
      TX[index] = (coord(index, 0) - ox) * unit;
      TY[index] = (coord(index, 1) - oy) * unit;
      TZ[index] = coord(index, 2) * unit;
      T0[index] = 2.2 + (delay[chain] || 0) + along * 4.4 + rand() * 0.5;
      T1[index] = 14.6 + (1 - along) * 2.0 + (delay[chain] || 0) * 0.4 + rand() * 0.3;
      SZ[index] = (big ? 1.05 : 0.7) + rand() * 0.55;
    };
    for (c = 0; c < nCh; c++) {
      var caCount = dv.getUint16(12 + c * 4, true);
      chainStart.push(idx);
      for (k = 0; k < caCount; k++, idx++) { place(idx, caCount > 1 ? k / (caCount - 1) : 0, c, true); }
    }
    chainStart.push(idx);
    for (c = 0; c < nCh; c++) {
      var atCount = dv.getUint16(14 + c * 4, true);
      for (k = 0; k < atCount; k++, idx++) { place(idx, dv.getUint8(base + NS * 6 + (idx - nCa)) / 255, c, false); }
    }
    for (i = 0; i < N; i++) {
      FXN[i] = rand() * 2 - 1; FYN[i] = rand() * 2 - 1; FZ[i] = (rand() * 2 - 1) * 0.9;
      PH[i] = rand() * TAU; KK[i] = 1 + Math.floor(rand() * 3);
      if (i >= NS) { T0[i] = 1e9; T1[i] = 1e9; SZ[i] = 0.55 + rand() * 0.6; }
    }
    for (i = 0; i < NS; i++) {
      var ddx = TX[i] - TX[tip], ddy = TY[i] - TY[tip], ddz = TZ[i] - TZ[tip];
      var dist = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
      NEAR[i] = dist < 0.2 ? 1 - dist / 0.2 : 0;
    }

    var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ease = function (v) { v = clamp01(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
    var smooth = function (a, b, v) { v = clamp01((v - a) / (b - a)); return v * v * (3 - 2 * v); };
    var SHADES = ["rgba(132,124,162,0.30)", "rgba(183,175,208,0.34)", "rgba(183,175,208,0.52)",
                  "rgba(215,208,236,0.62)", "rgba(243,240,250,0.78)", "rgba(243,240,250,0.98)"];

    var mqSplit = window.matchMedia("(min-width: 1000px) and (min-aspect-ratio: 1/1)");
    var conn = navigator.connection || {};
    var still = !!(prefersReduced || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""));
    var label = hero.querySelector(".eyebrow");
    var head = document.getElementById("siteHeader");
    var W = 0, H = 0, dpr = 1, S = 1, cx = 0, cy = 0, dot = 1, low = 0, laneY = 0, lane = 0, lite = false, settle = false;
    var time = 1.2, last = 0, liveRaf = 0, running = false, visible = true;
    var minGap = finePointer ? 12 : 30;             /* ms between drawn frames */
    var aimX = 0, aimY = 0, turnX = 0, turnY = 0, warm = 0, seen = 0, slow = 0;

    /* An element's top edge within another, from layout alone, so an entrance
       animation that is still moving it does not throw the measurement. */
    var topWithin = function (el, root) {
      var y = 0;
      while (el && el !== root) { y += el.offsetTop; el = el.offsetParent; }
      return root && el !== root ? -1 : y;
    };

    /* Size the canvas and place the molecule for the current composition.
       Wide: the molecule sits whole in its own region, lit tip to the right.
       Otherwise it stands upright behind the words with its lit tip just
       under the header. Where the clear band above the headline is tall
       enough, it is sized so the arm fills that band and the small label sits
       in the gap between arm and body. Where it is not, the tip alone shows
       and the rest lies behind the words. Either way the label keeps a clear
       lane: points crossing its line of text shrink almost to nothing. */
    function layout() {
      var box = canvas.getBoundingClientRect();
      var split = mqSplit.matches;
      dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 2);
      var w = Math.max(1, Math.round(box.width * dpr)), h = Math.max(1, Math.round(box.height * dpr));
      if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; }
      if (split) {
        S = Math.min(W * 0.36, H * 0.44 / halfY); cx = W * 0.5; cy = H * 0.5; low = 0; lane = 0;
      } else {
        var own = topWithin(canvas, hero);
        var tipY = (head ? head.offsetHeight : 72) - topWithin(hero, null) + 30 - (own < 0 ? 0 : own);
        var len = Math.min(H * 0.62, W * 0.92 / halfY);
        var at = label ? topWithin(label, hero) : -1;
        lane = 0;
        if (at >= 0 && own >= 0) {
          var mid = at + label.offsetHeight / 2 - own;
          var fit = (mid - tipY) / NECK * dpr;
          if (fit >= len * 0.5) { len = Math.min(len, fit); }
          laneY = mid * dpr; lane = (label.offsetHeight / 2 + 2) * dpr;
        }
        S = len / 2; cx = W * 0.5; cy = tipY * dpr + S;
        low = H * 0.42;                             /* the field thins out over the lower part of the hero */
      }
      /* a smaller molecule is drawn with finer points, so it keeps its detail */
      dot = Math.max(0.7, Math.min(1, Math.sqrt(S / dpr / 300)));
      for (var j = 0; j < N; j++) {
        if (split) { RX[j] = TX[j]; RY[j] = TY[j]; } else { RX[j] = -TY[j]; RY[j] = TX[j]; }
        FWX[j] = (FXN[j] * W * 0.56 + (W * 0.5 - cx)) / S;
        FWY[j] = -(FYN[j] * H * 0.56 + (H * 0.5 - cy)) / S;
      }
    }

    function draw(dt) {
      var t = time, sway = TAU * t / CYCLE, j, b, r;
      var follow = dt ? 1 - Math.exp(-dt * 5) : 0;
      turnX += (aimX - turnX) * follow; turnY += (aimY - turnY) * follow;
      var ry = 0.20 * Math.sin(sway) + turnX * 0.42, rx = 0.07 * Math.sin(2 * sway) + turnY * 0.26;
      var cyy = Math.cos(ry), syy = Math.sin(ry), cxx = Math.cos(rx), sxx = Math.sin(rx);
      var sig = smooth(9.6, 11.2, t) * (1 - smooth(14.8, 15.9, t));
      var edge = 0.10 * Math.min(W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (j = 0; j < N; j++) {
        if (lite && j >= nCa && j < NS) { SB[j] = 9; G[j] = 0; continue; }
        var g = j < NS ? ease((t - T0[j]) / GATHER) * (1 - ease((t - T1[j]) / RELEASE)) : 0;
        var a = sway * KK[j] + PH[j];
        var x = FWX[j] + 0.06 * Math.sin(a), y = FWY[j] + 0.06 * Math.cos(a + PH[j]), z = FZ[j];
        if (g > 0) { x += (RX[j] - x) * g; y += (RY[j] - y) * g; z += (TZ[j] - z) * g; }
        var x1 = x * cyy + z * syy, z1 = -x * syy + z * cyy, y1 = y * cxx - z1 * sxx, z2 = y * sxx + z1 * cxx;
        var p = 1 / (1 - z2 * 0.26);
        var sx = cx + x1 * S * p, sy = cy - y1 * S * p;
        SX[j] = sx; SY[j] = sy; G[j] = g;
        SR[j] = SZ[j] * dpr * dot * p * (0.72 + 0.5 * g);
        var al = (0.22 + 0.5 * g) * (0.62 + z2 * 0.9) + NEAR[j] * sig * 0.5 * g;
        SB[j] = al < 0.16 ? 0 : al < 0.28 ? 1 : al < 0.42 ? 2 : al < 0.58 ? 3 : al < 0.8 ? 4 : 5;
        /* Loose points shrink away towards the canvas edge, and the whole
           field thins towards the foot of the hero when it runs behind the
           words, so the drawing has no border. A point that shrinks keeps
           its shade, which lets each shade still be filled in one pass. */
        var fade = 1, e = Math.min(sx, W - sx, sy, H - sy) / edge;
        if (e < 1) { fade = g + (1 - g) * (e < 0 ? 0 : e); }
        if (low) { var f = (H - sy) / low; if (f < 1) { fade *= f < 0 ? 0 : f; } }
        if (lane) {
          var off = (sy < laneY ? laneY - sy : sy - laneY) - lane;
          if (off < lane) { fade *= off < 0 ? 0.1 : 0.1 + 0.9 * off / lane; }
        }
        if (fade < 0.02) { SB[j] = 9; } else if (fade < 1) { SR[j] *= Math.sqrt(fade); }
      }
      /* the backbone trace: each chain as a faint line, appearing as it gathers */
      ctx.lineWidth = 0.9 * dpr; ctx.lineJoin = "round";
      for (var ch = 0; ch < chainStart.length - 1; ch++) {
        var s0 = chainStart[ch], e0 = chainStart[ch + 1];
        for (j = s0; j < e0 - 1; j += 14) {
          var je = Math.min(j + 14, e0 - 1), gm = (G[j] + G[je]) * 0.5;
          if (gm < 0.03) { continue; }
          if (lane) {                                 /* the trace keeps out of the label's lane too */
            var reach = Math.abs(SY[(j + je) >> 1] - laneY) - lane;
            if (reach < lane) { gm *= reach < 0 ? 0.3 : 0.3 + 0.7 * reach / lane; }
          }
          ctx.strokeStyle = "rgba(124,58,237," + (0.62 * gm * gm).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(SX[j], SY[j]);
          for (var m = j + 1; m <= je; m++) { ctx.lineTo(SX[m], SY[m]); }
          ctx.stroke();
        }
      }
      /* the points, one filled path for each shade */
      for (b = 0; b < 6; b++) {
        ctx.fillStyle = SHADES[b]; ctx.beginPath();
        for (j = 0; j < N; j++) {
          if (SB[j] !== b) { continue; }
          r = SR[j];
          if (r < 1.15) { ctx.rect(SX[j] - r, SY[j] - r, r * 2, r * 2); }
          else { ctx.moveTo(SX[j] + r, SY[j]); ctx.arc(SX[j], SY[j], r, 0, TAU); }
        }
        ctx.fill();
      }
      /* the one lit binding tip */
      if (sig > 0.01 && G[tip] > 0.5) {
        var px = SX[tip], py = SY[tip], R = 38 * dpr * (0.5 + 0.5 * dot) * (1 + 0.1 * Math.sin(TAU * t / 2.5));
        var glow = ctx.createRadialGradient(px, py, 0, px, py, R);
        glow.addColorStop(0, "rgba(242,238,255," + (0.95 * sig).toFixed(3) + ")");
        glow.addColorStop(0.22, "rgba(167,139,250," + (0.36 * sig).toFixed(3) + ")");
        glow.addColorStop(1, "rgba(124,58,237,0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, R, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(242,238,255," + sig.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(px, py, 2.6 * dpr, 0, TAU); ctx.fill();
      }
    }

    /* Stop where it stands, redrawn once whole and sharp, and nothing further */
    function holdStill() {
      still = true; stop();
      lite = false; aimX = aimY = 0;
      layout(); draw(0);
    }
    function frame(now) {
      if (!running) { return; }
      liveRaf = raf(frame);
      if (typeof now !== "number") { now = performance.now(); }
      var since = last ? now - last : 0;
      if (last && since < minGap) { return; }
      last = now;
      var dt = Math.min(since / 1000, 0.1);
      time = (time + dt) % CYCLE;
      var began = performance.now(); draw(dt); var took = performance.now() - began;
      /* Once it has been found too slow twice, it only waits for the
         molecule to be whole and lit, so that it stops on a finished picture
         and without a jump. */
      if (settle) { if (time > 11.4 && time < 14.4) { holdStill(); } return; }
      /* Is this device keeping up? Ignore the first frames after a start,
         then count the slow ones: a long stall counts for more, an odd late
         frame for little. Too many in a run of ninety and it draws less. */
      if (!since || ++warm <= 8) { return; }
      seen++;
      slow += since > 110 ? 3 : (since > 50 || took > 9) ? 1 : 0;
      if (slow >= 36) {
        seen = slow = warm = 0;
        if (lite) { settle = true; aimX = aimY = 0; } else { lite = true; layout(); }
      } else if (seen >= 90) { seen = slow = 0; }
    }
    function start() {
      if (running || still || !visible || document.hidden) { return; }
      running = true; last = 0; warm = 0; liveRaf = raf(frame);
    }
    function stop() {
      running = false;
      if (liveRaf && window.cancelAnimationFrame) { window.cancelAnimationFrame(liveRaf); }
      liveRaf = 0;
    }

    layout();
    if (still) { time = STILL_AT; }
    draw(0);
    hero.classList.add("hero--live");
    canvas.classList.add("is-live");

    /* Lay out again whenever the canvas changes size, whatever the cause:
       a resized window, a turned screen, or the web fonts arriving. */
    var relayout = function () { layout(); draw(0); };
    if ("ResizeObserver" in window) { new ResizeObserver(relayout).observe(canvas); }
    else { window.addEventListener("resize", relayout); }
    if (mqSplit.addEventListener) { mqSplit.addEventListener("change", relayout); }
    if (still) { return; }

    if (finePointer) {
      hero.addEventListener("pointermove", function (ev) {
        if (still || settle) { return; }
        var box = canvas.getBoundingClientRect();
        var nx = ((ev.clientX - box.left) / box.width - 0.5) * 2, ny = ((ev.clientY - box.top) / box.height - 0.5) * 2;
        aimX = nx < -1 ? -1 : nx > 1 ? 1 : nx; aimY = ny < -1 ? -1 : ny > 1 ? 1 : ny;
      });
      hero.addEventListener("pointerleave", function () { aimX = aimY = 0; });
    } else {
      window.addEventListener("scroll", function () {
        if (still || settle) { return; }
        var sc = (window.pageYOffset || 0) / (hero.offsetHeight || 1);
        aimX = (sc < 0 ? 0 : sc > 1 ? 1 : sc) * 0.9;
      }, { passive: true });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) { start(); } else { stop(); }
      }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stop(); } else { start(); }
    });
    start();
  }

  /* The live drawing first; the film only if it cannot run */
  var heroLive = document.querySelector(".hero__live");
  if (heroLive) { startHeroLive(heroLive, startHeroFilm); } else { startHeroFilm(); }

})();
