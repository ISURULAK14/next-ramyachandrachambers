(function () {
  "use strict";
  var now = new Date();
  var ist = new Date(now.getTime() + 6e4 * (now.getTimezoneOffset() + 330));
  var month = ist.getMonth() + 1;
  var day = ist.getDate();
  if (!((month === 12 && day >= 15) || (month === 1 && day <= 5))) return;

  document.documentElement.classList.add("rg-frost-active");
  var reducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  var sessionSeed = (function () {
    var p =
      typeof performance !== "undefined" && typeof performance.now === "function"
        ? Math.floor(1e3 * performance.now()) >>> 0
        : 0;
    var s = (Date.now() ^ p ^ Math.floor(2147483647 * Math.random())) >>> 0;
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      var buf = new Uint32Array(2);
      window.crypto.getRandomValues(buf);
      s = (s ^ buf[0] ^ Math.imul(buf[1], 2654435761)) >>> 0;
    }
    return s || 2654435769;
  })();

  var rng = makeRng(sessionSeed);
  var windDir = rng() < 0.5 ? -1 : 1;
  var depthScale = 0.82 + 0.38 * rng();

  if (document.readyState === "complete") scheduleBoot();
  else window.addEventListener("load", scheduleBoot, { once: true });

  function makeRng(seed) {
    var state = seed >>> 0;
    return function () {
      state = (state + 1831565813) >>> 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function smoothNoise(r, len, segs) {
    var pts = new Float32Array(segs + 1);
    for (var i = 0; i <= segs; i++) pts[i] = r();
    var out = new Float32Array(len);
    for (var j = 0; j < len; j++) {
      var pos = (j / (len - 1)) * segs;
      var idx = Math.floor(pos);
      var f = pos - idx;
      var s = f * f * (3 - 2 * f);
      out[j] = pts[idx] + (pts[Math.min(segs, idx + 1)] - pts[idx]) * s;
    }
    return out;
  }

  function hashProfile(arr) {
    var h = 2166136261;
    for (var i = 0; i < arr.length; i++) {
      h ^= 0 | Math.round(1e3 * arr[i]);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  function boot() {
    if (document.getElementById("rg-snow-canvas")) return;
    var canvas = document.createElement("canvas");
    canvas.id = "rg-snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d", { alpha: true });
    if (ctx === null) return;

    var sprites = [
      makeFlakeSprite(10, 0.45, 0.95),
      makeFlakeSprite(18, 0.39, 0.98),
      makeFlakeSprite(28, 0.28, 0.84)
    ];
    var vw = 0;
    var vh = 0;
    var dpr = 1;
    var isMobile = false;
    var headerBottom = 0;
    var pointerWind = 0;
    var rafId = 0;
    var lastTime = 0;
    var startTime = 0;
    var lastBake = 0;
    var isHidden = document.hidden;
    var flakes = [];
    var surfaces = [];
    var SAMPLES = 48;
    var nextId = 1;
    var usedHashes = Object.create(null);

    try {
      Object.defineProperty(window, "__RG_SNOW_DEBUG", {
        get: function () {
          var hashes = [];
          for (var i = 0; i < surfaces.length; i++) hashes.push(surfaces[i].hash);
          return Object.freeze({
            sessionSeed: sessionSeed,
            surfaceCount: surfaces.length,
            hashes: Object.freeze(hashes)
          });
        },
        enumerable: true,
        configurable: true
      });
    } catch (e) {}

    resizeCanvas();

    var resizeTimer = 0;
    window.addEventListener(
      "resize",
      function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          resizeCanvas();
          syncSurfacesSync();
        }, 180);
      },
      { passive: true }
    );

    window.addEventListener(
      "pointermove",
      function (ev) {
        pointerWind = 14 * (ev.clientX / (vw || 1) - 0.5);
      },
      { passive: true }
    );

    // Yield after canvas creation & sizing so no single task exceeds 50ms TBT
    setTimeout(function () {
      var pending = measureSurfaces();
      var cursor = 0;
      var BATCH = 4;

      function processBatch() {
        var end = Math.min(cursor + BATCH, pending.length);
        for (; cursor < end; cursor++) {
          var item = pending[cursor];
          surfaces.push(buildSurface(item.el, nextId++, item.rect, item.radius));
        }
        if (cursor < pending.length) {
          setTimeout(processBatch, 0);
          return;
        }
        startRendering();
      }

      if (pending.length === 0) startRendering();
      else setTimeout(processBatch, 0);
    }, 0);

    function startRendering() {
      if (reducedMotion) {
        function drawStatic() {
          var sy = window.scrollY;
          var sx = window.scrollX;
          ctx.clearRect(0, 0, vw, vh);
          ctx.save();
          if (headerBottom > 0) {
            ctx.beginPath();
            ctx.rect(0, headerBottom, vw, vh - headerBottom);
            ctx.clip();
          }
          for (var i = 0; i < surfaces.length; i++) {
            var s = surfaces[i];
            var top = s.docTop - sy;
            var left = s.docLeft - sx;
            if (top < headerBottom - 36 || top > vh + 36) continue;
            if (s.dirty) bakeSurface(s);
            if (s.sprite) {
              ctx.drawImage(s.sprite, left + s.padL - 8, top - s.originY, s.sprW, s.sprH);
            }
          }
          ctx.restore();
          var staticCount = Math.min(20, flakes.length);
          for (var j = 0; j < staticCount; j++) {
            var fl = flakes[j];
            ctx.globalAlpha = 0.5 * fl.op;
            ctx.drawImage(
              sprites[fl.layer],
              fl.x - 0.5 * fl.size,
              fl.y - 0.5 * fl.size,
              fl.size,
              fl.size
            );
          }
          ctx.globalAlpha = 1;
        }
        drawStatic();
        window.addEventListener("scroll", drawStatic, { passive: true });
        return;
      }

      document.addEventListener("visibilitychange", function () {
        isHidden = document.hidden;
        if (isHidden) {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        } else if (!rafId) {
          lastTime = 0;
          rafId = requestAnimationFrame(tick);
        }
      });

      window.addEventListener("pagehide", function () {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      });

      if (!isHidden) rafId = requestAnimationFrame(tick);
    }

    function makeFlakeSprite(size, midStop, alpha) {
      var c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      var g = c.getContext("2d");
      var half = size / 2;
      var grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, "rgba(255,255,255," + alpha + ")");
      grad.addColorStop(midStop, "rgba(228,243,255," + (0.56 * alpha).toFixed(2) + ")");
      grad.addColorStop(1, "rgba(205,230,252,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    function buildSurface(el, id, rect, radius) {
      var base, lip, detailNoise, padL, padR, glints, hash;
      var widthRounded = Math.max(120, Math.round(rect.width));
      var attempt = 0;
      var surfaceRng;

      do {
        var salt = Math.imul(attempt, 2654435769);
        surfaceRng = makeRng(
          (sessionSeed ^ Math.imul(id, 2654435761) ^ Math.imul(widthRounded, 1597334677) ^ salt) >>>
            0
        );
        base = new Float32Array(SAMPLES);
        lip = new Float32Array(SAMPLES);

        var mode = Math.floor(4 * surfaceRng());
        var bias = surfaceRng() < 0.78 ? windDir : -windDir;
        var peaksCount = mode === 0 ? 2 : mode === 2 ? 4 : 3;
        var macroNoise = smoothNoise(surfaceRng, SAMPLES, 4 + Math.floor(3 * surfaceRng()));
        detailNoise = smoothNoise(surfaceRng, SAMPLES, 10 + Math.floor(5 * surfaceRng()));

        var peaks = [];
        for (var p = 0; p < peaksCount; p++) {
          var center;
          if (mode === 0) {
            center =
              p === 0
                ? bias > 0
                  ? 0.58 + 0.28 * surfaceRng()
                  : 0.14 + 0.28 * surfaceRng()
                : bias > 0
                ? 0.14 + 0.26 * surfaceRng()
                : 0.58 + 0.26 * surfaceRng();
          } else if (mode === 1) {
            center = (p + 0.2 + 0.6 * surfaceRng()) / peaksCount;
          } else if (mode === 2) {
            center = 0.12 + 0.76 * surfaceRng();
          } else {
            center =
              p === 0
                ? 0.14 + 0.18 * surfaceRng()
                : p === 1
                ? 0.68 + 0.18 * surfaceRng()
                : 0.36 + 0.28 * surfaceRng();
          }
          var wl = 0.08 + 0.15 * surfaceRng();
          var wr = 0.08 + 0.15 * surfaceRng();
          if (bias > 0) {
            wl *= 1.28;
            wr *= 0.82;
          } else {
            wr *= 1.28;
            wl *= 0.82;
          }
          peaks.push({
            c: center,
            wl: wl,
            wr: wr,
            a: (0.45 + 0.75 * surfaceRng()) * (mode === 3 && p === 2 ? 0.5 : 1)
          });
        }

        var hasNotch = surfaceRng() < 0.55;
        var notchPos = 0.22 + 0.56 * surfaceRng();
        var notchWidth = 0.06 + 0.09 * surfaceRng();
        var notchDepth = 0.35 + 0.45 * surfaceRng();
        var leftTrim = 0.07 * surfaceRng();
        var rightTrim = 1 - 0.07 * surfaceRng();
        var edgePow = 0.45 + 0.3 * surfaceRng();
        var maxVal = 0.001;

        for (var i = 0; i < SAMPLES; i++) {
          var u = i / 47;
          if (u < leftTrim || u > rightTrim) {
            base[i] = 0;
          } else {
            var x = (u - leftTrim) / (rightTrim - leftTrim);
            var sum = 0;
            for (var k = 0; k < peaks.length; k++) {
              var pk = peaks[k];
              var dx = x - pk.c;
              var w = dx < 0 ? pk.wl : pk.wr;
              sum += pk.a * Math.exp((-dx * dx) / (2 * w * w));
            }
            var val = sum * (0.74 + 0.26 * macroNoise[i]) + 0.14 * detailNoise[i];
            if (hasNotch) {
              var nx = (x - notchPos) / notchWidth;
              val *= 1 - notchDepth * Math.exp(-0.5 * nx * nx);
            }
            val *= Math.pow(Math.max(0, Math.sin(Math.PI * x)), edgePow);
            base[i] = Math.max(0, val);
            if (base[i] > maxVal) maxVal = base[i];
          }
        }

        var targetH =
          (el.classList.contains("map-wrapper") || widthRounded >= 620
            ? 11 + 7 * surfaceRng()
            : 7.5 + 6 * surfaceRng()) * depthScale;
        for (var j = 0; j < SAMPLES; j++) base[j] = (base[j] / maxVal) * targetH;

        for (var pass = 0; pass < 2; pass++) {
          for (var m = 1; m < 47; m++) {
            base[m] = 0.22 * base[m - 1] + 0.56 * base[m] + 0.22 * base[m + 1];
          }
        }
        for (var n = 0; n < SAMPLES; n++) {
          lip[n] = Math.min(3.4, base[n] * (0.14 + 0.08 * detailNoise[n]));
        }
        hash = hashProfile(base);
        attempt++;
      } while (usedHashes[hash] && attempt < 8);

      usedHashes[hash] = true;
      glints = [];
      var glintCount = 6 + Math.floor(7 * surfaceRng());
      for (var g = 0; g < glintCount; g++) {
        glints.push({
          u: 0.08 + 0.84 * surfaceRng(),
          v: 0.22 + 0.62 * surfaceRng(),
          r: 0.65 + 1.05 * surfaceRng()
        });
      }

      var capPad = Math.min(radius || 14, 0.14 * widthRounded, 24);
      padL = Math.max(4, capPad * (0.38 + 0.34 * surfaceRng()));
      padR = Math.max(4, capPad * (0.38 + 0.34 * surfaceRng()));

      return {
        el: el,
        base: base,
        lip: lip,
        acc: new Float32Array(SAMPLES),
        glints: glints,
        hash: hash,
        docLeft: rect.left + window.scrollX,
        docTop: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
        padL: padL,
        padR: padR,
        blueShift: Math.round(14 * (surfaceRng() - 0.5)),
        delayMs: Math.round(150 * surfaceRng()),
        sprite: null,
        sprW: 0,
        sprH: 0,
        originY: 0,
        dirty: true
      };
    }

    function traceSnowPath(g, xs, topYs, botYs, baseLineY) {
      g.beginPath();
      g.moveTo(xs[0], baseLineY);
      for (var i = 1; i < 47; i++) {
        g.quadraticCurveTo(xs[i], topYs[i], 0.5 * (xs[i] + xs[i + 1]), 0.5 * (topYs[i] + topYs[i + 1]));
      }
      g.lineTo(xs[47], baseLineY);
      for (var j = 46; j >= 1; j--) {
        g.quadraticCurveTo(xs[j], botYs[j], 0.5 * (xs[j] + xs[j - 1]), 0.5 * (botYs[j] + botYs[j - 1]));
      }
      g.closePath();
    }

    function bakeSurface(s) {
      var span = s.width - s.padL - s.padR;
      if (span <= 24) {
        s.sprite = null;
        s.dirty = false;
        return;
      }
      var maxH = 0;
      for (var i = 0; i < SAMPLES; i++) {
        var h = s.base[i] + s.acc[i];
        if (h > maxH) maxH = h;
      }
      if (maxH < 0.8) {
        s.sprite = null;
        s.dirty = false;
        return;
      }

      var originY = Math.ceil(maxH + 5);
      var sprW = Math.ceil(span + 16);
      var sprH = originY + 10;
      var c = s.sprite || document.createElement("canvas");
      c.width = Math.round(sprW * dpr);
      c.height = Math.round(sprH * dpr);
      var g = c.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, sprW, sprH);

      var xs = new Float32Array(SAMPLES);
      var topYs = new Float32Array(SAMPLES);
      var botYs = new Float32Array(SAMPLES);
      for (var j = 0; j < SAMPLES; j++) {
        var u = j / 47;
        xs[j] = 8 + u * span;
        topYs[j] = originY - (s.base[j] + s.acc[j]);
        botYs[j] = originY + s.lip[j];
      }

      g.save();
      g.translate(0, 2.8);
      traceSnowPath(g, xs, topYs, botYs, originY);
      g.fillStyle = "rgba(2,12,9,0.14)";
      g.fill();
      g.restore();

      g.save();
      g.translate(0, 1.4);
      traceSnowPath(g, xs, topYs, botYs, originY);
      g.fillStyle = "rgba(2,12,9,0.28)";
      g.fill();
      g.restore();

      traceSnowPath(g, xs, topYs, botYs, originY);
      var rCol = Math.min(210, Math.max(178, 194 + s.blueShift));
      var gCol = Math.min(230, Math.max(205, 218 + s.blueShift));
      var grad = g.createLinearGradient(0, originY - maxH, 0, originY + 3.4);
      grad.addColorStop(0, "rgba(255,255,255,0.99)");
      grad.addColorStop(0.52, "rgba(238,247,254,0.97)");
      grad.addColorStop(0.85, "rgba(" + rCol + "," + gCol + ",240,0.92)");
      grad.addColorStop(1, "rgba(164,197,226,0.82)");
      g.fillStyle = grad;
      g.fill();

      g.beginPath();
      g.moveTo(xs[0], topYs[0]);
      for (var k = 1; k < 47; k++) {
        g.quadraticCurveTo(xs[k], topYs[k], 0.5 * (xs[k] + xs[k + 1]), 0.5 * (topYs[k] + topYs[k + 1]));
      }
      g.strokeStyle = "rgba(255,255,255,0.96)";
      g.lineWidth = 1.15;
      g.stroke();

      g.fillStyle = "rgba(255,255,255,0.75)";
      for (var m = 0; m < s.glints.length; m++) {
        var gl = s.glints[m];
        var idx = Math.min(47, Math.max(0, Math.round(47 * gl.u)));
        var gh = s.base[idx] + s.acc[idx];
        if (gh >= 3.2) {
          g.beginPath();
          g.arc(8 + gl.u * span, originY - gh * gl.v, gl.r, 0, 6.283);
          g.fill();
        }
      }

      s.sprite = c;
      s.sprW = sprW;
      s.sprH = sprH;
      s.originY = originY;
      s.dirty = false;
    }

    function measureHeader() {
      var hdr = document.querySelector('header, .navbar, nav[role="navigation"]');
      if (hdr !== null) {
        var st = getComputedStyle(hdr);
        headerBottom =
          st.position === "fixed" || st.position === "sticky"
            ? Math.max(0, hdr.getBoundingClientRect().bottom)
            : 0;
      } else {
        headerBottom = 0;
      }
    }

    function measureSurfaces() {
      measureHeader();
      var els = document.querySelectorAll(
        ".glass-panel,.map-wrapper,.editorial-canvas,.calc-panel,.editorial-links-box,.error-card,.stat-card,.service-card,.review-card,.office-card"
      );
      var out = [];
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.closest("header, nav, .navbar, .nav-mobile-menu, footer")) continue;
        var rect = el.getBoundingClientRect();
        if (rect.width < 110 || rect.height < 42) continue;
        var radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 14;
        out.push({ el: el, rect: rect, radius: radius });
      }
      return out;
    }

    function syncSurfacesSync() {
      measureHeader();
      var els = document.querySelectorAll(
        ".glass-panel,.map-wrapper,.editorial-canvas,.calc-panel,.editorial-links-box,.error-card,.stat-card,.service-card,.review-card,.office-card"
      );
      var sy = window.scrollY;
      var sx = window.scrollX;
      var next = [];
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.closest("header, nav, .navbar, .nav-mobile-menu, footer")) continue;
        var rect = el.getBoundingClientRect();
        if (rect.width < 110 || rect.height < 42) continue;
        var existing = null;
        for (var j = 0; j < surfaces.length; j++) {
          if (surfaces[j].el === el) {
            existing = surfaces[j];
            break;
          }
        }
        if (existing) {
          var widthChanged = Math.abs(existing.width - rect.width) > 2;
          existing.docLeft = rect.left + sx;
          existing.docTop = rect.top + sy;
          existing.width = rect.width;
          existing.height = rect.height;
          if (widthChanged) existing.dirty = true;
          next.push(existing);
        } else {
          var radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 14;
          next.push(buildSurface(el, nextId++, rect, radius));
        }
      }
      surfaces = next;
    }

    function makeFlake(initial) {
      var r = Math.random();
      var layer = r < 0.45 ? 0 : r < 0.86 ? 1 : 2;
      var size =
        layer === 0
          ? 2.4 + 1.8 * Math.random()
          : layer === 1
          ? 4.4 + 2.8 * Math.random()
          : 7.8 + 4.2 * Math.random();
      var vy =
        layer === 0
          ? 18 + 14 * Math.random()
          : layer === 1
          ? 34 + 20 * Math.random()
          : 52 + 26 * Math.random();
      var op =
        layer === 0
          ? 0.36 + 0.25 * Math.random()
          : layer === 1
          ? 0.54 + 0.28 * Math.random()
          : 0.26 + 0.22 * Math.random();
      return {
        layer: layer,
        x: Math.random() * vw,
        y: initial ? Math.random() * vh : -size - 36 * Math.random(),
        size: size,
        vy: vy,
        op: op,
        phase: 6.283 * Math.random(),
        freq: 0.5 + 0.8 * Math.random(),
        amp: 8 + 15 * Math.random(),
        drift: windDir * (3 + 6 * Math.random()) + 5 * (Math.random() - 0.5)
      };
    }

    function resizeCanvas() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      isMobile = vw < 768;
      dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = isMobile ? 28 : 64;
      while (flakes.length < target) flakes.push(makeFlake(true));
      if (flakes.length > target) flakes.length = target;
    }

    function accumulate(s, x, left, amount) {
      var span = s.width - s.padL - s.padR;
      if (span <= 24) return;
      var u = (x - (left + s.padL)) / span;
      if (u <= 0.03 || u >= 0.97) return;
      var centerIdx = Math.round(47 * u);
      for (var d = -2; d <= 2; d++) {
        var idx = centerIdx + d;
        if (idx <= 0 || idx >= 47) continue;
        var w = d === 0 ? 1 : Math.abs(d) === 1 ? 0.55 : 0.22;
        s.acc[idx] = Math.min(6.5, s.acc[idx] + amount * w);
      }
      s.dirty = true;
    }

    function tick(nowMs) {
      rafId = 0;
      if (isHidden) return;
      if (isMobile && lastTime > 0 && nowMs - lastTime < 30) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (startTime === 0) startTime = nowMs;
      if (lastTime === 0) lastTime = nowMs;
      var dt = Math.min((nowMs - lastTime) / 1e3, 0.05);
      lastTime = nowMs;
      var tSec = 0.001 * nowMs;
      var elapsed = nowMs - startTime;
      var sy = window.scrollY;
      var sx = window.scrollX;
      var wind =
        8 * windDir + 11 * Math.sin(0.25 * tSec) + 6 * Math.sin(0.09 * tSec) + 0.45 * pointerWind;

      ctx.clearRect(0, 0, vw, vh);
      ctx.save();
      if (headerBottom > 0) {
        ctx.beginPath();
        ctx.rect(0, headerBottom, vw, vh - headerBottom);
        ctx.clip();
      }
      var bakedThisFrame = 0;
      for (var i = 0; i < surfaces.length; i++) {
        var s = surfaces[i];
        var top = s.docTop - sy;
        var left = s.docLeft - sx;
        if (top < headerBottom - 36 || top > vh + 36 || left + s.width < 0 || left > vw) continue;
        if (s.sprite === null && bakedThisFrame < 1) {
          bakeSurface(s);
          bakedThisFrame++;
        } else if (s.dirty && bakedThisFrame === 0 && elapsed > 3200 && nowMs - lastBake >= 500) {
          bakeSurface(s);
          bakedThisFrame++;
          lastBake = nowMs;
        }
        if (s.sprite !== null) {
          var prog = Math.min(1, Math.max(0, (elapsed - s.delayMs) / 560));
          var ease = 0.58 + 0.42 * (1 - Math.pow(1 - prog, 3));
          ctx.drawImage(s.sprite, left + s.padL - 8, top - s.originY * ease, s.sprW, s.sprH * ease);
        }
      }
      ctx.restore();

      for (var j = 0; j < flakes.length; j++) {
        var fl = flakes[j];
        var prevY = fl.y;
        fl.y += fl.vy * dt;
        fl.x +=
          (wind * (0.4 + 0.35 * fl.layer) +
            fl.drift +
            Math.sin(tSec * fl.freq + fl.phase) * fl.amp) *
          dt;

        var hit = false;
        if (elapsed > 3200 && fl.layer <= 1 && fl.y > headerBottom + 6) {
          for (var k = 0; k < surfaces.length; k++) {
            var sf = surfaces[k];
            var sfTop = sf.docTop - sy;
            var sfLeft = sf.docLeft - sx;
            if (prevY <= sfTop + 1 && fl.y >= sfTop - 2 && fl.x >= sfLeft + 8 && fl.x <= sfLeft + sf.width - 8) {
              accumulate(sf, fl.x, sfLeft, fl.layer === 0 ? 0.32 : 0.48);
              hit = true;
              break;
            }
          }
        }
        if (hit || fl.y > vh + fl.size) {
          flakes[j] = makeFlake(false);
        } else {
          if (fl.x < -2 * fl.size) fl.x = vw + fl.size;
          else if (fl.x > vw + 2 * fl.size) fl.x = -fl.size;
          var fade = fl.y > 0.88 * vh ? Math.max(0, (vh - fl.y) / (0.12 * vh)) : 1;
          ctx.globalAlpha = fl.op * fade;
          ctx.drawImage(
            sprites[fl.layer],
            fl.x - 0.5 * fl.size,
            fl.y - 0.5 * fl.size,
            fl.size,
            fl.size
          );
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleBoot() {
    if ("requestIdleCallback" in window) requestIdleCallback(boot, { timeout: 250 });
    else setTimeout(boot, 80);
  }
})();
