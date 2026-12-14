(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------------------------------------------------------
     1. ENNISZ.COM-INSPIRED 3D PARTICLE TUNNEL CANVAS (SCROLL + MOUSE DRIVEN)
     -------------------------------------------------------------------------- */
  const tunnelCanvas = document.getElementById('tunnel-canvas');
  if (tunnelCanvas) {
    const ctx = tunnelCanvas.getContext('2d', { alpha: false });
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeTunnel() {
      width = window.innerWidth;
      height = window.innerHeight;
      tunnelCanvas.width = Math.floor(width * dpr);
      tunnelCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeTunnel();
    window.addEventListener('resize', resizeTunnel, { passive: true });

    // Palette matching ennisz.com neon rings + OFFBEAT Pop Art / Funk / Ibiza
    const ringColors = [
      '#38bdf8', // Ibiza cyan
      '#6366f1', // Electric indigo
      '#cf0a2c', // New Balance crimson
      '#00d084', // Funk emerald
      '#e6267c', // Pop Art magenta
      '#d4af37', // Gold chrome
      '#d9e021'  // Solar acid yellow
    ];

    // Precompute rounded-rectangle perimeter points in normalized 3D space
    const NUM_RINGS = 11;
    const POINTS_PER_RING = 136;
    const RING_SPACING = 220;
    const MAX_DEPTH = NUM_RINGS * RING_SPACING;

    function buildRoundedRectPoints(count, rx, ry, cornerR) {
      const pts = [];
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const cos = Math.cos(t);
        const sin = Math.sin(t);
        // Superellipse approximation for crisp rounded rectangle frames like ennisz.com
        const exp = 0.28;
        const x = Math.sign(cos) * Math.pow(Math.abs(cos), exp) * rx + (Math.random() - 0.5) * 14;
        const y = Math.sign(sin) * Math.pow(Math.abs(sin), exp) * ry + (Math.random() - 0.5) * 12;
        const jitterZ = (Math.random() - 0.5) * 28;
        pts.push({ x, y, jitterZ, size: 0.9 + Math.random() * 1.4 });
      }
      return pts;
    }

    const rings = [];
    for (let r = 0; r < NUM_RINGS; r++) {
      rings.push({
        z: r * RING_SPACING + 120,
        color: ringColors[r % ringColors.length],
        roll: (r % 2 === 0 ? 1 : -1) * (0.04 + r * 0.008),
        points: buildRoundedRectPoints(POINTS_PER_RING, 480, 270, 60)
      });
    }

    // Radiating starfield warp particles
    const stars = Array.from({ length: 220 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const radius = 140 + Math.random() * 680;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.68,
        z: Math.random() * MAX_DEPTH,
        color: ringColors[Math.floor(Math.random() * ringColors.length)],
        size: 0.7 + Math.random() * 1.3
      };
    });

    let mouseNX = 0;
    let mouseNY = 0;
    let camYaw = 0;
    let camPitch = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let time = 0;

    window.addEventListener('pointermove', (e) => {
      mouseNX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseNY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener('scroll', () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      scrollVelocity += delta * 1.8;
    }, { passive: true });

    function renderTunnel() {
      time += 0.008;
      scrollVelocity *= 0.88;
      const baseSpeed = prefersReducedMotion ? 0 : 1.9;
      const zStep = baseSpeed + scrollVelocity;

      camYaw += (mouseNX * 0.24 - camYaw) * 0.06;
      camPitch += (mouseNY * 0.16 - camPitch) * 0.06;

      // Deep pitch-black void background
      ctx.fillStyle = '#030305';
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const fov = Math.min(width, height) * 0.82;
      const cosY = Math.cos(camYaw);
      const sinY = Math.sin(camYaw);
      const cosX = Math.cos(camPitch);
      const sinX = Math.sin(camPitch);

      // Draw radiating starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= zStep * 1.15;
        if (s.z < 20) s.z += MAX_DEPTH;
        if (s.z > MAX_DEPTH) s.z -= MAX_DEPTH;

        const rx = s.x * cosY - s.z * sinY * 0.22;
        const ry = s.y * cosX - s.z * sinX * 0.18;
        const scale = fov / (s.z + 180);
        const sx = cx + rx * scale;
        const sy = cy + ry * scale;

        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
        const alpha = Math.max(0.06, Math.min(0.75, 1 - s.z / MAX_DEPTH));
        ctx.globalAlpha = alpha * 0.65;
        ctx.fillStyle = s.color;
        ctx.fillRect(sx, sy, s.size * scale * 1.5, s.size * scale * 1.5);
      }

      // Draw concentric 3D rounded-rectangle particle rings (back to front)
      rings.sort((a, b) => b.z - a.z);
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        ring.z -= zStep;
        if (ring.z < 40) ring.z += MAX_DEPTH;
        if (ring.z > MAX_DEPTH) ring.z -= MAX_DEPTH;

        const depthRatio = 1 - ring.z / MAX_DEPTH;
        if (depthRatio <= 0.02) continue;

        const rollAngle = ring.roll + Math.sin(time + r * 0.6) * 0.03 + camYaw * 0.14;
        const cosR = Math.cos(rollAngle);
        const sinR = Math.sin(rollAngle);

        ctx.fillStyle = ring.color;
        const pts = ring.points;

        for (let p = 0; p < pts.length; p++) {
          const pt = pts[p];
          const rotX = pt.x * cosR - pt.y * sinR;
          const rotY = pt.x * sinR + pt.y * cosR;
          const pz = ring.z + pt.jitterZ;
          if (pz < 25) continue;

          const px = rotX + camYaw * (pz * 0.35);
          const py = rotY + camPitch * (pz * 0.28);
          const scale = fov / (pz + 120);
          const sx = cx + px * scale;
          const sy = cy + py * scale;

          if (sx < -10 || sx > width + 10 || sy < -10 || sy > height + 10) continue;
          const dotSize = Math.max(0.9, pt.size * scale * 1.9);
          ctx.globalAlpha = Math.min(0.92, depthRatio * 1.05);
          ctx.beginPath();
          ctx.arc(sx, sy, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(renderTunnel);
    }

    requestAnimationFrame(renderTunnel);
  }

  /* --------------------------------------------------------------------------
     2. PINNED SCROLL PORTAL CHOREOGRAPHY (#portal)
     -------------------------------------------------------------------------- */
  const portalSection = document.getElementById('portal');
  const portalCopy = document.getElementById('portal-copy');
  const portalHeading = document.getElementById('portal-heading');
  const portalSub = document.getElementById('portal-sub');
  const portalDepth = document.getElementById('portal-depth-readout');

  const portalStages = [
    { heading: 'This way to the left side', sub: 'IBIZA · 2031 · PLAYFUL DEFIANCE' },
    { heading: 'Your wrong foot becomes the right fit', sub: 'INVERTED ASYMMETRICAL LACING' },
    { heading: 'Enter the 3D Chamber', sub: 'NEW BALANCE OFFBEAT · IBIZA 2031' }
  ];

  function updatePortalScroll() {
    if (!portalSection || !portalCopy) return;
    const rect = portalSection.getBoundingClientRect();
    const scrollable = Math.max(1, portalSection.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -rect.top / scrollable));

    if (portalDepth) {
      portalDepth.textContent = `DEPTH ${String(Math.round(progress * 100)).padStart(3, '0')}%`;
    }

    const stageIdx = progress < 0.36 ? 0 : progress < 0.72 ? 1 : 2;
    if (portalHeading && portalHeading.textContent !== portalStages[stageIdx].heading) {
      portalHeading.textContent = portalStages[stageIdx].heading;
      if (portalSub) portalSub.textContent = portalStages[stageIdx].sub;
    }

    if (!prefersReducedMotion) {
      const localScale = 0.94 + progress * 0.16;
      portalCopy.style.transform = `scale(${localScale.toFixed(3)})`;
    }
  }

  window.addEventListener('scroll', updatePortalScroll, { passive: true });
  updatePortalScroll();

  /* --------------------------------------------------------------------------
     3. HERO FLOATING VOLUMETRIC 3D SHOE (AUTOMATIC MOUSE TRACKING)
     -------------------------------------------------------------------------- */
  const heroShoe = document.getElementById('hero-volumetric-shoe');
  if (heroShoe && !prefersReducedMotion) {
    let hTargetX = 0;
    let hTargetY = 0;
    let hCurX = 0;
    let hCurY = 0;

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      hTargetY = nx * 28;
      hTargetX = -ny * 18;
    }, { passive: true });

    function tickHeroShoe() {
      hCurX += (hTargetX - hCurX) * 0.08;
      hCurY += (hTargetY - hCurY) * 0.08;
      heroShoe.style.transform = `rotateX(${hCurX.toFixed(2)}deg) rotateY(${hCurY.toFixed(2)}deg)`;
      requestAnimationFrame(tickHeroShoe);
    }
    requestAnimationFrame(tickHeroShoe);
  }

  /* --------------------------------------------------------------------------
     4. FLOATING 3D VOLUMETRIC SHOE CHAMBER + ORBITING PARTICLE HALO
     -------------------------------------------------------------------------- */
  const chamber = document.getElementById('chamber-3d');
  const chamberRig = document.getElementById('chamber-rig');
  const chamberShadow = document.getElementById('chamber-shadow');
  const haloCanvas = document.getElementById('halo-canvas');
  const angleModels = Array.from(document.querySelectorAll('.shoe-model-angle'));
  const anglePills = Array.from(document.querySelectorAll('.angle-pill'));
  const reset3dBtn = document.getElementById('reset-3d-btn');
  const hudCoords = document.getElementById('hud-coords');
  const hudAngleLabel = document.getElementById('hud-angle-label');

  const angleLabels = [
    '-45° · GOLD HEEL ARMOR 3/4',
    '0° · EXTERIOR PROFILE',
    '+45° · OVERHEAD ASYMMETRY'
  ];

  let currentAngle = 1; // Default centered Exterior Profile
  let targetRotX = 0;
  let targetRotY = 0;
  let curRotX = 0;
  let curRotY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  function setModelAngle(index) {
    const safeIdx = Math.max(0, Math.min(angleModels.length - 1, index));
    currentAngle = safeIdx;
    angleModels.forEach((m, i) => m.classList.toggle('is-active', i === safeIdx));
    anglePills.forEach((p, i) => {
      const active = i === safeIdx;
      p.classList.toggle('is-active', active);
      p.setAttribute('aria-selected', String(active));
    });
    if (hudAngleLabel) hudAngleLabel.textContent = angleLabels[safeIdx];
  }

  anglePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      setModelAngle(Number(pill.dataset.angle));
    });
  });

  if (reset3dBtn) {
    reset3dBtn.addEventListener('click', () => {
      targetRotX = 0;
      targetRotY = 0;
      setModelAngle(1);
    });
  }

  // Orbiting 3D Particle Halo inside the chamber
  let haloCtx = null;
  let haloW = 0;
  let haloH = 0;
  const haloDots = Array.from({ length: 120 }, (_, i) => ({
    angle: (i / 120) * Math.PI * 2,
    radius: 0.34 + (i % 3) * 0.06,
    yOff: (Math.random() - 0.5) * 40,
    speed: 0.003 + (i % 4) * 0.001,
    color: ['#d9e021', '#e6267c', '#38bdf8', '#d4af37', '#00d084'][i % 5]
  }));

  if (haloCanvas && chamber) {
    haloCtx = haloCanvas.getContext('2d');
    const resizeHalo = () => {
      const rect = chamber.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      haloW = rect.width;
      haloH = rect.height;
      haloCanvas.width = Math.floor(haloW * dpr);
      haloCanvas.height = Math.floor(haloH * dpr);
      haloCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeHalo();
    window.addEventListener('resize', resizeHalo, { passive: true });
  }

  function animateChamber() {
    curRotX += (targetRotX - curRotX) * 0.1;
    curRotY += (targetRotY - curRotY) * 0.1;

    if (chamberRig && !prefersReducedMotion) {
      chamberRig.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
    }

    if (chamberShadow && !prefersReducedMotion) {
      chamberShadow.style.transform = `translateX(${(-curRotY * 1.6).toFixed(1)}px) scale(${(1 - Math.abs(curRotX) * 0.008).toFixed(3)})`;
    }

    if (hudCoords) {
      const fx = (curRotX >= 0 ? '+' : '') + curRotX.toFixed(1);
      const fy = (curRotY >= 0 ? '+' : '') + curRotY.toFixed(1);
      hudCoords.textContent = `X: ${fx}° · Y: ${fy}°`;
    }

    // Draw orbiting 3D particle ring synced with mouse yaw/pitch
    if (haloCtx && haloW > 0) {
      haloCtx.clearRect(0, 0, haloW, haloH);
      const cx = haloW * 0.5;
      const cy = haloH * 0.52;
      const rx = haloW * 0.42;
      const ry = haloH * 0.16;

      for (let i = 0; i < haloDots.length; i++) {
        const d = haloDots[i];
        if (!prefersReducedMotion) d.angle += d.speed;
        const a = d.angle + curRotY * 0.025;
        const x = cx + Math.cos(a) * rx * (d.radius / 0.38);
        const y = cy + Math.sin(a) * ry + d.yOff + curRotX * 1.4;
        const depth = (Math.sin(a) + 1) * 0.5;
        haloCtx.globalAlpha = 0.18 + depth * 0.65;
        haloCtx.fillStyle = d.color;
        haloCtx.beginPath();
        haloCtx.arc(x, y, 1.1 + depth * 1.5, 0, Math.PI * 2);
        haloCtx.fill();
      }
      haloCtx.globalAlpha = 1;
    }

    requestAnimationFrame(animateChamber);
  }
  requestAnimationFrame(animateChamber);

  if (chamber) {
    chamber.addEventListener('pointermove', (e) => {
      const rect = chamber.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      if (e.pointerType === 'mouse') {
        targetRotY = (nx - 0.5) * 34;
        targetRotX = (0.5 - ny) * 22;
      } else if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        targetRotY = Math.max(-28, Math.min(28, dx * 0.16));
        targetRotX = Math.max(-18, Math.min(18, -dy * 0.14));
      }
    });

    chamber.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hotspot')) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    });

    const stopOrbit = () => {
      isDragging = false;
      targetRotX = 0;
      targetRotY = 0;
    };
    chamber.addEventListener('pointerup', stopOrbit);
    chamber.addEventListener('pointerleave', stopOrbit);
    chamber.addEventListener('pointercancel', stopOrbit);

    chamber.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setModelAngle(currentAngle + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setModelAngle(currentAngle - 1);
      }
    });
  }

  /* 3D Hotspots */
  const hotspotData = {
    lacing: {
      tag: '01 / LACING & FIT · HERO BENEFIT',
      title: 'Inverted Left-Lateral Quick-Clasp',
      desc: 'Diagonal lace routing sweeps naturally toward the left hand, terminating in a brushed gold-chrome locking clasp and crimson OFFBEAT webbing tab for effortless one-hand tensioning.'
    },
    upper: {
      tag: '02 / UPPER · POP ART × FUNK',
      title: 'Sun-Bleached Mesh & Pop-Art "N"',
      desc: 'Breathable Ibiza limestone ribbed technical mesh anchored by a high-contrast hot-magenta and black New Balance "N" logo, framed with acid-yellow and emerald-green overlays.'
    },
    heel: {
      tag: '03 / HEEL COUNTER · EPIC × IBIZA',
      title: 'Faceted Gold-Chrome Armor',
      desc: 'Sculpted geometric gold-chrome heel counter inspired by heroic armor and Balearic disco-ball reflections, topped with a crimson heel pull loop for fast slip-on entry.'
    },
    midsole: {
      tag: '04 / MIDSOLE & OUTSOLE · 2031 GRIP',
      title: 'FuelCell 2031 + Disco-Mirror Stabilizer',
      desc: 'High-stack sculpted performance foam with an acid-yellow midfoot propulsion wedge, faceted silver chrome heel insert, and cherry-red multi-surface coastal traction rubber.'
    }
  };

  const hotspotBtns = Array.from(document.querySelectorAll('.hotspot'));
  const readoutTag = document.getElementById('readout-tag');
  const readoutTitle = document.getElementById('readout-title');
  const readoutDesc = document.getElementById('readout-desc');

  hotspotBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const data = hotspotData[btn.dataset.hotspot];
      if (!data) return;
      hotspotBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (readoutTag) readoutTag.textContent = data.tag;
      if (readoutTitle) readoutTitle.textContent = data.title;
      if (readoutDesc) readoutDesc.textContent = data.desc;
    });
  });

  /* --------------------------------------------------------------------------
     5. MOBILE MENU, SCROLL REVEALS, COMPARE TABS, FILM REEL & RESERVE MODAL
     -------------------------------------------------------------------------- */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (menuToggle && mobileDrawer) {
    const setDrawer = (open) => {
      menuToggle.setAttribute('aria-expanded', String(open));
      mobileDrawer.hidden = !open;
    };
    menuToggle.addEventListener('click', () => setDrawer(menuToggle.getAttribute('aria-expanded') !== 'true'));
    mobileDrawer.querySelectorAll('[data-close-menu]').forEach((el) => el.addEventListener('click', () => setDrawer(false)));
  }

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  const compareTabs = Array.from(document.querySelectorAll('.compare-tab'));
  const comparePanel = document.getElementById('compare-panel');
  const compareCopy = {
    offbeat: {
      metric: '1.4 sec',
      label: 'Single-hand lock time',
      text: 'Lateral quick-clasp aligns directly with the left hand\'s natural pull arc—effortless before sunrise sprints or after-hours walks.'
    },
    standard: {
      metric: '12+ sec',
      label: 'Awkward cross-hand tie',
      text: 'Conventional centered lacing ignores left-hand pull mechanics, forcing twisted knots and uneven instep pressure on every run.'
    }
  };
  compareTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const c = compareCopy[tab.dataset.compare];
      if (!c || !comparePanel) return;
      compareTabs.forEach((t) => {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
      });
      comparePanel.innerHTML = `<div class="compare-metric"><strong>${c.metric}</strong><span>${c.label}</span></div><p>${c.text}</p>`;
    });
  });

  // Cinema Reel
  const cinemaPlayer = document.getElementById('cinema-player');
  const cinemaSlides = Array.from(document.querySelectorAll('.cinema-slide'));
  const chapterBtns = Array.from(document.querySelectorAll('.chapter-btn'));
  const cinemaToggle = document.getElementById('cinema-toggle');
  const cinemaProgress = document.getElementById('cinema-progress-fill');
  const cinemaTimecode = document.getElementById('cinema-timecode');

  if (cinemaPlayer && cinemaSlides.length) {
    const SLIDE_MS = 3000;
    const TOTAL_MS = SLIDE_MS * cinemaSlides.length;
    let playing = !prefersReducedMotion;
    let elapsed = 0;
    let last = performance.now();

    const syncCinema = () => {
      const idx = Math.floor(elapsed / SLIDE_MS) % cinemaSlides.length;
      cinemaSlides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      chapterBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
      if (cinemaProgress) cinemaProgress.style.width = `${(elapsed / TOTAL_MS) * 100}%`;
      if (cinemaTimecode) {
        cinemaTimecode.textContent = `00:${String(Math.floor(elapsed / 1000) + 1).padStart(2, '0')} / 00:${String(TOTAL_MS / 1000).padStart(2, '0')}`;
      }
    };

    const tick = (now) => {
      const dt = now - last;
      last = now;
      if (playing) {
        elapsed = (elapsed + dt) % TOTAL_MS;
        syncCinema();
      }
      requestAnimationFrame(tick);
    };

    if (cinemaToggle) {
      cinemaToggle.textContent = playing ? 'Pause Reel' : 'Play Reel';
      cinemaToggle.addEventListener('click', () => {
        playing = !playing;
        cinemaPlayer.classList.toggle('is-paused', !playing);
        cinemaToggle.textContent = playing ? 'Pause Reel' : 'Play Reel';
      });
    }
    chapterBtns.forEach((b) => b.addEventListener('click', () => {
      elapsed = Number(b.dataset.gotoSlide) * SLIDE_MS;
      syncCinema();
    }));
    syncCinema();
    requestAnimationFrame(tick);
  }

  // Size Selector & Reserve Dialog
  const sizeBtns = Array.from(document.querySelectorAll('.size-btn'));
  const modalSizeDisplay = document.getElementById('modal-size-display');
  const reserveDialog = document.getElementById('reserve-dialog');
  const dialogClose = document.getElementById('dialog-close');
  const reserveForm = document.getElementById('reserve-form');
  const dialogSuccess = document.getElementById('dialog-success');
  const successMessage = document.getElementById('success-message');
  const successDoneBtn = document.getElementById('success-done-btn');
  let selectedSize = '42';

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSize = btn.dataset.size;
      sizeBtns.forEach((b) => b.classList.toggle('is-selected', b === btn));
      if (modalSizeDisplay) modalSizeDisplay.textContent = selectedSize;
    });
  });

  document.querySelectorAll('[data-open-reserve]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!reserveDialog) return;
      if (modalSizeDisplay) modalSizeDisplay.textContent = selectedSize;
      if (reserveForm) reserveForm.hidden = false;
      if (dialogSuccess) dialogSuccess.hidden = true;
      reserveDialog.showModal();
    });
  });

  if (dialogClose && reserveDialog) dialogClose.addEventListener('click', () => reserveDialog.close());
  if (successDoneBtn && reserveDialog) successDoneBtn.addEventListener('click', () => reserveDialog.close());

  if (reserveDialog) {
    reserveDialog.addEventListener('click', (e) => {
      const r = reserveDialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        reserveDialog.close();
      }
    });
  }

  if (reserveForm) {
    reserveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(reserveForm);
      const hand = fd.get('handedness');
      const email = fd.get('email');
      if (successMessage) {
        successMessage.textContent = hand === 'left'
          ? `EU ${selectedSize} locked for ${email}. Finally, a running shoe that doesn't ask you to adapt.`
          : `EU ${selectedSize} locked for ${email}. Respect to a right-handed rebel joining the left side.`;
      }
      reserveForm.hidden = true;
      if (dialogSuccess) dialogSuccess.hidden = false;
    });
  }
})();
