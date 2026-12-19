// Real-Time 3D Interactive Tour Engine for 《千里江山图》 (Pure WebGL2, Zero Dependencies)
(function (global) {
  'use strict';

  const { clamp, lerp, v3, m4, sampleSpline, hexRGB } = global.QLJS3D.math;
  const { BRIDGE, getBridgeDeckY, isOnBridge, getTerrainHeight, buildTerrainMesh, buildHorizonRing, buildShoreHeightTexture, buildWaterMesh } = global.QLJS3D.terrain;
  const { createProgram, drawMesh } = global.QLJS3D.gl;
  const shaders = global.QLJS3D.shaders;
  const { buildAllArchitecture } = global.QLJS3D.arch3d;
  const { buildFloraAndRocks, buildWaterfallMesh, buildMistRibbons, buildBirdMesh } = global.QLJS3D.nature3d;
  const { createSoundscape } = global.QLJS3D.audio;

  // 4 Authentic Lighting / Time-of-Day Moods
  const MOODS = [
    {
      id: 'classic',
      name: '青绿正午',
      skyTop: hexRGB('#b89b66'),
      skyMid: hexRGB('#cfb580'),
      skyHorizon: hexRGB('#e6dab8'),
      silkBase: hexRGB('#ccb17c'),
      mistColor: hexRGB('#e4d7b6'),
      sunColor: hexRGB('#fff0c8'),
      sunDir: [-0.48, 0.56, 0.67],
      lightTint: [1.06, 1.01, 0.92],
      shadowTint: [0.76, 0.80, 0.82],
      mistDensity: 0.92,
      nightMode: 0.0,
    },
    {
      id: 'dawn',
      name: '晨岚微熹',
      skyTop: hexRGB('#8ca0a6'),
      skyMid: hexRGB('#c8ccc0'),
      skyHorizon: hexRGB('#eee3cb'),
      silkBase: hexRGB('#d4ccb4'),
      mistColor: hexRGB('#ece4d2'),
      sunColor: hexRGB('#ffdfa8'),
      sunDir: [0.72, 0.28, -0.62],
      lightTint: [1.08, 0.98, 0.88],
      shadowTint: [0.70, 0.78, 0.86],
      mistDensity: 1.18,
      nightMode: 0.0,
    },
    {
      id: 'dusk',
      name: '暮霭金辉',
      skyTop: hexRGB('#6c645e'),
      skyMid: hexRGB('#b8895e'),
      skyHorizon: hexRGB('#e6b67d'),
      silkBase: hexRGB('#c49c68'),
      mistColor: hexRGB('#dfb484'),
      sunColor: hexRGB('#ffd084'),
      sunDir: [-0.82, 0.22, -0.45],
      lightTint: [1.22, 0.92, 0.66],
      shadowTint: [0.58, 0.56, 0.68],
      mistDensity: 0.98,
      nightMode: 0.34,
    },
    {
      id: 'moon',
      name: '月夜寒江',
      skyTop: hexRGB('#101d2e'),
      skyMid: hexRGB('#1c334a'),
      skyHorizon: hexRGB('#3a556e'),
      silkBase: hexRGB('#54697a'),
      mistColor: hexRGB('#395066'),
      sunColor: hexRGB('#cfe2f6'),
      sunDir: [0.35, 0.48, -0.78],
      lightTint: [0.82, 0.94, 1.12],
      shadowTint: [0.42, 0.52, 0.68],
      mistDensity: 0.86,
      nightMode: 0.92,
    },
  ];

  const STAGES = [
    { id: 1, name: '一 · 素绢墨稿', note: '第一遍 · 素绢墨稿 — 古绢之上仅留峰峦轮廓与披麻皴法，可自由旋转细观墨韵骨架。' },
    { id: 2, name: '二 · 赭石打底', note: '第二遍 · 赭石打底 — 暖赭铺陈坡脚沙汀与向阳峭壁亮面，江山初具骨肉温润。' },
    { id: 3, name: '三 · 石绿赋彩', note: '第三遍 · 石绿赋彩 — 三绿二绿层叠罩染山腰丘壑，烟岚雾气渐次浮生。' },
    { id: 4, name: '四 · 石青点染', note: '第四遍 · 石青点染 — 头青二青重染峰巅，攒三聚五苔点缀于苍翠山脊。' },
    { id: 5, name: '五 · 全卷成画', note: '五遍设色齐备 — 长桥水亭、五层古塔、飞瀑渔罾、扁舟归雁尽数入画！' },
  ];

  // Curated 3D scenic viewpoints (right-to-left traditional Song handscroll sequence)
  const VISTAS = [
    {
      id: 'overview',
      name: '全览',
      pos: [0, 34, 134],
      target: [2, 24, -24],
      caption: '全卷俯瞰 — 东望渔村沙汀，中横长桥水亭，北倚叠嶂远岫，主峰飞瀑雄峙云端。',
    },
    {
      id: 'opening',
      name: '一·渔村沙汀',
      pos: [154, 18, 56],
      target: [144, 7, 11],
      caption: '卷首平坡缓起，赭石沙汀探入澄江，竹篱茅舍、木栈码头与经典竹架渔罾相映成趣。',
    },
    {
      id: 'main-peak',
      name: '二·主峰飞瀑',
      pos: [64, 30, 74],
      target: [79, 44, -48],
      caption: '主峰雄峙九十余米，三叠飞瀑自岩峡垂落汇作山涧清溪，半山招提与五层古塔隐现苍松之间。',
    },
    {
      id: 'long-bridge',
      name: '三·长桥水亭',
      pos: [-16, 13.5, 44],
      target: [2, 7.5, 6],
      caption: '全卷最具代表性的长桥跨水名场面：桥头木坊接村径，桥心十字重檐水亭凌波而起。',
    },
    {
      id: 'layered-peaks',
      name: '四·叠嶂飞阁',
      pos: [-46, 21, 44],
      target: [-74, 24, -38],
      caption: '层峦叠嶂斜向深远推进，溪畔水磨坊旋转不息，山腰飞阁俯瞰万顷碧波。',
    },
    {
      id: 'distant-water',
      name: '五·烟波远岫',
      pos: [-138, 17, 72],
      target: [-102, 18, -32],
      caption: '平远收束西岸：江面豁然开阔，石青远岫浮于云气，风帆点点驶向烟波深处。',
    },
  ];

  // Sweeping riverboat loop for Boat Ride mode (一叶扁舟)
  const BOAT_LOOP = [
    [-112, 2.6, 44],
    [-68, 2.6, 38],
    [-18, 2.6, 34],
    [24, 2.6, 32],
    [68, 2.6, 34],
    [118, 2.6, 36],
    [154, 2.6, 34],
    [168, 2.6, 52],
    [122, 2.6, 62],
    [42, 2.6, 56],
    [-38, 2.6, 58],
    [-108, 2.6, 66],
  ];

  // Cinematic drone tour loop soaring through all 5 chapters
  const TOUR_POS = [
    [158, 17, 46],
    [112, 24, 34],
    [72, 34, 26],
    [44, 15, 36],
    [-6, 12.5, 42],
    [-52, 18, 40],
    [-98, 26, 32],
    [-142, 20, 62],
    [-22, 36, 98],
    [88, 30, 74],
  ];
  const TOUR_LOOK = [
    [138, 6, 10],
    [94, 24, -36],
    [74, 32, -52],
    [10, 7, 10],
    [0, 10, -24],
    [-70, 18, -32],
    [-82, 24, -50],
    [-60, 14, -18],
    [2, 16, -28],
    [78, 20, -18],
  ];

  function buildModelMatrix(x, y, z, rotY = 0, scale = 1, rotZ = 0) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const cz = Math.cos(rotZ), sz = Math.sin(rotZ);
    const o = new Float32Array(16);
    o[0] = cy * cz * scale;
    o[1] = sz * scale;
    o[2] = -sy * cz * scale;
    o[3] = 0;
    o[4] = -cy * sz * scale;
    o[5] = cz * scale;
    o[6] = sy * sz * scale;
    o[7] = 0;
    o[8] = sy * scale;
    o[9] = 0;
    o[10] = cy * scale;
    o[11] = 0;
    o[12] = x;
    o[13] = y;
    o[14] = z;
    o[15] = 1;
    return o;
  }

  function showWebGLError(msg) {
    const el = document.getElementById('loader');
    if (el) {
      el.classList.remove('hidden');
      el.innerHTML = `<div class="loader-seal">提示</div><div class="loader-title" style="font-size:20px;letter-spacing:0.12em">当前浏览器未启用 WebGL2</div><div class="loader-sub">${msg}</div><a class="pill-btn" href="scroll.html" style="margin-top:12px;text-decoration:none">切换至 2D 古卷赏析</a>`;
    }
  }

  async function init() {
    const canvas = document.getElementById('stage');
    const loader = document.getElementById('loader');
    const loaderFill = document.getElementById('loader-fill');
    const loaderSub = document.getElementById('loader-sub');
    const captionEl = document.getElementById('caption-card');
    const hintEl = document.getElementById('control-hint');
    const miniCanvas = document.getElementById('minimap');
    const miniCtx = miniCanvas.getContext('2d');

    const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) {
      showWebGLError('请使用新版 Chrome / Edge / Safari 浏览器打开，或直接体验 2D 古卷。');
      return;
    }

    const setProgress = (pct, txt) => {
      loaderFill.style.width = `${pct}%`;
      loaderSub.textContent = txt;
    };
    const tick = () => new Promise((r) => setTimeout(r, 16));

    // Compile all custom Northern Song shaders
    setProgress(15, '研墨调色 · 编译青绿着色器…');
    await tick();
    const pSky = createProgram(gl, shaders.SKY_VS, shaders.SKY_FS, 'sky');
    const pTerrain = createProgram(gl, shaders.TERRAIN_VS, shaders.TERRAIN_FS, 'terrain');
    const pWater = createProgram(gl, shaders.WATER_VS, shaders.WATER_FS, 'water');
    const pProp = createProgram(gl, shaders.PROP_VS, shaders.PROP_FS, 'prop');
    const pWaterfall = createProgram(gl, shaders.WATERFALL_VS, shaders.WATERFALL_FS, 'waterfall');
    const pMist = createProgram(gl, shaders.MIST_VS, shaders.MIST_FS, 'mist');

    // Fullscreen triangle for silk sky dome
    const skyVao = gl.createVertexArray();
    gl.bindVertexArray(skyVao);
    const skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // Build terrain & 360° horizon
    setProgress(38, '起笔塑山 · 生成层峦叠嶂地形…');
    await tick();
    const terrainMesh = buildTerrainMesh(gl);
    const horizonMesh = buildHorizonRing(gl);
    const shoreTex = buildShoreHeightTexture(gl);
    const waterMesh = buildWaterMesh(gl);

    // Build 3D Song architecture
    setProgress(66, '工笔界画 · 营造长桥水亭与古塔村落…');
    await tick();
    const arch = buildAllArchitecture(gl);

    // Build 3D Song flora, waterfall, mist ribbons & birds
    setProgress(86, '点缀松柳 · 烟岚飞瀑与扁舟归雁…');
    await tick();
    const floraMesh = buildFloraAndRocks(gl);
    const waterfallMesh = buildWaterfallMesh(gl);
    const mistMesh = buildMistRibbons(gl);
    const birdMesh = buildBirdMesh(gl);

    // Render static minimap height background once
    const miniBg = document.createElement('canvas');
    miniBg.width = 220;
    miniBg.height = 128;
    drawMinimapBackground(miniBg);

    function drawMinimapBackground(c) {
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(c.width, c.height);
      const d = img.data;
      for (let j = 0; j < c.height; j++) {
        const z = -165 + (j / (c.height - 1)) * 255;
        for (let i = 0; i < c.width; i++) {
          const x = -210 + (i / (c.width - 1)) * 420;
          const h = getTerrainHeight(x, z);
          const k = (j * c.width + i) * 4;
          if (h < 0) {
            d[k] = 74; d[k + 1] = 94; d[k + 2] = 88;
          } else if (h < 4.5) {
            d[k] = 186; d[k + 1] = 148; d[k + 2] = 92;
          } else if (h < 28) {
            d[k] = 66; d[k + 1] = 126; d[k + 2] = 98;
          } else {
            d[k] = 32; d[k + 1] = 82; d[k + 2] = 108;
          }
          d[k + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      // Draw Long Bridge marker bar
      const bx0 = ((-36 + 210) / 420) * c.width;
      const bx1 = ((36 + 210) / 420) * c.width;
      const bz = ((10 + 165) / 255) * c.height;
      ctx.strokeStyle = '#f2deb2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx0, bz);
      ctx.lineTo(bx1, bz);
      ctx.stroke();
    }

    // Dynamic gliding wooden boats
    const boats = [
      { path: [[-88, 0, 32], [-22, 0, 28], [28, 0, 30], [-18, 0, 42]], speed: 0.014, t: 0.05, type: 'awning', scale: 1.05 },
      { path: [[-132, 0, 28], [-98, 0, 12], [-72, 0, 38], [-118, 0, 52]], speed: 0.012, t: 0.35, type: 'sail', scale: 1.15 },
      { path: [[92, 0, 26], [134, 0, 30], [164, 0, 38], [108, 0, 44]], speed: 0.013, t: 0.62, type: 'sail', scale: 1.1 },
      { path: [[24, 0, 42], [68, 0, 36], [56, 0, 26], [12, 0, 28]], speed: 0.015, t: 0.2, type: 'fishing', scale: 1.0 },
      { path: [[-48, 0, 36], [-18, 0, 52], [32, 0, 48], [-10, 0, 24]], speed: 0.011, t: 0.78, type: 'awning', scale: 1.0 },
    ];

    // Soaring wild geese flocks
    const birdFlocks = [
      { cx: 18, y: 66, cz: -46, radius: 52, speed: 0.14, count: 7 },
      { cx: -76, y: 58, cz: -38, radius: 44, speed: -0.11, count: 5 },
    ];

    // Read optional URL params
    const params = new URLSearchParams(window.location.search);
    let navMode = params.get('mode') || 'fly'; // 'fly' | 'walk' | 'boat' | 'tour'
    let currentStage = clamp(parseInt(params.get('stage') || '5', 10) || 5, 1, 5);
    let stageValue = currentStage;
    let moodIdx = Math.max(0, MOODS.findIndex((m) => m.id === params.get('mood')));
    if (moodIdx < 0) moodIdx = 0;

    // Camera state
    const cam = {
      pos: [0, 31, 96],
      yaw: 0,       // radians; 0 = facing -Z (toward mountains!)
      pitch: -0.13,
      flyTargetPos: null,
      flyTargetYaw: null,
      flyTargetPitch: null,
    };

    function lookToward(pos, target) {
      const d = v3.sub(target, pos);
      const horiz = Math.hypot(d[0], d[2]) || 1;
      return {
        yaw: Math.atan2(-d[0], -d[2]),
        pitch: clamp(Math.atan2(d[1], horiz), -1.25, 1.25),
      };
    }

    function applyVista(vista, instant = false) {
      const ang = lookToward(vista.pos, vista.target);
      if (instant) {
        cam.pos = vista.pos.slice();
        cam.yaw = ang.yaw;
        cam.pitch = ang.pitch;
        cam.flyTargetPos = null;
      } else {
        cam.flyTargetPos = vista.pos.slice();
        cam.flyTargetYaw = ang.yaw;
        cam.flyTargetPitch = ang.pitch;
      }
      captionEl.textContent = vista.caption;
      document.querySelectorAll('.vista-chip').forEach((el) => {
        el.classList.toggle('active', el.dataset.vista === vista.id);
      });
    }

    let boatT = 0.25;
    let tourT = 0.36;
    let demoTimer = null;
    const sound = createSoundscape();

    function setNavMode(mode) {
      navMode = mode;
      cam.flyTargetPos = null;
      document.querySelectorAll('.mode-chip').forEach((el) => el.classList.toggle('active', el.dataset.mode === mode));
      if (mode === 'walk') {
        cam.pos = [-31.0, getBridgeDeckY(-31.0) + 1.9, BRIDGE.z];
        cam.yaw = -Math.PI * 0.5; // Inside west archway looking straight into the Cross-Roofed Pavilion!
        cam.pitch = 0.06;
        captionEl.textContent = '长桥漫步 — 正立于长桥西首木坊之内，WASD 沿桥行走可直入桥心十字水亭。';
        hintEl.textContent = 'WASD 行走 · 拖动环顾 · Shift 疾行 · H 纯享';
      } else if (mode === 'boat') {
        captionEl.textContent = '一叶扁舟 — 泛舟澄江之中，随波缓行览尽两侧叠嶂飞瀑与临水村舍，拖动鼠标可 360° 环顾。';
        hintEl.textContent = '拖动 360° 观景 · 空格切换巡游 · H 纯享';
      } else if (mode === 'tour') {
        captionEl.textContent = '自动巡游 — 凌虚御风穿行五境青绿山川，随时拖动鼠标或按 WASD 即可接管视角。';
        hintEl.textContent = '拖动鼠标或按 WASD 接管自由游览 · H 纯享';
      } else {
        captionEl.textContent = '自由飞游 — 拖动环顾四周，WASD 前后左右，Q/E 或空格/Shift 升降，双击景物飞近细观。';
        hintEl.textContent = '拖动环顾 · WASD 飞行 · Q/E 升降 · 滚轮推进';
      }
    }

    function stopStageDemo() {
      if (demoTimer !== null) {
        clearInterval(demoTimer);
        demoTimer = null;
        document.getElementById('btn-demo').classList.remove('active');
        document.getElementById('btn-demo').textContent = '设色演示';
      }
    }

    function setStage(s) {
      currentStage = clamp(s, 1, 5);
      document.querySelectorAll('.stage-chip').forEach((el) => {
        el.classList.toggle('active', parseInt(el.dataset.stage, 10) === currentStage);
      });
      captionEl.textContent = STAGES[currentStage - 1].note;
    }

    // Build dynamic UI chips
    const vistaGroup = document.getElementById('vista-group');
    for (const v of VISTAS) {
      const btn = document.createElement('button');
      btn.className = 'chip vista-chip';
      btn.dataset.vista = v.id;
      btn.textContent = v.name;
      btn.addEventListener('click', () => {
        setNavMode('fly');
        applyVista(v, false);
      });
      vistaGroup.appendChild(btn);
    }

    const stageGroup = document.getElementById('stage-group');
    for (const st of STAGES) {
      const btn = document.createElement('button');
      btn.className = 'chip stage-chip';
      btn.dataset.stage = String(st.id);
      btn.textContent = st.name;
      btn.addEventListener('click', () => {
        stopStageDemo();
        setStage(st.id);
      });
      stageGroup.appendChild(btn);
    }

    document.querySelectorAll('.mode-chip').forEach((btn) => {
      btn.addEventListener('click', () => setNavMode(btn.dataset.mode));
    });

    const btnDemo = document.getElementById('btn-demo');
    btnDemo.addEventListener('click', () => {
      if (demoTimer !== null) {
        stopStageDemo();
        return;
      }
      setStage(1);
      btnDemo.classList.add('active');
      btnDemo.textContent = '停止演示';
      demoTimer = setInterval(() => {
        if (currentStage >= 5) {
          stopStageDemo();
          return;
        }
        setStage(currentStage + 1);
      }, 2800);
    });

    const btnMood = document.getElementById('btn-mood');
    function updateMoodLabel() {
      btnMood.textContent = MOODS[moodIdx].name;
    }
    btnMood.addEventListener('click', () => {
      moodIdx = (moodIdx + 1) % MOODS.length;
      updateMoodLabel();
    });

    const btnAudio = document.getElementById('btn-audio');
    btnAudio.addEventListener('click', () => {
      const on = sound.toggle();
      btnAudio.classList.toggle('active', on);
      btnAudio.textContent = on ? '古琴流泉 · 开' : '古韵音景';
    });

    document.getElementById('btn-shot').addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `千里江山图-3D漫游-${MOODS[moodIdx].name}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    });

    document.getElementById('btn-hide-ui').addEventListener('click', () => document.body.classList.add('ui-hidden'));
    document.getElementById('show-ui-btn').addEventListener('click', () => document.body.classList.remove('ui-hidden'));

    // Minimap click-to-teleport!
    miniCanvas.addEventListener('click', (e) => {
      const rect = miniCanvas.getBoundingClientRect();
      const u = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const v = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      const tx = -210 + u * 420;
      const tz = -165 + v * 255;
      const groundY = Math.max(0, getTerrainHeight(tx, tz));
      setNavMode('fly');
      cam.flyTargetPos = [tx, Math.max(16, groundY + 18), tz];
      cam.flyTargetYaw = cam.yaw;
      cam.flyTargetPitch = -0.22;
    });

    // Input controls (Mouse drag look, scroll dolly, WASD/Arrows/QE)
    const keys = {};
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('ui-hidden');
      else if (e.key === ' ') {
        if (navMode === 'tour') {
          setNavMode('fly');
        }
      } else if (e.key >= '1' && e.key <= '5') {
        stopStageDemo();
        setStage(parseInt(e.key, 10));
      } else if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') {
        if (navMode === 'tour') setNavMode('fly');
        cam.flyTargetPos = null;
      }
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    let dragging = false;
    let lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.classList.add('dragging');
      canvas.setPointerCapture(e.pointerId);
      cam.flyTargetPos = null;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      cam.yaw -= dx * 0.0046;
      cam.pitch = clamp(cam.pitch - dy * 0.0042, -1.2, 1.2);
      if (navMode === 'tour') setNavMode('fly');
    });
    const endDrag = () => {
      dragging = false;
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (navMode === 'tour') setNavMode('fly');
      if (navMode === 'boat') return;
      const forward = [
        -Math.sin(cam.yaw) * Math.cos(cam.pitch),
        Math.sin(cam.pitch),
        -Math.cos(cam.yaw) * Math.cos(cam.pitch),
      ];
      const step = -e.deltaY * 0.045;
      cam.pos = v3.add(cam.pos, v3.scale(forward, step));
      cam.flyTargetPos = null;
    }, { passive: false });

    let dpr = 1, viewW = 1280, viewH = 720;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();

    // Initialize default stage first, then vista so poetic opening caption wins!
    setStage(currentStage);
    stageValue = currentStage;
    const initVista = VISTAS.find((v) => v.id === params.get('vista')) || VISTAS[0];
    applyVista(initVista, true);
    if (params.get('mode')) setNavMode(params.get('mode'));
    else {
      document.querySelectorAll('.mode-chip').forEach((el) => el.classList.toggle('active', el.dataset.mode === 'fly'));
    }
    updateMoodLabel();
    if (params.get('ui') === '0') document.body.classList.add('ui-hidden');

    // Automation hook for headless Chrome visual verification
    global.__QLJS3D__ = {
      ready: true,
      setCamera(pos, target) {
        setNavMode('fly');
        cam.pos = pos.slice();
        const a = lookToward(pos, target);
        cam.yaw = a.yaw;
        cam.pitch = a.pitch;
        cam.flyTargetPos = null;
      },
      setVista(id) {
        const v = VISTAS.find((x) => x.id === id) || VISTAS[0];
        setNavMode('fly');
        applyVista(v, true);
      },
      setMode(m) {
        setNavMode(m);
        if (m === 'boat') {
          boatT = 0.24;
          const p = sampleSpline(BOAT_LOOP, boatT, true);
          const pNext = sampleSpline(BOAT_LOOP, boatT + 0.02, true);
          cam.pos = p;
          const a = lookToward(p, [0, 12, -16]);
          cam.yaw = a.yaw;
          cam.pitch = a.pitch;
        }
      },
      setMood(id) {
        const i = MOODS.findIndex((m) => m.id === id);
        if (i >= 0) { moodIdx = i; updateMoodLabel(); }
      },
      setStage(s) {
        stopStageDemo();
        setStage(s);
        stageValue = currentStage;
      },
      setUiHidden(v, clean = false) {
        document.body.classList.toggle('ui-hidden', !!v);
        document.body.classList.toggle('ui-clean', !!clean);
      },
      getStats() {
        return { navMode, mood: MOODS[moodIdx].id, stage: currentStage, pos: cam.pos };
      },
    };

    setProgress(100, '青绿成境 · 即将入画');
    loader.classList.add('hidden');

    // Smooth interpolated mood colors
    const curMood = {
      skyTop: MOODS[moodIdx].skyTop.slice(),
      skyMid: MOODS[moodIdx].skyMid.slice(),
      skyHorizon: MOODS[moodIdx].skyHorizon.slice(),
      silkBase: MOODS[moodIdx].silkBase.slice(),
      mistColor: MOODS[moodIdx].mistColor.slice(),
      sunColor: MOODS[moodIdx].sunColor.slice(),
      sunDir: MOODS[moodIdx].sunDir.slice(),
      lightTint: MOODS[moodIdx].lightTint.slice(),
      shadowTint: MOODS[moodIdx].shadowTint.slice(),
      mistDensity: MOODS[moodIdx].mistDensity,
      nightMode: MOODS[moodIdx].nightMode,
    };

    let lastTime = performance.now();
    const startTime = lastTime;

    function frame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = (now - startTime) / 1000;

      // Smoothly transition lighting mood & 5-stage pigment uniform
      const tgtM = MOODS[moodIdx];
      const me = 1 - Math.exp(-3.5 * dt);
      for (const k of ['skyTop', 'skyMid', 'skyHorizon', 'silkBase', 'mistColor', 'sunColor', 'sunDir', 'lightTint', 'shadowTint']) {
        curMood[k][0] = lerp(curMood[k][0], tgtM[k][0], me);
        curMood[k][1] = lerp(curMood[k][1], tgtM[k][1], me);
        curMood[k][2] = lerp(curMood[k][2], tgtM[k][2], me);
      }
      curMood.mistDensity = lerp(curMood.mistDensity, tgtM.mistDensity, me);
      curMood.nightMode = lerp(curMood.nightMode, tgtM.nightMode, me);
      stageValue = lerp(stageValue, currentStage, 1 - Math.exp(-4.5 * dt));

      // Update camera depending on active navigation mode
      if (navMode === 'tour') {
        tourT = (tourT + dt * 0.014) % 1;
        cam.pos = sampleSpline(TOUR_POS, tourT, true);
        const look = sampleSpline(TOUR_LOOK, tourT, true);
        const a = lookToward(cam.pos, look);
        cam.yaw = a.yaw;
        cam.pitch = a.pitch;
      } else if (navMode === 'boat') {
        boatT = (boatT + dt * 0.012) % 1;
        const p = sampleSpline(BOAT_LOOP, boatT, true);
        cam.pos[0] = p[0];
        cam.pos[1] = 2.6 + Math.sin(tSec * 1.35) * 0.14;
        cam.pos[2] = p[2];
        // Slight auto-drift gaze if user isn't dragging
      } else if (cam.flyTargetPos) {
        const e = 1 - Math.exp(-4.2 * dt);
        cam.pos = v3.lerp(cam.pos, cam.flyTargetPos, e);
        // Shortest-angle yaw lerp
        let dy = cam.flyTargetYaw - cam.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        cam.yaw += dy * e;
        cam.pitch = lerp(cam.pitch, cam.flyTargetPitch, e);
        if (v3.len(v3.sub(cam.pos, cam.flyTargetPos)) < 0.25) cam.flyTargetPos = null;
      } else {
        // Free-fly or First-Person Walk movement
        const fDir = [-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)];
        const rDir = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
        const speed = navMode === 'walk'
          ? (keys.ShiftLeft || keys.ShiftRight ? 18 : 10)
          : (keys.ShiftLeft || keys.ShiftRight ? 46 : 24);

        let mx = 0, mz = 0, my = 0;
        if (keys.KeyW || keys.ArrowUp) { mx += fDir[0]; mz += fDir[2]; }
        if (keys.KeyS || keys.ArrowDown) { mx -= fDir[0]; mz -= fDir[2]; }
        if (keys.KeyD || keys.ArrowRight) { mx += rDir[0]; mz += rDir[2]; }
        if (keys.KeyA || keys.ArrowLeft) { mx -= rDir[0]; mz -= rDir[2]; }
        if (navMode === 'fly') {
          if (keys.KeyE || keys.Space) my += 1;
          if (keys.KeyQ || keys.ControlLeft) my -= 1;
        }
        const mLen = Math.hypot(mx, mz);
        if (mLen > 0) {
          const nextX = clamp(cam.pos[0] + (mx / mLen) * speed * dt, -205, 205);
          const nextZ = clamp(cam.pos[2] + (mz / mLen) * speed * dt, -162, 148);
          if (navMode === 'walk') {
            // Keep walker safely on the bridge deck or solid shore terrain!
            const nextH = isOnBridge(nextX, nextZ) ? getBridgeDeckY(nextX) : getTerrainHeight(nextX, nextZ);
            if (nextH > 0.15) {
              cam.pos[0] = nextX;
              cam.pos[2] = nextZ;
            }
          } else {
            cam.pos[0] = nextX;
            cam.pos[2] = nextZ;
          }
        }
        if (navMode === 'walk') {
          const ground = isOnBridge(cam.pos[0], cam.pos[2])
            ? getBridgeDeckY(cam.pos[0])
            : Math.max(0.2, getTerrainHeight(cam.pos[0], cam.pos[2]));
          const bob = mLen > 0 ? Math.sin(tSec * 8.5) * 0.08 : 0;
          cam.pos[1] = lerp(cam.pos[1], ground + 1.9 + bob, 1 - Math.exp(-10 * dt));
        } else {
          cam.pos[1] += my * speed * 0.72 * dt;
          const floor = Math.max(1.8, getTerrainHeight(cam.pos[0], cam.pos[2]) + 2.6);
          cam.pos[1] = clamp(cam.pos[1], floor, 128);
        }
      }

      // Compute camera matrices
      const lookDir = [
        -Math.sin(cam.yaw) * Math.cos(cam.pitch),
        Math.sin(cam.pitch),
        -Math.cos(cam.yaw) * Math.cos(cam.pitch),
      ];
      const target = v3.add(cam.pos, lookDir);
      const proj = m4.perspective(50 * Math.PI / 180, viewW / Math.max(1, viewH), 0.4, 860);
      const view = m4.lookAt(cam.pos, target, [0, 1, 0]);
      const vp = m4.multiply(proj, view);
      const invVP = m4.invert(vp);

      gl.clearColor(curMood.skyHorizon[0], curMood.skyHorizon[1], curMood.skyHorizon[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Aged Silk Sky Dome
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(pSky.program);
      gl.uniformMatrix4fv(pSky.uniforms.uInvVP, false, invVP);
      gl.uniform3fv(pSky.uniforms.uCamPos, cam.pos);
      gl.uniform3fv(pSky.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pSky.uniforms.uSkyTop, curMood.skyTop);
      gl.uniform3fv(pSky.uniforms.uSkyMid, curMood.skyMid);
      gl.uniform3fv(pSky.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pSky.uniforms.uSunColor, curMood.sunColor);
      gl.uniform1f(pSky.uniforms.uTime, tSec);
      gl.bindVertexArray(skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2. Blue-Green Song Mountains & 360° Horizon Ring
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(pTerrain.program);
      gl.uniformMatrix4fv(pTerrain.uniforms.uVP, false, vp);
      gl.uniform3fv(pTerrain.uniforms.uCamPos, cam.pos);
      gl.uniform3fv(pTerrain.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pTerrain.uniforms.uSilkBase, curMood.silkBase);
      gl.uniform3fv(pTerrain.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pTerrain.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pTerrain.uniforms.uLightTint, curMood.lightTint);
      gl.uniform3fv(pTerrain.uniforms.uShadowTint, curMood.shadowTint);
      gl.uniform1f(pTerrain.uniforms.uStage, stageValue);
      gl.uniform1f(pTerrain.uniforms.uTime, tSec);
      gl.uniform1f(pTerrain.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pTerrain.uniforms.uNightMode, curMood.nightMode);
      drawMesh(gl, terrainMesh);
      drawMesh(gl, horizonMesh);

      // 3. Calm Northern Song River Water Surface
      gl.useProgram(pWater.program);
      gl.uniformMatrix4fv(pWater.uniforms.uVP, false, vp);
      gl.uniform3fv(pWater.uniforms.uCamPos, cam.pos);
      gl.uniform3fv(pWater.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pWater.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pWater.uniforms.uSkyMid, curMood.skyMid);
      gl.uniform3fv(pWater.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pWater.uniforms.uSunColor, curMood.sunColor);
      gl.uniform3fv(pWater.uniforms.uSilkBase, curMood.silkBase);
      gl.uniform4f(pWater.uniforms.uHeightBounds, shoreTex.xMin, shoreTex.xMax, shoreTex.zMin, shoreTex.zMax);
      gl.uniform1f(pWater.uniforms.uTime, tSec);
      gl.uniform1f(pWater.uniforms.uStage, stageValue);
      gl.uniform1f(pWater.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pWater.uniforms.uNightMode, curMood.nightMode);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shoreTex.tex);
      gl.uniform1i(pWater.uniforms.uHeightMap, 0);
      drawMesh(gl, waterMesh);

      // 4. Architecture, Flora, Spinning Waterwheel, Gliding Boats & Wild Geese
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pProp.program);
      gl.uniform3fv(pProp.uniforms.uCamPos, cam.pos);
      gl.uniform3fv(pProp.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pProp.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pProp.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pProp.uniforms.uLightTint, curMood.lightTint);
      gl.uniform3fv(pProp.uniforms.uShadowTint, curMood.shadowTint);
      gl.uniform1f(pProp.uniforms.uStage, stageValue);
      gl.uniform1f(pProp.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pProp.uniforms.uNightMode, curMood.nightMode);
      gl.uniform1f(pProp.uniforms.uTime, tSec);

      // Static architecture & flora
      gl.uniformMatrix4fv(pProp.uniforms.uVP, false, vp);
      drawMesh(gl, arch.staticMesh);
      drawMesh(gl, floraMesh);

      // Spinning waterwheel at left bridgehead village
      const wp = arch.waterwheelPos;
      const wheelMat = m4.multiply(vp, buildModelMatrix(wp[0], wp[1], wp[2], 0, 1.0, -tSec * 0.72));
      gl.uniformMatrix4fv(pProp.uniforms.uVP, false, wheelMat);
      drawMesh(gl, arch.waterwheelMesh);

      // Gliding boats smoothly following river spline paths
      for (let i = 0; i < boats.length; i++) {
        const bt = boats[i];
        const u = (bt.t + tSec * bt.speed) % 1;
        const p = sampleSpline(bt.path, u, true);
        const p2 = sampleSpline(bt.path, u + 0.015, true);
        const heading = Math.atan2(-(p2[2] - p[2]), p2[0] - p[0]);
        const bob = Math.sin(tSec * 1.6 + i * 2.1) * 0.08;
        const bm = m4.multiply(vp, buildModelMatrix(p[0], bob, p[2], heading, bt.scale));
        gl.uniformMatrix4fv(pProp.uniforms.uVP, false, bm);
        drawMesh(gl, arch.boatMeshes[bt.type]);
      }

      // Soaring ink wild geese flocks
      for (let f = 0; f < birdFlocks.length; f++) {
        const fl = birdFlocks[f];
        const ang = tSec * fl.speed;
        for (let i = 0; i < fl.count; i++) {
          const offsetA = ang - i * 0.08;
          const bx = fl.cx + Math.cos(offsetA) * fl.radius + (i % 3) * 2.5;
          const bz = fl.cz + Math.sin(offsetA) * (fl.radius * 0.55);
          const by = fl.y + Math.sin(tSec * 1.4 + i) * 1.2 + Math.abs(i - fl.count * 0.5) * 0.7;
          const hAng = Math.atan2(-Math.cos(offsetA), Math.sin(offsetA) * (fl.speed >= 0 ? 1 : -1));
          const bm = m4.multiply(vp, buildModelMatrix(bx, by, bz, hAng, 0.95));
          gl.uniformMatrix4fv(pProp.uniforms.uVP, false, bm);
          drawMesh(gl, birdMesh);
        }
      }

      // 5. Animated Waterfall & Mountain Brook + Layered Valley Mist Ribbons
      gl.depthMask(false);
      gl.useProgram(pWaterfall.program);
      gl.uniformMatrix4fv(pWaterfall.uniforms.uVP, false, vp);
      gl.uniform1f(pWaterfall.uniforms.uTime, tSec);
      gl.uniform1f(pWaterfall.uniforms.uStage, stageValue);
      gl.uniform3fv(pWaterfall.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pWaterfall.uniforms.uCamPos, cam.pos);
      gl.uniform1f(pWaterfall.uniforms.uNightMode, curMood.nightMode);
      drawMesh(gl, waterfallMesh);

      gl.useProgram(pMist.program);
      gl.uniformMatrix4fv(pMist.uniforms.uVP, false, vp);
      gl.uniform1f(pMist.uniforms.uTime, tSec);
      gl.uniform1f(pMist.uniforms.uStage, stageValue);
      gl.uniform3fv(pMist.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pMist.uniforms.uCamPos, cam.pos);
      gl.uniform1f(pMist.uniforms.uMistDensity, curMood.mistDensity);
      drawMesh(gl, mistMesh);
      gl.depthMask(true);
      gl.disable(gl.BLEND);

      // Update live radar minimap
      const mw = miniCanvas.width, mh = miniCanvas.height;
      miniCtx.drawImage(miniBg, 0, 0, mw, mh);
      const px = clamp(((cam.pos[0] + 210) / 420) * mw, 4, mw - 4);
      const pz = clamp(((cam.pos[2] + 165) / 255) * mh, 4, mh - 4);
      const fx = -Math.sin(cam.yaw);
      const fz = -Math.cos(cam.yaw);
      const coneLen = 22;
      const baseAng = Math.atan2(fz, fx);
      miniCtx.fillStyle = 'rgba(242, 222, 178, 0.28)';
      miniCtx.beginPath();
      miniCtx.moveTo(px, pz);
      miniCtx.arc(px, pz, coneLen, baseAng - 0.48, baseAng + 0.48);
      miniCtx.closePath();
      miniCtx.fill();

      miniCtx.fillStyle = '#fff0cb';
      miniCtx.strokeStyle = '#9e3c2b';
      miniCtx.lineWidth = 1.6;
      miniCtx.beginPath();
      miniCtx.arc(px, pz, 4, 0, Math.PI * 2);
      miniCtx.fill();
      miniCtx.stroke();

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', init);
})(window);
