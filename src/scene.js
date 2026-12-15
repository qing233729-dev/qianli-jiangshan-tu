// Master composition v2 & 5-stage layered scroll renderer + 60fps living atmosphere overlay
(function (global) {
  'use strict';

  const SCROLL_W = 4400;
  const SCROLL_H = 1280;

  const CHAPTERS = [
    {
      id: 'opening',
      name: '一 · 渔村沙汀',
      en: 'Fishing Village & Dip-Net',
      focusX: 3925,
      focusY: 755,
      zoom: 1.12,
      caption: '卷首平坡缓起，赭石沙汀探入澄江，古松垂柳与双勾夹叶树掩映竹篱茅舍，临水竹架渔罾与木栈码头相映成趣。',
    },
    {
      id: 'main-peak',
      name: '二 · 主峰飞瀑',
      en: 'Main Peak, Waterfall & Pagoda',
      focusX: 3045,
      focusY: 575,
      zoom: 1.0,
      caption: '主峰雄峙云端，山巅远树苍茫，峭壁斧劈与坡陀披麻相参；三叠飞瀑绕卧石汇作山涧清溪，半山招提与五层古塔隐现松岚。',
    },
    {
      id: 'long-bridge',
      name: '三 · 长桥水亭',
      en: 'Iconic Long Bridge & Pavilion',
      focusX: 2225,
      focusY: 745,
      zoom: 1.18,
      caption: '全卷最具代表性的长桥跨水名场面：桥头木坊接村径，桥心十字重檐水亭倒映澄波，携琴、执伞、挑担旅人往来其上。',
    },
    {
      id: 'layered-peaks',
      name: '四 · 叠嶂飞阁',
      en: 'Layered Ridges & Watermill',
      focusX: 1410,
      focusY: 655,
      zoom: 1.05,
      caption: '层峦叠嶂斜向深远推进，溪畔水磨坊与临水垂柳相连，策杖高士行过拱桥，山腰飞阁俯瞰万顷烟波。',
    },
    {
      id: 'distant-water',
      name: '五 · 烟波远岫',
      en: 'Tranquil River & Colophon',
      focusX: 520,
      focusY: 700,
      zoom: 1.0,
      caption: '平远收束全卷：江面豁然开阔，石青远岫如黛浮于云气之上，远帆点点，卷尾墨题与朱白印章留白尽得宋画余韵。',
    },
  ];

  function createLayerCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { canvas: c, ctx: c.getContext('2d') };
  }

  async function buildScrollLayers(seed, onProgress) {
    const { createRNG } = global.QLJS.prng;
    const { createMineralGrainCanvas } = global.QLJS.palette;
    const { renderSilkLayer } = global.QLJS.silk;
    const { renderMountainRange, renderSandbar, renderWaterfall, renderMountainStream } = global.QLJS.mountain;
    const { drawWillow, renderTreeGrove, renderShoreRocks, renderReeds, renderRiverWater, renderMistBand } = global.QLJS.nature;
    const {
      renderIconicLongBridge,
      renderWatersideGallery,
      renderBoatDock,
      renderDipNet,
      renderVillageCluster,
      renderMountainPavilion,
      renderMountainPath,
      renderArchedFootbridge,
      drawBoat,
      renderInscription,
      renderSeal,
    } = global.QLJS.architecture;

    const tick = (pct, label) =>
      new Promise((resolve) => {
        if (onProgress) onProgress(pct, label);
        setTimeout(resolve, 16);
      });

    const silkL = createLayerCanvas(SCROLL_W, SCROLL_H);
    const inkL = createLayerCanvas(SCROLL_W, SCROLL_H);
    const ochreL = createLayerCanvas(SCROLL_W, SCROLL_H);
    const greenL = createLayerCanvas(SCROLL_W, SCROLL_H);
    const blueL = createLayerCanvas(SCROLL_W, SCROLL_H);
    const detailL = createLayerCanvas(SCROLL_W, SCROLL_H);
    const mistL = createLayerCanvas(SCROLL_W, SCROLL_H);

    const layers = {
      silk: silkL.ctx,
      ink: inkL.ctx,
      ochre: ochreL.ctx,
      green: greenL.ctx,
      blue: blueL.ctx,
      detail: detailL.ctx,
      mist: mistL.ctx,
    };

    const grainCanvas = createMineralGrainCanvas(seed + 777, 160);
    const grainPattern = greenL.ctx.createPattern(grainCanvas, 'repeat');

    // STAGE 1: Aged Silk Substrate
    await tick(10, '铺陈古绢 · 经纬包浆…');
    renderSilkLayer(layers.silk, SCROLL_W, SCROLL_H, seed);

    // STAGE 2: River Wash & Far Horizon Rolling Azurite Ridges
    await tick(24, '淡墨远岫 · 烟波平远…');
    renderRiverWater(layers, SCROLL_W, SCROLL_H, seed);

    renderMountainRange(
      layers,
      {
        seed: seed + 11,
        depth: 'far',
        xStart: -40,
        xEnd: 1320,
        baseY: 685,
        mistBase: 105,
        roughness: 0.65,
        peaks: [
          { x: 220, y: 505, w: 320, flat: true, skew: -0.15 },
          { x: 540, y: 425, w: 360, flat: true, skew: 0.12 },
          { x: 890, y: 465, w: 340, flat: true, skew: -0.1 },
          { x: 1140, y: 515, w: 260, skew: 0.2 },
        ],
      },
      grainPattern
    );

    renderMountainRange(
      layers,
      {
        seed: seed + 22,
        depth: 'far',
        xStart: 1460,
        xEnd: 3020,
        baseY: 665,
        mistBase: 110,
        roughness: 0.72,
        peaks: [
          { x: 1810, y: 430, w: 310, flat: true, skew: -0.16 },
          { x: 2150, y: 345, w: 370, flat: true, skew: 0.1, isHero: true },
          { x: 2495, y: 405, w: 340, flat: true, skew: -0.12 },
          { x: 2810, y: 455, w: 290, skew: 0.18 },
        ],
      },
      grainPattern
    );

    renderMountainRange(
      layers,
      {
        seed: seed + 33,
        depth: 'far',
        xStart: 3260,
        xEnd: 4440,
        baseY: 675,
        mistBase: 100,
        roughness: 0.68,
        peaks: [
          { x: 3560, y: 425, w: 340, flat: true, skew: -0.15 },
          { x: 3910, y: 465, w: 360, flat: true, skew: 0.15 },
          { x: 4220, y: 535, w: 280, skew: 0.2 },
        ],
      },
      grainPattern
    );

    renderMistBand(layers.mist, { x0: 20, x1: 1280, y: 645, height: 120, alpha: 0.6, puffs: 22, seed: seed + 401 });
    renderMistBand(layers.mist, { x0: 1580, x1: 2880, y: 615, height: 130, alpha: 0.68, puffs: 24, bright: true, seed: seed + 402 });
    renderMistBand(layers.mist, { x0: 3360, x1: 4380, y: 645, height: 110, alpha: 0.56, puffs: 20, seed: seed + 403 });

    // STAGE 3: Rear-Mid & Primary Monumental Song Mountain Ranges
    await tick(48, '勾皴主峰 · 赭绿青叠染与山巅远树…');

    renderMountainRange(
      layers,
      {
        seed: seed + 41,
        depth: 'mid',
        xStart: 520,
        xEnd: 1740,
        baseY: 825,
        mistBase: 68,
        roughness: 0.85,
        lightDir: -1,
        peaks: [
          { x: 820, y: 475, w: 310, flat: true, skew: -0.18, lean: -0.2 },
          { x: 1110, y: 315, w: 340, flat: true, skew: -0.08, lean: -0.14, isHero: true },
          { x: 1450, y: 410, w: 320, flat: true, skew: 0.15, lean: 0.18 },
        ],
      },
      grainPattern
    );

    const leftMidProfile = renderMountainRange(
      layers,
      {
        seed: seed + 44,
        depth: 'mid',
        xStart: 780,
        xEnd: 2040,
        baseY: 875,
        mistBase: 48,
        roughness: 0.92,
        lightDir: -1,
        peaks: [
          { x: 1030, y: 500, w: 285, flat: true, skew: -0.2, lean: -0.22 },
          { x: 1315, y: 245, w: 350, flat: true, skew: 0.1, lean: 0.18, isHero: true },
          { x: 1610, y: 415, w: 320, flat: true, skew: 0.18, lean: 0.24 },
          { x: 1845, y: 610, w: 260, skew: 0.22, lean: 0.2 },
        ],
      },
      grainPattern
    );

    renderMountainRange(
      layers,
      {
        seed: seed + 51,
        depth: 'mid',
        xStart: 2580,
        xEnd: 4180,
        baseY: 845,
        mistBase: 72,
        roughness: 0.85,
        lightDir: -1,
        peaks: [
          { x: 2880, y: 315, w: 340, flat: true, skew: -0.12, lean: -0.16 },
          { x: 3480, y: 305, w: 360, flat: true, skew: 0.16, lean: 0.22, isHero: true },
          { x: 3860, y: 510, w: 340, flat: true, skew: 0.24, lean: 0.24 },
        ],
      },
      grainPattern
    );

    const mainPeakProfile = renderMountainRange(
      layers,
      {
        seed: seed + 55,
        depth: 'mid',
        xStart: 2420,
        xEnd: 3920,
        baseY: 895,
        mistBase: 42,
        roughness: 0.96,
        lightDir: -1,
        peaks: [
          { x: 2710, y: 355, w: 305, flat: true, skew: -0.18, lean: -0.22, isHero: true },
          { x: 3060, y: 175, w: 395, flat: true, skew: 0.08, lean: 0.16, isHero: true },
          { x: 3410, y: 335, w: 345, flat: true, skew: 0.18, lean: 0.24, isHero: true },
          { x: 3710, y: 555, w: 290, skew: 0.25, lean: 0.22 },
        ],
      },
      grainPattern
    );

    // Three-tier splitting waterfall anchored inside the actual mountain gorge
    const wfX = 2855;
    const saddleY = mainPeakProfile.getTopYAt(wfX);
    const waterfallMeta = renderWaterfall(layers, {
      seed: seed + 56,
      x: wfX,
      yTop: Math.max(465, saddleY + 54),
      yBot: 832,
      width: 22,
      tiers: 3,
    });

    renderMistBand(layers.mist, { x0: 660, x1: 1880, y: 785, height: 88, alpha: 0.44, puffs: 18, seed: seed + 410 });
    renderMistBand(layers.mist, { x0: 1810, x1: 2640, y: 710, height: 96, alpha: 0.5, puffs: 18, bright: true, seed: seed + 411 });
    renderMistBand(layers.mist, { x0: 2750, x1: 3740, y: 805, height: 85, alpha: 0.44, puffs: 18, bright: true, seed: seed + 412 });

    // STAGE 4: Foreground Peninsulas, Rolling Foothills & Winding Song Spits
    await tick(68, '近坡沙汀 · 矾头矶石…');

    renderMountainRange(
      layers,
      {
        seed: seed + 66,
        depth: 'near',
        xStart: -40,
        xEnd: 540,
        baseY: 1090,
        mistBase: 0,
        roughness: 0.82,
        peaks: [
          { x: 135, y: 815, w: 255, flat: true, skew: -0.1, lean: 0.18 },
          { x: 345, y: 925, w: 235, flat: true, skew: 0.22, lean: 0.22 },
        ],
      },
      grainPattern
    );
    renderSandbar(layers, { x: 430, y: 1072, rx: 195, ry: 34, greenCap: true, skew: 0.4, seed: seed + 67 });

    renderMountainRange(
      layers,
      {
        seed: seed + 77,
        depth: 'near',
        xStart: 1120,
        xEnd: 1940,
        baseY: 932,
        mistBase: 0,
        roughness: 0.8,
        peaks: [
          { x: 1385, y: 705, w: 275, flat: true, skew: -0.15, lean: -0.15 },
          { x: 1685, y: 755, w: 270, flat: true, skew: 0.2, lean: 0.18 },
        ],
      },
      grainPattern
    );
    renderSandbar(layers, { x: 1785, y: 904, rx: 185, ry: 34, greenCap: true, skew: 0.3, seed: seed + 78 });
    renderSandbar(layers, { x: 1355, y: 932, rx: 175, ry: 28, greenCap: true, skew: -0.35, seed: seed + 79 });

    renderMountainRange(
      layers,
      {
        seed: seed + 88,
        depth: 'near',
        xStart: 2510,
        xEnd: 3340,
        baseY: 948,
        mistBase: 0,
        roughness: 0.82,
        peaks: [
          { x: 2745, y: 760, w: 265, flat: true, skew: -0.18, lean: -0.14 },
          { x: 3065, y: 735, w: 295, flat: true, skew: 0.16, lean: 0.18 },
        ],
      },
      grainPattern
    );
    renderSandbar(layers, { x: 2675, y: 906, rx: 180, ry: 34, greenCap: true, skew: -0.25, seed: seed + 89 });
    renderSandbar(layers, { x: 3130, y: 952, rx: 205, ry: 34, greenCap: true, skew: 0.3, seed: seed + 90 });

    renderMountainRange(
      layers,
      {
        seed: seed + 99,
        depth: 'near',
        xStart: 3360,
        xEnd: 4290,
        baseY: 962,
        mistBase: 0,
        roughness: 0.78,
        peaks: [
          { x: 3655, y: 715, w: 295, flat: true, skew: -0.14, lean: -0.15 },
          { x: 3965, y: 795, w: 285, flat: true, skew: 0.22, lean: 0.22 },
        ],
      },
      grainPattern
    );
    renderSandbar(layers, { x: 3600, y: 958, rx: 195, ry: 34, greenCap: true, skew: -0.2, seed: seed + 100 });
    renderSandbar(layers, { x: 3945, y: 956, rx: 215, ry: 36, greenCap: true, skew: 0.25, seed: seed + 101 });
    renderSandbar(layers, { x: 4195, y: 946, rx: 135, ry: 22, greenCap: false, skew: 0.4, seed: seed + 102 });

    renderSandbar(layers, { x: 1090, y: 1255, rx: 320, ry: 62, greenCap: true, skew: 0.2, seed: seed + 103 });
    renderSandbar(layers, { x: 3260, y: 1260, rx: 360, ry: 66, greenCap: true, skew: -0.22, seed: seed + 104 });

    // STAGE 5: Gongbi Architecture, Storytelling Vignettes, Flora, Colophon & Seals
    await tick(86, '工笔界画 · 长桥水榭、古塔渔罾与松柳夹叶…');

    const dctx = layers.detail;
    const willowRng = createRNG(seed + 711);

    // Winding mountain brook emerging from waterfall cove into the river bay (山涧清溪)
    renderMountainStream(
      dctx,
      [
        { x: 2862, y: 838 },
        { x: 2854, y: 874 },
        { x: 2882, y: 904 },
        { x: 2905, y: 932 },
        { x: 2888, y: 958 },
      ],
      12,
      24
    );

    // Grounded shoreline paths
    renderMountainPath(
      dctx,
      [
        { x: 1620, y: 904 },
        { x: 1715, y: 892 },
        { x: 1820, y: 886 },
        { x: 1882, y: 878 },
      ],
      6.0
    );
    renderMountainPath(
      dctx,
      [
        { x: 2574, y: 878 },
        { x: 2645, y: 890 },
        { x: 2745, y: 898 },
        { x: 2825, y: 888 },
      ],
      6.0
    );
    renderMountainPath(
      dctx,
      [
        { x: 3665, y: 944 },
        { x: 3765, y: 938 },
        { x: 3895, y: 942 },
        { x: 4035, y: 945 },
      ],
      5.5
    );

    // Hillside temple with 5-story Song timber pagoda + left viewing pavilions
    const templeY = Math.max(540, mainPeakProfile.getTopYAt(3245) + 185);
    renderMountainPavilion(dctx, { x: 3238, y: templeY, scale: 1.05, isTemple: true, hasPagoda: true });

    const leftPavY = Math.max(555, leftMidProfile.getTopYAt(1475) + 175);
    renderMountainPavilion(dctx, { x: 1475, y: leftPavY, scale: 0.92, isTemple: false });

    renderMountainPavilion(dctx, { x: 215, y: 895, scale: 0.96, isTemple: false });

    // Pine & jiaye groves framing hillside monasteries and cliff saddles
    renderTreeGrove(dctx, { x: 3162, y: templeY + 12, spreadX: 52, spreadY: 16, count: 7, scale: 0.78, pineRatio: 0.6, jiayeRatio: 0.25, seed: seed + 201 });
    renderTreeGrove(dctx, { x: 3328, y: templeY + 16, spreadX: 52, spreadY: 16, count: 6, scale: 0.76, pineRatio: 0.58, jiayeRatio: 0.24, seed: seed + 202 });
    renderTreeGrove(dctx, { x: 2985, y: 762, spreadX: 85, spreadY: 20, count: 8, scale: 0.92, pineRatio: 0.45, jiayeRatio: 0.28, autumnRatio: 0.22, seed: seed + 203 });
    renderTreeGrove(dctx, { x: 1418, y: leftPavY + 12, spreadX: 56, spreadY: 16, count: 7, scale: 0.76, pineRatio: 0.6, seed: seed + 204 });
    renderTreeGrove(dctx, { x: 1545, y: 735, spreadX: 78, spreadY: 20, count: 7, scale: 0.88, pineRatio: 0.42, jiayeRatio: 0.28, autumnRatio: 0.22, seed: seed + 205 });

    // THE ICONIC CENTERPIECE: Long Trestle Bridge, Cross-Pavilion, Bridgehead Gates & Storytelling Travellers
    renderIconicLongBridge(dctx, {
      seed: seed + 301,
      xLeft: 1880,
      xRight: 2576,
      yDeck: 874,
      pavX: 2226,
      waterY: 904,
    });

    // Left bridgehead village, watermill & boat landing dock
    renderVillageCluster(dctx, {
      seed: seed + 310,
      x: 1750,
      y: 876,
      scale: 0.96,
      houses: 4,
      style: 'mixed',
      hasCourtyardWall: true,
      hasWaterwheel: true,
    });
    renderBoatDock(dctx, 1695, 922, 48, -1);
    renderArchedFootbridge(dctx, 1515, 916, 1605, 908, 16);

    // Right bridgehead market village + overhanging Waterside Stilt Gallery (临水长廊水榭)
    renderVillageCluster(dctx, {
      seed: seed + 311,
      x: 2678,
      y: 880,
      scale: 0.98,
      houses: 4,
      style: 'mixed',
      hasCourtyardWall: true,
      hasWaterwheel: false,
    });
    renderWatersideGallery(dctx, { x: 2778, y: 902, waterY: 936, scale: 0.92, dir: 1 });
    renderArchedFootbridge(dctx, 2852, 908, 2912, 912, 11);

    // Opening eastern fishing village cottages w/ bamboo fences, jetty & classic bamboo dip-net (临水渔罾!)
    renderVillageCluster(dctx, {
      seed: seed + 312,
      x: 3745,
      y: 924,
      scale: 1.0,
      houses: 4,
      style: 'thatch',
      hasCourtyardWall: false,
      hasBambooFence: true,
    });
    renderVillageCluster(dctx, {
      seed: seed + 313,
      x: 4018,
      y: 932,
      scale: 0.92,
      houses: 3,
      style: 'mixed',
      hasCourtyardWall: true,
    });
    renderBoatDock(dctx, 3892, 970, 44, 1);
    renderDipNet(dctx, 4156, 956, 1.05, 1);

    // Graceful waterside weeping willows (临水垂柳) framing coves & bridgeheads
    drawWillow(dctx, 1632, 912, 0.95, 1, willowRng);
    drawWillow(dctx, 1858, 888, 0.9, 1, willowRng);
    drawWillow(dctx, 2608, 892, 0.92, -1, willowRng);
    drawWillow(dctx, 3668, 950, 0.96, -1, willowRng);
    drawWillow(dctx, 3966, 956, 0.92, 1, willowRng);

    // Rich shoreline pine, dotted-leaf & double-outline jiaye tree groves
    renderTreeGrove(dctx, { x: 145, y: 905, spreadX: 68, spreadY: 18, count: 7, scale: 1.02, pineRatio: 0.65, jiayeRatio: 0.2, seed: seed + 210 });
    renderTreeGrove(dctx, { x: 335, y: 1030, spreadX: 82, spreadY: 18, count: 7, scale: 1.06, pineRatio: 0.45, jiayeRatio: 0.3, autumnRatio: 0.22, seed: seed + 211 });
    renderTreeGrove(dctx, { x: 1375, y: 905, spreadX: 78, spreadY: 16, count: 8, scale: 1.02, pineRatio: 0.42, jiayeRatio: 0.28, autumnRatio: 0.22, seed: seed + 212 });
    renderTreeGrove(dctx, { x: 1655, y: 852, spreadX: 55, spreadY: 14, count: 6, scale: 0.94, pineRatio: 0.48, jiayeRatio: 0.26, seed: seed + 213 });
    renderTreeGrove(dctx, { x: 1835, y: 868, spreadX: 36, spreadY: 12, count: 5, scale: 0.9, pineRatio: 0.6, jiayeRatio: 0.22, seed: seed + 214 });
    renderTreeGrove(dctx, { x: 2595, y: 874, spreadX: 38, spreadY: 12, count: 5, scale: 0.92, pineRatio: 0.58, jiayeRatio: 0.24, seed: seed + 215 });
    renderTreeGrove(dctx, { x: 2782, y: 868, spreadX: 68, spreadY: 18, count: 7, scale: 0.98, pineRatio: 0.45, jiayeRatio: 0.26, autumnRatio: 0.22, seed: seed + 216 });
    renderTreeGrove(dctx, { x: 3130, y: 924, spreadX: 88, spreadY: 18, count: 8, scale: 1.04, pineRatio: 0.5, jiayeRatio: 0.28, autumnRatio: 0.2, seed: seed + 217 });
    renderTreeGrove(dctx, { x: 3610, y: 912, spreadX: 80, spreadY: 18, count: 8, scale: 1.04, pineRatio: 0.46, jiayeRatio: 0.28, autumnRatio: 0.24, seed: seed + 218 });
    renderTreeGrove(dctx, { x: 3885, y: 918, spreadX: 78, spreadY: 16, count: 8, scale: 1.02, pineRatio: 0.44, jiayeRatio: 0.28, autumnRatio: 0.22, seed: seed + 219 });
    renderTreeGrove(dctx, { x: 4125, y: 924, spreadX: 55, spreadY: 12, count: 5, scale: 0.92, pineRatio: 0.55, jiayeRatio: 0.25, seed: seed + 220 });

    // Foreground framing bottom-margin pine & jiaye groves
    renderTreeGrove(dctx, { x: 1085, y: 1232, spreadX: 145, spreadY: 16, count: 9, scale: 1.16, pineRatio: 0.6, jiayeRatio: 0.24, autumnRatio: 0.18, seed: seed + 221 });
    renderTreeGrove(dctx, { x: 3255, y: 1235, spreadX: 165, spreadY: 18, count: 10, scale: 1.18, pineRatio: 0.56, jiayeRatio: 0.26, autumnRatio: 0.2, seed: seed + 222 });

    // Shoreline boulders & reed marshes
    renderShoreRocks(layers, 475, 1082, 5, 1.05, seed + 240);
    renderShoreRocks(layers, 1465, 938, 5, 0.95, seed + 241);
    renderShoreRocks(layers, 1898, 912, 4, 0.85, seed + 242);
    renderShoreRocks(layers, 2555, 914, 4, 0.88, seed + 243);
    renderShoreRocks(layers, 2860, 845, 6, 1.0, seed + 244);
    renderShoreRocks(layers, 2905, 948, 5, 0.92, seed + 249);
    renderShoreRocks(layers, 3530, 966, 5, 0.95, seed + 245);
    renderShoreRocks(layers, 4235, 954, 4, 0.9, seed + 246);
    renderShoreRocks(layers, 1235, 1255, 6, 1.15, seed + 247);
    renderShoreRocks(layers, 3105, 1260, 6, 1.15, seed + 248);

    renderReeds(dctx, 540, 1088, 90, 14, seed + 250);
    renderReeds(dctx, 1300, 948, 85, 12, seed + 251);
    renderReeds(dctx, 3260, 972, 95, 14, seed + 252);
    renderReeds(dctx, 3520, 980, 90, 14, seed + 253);
    renderReeds(dctx, 4225, 962, 75, 12, seed + 254);

    // Moored boats resting along village docks & shores
    drawBoat(dctx, 1632, 938, 0.94, 1, 'awning');
    drawBoat(dctx, 2765, 948, 0.92, -1, 'awning');
    drawBoat(dctx, 3955, 986, 0.96, -1, 'fishing');
    drawBoat(dctx, 4278, 978, 0.9, -1, 'awning');

    // Classical vertical ink title inscription tucked gracefully in the serene upper-left sky (卷尾题识)
    renderInscription(
      dctx,
      166,
      128,
      [
        { text: '千里江山图选段', size: 22, stepY: 28, spacingX: 34, alpha: 0.74 },
        { text: '拟北宋王希孟青绿意韵', size: 15, stepY: 20, offsetY: 14, spacingX: 30, alpha: 0.62 },
        { text: '岁次丙午数字手绘', size: 14, stepY: 19, offsetY: 30, spacingX: 28, alpha: 0.56 },
      ],
      seed + 850
    );

    // Vermilion opening & closing seals
    renderSeal(dctx, SCROLL_W - 88, 118, '千里江山', { size: 48, style: 'zhuwen', seed: seed + 901 });
    renderSeal(dctx, 104, 345, '青绿数绘', { size: 38, style: 'baiwen', seed: seed + 902 });
    renderSeal(dctx, 88, SCROLL_H - 96, '宋韵', { size: 36, style: 'zhuwen', seed: seed + 903 });

    const animRng = createRNG(seed + 1337);
    const livingState = {
      waterfall: waterfallMeta,
      boats: [
        { x: 640, y: 875, minX: 460, maxX: 1120, speed: 5.5, dir: 1, scale: 0.86, type: 'sail', phase: 0.2 },
        { x: 960, y: 1035, minX: 520, maxX: 1180, speed: -4.2, dir: -1, scale: 0.96, type: 'awning', phase: 1.7 },
        { x: 2050, y: 1025, minX: 1680, maxX: 2560, speed: 6.2, dir: 1, scale: 1.02, type: 'awning', phase: 2.4 },
        { x: 2420, y: 1118, minX: 1620, maxX: 2740, speed: -5.0, dir: -1, scale: 1.08, type: 'fishing', phase: 4.1 },
        { x: 4060, y: 1095, minX: 3560, maxX: 4320, speed: -4.8, dir: -1, scale: 0.98, type: 'sail', phase: 0.9 },
      ],
      mists: Array.from({ length: 14 }, (_, i) => ({
        x: animRng.range(100, SCROLL_W - 100),
        y: animRng.range(540, 820),
        rx: animRng.range(150, 340),
        ry: animRng.range(28, 58),
        speed: animRng.range(3.5, 9.5) * (i % 2 === 0 ? 1 : -0.65),
        alpha: animRng.range(0.08, 0.19),
      })),
      birds: [
        { baseX: 2250, baseY: 165, count: 7, speed: -14, spread: 70 },
        { baseX: 780, baseY: 220, count: 5, speed: -11, spread: 52 },
      ],
    };

    await tick(100, '青绿成卷');

    return {
      width: SCROLL_W,
      height: SCROLL_H,
      canvases: {
        silk: silkL.canvas,
        ink: inkL.canvas,
        ochre: ochreL.canvas,
        green: greenL.canvas,
        blue: blueL.canvas,
        detail: detailL.canvas,
        mist: mistL.canvas,
      },
      livingState,
    };
  }

  function renderLivingOverlay(ctx, state, tSec) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const { drawBoat } = global.QLJS.architecture;

    ctx.save();

    // 1. Gently drifting valley mist wisps
    for (let i = 0; i < state.mists.length; i++) {
      const m = state.mists[i];
      let x = (m.x + tSec * m.speed) % (SCROLL_W + 400);
      if (x < -200) x += SCROLL_W + 400;
      const pulse = 0.78 + 0.22 * Math.sin(tSec * 0.45 + i);
      const a = m.alpha * pulse;

      ctx.save();
      ctx.translate(x, m.y + Math.sin(tSec * 0.25 + i) * 6);
      ctx.scale(1, m.ry / m.rx);
      const g = ctx.createRadialGradient(0, 0, m.rx * 0.1, 0, 0, m.rx);
      g.addColorStop(0, rgba(PALETTE.silk.mistBright, a));
      g.addColorStop(0.6, rgba(PALETTE.silk.mist, a * 0.42));
      g.addColorStop(1, rgba(PALETTE.silk.mist, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Flowing waterfall shimmer & rising splash mist
    const wf = state.waterfall;
    if (wf) {
      const span = wf.yBot - wf.yTop;
      ctx.strokeStyle = rgba(PALETTE.detail.foam, 0.54);
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 14; i++) {
        const phase = (tSec * 0.55 + i * 0.23) % 1;
        const sy = wf.yTop + phase * span;
        const sx = wf.x + Math.sin(i * 3.1) * wf.width * 0.42;
        const len = 14 + (i % 4) * 5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.sin(phase * 6) * 2, Math.min(wf.yBot, sy + len));
        ctx.stroke();
      }
      const puffA = 0.22 + 0.1 * Math.sin(tSec * 1.4);
      const pg = ctx.createRadialGradient(wf.x, wf.yBot, 4, wf.x, wf.yBot, 48);
      pg.addColorStop(0, rgba(PALETTE.detail.foam, puffA));
      pg.addColorStop(1, rgba(PALETTE.detail.foam, 0));
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(wf.x, wf.yBot, 54, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Gently gliding wooden boats
    for (let i = 0; i < state.boats.length; i++) {
      const b = state.boats[i];
      const range = b.maxX - b.minX;
      const raw = (b.x - b.minX + tSec * b.speed) % (range * 2);
      const norm = raw < 0 ? raw + range * 2 : raw;
      const forward = norm <= range;
      const bx = forward ? b.minX + norm : b.maxX - (norm - range);
      const dir = (b.speed >= 0 ? 1 : -1) * (forward ? 1 : -1);
      const bob = Math.sin(tSec * 1.3 + b.phase) * 1.3;
      drawBoat(ctx, bx, b.y + bob, b.scale, dir, b.type);
    }

    // 4. Distant soaring ink wild geese
    ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.62);
    ctx.lineWidth = 1.15;
    for (let f = 0; f < state.birds.length; f++) {
      const flock = state.birds[f];
      let fx = (flock.baseX + tSec * flock.speed) % (SCROLL_W + 300);
      if (fx < -150) fx += SCROLL_W + 300;
      for (let i = 0; i < flock.count; i++) {
        const bx = fx + i * 16 + Math.sin(i * 2.3) * 6;
        const by = flock.baseY + Math.abs(i - flock.count * 0.45) * 9 + Math.sin(tSec * 2 + i) * 2.5;
        const flap = Math.sin(tSec * 5.2 + i * 1.1 + f * 2) * 2.6;
        ctx.beginPath();
        ctx.moveTo(bx - 5, by - flap);
        ctx.quadraticCurveTo(bx - 2, by - 2.5, bx, by);
        ctx.quadraticCurveTo(bx + 2, by - 2.5, bx + 5, by - flap);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.scene = {
    SCROLL_W,
    SCROLL_H,
    CHAPTERS,
    buildScrollLayers,
    renderLivingOverlay,
  };
})(window);
