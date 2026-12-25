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

  var SESSION_SEED = (function () {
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

  function makeRng(seed) {
    var state = seed >>> 0;
    return function () {
      state = (state + 1831565813) >>> 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var globalRng = makeRng(SESSION_SEED);
  var STORM_DIR = globalRng() < 0.5 ? -1 : 1;
  var STORM_DEPTH = 0.84 + 0.34 * globalRng();

  if (document.readyState === "complete") scheduleBoot();
  else window.addEventListener("load", scheduleBoot, { once: true });

  function scheduleBoot() {
    if ("requestIdleCallback" in window) requestIdleCallback(init, { timeout: 250 });
    else setTimeout(init, 80);
  }

  function smoothNoise(rng, len, segs) {
    var pts = new Float32Array(segs + 1);
    for (var i = 0; i <= segs; i++) pts[i] = rng();
    var out = new Float32Array(len);
    for (var j = 0; j < len; j++) {
      var pos = (j / Math.max(1, len - 1)) * segs;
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

  function grainHash(x, y, boxIndex) {
    var h = (SESSION_SEED ^ Math.imul(x + 17, 374761393) ^ Math.imul(y + 31, 668265263) ^ Math.imul(boxIndex + 1, 1442695041)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function init() {
    if (document.getElementById("rg-snow-canvas")) return;

    var CARD_SELECTOR =
      ".glass-panel,.map-wrapper,.editorial-canvas,.calc-panel,.editorial-links-box,.error-card,.stat-card,.service-card,.review-card,.office-card";
    var SAMPLES = 64;
    var CAP_HEIGHT = 28;
    var Y_BASE = 18;
    var usedHashes = Object.create(null);
    var records = [];
    var bakeQueue = [];
    var bakeScheduled = false;
    var fallingActive = false;

    // 1. Mount lightweight falling snow dust canvas (#rg-snow-canvas)
    var fallCanvas = document.createElement("canvas");
    fallCanvas.id = "rg-snow-canvas";
    fallCanvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(fallCanvas);
    var fallCtx = fallCanvas.getContext("2d", { alpha: true });

    var vw = 0;
    var vh = 0;
    var fallDpr = 1;
    var isMobile = false;
    var pointerWind = 0;
    var rafId = 0;
    var lastTime = 0;
    var isHidden = document.hidden;
    var flakes = [];
    var sprites = fallCtx
      ? [makeFlakeSprite(10, 0.45, 0.94), makeFlakeSprite(18, 0.39, 0.96), makeFlakeSprite(26, 0.28, 0.82)]
      : null;

    function makeFlakeSprite(size, midStop, alpha) {
      var c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      var g = c.getContext("2d");
      var half = size / 2;
      var grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, "rgba(255,255,255," + alpha + ")");
      grad.addColorStop(midStop, "rgba(228,243,255," + (0.55 * alpha).toFixed(2) + ")");
      grad.addColorStop(1, "rgba(205,230,252,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    function makeFlake(initial) {
      var r = Math.random();
      var layer = r < 0.46 ? 0 : r < 0.87 ? 1 : 2;
      var size =
        layer === 0
          ? 2.2 + 1.6 * Math.random()
          : layer === 1
          ? 4.0 + 2.6 * Math.random()
          : 7.2 + 3.8 * Math.random();
      var vy =
        layer === 0
          ? 18 + 13 * Math.random()
          : layer === 1
          ? 32 + 18 * Math.random()
          : 48 + 24 * Math.random();
      var op =
        layer === 0
          ? 0.34 + 0.24 * Math.random()
          : layer === 1
          ? 0.52 + 0.26 * Math.random()
          : 0.24 + 0.20 * Math.random();
      return {
        layer: layer,
        x: Math.random() * vw,
        y: initial ? Math.random() * vh : -size - 32 * Math.random(),
        size: size,
        vy: vy,
        op: op,
        phase: 6.283 * Math.random(),
        freq: 0.45 + 0.75 * Math.random(),
        amp: 7 + 14 * Math.random(),
        drift: STORM_DIR * (3 + 5 * Math.random()) + 4 * (Math.random() - 0.5)
      };
    }

    function resizeFallCanvas() {
      if (!fallCtx) return;
      vw = window.innerWidth;
      vh = window.innerHeight;
      isMobile = vw < 768;
      fallDpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      fallCanvas.width = Math.round(vw * fallDpr);
      fallCanvas.height = Math.round(vh * fallDpr);
      fallCtx.setTransform(fallDpr, 0, 0, fallDpr, 0, 0);
      var target = isMobile ? 26 : 58;
      while (flakes.length < target) flakes.push(makeFlake(true));
      if (flakes.length > target) flakes.length = target;
    }

    function drawStaticDust() {
      if (!fallCtx || !sprites) return;
      fallCtx.clearRect(0, 0, vw, vh);
      var count = Math.min(18, flakes.length);
      for (var i = 0; i < count; i++) {
        var fl = flakes[i];
        fallCtx.globalAlpha = 0.45 * fl.op;
        fallCtx.drawImage(sprites[fl.layer], fl.x - 0.5 * fl.size, fl.y - 0.5 * fl.size, fl.size, fl.size);
      }
      fallCtx.globalAlpha = 1;
    }

    function tickFall(nowMs) {
      rafId = 0;
      if (!fallCtx || !sprites || isHidden) return;
      if (isMobile && lastTime > 0 && nowMs - lastTime < 30) {
        rafId = requestAnimationFrame(tickFall);
        return;
      }
      if (lastTime === 0) lastTime = nowMs;
      var dt = Math.min((nowMs - lastTime) / 1e3, 0.05);
      lastTime = nowMs;
      var tSec = 0.001 * nowMs;
      var wind = 7 * STORM_DIR + 10 * Math.sin(0.24 * tSec) + 5 * Math.sin(0.09 * tSec) + 0.4 * pointerWind;

      fallCtx.clearRect(0, 0, vw, vh);
      for (var i = 0; i < flakes.length; i++) {
        var fl = flakes[i];
        fl.y += fl.vy * dt;
        fl.x +=
          (wind * (0.4 + 0.35 * fl.layer) + fl.drift + Math.sin(tSec * fl.freq + fl.phase) * fl.amp) * dt;
        if (fl.y > vh + fl.size) {
          flakes[i] = makeFlake(false);
        } else {
          if (fl.x < -2 * fl.size) fl.x = vw + fl.size;
          else if (fl.x > vw + 2 * fl.size) fl.x = -fl.size;
          var fade = fl.y > 0.88 * vh ? Math.max(0, (vh - fl.y) / (0.12 * vh)) : 1;
          fallCtx.globalAlpha = fl.op * fade;
          fallCtx.drawImage(sprites[fl.layer], fl.x - 0.5 * fl.size, fl.y - 0.5 * fl.size, fl.size, fl.size);
        }
      }
      fallCtx.globalAlpha = 1;
      rafId = requestAnimationFrame(tickFall);
    }

    if (fallCtx) {
      resizeFallCanvas();
      fallingActive = true;
      if (reducedMotion) {
        drawStaticDust();
      } else {
        document.addEventListener("visibilitychange", function () {
          isHidden = document.hidden;
          if (isHidden) {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          } else if (!rafId) {
            lastTime = 0;
            rafId = requestAnimationFrame(tickFall);
          }
        });
        window.addEventListener("pagehide", function () {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        });
        window.addEventListener(
          "pointermove",
          function (ev) {
            pointerWind = 14 * (ev.clientX / (vw || 1) - 0.5);
          },
          { passive: true }
        );
        if (!isHidden) rafId = requestAnimationFrame(tickFall);
      }
    }

    // 2. Expose read-only verification debug state
    try {
      Object.defineProperty(window, "__RG_SNOW_DEBUG", {
        get: function () {
          var hashes = [];
          for (var i = 0; i < records.length; i++) hashes.push(records[i].hash);
          return Object.freeze({
            mode: "dom-anchored",
            sessionSeed: SESSION_SEED,
            capCount: records.length,
            hashes: Object.freeze(hashes),
            fallingCanvasActive: fallingActive
          });
        },
        enumerable: true,
        configurable: true
      });
    } catch (e) {}

    // 3. Build sculpted organic snow profile per box
    function buildProfile(el, boxIndex, width, radius) {
      var widthRounded = Math.max(110, Math.round(width));
      var attempt = 0;
      var base, lip, rng, hash;

      do {
        var salt = Math.imul(attempt, 2654435769);
        rng = makeRng(
          (SESSION_SEED ^ Math.imul(boxIndex + 1, 2654435761) ^ Math.imul(widthRounded, 1597334677) ^ salt) >>>
            0
        );
        base = new Float32Array(SAMPLES);
        lip = new Float32Array(SAMPLES);

        var archetype = Math.floor(4 * rng());
        var bias = rng() < 0.78 ? STORM_DIR : -STORM_DIR;
        var peaksCount = archetype === 0 ? 2 : archetype === 2 ? 4 : 3;
        var macro = smoothNoise(rng, SAMPLES, 5 + Math.floor(3 * rng()));
        var micro = smoothNoise(rng, SAMPLES, 18 + Math.floor(8 * rng()));
        var crestRough = smoothNoise(rng, SAMPLES, 32 + Math.floor(12 * rng()));

        var peaks = [];
        for (var p = 0; p < peaksCount; p++) {
          var c;
          if (archetype === 0) {
            c =
              p === 0
                ? bias > 0
                  ? 0.62 + 0.22 * rng()
                  : 0.16 + 0.22 * rng()
                : bias > 0
                ? 0.14 + 0.24 * rng()
                : 0.62 + 0.24 * rng();
          } else if (archetype === 1) {
            c = p === 0 ? 0.14 + 0.14 * rng() : p === 1 ? 0.72 + 0.14 * rng() : 0.42 + 0.16 * rng();
          } else if (archetype === 2) {
            c = (p + 0.18 + 0.64 * rng()) / peaksCount;
          } else {
            c = 0.12 + 0.76 * rng();
          }
          var wl = 0.07 + 0.13 * rng();
          var wr = 0.07 + 0.13 * rng();
          if (bias > 0) {
            wl *= 1.3;
            wr *= 0.8;
          } else {
            wr *= 1.3;
            wl *= 0.8;
          }
          peaks.push({
            c: c,
            wl: wl,
            wr: wr,
            a: (0.48 + 0.72 * rng()) * (archetype === 1 && p === 2 ? 0.36 : 1)
          });
        }

        var hasScour = rng() < 0.5;
        var scourPos = 0.24 + 0.52 * rng();
        var scourW = 0.06 + 0.08 * rng();
        var scourD = 0.35 + 0.42 * rng();
        var maxVal = 0.001;

        for (var i = 0; i < SAMPLES; i++) {
          var u = i / (SAMPLES - 1);
          var sum = 0;
          for (var k = 0; k < peaks.length; k++) {
            var pk = peaks[k];
            var dx = u - pk.c;
            var w = dx < 0 ? pk.wl : pk.wr;
            sum += pk.a * Math.exp((-dx * dx) / (2 * w * w));
          }
          var val = sum * (0.72 + 0.28 * macro[i]) + 0.16 * micro[i] + 0.08 * crestRough[i];
          if (hasScour) {
            var sx = (u - scourPos) / scourW;
            val *= 1 - scourD * Math.exp(-0.5 * sx * sx);
          }
          val *= Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.55);
          base[i] = Math.max(0, val);
          if (base[i] > maxVal) maxVal = base[i];
        }

        var isWide = el.classList.contains("map-wrapper") || widthRounded >= 600;
        var targetH = Math.min(16.5, (isWide ? 10.5 + 5.5 * rng() : 8.0 + 5.5 * rng()) * STORM_DEPTH);
        for (var j = 0; j < SAMPLES; j++) base[j] = (base[j] / maxVal) * targetH;

        for (var pass = 0; pass < 1; pass++) {
          for (var m = 1; m < SAMPLES - 1; m++) {
            base[m] = 0.2 * base[m - 1] + 0.6 * base[m] + 0.2 * base[m + 1];
          }
        }
        for (var n = 0; n < SAMPLES; n++) {
          lip[n] = Math.min(2.5, Math.max(0.5, base[n] * (0.11 + 0.06 * micro[n])));
        }
        hash = hashProfile(base);
        attempt++;
      } while (usedHashes[hash] && attempt < 12);

      usedHashes[hash] = true;
      var leftInset = Math.max(radius * 0.72, 10);
      var rightInset = Math.max(radius * 0.72, 10);
      return {
        base: base,
        lip: lip,
        leftInset: leftInset,
        rightInset: rightInset,
        hash: hash
      };
    }

    function sampleArr(arr, u) {
      var pos = Math.max(0, Math.min(1, u)) * (arr.length - 1);
      var i0 = Math.floor(pos);
      var i1 = Math.min(arr.length - 1, i0 + 1);
      var f = pos - i0;
      return arr[i0] + (arr[i1] - arr[i0]) * f;
    }

    // 4. Per-pixel 2D normal-shaded powder snow shader
    function renderSnowCap(rec) {
      var el = rec.el;
      var canvas = rec.canvas;
      var rect = el.getBoundingClientRect();
      var w = rect.width;
      if (w < 110) return;

      if (rec.isMap) {
        canvas.style.left = el.offsetLeft + "px";
        canvas.style.top = el.offsetTop + "px";
        canvas.style.width = el.offsetWidth + "px";
      }

      var dpr = window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      var pxW = Math.max(1, Math.round(w * dpr));
      var pxH = Math.max(1, Math.round(CAP_HEIGHT * dpr));
      canvas.width = pxW;
      canvas.height = pxH;
      var ctx = canvas.getContext("2d");
      if (!ctx) return;

      var img = ctx.createImageData(pxW, pxH);
      var data = img.data;
      var prof = rec.profile;
      var spanCss = w - prof.leftInset - prof.rightInset;
      if (spanCss <= 20) return;

      // Normalize light vector L = [-0.32, -0.78, 0.54]
      var lLen = Math.hypot(-0.32, -0.78, 0.54);
      var lx = -0.32 / lLen;
      var ly = -0.78 / lLen;
      var lz = 0.54 / lLen;

      // Precompute heightfield z(x, y) for finite-difference normal shading
      var zBuf = new Float32Array(pxW * pxH);
      var topBuf = new Float32Array(pxW);
      var botBuf = new Float32Array(pxW);

      for (var px = 0; px < pxW; px++) {
        var xCss = px / dpr;
        if (xCss < prof.leftInset || xCss > w - prof.rightInset) {
          topBuf[px] = Y_BASE;
          botBuf[px] = Y_BASE;
          continue;
        }
        var u = (xCss - prof.leftInset) / spanCss;
        var microCrest = (grainHash(px, 7, rec.boxIndex) - 0.5) * 0.9;
        var hCss = Math.max(0, sampleArr(prof.base, u) + microCrest * Math.sin(Math.PI * u));
        var lipCss = sampleArr(prof.lip, u);
        var topCss = Y_BASE - hCss;
        var botCss = Y_BASE + lipCss;
        topBuf[px] = topCss;
        botBuf[px] = botCss;

        var totalSpan = Math.max(0.5, botCss - topCss);
        for (var py = 0; py < pxH; py++) {
          var yCss = py / dpr;
          if (yCss >= topCss && yCss <= botCss) {
            var t = (yCss - topCss) / totalSpan;
            var dome = Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2) * 0.82));
            zBuf[py * pxW + px] = hCss * dome;
          }
        }
      }

      for (var py2 = 0; py2 < pxH; py2++) {
        var yCss2 = py2 / dpr;
        for (var px2 = 0; px2 < pxW; px2++) {
          var idx4 = (py2 * pxW + px2) * 4;
          var topC = topBuf[px2];
          var botC = botBuf[px2];
          var hLocal = Y_BASE - topC;

          // Contact ambient-occlusion shadow directly below yBase along footprint
          if (hLocal > 0.6 && yCss2 >= Y_BASE && yCss2 <= Y_BASE + 4.5 && yCss2 > botC - 0.4) {
            var aoDist = yCss2 - Y_BASE;
            var aoAlpha = Math.max(0, 0.42 * (1 - aoDist / 4.5));
            data[idx4] = 2;
            data[idx4 + 1] = 14;
            data[idx4 + 2] = 10;
            data[idx4 + 3] = Math.round(aoAlpha * 255);
          }

          if (hLocal < 0.35 || yCss2 < topC - 0.9 || yCss2 > botC + 0.9) continue;

          // Anti-aliased coverage
          var covTop = Math.max(0, Math.min(1, yCss2 - topC + 0.75));
          var covBot = Math.max(0, Math.min(1, botC - yCss2 + 0.75));
          var cov = Math.min(covTop, covBot);
          if (cov <= 0.02) continue;

          // 3D normal from z finite differences
          var pL = px2 > 0 ? zBuf[py2 * pxW + (px2 - 1)] : 0;
          var pR = px2 < pxW - 1 ? zBuf[py2 * pxW + (px2 + 1)] : 0;
          var pU = py2 > 0 ? zBuf[(py2 - 1) * pxW + px2] : 0;
          var pD = py2 < pxH - 1 ? zBuf[(py2 + 1) * pxW + px2] : 0;
          var nx = (pL - pR) * 0.55;
          var ny = (pU - pD) * 0.65;
          var nz = 1.0;
          var nLen = Math.hypot(nx, ny, nz);
          nx /= nLen;
          ny /= nLen;
          nz /= nLen;

          var ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
          var vertT = Math.max(0, Math.min(1, (yCss2 - topC) / Math.max(0.5, botC - topC)));
          var lightMix = Math.max(0, Math.min(1, 0.58 * ndotl + 0.42 * (1 - vertT * 0.85)));

          // Crisp sunlit white -> cool arctic-blue subsurface scattering
          var rCol = 164 + (255 - 164) * lightMix;
          var gCol = 198 + (255 - 198) * lightMix;
          var bCol = 230 + (255 - 230) * lightMix;

          // Micro-crystalline powder grain (±5%) + sparse pinpoint sunlit glints
          var gNoise = grainHash(px2, py2, rec.boxIndex);
          var grain = (gNoise - 0.5) * 24;
          if (lightMix > 0.72 && gNoise > 0.968) {
            rCol = 255;
            gCol = 255;
            bCol = 255;
          } else {
            rCol = Math.max(150, Math.min(255, rCol + grain));
            gCol = Math.max(188, Math.min(255, gCol + grain));
            bCol = Math.max(222, Math.min(255, bCol + grain * 0.7));
          }

          data[idx4] = Math.round(rCol);
          data[idx4 + 1] = Math.round(gCol);
          data[idx4 + 2] = Math.round(bCol);
          data[idx4 + 3] = Math.round(cov * 250);
        }
      }

      ctx.putImageData(img, 0, 0);
      rec.renderedWidth = w;
      canvas.classList.add("is-ready");
    }

    setTimeout(function () {
    // 5. Strict leaf-card selection & DOM-anchored cap mounting
    var rawEls = Array.prototype.slice.call(document.querySelectorAll(CARD_SELECTOR));
    var visibleCards = [];
    for (var i = 0; i < rawEls.length; i++) {
      var el = rawEls[i];
      if (el.closest("header, nav, .navbar, .nav-mobile-menu, footer")) continue;
      var st = getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden") continue;
      var r = el.getBoundingClientRect();
      if (r.width < 110 || r.height < 42) continue;
      visibleCards.push({
        el: el,
        rect: r,
        radius: parseFloat(st.borderTopLeftRadius) || 14,
        bt: parseFloat(st.borderTopWidth) || 0,
        bl: parseFloat(st.borderLeftWidth) || 0,
        br: parseFloat(st.borderRightWidth) || 0
      });
    }

    // Filter out parent containers that wrap other selected cards (except .map-wrapper)
    var leafCards = visibleCards.filter(function (cand) {
      if (cand.el.classList.contains("map-wrapper")) return true;
      for (var j = 0; j < visibleCards.length; j++) {
        if (visibleCards[j].el !== cand.el && cand.el.contains(visibleCards[j].el)) {
          return false;
        }
      }
      return true;
    });

    function drainBakeQueue() {
      bakeScheduled = false;
      if (bakeQueue.length === 0) return;
      var nextRec = bakeQueue.shift();
      renderSnowCap(nextRec);
      if (bakeQueue.length > 0) scheduleBake();
    }

    function scheduleBake() {
      if (bakeScheduled) return;
      bakeScheduled = true;
      setTimeout(drainBakeQueue, 0);
    }

    function enqueueBake(rec) {
      if (bakeQueue.indexOf(rec) === -1) bakeQueue.push(rec);
      scheduleBake();
    }

    var io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            function (entries) {
              for (var k = 0; k < entries.length; k++) {
                if (entries[k].isIntersecting) {
                  var target = entries[k].target;
                  for (var m = 0; m < records.length; m++) {
                    if (records[m].el === target && records[m].renderedWidth === 0) {
                      enqueueBake(records[m]);
                      io.unobserve(target);
                      break;
                    }
                  }
                }
              }
            },
            { rootMargin: "220px 0px" }
          )
        : null;

    var roTimer = 0;
    var roQueue = [];
    var ro =
      "ResizeObserver" in window
        ? new ResizeObserver(function (entries) {
            for (var k = 0; k < entries.length; k++) {
              var entry = entries[k];
              for (var m = 0; m < records.length; m++) {
                var rec = records[m];
                if (rec.el === entry.target) {
                  if (rec.renderedWidth > 0 && Math.abs(entry.contentRect.width - rec.renderedWidth) > 4) {
                    if (roQueue.indexOf(rec) === -1) roQueue.push(rec);
                  }
                  break;
                }
              }
            }
            if (roQueue.length > 0) {
              clearTimeout(roTimer);
              roTimer = setTimeout(function () {
                while (roQueue.length > 0) enqueueBake(roQueue.shift());
              }, 200);
            }
          })
        : null;

    var mountIdx = 0;
    var MOUNT_BATCH = 2;
    function mountNextBatch() {
      var end = Math.min(mountIdx + MOUNT_BATCH, leafCards.length);
      for (; mountIdx < end; mountIdx++) {
        var idx = mountIdx;
        var item = leafCards[idx];
        var cardEl = item.el;
        var isMap = cardEl.classList.contains("map-wrapper");
        var hostEl = isMap && cardEl.parentElement ? cardEl.parentElement : cardEl;
        hostEl.classList.add("rg-snow-host");

        var capCanvas = document.createElement("canvas");
        capCanvas.className = "rg-snow-cap";
        capCanvas.setAttribute("aria-hidden", "true");
        if (isMap) {
          capCanvas.style.left = cardEl.offsetLeft + "px";
          capCanvas.style.top = cardEl.offsetTop + "px";
          capCanvas.style.width = cardEl.offsetWidth + "px";
        } else {
          if (item.bt) capCanvas.style.top = -item.bt + "px";
          if (item.bl) capCanvas.style.left = -item.bl + "px";
          if (item.bl || item.br) capCanvas.style.width = "calc(100% + " + (item.bl + item.br) + "px)";
        }
        hostEl.appendChild(capCanvas);

        var profile = buildProfile(cardEl, idx, item.rect.width, item.radius);
        var rec = {
          el: cardEl,
          hostEl: hostEl,
          canvas: capCanvas,
          boxIndex: idx,
          isMap: isMap,
          profile: profile,
          hash: profile.hash,
          renderedWidth: 0
        };
        records.push(rec);

        if (io) io.observe(cardEl);
        else enqueueBake(rec);
        if (ro) ro.observe(cardEl);
      }
      if (mountIdx < leafCards.length) setTimeout(mountNextBatch, 0);
    }
    if (leafCards.length > 0) setTimeout(mountNextBatch, 0);
    }, 0);

    var winResizeTimer = 0;
    window.addEventListener(
      "resize",
      function () {
        clearTimeout(winResizeTimer);
        winResizeTimer = setTimeout(resizeFallCanvas, 180);
      },
      { passive: true }
    );
  }
})();
