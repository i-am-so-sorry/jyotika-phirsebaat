(() => {
  const TOTAL_PAGES = 11;
  let currentPage = 1;
  let antiGravOn = true;
  let mistRevealed = false;
  let envelopeOpened = false;
  let revealedCards = new Set();
  let selectedReply = "Okay maaf kiya! Achha tha yeh 🌸";
  let _allowProgrammaticCopy = false;
  let soundMuted = false;

  const $ = (id) => document.getElementById(id);
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionQuery.matches;

  const onMotionChange = (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      stopSpaceLoop();
      stopFxLoop();
      resetTilts(true);
    } else {
      startSpaceLoop();
    }
  };
  if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);

  function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2300);
  }

  function updateThemeMeta(isLight) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isLight ? "#fcebf6" : "#0a061c");
  }

  // ---------------- Gentle Offline Web Audio Tap Chimes ----------------
  let chimeCtx = null;
  function ensureChimeCtx() {
    if (soundMuted) return null;
    try {
      if (!chimeCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        chimeCtx = new AC();
      }
      if (chimeCtx.state === "suspended") chimeCtx.resume().catch(() => {});
      return chimeCtx.state === "running" ? chimeCtx : null;
    } catch (e) { return null; }
  }
  function playToneMini(ctx, freq, startOff, dur, vol, type) {
    const t0 = ctx.currentTime + startOff;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  function playChime(kind) {
    if (currentPage === 8) return;
    const ctx = ensureChimeCtx();
    if (!ctx) return;
    if (kind === "soft") {
      playToneMini(ctx, 587.33, 0, 0.16, 0.055, "sine");
    } else if (kind === "pop") {
      playToneMini(ctx, 659.25, 0, 0.18, 0.06, "triangle");
      playToneMini(ctx, 880.0, 0.04, 0.22, 0.04, "sine");
    } else if (kind === "open") {
      playToneMini(ctx, 523.25, 0, 0.28, 0.065, "sine");
      playToneMini(ctx, 659.25, 0.08, 0.30, 0.06, "sine");
      playToneMini(ctx, 783.99, 0.16, 0.42, 0.065, "triangle");
    } else if (kind === "sparkle") {
      playToneMini(ctx, 783.99, 0, 0.22, 0.055, "sine");
      playToneMini(ctx, 1046.5, 0.07, 0.32, 0.05, "sine");
    } else if (kind === "win") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playToneMini(ctx, f, i * 0.08, 0.45, 0.06, "sine"));
    }
  }

  // ---------------- Lazy Script Loader (Page 7 & Page 8 only download when needed!) ----------------
  const lazyLoaded = new Map();
  function loadScriptOnce(src) {
    if (lazyLoaded.has(src)) return lazyLoaded.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => {
        lazyLoaded.delete(src);
        reject(new Error("Failed to load " + src));
      };
      document.head.appendChild(s);
    });
    lazyLoaded.set(src, p);
    return p;
  }

  // ---------------- Volumetric 3D Sprite Atlas (Zero Per-Frame shadowBlur!) ----------------
  const spaceCanvas = $("space3dCanvas");
  const sCtx = spaceCanvas.getContext("2d", { alpha: true });
  let sW = 0, sH = 0, sDpr = 1;
  let mouseX = 0, mouseY = 0;
  let tiltGX = 0, tiltGY = 0;
  let camX = 0, camY = 0;
  let shapes3D = [];
  let stars3D = [];
  let _spaceRaf = null;
  let _spaceLast = 0;
  let spriteAtlas = null;

  function makeOffscreen(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
  }

  function buildSakuraSprite(rgb, isLight) {
    const size = 128, half = 64, r = 34;
    const c = makeOffscreen(size);
    const x = c.getContext("2d");
    x.translate(half, half);

    const halo = x.createRadialGradient(0, 0, 4, 0, 0, 58);
    halo.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${isLight ? 0.34 : 0.44})`);
    halo.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    x.fillStyle = halo;
    x.beginPath();
    x.arc(0, 0, 58, 0, Math.PI * 2);
    x.fill();

    for (let i = 0; i < 5; i++) {
      x.save();
      x.rotate((i * Math.PI * 2) / 5);
      const pg = x.createLinearGradient(0, -4, 0, -r * 1.18);
      pg.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`);
      pg.addColorStop(0.55, isLight ? "rgba(255,222,238,0.96)" : `rgba(${Math.min(255, rgb[0] + 30)},${Math.min(255, rgb[1] + 45)},${Math.min(255, rgb[2] + 30)},0.92)`);
      pg.addColorStop(1, "rgba(255,255,255,0.96)");
      x.fillStyle = pg;
      x.beginPath();
      x.moveTo(0, -2);
      x.bezierCurveTo(-18, -10, -20, -34, -6, -39);
      x.lineTo(0, -33);
      x.lineTo(6, -39);
      x.bezierCurveTo(20, -34, 18, -10, 0, -2);
      x.closePath();
      x.fill();
      x.strokeStyle = "rgba(255,255,255,0.52)";
      x.lineWidth = 1.2;
      x.stroke();
      x.restore();
    }

    const cg = x.createRadialGradient(-2, -2, 1, 0, 0, 10);
    cg.addColorStop(0, "#fffbeb");
    cg.addColorStop(0.55, "#fcd34d");
    cg.addColorStop(1, "#f59e0b");
    x.fillStyle = cg;
    x.beginPath();
    x.arc(0, 0, 8.5, 0, Math.PI * 2);
    x.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.25;
      x.fillStyle = "#fef3c7";
      x.beginPath();
      x.arc(Math.cos(a) * 12, Math.sin(a) * 12, 1.8, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  }

  function buildPetalSprite(rgb) {
    const c = makeOffscreen(96);
    const x = c.getContext("2d");
    x.translate(48, 48);
    const g = x.createLinearGradient(-16, -24, 16, 28);
    g.addColorStop(0, "rgba(255,255,255,0.96)");
    g.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.92)`);
    g.addColorStop(1, `rgba(${Math.max(0, rgb[0] - 48)},${Math.max(0, rgb[1] - 45)},${Math.max(0, rgb[2] - 20)},0.82)`);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, 26);
    x.bezierCurveTo(-24, 10, -24, -22, -4, -28);
    x.quadraticCurveTo(0, -22, 4, -28);
    x.bezierCurveTo(24, -22, 24, 10, 0, 26);
    x.closePath();
    x.fill();
    x.strokeStyle = "rgba(255,255,255,0.45)";
    x.lineWidth = 1.2;
    x.stroke();
    return c;
  }

  function buildHeartSprite(rgb, isLight) {
    const c = makeOffscreen(128);
    const x = c.getContext("2d");
    x.translate(64, 68);
    const halo = x.createRadialGradient(0, -6, 6, 0, -4, 58);
    halo.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${isLight ? 0.30 : 0.45})`);
    halo.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    x.fillStyle = halo;
    x.beginPath();
    x.arc(0, -4, 58, 0, Math.PI * 2);
    x.fill();

    const g = x.createRadialGradient(-13, -18, 4, 0, -2, 42);
    g.addColorStop(0, "#fff5fa");
    g.addColorStop(0.28, `rgba(${Math.min(255, rgb[0] + 25)},${Math.min(255, rgb[1] + 40)},${Math.min(255, rgb[2] + 25)},0.96)`);
    g.addColorStop(0.75, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.92)`);
    g.addColorStop(1, `rgba(${Math.max(0, rgb[0] - 60)},${Math.max(0, rgb[1] - 52)},${Math.max(0, rgb[2] - 25)},0.92)`);
    x.beginPath();
    x.moveTo(0, 28);
    x.bezierCurveTo(-38, 6, -42, -30, -18, -34);
    x.bezierCurveTo(-5, -36, 0, -22, 0, -17);
    x.bezierCurveTo(0, -22, 5, -36, 18, -34);
    x.bezierCurveTo(42, -30, 38, 6, 0, 28);
    x.closePath();
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = "rgba(255,255,255,0.68)";
    x.lineWidth = 1.6;
    x.stroke();

    x.save();
    x.translate(-15, -18);
    x.rotate(-0.58);
    x.fillStyle = "rgba(255,255,255,0.82)";
    x.beginPath();
    x.ellipse(0, 0, 10, 4.8, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
    return c;
  }

  function buildDiamondSprite(rgb, isLight) {
    const c = makeOffscreen(96);
    const x = c.getContext("2d");
    x.translate(48, 48);
    const halo = x.createRadialGradient(0, 0, 2, 0, 0, 44);
    halo.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${isLight ? 0.24 : 0.42})`);
    halo.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    x.fillStyle = halo;
    x.beginPath();
    x.arc(0, 0, 44, 0, Math.PI * 2);
    x.fill();

    const r = 24, w = 16;
    const facets = [
      { pts: [[0, -r], [-w, 0], [0, 0]], col: "rgba(255,255,255,0.92)" },
      { pts: [[0, -r], [w, 0], [0, 0]],  col: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.76)` },
      { pts: [[-w, 0], [0, r], [0, 0]],  col: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.56)` },
      { pts: [[w, 0], [0, r], [0, 0]],   col: `rgba(${Math.max(0, rgb[0] - 40)},${Math.max(0, rgb[1] - 30)},${Math.min(255, rgb[2] + 20)},0.82)` }
    ];
    for (const f of facets) {
      x.beginPath();
      x.moveTo(f.pts[0][0], f.pts[0][1]);
      x.lineTo(f.pts[1][0], f.pts[1][1]);
      x.lineTo(f.pts[2][0], f.pts[2][1]);
      x.closePath();
      x.fillStyle = f.col;
      x.fill();
    }
    x.strokeStyle = "rgba(255,255,255,0.7)";
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(0, -r); x.lineTo(w, 0); x.lineTo(0, r); x.lineTo(-w, 0); x.closePath();
    x.stroke();
    return c;
  }

  function buildOrbSprite(rgb, isLight) {
    const c = makeOffscreen(96);
    const x = c.getContext("2d");
    const g = x.createRadialGradient(48, 48, 2, 48, 48, 44);
    g.addColorStop(0, "rgba(255,255,255,0.92)");
    g.addColorStop(0.28, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${isLight ? 0.45 : 0.62})`);
    g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    x.fillStyle = g;
    x.beginPath();
    x.arc(48, 48, 44, 0, Math.PI * 2);
    x.fill();
    return c;
  }

  function buildSparkleSprite(color) {
    const c = makeOffscreen(64);
    const x = c.getContext("2d");
    x.translate(32, 32);
    const g = x.createRadialGradient(0, 0, 1, 0, 0, 26);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.4, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 26, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#ffffff";
    x.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      x.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
      x.lineTo(Math.cos(a + Math.PI / 4) * 3.8, Math.sin(a + Math.PI / 4) * 3.8);
    }
    x.closePath();
    x.fill();
    return c;
  }

  function buildSpriteAtlas() {
    const isLight = document.body.classList.contains("light-mode");
    const pal = isLight
      ? [[236, 72, 153], [168, 85, 247], [244, 114, 182], [251, 146, 179]]
      : [[244, 114, 182], [167, 139, 250], [103, 232, 249], [253, 186, 212]];
    spriteAtlas = {
      isLight,
      sakura: pal.slice(0, 3).map((rgb) => buildSakuraSprite(rgb, isLight)),
      petal: pal.map((rgb) => buildPetalSprite(rgb)),
      heart: [buildHeartSprite(pal[0], isLight), buildHeartSprite(pal[2], isLight), buildHeartSprite(pal[1], isLight)],
      diamond: [buildDiamondSprite(pal[1], isLight), buildDiamondSprite(pal[2], isLight)],
      orb: pal.map((rgb) => buildOrbSprite(rgb, isLight)),
      star: isLight ? buildOrbSprite([219, 39, 119], true) : buildOrbSprite([253, 230, 138], false),
      fx: [
        buildPetalSprite([244, 114, 182]),
        buildHeartSprite([236, 72, 153], isLight),
        buildSparkleSprite("rgba(253, 230, 138, 0.72)"),
        buildSparkleSprite("rgba(167, 139, 250, 0.72)")
      ]
    };
  }

  function resizeSpace() {
    sDpr = Math.min(window.devicePixelRatio || 1, 2);
    sW = window.innerWidth;
    sH = window.innerHeight;
    spaceCanvas.width = Math.round(sW * sDpr);
    spaceCanvas.height = Math.round(sH * sDpr);
    sCtx.setTransform(sDpr, 0, 0, sDpr, 0, 0);
  }

  function initSpace3D() {
    resizeSpace();
    buildSpriteAtlas();
    const isMobile = sW < 640;
    const count = isMobile ? 26 : 42;
    const kinds = ["sakura", "petal", "petal", "heart", "diamond", "orb"];

    shapes3D = Array.from({ length: count }, (_, i) => {
      const kind = kinds[i % kinds.length];
      return {
        x: (Math.random() - 0.5) * 1450,
        y: (Math.random() - 0.5) * 1060,
        z: 180 + Math.random() * 880,
        baseSize: kind === "orb" ? (30 + Math.random() * 28) : (kind === "sakura" ? (22 + Math.random() * 18) : (kind === "heart" ? (20 + Math.random() * 15) : (16 + Math.random() * 14))),
        vy: kind === "petal" ? (26 + Math.random() * 34) : (-16 - Math.random() * 24),
        vx: (Math.random() - 0.5) * 14,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.15,
        flip: Math.random() * Math.PI * 2,
        vflip: 0.7 + Math.random() * 1.3,
        sway: Math.random() * Math.PI * 2,
        kind,
        variant: i
      };
    });

    stars3D = Array.from({ length: isMobile ? 50 : 90 }, () => ({
      x: (Math.random() - 0.5) * 1650,
      y: (Math.random() - 0.5) * 1150,
      z: 150 + Math.random() * 900,
      phase: Math.random() * Math.PI * 2,
      speed: 1.0 + Math.random() * 1.8,
      r: 1.5 + Math.random() * 2.2
    }));
  }

  function shouldPauseSpace() {
    return (
      reducedMotion ||
      document.hidden ||
      document.body.classList.contains("screen-blackout") ||
      document.body.classList.contains("ascii-fullscreen") ||
      document.body.classList.contains("ny-fullscreen")
    );
  }

  function renderSpaceFrame(now) {
    _spaceRaf = null;
    if (shouldPauseSpace()) return;

    const dt = _spaceLast ? Math.min(0.05, Math.max(0.001, (now - _spaceLast) / 1000)) : 0.016;
    _spaceLast = now;

    const cx = sW * 0.5, cy = sH * 0.5, focal = 560;
    const mult = antiGravOn ? 1 : 0.16;
    const camEase = 1 - Math.exp(-4.2 * dt);
    camX += ((antiGravOn ? (mouseX + tiltGX) * 78 : 0) - camX) * camEase;
    camY += ((antiGravOn ? (mouseY + tiltGY) * 56 : 0) - camY) * camEase;

    sCtx.clearRect(0, 0, sW, sH);

    const starImg = spriteAtlas.star;
    const starBaseAlpha = spriteAtlas.isLight ? 0.52 : 0.90;
    for (let i = 0; i < stars3D.length; i++) {
      const st = stars3D[i];
      st.phase += st.speed * dt;
      st.y -= 9 * dt * mult;
      if (st.y < -580) st.y = 580;
      const sc = focal / (st.z + 100);
      const sx = cx + (st.x - camX * 0.55) * sc;
      const sy = cy + (st.y - camY * 0.55) * sc;
      if (sx < -20 || sx > sW + 20 || sy < -20 || sy > sH + 20) continue;
      const d = st.r * sc * 3.4;
      sCtx.globalAlpha = (0.24 + 0.72 * (0.5 + 0.5 * Math.sin(st.phase))) * starBaseAlpha * Math.min(1, sc);
      sCtx.drawImage(starImg, sx - d * 0.5, sy - d * 0.5, d, d);
    }

    shapes3D.sort((a, b) => b.z - a.z);
    for (let i = 0; i < shapes3D.length; i++) {
      const sh = shapes3D[i];
      sh.sway += 0.9 * dt * mult;
      sh.y += sh.vy * dt * mult;
      sh.x += (sh.vx + Math.sin(sh.sway) * 20) * dt * mult;
      sh.rot += sh.vrot * dt * mult;
      sh.flip += sh.vflip * dt * mult;

      if (sh.vy < 0 && sh.y < -560) { sh.y = 560; sh.x = (Math.random() - 0.5) * 1450; }
      else if (sh.vy > 0 && sh.y > 560) { sh.y = -560; sh.x = (Math.random() - 0.5) * 1450; }
      if (sh.x < -760) sh.x = 760;
      else if (sh.x > 760) sh.x = -760;

      const sc = focal / (sh.z + 90);
      const sx = cx + (sh.x - camX) * sc;
      const sy = cy + (sh.y - camY) * sc;
      const drawD = sh.baseSize * sc * 2.1;
      if (sx < -drawD || sx > sW + drawD || sy < -drawD || sy > sH + drawD) continue;

      sCtx.save();
      sCtx.globalAlpha = sh.kind === "orb"
        ? Math.min(0.42, Math.max(0.10, sc * 0.30))
        : Math.min(0.92, Math.max(0.22, sc * 0.78));
      sCtx.translate(sx, sy);
      if (sh.kind === "petal") {
        sCtx.rotate(sh.rot);
        sCtx.scale(0.25 + 0.75 * Math.abs(Math.cos(sh.flip)), 1);
      } else if (sh.kind === "sakura" || sh.kind === "diamond") {
        sCtx.rotate(sh.rot * 0.55);
      } else if (sh.kind === "heart") {
        sCtx.rotate(Math.sin(sh.sway * 0.8) * 0.16);
      }
      const list = spriteAtlas[sh.kind];
      sCtx.drawImage(list[sh.variant % list.length], -drawD * 0.5, -drawD * 0.5, drawD, drawD);
      sCtx.restore();
    }
    sCtx.globalAlpha = 1;
    _spaceRaf = requestAnimationFrame(renderSpaceFrame);
  }

  function startSpaceLoop() {
    if (_spaceRaf || shouldPauseSpace()) return;
    _spaceLast = 0;
    _spaceRaf = requestAnimationFrame(renderSpaceFrame);
  }
  function stopSpaceLoop() {
    if (_spaceRaf) { cancelAnimationFrame(_spaceRaf); _spaceRaf = null; }
  }

  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") {
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || e.beta == null) return;
      tiltGX = Math.max(-0.85, Math.min(0.85, e.gamma / 32));
      tiltGY = Math.max(-0.85, Math.min(0.85, (e.beta - 38) / 38));
    }, { passive: true });
  }

  // ---------------- Damped Spring 3D Tilt + Holographic Glare Engine ----------------
  let activeCards = [];
  let _tiltRaf = null;
  let _tiltLast = 0;
  let ptrX = window.innerWidth * 0.5;
  let ptrY = window.innerHeight * 0.5;
  let ptrInside = false;

  function refreshActiveCards() {
    const list = document.querySelectorAll(".screen.active .float-3d");
    activeCards = Array.from(list).map((el) => ({
      el, rx: 0, ry: 0, tz: 0, glare: 0, trX: 0, trY: 0, trZ: 0, tGlare: 0, mx: 50, my: 50
    }));
  }

  function updateTiltTargets() {
    if (!ptrInside || reducedMotion || !antiGravOn || currentPage === 8 || document.body.classList.contains("ascii-fullscreen")) {
      for (const c of activeCards) { c.trX = 0; c.trY = 0; c.trZ = 0; c.tGlare = 0; }
      return;
    }
    const rects = activeCards.map((c) => c.el.getBoundingClientRect());
    for (let i = 0; i < activeCards.length; i++) {
      const c = activeCards[i];
      const r = rects[i];
      if (!r.width || !r.height) continue;
      const relX = (ptrX - r.left) / r.width;
      const relY = (ptrY - r.top) / r.height;
      const inside = relX >= -0.25 && relX <= 1.25 && relY >= -0.25 && relY <= 1.25;
      const dx = Math.max(-1, Math.min(1, (ptrX - (r.left + r.width * 0.5)) / Math.max(200, r.width * 0.65)));
      const dy = Math.max(-1, Math.min(1, (ptrY - (r.top + r.height * 0.5)) / Math.max(200, r.height * 0.65)));
      const maxAngle = c.el.classList.contains("bouquet-hero") || c.el.classList.contains("bouquet-frame") || c.el.classList.contains("portrait") || c.el.classList.contains("envelope-card") ? 11 : 7.5;
      c.trY = dx * maxAngle;
      c.trX = -dy * maxAngle;
      c.trZ = inside ? 12 : 4;
      c.tGlare = inside ? 1 : 0;
      c.mx = Math.max(0, Math.min(100, relX * 100));
      c.my = Math.max(0, Math.min(100, relY * 100));
    }
  }

  function tickTilts(now) {
    _tiltRaf = null;
    const dt = _tiltLast ? Math.min(0.05, Math.max(0.001, (now - _tiltLast) / 1000)) : 0.016;
    _tiltLast = now;
    const k = 1 - Math.exp(-12 * dt);
    let moving = false;

    for (let i = 0; i < activeCards.length; i++) {
      const c = activeCards[i];
      c.rx += (c.trX - c.rx) * k;
      c.ry += (c.trY - c.ry) * k;
      c.tz += (c.trZ - c.tz) * k;
      c.glare += (c.tGlare - c.glare) * k;
      if (Math.abs(c.trX - c.rx) > 0.04 || Math.abs(c.trY - c.ry) > 0.04 || Math.abs(c.trZ - c.tz) > 0.08 || Math.abs(c.tGlare - c.glare) > 0.01) moving = true;
      c.el.style.setProperty("--rx", `${c.rx.toFixed(2)}deg`);
      c.el.style.setProperty("--ry", `${c.ry.toFixed(2)}deg`);
      c.el.style.setProperty("--tz", `${c.tz.toFixed(1)}px`);
      c.el.style.setProperty("--mx", `${c.mx.toFixed(1)}%`);
      c.el.style.setProperty("--my", `${c.my.toFixed(1)}%`);
      c.el.style.setProperty("--glare", c.glare.toFixed(3));
    }
    if (moving) _tiltRaf = requestAnimationFrame(tickTilts);
    else _tiltLast = 0;
  }

  function kickTiltLoop() {
    updateTiltTargets();
    if (!_tiltRaf && activeCards.length) _tiltRaf = requestAnimationFrame(tickTilts);
  }

  function resetTilts(immediate) {
    ptrInside = false;
    if (immediate) {
      if (_tiltRaf) { cancelAnimationFrame(_tiltRaf); _tiltRaf = null; }
      _tiltLast = 0;
      document.querySelectorAll(".float-3d").forEach((el) => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--tz", "0px");
        el.style.setProperty("--glare", "0");
      });
      activeCards.forEach((c) => { c.rx = c.ry = c.tz = c.glare = c.trX = c.trY = c.trZ = c.tGlare = 0; });
    } else kickTiltLoop();
  }

  // ---------------- On-Demand Burst FX + Throttled Finger-Trail Sparkles ----------------
  const fxCanvas = $("fxCanvas");
  const fxCtx = fxCanvas.getContext("2d", { alpha: true });
  let fxW = 0, fxH = 0, fxDpr = 1;
  let fxList = [];
  let _fxRaf = null;
  let _fxLast = 0;
  let _lastTrailTs = 0;

  function resizeFx() {
    fxDpr = Math.min(window.devicePixelRatio || 1, 2);
    fxW = window.innerWidth;
    fxH = window.innerHeight;
    fxCanvas.width = Math.round(fxW * fxDpr);
    fxCanvas.height = Math.round(fxH * fxDpr);
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
  }

  function spawnTrailSparkle(x, y) {
    if (reducedMotion || !spriteAtlas || fxList.length > 52) return;
    if (currentPage === 8 || document.body.classList.contains("ascii-fullscreen") || document.body.classList.contains("screen-blackout")) return;
    const now = performance.now();
    if (now - _lastTrailTs < 48) return;
    _lastTrailTs = now;
    fxList.push({
      x: x + (Math.random() - 0.5) * 12,
      y: y + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 44,
      vy: -32 - Math.random() * 44,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 4,
      flip: Math.random() * Math.PI * 2,
      vflip: 2 + Math.random() * 3,
      size: 12 + Math.random() * 11,
      life: 0,
      maxLife: 0.62 + Math.random() * 0.32,
      sprIdx: Math.random() < 0.55 ? 2 : (Math.random() < 0.72 ? 1 : 0)
    });
    startFxLoop();
  }

  function spawnHearts(x, y, count = 18) {
    if (reducedMotion || !spriteAtlas) return;
    const n = Math.min(34, count);
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9;
      const speed = 130 + Math.random() * 240;
      fxList.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        flip: Math.random() * Math.PI * 2,
        vflip: 2 + Math.random() * 4,
        size: 18 + Math.random() * 18,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.75,
        sprIdx: i % spriteAtlas.fx.length
      });
    }
    startFxLoop();
  }

  function spawnBurstFrom(el, count = 18) {
    if (!el) { spawnHearts(window.innerWidth * 0.5, window.innerHeight * 0.5, count); return; }
    const r = el.getBoundingClientRect();
    spawnHearts(r.left + r.width * 0.5, r.top + r.height * 0.5, count);
  }

  function renderFxFrame(now) {
    _fxRaf = null;
    const dt = _fxLast ? Math.min(0.05, Math.max(0.001, (now - _fxLast) / 1000)) : 0.016;
    _fxLast = now;

    fxCtx.clearRect(0, 0, fxW, fxH);
    const drag = Math.pow(0.96, dt * 60);
    const sprites = spriteAtlas ? spriteAtlas.fx : [];

    for (let i = fxList.length - 1; i >= 0; i--) {
      const p = fxList[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        fxList[i] = fxList[fxList.length - 1];
        fxList.pop();
        continue;
      }
      p.vx *= drag;
      p.vy = p.vy * drag + 160 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.flip += p.vflip * dt;

      const t = p.life / p.maxLife;
      const alpha = t < 0.15 ? (t / 0.15) : Math.max(0, 1 - Math.pow((t - 0.15) / 0.85, 1.5));
      const popScale = t < 0.16 ? (0.45 + 0.7 * (t / 0.16)) : (1.15 - 0.35 * t);
      const d = p.size * popScale;
      const spr = sprites[p.sprIdx];
      if (!spr) continue;

      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      if (p.sprIdx === 0) fxCtx.scale(0.3 + 0.7 * Math.abs(Math.cos(p.flip)), 1);
      fxCtx.drawImage(spr, -d * 0.5, -d * 0.5, d, d);
      fxCtx.restore();
    }
    fxCtx.globalAlpha = 1;

    if (fxList.length > 0 && !reducedMotion) _fxRaf = requestAnimationFrame(renderFxFrame);
    else { _fxLast = 0; fxCtx.clearRect(0, 0, fxW, fxH); }
  }

  function startFxLoop() {
    if (!_fxRaf && !reducedMotion) {
      _fxLast = 0;
      _fxRaf = requestAnimationFrame(renderFxFrame);
    }
  }
  function stopFxLoop() {
    if (_fxRaf) { cancelAnimationFrame(_fxRaf); _fxRaf = null; }
    _fxLast = 0;
    fxList.length = 0;
    fxCtx.clearRect(0, 0, fxW, fxH);
  }

  document.addEventListener("pointermove", (e) => {
    mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    if (e.pointerType !== "touch") {
      ptrX = e.clientX;
      ptrY = e.clientY;
      ptrInside = true;
      kickTiltLoop();
    }
    if (e.pointerType === "touch" || e.buttons > 0 || Math.random() < 0.35) {
      spawnTrailSparkle(e.clientX, e.clientY);
    }
  }, { passive: true });

  document.addEventListener("pointerleave", () => resetTilts(false), { passive: true });

  // ---------------- Collision-Aware Bouncy Dodging Button ----------------
  const dodgerResets = [];
  function setupDodger(arenaId, noBtnId, yesBtnId, msgId, lines) {
    const arena = $(arenaId);
    const noBtn = $(noBtnId);
    const yesBtn = $(yesBtnId);
    const msgEl = $(msgId);
    let count = 0;
    let lastJump = 0;

    function moveNoBtn(e) {
      const now = performance.now();
      if (e) { e.preventDefault(); e.stopPropagation(); }
      if (now - lastJump < 95) return;
      lastJump = now;

      if (!noBtn.classList.contains("escaped")) noBtn.classList.add("escaped");
      const aRect = arena.getBoundingClientRect();
      const bW = noBtn.offsetWidth || 160;
      const bH = noBtn.offsetHeight || 46;
      const yRect = yesBtn.getBoundingClientRect();
      const pad = 10;
      const rotMarginY = Math.ceil(bW * 0.025) + 4;
      const maxX = Math.max(pad, aRect.width - bW - pad);
      const maxY = Math.max(pad, aRect.height - bH - pad - rotMarginY);
      const minY = pad + rotMarginY;

      const yPadW = yRect.width * 0.14 + 14;
      const yPadH = yRect.height * 0.18 + 10 + rotMarginY;
      const yl = yRect.left - aRect.left - yPadW;
      const yr = yRect.right - aRect.left + yPadW;
      const yt = yRect.top - aRect.top - yPadH;
      const yb = yRect.bottom - aRect.top + yPadH;

      let bestX = pad, bestY = minY, bestDist = -1;
      for (let tries = 0; tries < 32; tries++) {
        const cx = pad + Math.random() * Math.max(0, maxX - pad);
        const cy = minY + Math.random() * Math.max(0, maxY - minY);
        const overlaps = cx < yr && cx + bW > yl && cy < yb && cy + bH > yt;
        const dCenter = Math.hypot((cx + bW * 0.5) - (yl + yr) * 0.5, (cy + bH * 0.5) - (yt + yb) * 0.5);
        if (!overlaps && dCenter > bestDist) { bestX = cx; bestY = cy; bestDist = dCenter; }
      }

      let tilt = (Math.random() - 0.5) * 5;
      if (bestDist < 0) {
        const leftSpace = yl - pad;
        const rightSpace = maxX - yr;
        if (leftSpace >= bW || rightSpace >= bW) {
          bestX = leftSpace >= rightSpace ? pad : maxX;
          bestY = Math.round((minY + maxY) * 0.5);
        } else {
          const rawAbove = yRect.top - aRect.top - bH - 8;
          const rawBelow = aRect.height - (yRect.bottom - aRect.top) - bH - 8;
          bestY = rawAbove >= rawBelow ? 6 : Math.max(6, aRect.height - bH - 6);
          bestX = Math.round(pad + Math.random() * Math.max(0, maxX - pad));
          tilt = 0;
        }
      }

      noBtn.style.left = `${Math.round(bestX)}px`;
      noBtn.style.top = `${Math.round(bestY)}px`;
      noBtn.style.transform = `rotate(${tilt.toFixed(1)}deg)`;

      msgEl.textContent = lines[count % lines.length];
      count++;
      yesBtn.style.transform = `scale(${Math.min(1.22, 1 + count * 0.05).toFixed(3)})`;
      playChime("soft");
    }

    function clampIfEscaped() {
      if (!noBtn.classList.contains("escaped")) return;
      const aRect = arena.getBoundingClientRect();
      const bW = noBtn.offsetWidth || 160;
      const bH = noBtn.offsetHeight || 46;
      if (!aRect.width || !aRect.height) return;
      const rotMarginY = Math.ceil(bW * 0.025) + 4;
      const maxX = Math.max(10, aRect.width - bW - 10);
      const maxY = Math.max(10 + rotMarginY, aRect.height - bH - 10 - rotMarginY);
      const curX = parseFloat(noBtn.style.left) || 10;
      const curY = parseFloat(noBtn.style.top) || (10 + rotMarginY);
      noBtn.style.left = `${Math.round(Math.max(10, Math.min(maxX, curX)))}px`;
      noBtn.style.top = `${Math.round(Math.max(10 + rotMarginY, Math.min(maxY, curY)))}px`;
    }

    noBtn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") moveNoBtn(e); });
    noBtn.addEventListener("pointerdown", (e) => moveNoBtn(e));
    noBtn.addEventListener("click", (e) => moveNoBtn(e));

    const reset = () => {
      count = 0;
      noBtn.classList.remove("escaped");
      noBtn.style.left = "";
      noBtn.style.top = "";
      noBtn.style.transform = "";
      yesBtn.style.transform = "";
      msgEl.textContent = "";
    };
    dodgerResets.push({ reset, clampIfEscaped });
    return reset;
  }

  const resetDodge1 = setupDodger("dodgeArena1", "noStartBtn", "yesStartBtn", "dodgeMsg1", [
    "Arre, No button khud bhaag gaya 😂",
    "Please na... ek baar toh sun lijiye 🥺",
    "Itna gussa achha nahi hota 🌸",
    "Button bhi chahta hai aap Haan bol dein ✨"
  ]);
  const resetDodge2 = setupDodger("dodgeArena2", "forgiveNoBtn", "forgiveYesBtn", "dodgeMsg2", [
    "Oops! Yeh button pakad mein nahi aayega 😂",
    "Chalo na, itni cute sorry par toh maaf kar dijiye 🥺",
    "Okay chocolate/coffee meri taraf se 🍫",
    "Haan wala button dekho kitna chamak raha hai 🌸"
  ]);

  // ---------------- Page 2: Smooth DPR-Scaled Frosted Breath-Glass Wipe ----------------
  const mistCanvas = $("mistCanvas");
  const mistCtx = mistCanvas.getContext("2d");
  const mistMask = document.createElement("canvas");
  const maskCtx = mistMask.getContext("2d");
  const mistProbe = document.createElement("canvas");
  mistProbe.width = 40;
  mistProbe.height = 24;
  const probeCtx = mistProbe.getContext("2d", { willReadFrequently: true });

  let wiping = false, lastMistPt = null, mistMoves = 0;

  function updateMistMeter(pct) {
    const v = Math.max(0, Math.min(100, Math.round(pct)));
    const fill = $("mistMeterFill");
    const label = $("mistMeterTxt");
    if (fill) fill.style.width = `${v}%`;
    if (label) label.textContent = mistRevealed ? "Cleared ✨" : `${v}% clear`;
  }

  function paintMistSurface() {
    const w = mistMask.width, h = mistMask.height;
    if (!w || !h) return;
    const isLight = document.body.classList.contains("light-mode");
    mistCtx.globalCompositeOperation = "source-over";
    mistCtx.clearRect(0, 0, w, h);

    const g = mistCtx.createLinearGradient(0, 0, w, h);
    if (isLight) {
      g.addColorStop(0, "rgba(253, 234, 245, 0.97)");
      g.addColorStop(0.5, "rgba(246, 232, 255, 0.97)");
      g.addColorStop(1, "rgba(232, 238, 255, 0.96)");
    } else {
      g.addColorStop(0, "rgba(46, 26, 78, 0.96)");
      g.addColorStop(0.5, "rgba(64, 30, 86, 0.95)");
      g.addColorStop(1, "rgba(32, 26, 68, 0.96)");
    }
    mistCtx.fillStyle = g;
    mistCtx.fillRect(0, 0, w, h);

    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 65; i++) {
      mistCtx.fillStyle = isLight
        ? (i % 2 === 0 ? "rgba(219, 39, 119, 0.16)" : "rgba(255, 255, 255, 0.65)")
        : (i % 2 === 0 ? "rgba(253, 230, 138, 0.24)" : "rgba(103, 232, 249, 0.22)");
      mistCtx.beginPath();
      mistCtx.arc(rand() * w, rand() * h, (1.2 + rand() * 3.0) * (w / 420), 0, Math.PI * 2);
      mistCtx.fill();
    }

    const sheen = mistCtx.createLinearGradient(w * 0.1, 0, w * 0.55, h);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, isLight ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.12)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    mistCtx.fillStyle = sheen;
    mistCtx.fillRect(0, 0, w, h);

    mistCtx.fillStyle = isLight ? "#6b2152" : "#fff4fc";
    mistCtx.font = `italic 600 ${Math.round(16 * (w / 400))}px Georgia, serif`;
    mistCtx.textAlign = "center";
    mistCtx.textBaseline = "middle";
    mistCtx.fillText("Wipe here gently 🌫️✨", w * 0.5, h * 0.5);

    mistCtx.globalCompositeOperation = "destination-out";
    mistCtx.drawImage(mistMask, 0, 0);
    mistCtx.globalCompositeOperation = "source-over";
  }

  function initMistCanvas(preserveProgress) {
    const wrap = $("mistWrap");
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (preserveProgress && mistMask.width && !mistRevealed) { paintMistSurface(); return; }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
    mistCanvas.width = w; mistCanvas.height = h;
    mistMask.width = w; mistMask.height = h;
    maskCtx.clearRect(0, 0, w, h);
    mistCanvas.style.opacity = "1";
    mistCanvas.style.pointerEvents = "auto";
    mistCanvas.style.transform = "";
    mistRevealed = false;
    mistMoves = 0;
    lastMistPt = null;
    updateMistMeter(0);
    $("revealMistBtn").style.display = "inline-flex";
    $("toPage3Btn").style.display = "none";
    paintMistSurface();
  }

  function measureMistCleared() {
    probeCtx.clearRect(0, 0, 40, 24);
    probeCtx.drawImage(mistMask, 0, 0, 40, 24);
    const d = probeCtx.getImageData(0, 0, 40, 24).data;
    let cleared = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 100) cleared++;
    return (cleared / (40 * 24)) * 100;
  }

  function wipeSegment(cx, cy) {
    if (mistRevealed || !mistCanvas.width) return;
    const rect = mistCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const sx = mistCanvas.width / rect.width, sy = mistCanvas.height / rect.height;
    const x = (cx - rect.left) * sx, y = (cy - rect.top) * sy, r = 34 * sx;
    const draw = (t) => {
      t.lineCap = "round"; t.lineJoin = "round"; t.lineWidth = r * 2;
      t.beginPath();
      if (lastMistPt) { t.moveTo(lastMistPt.x, lastMistPt.y); t.lineTo(x, y); }
      else { t.moveTo(x, y); t.lineTo(x + 0.1, y); }
      t.stroke();
    };
    maskCtx.globalCompositeOperation = "source-over";
    maskCtx.strokeStyle = "#ffffff";
    draw(maskCtx);
    mistCtx.globalCompositeOperation = "destination-out";
    mistCtx.strokeStyle = "#000000";
    draw(mistCtx);
    mistCtx.globalCompositeOperation = "source-over";
    lastMistPt = { x, y };
    mistMoves++;
    if (mistMoves % 4 === 0) {
      const pct = measureMistCleared();
      updateMistMeter(Math.min(100, (pct / 58) * 100));
      if (pct >= 58) finishMist();
    }
  }

  function finishMist() {
    if (mistRevealed) return;
    mistRevealed = true;
    wiping = false;
    lastMistPt = null;
    updateMistMeter(100);
    mistCanvas.style.opacity = "0";
    mistCanvas.style.transform = "scale(1.04)";
    mistCanvas.style.pointerEvents = "none";
    $("revealMistBtn").style.display = "none";
    $("toPage3Btn").style.display = "inline-flex";
    playChime("sparkle");
    spawnBurstFrom($("mistWrap"), 26);
  }

  if (window.PointerEvent) {
    mistCanvas.addEventListener("pointerdown", (e) => {
      wiping = true; lastMistPt = null;
      try { mistCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      wipeSegment(e.clientX, e.clientY);
    });
    mistCanvas.addEventListener("pointermove", (e) => { if (wiping) wipeSegment(e.clientX, e.clientY); });
    const endWipe = () => { wiping = false; lastMistPt = null; };
    mistCanvas.addEventListener("pointerup", endWipe);
    mistCanvas.addEventListener("pointercancel", endWipe);
  } else {
    mistCanvas.addEventListener("touchstart", (e) => {
      e.preventDefault(); wiping = true; lastMistPt = null;
      if (e.touches[0]) wipeSegment(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    mistCanvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      if (wiping && e.touches[0]) wipeSegment(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    mistCanvas.addEventListener("touchend", () => { wiping = false; lastMistPt = null; });
  }

  // ---------------- Page 3: 3D Sealed Envelope Opening ----------------
  function resetEnvelope() {
    envelopeOpened = false;
    const st = $("envelopeStage"), card = $("envelopeCard"), letter = $("letterCard");
    if (st) st.classList.remove("hidden");
    if (card) card.classList.remove("opening");
    if (letter) {
      letter.classList.add("letter-locked");
      letter.classList.remove("letter-unfolded");
    }
  }
  function openEnvelope() {
    if (envelopeOpened) return;
    envelopeOpened = true;
    const st = $("envelopeStage"), card = $("envelopeCard"), letter = $("letterCard");
    playChime("open");
    spawnBurstFrom($("openEnvelopeBtn") || card, 28);
    if (card) card.classList.add("opening");
    setTimeout(() => {
      if (st) st.classList.add("hidden");
      if (letter) {
        letter.classList.remove("letter-locked");
        letter.classList.add("letter-unfolded");
      }
      refreshActiveCards();
    }, 460);
  }
  if ($("openEnvelopeBtn")) $("openEnvelopeBtn").addEventListener("click", (e) => { e.stopPropagation(); openEnvelope(); });
  if ($("envelopeCard")) {
    $("envelopeCard").addEventListener("click", openEnvelope);
    $("envelopeCard").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEnvelope(); }
    });
  }

  // ---------------- Page 5: Tap-to-Reveal Cards ----------------
  const CARDS_DATA = [
    { tag: "01 · ALWAYS RESPECT", text: "Aapki izzat aur aapka comfort mere liye sabse upar hai—kabhi koi baat buri lage, toh bas aapka ek shabd kafi hoga." },
    { tag: "02 · ZERO EGO, ONLY PEACE", text: "Aapse baat karke jo sukoon milta hai woh kahin aur nahi—aapke saamne mere liye koi ego kabhi mayne nahi rakhega." },
    { tag: "03 · GROWING EVERY DAY", text: "Aapki expectations ko samajhkar main har din khud ko behtar banane ki koshish karunga." },
    { tag: "04 · ALWAYS RESPECTING YOU", text: "Aapka respect, bharosa aur dosti mere liye hamesha important rahegi." }
  ];

  function renderRevealCards() {
    const stack = $("revealCardsStack");
    stack.innerHTML = "";
    revealedCards = new Set();
    $("cardCountTxt").textContent = `Har card par tap kariyega (0 / ${CARDS_DATA.length} padha)`;
    $("toPage5Btn").style.display = "none";

    CARDS_DATA.forEach((c, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "reveal-card float-3d";
      btn.innerHTML = `
        <div class="reveal-card-header"><span>${c.tag}</span><span class="st">Tap</span></div>
        <div class="reveal-card-body">${c.text}</div>
        <div class="reveal-tap-badge">Tap to uncover ✨</div>
      `;
      btn.addEventListener("click", () => {
        if (revealedCards.has(idx)) return;
        revealedCards.add(idx);
        btn.classList.add("revealed");
        btn.querySelector(".st").textContent = "Read ✓";
        $("cardCountTxt").textContent = `Har card par tap kariyega (${revealedCards.size} / ${CARDS_DATA.length} padha)`;
        playChime(revealedCards.size === CARDS_DATA.length ? "sparkle" : "pop");
        spawnBurstFrom(btn, 16);
        if (revealedCards.size === CARDS_DATA.length) $("toPage5Btn").style.display = "inline-flex";
      });
      stack.appendChild(btn);
    });
    if (currentPage === 5) refreshActiveCards();
  }

  // ---------------- Fast Native Streaming Audio Engine + Next-Page Prefetch ----------------
  const TRACK_FILES = {
    1: "assets/audio/track-01.mp3",
    2: "assets/audio/track-02.mp3",
    3: "assets/audio/track-03.m4a",
    5: "assets/audio/track-05.mp3",
    6: "assets/audio/track-06.mp3",
    7: "assets/audio/track-07.mp3",
    9: "assets/audio/track-09.mp3",
    10: "assets/audio/track-10.mp3",
    11: "assets/audio/track-11.mp3"
  };
  const pagePlayer = $("pagePlayer");
  const prefetchPlayer = $("prefetchPlayer");
  let activeTrackUrl = "";
  let prefetchedUrl = "";
  let wantedPage = 1;

  const ASCII_TRACK_URL = "assets/audio/track-07-ascii.mp3";

  function prefetchNextAudio(page) {
    if (page === 7 && !_asciiStageShown) {
      if (prefetchedUrl !== ASCII_TRACK_URL) {
        prefetchedUrl = ASCII_TRACK_URL;
        prefetchPlayer.src = prefetchedUrl;
      }
      return;
    }
    for (let next = page + 1; next <= TOTAL_PAGES; next++) {
      if (TRACK_FILES[next]) {
        if (prefetchedUrl !== TRACK_FILES[next]) {
          prefetchedUrl = TRACK_FILES[next];
          prefetchPlayer.src = prefetchedUrl;
        }
        break;
      }
    }
  }

  function tryPlayBg() {
    if (soundMuted || !activeTrackUrl || currentPage === 4 || currentPage === 8) return;
    const p = pagePlayer.play();
    if (p && p.catch) p.catch(() => {});
  }

  function playPageAudio(page) {
    wantedPage = page;
    const useAscii = (page === 7 && _asciiStageShown && !_asciiWiped);
    const nextUrl = useAscii ? ASCII_TRACK_URL : (TRACK_FILES[page] || "");
    if (!nextUrl) {
      pagePlayer.pause();
      pagePlayer.volume = 1;
      activeTrackUrl = "";
      prefetchNextAudio(page);
      return;
    }
    if (activeTrackUrl !== nextUrl) {
      activeTrackUrl = nextUrl;
      pagePlayer.src = nextUrl;
      pagePlayer.currentTime = 0;
    }
    pagePlayer.loop = !useAscii;
    pagePlayer.volume = 1;
    pagePlayer.muted = soundMuted;
    tryPlayBg();
    prefetchNextAudio(page);
  }

  let _nyResumeFn = null;
  let _nyAudioCleanup = null;
  let _nySetMutedFn = null;

  function unlockAudio() {
    ensureChimeCtx();
    if (_nyResumeFn) _nyResumeFn();
    tryPlayBg();
  }
  document.addEventListener("pointerdown", unlockAudio, { capture: true, passive: true });
  document.addEventListener("touchend", unlockAudio, { capture: true, passive: true });
  document.addEventListener("click", unlockAudio, true);
  document.addEventListener("keydown", unlockAudio, true);

  // ---------------- Navigation & Read-Only Progress ----------------
  function renderDots() {
    $("backBtn").classList.toggle("invisible", currentPage === 1);
    const fill = $("chapterProgressFill");
    const label = $("chapterProgressLabel");
    if (fill) fill.style.width = `${(currentPage / TOTAL_PAGES) * 100}%`;
    if (label) label.textContent = `${currentPage} / ${TOTAL_PAGES}`;
  }

  function goToPage(num, forceUnlock) {
    if (num < 1 || num > TOTAL_PAGES) return;
    if (currentPage === 8 && _nyLockedActive && !forceUnlock) return;
    if (num === 8 && isNewYearLocked()) {
      num = currentPage > 8 ? 7 : 9;
    }
    resetTilts(true);
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    const va = $("voiceAudio");
    if (currentPage === 4 && num !== 4 && va) va.pause();

    currentPage = num;
    document.body.dataset.page = String(num);
    const target = $(`screen-${num}`);
    if (target) target.classList.add("active");
    renderDots();
    refreshActiveCards();

    // Smart prefetch for lazy JS modules!
    if (num === 6 && !isPortraitsLocked()) loadScriptOnce("assets/page7.js").catch(() => {});
    if (num === 7 && !isNewYearLocked()) loadScriptOnce("assets/page8.js").catch(() => {});

    playPageAudio(num);
    if (window.scrollY > 4) window.scrollTo(0, 0);

    if (num === 2 && !mistRevealed) requestAnimationFrame(() => initMistCanvas(mistMask.width > 0));
    if (num !== 7) {
      document.body.classList.remove("ascii-fullscreen");
      const st = $("asciiStage");
      if (st) { st.classList.remove("visible"); st.hidden = true; }
    }
    if (num === 7) openProtectedPortraits();
    if (num === 8) {
      stopSpaceLoop();
      startNewYearShow();
    } else {
      stopNewYearShow();
      startSpaceLoop();
    }
  }

  // ---------------- WhatsApp & Copy Reply ----------------
  function updateWaReply(msg) {
    selectedReply = msg;
    const prev = $("replyPreview");
    const link = $("waReplyLink");
    if (prev) prev.textContent = `"${msg}"`;
    if (link) link.href = `https://wa.me/919455508408?text=${encodeURIComponent(msg)}`;
  }

  function copyReply(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast("Reply copied — paste it in WhatsApp 🌸"))
        .catch(() => fallbackCopy(text));
    } else fallbackCopy(text);
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    _allowProgrammaticCopy = true;
    try { document.execCommand("copy"); showToast("Reply copied — paste it in WhatsApp 🌸"); } catch (e) {}
    _allowProgrammaticCopy = false;
    document.body.removeChild(ta);
  }

  // ---------------- Event Wiring ----------------
  $("backBtn").addEventListener("click", () => { if (currentPage > 1) { playChime("soft"); goToPage(currentPage - 1); } });

  $("themeBtn").addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-mode");
    $("themeBtn").textContent = isLight ? "🌙" : "☀️";
    updateThemeMeta(isLight);
    buildSpriteAtlas();
    playChime("soft");
    if (currentPage === 2 && !mistRevealed) initMistCanvas(true);
  });

  $("yesStartBtn").addEventListener("click", () => {
    playChime("pop");
    spawnBurstFrom($("yesStartBtn"), 26);
    goToPage(2);
  });
  $("revealMistBtn").addEventListener("click", finishMist);
  $("toPage3Btn").addEventListener("click", () => { playChime("soft"); goToPage(3); });
  $("toPage4Btn").addEventListener("click", () => { playChime("soft"); goToPage(4); });
  $("toPromisesBtn").addEventListener("click", () => { playChime("soft"); goToPage(5); });
  $("toPage5Btn").addEventListener("click", () => { playChime("soft"); goToPage(6); });

  function openCutenessWarning() {
    playChime("soft");
    const m = $("cutenessWarnModal");
    if (!m) { goToPage(7); return; }
    m.hidden = false;
    void m.offsetHeight;
    requestAnimationFrame(() => m.classList.add("visible"));
  }
  function closeCutenessWarning() {
    const m = $("cutenessWarnModal");
    if (!m) return;
    m.classList.remove("visible");
    setTimeout(() => { m.hidden = true; }, 350);
  }
  $("toPage6Btn").addEventListener("click", openCutenessWarning);
  if ($("cutenessProceedBtn")) $("cutenessProceedBtn").addEventListener("click", () => { playChime("pop"); closeCutenessWarning(); goToPage(7); });
  if ($("cutenessStayBtn")) $("cutenessStayBtn").addEventListener("click", closeCutenessWarning);
  if ($("toQuestionBtn")) $("toQuestionBtn").addEventListener("click", () => { unlockAudio(); goToPage(8); });

  $("forgiveYesBtn").addEventListener("click", () => {
    playChime("win");
    spawnBurstFrom($("forgiveYesBtn"), 32);
    goToPage(10);
  });
  $("toPage8Btn").addEventListener("click", () => {
    playChime("sparkle");
    spawnBurstFrom($("toPage8Btn"), 28);
    goToPage(11);
  });

  if ($("reactionRow")) {
    $("reactionRow").addEventListener("click", (e) => {
      const btn = e.target.closest(".react-btn");
      if (!btn) return;
      document.querySelectorAll(".react-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      updateWaReply(btn.dataset.msg);
      playChime("pop");
      spawnBurstFrom(btn, 14);
    });
  }
  if ($("copyReplyBtn")) $("copyReplyBtn").addEventListener("click", () => { playChime("soft"); copyReply(selectedReply); });
  $("replayBtn").addEventListener("click", () => {
    playChime("soft");
    mistRevealed = false;
    mistMask.width = 0;
    mistMask.height = 0;
    resetEnvelope();
    resetDodge1();
    resetDodge2();
    renderRevealCards();
    goToPage(1);
  });

  let _resizeDebounce = null;
  window.addEventListener("resize", () => {
    resizeSpace();
    resizeFx();
    dodgerResets.forEach((d) => d.clampIfEscaped());
    clearTimeout(_resizeDebounce);
    _resizeDebounce = setTimeout(() => {
      if (currentPage === 2 && !mistRevealed) initMistCanvas(false);
    }, 120);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      unlockAudio();
      startSpaceLoop();
    } else {
      pagePlayer.pause();
      stopSpaceLoop();
    }
  });
  window.addEventListener("pagehide", () => { pagePlayer.pause(); stopSpaceLoop(); });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { playPageAudio(wantedPage); startSpaceLoop(); }
  });

  // ---------------- Page 4: Personal Voice Note Player (Always Replayable) ----------------
  const VOICE_FILE_URL = "assets/audio/voice-note.mp3";
  try {
    localStorage.removeItem("dilSeVoiceLocked_v1");
    localStorage.removeItem("dilSePortraitsLocked_v5");
    localStorage.removeItem("dilSeNewYearLocked_v1");
  } catch (e) {}

  function isVoiceLocked() { return false; }

  const voiceAudio = $("voiceAudio");
  const voiceCard = document.querySelector(".voice-note-card");
  const voicePlay = $("voicePlay"), voiceSeek = $("voiceSeek");
  const voiceBack = $("voiceBack"), voiceForward = $("voiceForward");

  function formatVoiceTime(t) {
    t = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
    return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  }
  function syncVoice() {
    $("voiceElapsed").textContent = formatVoiceTime(voiceAudio.currentTime);
    $("voiceDuration").textContent = formatVoiceTime(voiceAudio.duration);
    voiceSeek.value = voiceAudio.currentTime || 0;
  }
  if (voiceAudio) {
    voiceAudio.src = VOICE_FILE_URL;
    voiceAudio.addEventListener("loadedmetadata", () => {
      if (!Number.isFinite(voiceAudio.duration)) return;
      voiceSeek.max = voiceAudio.duration;
      [voicePlay, voiceSeek, voiceBack, voiceForward].forEach((x) => { x.disabled = false; });
      syncVoice();
    });
    voiceAudio.addEventListener("timeupdate", syncVoice);
    voiceAudio.addEventListener("play", () => {
      voicePlay.textContent = "❚❚";
      voicePlay.setAttribute("aria-label", "Pause recording");
      if (voiceCard) voiceCard.classList.add("is-playing");
    });
    const resetVoiceButton = () => {
      voicePlay.textContent = "▶";
      voicePlay.setAttribute("aria-label", "Play recording");
      if (voiceCard) voiceCard.classList.remove("is-playing");
    };
    voiceAudio.addEventListener("pause", resetVoiceButton);
    voiceAudio.addEventListener("ended", resetVoiceButton);
    voiceAudio.addEventListener("error", () => {
      [voicePlay, voiceSeek, voiceBack, voiceForward].forEach((x) => { x.disabled = true; });
      resetVoiceButton();
    });
    voicePlay.addEventListener("click", () => {
      if (voiceAudio.paused) voiceAudio.play().catch(() => {});
      else voiceAudio.pause();
    });
    voiceSeek.addEventListener("input", () => {
      voiceAudio.currentTime = Number(voiceSeek.value); syncVoice();
    });
    const skipVoice = (n) => {
      if (!Number.isFinite(voiceAudio.duration)) return;
      voiceAudio.currentTime = Math.max(0, Math.min(voiceAudio.duration, voiceAudio.currentTime + n));
      syncVoice();
    };
    voiceBack.addEventListener("click", () => skipVoice(-10));
    voiceForward.addEventListener("click", () => skipVoice(10));
  }

  // ---------------- Page 7: Lazy-Loaded Portraits + 60 FPS ASCII Reveal (Replayable) ----------------
  let _portraitData = null;
  let _asciiData = null;
  let _portraitsStarted = false;
  let _portraitsWiped = false;
  let _asciiWiped = false;
  let _asciiRaf = null;
  let _asciiResizeHandler = null;
  let _asciiStageShown = false;
  try {
    ["v1", "v2", "v3", "v4", "v5"].forEach((v) => localStorage.removeItem("dilSePortraitsLocked_" + v));
  } catch (e) {}

  function isPortraitsLocked() { return false; }

  function wipeRawPortraits() {
    if (_portraitsWiped) return;
    _portraitsWiped = true;
    document.querySelectorAll(".protected-photo").forEach((el) => {
      el.classList.add("fading-out");
    });
  }

  function wipeAllPage7Media() {
    wipeRawPortraits();
    _asciiWiped = true;
    if (_asciiRaf) { cancelAnimationFrame(_asciiRaf); _asciiRaf = null; }
    if (_asciiResizeHandler) { window.removeEventListener("resize", _asciiResizeHandler); _asciiResizeHandler = null; }
    const badge = $("p7Loading");
    if (badge) badge.classList.remove("visible");
    const grid = document.querySelector("#screen-7 .portrait-grid");
    if (grid) grid.classList.add("grid-hidden");
    const lockedNote = $("portraitsLockedNote");
    if (lockedNote) lockedNote.classList.add("visible");
    const qBtn = $("toQuestionBtn");
    if (qBtn) {
      qBtn.hidden = false;
      qBtn.style.display = "inline-flex";
    }

    const stage = $("asciiStage"), canvas = $("asciiPortraitCanvas");
    if (canvas) { const c = canvas.getContext("2d"); if (c) c.clearRect(0, 0, canvas.width, canvas.height); }
    document.body.classList.remove("ascii-fullscreen");
    startSpaceLoop();
    if (stage) {
      stage.classList.remove("visible");
      setTimeout(() => { stage.hidden = true; }, 900);
    }
    // Reset so revisiting Page 7 replays smoothly every time
    _portraitsStarted = false;
    _portraitsWiped = false;
    _asciiWiped = false;
    _asciiStageShown = false;
  }

  function openProtectedPortraits() {
    if (isPortraitsLocked()) { wipeAllPage7Media(); return; }
    if (_portraitsStarted) {
      if (_asciiStageShown && !_asciiWiped) {
        const stage = $("asciiStage");
        if (stage) {
          document.body.classList.add("ascii-fullscreen");
          stopSpaceLoop();
          stage.hidden = false;
          requestAnimationFrame(() => stage.classList.add("visible"));
        }
      }
      return;
    }

    const badge = $("p7Loading");
    if (!window.__PAGE7_DATA) {
      if (badge) badge.classList.add("visible");
      loadScriptOnce("assets/page7.js").then(() => {
        if (badge) badge.classList.remove("visible");
        if (currentPage === 7) beginProtectedPortraits();
      }).catch(() => {
        if (badge) badge.textContent = "Couldn't load — tap below to continue ✨";
        const qBtn = $("toQuestionBtn");
        if (qBtn) { qBtn.hidden = false; qBtn.style.display = "inline-flex"; }
      });
      return;
    }
    beginProtectedPortraits();
  }

  function beginProtectedPortraits() {
    if (_portraitsStarted || isPortraitsLocked() || !window.__PAGE7_DATA) return;
    _portraitsStarted = true;
    _portraitsWiped = false;
    _asciiWiped = false;
    _asciiStageShown = false;
    const gridReset = document.querySelector("#screen-7 .portrait-grid");
    if (gridReset) gridReset.classList.remove("grid-hidden");
    const noteReset = $("portraitsLockedNote");
    if (noteReset) noteReset.classList.remove("visible");
    const qBtnReset = $("toQuestionBtn");
    if (qBtnReset) { qBtnReset.hidden = true; qBtnReset.style.display = "none"; }
    _portraitData = window.__PAGE7_DATA.portraits;
    _asciiData = window.__PAGE7_DATA.ascii;

    document.querySelectorAll(".protected-photo").forEach((el) => {
      el.classList.remove("fading-out");
      const i = Number(el.dataset.portraitIdx);
      if (_portraitData && _portraitData[i]) el.style.backgroundImage = `url('${_portraitData[i]}')`;
    });

    const pCols = _asciiData.cols, pRows = _asciiData.rows;
    const phrase = _asciiData.phrase, pLen = phrase.length;
    const brGrid = new Uint8Array(pCols * pRows);
    for (let r = 0; r < pRows; r++) {
      const line = _asciiData.br[r], off = r * pCols;
      for (let c = 0; c < pCols; c++) brGrid[off + c] = parseInt(line[c], 16) || 0;
    }

    const lutBase = new Array(16), lutTwinkle = new Array(16);
    for (let lvl = 0; lvl < 16; lvl++) {
      const b = Math.round(48 + ((Math.max(1, lvl) - 1) / 14) * 207);
      lutBase[lvl] = `rgb(${Math.min(255, b + 6)},${b},${Math.min(255, b + 14)})`;
      lutTwinkle[lvl] = `rgb(${Math.min(255, b + 26)},${Math.min(255, b + 20)},${Math.min(255, b + 34)})`;
    }
    const ambientDim = "rgb(48,35,58)", ambientPulse = "rgb(66,50,76)";
    const waveBright = "rgb(255,244,252)", waveDim = "rgb(154,116,172)";
    const scrambleChars = "IamSorryJyotika*+:.";

    const tStart = performance.now();
    let blurTriggered = false, asciiReady = false;
    let ctx = null, cw = 0, ch = 0, fontSize = 8, viewW = 0, viewH = 0;
    let totalCols = 0, totalRows = 0, offCol = 0, offRow = 0, jitter = null;

    function setupAsciiCanvas() {
      const canvas = $("asciiPortraitCanvas");
      if (!canvas || !_asciiData) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth; viewH = window.innerHeight;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      ctx = canvas.getContext("2d", { alpha: false });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const drawSize = Math.min(viewW * 0.96, viewH * 0.94);
      cw = drawSize / pCols; ch = drawSize / pRows;
      fontSize = Math.max(4.5, cw * 1.48);
      totalCols = Math.ceil(viewW / cw) + 1;
      totalRows = Math.ceil(viewH / ch) + 1;
      offCol = Math.floor((totalCols - pCols) / 2);
      offRow = Math.floor((totalRows - pRows) / 2);
      jitter = new Float32Array(totalRows * totalCols);
      for (let i = 0; i < jitter.length; i++) jitter[i] = (Math.random() - 0.5) * 4.5;
      return true;
    }

    _asciiResizeHandler = () => { if (_asciiStageShown && !_asciiWiped) asciiReady = setupAsciiCanvas(); };
    window.addEventListener("resize", _asciiResizeHandler);

    function tick(now) {
      if (_asciiWiped) return;
      const t = (now - tStart) / 1000;

      if (t >= 15 && !blurTriggered) {
        blurTriggered = true;
        document.querySelectorAll(".protected-photo").forEach((el) => el.classList.add("fading-out"));
      }
      if (t >= 19.2 && t < 20 && currentPage === 7 && activeTrackUrl === TRACK_FILES[7]) {
        pagePlayer.volume = Math.max(0.05, 1 - (t - 19.2) / 0.8);
      }
      if (t >= 20 && !_asciiStageShown) {
        _asciiStageShown = true;
        wipeRawPortraits();
        const grid = document.querySelector("#screen-7 .portrait-grid");
        if (grid) grid.classList.add("grid-hidden");
        asciiReady = setupAsciiCanvas();
        if (currentPage === 7) {
          playPageAudio(7);
          const stage = $("asciiStage");
          if (stage) {
            document.body.classList.add("ascii-fullscreen");
            stopSpaceLoop();
            stage.hidden = false;
            void stage.offsetHeight;
            requestAnimationFrame(() => stage.classList.add("visible"));
          }
        }
      }
      if (t >= 21 && t < 60 && asciiReady && ctx && currentPage === 7) {
        ctx.fillStyle = "#050508";
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.font = `700 ${fontSize.toFixed(2)}px "Courier New", Courier, monospace`;
        ctx.textBaseline = "top";
        ctx.textAlign = "left";

        const revealP = Math.min(1, Math.max(0, (t - 21) / 11));
        const waveRow = revealP * (totalRows + 5) - 2;
        let delLineFloat = -1;
        if (t >= 45) delLineFloat = Math.min(1, Math.max(0, (t - 45) / 15)) * totalRows;
        const fullDeletedRows = Math.floor(delLineFloat);
        const activeDelRow = fullDeletedRows;
        const activeDelCol = Math.floor((delLineFloat - fullDeletedRows) * totalCols);
        const t3 = Math.floor(t * 3), t6 = Math.floor(t * 6), t24 = Math.floor(t * 24);
        let curColor = "";

        for (let r = 0; r < totalRows; r++) {
          if (delLineFloat >= 0 && r < fullDeletedRows) continue;
          const y = r * ch, pr = r - offRow, inPRow = pr >= 0 && pr < pRows;
          const pRowOff = pr * pCols, rowOffset = r * totalCols;
          for (let c = 0; c < totalCols; c++) {
            if (delLineFloat >= 0 && r === activeDelRow && c < activeDelCol) continue;
            const baseChar = phrase[(rowOffset + c) % pLen];
            if (baseChar === " ") continue;
            const cellRowPos = r + jitter[rowOffset + c];
            if (revealP < 1 && cellRowPos > waveRow) continue;
            const pc = c - offCol;
            const lvl = (inPRow && pc >= 0 && pc < pCols) ? brGrid[pRowOff + pc] : 1;

            let drawChar = baseChar, fill;
            const distFromWave = waveRow - cellRowPos;
            if (revealP < 1 && distFromWave < 3.0) {
              if (distFromWave < 1.1) drawChar = scrambleChars[(r * 13 + c * 7 + t24) % scrambleChars.length];
              fill = lvl > 1 ? waveBright : waveDim;
            } else if (delLineFloat >= 0 && r === activeDelRow && c < activeDelCol + 5) {
              fill = waveBright;
            } else if (lvl <= 1) {
              fill = ((r * 19 + c * 11 + t3) % 23 === 0) ? ambientPulse : ambientDim;
            } else {
              fill = (lvl >= 13 && ((r * 31 + c * 17 + t6) % 29 === 0)) ? lutTwinkle[lvl] : lutBase[lvl];
            }
            if (fill !== curColor) { curColor = fill; ctx.fillStyle = fill; }
            ctx.fillText(drawChar, c * cw, y);
          }
        }
      }
      if (t >= 60) { wipeAllPage7Media(); return; }
      _asciiRaf = requestAnimationFrame(tick);
    }
    _asciiRaf = requestAnimationFrame(tick);
  }

  if (isPortraitsLocked()) wipeAllPage7Media();

  // ---------------- Page 8: Upgraded Cinema 3D Texture & Stereo Audio Finale ----------------
  const NY_LOCK_KEY = "dilSeNewYearLocked_v1";
  let _nyRaf = null, _nyRunning = false, _nyLockedActive = false;
  let _nyResizeHandler = null, _nyKeyHandler = null, _nyAudioCtx = null;

  function isNewYearLocked() { return false; }

  function decodeNyPortrait() {
    const raw = window.__PAGE8_DATA && window.__PAGE8_DATA.payload;
    if (!raw) return null;
    try {
      const k = "Jyotika2027DilSeSorryHeartKey!";
      const bin = atob(raw);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ k.charCodeAt(i % k.length);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { return null; }
  }

  function wipePage8Media() {
    const canvas = $("nyCanvas");
    if (canvas) { const c = canvas.getContext("2d"); if (c) c.clearRect(0, 0, canvas.width, canvas.height); }
  }

  function stopNewYearShow() {
    _nyRunning = false; _nyLockedActive = false;
    _nyResumeFn = null; _nySetMutedFn = null;
    document.body.classList.remove("ny-fullscreen");
    if (_nyRaf) { cancelAnimationFrame(_nyRaf); _nyRaf = null; }
    if (_nyResizeHandler) { window.removeEventListener("resize", _nyResizeHandler); _nyResizeHandler = null; }
    if (_nyKeyHandler) { window.removeEventListener("keydown", _nyKeyHandler, true); _nyKeyHandler = null; }
    if (_nyAudioCleanup) { try { _nyAudioCleanup(); } catch (e) {} _nyAudioCleanup = null; }
    if (_nyAudioCtx) {
      if (_nyAudioCtx !== chimeCtx) { try { _nyAudioCtx.close(); } catch (e) {} }
      _nyAudioCtx = null;
    }
    const sb = $("nySoundBtn");
    if (sb) sb.hidden = true;
    const st = $("nyStage");
    if (st) { st.classList.remove("visible"); st.hidden = true; }
  }

  function startNewYearShow() {
    if (isNewYearLocked()) { wipePage8Media(false); resetDodge2(); goToPage(9, true); return; }
    if (!window.__PAGE8_DATA) { loadScriptOnce("assets/page8.js").then(() => { if (currentPage === 8) beginNewYearShow(); }).catch(() => { resetDodge2(); goToPage(9, true); }); return; }
    beginNewYearShow();
  }

  function beginNewYearShow() {
    stopNewYearShow();
    const stage = $("nyStage"), canvas = $("nyCanvas");
    const PORTRAIT = decodeNyPortrait();
    if (!stage || !canvas || !PORTRAIT) { resetDodge2(); goToPage(9, true); return; }

    _nyRunning = true;
    _nyLockedActive = true;
    document.body.classList.add("ny-fullscreen");
    stage.hidden = false;
    void stage.offsetHeight;
    requestAnimationFrame(() => stage.classList.add("visible"));

    _nyKeyHandler = (e) => {
      if (_nyLockedActive && ["ArrowRight", "ArrowLeft", "Space", "Enter", "PageDown", "PageUp", "Escape", "Backspace"].includes(e.key || e.code)) {
        e.preventDefault(); e.stopPropagation();
      }
    };
    window.addEventListener("keydown", _nyKeyHandler, true);

    const ctx = canvas.getContext("2d", { alpha: false });
    let W = window.innerWidth, H = window.innerHeight, HORIZON_Y = Math.round(H * 0.80);

    function mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const WISHES = [
      "Happy New Year", "नया साल मुबारक", "Feliz Año Nuevo", "Bonne année",
      "明けましておめでとう", "Frohes neues Jahr", "سنة جديدة سعيدة", "새해 복 많이 받으세요",
      "新年快乐", "С Новым годом", "Buon Anno", "Feliz Ano Novo",
      "Mutlu Yıllar", "Gelukkig Nieuwjaar", "Gott Nytt År", "Szczęśliwego Nowego Roku",
      "Chúc Mừng Năm Mới", "สวัสดีปีใหม่", "Selamat Tahun Baru", "שנה טובה",
      "سال نو مبارک", "Καλή Χρονιά", "Boldog Új Évet", "Šťastný Nový Rok",
      "La Mulți Ani", "Hyvää Uutta Vuotta", "Godt Nytår", "Godt Nytt År",
      "Sretna Nova Godina", "Head Uut Aastat", "Laimīgu Jauno Gadu", "Laimingų Naujųjų Metų",
      "З Новим Роком", "शुभ नव वर्ष", "नव वर्ष की शुभकामनाएं", "नवीन वर्षाच्या शुभेच्छा",
      "নতুন বছরের শুভেচ্ছা", "புத்தாண்டு வாழ்த்துக்கள்", "నూతన సంవత్సర శుభాకాంక్షలు", "ಹೊಸ ವರ್ಷದ ಶುಭಾಶಯಗಳು",
      "പുതുവത്സരാശംസകൾ", "ਨਵੇਂ ਸਾਲ ਦੀਆਂ ਮੁਬਾਰਕਾਂ", "નવા વર્ષની શુભેચ્છા", "新年快樂",
      "Maligayang Bagong Taon", "Heri ya Mwaka Mpya", "Urte Berri On", "Blwyddyn Newydd Dda",
      "Athbhliain Faoi Mhaise", "Gleðilegt Nýtt Ár", "Bliadhna Mhath Ùr", "Srečno Novo Leto",
      "Честита Нова Година", "Срећна Нова Година", "Gëzuar Vitin e Ri", "Жаңа Жыл Құтты Болсын",
      "Yangi Yilingiz Bilan", "Шинэ Жилийн Мэнд", "සුභ නව වසරක් වේවා", "नयाँ वर्षको शुभकामना"
    ];

    // Pre-rendered volumetric bloom dot sprites (zero shadowBlur lag!)
    const glowSprites = {};
    function getGlowSprite(hex) {
      if (glowSprites[hex]) return glowSprites[hex];
      const c = makeOffscreen(64);
      const x = c.getContext("2d");
      const g = x.createRadialGradient(32, 32, 1, 32, 32, 30);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.22, hex);
      g.addColorStop(0.55, hex + "55");
      g.addColorStop(1, hex + "00");
      x.fillStyle = g;
      x.beginPath(); x.arc(32, 32, 30, 0, Math.PI * 2); x.fill();
      glowSprites[hex] = c;
      return c;
    }
    const smokeSpriteGold = (() => {
      const c = makeOffscreen(128), x = c.getContext("2d");
      const g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
      g.addColorStop(0, "rgba(255,214,130,0.42)");
      g.addColorStop(0.45, "rgba(217,119,6,0.16)");
      g.addColorStop(1, "rgba(20,16,32,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      return c;
    })();
    const smokeSpriteRose = (() => {
      const c = makeOffscreen(128), x = c.getContext("2d");
      const g = x.createRadialGradient(64, 64, 6, 64, 64, 62);
      g.addColorStop(0, "rgba(251,113,133,0.40)");
      g.addColorStop(0.45, "rgba(236,72,153,0.15)");
      g.addColorStop(1, "rgba(20,12,28,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      return c;
    })();
    const lanternSprite = (() => {
      const c = makeOffscreen(96), x = c.getContext("2d");
      const aura = x.createRadialGradient(48, 48, 4, 48, 48, 46);
      aura.addColorStop(0, "rgba(255,230,150,0.82)");
      aura.addColorStop(0.35, "rgba(245,158,11,0.34)");
      aura.addColorStop(1, "rgba(245,158,11,0)");
      x.fillStyle = aura; x.beginPath(); x.arc(48, 48, 46, 0, Math.PI * 2); x.fill();
      const body = x.createLinearGradient(36, 28, 60, 62);
      body.addColorStop(0, "#fffbeb");
      body.addColorStop(0.4, "#fcd34d");
      body.addColorStop(1, "#ea580c");
      x.fillStyle = body;
      x.beginPath();
      x.moveTo(41, 30); x.lineTo(55, 30);
      x.quadraticCurveTo(63, 44, 54, 60);
      x.lineTo(42, 60);
      x.quadraticCurveTo(33, 44, 41, 30);
      x.closePath();
      x.fill();
      x.fillStyle = "#fff7ed";
      x.beginPath(); x.ellipse(48, 56, 5, 3, 0, 0, Math.PI * 2); x.fill();
      return c;
    })();
    const moonSprite = (() => {
      const c = makeOffscreen(220), x = c.getContext("2d");
      const halo = x.createRadialGradient(110, 110, 26, 110, 110, 106);
      halo.addColorStop(0, "rgba(255,245,210,0.22)");
      halo.addColorStop(0.35, "rgba(253,224,142,0.12)");
      halo.addColorStop(0.7, "rgba(167,139,250,0.05)");
      halo.addColorStop(1, "rgba(10,12,24,0)");
      x.fillStyle = halo; x.fillRect(0, 0, 220, 220);

      // Crisp sculpted crescent moon
      const tmp = makeOffscreen(120), tx = tmp.getContext("2d");
      const mg = tx.createRadialGradient(46, 52, 4, 58, 60, 42);
      mg.addColorStop(0, "#fffdf5");
      mg.addColorStop(0.65, "#fde68a");
      mg.addColorStop(1, "#e2c078");
      tx.fillStyle = mg;
      tx.beginPath(); tx.arc(60, 60, 34, 0, Math.PI * 2); tx.fill();
      tx.fillStyle = "rgba(175,140,75,0.18)";
      tx.beginPath(); tx.arc(42, 58, 5, 0, Math.PI * 2); tx.fill();
      tx.beginPath(); tx.arc(48, 76, 3.5, 0, Math.PI * 2); tx.fill();
      tx.globalCompositeOperation = "destination-out";
      tx.beginPath(); tx.arc(74, 48, 29, 0, Math.PI * 2); tx.fill();
      x.drawImage(tmp, 50, 50);
      return c;
    })();

    // Fast layered glow text (preserves caller alpha & zero Gaussian blur lag!)
    function drawGlowText(text, x, y, fill, glowColor, passes) {
      ctx.save();
      const baseAlpha = ctx.globalAlpha;
      const n = passes || 2;
      ctx.fillStyle = glowColor;
      for (let i = n; i >= 1; i--) {
        ctx.globalAlpha = baseAlpha * (0.20 / i);
        const off = i * 2.2;
        ctx.fillText(text, x - off, y); ctx.fillText(text, x + off, y);
        ctx.fillText(text, x, y - off); ctx.fillText(text, x, y + off);
      }
      ctx.globalAlpha = baseAlpha;
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    // 3D beveled metallic gold title text with moving specular shine!
    function draw3DGoldText(text, x, y, fs, grad, t) {
      ctx.save();
      const baseAlpha = ctx.globalAlpha;
      // 3D extrusion bevel stack
      ctx.fillStyle = "#5c2f08";
      ctx.globalAlpha = baseAlpha * 0.72;
      for (let d = 5; d >= 1; d--) ctx.fillText(text, x + d * 0.9, y + d * 1.15);
      // Soft outer aura glow
      drawGlowText(text, x, y, grad, "rgba(251,191,36,0.92)", 3);
      // Specular metallic sheen sweep
      const tw = ctx.measureText(text).width;
      const sweep = ((t * 0.38) % 1.8) - 0.4;
      const sx = x - tw * 0.5 + sweep * tw;
      const shine = ctx.createLinearGradient(sx - fs * 0.55, y - fs * 0.5, sx + fs * 0.55, y + fs * 0.5);
      shine.addColorStop(0, "rgba(255,255,255,0)");
      shine.addColorStop(0.5, "rgba(255,255,255,0.62)");
      shine.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = baseAlpha * 0.82;
      ctx.fillStyle = shine;
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    const pCols = PORTRAIT.cols, pRows = PORTRAIT.rows;
    let stars = [], dust = [], lanterns = [], beacons = [];
    let digitParticles = [], portraitCells = [];
    let skyBgCache = null, skylineCache = null, orbSprites = [];
    let portraitBox = { ox: 0, oy: 0, box: 300, midX: 150, midY: 150, fSize: 6 };

    function buildOrbSprites() {
      const minDim = Math.min(W, H), fs = Math.max(11, Math.min(18, minDim * 0.022));
      const cols = ["#fbbf24", "#fcd34d", "#fffbeb"];
      const tctx = makeOffscreen(16).getContext("2d");
      tctx.font = `600 ${fs}px sans-serif`;
      orbSprites = WISHES.map((txt, idx) => {
        const c = makeOffscreen(1);
        c.width = Math.max(24, Math.ceil(tctx.measureText(txt).width) + 14);
        c.height = Math.max(18, Math.ceil(fs * 1.8));
        const x = c.getContext("2d");
        x.font = `600 ${fs}px sans-serif`;
        x.textAlign = "center"; x.textBaseline = "middle";
        const col = cols[idx % 5 === 0 ? 2 : (idx % 3 === 0 ? 1 : 0)];
        x.fillStyle = "rgba(251,191,36,0.28)";
        x.fillText(txt, c.width * 0.5, c.height * 0.5 + 1);
        x.fillStyle = col;
        x.fillText(txt, c.width * 0.5, c.height * 0.5);
        return c;
      });
    }

    function buildSceneGeometry() {
      const rng = mulberry32(20270101);
      HORIZON_Y = Math.round(H * 0.80);

      // 1. Pre-render deep 3D nebula midnight sky + subtle vignette + atmospheric film grain
      const sbc = makeOffscreen(1); sbc.width = W; sbc.height = H;
      const sb = sbc.getContext("2d");
      const bg = sb.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#02030a");
      bg.addColorStop(0.32, "#07091b");
      bg.addColorStop(0.62, "#120d26");
      bg.addColorStop(0.82, "#24132b");
      bg.addColorStop(1, "#04050c");
      sb.fillStyle = bg; sb.fillRect(0, 0, W, H);

      // Subtle atmospheric nebula clouds for rich texture
      const neb1 = sb.createRadialGradient(W * 0.24, H * 0.28, 20, W * 0.24, H * 0.28, Math.max(W, H) * 0.48);
      neb1.addColorStop(0, "rgba(139,92,246,0.16)");
      neb1.addColorStop(0.55, "rgba(76,29,149,0.06)");
      neb1.addColorStop(1, "rgba(0,0,0,0)");
      sb.fillStyle = neb1; sb.fillRect(0, 0, W, H);

      const neb2 = sb.createRadialGradient(W * 0.78, H * 0.34, 20, W * 0.78, H * 0.34, Math.max(W, H) * 0.44);
      neb2.addColorStop(0, "rgba(236,72,153,0.12)");
      neb2.addColorStop(0.55, "rgba(157,23,77,0.04)");
      neb2.addColorStop(1, "rgba(0,0,0,0)");
      sb.fillStyle = neb2; sb.fillRect(0, 0, W, H);

      const neb3 = sb.createRadialGradient(W * 0.50, H * 0.78, 10, W * 0.50, H * 0.78, W * 0.58);
      neb3.addColorStop(0, "rgba(251,146,60,0.18)");
      neb3.addColorStop(0.5, "rgba(219,39,119,0.06)");
      neb3.addColorStop(1, "rgba(0,0,0,0)");
      sb.fillStyle = neb3; sb.fillRect(0, 0, W, H);

      // Subtle micro-texture stars & dust motes baked into sky
      for (let i = 0; i < 160; i++) {
        sb.fillStyle = `rgba(255,250,240,${(0.06 + rng() * 0.24).toFixed(2)})`;
        sb.fillRect(rng() * W, rng() * HORIZON_Y, rng() < 0.8 ? 1 : 1.8, rng() < 0.8 ? 1 : 1.8);
      }
      skyBgCache = sbc;

      stars = Array.from({ length: 135 }, () => ({
        x: rng() * W, y: rng() * (H * 0.77),
        r: 0.7 + rng() * 1.6, phase: rng() * Math.PI * 2, speed: 1.2 + rng() * 2.5,
        col: rng() < 0.22 ? "#fbcfe8" : (rng() < 0.5 ? "#e0f2fe" : "#fffbeb")
      }));
      dust = Array.from({ length: 34 }, () => ({
        x: rng() * W, y: rng() * H,
        vx: (rng() - 0.5) * 10, vy: -5 - rng() * 12, r: 0.9 + rng() * 1.9
      }));

      // Floating 3D golden sky lanterns at varying Z depths
      lanterns = Array.from({ length: W < 600 ? 12 : 18 }, () => ({
        x: rng() * W,
        y: rng() * (HORIZON_Y * 0.95),
        z: 0.35 + rng() * 0.85,
        vy: 10 + rng() * 16,
        sway: rng() * Math.PI * 2,
        swaySpd: 0.6 + rng() * 0.9
      }));

      // 2. Iconic Los Angeles (DTLA) Night Skyline + San Gabriel Mountains + Inverted Lake Reflections
      const sc = makeOffscreen(1); sc.width = W; sc.height = H;
      const sctx = sc.getContext("2d");
      beacons = [];
      const rLA = mulberry32(20270031);
      const scaleH = Math.min(H * 0.30, Math.max(155, W * 0.20));

      // San Gabriel Mountain ridges silhouette behind DTLA with subtle misty atmospheric perspective
      const paintMountain = (baseYOff, amp, freq, colTop, colBot, seedM) => {
        const rm = mulberry32(seedM);
        sctx.beginPath();
        sctx.moveTo(0, HORIZON_Y);
        const steps = 42;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * W;
          const ridge =
            Math.sin(u * Math.PI * freq + seedM) * amp * 0.52 +
            Math.sin(u * Math.PI * (freq * 2.15) + seedM * 0.7) * amp * 0.30 +
            Math.sin(u * Math.PI * (freq * 4.3) + rm() * 0.4) * amp * 0.14 +
            (1 - Math.abs(u - 0.32) * 1.1) * amp * 0.28;
          sctx.lineTo(x, HORIZON_Y - baseYOff - Math.max(0, ridge));
        }
        sctx.lineTo(W, HORIZON_Y);
        sctx.closePath();
        const mg = sctx.createLinearGradient(0, HORIZON_Y - baseYOff - amp, 0, HORIZON_Y);
        mg.addColorStop(0, colTop);
        mg.addColorStop(1, colBot);
        sctx.fillStyle = mg;
        sctx.fill();
      };
      paintMountain(scaleH * 0.24, scaleH * 0.34, 2.3, "rgba(26,19,48,0.88)", "rgba(18,12,34,0.96)", 11);
      paintMountain(scaleH * 0.14, scaleH * 0.20, 3.6, "rgba(18,14,34,0.92)", "rgba(10,8,20,0.98)", 29);

      // Warm golden-amber DTLA city smog / atmospheric glow behind the glass towers
      const laGlow = sctx.createRadialGradient(W * 0.50, HORIZON_Y, 12, W * 0.50, HORIZON_Y, Math.max(W * 0.48, 320));
      laGlow.addColorStop(0, "rgba(255,190,115,0.28)");
      laGlow.addColorStop(0.45, "rgba(236,120,115,0.10)");
      laGlow.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = laGlow;
      sctx.fillRect(0, HORIZON_Y - scaleH * 1.3, W, scaleH * 1.3);

      // Helper: realistic 3D two-face glass curtain-wall skyscraper with fine ribbon-floor lights
      function drawGlassTower(cx, w, h, opts) {
        const o = opts || {};
        const x = cx - w * 0.5;
        const y = HORIZON_Y - h;
        const sideW = Math.max(4, Math.round(w * (o.sideRatio || 0.26)));
        const frontW = w - sideW;
        const leftLit = o.leftLit !== false;
        const fx = leftLit ? x : x + sideW;
        const sx = leftLit ? x + frontW : x;

        // Main silhouette body + optional custom roof crown
        const makePath = (ctxT, x0, w0, y0, h0) => {
          ctxT.beginPath();
          if (o.roof === "sail") {
            // Wilshire Grand curved sail crown
            ctxT.moveTo(x0, y0 + h0);
            ctxT.lineTo(x0, y0 + h0 * 0.14);
            ctxT.quadraticCurveTo(x0 + w0 * 0.36, y0 - 2, x0 + w0 * 0.88, y0 + h0 * 0.04);
            ctxT.lineTo(x0 + w0, y0 + h0 * 0.18);
            ctxT.lineTo(x0 + w0, y0 + h0);
          } else if (o.roof === "step") {
            // U.S. Bank Tower iconic stepped setbacks
            ctxT.moveTo(x0, y0 + h0);
            ctxT.lineTo(x0, y0 + h0 * 0.24);
            ctxT.lineTo(x0 + w0 * 0.12, y0 + h0 * 0.24);
            ctxT.lineTo(x0 + w0 * 0.12, y0 + h0 * 0.11);
            ctxT.lineTo(x0 + w0 * 0.26, y0 + h0 * 0.11);
            ctxT.lineTo(x0 + w0 * 0.26, y0);
            ctxT.lineTo(x0 + w0 * 0.74, y0);
            ctxT.lineTo(x0 + w0 * 0.74, y0 + h0 * 0.11);
            ctxT.lineTo(x0 + w0 * 0.88, y0 + h0 * 0.11);
            ctxT.lineTo(x0 + w0 * 0.88, y0 + h0 * 0.24);
            ctxT.lineTo(x0 + w0, y0 + h0 * 0.24);
            ctxT.lineTo(x0 + w0, y0 + h0);
          } else if (o.roof === "slant") {
            ctxT.moveTo(x0, y0 + h0);
            ctxT.lineTo(x0, y0 + h0 * 0.09);
            ctxT.lineTo(x0 + w0, y0);
            ctxT.lineTo(x0 + w0, y0 + h0);
          } else if (o.roof === "arch") {
            // Gas Company Tower curved crown
            ctxT.moveTo(x0, y0 + h0);
            ctxT.lineTo(x0, y0 + h0 * 0.12);
            ctxT.quadraticCurveTo(x0 + w0 * 0.5, y0 - 4, x0 + w0, y0 + h0 * 0.12);
            ctxT.lineTo(x0 + w0, y0 + h0);
          } else {
            ctxT.rect(x0, y0, w0, h0);
          }
          ctxT.closePath();
        };

        // Clipped 3D tower rendering
        sctx.save();
        makePath(sctx, x, w, y, h);
        sctx.clip();

        // Base dark architectural steel & glass curtain-wall gradient
        const fg = sctx.createLinearGradient(x, y, x, HORIZON_Y);
        fg.addColorStop(0, o.topTint || "#161f38");
        fg.addColorStop(0.55, o.midTint || "#0c1224");
        fg.addColorStop(1, "#070912");
        sctx.fillStyle = fg;
        sctx.fillRect(x, y, w, h);

        // Diagonal specular glass sheen on front face
        const sg = sctx.createLinearGradient(fx, y, fx + frontW, HORIZON_Y * 0.92);
        sg.addColorStop(0, "rgba(180,210,255,0.13)");
        sg.addColorStop(0.35, "rgba(255,220,190,0.04)");
        sg.addColorStop(1, "rgba(20,25,45,0.02)");
        sctx.fillStyle = sg;
        sctx.fillRect(fx, y, frontW, h);

        // Shaded 3D side wall (instant three-dimensional depth!)
        const shg = sctx.createLinearGradient(sx, y, sx + sideW, y);
        shg.addColorStop(0, leftLit ? "rgba(2,4,10,0.58)" : "rgba(2,4,10,0.68)");
        shg.addColorStop(1, leftLit ? "rgba(2,4,10,0.78)" : "rgba(2,4,10,0.52)");
        sctx.fillStyle = shg;
        sctx.fillRect(sx, y, sideW, h);

        // Ultra-fine vertical curtain-wall mullions
        sctx.fillStyle = "rgba(120,145,190,0.055)";
        const mStep = Math.max(3.5, Math.round(frontW / 7));
        for (let mx = fx + mStep; mx < fx + frontW - 1; mx += mStep) {
          sctx.fillRect(mx, y, 0.8, h);
        }

        // Realistic office ribbon-floor light bands (sleek & sparse, NOT Lego blocks!)
        const floorGap = Math.max(3.2, Math.min(4.8, h / 32));
        const density = o.density || 0.42;
        for (let fy = y + Math.max(6, h * 0.06); fy < HORIZON_Y - 3; fy += floorGap) {
          if (rLA() > density) continue;
          const isWarm = rLA() < 0.62;
          const isCool = !isWarm && rLA() < 0.72;
          const flAlpha = 0.22 + rLA() * 0.46;
          const colBase = isWarm
            ? `rgba(255,222,165,${flAlpha.toFixed(2)})`
            : (isCool ? `rgba(195,225,255,${(flAlpha * 0.85).toFixed(2)})` : `rgba(255,238,220,${flAlpha.toFixed(2)})`);
          sctx.fillStyle = colBase;

          // Broken segments simulating real lit office suites
          const segs = 1 + Math.floor(rLA() * 3);
          for (let s = 0; s < segs; s++) {
            const sw = frontW * (0.14 + rLA() * 0.36);
            const px = fx + 1.5 + rLA() * Math.max(1, frontW - sw - 3);
            sctx.fillRect(px, fy, sw, Math.max(1.0, floorGap * 0.34));
          }
          // Subtle dimmer lights wrapping onto the shaded 3D side face
          if (sideW >= 5 && rLA() < 0.45) {
            sctx.fillStyle = isWarm ? "rgba(255,212,150,0.22)" : "rgba(180,215,255,0.18)";
            const sw2 = sideW * (0.3 + rLA() * 0.45);
            sctx.fillRect(sx + 1, fy, sw2, Math.max(1.0, floorGap * 0.30));
          }
        }
        sctx.restore();

        // Crisp glowing 3D edge bevel separating front & shaded faces + skyline rim
        sctx.fillStyle = "rgba(210,225,255,0.18)";
        sctx.fillRect(leftLit ? x + frontW - 0.8 : x + sideW, y + h * (o.roof === "step" ? 0.24 : 0.04), 1.0, h * 0.96);

        // Iconic DTLA architectural roof crown LED lights
        if (o.crownColor) {
          sctx.save();
          sctx.strokeStyle = o.crownColor;
          sctx.lineWidth = o.crownW || 2.0;
          sctx.shadowColor = o.crownColor;
          sctx.shadowBlur = 10;
          if (o.roof === "step") {
            sctx.beginPath();
            sctx.moveTo(x + w * 0.27, y + 1.5);
            sctx.lineTo(x + w * 0.73, y + 1.5);
            sctx.stroke();
            sctx.beginPath();
            sctx.moveTo(x + w * 0.13, y + h * 0.11 + 1);
            sctx.lineTo(x + w * 0.87, y + h * 0.11 + 1);
            sctx.stroke();
          } else if (o.roof === "sail") {
            sctx.beginPath();
            sctx.moveTo(x + 1, y + h * 0.14);
            sctx.quadraticCurveTo(x + w * 0.36, y - 2, x + w * 0.88, y + h * 0.04);
            sctx.stroke();
          } else if (o.roof === "arch") {
            sctx.beginPath();
            sctx.moveTo(x + 1, y + h * 0.12);
            sctx.quadraticCurveTo(x + w * 0.5, y - 4, x + w - 1, y + h * 0.12);
            sctx.stroke();
          } else {
            sctx.beginPath();
            sctx.moveTo(x + 2, y + 1.5);
            sctx.lineTo(x + w - 2, y + 1.5);
            sctx.stroke();
          }
          sctx.restore();
        }

        // Optional spire antenna (e.g., Wilshire Grand iconic lit needle spire!)
        if (o.spireH) {
          const spX = o.spireOffset != null ? x + w * o.spireOffset : cx;
          const spTop = y - o.spireH;
          sctx.save();
          const spg = sctx.createLinearGradient(spX, spTop, spX, y);
          spg.addColorStop(0, o.spireColor || "#e0f2fe");
          spg.addColorStop(0.5, o.spireColor || "#bae6fd");
          spg.addColorStop(1, "rgba(255,255,255,0.28)");
          sctx.strokeStyle = spg;
          sctx.lineWidth = o.spireW || 2.0;
          sctx.shadowColor = o.spireColor || "#7dd3fc";
          sctx.shadowBlur = 8;
          sctx.beginPath(); sctx.moveTo(spX, y + 4); sctx.lineTo(spX, spTop); sctx.stroke();
          sctx.restore();
          beacons.push({ x: spX, y: spTop, phase: rLA() * Math.PI * 2, isRose: !!o.roseBeacon });
        } else if (o.beacon) {
          beacons.push({ x: cx, y: y - 2, phase: rLA() * Math.PI * 2, isRose: !!o.roseBeacon });
        }
      }

      // Layer A: Low-rise Hollywood/Westlake & Arts District sprawl tapering gracefully outward
      const flankCount = Math.max(18, Math.floor(W / 32));
      for (let i = 0; i < flankCount; i++) {
        const u = i / Math.max(1, flankCount - 1);
        const cx = u * W + (rLA() - 0.5) * 14;
        const centerDist = Math.abs(u - 0.5);
        const bw = Math.max(14, W * (0.018 + rLA() * 0.022));
        const bh = scaleH * (0.14 + Math.max(0, 0.34 - centerDist * 0.45) + rLA() * 0.18);
        drawGlassTower(cx, bw, bh, {
          leftLit: u < 0.5, density: 0.30,
          topTint: "#14182e", midTint: "#0b0d1b", sideRatio: 0.24
        });
      }

      // Layer B: Midground DTLA glass towers behind the iconic heroes
      const midTowers = [
        { u: 0.16, w: 0.032, h: 0.44, roof: "flat" },
        { u: 0.23, w: 0.036, h: 0.56, roof: "slant" },
        { u: 0.29, w: 0.034, h: 0.62, roof: "flat" },
        { u: 0.39, w: 0.038, h: 0.72, roof: "flat", crown: "rgba(255,235,205,0.65)" },
        { u: 0.55, w: 0.034, h: 0.68, roof: "flat" },
        { u: 0.67, w: 0.036, h: 0.58, roof: "slant" },
        { u: 0.76, w: 0.032, h: 0.46, roof: "flat" },
        { u: 0.84, w: 0.030, h: 0.36, roof: "flat" }
      ];
      for (const m of midTowers) {
        drawGlassTower(m.u * W, Math.max(20, W * m.w), scaleH * m.h, {
          roof: m.roof, leftLit: m.u < 0.5, density: 0.38,
          topTint: "#17203a", midTint: "#0e1326", crownColor: m.crown, crownW: 1.4
        });
      }

      // Layer C: Iconic Downtown Los Angeles Hero Landmarks!
      const hw = (f) => Math.max(24, W * f);
      // 777 Tower
      drawGlassTower(W * 0.26, hw(0.038), scaleH * 0.76, {
        roof: "arch", leftLit: true, density: 0.42, crownColor: "rgba(255,244,225,0.75)", crownW: 1.6, beacon: true
      });
      // Wilshire Grand Center — signature curved sail + tall glowing needle spire!
      drawGlassTower(W * 0.34, hw(0.048), scaleH * 0.90, {
        roof: "sail", leftLit: true, density: 0.48,
        topTint: "#1e2e52", midTint: "#0f172e",
        crownColor: "rgba(224,242,254,0.92)", crownW: 2.2,
        spireH: scaleH * 0.28, spireOffset: 0.76, spireColor: "#e0f2fe", spireW: 2.2
      });
      // Figueroa / EY Plaza
      drawGlassTower(W * 0.415, hw(0.038), scaleH * 0.70, {
        roof: "flat", leftLit: true, density: 0.44, crownColor: "rgba(253,230,138,0.68)", crownW: 1.5
      });
      // U.S. Bank Tower — tallest stepped crown with glowing halo ring!
      drawGlassTower(W * 0.485, hw(0.056), scaleH * 1.04, {
        roof: "step", leftLit: true, density: 0.50,
        topTint: "#1b2948", midTint: "#0d1428",
        crownColor: "rgba(255,250,235,0.96)", crownW: 2.4, beacon: true, roseBeacon: true
      });
      // Gas Company Tower — curved architectural white crown!
      drawGlassTower(W * 0.56, hw(0.046), scaleH * 0.84, {
        roof: "arch", leftLit: false, density: 0.46,
        topTint: "#1a2440", midTint: "#0c1224",
        crownColor: "rgba(249,168,212,0.85)", crownW: 2.0, beacon: true
      });
      // Aon Center — sleek tall modernist black rectangle
      drawGlassTower(W * 0.625, hw(0.040), scaleH * 0.92, {
        roof: "flat", leftLit: false, density: 0.44,
        topTint: "#18213a", midTint: "#0a0f1f",
        crownColor: "rgba(255,235,205,0.88)", crownW: 2.2, beacon: true
      });
      // Bank of America Plaza & Two California Plaza
      drawGlassTower(W * 0.70, hw(0.042), scaleH * 0.66, {
        roof: "slant", leftLit: false, density: 0.40, crownColor: "rgba(253,230,138,0.72)", crownW: 1.6
      });
      drawGlassTower(W * 0.76, hw(0.036), scaleH * 0.52, {
        roof: "flat", leftLit: false, density: 0.36, crownColor: "rgba(186,230,253,0.65)", crownW: 1.4
      });

      // Tiny sparkling LA shoreline / Figueroa freeway bokeh strip along the base of DTLA
      for (let i = 0; i < Math.floor(W / 6.5); i++) {
        const lx = rLA() * W;
        const ly = HORIZON_Y - 1.5 - rLA() * 5;
        const isTail = rLA() < 0.24;
        const isHead = !isTail && rLA() < 0.48;
        sctx.fillStyle = isTail ? "rgba(251,113,133,0.78)" : (isHead ? "rgba(255,248,225,0.82)" : "rgba(251,191,36,0.62)");
        sctx.fillRect(lx, ly, isTail || isHead ? 3.2 : 1.8, 1.5);
      }

      // Pre-render soft inverted lake reflection of the REAL DTLA skyline right onto waterline cache!
      const waterH = H - HORIZON_Y;
      sctx.save();
      sctx.beginPath();
      sctx.rect(0, HORIZON_Y, W, waterH);
      sctx.clip();
      sctx.globalAlpha = 0.30;
      sctx.translate(0, HORIZON_Y);
      sctx.scale(1, -0.46);
      sctx.translate(0, -HORIZON_Y);
      sctx.drawImage(sc, 0, HORIZON_Y - scaleH * 1.35, W, scaleH * 1.35, 0, HORIZON_Y - scaleH * 1.35, W, scaleH * 1.35);
      sctx.restore();

      // Subtle shoreline mist line grounding the city cleanly onto the water
      const mist = sctx.createLinearGradient(0, HORIZON_Y - 3, 0, HORIZON_Y + 12);
      mist.addColorStop(0, "rgba(255,215,165,0.22)");
      mist.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = mist;
      sctx.fillRect(0, HORIZON_Y - 3, W, 15);

      skylineCache = sc;

      // 3. 3D `2027` particle assembly targets (with Z-depth swirl!)
      const offW = Math.min(820, Math.round(W * 0.92)), offH = Math.round(offW * 0.38);
      const off = makeOffscreen(1); off.width = Math.max(260, offW); off.height = Math.max(120, offH);
      const octx = off.getContext("2d"); octx.fillStyle = "#ffffff";
      const dFont = Math.round(off.height * 0.78);
      octx.font = `900 ${dFont}px Georgia, "Times New Roman", serif`;
      octx.textAlign = "center"; octx.textBaseline = "middle";
      octx.fillText("2027", off.width * 0.5, off.height * 0.5 + dFont * 0.04);
      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const pts = [], step = Math.max(3, Math.round(off.width / 138));
      const ox = (W - off.width) * 0.5, oy = H * 0.38 - off.height * 0.5;
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 110) {
            const ang = rng() * Math.PI * 2, dist = Math.min(W, H) * (0.18 + rng() * 0.45);
            pts.push({
              tx: ox + x + (rng() - 0.5) * 1.6, ty: oy + y + (rng() - 0.5) * 1.6,
              sx: W * 0.5 + Math.cos(ang) * dist, sy: H * 0.38 + Math.sin(ang) * dist * 0.72,
              size: Math.max(1.8, step * 0.62) * (0.78 + rng() * 0.55), tw: rng() * Math.PI * 2,
              col: rng() < 0.28 ? "#fffbeb" : (rng() < 0.7 ? "#fde68a" : "#f59e0b")
            });
          }
        }
      }
      digitParticles = pts;

      // 4. Portrait -> Beating 3D Pink Neon Heart cells
      const box = Math.min(Math.max(220, W * 0.94), Math.max(220, HORIZON_Y * 0.90));
      const cw = box / pCols, ch = box / pRows;
      const pox = (W - box) * 0.5, poy = (HORIZON_Y - box) * 0.5;
      const midX = pox + box * 0.5, midY = poy + box * 0.5;
      portraitBox = { ox: pox, oy: poy, box, midX, midY, fSize: Math.max(4.4, cw * 1.48) };

      const pRng = mulberry32(5222027), phraseStr = PORTRAIT.phrase, pLen = phraseStr.length;
      const brRows = PORTRAIT.br, heartScale = box * 0.0245;
      const goldPal = Array.from({ length: 16 }, (_, lvl) => {
        const norm = (Math.max(2, lvl) - 2) / 13;
        return `rgb(${Math.min(255, Math.round(115 + norm * 140))},${Math.min(255, Math.round(92 + norm * 158))},${Math.min(255, Math.round(58 + norm * 164))})`;
      });
      const cells = [];
      for (let r = 0; r < pRows; r++) {
        const bLine = brRows[r], baseY = poy + r * ch, rOff = r * pCols;
        for (let c = 0; c < pCols; c++) {
          const chChar = phraseStr[(rOff + c) % pLen]; if (chChar === " ") continue;
          const lvl = parseInt(bLine[c], 16); if (!lvl) continue;
          const u = pRng() * Math.PI * 2, isEdge = pRng() < 0.42;
          const radFill = isEdge ? (0.93 + pRng() * 0.11) : (0.18 + Math.sqrt(pRng()) * 0.78);
          const hx = midX + (16 * Math.pow(Math.sin(u), 3)) * heartScale * radFill;
          const hy = midY + (-(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) - 1.5) * heartScale * radFill;
          const pinkPalette = isEdge ? ["#ff2e93", "#ff5ca8", "#ffb3d9", "#ffffff"] : ["#ec4899", "#f472b6", "#f9a8d4", "#fbcfe8"];
          cells.push({
            r, c, ch: chChar, cellPos: r + (pRng() - 0.5) * 4.0,
            x0: pox + c * cw, y0: baseY, dxH: hx - midX, dyH: hy - midY,
            goldCol: goldPal[lvl], pinkCol: pinkPalette[Math.floor(pRng() * pinkPalette.length)],
            blastMul: 0.75 + pRng() * 0.95
          });
        }
      }
      portraitCells = cells;
      buildOrbSprites();
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildSceneGeometry();
    }
    resize();
    let _rt = null;
    _nyResizeHandler = () => { if (!_nyRunning) return; clearTimeout(_rt); _rt = setTimeout(() => { if (_nyRunning) resize(); }, 120); };
    window.addEventListener("resize", _nyResizeHandler);

    const orbRng = mulberry32(777);
    const orbNodes = Array.from({ length: 140 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 140), theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const ox = Math.sin(phi) * Math.cos(theta), oy = Math.cos(phi), oz = Math.sin(phi) * Math.sin(theta);
      return { ox, oy, oz, angle: Math.atan2(oy, ox), speed: 0.65 + orbRng() * 1.15, wIdx: i % WISHES.length };
    });

    // ---------------- Cinema Stereo Spatial Web Audio Engine (Reverb + Panning + Warm Pad + Heartbeat!) ----------------
    let fxMaster = null, fxComp = null, fxReverb = null, fxReverbGain = null;
    let whooshBuf = null, megaNoiseBuf = null, bigNoiseBuf = null, smallNoiseBuf = null, popBuf = null;
    let ambientStarted = false;

    const makeNoise = (ac, dur, fn) => {
      const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = fn(i, len);
      return buf;
    };
    function makeStereoReverbIR(ac, dur) {
      const len = Math.floor(ac.sampleRate * dur);
      const ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 2.6);
          d[i] = (Math.random() * 2 - 1) * env * 0.48;
        }
      }
      return ir;
    }

    function createPanner(xNorm) {
      try {
        if (_nyAudioCtx && _nyAudioCtx.createStereoPanner) {
          const p = _nyAudioCtx.createStereoPanner();
          p.pan.value = Math.max(-0.85, Math.min(0.85, ((xNorm == null ? 0.5 : xNorm) - 0.5) * 1.45));
          p.connect(fxMaster);
          return p;
        }
      } catch (e) {}
      return fxMaster;
    }

    const soundBtn = $("nySoundBtn");
    function syncSoundBtn() {
      if (!soundBtn) return;
      const show = _nyRunning && !soundMuted && (!_nyAudioCtx || _nyAudioCtx.state !== "running");
      if (soundBtn.hidden === show) soundBtn.hidden = !show;
    }

    function ensureFxAudio() {
      if (soundMuted) { syncSoundBtn(); return false; }
      try {
        if (!_nyAudioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
          // Reuse already-unlocked shared chimeCtx from Page 1 so autoplay policy stays unlocked!
          _nyAudioCtx = (chimeCtx && chimeCtx.state !== "closed") ? chimeCtx : new AC();
          if (!chimeCtx) chimeCtx = _nyAudioCtx;

          fxMaster = _nyAudioCtx.createGain();
          fxMaster.gain.value = soundMuted ? 0 : 0.90;

          // Soft cinema compressor prevents distortion on phone speakers (fallback direct if unsupported)
          let outNode = _nyAudioCtx.destination;
          try {
            fxComp = _nyAudioCtx.createDynamicsCompressor();
            fxComp.threshold.value = -10;
            fxComp.knee.value = 18;
            fxComp.ratio.value = 6;
            fxComp.connect(_nyAudioCtx.destination);
            outNode = fxComp;
          } catch (e) { fxComp = null; }
          fxMaster.connect(outNode);

          // Lush outdoor harbor stereo reverb tail (shorter IR on 192kHz devices to prevent stutter)
          try {
            const irDur = _nyAudioCtx.sampleRate > 96000 ? 1.0 : 2.0;
            fxReverb = _nyAudioCtx.createConvolver();
            fxReverb.buffer = makeStereoReverbIR(_nyAudioCtx, irDur);
            fxReverbGain = _nyAudioCtx.createGain();
            fxReverbGain.gain.value = 0.34;
            fxMaster.connect(fxReverb);
            fxReverb.connect(fxReverbGain);
            fxReverbGain.connect(outNode);
          } catch (e) { fxReverb = null; fxReverbGain = null; }

          whooshBuf = makeNoise(_nyAudioCtx, 0.82, (i, l) => (Math.random() * 2 - 1) * Math.pow(i / l, 1.35));
          megaNoiseBuf = makeNoise(_nyAudioCtx, 1.65, (i, l) => (Math.random() * 2 - 1) * Math.exp(-i / (l * 0.34)) * (i > l * 0.14 && Math.random() < 0.045 ? 2.3 : 1));
          bigNoiseBuf = makeNoise(_nyAudioCtx, 0.95, (i, l) => (Math.random() * 2 - 1) * Math.exp(-i / (l * 0.25)) * (i > l * 0.14 && Math.random() < 0.04 ? 2.2 : 1));
          smallNoiseBuf = makeNoise(_nyAudioCtx, 0.56, (i, l) => (Math.random() * 2 - 1) * Math.exp(-i / (l * 0.25)));
          popBuf = makeNoise(_nyAudioCtx, 0.045, (i, l) => (Math.random() * 2 - 1) * Math.exp(-i / (l * 0.22)));

          const onState = () => syncSoundBtn();
          try { _nyAudioCtx.addEventListener("statechange", onState); } catch (e) {}
          _nyAudioCleanup = () => {
            try { _nyAudioCtx && _nyAudioCtx.removeEventListener("statechange", onState); } catch (e) {}
            try { fxMaster && fxMaster.disconnect(); } catch (e) {}
            try { fxReverb && fxReverb.disconnect(); } catch (e) {}
            try { fxReverbGain && fxReverbGain.disconnect(); } catch (e) {}
            try { fxComp && fxComp.disconnect(); } catch (e) {}
            fxMaster = null; fxReverb = null; fxReverbGain = null; fxComp = null;
          };
        }
        if (_nyAudioCtx.state === "suspended") {
          const rp = _nyAudioCtx.resume();
          if (rp && rp.then) rp.then(syncSoundBtn, syncSoundBtn);
        }
        syncSoundBtn();
        return _nyAudioCtx.state === "running";
      } catch (e) { syncSoundBtn(); return false; }
    }
    _nyResumeFn = () => { ensureFxAudio(); };
    _nySetMutedFn = (muted) => {
      if (fxMaster) fxMaster.gain.value = muted ? 0 : 0.90;
      if (!muted) ensureFxAudio();
      else syncSoundBtn();
    };
    if (soundBtn) soundBtn.onclick = () => { ensureFxAudio(); };
    ensureFxAudio();

    // Subtle cinematic ambient chord shimmer swelling beneath the show
    function playAmbientChord(freqs, dur, vol) {
      if (!ensureFxAudio()) return;
      const now = _nyAudioCtx.currentTime;
      const lp = _nyAudioCtx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 680;
      const g = _nyAudioCtx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + dur * 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      lp.connect(g); g.connect(fxMaster);
      freqs.forEach((f, idx) => {
        const osc = _nyAudioCtx.createOscillator();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        osc.detune.value = (idx - 1) * 5;
        osc.connect(lp);
        osc.start(now); osc.stop(now + dur + 0.1);
      });
    }

    function playRocketWhoosh(xNorm, withWhistle) {
      if (!ensureFxAudio() || !whooshBuf) return;
      const now = _nyAudioCtx.currentTime;
      const dest = createPanner(xNorm);
      const src = _nyAudioCtx.createBufferSource(); src.buffer = whooshBuf;
      const bp = _nyAudioCtx.createBiquadFilter(); bp.type = "bandpass";
      bp.frequency.setValueAtTime(520, now); bp.frequency.exponentialRampToValueAtTime(2800, now + 0.78); bp.Q.value = 2.8;
      const g = _nyAudioCtx.createGain();
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.24, now + 0.58); g.gain.exponentialRampToValueAtTime(0.001, now + 0.80);
      src.connect(bp); bp.connect(g); g.connect(dest); src.start(now);

      if (withWhistle) {
        const w = _nyAudioCtx.createOscillator();
        const wg = _nyAudioCtx.createGain();
        w.type = "sine";
        w.frequency.setValueAtTime(920, now);
        w.frequency.exponentialRampToValueAtTime(2200, now + 0.65);
        wg.gain.setValueAtTime(0.001, now);
        wg.gain.linearRampToValueAtTime(0.032, now + 0.25);
        wg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        w.connect(wg); wg.connect(dest); w.start(now); w.stop(now + 0.75);
      }
    }

    function playHeartbeat() {
      if (!ensureFxAudio()) return;
      const now = _nyAudioCtx.currentTime;
      [0, 0.20].forEach((off, idx) => {
        const osc = _nyAudioCtx.createOscillator(), g = _nyAudioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(idx === 0 ? 78 : 64, now + off);
        osc.frequency.exponentialRampToValueAtTime(34, now + off + 0.16);
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.22, now + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.22);
        osc.connect(g); g.connect(fxMaster);
        osc.start(now + off); osc.stop(now + off + 0.26);
      });
    }

    function playBlastSound(tier, xNorm, isHeart) {
      if (!ensureFxAudio()) return;
      const now = _nyAudioCtx.currentTime, isMega = tier === "mega", isBig = tier === "big" || isMega;
      const vol = isMega ? 0.96 : (isBig ? 0.72 : 0.44);
      const dest = createPanner(xNorm);

      // Deep chest-punch low-end boom
      const osc = _nyAudioCtx.createOscillator(), og = _nyAudioCtx.createGain(), lp = _nyAudioCtx.createBiquadFilter();
      osc.type = isMega ? "sawtooth" : "sine";
      osc.frequency.setValueAtTime(isMega ? 132 : (isBig ? 108 : 90), now);
      osc.frequency.exponentialRampToValueAtTime(isMega ? 23 : 28, now + (isMega ? 0.92 : (isBig ? 0.50 : 0.32)));
      lp.type = "lowpass"; lp.frequency.value = isMega ? 240 : 185;
      og.gain.setValueAtTime(0.001, now); og.gain.linearRampToValueAtTime(0.65 * vol, now + 0.010);
      og.gain.exponentialRampToValueAtTime(0.001, now + (isMega ? 1.15 : (isBig ? 0.58 : 0.36)));
      osc.connect(lp); lp.connect(og); og.connect(dest); osc.start(now); osc.stop(now + (isMega ? 1.2 : 0.65));

      // Stereo crack & roaring decay
      const dur = isMega ? 1.65 : (isBig ? 0.95 : 0.56);
      const noise = _nyAudioCtx.createBufferSource(); noise.buffer = isMega ? megaNoiseBuf : (isBig ? bigNoiseBuf : smallNoiseBuf);
      const filt = _nyAudioCtx.createBiquadFilter(); filt.type = isMega ? "lowpass" : "bandpass";
      filt.frequency.setValueAtTime(isMega ? 1950 : (980 + Math.random() * 760), now);
      if (isMega) filt.frequency.exponentialRampToValueAtTime(240, now + dur);
      filt.Q.value = isMega ? 0.75 : 1.0;
      const ng = _nyAudioCtx.createGain(); ng.gain.setValueAtTime(0.54 * vol, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filt); filt.connect(ng); ng.connect(dest); noise.start(now);

      // Stereo sparkling crackle cascade
      const pops = isMega ? 7 : (isBig ? 4 : 2);
      for (let p = 0; p < pops; p++) {
        const delay = 0.07 + Math.random() * (isMega ? 0.85 : 0.42);
        const ps = _nyAudioCtx.createBufferSource(); ps.buffer = popBuf;
        const hp = _nyAudioCtx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1750 + Math.random() * 1400;
        const pg = _nyAudioCtx.createGain(); pg.gain.setValueAtTime(0.16 * vol, now + delay); pg.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.045);
        const pDest = createPanner(Math.max(0.05, Math.min(0.95, (xNorm == null ? 0.5 : xNorm) + (Math.random() - 0.5) * 0.35)));
        ps.connect(hp); hp.connect(pg); pg.connect(pDest); ps.start(now + delay);
      }

      // Romantic crystalline chime shimmer on heartblast & megablast!
      if (isHeart || isMega) {
        const notes = isHeart ? [659.25, 880, 1174.66, 1318.51] : [523.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          const co = _nyAudioCtx.createOscillator(), cg = _nyAudioCtx.createGain();
          co.type = "sine"; co.frequency.setValueAtTime(f, now + 0.05 + idx * 0.09);
          cg.gain.setValueAtTime(0.0001, now + 0.05 + idx * 0.09);
          cg.gain.linearRampToValueAtTime(isHeart ? 0.065 : 0.042, now + 0.08 + idx * 0.09);
          cg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2 + idx * 0.14);
          co.connect(cg); cg.connect(dest);
          co.start(now + 0.05 + idx * 0.09); co.stop(now + 1.45 + idx * 0.14);
        });
      }
    }

    let screenShake = 0, rocketSoundPlayed = false, heartWhooshPlayed = false;
    let lastHeartbeat = -10, lastChordT = -10, chordIdx = 0;
    const CHORDS = [
      [130.81, 196.0, 261.63, 293.66],
      [110.0, 164.81, 220.0, 261.63],
      [87.31, 130.81, 174.61, 220.0],
      [98.0, 146.83, 196.0, 246.94]
    ];
    let sparks = [], smokes = [], reflGlows = [], skyFlash = 0, skyFlashRgb = "255,236,179";
    let firedSet = new Set(), boSparks = [], boRings = [], boFired = new Set(), boWhooshFired = new Set();

    const PALETTES = {
      "gold-mega": ["#fffbeb", "#fde68a", "#fbbf24", "#f59e0b"], "gold": ["#fffbeb", "#fde68a", "#fbbf24"],
      "willow": ["#fef3c7", "#fbbf24", "#d97706"], "crimson": ["#fff1f2", "#fda4af", "#fb7185", "#ef4444"],
      "white": ["#ffffff", "#f8fafc", "#fef3c7", "#e0f2fe"], "amber": ["#fff7ed", "#fdba74", "#fb923c", "#f59e0b"],
      "pink-heart": ["#ffffff", "#fbcfe8", "#f472b6", "#ff2e93", "#ec4899"], "cyan": ["#ffffff", "#cffafe", "#22d3ee", "#06b6d4"],
      "magenta": ["#ffffff", "#fbcfe8", "#f472b6", "#ec4899"], "violet": ["#ffffff", "#e9d5ff", "#c084fc", "#9333ea"],
      "emerald": ["#ffffff", "#d1fae5", "#34d399", "#10b981"], "rainbow": ["#fffbeb", "#f43f5e", "#fbbf24", "#22d3ee", "#c084fc", "#34d399"]
    };
    const FW_RGB = {
      "gold-mega": "253,224,110", "gold": "251,191,36", "willow": "245,158,11",
      "crimson": "251,113,133", "white": "224,242,254", "amber": "251,146,60",
      "pink-heart": "255,46,147", "cyan": "34,211,238", "magenta": "244,114,182",
      "violet": "192,132,252", "emerald": "52,211,153", "rainbow": "253,224,110",
      "skyshot": "253,224,110", "megablast": "255,240,180", "heartblast": "255,46,147"
    };
    const FW_SCRIPT = [
      { t: 24.0, x: 0.50, y: 0.36, kind: "gold-mega", count: 145, power: 1.32 },
      { t: 25.0, x: 0.22, y: 0.38, kind: "crimson", count: 95, power: 1.02 },
      { t: 25.9, x: 0.78, y: 0.32, kind: "gold", count: 95, power: 1.12 },
      { t: 26.8, x: 0.48, y: 0.26, kind: "white", count: 92, power: 1.08 },
      { t: 27.7, x: 0.20, y: 0.28, kind: "amber", count: 92, power: 1.04 },
      { t: 28.6, x: 0.80, y: 0.40, kind: "crimson", count: 96, power: 1.10 },
      { t: 29.5, x: 0.35, y: 0.34, kind: "willow", count: 110, power: 1.16 },
      { t: 30.5, x: 0.66, y: 0.28, kind: "gold", count: 95, power: 1.12 },
      { t: 31.5, x: 0.18, y: 0.42, kind: "white", count: 88, power: 1.00 },
      { t: 32.5, x: 0.52, y: 0.32, kind: "crimson", count: 96, power: 1.12 },
      { t: 33.6, x: 0.82, y: 0.34, kind: "amber", count: 92, power: 1.06 },
      { t: 34.7, x: 0.30, y: 0.26, kind: "willow", count: 105, power: 1.14 },
      { t: 35.8, x: 0.50, y: 0.38, kind: "gold-mega", count: 150, power: 1.34 },
      { t: 37.0, x: 0.18, y: 0.26, kind: "gold", count: 84, power: 0.96 },
      { t: 38.0, x: 0.82, y: 0.26, kind: "crimson", count: 84, power: 0.96 },
      { t: 40.0, x: 0.50, y: 0.38, kind: "skyshot", count: 205, power: 1.72 },
      { t: 43.2, x: 0.14, y: 0.24, kind: "gold", count: 70, power: 0.88 },
      { t: 46.8, x: 0.86, y: 0.26, kind: "amber", count: 70, power: 0.88 },
      { t: 52.2, x: 0.50, y: 0.38, kind: "heartblast", count: 185, power: 1.95 },
      { t: 54.7, x: 0.50, y: 0.36, kind: "gold-mega", count: 140, power: 1.30 },
      { t: 56.6, x: 0.20, y: 0.30, kind: "crimson", count: 88, power: 0.98 },
      { t: 58.3, x: 0.80, y: 0.30, kind: "gold", count: 88, power: 0.98 },
      { t: 60.5, x: 0.50, y: 0.38, kind: "megablast", count: 225, power: 1.95 },
      { t: 60.8, x: 0.24, y: 0.28, kind: "crimson", count: 98, power: 1.12 },
      { t: 61.0, x: 0.76, y: 0.28, kind: "gold-mega", count: 98, power: 1.12 },
      { t: 73.6, x: 0.50, y: 0.37, kind: "megablast", count: 270, power: 2.25 },
      { t: 73.68, x: 0.26, y: 0.30, kind: "rainbow", count: 112, power: 1.45 },
      { t: 73.72, x: 0.74, y: 0.30, kind: "pink-heart", count: 112, power: 1.45 }
    ];
    const BLACKOUT_ROCKETS = [
      { launch: 52.34, blast: 52.72, x: 0.24, y: 0.34, kind: "cyan", hex: "#22d3ee", count: 90, power: 1.44 },
      { launch: 52.54, blast: 52.95, x: 0.76, y: 0.30, kind: "magenta", hex: "#f472b6", count: 92, power: 1.48 },
      { launch: 52.82, blast: 53.22, x: 0.50, y: 0.26, kind: "rainbow", hex: "#fbbf24", count: 118, power: 1.65 },
      { launch: 53.08, blast: 53.48, x: 0.18, y: 0.46, kind: "emerald", hex: "#34d399", count: 85, power: 1.38 },
      { launch: 53.30, blast: 53.72, x: 0.82, y: 0.44, kind: "violet", hex: "#c084fc", count: 88, power: 1.42 },
      { launch: 53.62, blast: 54.05, x: 0.50, y: 0.38, kind: "rainbow", hex: "#f43f5e", count: 122, power: 1.75 }
    ];

    function spawnBlackoutSkyrocketBlast(r) {
      const cx = r.x * W, cy = r.y * H, pal = PALETTES[r.kind] || PALETTES.rainbow, sc = Math.min(W, H) / 760;
      screenShake = Math.max(screenShake, r.kind === "rainbow" ? 14 : 9);
      playBlastSound(r.kind === "rainbow" ? "mega" : "big", r.x, false);
      boRings.push({ x: cx, y: cy, r: 10 * sc, maxR: Math.min(W, H) * (r.kind === "rainbow" ? 0.52 : 0.38), hex: r.hex, life: 0, maxLife: 0.60 });
      for (let i = 0; i < r.count; i++) {
        // Real 3D spherical projection (z depth controls brightness & size!)
        const phi = Math.acos(1 - 2 * Math.random()), theta = Math.random() * Math.PI * 2;
        const speed = (195 + Math.random() * 270) * r.power * Math.max(0.68, sc);
        const pz = Math.cos(phi);
        const depthMul = 0.72 + 0.55 * (pz * 0.5 + 0.5);
        boSparks.push({
          x: cx, y: cy, px: cx, py: cy,
          vx: Math.sin(phi) * Math.cos(theta) * speed * depthMul,
          vy: Math.sin(phi) * Math.sin(theta) * speed * depthMul,
          grav: 112 * Math.max(0.7, sc), life: 0, maxLife: 1.2 + Math.random() * 0.55,
          size: (2.6 + Math.random() * 1.9) * depthMul,
          col: pal[Math.floor(Math.random() * pal.length)], crackle: Math.random() < 0.38
        });
      }
    }

    function spawnFirework(ev) {
      const cx = ev.x * W, cy = ev.y * H, isHeart = ev.kind === "heartblast";
      const isMegaB = ev.kind === "megablast" || isHeart, isSky = ev.kind === "skyshot" || isMegaB;
      const isMega = ev.kind === "gold-mega" || isSky, isWillow = ev.kind === "willow";
      const pal = isHeart ? PALETTES["pink-heart"] : (isSky ? PALETTES["gold-mega"] : (PALETTES[ev.kind] || PALETTES.gold));
      const sc = Math.min(W, H) / 760;

      skyFlash = Math.min(1.0, skyFlash + (isMegaB ? 0.90 : (isSky ? 0.52 : (isMega ? 0.28 : 0.14))));
      skyFlashRgb = FW_RGB[ev.kind] || "255,236,179";
      reflGlows.push({ x: cx, rgb: skyFlashRgb, life: 0, maxLife: isSky ? 1.85 : 1.2, width: (isSky ? 260 : (isMega ? 185 : 130)) * sc, alpha: isSky ? 0.62 : 0.42 });

      if (isMegaB) screenShake = 21; else if (isSky) screenShake = 13; else if (isMega) screenShake = 5;
      playBlastSound(isSky ? "mega" : (isMega ? "big" : "small"), ev.x, isHeart);

      if (isHeart) {
        boRings.push({ x: cx, y: cy, r: 16 * sc, maxR: Math.min(W, H) * 0.62, hex: "#ff2e93", life: 0, maxLife: 0.70 });
        for (let i = 0; i < ev.count; i++) {
          const u = (Math.PI * 2 * i) / ev.count, mag = (18 + Math.random() * 14) * ev.power * Math.max(0.68, sc);
          boSparks.push({ x: cx, y: cy, px: cx, py: cy, vx: 16 * Math.pow(Math.sin(u), 3) * mag, vy: -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * mag, grav: 95 * Math.max(0.7, sc), life: 0, maxLife: 1.55 + Math.random() * 0.55, size: 3.1 + Math.random() * 1.9, col: pal[Math.floor(Math.random() * pal.length)], crackle: Math.random() < 0.35 });
        }
        return;
      }

      const useRoseSmoke = ev.kind === "crimson" || ev.kind === "pink-heart" || ev.kind === "magenta";
      for (let s = 0; s < (isSky ? 6 : (isMega ? 4 : 2)); s++) {
        smokes.push({ x: cx + (Math.random() - 0.5) * 46 * sc, y: cy + (Math.random() - 0.5) * 46 * sc, vx: (Math.random() - 0.5) * 16, vy: -10 - Math.random() * 14, r: (34 + Math.random() * 44) * sc, grow: (32 + Math.random() * 24) * sc, alpha: (isSky ? 0.34 : 0.22) + Math.random() * 0.08, rose: useRoseSmoke });
      }

      // Cap total live sparks for rock-solid Android 60 FPS!
      const budget = Math.max(0, 680 - sparks.length);
      const count = Math.min(ev.count, budget);
      for (let i = 0; i < count; i++) {
        // Real 3D Fibonacci spherical burst projection
        const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, count));
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + (Math.random() - 0.5) * 0.22;
        const depth = Math.cos(phi);
        const depthScale = 0.65 + 0.65 * (depth * 0.5 + 0.5);
        const speed = (160 + Math.random() * 240) * ev.power * (i % 4 === 0 ? 1.0 : 0.55 + Math.random() * 0.48) * Math.max(0.65, sc);
        sparks.push({
          x: cx, y: cy, px: cx, py: cy,
          vx: Math.sin(phi) * Math.cos(theta) * speed * (0.72 + 0.4 * depthScale),
          vy: Math.sin(phi) * Math.sin(theta) * speed * (0.72 + 0.4 * depthScale),
          isWillow, grav: (isWillow ? 172 : 118) * Math.max(0.7, sc),
          life: 0, maxLife: (isSky ? 2.15 : (isWillow ? 1.95 : 1.38)) + Math.random() * 0.62,
          size: (isSky ? 2.6 : (isMega ? 2.2 : 1.85)) * depthScale + Math.random() * 1.1,
          col: pal[Math.floor(Math.random() * pal.length)], crackle: Math.random() < 0.42
        });
      }
    }

    function drawSkyline(alpha, t) {
      if (alpha <= 0.005) return;
      ctx.save(); ctx.globalAlpha = alpha;
      const glow = 0.22 + skyFlash * 0.52;
      const hg = ctx.createLinearGradient(0, HORIZON_Y - H * 0.16, 0, HORIZON_Y + 8);
      hg.addColorStop(0, "rgba(251,191,36,0)"); hg.addColorStop(0.65, `rgba(${skyFlashRgb},${glow * 0.40})`); hg.addColorStop(1, `rgba(${skyFlashRgb},${glow})`);
      ctx.fillStyle = hg; ctx.fillRect(0, HORIZON_Y - H * 0.16, W, H * 0.16 + 8);

      if (t >= 35.5) {
        ctx.save(); ctx.globalAlpha = alpha * Math.min(1, (t - 35.5) / 1.2) * 0.13;
        for (let i = 0; i < 6; i++) {
          const lx = W * (0.12 + i * 0.152), tilt = Math.sin(t * 0.55 + i * 1.1) * (W * 0.06);
          const bg = ctx.createLinearGradient(lx, HORIZON_Y, lx + tilt, HORIZON_Y - H * 0.42);
          bg.addColorStop(0, "#fde68a"); bg.addColorStop(1, "rgba(253,230,138,0)");
          ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(lx - 5, HORIZON_Y); ctx.lineTo(lx + 5, HORIZON_Y); ctx.lineTo(lx + tilt + 34, HORIZON_Y - H * 0.42); ctx.lineTo(lx + tilt - 34, HORIZON_Y - H * 0.42); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      // Reflective 3D midnight Echo Park lake base drawn FIRST so inverted DTLA reflection sits crisply on top!
      const waterH = H - HORIZON_Y;
      const wg = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
      wg.addColorStop(0, `rgba(${skyFlashRgb},${0.18 + skyFlash * 0.30})`);
      wg.addColorStop(0.32, "rgba(22,15,38,0.82)");
      wg.addColorStop(1, "#020309");
      ctx.fillStyle = wg; ctx.fillRect(0, HORIZON_Y, W, waterH);

      if (skylineCache) ctx.drawImage(skylineCache, 0, 0);

      // Blinking aviation beacons on tall LA skyscraper spires
      for (let i = 0; i < beacons.length; i++) {
        const b = beacons[i];
        const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + b.phase), 3);
        ctx.globalAlpha = alpha * pulse;
        ctx.drawImage(getGlowSprite(b.isRose ? "#f472b6" : "#ef4444"), b.x - 8, b.y - 8, 16, 16);
      }
      ctx.globalAlpha = alpha;

      // Photorealistic feathered firework reflections rippling across the harbor lake!
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = reflGlows.length - 1; i >= 0; i--) {
        const rg = reflGlows[i];
        const p = rg.life / rg.maxLife;
        const a = Math.max(0, 1 - p) * rg.alpha * alpha;
        const colGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
        colGrad.addColorStop(0, `rgba(${rg.rgb},${(a * 0.42).toFixed(3)})`);
        colGrad.addColorStop(0.45, `rgba(${rg.rgb},${(a * 0.16).toFixed(3)})`);
        colGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = colGrad;
        ctx.beginPath();
        ctx.ellipse(rg.x, HORIZON_Y + waterH * 0.28, rg.width * 0.65, waterH * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let r = 0; r < 14; r++) {
          const frac = r / 13;
          const ry = HORIZON_Y + 3 + frac * frac * (waterH * 0.88);
          const wave = Math.sin(t * 3.8 + r * 2.1 + rg.x * 0.04);
          const rw = rg.width * (0.22 + frac * 0.62) * (0.65 + 0.35 * Math.abs(wave));
          const shA = a * (0.68 - frac * 0.56) * (0.6 + 0.4 * Math.abs(wave));
          ctx.fillStyle = `rgba(${rg.rgb},${Math.max(0, shA).toFixed(3)})`;
          ctx.fillRect(rg.x + wave * 9 - rw * 0.5, ry, rw, 1.4 + frac * 1.4);
        }
      }
      ctx.restore();

      // Subtle moon reflection column + city ripples
      const moonX = W * 0.14;
      for (let i = 0; i < 10; i++) {
        const ry = HORIZON_Y + 5 + i * (waterH * 0.085);
        const rw = 26 + i * 5 + Math.sin(t * 2.2 + i) * 10;
        ctx.fillStyle = `rgba(253,230,138,${(0.11 - i * 0.008) * alpha})`;
        ctx.fillRect(moonX - rw * 0.5, ry, rw, 1.6);
      }
      for (let i = 0; i < 28; i++) {
        const rx = (((i * 89) % 100) / 100) * W, ry = HORIZON_Y + 4 + (((i * 37) % 100) / 100) * (waterH * 0.78);
        const frac = 1 - (ry - HORIZON_Y) / (waterH * 0.82), rw = 10 + Math.sin(t * 2.4 + i) * 9 + frac * 24;
        ctx.fillStyle = `rgba(253,230,138,${(0.06 + 0.16 * frac) * (1 + skyFlash * 0.8) * alpha})`;
        ctx.fillRect(rx - rw * 0.5, ry, rw, 1.6);
      }
      ctx.restore();
    }

    function drawTopHeading(t) {
      const a = Math.min(1, Math.max(0, (t - 0.3) / 1.1)) * (t > 34.8 ? Math.max(0, 1 - (t - 34.8) / 1.0) : 1);
      if (a <= 0.005) return;
      const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - 2.2) / 1.0)), 3);
      const yBase = H * (0.45 - 0.34 * ease);
      const fs1 = Math.max(18, Math.min(36, Math.min(W * 0.048, H * 0.036)));
      const fs2 = Math.max(20, Math.min(42, Math.min(W * 0.056, H * 0.042)));
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `700 ${fs1}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      drawGlowText("POV: I wished you", W * 0.5, yBase, "#ffffff", "rgba(255,255,255,0.65)", 1);
      ctx.font = `800 ${fs2}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      const partA = "Happy New Year", partB = " 2,027 times", wA = ctx.measureText(partA).width, sx = (W - (wA + ctx.measureText(partB).width)) * 0.5;
      ctx.textAlign = "left";
      drawGlowText(partA, sx, yBase + fs2 * 1.28, "#fbbf24", "rgba(251,191,36,0.9)", 2);
      drawGlowText(partB, sx + wA, yBase + fs2 * 1.28, "#ffffff", "rgba(255,255,255,0.65)", 1);
      ctx.restore();
    }

    let tStart = performance.now(), lastNow = tStart, lastIdleBurst = 62.2;
    function loop(now) {
      if (!_nyRunning) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)); lastNow = now;
      const t = (now - tStart) / 1000;

      if (t >= 75.25) {
        sparks.length = 0; smokes.length = 0; boSparks.length = 0; boRings.length = 0; reflGlows.length = 0; portraitCells.length = 0;
        wipePage8Media(true); stopNewYearShow(); resetDodge2(); goToPage(9, true); return;
      }

      // Soft harmonic ambient pad chords swelling every 6.5s (only trigger when unlocked)
      if (t >= 1.5 && t < 72.5 && t - lastChordT >= 6.5 && _nyAudioCtx && _nyAudioCtx.state === "running") {
        lastChordT = t;
        playAmbientChord(CHORDS[chordIdx++ % CHORDS.length], 7.0, 0.068);
      }

      // Heartbeat pulse synced with pink heart morph (t=50.5..52.1s)
      if (t >= 50.5 && t < 52.15 && t - lastHeartbeat >= 0.78) {
        lastHeartbeat = t;
        playHeartbeat();
      }

      // Fire rocket whoosh slightly before big bursts (skip already-passed events!)
      for (let i = 0; i < FW_SCRIPT.length; i++) {
        const ev = FW_SCRIPT[i];
        if (t >= ev.t - 0.72 && t < ev.t && !ev._whooshed && (ev.kind === "gold-mega" || ev.kind === "skyshot" || ev.kind === "megablast" || ev.kind === "heartblast")) {
          ev._whooshed = true;
          playRocketWhoosh(ev.x, ev.kind === "skyshot" || ev.kind === "megablast");
        }
        if (t >= ev.t && !firedSet.has(i)) {
          firedSet.add(i);
          if (t - ev.t < 0.85) spawnFirework(ev);
        }
      }
      for (let i = 0; i < BLACKOUT_ROCKETS.length; i++) {
        const br = BLACKOUT_ROCKETS[i];
        if (t >= br.launch && t < br.blast && !boWhooshFired.has(i)) { boWhooshFired.add(i); playRocketWhoosh(br.x, true); }
        if (t >= br.blast && !boFired.has(i)) {
          boFired.add(i);
          if (t - br.blast < 0.85) spawnBlackoutSkyrocketBlast(br);
        }
      }
      if (t >= 62.4 && t < 72.5 && t - lastIdleBurst >= 1.95) {
        lastIdleBurst = t;
        const kinds = ["gold", "crimson", "white", "amber", "cyan", "magenta"];
        spawnFirework({ x: 0.14 + Math.random() * 0.72, y: 0.16 + Math.random() * 0.34, kind: kinds[Math.floor(Math.random() * kinds.length)], count: 78, power: 0.92 });
      }
      if (t >= 39.1 && !rocketSoundPlayed) { rocketSoundPlayed = true; playRocketWhoosh(0.5, true); }
      if (t >= 51.3 && !heartWhooshPlayed) { heartWhooshPlayed = true; playRocketWhoosh(0.5, true); }

      screenShake = Math.max(0, screenShake - dt * 36);
      skyFlash = Math.max(0, skyFlash - dt * 0.65);
      for (let i = reflGlows.length - 1; i >= 0; i--) {
        reflGlows[i].life += dt;
        if (reflGlows[i].life >= reflGlows[i].maxLife) { reflGlows[i] = reflGlows[reflGlows.length - 1]; reflGlows.pop(); }
      }
      const dragNorm = Math.pow(0.968, dt * 60), dragWillow = Math.pow(0.962, dt * 60), dragBo = Math.pow(0.962, dt * 60);

      if (t >= 52.52 && t < 54.45) {
        ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, W, H); sparks.length = 0; smokes.length = 0;
      } else {
        ctx.save();
        if (screenShake > 0.2) ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        if (skyBgCache) ctx.drawImage(skyBgCache, 0, 0);

        // Crescent 3D moon with halo corona
        const moonSize = Math.min(180, Math.max(115, Math.min(W, H) * 0.21));
        ctx.drawImage(moonSprite, W * 0.14 - moonSize * 0.5, H * 0.17 - moonSize * 0.5, moonSize, moonSize);

        if (skyFlash > 0.005) {
          const fg = ctx.createRadialGradient(W * 0.5, H * 0.36, 20, W * 0.5, H * 0.36, Math.max(W, H) * 0.72);
          fg.addColorStop(0, `rgba(${skyFlashRgb},${skyFlash * 0.55})`); fg.addColorStop(0.5, `rgba(${skyFlashRgb},${skyFlash * 0.20})`); fg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
        }

        // Colored twinkling stars
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          ctx.globalAlpha = 0.24 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
          ctx.fillStyle = s.col;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 0.14; ctx.fillStyle = "#fde68a";
        for (let i = 0; i < dust.length; i++) {
          const d = dust[i];
          ctx.beginPath(); ctx.arc((d.x + d.vx * t + W * 10) % W, (d.y + d.vy * t + H * 10) % H, d.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating 3D golden sky lanterns drifting up over the harbor!
        if (t >= 14.5) {
          const la = Math.min(0.86, (t - 14.5) / 3.0);
          for (let i = 0; i < lanterns.length; i++) {
            const ln = lanterns[i];
            ln.y -= ln.vy * dt * ln.z;
            if (ln.y < -36) { ln.y = HORIZON_Y - 6; ln.x = Math.random() * W; }
            const lx = ln.x + Math.sin(t * ln.swaySpd + ln.sway) * 18 * ln.z;
            const ld = (26 + 24 * ln.z) * (Math.min(W, H) < 550 ? 0.75 : 1);
            ctx.globalAlpha = la * (0.35 + 0.65 * ln.z);
            ctx.drawImage(lanternSprite, lx - ld * 0.5, ln.y - ld * 0.5, ld, ld);
          }
          ctx.globalAlpha = 1;
        }

        // Launch rocket rising trails for major bursts!
        for (let i = 0; i < FW_SCRIPT.length; i++) {
          const ev = FW_SCRIPT[i];
          if (t >= ev.t - 0.75 && t < ev.t && (ev.kind === "gold-mega" || ev.kind === "skyshot" || ev.kind === "megablast" || ev.kind === "heartblast")) {
            const rp = (t - (ev.t - 0.75)) / 0.75;
            const rx = ev.x * W;
            const ry = HORIZON_Y - (HORIZON_Y - ev.y * H) * (1 - Math.pow(1 - rp, 2));
            const tg = ctx.createLinearGradient(rx, ry, rx, ry + 95);
            tg.addColorStop(0, "#fffbeb"); tg.addColorStop(0.35, ev.kind === "heartblast" ? "#f472b6" : "#fbbf24"); tg.addColorStop(1, "rgba(251,191,36,0)");
            ctx.strokeStyle = tg; ctx.lineWidth = 4; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry + 95); ctx.stroke();
            ctx.drawImage(getGlowSprite(ev.kind === "heartblast" ? "#f472b6" : "#fde68a"), rx - 14, ry - 14, 28, 28);
          }
        }

        if (t >= 3.0 && t < 16.6) {
          const fadeOut = t > 15.8 ? Math.max(0, 1 - (t - 15.8) / 0.8) : 1;
          const localT = t - 3.0, step = Math.floor(localT / 0.44), frac = (localT % 0.44) / 0.44;
          const fs = Math.max(22, Math.min(54, Math.min(W * 0.068, H * 0.055)));
          ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = `700 ${fs}px Georgia, "Noto Sans", serif`;
          for (let i = Math.max(0, step - 3); i <= step; i++) {
            const wText = WISHES[i % WISHES.length], ageRows = step - i, cur = i === step;
            const shown = cur ? wText.slice(0, Math.ceil(frac * wText.length)) : wText;
            const y = H * 0.54 - ageRows * (fs * 1.48);
            ctx.globalAlpha = fadeOut * (cur ? 1 : Math.max(0.18, 0.82 - ageRows * 0.24));
            drawGlowText(shown, W * 0.5, y, "#fffcf4", cur ? "rgba(253,230,138,0.9)" : "rgba(255,255,255,0.45)", cur ? 2 : 1);
            if (cur) { ctx.globalAlpha = fadeOut; ctx.fillStyle = "#fbbf24"; ctx.fillRect(W * 0.5 + ctx.measureText(shown).width * 0.5 + 6, y - fs * 0.5, 4, fs); }
          }
          ctx.restore();
        }

        // 3D Crystal Glass Wish Sphere with specular rim & depth-sorted languages!
        if (t >= 16.0 && t < 27.2 && orbSprites.length) {
          const cx = W * 0.5, cy = H * 0.40, minDim = Math.min(W, H), rot = t * 0.42, cosR = Math.cos(rot), sinR = Math.sin(rot);
          ctx.save();
          if (t < 24.0) {
            const ease = 1 - Math.pow(1 - Math.min(1, (t - 16.0) / 3.0), 3), rad = minDim * (0.44 - 0.22 * ease), fade = Math.min(1, (t - 16.0) / 0.8);
            // Glowing translucent 3D glass sphere shell
            const og = ctx.createRadialGradient(cx - rad * 0.28, cy - rad * 0.30, rad * 0.08, cx, cy, rad * 1.18);
            og.addColorStop(0, `rgba(255,248,220,${0.12 * fade})`);
            og.addColorStop(0.75, `rgba(251,191,36,${0.05 * fade})`);
            og.addColorStop(1, "rgba(251,191,36,0)");
            ctx.fillStyle = og; ctx.beginPath(); ctx.arc(cx, cy, rad * 1.18, 0, Math.PI * 2); ctx.fill();

            const projected = orbNodes.map((n) => ({ n, rx: n.ox * cosR - n.oz * sinR, rz: n.ox * sinR + n.oz * cosR })).sort((a, b) => a.rz - b.rz);
            for (let i = 0; i < projected.length; i++) {
              const { n, rx, rz } = projected[i], sc = 0.58 + 0.56 * (rz * 0.5 + 0.5), spr = orbSprites[n.wIdx];
              ctx.globalAlpha = fade * (0.22 + 0.78 * (rz * 0.5 + 0.5));
              ctx.drawImage(spr, cx + rx * rad * 1.12 - spr.width * sc * 0.5, cy + n.oy * rad - spr.height * sc * 0.5, spr.width * sc, spr.height * sc);
            }
          } else {
            const ep = Math.min(1, (t - 24.0) / 3.0), spread = minDim * (0.22 + ep * 0.72);
            ctx.globalAlpha = Math.max(0, 1 - Math.pow(ep, 1.25));
            for (let i = 0; i < orbNodes.length; i++) {
              const n = orbNodes[i], dist = spread * n.speed, spr = orbSprites[n.wIdx];
              ctx.drawImage(spr, cx + Math.cos(n.angle) * dist - spr.width * 0.5, cy + Math.sin(n.angle) * dist + ep * ep * 90 - spr.height * 0.5);
            }
          }
          ctx.restore();
        }

        // Pre-rendered volumetric illuminated smoke clouds
        for (let i = smokes.length - 1; i >= 0; i--) {
          const sm = smokes[i]; sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += sm.grow * dt; sm.alpha -= dt * 0.14;
          if (sm.alpha <= 0.008) { smokes[i] = smokes[smokes.length - 1]; smokes.pop(); continue; }
          ctx.globalAlpha = sm.alpha;
          ctx.drawImage(sm.rose ? smokeSpriteRose : smokeSpriteGold, sm.x - sm.r, sm.y - sm.r, sm.r * 2, sm.r * 2);
        }
        ctx.globalAlpha = 1;

        // 3D sparks with tapered glowing tails & bloom sprites!
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]; sp.life += dt; const a = Math.max(0, 1 - sp.life / sp.maxLife);
          if (a <= 0.01) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
          sp.px = sp.x; sp.py = sp.y; const d = sp.isWillow ? dragWillow : dragNorm;
          sp.vx *= d; sp.vy = sp.vy * d + sp.grav * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
          const fl = sp.crackle && Math.random() < 0.25 ? 0.28 : 1;
          ctx.globalAlpha = a * fl;
          ctx.strokeStyle = sp.col; ctx.lineWidth = sp.size * (0.45 + 0.55 * a);
          ctx.beginPath(); ctx.moveTo(sp.px, sp.py); ctx.lineTo(sp.x, sp.y); ctx.stroke();
          // Crisp HDR bloom head on bright sparks (refined lacy balance)
          if (a > 0.38 && sp.size > 1.9) {
            const gs = sp.size * 3.1 * (0.65 + 0.35 * a);
            ctx.drawImage(getGlowSprite(sp.col), sp.x - gs * 0.5, sp.y - gs * 0.5, gs, gs);
          }
        }
        ctx.restore();

        drawSkyline(Math.min(1, Math.max(0, (t - 15.8) / 1.4)), t);

        if (t >= 35.8 && t < 40.9) {
          const rp = Math.min(1, (t - 35.8) / 1.5), ease = 1 - Math.pow(1 - rp, 3), blastOut = t > 40.0 ? Math.max(0, 1 - (t - 40.0) / 0.85) : 1;
          const titleA = Math.min(1, (t - 36.2) / 0.7) * blastOut;
          if (titleA > 0.01) {
            ctx.save(); ctx.globalAlpha = titleA; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.font = `700 ${Math.max(24, Math.min(58, Math.min(W * 0.072, H * 0.056)))}px system-ui, -apple-system, "Segoe UI", sans-serif`;
            drawGlowText("Happy New Year", W * 0.5, H * 0.21, "#ffffff", "rgba(255,255,255,0.8)", 2); ctx.restore();
          }
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          const scatter = t > 40.0 ? (t - 40.0) * 185 : 0, baseA = Math.min(1, rp * 1.4) * blastOut;
          for (let i = 0; i < digitParticles.length; i++) {
            const p = digitParticles[i], ang = p.tw * 2;
            const sh = 0.58 + 0.42 * Math.sin(t * 7.5 + p.tw);
            ctx.globalAlpha = baseA * sh;
            const px = p.sx + (p.tx - p.sx) * ease + Math.cos(ang) * scatter + Math.sin(t * 2.5 + p.tw) * 1.1;
            const py = p.sy + (p.ty - p.sy) * ease + Math.sin(ang) * scatter + Math.cos(t * 2.1 + p.tw) * 1.1;
            const sd = p.size * 3.8 * (0.75 + 0.35 * sh);
            ctx.drawImage(getGlowSprite(p.col), px - sd * 0.5, py - sd * 0.5, sd, sd);
          }
          ctx.restore();
        }

        if (t >= 40.2 && t < 52.60) {
          const buildP = Math.min(1, Math.max(0, (t - 40.2) / 9.2)), waveRow = buildP * (pRows + 5) - 2;
          const heartP = (t >= 50.4 && t < 51.7) ? ((t - 50.4) / 1.3) : (t >= 51.7 ? 1 : 0);
          const heartEase = heartP * heartP * (3 - 2 * heartP);
          const beatScale = (t >= 51.65 && t < 52.2) ? (1 + 0.09 * Math.sin((t - 51.65) * 18)) : 1;
          const blastP = t >= 52.2 ? Math.min(1, (t - 52.2) / 0.38) : 0;
          const { ox, oy, box, midX, midY, fSize } = portraitBox;
          const haloA = blastP > 0 ? Math.max(0, 1 - blastP) : Math.min(1, (t - 40.2) / 1.2);
          const halo = ctx.createRadialGradient(midX, midY, box * 0.08, midX, midY, box * 0.62);
          if (heartEase > 0.15) {
            halo.addColorStop(0, `rgba(255,46,147,${0.50 * heartEase * haloA})`);
            halo.addColorStop(0.55, `rgba(236,72,153,${0.22 * heartEase * haloA})`);
            halo.addColorStop(1, "rgba(4,5,12,0)");
          } else {
            halo.addColorStop(0, `rgba(4,5,12,${0.72 * haloA})`);
            halo.addColorStop(0.75, `rgba(4,5,12,${0.32 * haloA})`);
            halo.addColorStop(1, "rgba(4,5,12,0)");
          }
          ctx.fillStyle = halo; ctx.fillRect(ox - box * 0.14, oy - box * 0.14, box * 1.28, box * 1.28);

          const scr = "2027Jyotika*+:", tick = Math.floor(t * 24);
          ctx.save(); ctx.font = `700 ${fSize.toFixed(2)}px "Courier New", Courier, monospace`; ctx.textAlign = "left"; ctx.textBaseline = "top";
          if (blastP > 0) ctx.globalAlpha = Math.max(0, 1 - blastP);
          let lastFill = "";
          for (let i = 0; i < portraitCells.length; i++) {
            const cell = portraitCells[i]; if (buildP < 1 && cell.cellPos > waveRow) continue;
            let drawX = cell.x0, drawY = cell.y0, drawCh = cell.ch;
            if (heartEase > 0 && blastP === 0) { drawX = cell.x0 + (midX + cell.dxH * beatScale - cell.x0) * heartEase; drawY = cell.y0 + (midY + cell.dyH * beatScale - cell.y0) * heartEase; }
            else if (blastP > 0) { const exp = 1 + blastP * blastP * 3.8 * cell.blastMul; drawX = midX + cell.dxH * exp; drawY = midY + cell.dyH * exp; }
            let fill;
            if (blastP > 0) fill = blastP < 0.35 ? "#ffffff" : cell.pinkCol;
            else if (heartEase > 0.32) fill = cell.pinkCol;
            else if (buildP < 1 && (waveRow - cell.cellPos) < 2.8) { if ((waveRow - cell.cellPos) < 1.1) drawCh = scr[(cell.r * 11 + cell.c * 7 + tick) % scr.length]; fill = "#fffbeb"; }
            else fill = cell.goldCol;
            if (fill !== lastFill) { lastFill = fill; ctx.fillStyle = fill; }
            ctx.fillText(drawCh, drawX, drawY);
          }
          ctx.restore();
        }

        if (t >= 54.7 && t < 61.0) {
          const scatter = t > 60.5 ? (t - 60.5) * 75 : 0;
          ctx.save(); ctx.globalAlpha = Math.min(1, (t - 54.7) / 0.75) * (t > 60.5 ? Math.max(0, 1 - (t - 60.5) / 0.5) : 1);
          ctx.translate(W * 0.5, H * 0.37); const sp = 0.88 + 0.12 * Math.min(1, (t - 54.7) / 0.65); ctx.scale(sp, sp);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          const fsTitle = Math.max(24, Math.min(54, Math.min(W * 0.068, H * 0.056))), fsBody = Math.max(19, Math.min(40, Math.min(W * 0.052, H * 0.044))), gap = fsBody * 1.55;
          ctx.font = `800 ${fsTitle}px Georgia, serif`; drawGlowText("Happy New Year", 0, -gap - scatter * 0.5, "#fde68a", "rgba(251,191,36,0.95)", 2);
          ctx.font = `600 ${fsBody}px system-ui, -apple-system, "Segoe UI", sans-serif`;
          drawGlowText("So sorry for everything", 0, 0, "#ffffff", "rgba(255,255,255,0.75)", 2);
          drawGlowText("Let's start from the beginning", 0, gap + scatter * 0.5, "#fbcfe8", "rgba(244,114,182,0.9)", 2);
          ctx.restore();
        }

        // 3D Extruded Metallic Gold "HAPPY NEW YEAR JYOTIKA" Finale with Animated Shine Sweep!
        if (t >= 60.6 && t < 74.15) {
          const ease = 1 - Math.pow(1 - Math.min(1, (t - 60.6) / 1.1), 3);
          const endBlastP = t > 73.6 ? Math.min(1, (t - 73.6) / 0.50) : 0, endFade = Math.max(0, 1 - endBlastP);
          ctx.save(); ctx.globalAlpha = ease * endFade; ctx.translate(W * 0.5, H * 0.37);
          const sc = (0.78 + 0.22 * ease) * (1 + 0.018 * Math.sin((t - 60.6) * 2.4)) * (1 + endBlastP * endBlastP * 0.85); ctx.scale(sc, sc);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, Math.min(W, H) * 0.48);
          aura.addColorStop(0, "rgba(251,191,36,0.32)"); aura.addColorStop(0.55, "rgba(244,114,182,0.14)"); aura.addColorStop(1, "rgba(251,191,36,0)");
          ctx.fillStyle = aura; ctx.fillRect(-W * 0.5, -H * 0.32, W, H * 0.64);
          const fsTop = Math.max(22, Math.min(54, Math.min(W * 0.064, H * 0.056))), fsName = Math.max(36, Math.min(104, Math.min(W * 0.125, H * 0.105)));
          ctx.font = `800 ${fsTop}px system-ui, -apple-system, "Segoe UI", sans-serif`; drawGlowText("HAPPY NEW YEAR", 0, -fsName * 0.62, "#ffffff", "rgba(255,255,255,0.85)", 2);
          ctx.font = `900 ${fsName}px Georgia, "Times New Roman", serif`;
          const grad = ctx.createLinearGradient(-fsName * 2.2, -fsName * 0.4, fsName * 2.2, fsName * 0.5);
          grad.addColorStop(0, "#fffbeb"); grad.addColorStop(0.28, "#fde68a"); grad.addColorStop(0.55, "#f59e0b"); grad.addColorStop(0.82, "#fef08a"); grad.addColorStop(1, "#fffbeb");
          draw3DGoldText("JYOTIKA", 0, fsName * 0.24, fsName, grad, t);
          // Orbiting 3D glowing jewel sparkles
          for (let k = 0; k < 24; k++) {
            const ang = (Math.PI * 2 * k) / 24 + t * 0.32;
            const sx = Math.cos(ang) * Math.min(W * 0.38, fsName * 2.9) * (0.75 + 0.25 * Math.sin(k * 1.7));
            const sy = Math.sin(ang) * fsName * 1.18 * (0.7 + 0.3 * Math.cos(k * 2.1));
            const sa = 0.32 + 0.68 * Math.abs(Math.sin(t * 4.5 + k));
            ctx.globalAlpha = ease * endFade * sa;
            const gs = 14 + (k % 3) * 5;
            ctx.drawImage(getGlowSprite(k % 3 === 0 ? "#fbcfe8" : "#fffbeb"), sx - gs * 0.5, sy - gs * 0.5, gs, gs);
          }
          ctx.restore();
        }
        drawTopHeading(t); ctx.restore();
      }

      if (t >= 52.2 && t < 52.52) {
        const fp = (t - 52.2) / 0.32;
        ctx.fillStyle = `rgba(255,215,238,${Math.min(1, (fp < 0.38 ? fp / 0.38 : Math.max(0, 1 - (fp - 0.38) / 0.62)) * 0.92)})`; ctx.fillRect(0, 0, W, H);
        if (fp > 0.35) { ctx.fillStyle = `rgba(0,0,0,${(fp - 0.35) / 0.65})`; ctx.fillRect(0, 0, W, H); }
      } else if (t >= 54.45 && t < 54.88) {
        ctx.fillStyle = `rgba(0,0,0,${Math.max(0, 1 - (t - 54.45) / 0.43)})`; ctx.fillRect(0, 0, W, H);
      }
      if (t >= 52.2 && (t < 56.2 || boSparks.length > 0 || boRings.length > 0)) {
        ctx.save(); if (screenShake > 0.2) ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        for (const r of BLACKOUT_ROCKETS) {
          if (t >= r.launch && t < r.blast) {
            const rp = (t - r.launch) / (r.blast - r.launch), rx = r.x * W, ry = H - (H - r.y * H) * (1 - Math.pow(1 - rp, 2));
            const tg = ctx.createLinearGradient(rx, ry, rx, ry + 88); tg.addColorStop(0, "#ffffff"); tg.addColorStop(0.35, r.hex); tg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.strokeStyle = tg; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry + 88); ctx.stroke();
            ctx.drawImage(getGlowSprite(r.hex), rx - 14, ry - 14, 28, 28);
          }
        }
        ctx.globalCompositeOperation = "lighter";
        for (let i = boRings.length - 1; i >= 0; i--) {
          const rg = boRings[i]; rg.life += dt; const p = rg.life / rg.maxLife;
          if (p >= 1) { boRings[i] = boRings[boRings.length - 1]; boRings.pop(); continue; }
          ctx.globalAlpha = Math.max(0, 1 - p) * 0.38; ctx.strokeStyle = rg.hex; ctx.lineWidth = Math.max(1.2, 5.5 * (1 - p));
          ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - p, 2.2)), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.lineCap = "round";
        for (let i = boSparks.length - 1; i >= 0; i--) {
          const sp = boSparks[i]; sp.life += dt; const a = Math.max(0, 1 - sp.life / sp.maxLife);
          if (a <= 0.01) { boSparks[i] = boSparks[boSparks.length - 1]; boSparks.pop(); continue; }
          sp.px = sp.x; sp.py = sp.y; sp.vx *= dragBo; sp.vy = sp.vy * dragBo + sp.grav * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
          ctx.globalAlpha = a * (sp.crackle && Math.random() < 0.25 ? 0.3 : 1); ctx.strokeStyle = sp.col; ctx.lineWidth = sp.size * (0.45 + 0.55 * a);
          ctx.beginPath(); ctx.moveTo(sp.px, sp.py); ctx.lineTo(sp.x, sp.y); ctx.stroke();
          if (a > 0.40) { const gs = sp.size * 3.0 * a; ctx.drawImage(getGlowSprite(sp.col), sp.x - gs * 0.5, sp.y - gs * 0.5, gs, gs); }
        }
        ctx.restore();
      }
      if (t >= 60.5 && t < 60.95) { ctx.fillStyle = `rgba(255,248,225,${Math.max(0, 1 - (t - 60.5) / 0.45) * 0.80})`; ctx.fillRect(0, 0, W, H); }
      if (t >= 73.6) {
        if (t < 74.08) { const fp = (t - 73.6) / 0.48; ctx.fillStyle = `rgba(255,250,232,${Math.min(1, (fp < 0.32 ? fp / 0.32 : Math.max(0, 1 - (fp - 0.32) / 0.68)) * 0.96)})`; ctx.fillRect(0, 0, W, H); }
        if (t >= 74.05) { ctx.fillStyle = `rgba(3,4,10,${Math.min(1, (t - 74.05) / 1.05)})`; ctx.fillRect(0, 0, W, H); }
      }
      _nyRaf = requestAnimationFrame(loop);
    }
    _nyRaf = requestAnimationFrame(loop);
  }

  // ---------------- Anti-Download & Screenshot Blackout Deterrents ----------------
  const curtain = $("privacyCurtain");
  let flashTimer = null;
  function setBlackout(on) {
    document.body.classList.toggle("screen-blackout", !!on);
    if (on) stopSpaceLoop(); else startSpaceLoop();
  }
  function flashBlackout(ms = 1600) {
    clearTimeout(flashTimer); setBlackout(true);
    flashTimer = setTimeout(() => { if (!document.hidden && document.hasFocus()) setBlackout(false); }, ms);
  }
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragstart", (e) => e.preventDefault());
  document.addEventListener("copy", (e) => {
    if (_allowProgrammaticCopy) return;
    if (window.getSelection && window.getSelection().toString()) e.preventDefault();
  });
  function handleKey(e) {
    const k = (e.key || "").toLowerCase();
    const isPS = e.key === "PrintScreen" || e.keyCode === 44;
    if (isPS || (e.metaKey && e.shiftKey && "3456".includes(k)) || ((e.metaKey || e.ctrlKey) && e.shiftKey && k === "s") || ((e.ctrlKey || e.metaKey) && "spu".includes(k)) || e.key === "F12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && "ijc".includes(k))) {
      e.preventDefault(); flashBlackout(1800);
      if (isPS && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("").catch(() => {});
    }
  }
  window.addEventListener("keydown", handleKey, true);
  window.addEventListener("keyup", (e) => {
    if (e.key === "PrintScreen" || e.keyCode === 44) {
      flashBlackout(1800);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("").catch(() => {});
    }
  }, true);
  window.addEventListener("blur", () => { resetTilts(true); setBlackout(true); });
  window.addEventListener("focus", () => { if (!document.hidden) { clearTimeout(flashTimer); setBlackout(false); } });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { resetTilts(true); setBlackout(true); }
    else { clearTimeout(flashTimer); setBlackout(false); }
  });
  if (curtain) curtain.addEventListener("pointerdown", () => { if (!document.hidden) { clearTimeout(flashTimer); setBlackout(false); } });

  // ---------------- Page 1 Sound / Headphones Welcome Notice ----------------
  const audioHintModal = $("audioHintModal");
  const audioHintOkBtn = $("audioHintOkBtn");
  function openAudioHint() {
    if (!audioHintModal) return;
    audioHintModal.hidden = false;
    void audioHintModal.offsetHeight;
    requestAnimationFrame(() => audioHintModal.classList.add("visible"));
  }
  function closeAudioHint() {
    unlockAudio();
    playChime("soft");
    if (!audioHintModal || audioHintModal.hidden) return;
    audioHintModal.classList.remove("visible");
    setTimeout(() => { audioHintModal.hidden = true; }, 320);
  }
  if (audioHintOkBtn) audioHintOkBtn.addEventListener("click", closeAudioHint);
  if (audioHintModal) audioHintModal.addEventListener("click", (e) => { if (e.target === audioHintModal) closeAudioHint(); });

  // ---------------- Basic Anonymous Visit Ping (Device Type + Optional Chrome Model Only) ----------------
  async function sendVisitPing() {
    if (location.protocol !== "https:" && location.protocol !== "http:") return;
    try { if (sessionStorage.getItem("dilSeVisitPinged") === "1") return; } catch (e) {}
    try { sessionStorage.setItem("dilSeVisitPinged", "1"); } catch (e) {}
    const ua = navigator.userAgent || "";
    let device = "Desktop / Other";
    if (/iPhone/i.test(ua)) device = "iPhone";
    else if (/iPad/i.test(ua)) device = "iPad";
    else if (/Android/i.test(ua)) device = "Android Phone";
    else if (/Mobile/i.test(ua)) device = "Mobile";

    let model = "Not shared by browser";
    try {
      if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
        const hi = await navigator.userAgentData.getHighEntropyValues(["model"]);
        if (hi && hi.model) model = hi.model;
      }
    } catch (e) {}

    const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
    try {
      await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          access_key: "1d294fc1-6c37-43c0-a34c-45422cd727d8",
          subject: "Website opened (" + device + ")",
          from_name: "Jyotika Site Visit",
          message: "Time: " + when + "\nDevice: " + device + "\nModel: " + model
        })
      });
    } catch (e) {}
  }

  // ---------------- Boot ----------------
  document.body.dataset.page = "1";
  updateThemeMeta(document.body.classList.contains("light-mode"));
  renderDots();
  renderRevealCards();
  updateWaReply(selectedReply);
  initSpace3D();
  resizeFx();
  refreshActiveCards();
  startSpaceLoop();
  playPageAudio(1);
  openAudioHint();
  sendVisitPing();
})();
