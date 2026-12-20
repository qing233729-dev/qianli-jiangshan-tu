// Real-Time 3D Interactive Tour Engine for 《千里江山图》 v4.0 (Pure WebGL2, Zero Dependencies)
// Features: Procedural Canvas-2D Cunfa Bump Maps, Architectural & Gongbi Foliage Atlases,
// 42 Sculpted Fluted Song Peaks, True Planar Water Reflection FBO, Live 5-Stage Pigment Layers.
(function (global) {
  'use strict';

  const { clamp, lerp, v3, m4, sampleSpline, hexRGB } = global.QLJS3D.math;
  const { createCunfaTexture, createArchAtlas, createFoliageAndDetailAtlas } = global.QLJS3D.textures;
  const { createProgram, createReflectionFBO, createMeshBuilder, drawMesh } = global.QLJS3D.gl;
  const {
    BRIDGE,
    getBridgeDeckY,
    buildTerrainMesh,
    buildSculptedPeaksMesh,
    buildShoreHeightTexture,
    buildWaterMesh,
  } = global.QLJS3D.terrain;
  const shaders = global.QLJS3D.shaders;
  const { buildAllArchitecture } = global.QLJS3D.arch3d;
  const { buildFloraAndCards, buildWaterfallMesh, buildMistRibbons, buildBirdMesh } = global.QLJS3D.nature3d;
  const { createSoundscape } = global.QLJS3D.audio;

  const ID_MAT = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);

  // 4 Authentic Lighting / Time-of-Day Moods
  // skySunDir: position of luminous antique sun/moon disk in silk sky & water glint
  // sunDir:    classic 3/4 raking Song studio key light sculpting every fluted ridge
  const MOODS = [
    {
      id: 'classic',
      name: '青绿正午',
      skyTop: hexRGB('#99805a'),
      skyMid: hexRGB('#c59e61'),
      skyHorizon: hexRGB('#dec38a'),
      silkBase: hexRGB('#c9a361'),
      mistColor: hexRGB('#d6be88'),
      sunColor: hexRGB('#fff3cf'),
      skySunDir: [-0.36, 0.29, -0.89],
      sunDir: [-0.66, 0.50, 0.55],
      lightTint: [1.01, .99, .949],
      shadowTint: [0.74, 0.79, 0.83],
      mistDensity: 0.82,
      nightMode: 0.0,
    },
    {
      id: 'dawn',
      name: '晨岚微熹',
      skyTop: hexRGB('#8ca3aa'),
      skyMid: hexRGB('#cad0c4'),
      skyHorizon: hexRGB('#f0e5ce'),
      silkBase: hexRGB('#d8d0b8'),
      mistColor: hexRGB('#eee7d6'),
      sunColor: hexRGB('#ffe2ad'),
      skySunDir: [0.38, 0.22, -0.90],
      sunDir: [0.68, 0.42, 0.58],
      lightTint: [1.10, 0.99, 0.88],
      shadowTint: [0.68, 0.77, 0.86],
      mistDensity: 1.06,
      nightMode: 0.0,
    },
    {
      id: 'dusk',
      name: '暮霭金辉',
      skyTop: hexRGB('#6c625a'),
      skyMid: hexRGB('#bc8b5c'),
      skyHorizon: hexRGB('#eab97e'),
      silkBase: hexRGB('#c8a06a'),
      mistColor: hexRGB('#e2b888'),
      sunColor: hexRGB('#ffd284'),
      skySunDir: [-0.42, 0.19, -0.89],
      sunDir: [-0.76, 0.34, 0.52],
      lightTint: [1.24, 0.92, 0.66],
      shadowTint: [0.56, 0.55, 0.68],
      mistDensity: 0.90,
      nightMode: 0.34,
    },
    {
      id: 'moon',
      name: '月夜寒江',
      skyTop: hexRGB('#0e1c2e'),
      skyMid: hexRGB('#1b344d'),
      skyHorizon: hexRGB('#3c5973'),
      silkBase: hexRGB('#546b7d'),
      mistColor: hexRGB('#3b546c'),
      sunColor: hexRGB('#dbeafa'),
      skySunDir: [0.28, 0.28, -0.92],
      sunDir: [0.48, 0.52, 0.68],
      lightTint: [0.84, 0.96, 1.15],
      shadowTint: [0.40, 0.50, 0.68],
      mistDensity: 0.78,
      nightMode: 0.92,
    },
  ];

  const STAGES = [
    { id: 1, name: '一 · 素绢墨稿', note: '第一遍 · 素绢墨稿 — 古绢之上仅留峰峦轮廓与披麻皴法，可自由旋转细观墨韵骨架。' },
    { id: 2, name: '二 · 赭石打底', note: '第二遍 · 赭石打底 — 暖赭铺陈坡脚沙汀与向阳峭壁亮面，江山初具骨肉温润。' },
    { id: 3, name: '三 · 石绿赋彩', note: '第三遍 · 石绿赋彩 — 三绿二绿层叠罩染山腰丘壑，烟岚雾气渐次浮生。' },
    { id: 4, name: '四 · 石青点染', note: '第四遍 · 石青点染 — 头青二青重染峰巅，攒三聚五苔点缀于苍翠山脊。' },
    { id: 5, name: '五 · 全卷成画', note: '五遍设色齐备 — 长桥水亭、五层古塔、飞瀑渔罾、水磨扁舟与归雁尽数入画！' },
  ];

  // Curated 3D scenic viewpoints (right-to-left traditional Song handscroll sequence)
  const VISTAS = [
    {
      id: 'overview',
      name: '全览',
      pos: [0, 32, 132],
      target: [2, 24, -24],
      caption: '全卷俯瞰 — 东望渔村沙汀，中横长桥水亭，北倚石青石绿叠嶂，主峰双瀑雄峙云端。',
    },
    {
      id: 'opening',
      name: '一·渔村沙汀',
      pos: [156, 17, 54],
      target: [142, 7.5, 10],
      caption: '卷首平坡缓起，赭石沙汀探入澄江，格扇茅舍、木栈码头与竹架渔罾相映成趣。',
    },
    {
      id: 'main-peak',
      name: '二·主峰飞瀑',
      pos: [30, 27, 72],
      target: [34, 34, -46],
      caption: '主峰雄峙九十余米，双缕飞瀑自青绿岩峡垂落汇作叠水清溪，半山招提与五层古塔隐现苍松之间。',
    },
    {
      id: 'long-bridge',
      name: '三·长桥水亭',
      pos: [-16, 12.5, 42],
      target: [1, 7.2, 6],
      caption: '全卷最具代表性的长桥跨水名场面：杉木桥板接莲花望柱，桥心十字重檐水亭高悬「千里江山」金匾。',
    },
    {
      id: 'layered-peaks',
      name: '四·水磨叠嶂',
      pos: [-36.5, 6.8, 35.5],
      target: [-49.0, 5.4, 14.5],
      caption: '左岸水磨坊木槽引流驱动二十四辐大水车旋转不息，石拱小桥通往格扇村舍与层峦飞阁。',
    },
    {
      id: 'distant-water',
      name: '五·烟波远岫',
      pos: [-136, 17, 72],
      target: [-96, 18, -32],
      caption: '平远收束西岸：江面豁然开阔，石青远岫倒映镜湖，风帆点点驶向烟波深处。',
    },
    {
      id: 'handscroll',
      name: '平远望桥',
      pos: [1.5, 44, -30],
      target: [-1, 7, 18],
      fov: 62,
      caption: '平远望桥 — 从双瀑前回望江心，桥亭横卧水上，远岸低缓，轻舟从桥后驶过。',
    },
  ];

  // Sweeping riverboat loop for Boat Ride mode (一叶扁舟)
  const BOAT_LOOP = [
    [-106, 2.5, 42],
    [-68, 2.5, 40],
    [-18, 2.5, 39],
    [24, 2.5, 38],
    [68, 2.5, 40],
    [118, 2.5, 40],
    [154, 2.5, 38],
    [174, 2.5, 56],
    [128, 2.5, 83],
    [68, 2.5, 86],
    [-10, 2.5, 78],
    [-86, 2.5, 87],
    [-120, 2.5, 70],
  ];

  // Cinematic drone tour loop soaring through all 5 chapters
  const TOUR_POS = [
    [158, 17, 46],
    [112, 24, 34],
    [72, 34, 26],
    [44, 15, 36],
    [-6, 12.5, 42],
    [-46, 14, 34],
    [-98, 26, 32],
    [-142, 20, 62],
    [-22, 34, 102],
    [88, 30, 74],
  ];
  const TOUR_LOOK = [
    [138, 6, 10],
    [94, 24, -36],
    [74, 32, -52],
    [10, 7, 10],
    [0, 10, -24],
    [-60, 12, -16],
    [-82, 24, -50],
    [-60, 14, -18],
    [2, 18, -28],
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
    const offline = !document.querySelector('.top-actions a[href="./scroll.html"]');
    el.classList.remove('hidden');
    el.innerHTML = '<div class="loader-seal">提示</div><div class="loader-title">三维场景暂不可用</div>' +
      '<div class="loader-sub"></div><a class="pill-btn">切换至 2D 古卷赏析</a>' +
      '<button class="pill-btn" type="button">重新尝试</button>';
    el.querySelector('.loader-sub').textContent = msg +
      (offline ? ' 离线赏析需将《千里江山图.html》放在本文件旁。' : '');
    el.querySelector('a').href = offline ? './千里江山图.html' : './scroll.html';
    el.querySelector('button').onclick = () => location.reload();
    document.querySelectorAll('.ui-chrome, #show-ui-btn, #stage').forEach(e => e.inert = true);
    el.querySelector('a').focus();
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
      showWebGLError('浏览器未启用 WebGL2，可打开硬件加速后重试。');
      return;
    }
    const sound = createSoundscape();
    let lost = false;
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      lost = true;
      if (global.__QLJS3D__) global.__QLJS3D__.ready = false;
      if (sound.isEnabled()) sound.toggle();
      showWebGLError('图形设备连接中断，请重试或切换到古卷。');
    });

    const setProgress = (pct, txt) => {
      loaderFill.style.width = `${pct}%`;
      loaderSub.textContent = txt;
    };
    const tick = () => new Promise((r) => setTimeout(r, 16));

    // 1. Compile all v4.0 Northern Song shaders
    setProgress(14, '研墨调色 · 编译青绿设色与倒影着色器…');
    await tick();
    const pSky = createProgram(gl, shaders.SKY_VS, shaders.SKY_FS, 'sky');
    const pMountain = createProgram(gl, shaders.MOUNTAIN_VS, shaders.MOUNTAIN_FS, 'mountain');
    const pWater = createProgram(gl, shaders.WATER_VS, shaders.WATER_FS, 'water');
    const pArch = createProgram(gl, shaders.ARCH_VS, shaders.ARCH_FS, 'arch');
    const pFoliage = createProgram(gl, shaders.FOLIAGE_VS, shaders.FOLIAGE_FS, 'foliage');
    const pWaterfall = createProgram(gl, shaders.WATERFALL_VS, shaders.WATERFALL_FS, 'waterfall');
    const pMist = createProgram(gl, shaders.MIST_VS, shaders.MIST_FS, 'mist');

    // 2. Generate brushwork, architectural & foliage atlases and the reflection FBO.
    setProgress(32, '工笔绘纹 · 绘制山石皴线、水纹、绢丝与宋式界画…');
    await tick();
    const cunfaTex = createCunfaTexture(gl);
    const archAtlas = createArchAtlas(gl);
    const foliageAtlas = createFoliageAndDetailAtlas(gl);
    const reflFbo = createReflectionFBO(gl, 640, 360);

    // Fullscreen triangle for silk sky dome
    const skyVao = gl.createVertexArray();
    gl.bindVertexArray(skyVao);
    const skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // 3. Build river valleys + 42 individually sculpted fluted Song peaks + 360° distant silk horizon
    setProgress(52, '起笔塑山 · 精雕四十二座青绿叠嶂与汀洲…');
    await tick();
    const { bounds, createNavigation } = global.QLJS3D.navigation;
    const navigation = createNavigation();
    const terrainMesh = buildTerrainMesh(gl, navigation.terrain);
    const crests=[];
    const peaksMesh = buildSculptedPeaksMesh(gl, navigation.terrain, crests);
    const shoreTex = buildShoreHeightTexture(gl, navigation.ground);
    const waterMesh = buildWaterMesh(gl);

    // 4. Build 3D Song architecture + shared gongbi foliage/plaque/traveller card builder
    setProgress(72, '工笔界画 · 营造杉木长桥、十字水亭与水磨轩廊…');
    await tick();
    const foliageBuilder = createMeshBuilder();
    const arch = buildAllArchitecture(gl, foliageBuilder, navigation.architecture);

    // 5. Build 3D Song gnarled trees, crossed gongbi foliage cards, ridge moss, twin waterfall & mist
    setProgress(90, '点缀松柳 · 烟岚飞瀑、苔点草木与归雁扁舟…');
    await tick();
    const flora = buildFloraAndCards(gl, foliageBuilder, crests, navigation);
    const waterfallMesh = buildWaterfallMesh(gl);
    const mistMesh = buildMistRibbons(gl);
    const birdMesh = buildBirdMesh(gl);
    // Bind the shared silk and mineral texture once, outside the render loop.
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D,cunfaTex);
    for (const program of [pSky,pMountain,pWater,pArch,pFoliage,pWaterfall,pMist]) {
      gl.useProgram(program.program);
      gl.uniform1i(program.uniforms.uBrush,4);
    }
    gl.activeTexture(gl.TEXTURE0);

    // Same projection for the relief, radar, and picking. Include the overview at z=132.
    const mapDepth = 315;
    const miniBg = document.createElement('canvas');
    miniBg.width = 220;
    miniBg.height = 165;
    drawMinimapBackground(miniBg);

    function drawMinimapBackground(c) {
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(c.width,c.height);
      for (let j = 0; j < c.height; j++) {
        const z = -165 + (j + .5) / c.height * mapDepth;
        for (let i = 0; i < c.width; i++) {
          const x = -210 + (i + .5) / c.width * 420;
          const h = navigation.ground(x,z);
          const rgb = h < 0 ? [66,94,90] : h < 4.5 ? [194,152,90] : h < 12 ? [152,138,88]
            : h < 42 ? [56,132,96] : [36,92,138];
          img.data.set([...rgb,255],(j*c.width+i)*4);
        }
      }
      ctx.putImageData(img,0,0);
      const bz = (BRIDGE.z + 165) / mapDepth * c.height;
      ctx.strokeStyle = '#f4e0b4';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo((BRIDGE.xLeft + 210) / 420 * c.width, bz);
      ctx.lineTo((BRIDGE.xRight + 210) / 420 * c.width, bz);
      ctx.stroke();
    }

    // Dynamic gliding wooden boats
    const boats = [
      { path: [[-25, 0, 27], [-3, 0, 22], [22, 0, 26], [-4, 0, 32]], speed: 0.014, t: 0.56, type: 'awning', scale: 1.08 },
      { path: [[-102, 0, 24], [-94, 0, 16], [-87, 0, 26], [-97, 0, 32]], speed: 0.012, t: 0.35, type: 'sail', scale: 1.18 },
      { path: [[130, 0, 53], [145, 0, 48], [161, 0, 54], [143, 0, 62]], speed: 0.013, t: 0.62, type: 'sail', scale: 1.12 },
      { path: [[44, 0, 32], [61, 0, 30], [81, 0, 32], [56, 0, 35]], speed: 0.015, t: 0.20, type: 'fishing', scale: 1.02 },
      { path: [[-36, 0, 55], [-18, 0, 64], [32, 0, 58], [-10, 0, 47]], speed: 0.011, t: 0.78, type: 'awning', scale: 1.05 },
    ];

    // Soaring wild geese flocks
    const wakes = new Float32Array(boats.length * 4);
    const birdFlocks = [
      { cx: 18, y: 66, cz: -46, radius: 52, speed: 0.14, count: 7 },
      { cx: -76, y: 58, cz: -38, radius: 44, speed: -0.11, count: 5 },
    ];

    // Read optional URL params
    const params = new URLSearchParams(window.location.search);
    let navMode = 'fly';
    let currentStage = clamp(parseInt(params.get('stage') || '5', 10) || 5, 1, 5);
    let stageValue = currentStage;
    let moodIdx = Math.max(0, MOODS.findIndex((m) => m.id === params.get('mood')));
    if (moodIdx < 0) moodIdx = 0;

    // Camera state
    const cam = {
      pos: [0, 32, 132],
      yaw: 0,
      fov: 50,
      lens: 50,
      pitch: -0.05,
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
      cam.lens = vista.fov || 50;
      if (instant) {
        cam.fov = cam.lens;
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

    function setNavMode(mode) {
      if (!['fly','walk','boat','tour'].includes(mode)) mode = 'fly';
      if (mode !== navMode) clearInput();
      navMode = document.body.dataset.nav = mode;
      // Free-look takes over the current lens, even halfway through a vista change.
      cam.lens = mode === 'fly' ? cam.fov : 50;
      cam.flyTargetPos = null;
      document.querySelectorAll('.vista-chip.active').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.mode-chip').forEach((el) => el.classList.toggle('active', el.dataset.mode === mode));
      if (mode === 'walk') {
        cam.pos = [-29.0, getBridgeDeckY(-29.0) + 1.85, BRIDGE.z];
        cam.yaw = -Math.PI * 0.5; // Looking east along the cedar planks toward the Cross-Roofed Pavilion & gilded plaque!
        cam.pitch = 0.05;
        captionEl.textContent = '长桥漫步 — 正立于长桥西首杉木桥面之上，WASD 沿桥缓行直入「千里江山」十字水亭。';
        hintEl.textContent = 'WASD 行走 · 拖动环顾 · Shift 疾行 · H 纯享';
      } else if (mode === 'boat') {
        cam.pos = sampleSpline(BOAT_LOOP, boatT, true);
        Object.assign(cam, lookToward(cam.pos, [1, 13, -18]));
        captionEl.textContent = '一叶扁舟 — 泛舟澄江镜波之中，随波缓行览尽青绿倒影与临水村舍，拖动鼠标可 360° 环顾。';
        hintEl.textContent = '拖动 360° 观景 · 空格切换巡游 · H 纯享';
      } else if (mode === 'tour') {
        captionEl.textContent = '自动巡游 — 凌虚御风穿行五境青绿山川，随时拖动鼠标或按 WASD 即可接管视角。';
        hintEl.textContent = '拖动鼠标或按 WASD 接管自由游览 · H 纯享';
      } else {
        captionEl.textContent = '自由飞游 — 拖动环顾四周，WASD 或摇杆移动，E 上升、Q 下降，点击小地图可定位。';
        hintEl.textContent = '拖动环顾 · WASD 飞行 · E 升 Q 降 · 空格巡游';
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
      currentStage = clamp(parseInt(s,10) || 5, 1, 5);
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
      // Draw a native-resolution still even when live rendering is downscaled.
      if (quality < 1) frame(lastTime, true);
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
      const tx = clamp(-210 + u * 420, bounds.west, bounds.east);
      const tz = clamp(-165 + v * mapDepth, bounds.north, bounds.south);
      const groundY = Math.max(0, navigation.surface(tx,tz));
      setNavMode('fly');
      cam.flyTargetPos = [tx, Math.min(126, groundY + 18), tz];
      cam.flyTargetYaw = cam.yaw;
      cam.flyTargetPitch = -0.22;
    });

    const keys = new Set();
    const stick = document.getElementById('stick');
    let look = null, hand = null, liftId = null, strafe = 0, forward = 0, lift = 0;
    function releaseStick() {
      hand = null;
      forward = strafe = 0;
      stick.firstElementChild.style.transform = '';
    }
    function clearInput() {
      keys.clear();
      look = liftId = null;
      lift = 0;
      releaseStick();
      canvas.classList.remove('dragging');
    }
    function takeControl() {
      if (navMode === 'tour') setNavMode('fly');
      if (cam.flyTargetPos || document.querySelector('.vista-chip.active')) {
        cam.flyTargetPos = null;
        if (navMode === 'fly') setNavMode('fly');
      }
    }
    window.addEventListener('blur', clearInput);
    window.addEventListener('pagehide', clearInput);
    document.addEventListener('visibilitychange', clearInput);
    window.addEventListener('keydown', e => {
      if (lost || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (/^(Key[WASDQE]|Arrow(Up|Down|Left|Right))$/.test(e.code)) {
        e.preventDefault();
        if (navMode === 'boat') return;
        takeControl();
        keys.add(e.code);
      } else if (e.key === 'Shift') keys.add(e.code);
      else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) setNavMode(navMode === 'tour' ? 'fly' : 'tour');
      } else if (!e.repeat && e.code === 'KeyH') document.body.classList.toggle('ui-hidden');
      else if (!e.repeat && /^[1-5]$/.test(e.key)) {
        stopStageDemo();
        setStage(e.key);
      }
    });
    window.addEventListener('keyup', e => keys.delete(e.code));

    canvas.addEventListener('pointerdown', e => {
      if (look || e.button !== 0) return;
      look = {id:e.pointerId, x:e.clientX, y:e.clientY};
      canvas.classList.add('dragging');
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (look?.id !== e.pointerId) return;
      const dx = e.clientX - look.x, dy = e.clientY - look.y;
      // A tour takeover clears movement, keep this active pointer for the drag.
      takeControl();
      look = {id:e.pointerId, x:e.clientX, y:e.clientY};
      cam.yaw -= dx * 0.0046;
      cam.pitch = clamp(cam.pitch - dy * 0.0042, -1.2, 1.2);
    });
    function steer(e) {
      if (hand !== e.pointerId) return;
      const r = stick.getBoundingClientRect(), radius = r.width * .32;
      const x = e.clientX - r.left - r.width/2, y = e.clientY - r.top - r.height/2;
      const d = Math.max(radius, Math.hypot(x,y));
      strafe = x/d;
      forward = -y/d;
      stick.firstElementChild.style.transform = 'translate('+strafe*radius+'px,'+(-forward*radius)+'px)';
    }
    stick.addEventListener('pointerdown', e => {
      if (hand !== null) return;
      takeControl();
      stick.setPointerCapture(e.pointerId);
      hand = e.pointerId;
      steer(e);
    });
    stick.addEventListener('pointermove', steer);
    document.querySelectorAll('[data-lift]').forEach(button => {
      button.addEventListener('pointerdown', e => {
        takeControl();
        button.setPointerCapture(e.pointerId);
        liftId = e.pointerId;
        lift = Number(button.dataset.lift);
      });
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) {
      window.addEventListener(event, e => {
        if (look?.id === e.pointerId) {
          look = null;
          canvas.classList.remove('dragging');
        }
        if (hand === e.pointerId) releaseStick();
        if (liftId === e.pointerId) { liftId = null; lift = 0; }
      });
    }
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      if (navMode === 'boat') return;
      takeControl();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewH : 1;
      const step = clamp(-e.deltaY * unit * .045, -6, 6);
      const walking = navMode === 'walk';
      const d = walking ? step : step * Math.cos(cam.pitch);
      navigation.move(cam.pos,-Math.sin(cam.yaw)*d,Math.sin(cam.pitch)*step,-Math.cos(cam.yaw)*d,walking);
    }, { passive: false });

    let quality = 1, viewW = 1280, viewH = 720;
    let budgetTime = 0, budgetFrames = 0, fastTime = 0;
    let reflection = null;
    function sizeBuffer(scale) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
      const w = Math.max(1,Math.floor(viewW*dpr)), h = Math.max(1,Math.floor(viewH*dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        reflection = null;
      }
    }
    function resize() {
      viewW = Math.max(1,window.innerWidth);
      viewH = Math.max(1,window.innerHeight);
      sizeBuffer(quality);
    }
    function adapt(elapsed) {
      if (elapsed <= 0 || elapsed > 1.5 || params.get('quality') === 'full') return;
      budgetTime += elapsed;
      budgetFrames++;
      if (budgetTime < 1.8 || budgetFrames < 5) return;
      const fps = budgetFrames / budgetTime;
      fastTime = fps > 51 ? fastTime + budgetTime : 0;
      if (fps < 27) quality = Math.max(.58, quality - (fps < 15 ? .3 : .15));
      if (fastTime > 7) { quality = Math.min(1, quality + .1); fastTime = 0; }
      budgetFrames = budgetTime = 0;
    }
    window.addEventListener('resize', resize);
    resize();

    // Initialize default stage first, then vista so poetic opening caption wins!
    setStage(currentStage);
    stageValue = currentStage;
    const initVista = VISTAS.find((v) => v.id === params.get('vista')) || VISTAS[0];
    setNavMode(params.get('mode'));
    if (navMode === 'fly') applyVista(initVista, true);
    updateMoodLabel();
    if (params.get('ui') === '0') document.body.classList.add('ui-hidden');

    // Automation hook for headless Chrome visual verification
    if (lost) return;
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
        if (m === 'boat') boatT = 0.26;
        setNavMode(m);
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
        return { navMode, mood: MOODS[moodIdx].id, stage: currentStage, pos: cam.pos.slice(),
          yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov, flying: !!cam.flyTargetPos, tourT, boatT, quality,
          surface: navigation.surface(cam.pos[0], cam.pos[2]) };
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
      skySunDir: MOODS[moodIdx].skySunDir.slice(),
      sunDir: MOODS[moodIdx].sunDir.slice(),
      lightTint: MOODS[moodIdx].lightTint.slice(),
      shadowTint: MOODS[moodIdx].shadowTint.slice(),
      mistDensity: MOODS[moodIdx].mistDensity,
      nightMode: MOODS[moodIdx].nightMode,
    };

    let lastTime = performance.now();
    const startTime = lastTime;
    document.addEventListener('visibilitychange', () => {
      lastTime = performance.now();
      budgetTime = budgetFrames = fastTime = 0;
    });

    // Unified world rendering helper — called for BOTH Planar Water Reflection Pass & Main Screen Pass!
    function renderWorldPass(vp, invVP, eyePos, clipY, tSec, boatMats, birdMats, wheelMat, drawTransparent) {
      const frustum = SceneChunks.fromMatrix(vp);
      gl.clearColor(curMood.skyHorizon[0], curMood.skyHorizon[1], curMood.skyHorizon[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Aged Silk Sky Dome with Glowing Antique Sun/Moon Disk
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(pSky.program);
      gl.uniformMatrix4fv(pSky.uniforms.uInvVP, false, invVP);
      gl.uniform3fv(pSky.uniforms.uCamPos, eyePos);
      gl.uniform3fv(pSky.uniforms.uSunDir, curMood.skySunDir);
      gl.uniform3fv(pSky.uniforms.uSkyTop, curMood.skyTop);
      gl.uniform3fv(pSky.uniforms.uSkyMid, curMood.skyMid);
      gl.uniform3fv(pSky.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pSky.uniforms.uSunColor, curMood.sunColor);
      gl.uniform1f(pSky.uniforms.uTime, tSec);
      gl.bindVertexArray(skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2. Sculpted Bump-Mapped Northern Song Mountains, Valleys & Distant Horizon Peaks
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(pMountain.program);
      gl.uniformMatrix4fv(pMountain.uniforms.uVP, false, vp);
      gl.uniform3fv(pMountain.uniforms.uCamPos, eyePos);
      gl.uniform3fv(pMountain.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pMountain.uniforms.uSilkBase, curMood.silkBase);
      gl.uniform3fv(pMountain.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pMountain.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pMountain.uniforms.uLightTint, curMood.lightTint);
      gl.uniform3fv(pMountain.uniforms.uShadowTint, curMood.shadowTint);
      gl.uniform1f(pMountain.uniforms.uStage, stageValue);
      gl.uniform1f(pMountain.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pMountain.uniforms.uNightMode, curMood.nightMode);
      gl.uniform1f(pMountain.uniforms.uClipY, clipY);
      drawMesh(gl, terrainMesh, frustum);
      drawMesh(gl, peaksMesh, frustum);

      // 3. Textured Gongbi Song Architecture, Gnarled Tree Trunks, Spinning Waterwheel, Boats & Birds
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pArch.program);
      gl.uniformMatrix4fv(pArch.uniforms.uVP, false, vp);
      gl.uniformMatrix4fv(pArch.uniforms.uModel, false, ID_MAT);
      gl.uniform3fv(pArch.uniforms.uCamPos, eyePos);
      gl.uniform3fv(pArch.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pArch.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pArch.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pArch.uniforms.uLightTint, curMood.lightTint);
      gl.uniform3fv(pArch.uniforms.uShadowTint, curMood.shadowTint);
      gl.uniform1f(pArch.uniforms.uStage, stageValue);
      gl.uniform1f(pArch.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pArch.uniforms.uNightMode, curMood.nightMode);
      gl.uniform1f(pArch.uniforms.uTime, tSec);
      gl.uniform1f(pArch.uniforms.uClipY, clipY);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, archAtlas);
      gl.uniform1i(pArch.uniforms.uArchAtlas, 0);

      drawMesh(gl, arch.staticMesh, frustum);
      drawMesh(gl, flora.trunksMesh, frustum);

      // 24-Spoke Spinning Waterwheel
      gl.uniformMatrix4fv(pArch.uniforms.uModel, false, wheelMat);
      drawMesh(gl, arch.waterwheelMesh);

      // Gliding Song Boats
      for (let i = 0; i < boatMats.length; i++) {
        gl.uniformMatrix4fv(pArch.uniforms.uModel, false, boatMats[i].mat);
        drawMesh(gl, arch.boatMeshes[boatMats[i].type]);
      }

      // Soaring Wild Geese
      for (let i = 0; i < birdMats.length; i++) {
        gl.uniformMatrix4fv(pArch.uniforms.uModel, false, birdMats[i]);
        drawMesh(gl, birdMesh);
      }

      // 4. Crisp Alpha-Cutout Gongbi Botanical Foliage Cards, Mountain Ridge Moss, Reeds, Plaques & Travellers
      gl.disable(gl.BLEND);
      gl.useProgram(pFoliage.program);
      gl.uniformMatrix4fv(pFoliage.uniforms.uVP, false, vp);
      gl.uniform3fv(pFoliage.uniforms.uCamPos, eyePos);
      gl.uniform3fv(pFoliage.uniforms.uSunDir, curMood.sunDir);
      gl.uniform3fv(pFoliage.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pFoliage.uniforms.uSkyHorizon, curMood.skyHorizon);
      gl.uniform3fv(pFoliage.uniforms.uLightTint, curMood.lightTint);
      gl.uniform3fv(pFoliage.uniforms.uShadowTint, curMood.shadowTint);
      gl.uniform1f(pFoliage.uniforms.uStage, stageValue);
      gl.uniform1f(pFoliage.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pFoliage.uniforms.uNightMode, curMood.nightMode);
      gl.uniform1f(pFoliage.uniforms.uTime, tSec);
      gl.uniform1f(pFoliage.uniforms.uClipY, clipY);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, foliageAtlas);
      gl.uniform1i(pFoliage.uniforms.uFoliageAtlas, 0);
      drawMesh(gl, flora.foliageMesh, frustum);

      // Optional Waterfall & Mist ribbons inside the reflection pass too!
      if (drawTransparent) {
        renderWaterfallsAndMist(vp, eyePos, clipY, tSec);
      }
    }

    function renderWaterfallsAndMist(vp, eyePos, clipY, tSec) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);

      gl.useProgram(pWaterfall.program);
      gl.uniformMatrix4fv(pWaterfall.uniforms.uVP, false, vp);
      gl.uniform1f(pWaterfall.uniforms.uTime, tSec);
      gl.uniform1f(pWaterfall.uniforms.uStage, stageValue);
      gl.uniform3fv(pWaterfall.uniforms.uMistColor, curMood.mistColor);
      gl.uniform1f(pWaterfall.uniforms.uNightMode, curMood.nightMode);
      gl.uniform1f(pWaterfall.uniforms.uClipY, clipY);
      drawMesh(gl, waterfallMesh);

      gl.useProgram(pMist.program);
      gl.uniformMatrix4fv(pMist.uniforms.uVP, false, vp);
      gl.uniform1f(pMist.uniforms.uTime, tSec);
      gl.uniform1f(pMist.uniforms.uStage, stageValue);
      gl.uniform3fv(pMist.uniforms.uMistColor, curMood.mistColor);
      gl.uniform3fv(pMist.uniforms.uCamPos, eyePos);
      gl.uniform1f(pMist.uniforms.uMistDensity, curMood.mistDensity);
      gl.uniform1f(pMist.uniforms.uClipY, clipY);
      drawMesh(gl, mistMesh);

      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    function frame(now, still = false) {
      if (lost) return;
      const elapsed = Math.max(0, (now - lastTime) / 1000);
      if (!still) adapt(elapsed);
      sizeBuffer(still ? 1 : quality);
      const dt = Math.min(.1, elapsed);
      const routeStep = Math.min(.35, elapsed);
      lastTime = now;
      const tSec = (now - startTime) / 1000;

      // Smoothly transition lighting mood & 5-stage pigment uniform
      const tgtM = MOODS[moodIdx];
      const me = 1 - Math.exp(-3.5 * dt);
      for (const k of ['skyTop', 'skyMid', 'skyHorizon', 'silkBase', 'mistColor', 'sunColor', 'skySunDir', 'sunDir', 'lightTint', 'shadowTint']) {
        curMood[k][0] = lerp(curMood[k][0], tgtM[k][0], me);
        curMood[k][1] = lerp(curMood[k][1], tgtM[k][1], me);
        curMood[k][2] = lerp(curMood[k][2], tgtM[k][2], me);
      }
      curMood.mistDensity = lerp(curMood.mistDensity, tgtM.mistDensity, me);
      curMood.nightMode = lerp(curMood.nightMode, tgtM.nightMode, me);
      stageValue = lerp(stageValue, currentStage, 1 - Math.exp(-4.5 * dt));

      // Update camera depending on active navigation mode
      if (navMode === 'tour') {
        tourT = (tourT + routeStep * 0.014) % 1;
        cam.pos = sampleSpline(TOUR_POS, tourT, true);
        const look = sampleSpline(TOUR_LOOK, tourT, true);
        const a = lookToward(cam.pos, look);
        cam.yaw = a.yaw;
        cam.pitch = a.pitch;
      } else if (navMode === 'boat') {
        boatT = (boatT + routeStep * 0.012) % 1;
        const p = sampleSpline(BOAT_LOOP, boatT, true);
        cam.pos[0] = p[0];
        cam.pos[1] = 2.5 + Math.sin(tSec * 1.35) * 0.12;
        cam.pos[2] = p[2];
      } else if (cam.flyTargetPos) {
        const e = 1 - Math.exp(-4.2 * dt);
        cam.pos = v3.lerp(cam.pos, cam.flyTargetPos, e);
        cam.pos[1] = Math.max(cam.pos[1], navigation.flyFloor(cam.pos[0],cam.pos[2]));
        let dy = cam.flyTargetYaw - cam.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        cam.yaw += dy * e;
        cam.pitch = lerp(cam.pitch, cam.flyTargetPitch, e);
        if (v3.len(v3.sub(cam.pos, cam.flyTargetPos)) < 0.25) {
          cam.pos = cam.flyTargetPos;
          cam.yaw = cam.flyTargetYaw;
          cam.pitch = cam.flyTargetPitch;
          cam.flyTargetPos = null;
        }
      } else {
        const walking = navMode === 'walk';
        const fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const speed = (walking ? (fast ? 18 : 10) : (fast ? 46 : 24)) * dt;
        const f = forward + (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown'));
        const r = strafe + (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft'));
        const y = walking ? 0 : clamp(lift + keys.has('KeyE') - keys.has('KeyQ'), -1, 1);
        const d = speed / Math.max(1, Math.hypot(r,f));
        const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
        if (f || r || y || !walking) {
          navigation.move(cam.pos,(r*c-f*s)*d,y*speed*.72,(-r*s-f*c)*d,walking);
        }
      }

      // Precompute dynamic model transforms once for both reflection & main passes
      const wp = arch.waterwheelPos;
      const wheelMat = buildModelMatrix(wp[0], wp[1], wp[2], 0, 1.0, -tSec * 0.72);

      const boatMats = [];
      for (let i = 0; i < boats.length; i++) {
        const bt = boats[i];
        const u = (bt.t + tSec * bt.speed) % 1;
        const p = sampleSpline(bt.path, u, true);
        const p1 = sampleSpline(bt.path, (u + .997) % 1, true);
        const p2 = sampleSpline(bt.path, (u + .003) % 1, true);
        const heading = Math.atan2(-(p2[2] - p1[2]), p2[0] - p1[0]);
        wakes[4*i]=p[0]; wakes[4*i+1]=p[2];
        wakes[4*i+2]=Math.cos(heading); wakes[4*i+3]=-Math.sin(heading);
        const bob = Math.sin(tSec * 1.6 + i * 2.1) * 0.08;
        boatMats.push({ type: bt.type, mat: buildModelMatrix(p[0], bob, p[2], heading, bt.scale) });
      }

      const birdMats = [];
      for (let f = 0; f < birdFlocks.length; f++) {
        const fl = birdFlocks[f];
        const ang = tSec * fl.speed;
        for (let i = 0; i < fl.count; i++) {
          const offsetA = ang - i * 0.08;
          const bx = fl.cx + Math.cos(offsetA) * fl.radius + (i % 3) * 2.5;
          const bz = fl.cz + Math.sin(offsetA) * (fl.radius * 0.55);
          const by = fl.y + Math.sin(tSec * 1.4 + i) * 1.2 + Math.abs(i - fl.count * 0.5) * 0.7;
          const hAng = Math.atan2(-Math.cos(offsetA), Math.sin(offsetA) * (fl.speed >= 0 ? 1 : -1));
          birdMats.push(buildModelMatrix(bx, by, bz, hAng, 0.95));
        }
      }

      // Compute main camera matrices
      const lookDir = [
        -Math.sin(cam.yaw) * Math.cos(cam.pitch),
        Math.sin(cam.pitch),
        -Math.cos(cam.yaw) * Math.cos(cam.pitch),
      ];
      const target = v3.add(cam.pos, lookDir);
      const aspect = viewW / Math.max(1, viewH);
      cam.fov = lerp(cam.fov,cam.lens,1-Math.exp(-4.2*dt));
      const fov = cam.fov / Math.min(1,Math.max(.782,Math.sqrt(aspect)));
      const proj = m4.perspective(fov * Math.PI / 180, aspect, 0.4, 860);
      const view = m4.lookAt(cam.pos, target, [0, 1, 0]);
      const vp = m4.multiply(proj, view);
      const invVP = m4.invert(vp);

      // Reproject the last mirror view between updates. Always
      // use the matrix belonging to the texture. Refresh on a turn or teleport.
      if (still || !reflection || tSec-reflection.time >= (quality>.71?.028:.15) ||
          Math.abs(cam.yaw-reflection.yaw)+Math.abs(cam.pitch-reflection.pitch) > .042 ||
          Math.abs(cam.fov-reflection.fov)>.55 || v3.len(v3.sub(cam.pos,reflection.pos)) > 1.8) {
        const eye = [cam.pos[0], -cam.pos[1], cam.pos[2]];
        const aim = [target[0], -target[1], target[2]];
        const mirror = m4.multiply(proj,m4.lookAt(eye,aim,[0,1,0]));
        gl.bindFramebuffer(gl.FRAMEBUFFER, reflFbo.fbo);
        gl.viewport(0, 0, reflFbo.width, reflFbo.height);
        renderWorldPass(mirror,m4.invert(mirror),eye,-.15,tSec,boatMats,birdMats,wheelMat,true);
        reflection = {vp:mirror,pos:cam.pos.slice(),yaw:cam.yaw,pitch:cam.pitch,fov:cam.fov,time:tSec};
      }

      // === PASS 2: Render Full-Resolution Main Viewport ===
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      renderWorldPass(vp, invVP, cam.pos, -999.0, tSec, boatMats, birdMats, wheelMat, false);

      // === PASS 3: Render Planar-Reflected Mirror-Jade River Water ===
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.useProgram(pWater.program);
      gl.uniform4fv(pWater.uniforms['uBoats[0]'],wakes);
      gl.uniformMatrix4fv(pWater.uniforms.uVP, false, vp);
      gl.uniformMatrix4fv(pWater.uniforms.uReflVP, false, reflection.vp);
      gl.uniform3fv(pWater.uniforms.uCamPos, cam.pos);
      gl.uniform3fv(pWater.uniforms.uSunDir, curMood.skySunDir);
      gl.uniform3fv(pWater.uniforms.uSkyHorizon, curMood.skyHorizon);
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
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, reflFbo.tex);
      gl.uniform1i(pWater.uniforms.uReflectTex, 1);
      drawMesh(gl, waterMesh);

      // === PASS 4: Transparent Twin-Strand Waterfall, Stepped Weir Rapids & Silky Valley Mist ===
      renderWaterfallsAndMist(vp, cam.pos, -999.0, tSec);

      // Update live radar minimap
      const mw = miniCanvas.width, mh = miniCanvas.height;
      miniCtx.drawImage(miniBg, 0, 0, mw, mh);
      const px = clamp(((cam.pos[0] + 210) / 420) * mw, 4, mw - 4);
      const pz = clamp(((cam.pos[2] + 165) / mapDepth) * mh, 4, mh - 4);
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

      if (!still) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', () => init().catch(error => {
    console.warn('WebGL2 initialization failed', error);
    showWebGLError('图形初始化失败，请检查硬件加速设置或切换到古卷。');
  }));
})(window);
