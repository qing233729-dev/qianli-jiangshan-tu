// Interactive handscroll viewer: pan/zoom, 5-stage pigment breakdown, guided chapters,
// auto-unroll stroll, museum lighting presets & full-res PNG export
(function (global) {
  'use strict';

  const LIGHTING_PRESETS = [
    { id: 'museum', label: '博物暖光', filter: 'none', vignette: 0.26 },
    { id: 'antique', label: '宣和古韵', filter: 'sepia(0.16) contrast(1.03) brightness(0.95)', vignette: 0.34 },
    { id: 'vivid', label: '青绿焕彩', filter: 'saturate(1.22) contrast(1.06) brightness(1.03)', vignette: 0.2 },
  ];

  const STAGES = [
    { id: 1, name: '一 · 素绢墨稿', note: '第一遍 · 素绢墨稿 — 淡墨勾勒峰峦矾头与披麻斧劈皴法', targets: { ink: 1, ochre: 0, green: 0, blue: 0, detail: 0, mist: 0 } },
    { id: 2, name: '二 · 赭石打底', note: '第二遍 · 赭石打底 — 暖赭铺染山脚沙汀与向阳峭壁亮面', targets: { ink: 1, ochre: 1, green: 0, blue: 0, detail: 0, mist: 0.25 } },
    { id: 3, name: '三 · 石绿赋彩', note: '第三遍 · 石绿赋彩 — 三绿二绿层叠罩染山腰苍翠丘壑', targets: { ink: 1, ochre: 1, green: 1, blue: 0, detail: 0, mist: 0.55 } },
    { id: 4, name: '四 · 石青点染', note: '第四遍 · 石青点染 — 头青二青重染峰巅，缀以山巅远树与苔点', targets: { ink: 1, ochre: 1, green: 1, blue: 1, detail: 0, mist: 0.85 } },
    { id: 5, name: '五 · 全卷成画', note: '第五遍 · 全卷成画 — 补入工笔界画长桥水榭、古塔渔罾、烟岚题识与印章', targets: { ink: 1, ochre: 1, green: 1, blue: 1, detail: 1, mist: 1 } },
  ];

  async function init() {
    const { SCROLL_W, SCROLL_H, CHAPTERS, buildScrollLayers, renderLivingOverlay } = global.QLJS.scene;
    const { clamp } = global.QLJS.prng;

    const params = new URLSearchParams(window.location.search);
    const seed = parseInt(params.get('seed') || '1113', 10) || 1113; // 1113 CE — Zhenghe 3rd year!
    const initUiHidden = params.get('ui') === '0';
    const initStage = clamp(parseInt(params.get('stage') || '5', 10) || 5, 1, 5);
    const initChapter = params.get('chapter') || 'long-bridge';
    const initLiving = params.get('living') !== '0';

    if (initUiHidden) document.body.classList.add('ui-hidden');

    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    const minimap = document.getElementById('minimap');
    const miniCtx = minimap.getContext('2d');
    const miniWrap = document.getElementById('minimap-wrap');
    const miniViewport = document.getElementById('minimap-viewport');
    const loader = document.getElementById('loader');
    const loaderFill = document.getElementById('loader-fill');
    const loaderSub = document.getElementById('loader-sub');
    const captionEl = document.getElementById('caption-card');
    const zoomLabel = document.getElementById('zoom-indicator');

    // Build all layered painting canvases
    const scroll = await buildScrollLayers(seed, (pct, msg) => {
      loaderFill.style.width = `${pct}%`;
      loaderSub.textContent = msg;
    });

    // Camera state (center scroll coordinate + zoom scale relative to height-fit)
    const cam = {
      x: 2225,
      y: SCROLL_H * 0.52,
      zoom: 1.05,
      tx: 2225,
      ty: SCROLL_H * 0.52,
      tzoom: 1.05,
    };

    let currentStage = initStage;
    const layerAlpha = { ...STAGES[currentStage - 1].targets };
    let livingEnabled = initLiving;
    let autoUnroll = false;
    let demoTimer = null;
    let loupeEnabled = false;
    let pointerX = -999;
    let pointerY = -999;
    let pointerInCanvas = false;
    let lightIdx = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    function getBaseScale() {
      // Scale that makes full height fit comfortably inside viewport with subtle silk margin
      return (viewH * 0.92) / SCROLL_H;
    }

    function getMinZoom() {
      // Allow zooming out far enough to see the entire 4400px panoramic scroll at once!
      return Math.min(1, (viewW * 0.95) / (SCROLL_W * getBaseScale()));
    }

    function clampCameraTargets() {
      const minZ = getMinZoom();
      cam.tzoom = clamp(cam.tzoom, minZ, 3.6);
      const scale = getBaseScale() * cam.tzoom;
      const halfVisW = viewW / (2 * scale);
      const halfVisH = viewH / (2 * scale);

      if (halfVisW * 2 >= SCROLL_W) {
        cam.tx = SCROLL_W * 0.5;
      } else {
        cam.tx = clamp(cam.tx, halfVisW - 40, SCROLL_W - halfVisW + 40);
      }

      if (halfVisH * 2 >= SCROLL_H) {
        cam.ty = SCROLL_H * 0.5;
      } else {
        cam.ty = clamp(cam.ty, halfVisH - 30, SCROLL_H - halfVisH + 30);
      }
    }

    function resize() {
      const overview = cam.tzoom === getMinZoom();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      minimap.width = Math.max(320, Math.floor(miniWrap.clientWidth * dpr));
      minimap.height = Math.max(24, Math.floor(miniWrap.clientHeight * dpr));
      drawMinimapBase();
      if (overview) cam.tzoom = getMinZoom();
      clampCameraTargets();
    }

    function drawMinimapBase() {
      const mw = minimap.width;
      const mh = minimap.height;
      miniCtx.clearRect(0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.silk, 0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.ochre, 0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.green, 0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.blue, 0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.ink, 0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.detail, 0, 0, mw, mh);
      miniCtx.drawImage(scroll.canvases.mist, 0, 0, mw, mh);
    }

    function setChapter(id, instant = false) {
      if (id === 'overview') {
        cam.tx = SCROLL_W * 0.5;
        cam.ty = SCROLL_H * 0.5;
        cam.tzoom = getMinZoom();
        clampCameraTargets();
        if (instant) {
          cam.x = cam.tx;
          cam.y = cam.ty;
          cam.zoom = cam.tzoom;
        }
        captionEl.textContent = '《千里江山图》选段全景 · 卷首渔村沙汀 → 主峰飞瀑 → 长桥十字水亭 → 叠嶂飞阁 → 烟波远岫';
        document.querySelectorAll('.chapter-chip').forEach((b) => b.classList.toggle('active', b.dataset.chapter === 'overview'));
        return;
      }
      const ch = CHAPTERS.find((c) => c.id === id) || CHAPTERS[2];
      cam.tx = ch.focusX;
      cam.ty = ch.focusY;
      cam.tzoom = ch.zoom;
      clampCameraTargets();
      if (instant) {
        cam.x = cam.tx;
        cam.y = cam.ty;
        cam.zoom = cam.tzoom;
      }
      captionEl.textContent = `${ch.name} — ${ch.caption}`;
      document.querySelectorAll('.chapter-chip').forEach((b) => b.classList.toggle('active', b.dataset.chapter === ch.id));
    }

    function setStage(stageNum) {
      currentStage = clamp(parseInt(stageNum, 10) || 5, 1, 5);
      document.querySelectorAll('.stage-chip').forEach((b) => {
        b.classList.toggle('active', parseInt(b.dataset.stage, 10) === currentStage);
      });
    }

    // Build dynamic chapter & stage buttons
    const chapterGroup = document.getElementById('chapter-group');
    const overviewBtn = document.createElement('button');
    overviewBtn.className = 'chip chapter-chip';
    overviewBtn.dataset.chapter = 'overview';
    overviewBtn.textContent = '全卷一览';
    overviewBtn.addEventListener('click', () => {
      autoUnroll = false;
      updateActionButtons();
      setChapter('overview');
    });
    chapterGroup.appendChild(overviewBtn);

    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i];
      const btn = document.createElement('button');
      btn.className = 'chip chapter-chip';
      btn.dataset.chapter = ch.id;
      btn.textContent = ch.name;
      btn.addEventListener('click', () => {
        autoUnroll = false;
        updateActionButtons();
        setChapter(ch.id);
      });
      chapterGroup.appendChild(btn);
    }

    const stageGroup = document.getElementById('stage-group');
    for (let i = 0; i < STAGES.length; i++) {
      const st = STAGES[i];
      const btn = document.createElement('button');
      btn.className = 'chip stage-chip';
      btn.dataset.stage = String(st.id);
      btn.textContent = st.name;
      btn.addEventListener('click', () => {
        stopStageDemo();
        setStage(st.id);
        captionEl.textContent = st.note;
        updateActionButtons();
      });
      stageGroup.appendChild(btn);
    }

    // Top-right action buttons
    const btnAuto = document.getElementById('btn-auto');
    const btnDemo = document.getElementById('btn-demo');
    const btnLoupe = document.getElementById('btn-loupe');
    const btnLiving = document.getElementById('btn-living');
    const btnLight = document.getElementById('btn-light');
    const btnExport = document.getElementById('btn-export');
    const btnHideUi = document.getElementById('btn-hide-ui');
    const btnShowUi = document.getElementById('show-ui-btn');

    function stopStageDemo() {
      if (demoTimer !== null) {
        clearInterval(demoTimer);
        demoTimer = null;
      }
    }

    function updateActionButtons() {
      btnAuto.classList.toggle('active', autoUnroll);
      btnAuto.textContent = autoUnroll ? '暂停展卷' : '自动展卷';
      btnDemo.classList.toggle('active', demoTimer !== null);
      btnDemo.textContent = demoTimer !== null ? '停止演示' : '设色演示';
      btnLoupe.classList.toggle('active', loupeEnabled);
      btnLiving.classList.toggle('active', livingEnabled);
      btnLiving.textContent = livingEnabled ? '入画微动' : '静观古画';
      btnLight.textContent = LIGHTING_PRESETS[lightIdx].label;
    }

    function detailZoom() {
      return Math.min(3.6, Math.max(1.05, 1.4 * viewW / (SCROLL_W * getBaseScale())));
    }
    btnAuto.addEventListener('click', () => {
      autoUnroll = !autoUnroll;
      const half = viewW / (2 * getBaseScale() * cam.tzoom);
      if (autoUnroll && (half*2 >= SCROLL_W || cam.tx <= half-29)) {
        cam.tzoom = detailZoom();
        cam.tx = SCROLL_W;
        cam.ty = SCROLL_H * 0.54;
        clampCameraTargets();
      }
      updateActionButtons();
    });

    btnDemo.addEventListener('click', () => {
      if (demoTimer !== null) {
        stopStageDemo();
        updateActionButtons();
        return;
      }
      setStage(1);
      captionEl.textContent = STAGES[0].note;
      demoTimer = setInterval(() => {
        if (currentStage >= 5) {
          stopStageDemo();
          updateActionButtons();
          return;
        }
        setStage(currentStage + 1);
        captionEl.textContent = STAGES[currentStage - 1].note;
      }, 2800);
      updateActionButtons();
    });

    btnLoupe.addEventListener('click', () => {
      loupeEnabled = !loupeEnabled;
      updateActionButtons();
    });

    btnLiving.addEventListener('click', () => {
      livingEnabled = !livingEnabled;
      updateActionButtons();
    });

    btnLight.addEventListener('click', () => {
      lightIdx = (lightIdx + 1) % LIGHTING_PRESETS.length;
      updateActionButtons();
    });

    btnHideUi.addEventListener('click', () => document.body.classList.add('ui-hidden'));
    btnShowUi.addEventListener('click', () => document.body.classList.remove('ui-hidden'));

    btnExport.addEventListener('click', () => {
      const out = document.createElement('canvas');
      out.width = SCROLL_W;
      out.height = SCROLL_H;
      const octx = out.getContext('2d');
      const tgt = STAGES[currentStage - 1].targets;
      octx.drawImage(scroll.canvases.silk, 0, 0);
      if (tgt.ochre > 0) octx.drawImage(scroll.canvases.ochre, 0, 0);
      if (tgt.green > 0) octx.drawImage(scroll.canvases.green, 0, 0);
      if (tgt.blue > 0) octx.drawImage(scroll.canvases.blue, 0, 0);
      if (tgt.ink > 0) octx.drawImage(scroll.canvases.ink, 0, 0);
      if (tgt.detail > 0) octx.drawImage(scroll.canvases.detail, 0, 0);
      if (tgt.mist > 0) {
        octx.globalAlpha = tgt.mist;
        octx.drawImage(scroll.canvases.mist, 0, 0);
        octx.globalAlpha = 1;
      }
      const a = document.createElement('a');
      a.download = `千里江山图-第${currentStage}遍.png`;
      a.href = out.toDataURL('image/png');
      a.click();
    });

    // Drag or pinch around the point under the fingers. Keep the surviving
    // pointer as the next drag origin when a two-finger gesture ends.
    const touches = new Map();
    let dragging = false;
    function gesture() {
      const [a,b] = touches.values();
      if (!b) return { x:a.x, y:a.y, span:0 };
      return { x:(a.x+b.x)/2, y:(a.y+b.y)/2, span:Math.hypot(a.x-b.x,a.y-b.y) };
    }
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || touches.size >= 2) return;
      autoUnroll = false;
      updateActionButtons();
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      dragging = true;
      canvas.classList.add('dragging');
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerInCanvas = true;
      if (!touches.has(e.pointerId)) return;
      const old = gesture();
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const next = gesture();
      const before = getBaseScale() * cam.tzoom;
      if (old.span >= 2 && next.span >= 2) {
        cam.tzoom = clamp(cam.tzoom * next.span / old.span, getMinZoom(), 3.6);
      }
      const after = getBaseScale() * cam.tzoom;
      cam.tx += (old.x-viewW/2)/before - (next.x-viewW/2)/after;
      cam.ty += (old.y-viewH/2)/before - (next.y-viewH/2)/after;
      clampCameraTargets();
    });
    canvas.addEventListener('pointerleave', () => { pointerInCanvas = false; });
    function endDrag(e) {
      if (e.type === 'blur') {
        touches.clear();
        miniDragging = false;
        pointerInCanvas = false;
      } else touches.delete(e.pointerId);
      dragging = touches.size > 0;
      canvas.classList.toggle('dragging', dragging);
    }
    for (const event of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(event, endDrag);
    }
    window.addEventListener('blur', endDrag);

    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        autoUnroll = false;
        updateActionButtons();
        const factor = Math.exp(-e.deltaY * 0.0011);
        const oldScale = getBaseScale() * cam.tzoom;
        const mouseScrollX = cam.tx + (e.clientX - viewW * 0.5) / oldScale;
        const mouseScrollY = cam.ty + (e.clientY - viewH * 0.5) / oldScale;

        cam.tzoom = clamp(cam.tzoom * factor, getMinZoom(), 3.6);
        const newScale = getBaseScale() * cam.tzoom;
        cam.tx = mouseScrollX - (e.clientX - viewW * 0.5) / newScale;
        cam.ty = mouseScrollY - (e.clientY - viewH * 0.5) / newScale;
        clampCameraTargets();
      },
      { passive: false }
    );

    canvas.addEventListener('dblclick', () => {
      if (cam.tzoom > 1.35) {
        setChapter('overview');
      } else {
        cam.tzoom = 2.0;
        clampCameraTargets();
      }
    });

    // Minimap click / scrub navigation
    let miniDragging = false;
    function jumpFromMinimap(clientX) {
      const rect = miniWrap.getBoundingClientRect();
      const u = clamp((clientX - rect.left) / rect.width, 0, 1);
      if (viewW >= SCROLL_W * cam.tzoom * getBaseScale()) cam.tzoom = detailZoom();
      cam.tx = u * SCROLL_W;
      clampCameraTargets();
    }
    miniWrap.addEventListener('pointerdown', (e) => {
      miniDragging = true;
      autoUnroll = false;
      updateActionButtons();
      jumpFromMinimap(e.clientX);
      miniWrap.setPointerCapture(e.pointerId);
    });
    miniWrap.addEventListener('pointermove', (e) => {
      if (miniDragging) jumpFromMinimap(e.clientX);
    });
    miniWrap.addEventListener('pointerup', () => (miniDragging = false));
    miniWrap.addEventListener('pointercancel', () => (miniDragging = false));
    miniWrap.addEventListener('lostpointercapture', () => (miniDragging = false));

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
      if (e.repeat && !e.key.startsWith('Arrow')) {
        if (e.key === ' ') e.preventDefault();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        autoUnroll = false;
        updateActionButtons();
      }
      if (e.key === 'h' || e.key === 'H') {
        document.body.classList.toggle('ui-hidden');
      } else if (e.key === ' ') {
        e.preventDefault();
        btnAuto.click();
      } else if (e.key === 'ArrowLeft') {
        cam.tx -= 220 / cam.zoom;
        clampCameraTargets();
      } else if (e.key === 'ArrowRight') {
        cam.tx += 220 / cam.zoom;
        clampCameraTargets();
      } else if (e.key === 'm' || e.key === 'M') {
        loupeEnabled = !loupeEnabled;
        updateActionButtons();
      } else if (/^[1-5]$/.test(e.key)) {
        stopStageDemo();
        setStage(parseInt(e.key, 10));
        captionEl.textContent = STAGES[currentStage - 1].note;
        updateActionButtons();
      }
    });

    window.addEventListener('resize', resize);
    resize();
    setStage(initStage);
    setChapter(initChapter, true);
    updateActionButtons();

    // Expose hook for automated visual inspection & high-res export verification
    global.__QLJS_VIEWER__ = {
      getStats: () => ({ ...cam, autoUnroll, currentStage, dragging, livingEnabled, loupeEnabled }),
      setChapter,
      setStage,
      setCamera(x, y, zoom) {
        cam.tx = cam.x = x;
        cam.ty = cam.y = y;
        cam.tzoom = cam.zoom = zoom;
        clampCameraTargets();
        cam.x = cam.tx;
        cam.y = cam.ty;
        cam.zoom = cam.tzoom;
      },
      setLiving(v) {
        livingEnabled = !!v;
        updateActionButtons();
      },
      setUiHidden(v, clean = false) {
        document.body.classList.toggle('ui-hidden', !!v);
        document.body.classList.toggle('ui-clean', !!clean);
      },
      exportFullDataURL() {
        const out = document.createElement('canvas');
        out.width = SCROLL_W;
        out.height = SCROLL_H;
        const octx = out.getContext('2d');
        octx.drawImage(scroll.canvases.silk, 0, 0);
        octx.drawImage(scroll.canvases.ochre, 0, 0);
        octx.drawImage(scroll.canvases.green, 0, 0);
        octx.drawImage(scroll.canvases.blue, 0, 0);
        octx.drawImage(scroll.canvases.ink, 0, 0);
        octx.drawImage(scroll.canvases.detail, 0, 0);
        octx.drawImage(scroll.canvases.mist, 0, 0);
        return out.toDataURL('image/png');
      },
      ready: true,
    };

    // Reveal the finished handscroll
    loader.classList.add('hidden');

    // Main 60fps render loop
    let lastTime = performance.now();
    const startTime = lastTime;

    function frame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = (now - startTime) / 1000;

      // Auto-unroll right-to-left traditional viewing motion
      if (autoUnroll) {
        cam.tx -= 38 * dt;
        const scale = getBaseScale() * cam.tzoom;
        const minX = viewW / (2 * scale) - 30;
        if (cam.tx <= minX) {
          cam.tx = minX;
          autoUnroll = false;
          updateActionButtons();
        }
        clampCameraTargets();
      }

      // Smooth damped camera & pigment stage transitions
      const ease = 1 - Math.exp(-8.5 * dt);
      cam.x += (cam.tx - cam.x) * ease;
      cam.y += (cam.ty - cam.y) * ease;
      cam.zoom += (cam.tzoom - cam.zoom) * ease;

      const targets = STAGES[currentStage - 1].targets;
      const layerEase = 1 - Math.exp(-6.5 * dt);
      for (const k of ['ink', 'ochre', 'green', 'blue', 'detail', 'mist']) {
        layerAlpha[k] += (targets[k] - layerAlpha[k]) * layerEase;
      }

      const scale = getBaseScale() * cam.zoom;
      const light = LIGHTING_PRESETS[lightIdx];

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);

      // Subtle antique gallery backdrop
      ctx.fillStyle = '#181511';
      ctx.fillRect(0, 0, viewW, viewH);

      // Transform into scroll space
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(scale, scale);
      ctx.translate(-cam.x, -cam.y);

      // Silk brocade mounting border around the 4400x1280 painting (装裱绫边与玉池)
      ctx.fillStyle = '#3b3326';
      ctx.fillRect(-34, -26, SCROLL_W + 68, SCROLL_H + 52);
      ctx.strokeStyle = '#9f875c';
      ctx.lineWidth = 3;
      ctx.strokeRect(-10, -10, SCROLL_W + 20, SCROLL_H + 20);

      // Apply museum lighting filter only to the painting itself
      if (light.filter !== 'none') ctx.filter = light.filter;

      // Composite the 5 historical mineral layers cleanly on top of aged silk!
      ctx.drawImage(scroll.canvases.silk, 0, 0);

      if (layerAlpha.ochre > 0.005) {
        ctx.globalAlpha = layerAlpha.ochre;
        ctx.drawImage(scroll.canvases.ochre, 0, 0);
      }
      if (layerAlpha.green > 0.005) {
        ctx.globalAlpha = layerAlpha.green;
        ctx.drawImage(scroll.canvases.green, 0, 0);
      }
      if (layerAlpha.blue > 0.005) {
        ctx.globalAlpha = layerAlpha.blue;
        ctx.drawImage(scroll.canvases.blue, 0, 0);
      }
      if (layerAlpha.ink > 0.005) {
        ctx.globalAlpha = layerAlpha.ink;
        ctx.drawImage(scroll.canvases.ink, 0, 0);
      }
      if (layerAlpha.detail > 0.005) {
        ctx.globalAlpha = layerAlpha.detail;
        ctx.drawImage(scroll.canvases.detail, 0, 0);
      }
      if (layerAlpha.mist > 0.005) {
        ctx.globalAlpha = layerAlpha.mist;
        ctx.drawImage(scroll.canvases.mist, 0, 0);
      }
      ctx.globalAlpha = 1;

      // Living animated overlay (only visible when painting is in full/detail stage)
      if (livingEnabled && layerAlpha.detail > 0.15) {
        ctx.globalAlpha = layerAlpha.detail;
        renderLivingOverlay(ctx, scroll.livingState, tSec);
        ctx.globalAlpha = 1;
      }

      ctx.filter = 'none';
      ctx.restore();

      // Subtle museum showcase gallery lighting vignette
      const vig = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.48,
        Math.min(viewW, viewH) * 0.35,
        viewW * 0.5,
        viewH * 0.5,
        Math.max(viewW, viewH) * 0.78
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(10,8,6,${light.vignette})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);

      // Optional circular Museum Glass Magnifier Loupe (2.4x inspection lens)
      if (loupeEnabled && pointerInCanvas && !dragging) {
        const loupeR = 112;
        const mag = 2.4;
        const sx = cam.x + (pointerX - viewW * 0.5) / scale;
        const sy = cam.y + (pointerY - viewH * 0.5) / scale;
        const lScale = scale * mag;

        ctx.save();
        ctx.beginPath();
        ctx.arc(pointerX, pointerY, loupeR, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = '#181511';
        ctx.fillRect(pointerX - loupeR, pointerY - loupeR, loupeR * 2, loupeR * 2);

        ctx.translate(pointerX, pointerY);
        ctx.scale(lScale, lScale);
        ctx.translate(-sx, -sy);

        if (light.filter !== 'none') ctx.filter = light.filter;
        ctx.drawImage(scroll.canvases.silk, 0, 0);
        if (layerAlpha.ochre > 0.005) { ctx.globalAlpha = layerAlpha.ochre; ctx.drawImage(scroll.canvases.ochre, 0, 0); }
        if (layerAlpha.green > 0.005) { ctx.globalAlpha = layerAlpha.green; ctx.drawImage(scroll.canvases.green, 0, 0); }
        if (layerAlpha.blue > 0.005) { ctx.globalAlpha = layerAlpha.blue; ctx.drawImage(scroll.canvases.blue, 0, 0); }
        if (layerAlpha.ink > 0.005) { ctx.globalAlpha = layerAlpha.ink; ctx.drawImage(scroll.canvases.ink, 0, 0); }
        if (layerAlpha.detail > 0.005) { ctx.globalAlpha = layerAlpha.detail; ctx.drawImage(scroll.canvases.detail, 0, 0); }
        if (layerAlpha.mist > 0.005) { ctx.globalAlpha = layerAlpha.mist; ctx.drawImage(scroll.canvases.mist, 0, 0); }
        ctx.globalAlpha = 1;
        if (livingEnabled && layerAlpha.detail > 0.15) {
          ctx.globalAlpha = layerAlpha.detail;
          renderLivingOverlay(ctx, scroll.livingState, tSec);
          ctx.globalAlpha = 1;
        }
        ctx.filter = 'none';
        ctx.restore();

        // Warm gold museum glass rim & subtle inner shadow
        ctx.save();
        ctx.strokeStyle = 'rgba(238, 218, 176, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(pointerX, pointerY, loupeR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // Update minimap viewport bracket & zoom display
      const visW = viewW / scale;
      const leftFrac = clamp((cam.x - visW * 0.5) / SCROLL_W, 0, 1);
      const widthFrac = clamp(visW / SCROLL_W, 0.03, 1);
      miniViewport.style.left = `${leftFrac * 100}%`;
      miniViewport.style.width = `${Math.min(100 - leftFrac * 100, widthFrac * 100)}%`;
      zoomLabel.textContent = `${Math.round(cam.zoom * 100)}%`;

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', init);
})(window);
