# 千里江山图 · 青绿山水数字展馆

本仓库收录两组零外部素材、零运行时依赖的纯代码北宋《千里江山图》互动作品，均支持**离线单文件打开**与 **GitHub Pages 在线直连游览**：

| 作品 | 在线体验 | 离线单文件 |
| :--- | :--- | :--- |
| **长桥水亭 · 3D 实时入画游览 (v3.0)** | [进入 3D 漫游](https://qing233729-dev.github.io/qianli-jiangshan-tu/) | [`outputs/千里江山图-3D漫游.html`](outputs/%E5%8D%83%E9%87%8C%E6%B1%9F%E5%B1%B1%E5%9B%BE-3D%E6%BC%AB%E6%B8%B8.html) |
| **长桥水亭 · 2D 青绿数字长卷 (v2.0)** | [展卷赏析](https://qing233729-dev.github.io/qianli-jiangshan-tu/scroll.html) | [`outputs/千里江山图.html`](outputs/%E5%8D%83%E9%87%8C%E6%B1%9F%E5%B1%B1%E5%9B%BE.html) |
| **双瀑溪桥 · 实时游览与局部临摹** | [走进画里](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html#tour) · [回看临摹](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html) | [`cascade.html`](cascade.html) |

---

## 一、长桥水亭 · 3D 实时入画游览 (v3.0)

[在线游览](https://qing233729-dev.github.io/qianli-jiangshan-tu/)　·　[2D 古卷](https://qing233729-dev.github.io/qianli-jiangshan-tu/scroll.html)　·　[游览源码](src/tour3d)　·　[Release v3.0.0](https://github.com/qing233729-dev/qianli-jiangshan-tu/releases/tag/v3.0.0)

![3D 实时入画游览界面](docs/tour3d-ui.jpg)

以纯 WebGL2 自定义 GLSL 着色器打造（单文件仅 **~147 KB**）：
- **青绿山水 NPR 着色**：严格还原北宋**下赭石、中石绿、上石青**矿物叠染与经纬古绢天空质感，内置沿坡面垂落的披麻/斧劈皴笔触、墨线外轮廓与墨青苔点，并支持在 3D 空间内实时切换/演示**五遍设色**全过程。
- **4 种实时游览模式**：`自由飞游`（`WASD` + `Q/E` 升降 + 右下角雷达小图瞬移）、`长桥漫步`（第一人称踏桥直入十字重檐水亭）、`一叶扁舟`（泛舟澄江 360° 观景）、`自动巡游`（Catmull-Rom 样条穿行五境）。
- **四时天光 & 古韵音景**：支持 **`青绿正午` / `晨岚微熹` / `暮霭金辉` / `月夜寒江`**（暮色与月夜自动点亮水亭灯笼、古塔与村舍窗纸），内置 Web Audio API 实时合成山风流泉与五声音阶古琴泛音。

| 长桥水亭 · 桥头木坊与十字重檐亭 | 长桥漫步 · 第一人称过桥入亭 |
| :---: | :---: |
| ![长桥近景](docs/tour3d-bridge.jpg) | ![长桥漫步](docs/tour3d-walk.jpg) |

| 主峰飞瀑 · 古塔招提与归雁 | 渔村沙汀 · 码头与竹架渔罾 |
| :---: | :---: |
| ![主峰飞瀑](docs/tour3d-peak.jpg) | ![渔村沙汀](docs/tour3d-village.jpg) |

| 一叶扁舟 · 仰观长桥与叠翠 | 月夜寒江 · 亭灯塔火映澄波 |
| :---: | :---: |
| ![一叶扁舟](docs/tour3d-boat.jpg) | ![月夜寒江](docs/tour3d-moon.jpg) |

| 实时 3D 第一遍 · 素绢墨稿 | 2D 古卷版 · 全景长卷 (`scroll.html`) |
| :---: | :---: |
| ![素绢墨稿](docs/tour3d-stage1.jpg) | ![2D 全卷一览](docs/panorama.jpg) |

---

## 二、双瀑溪桥 · 实时游览与局部临摹

[走进画里](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html#tour)　·　[回看临摹](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html)　·　[离线单文件](https://raw.githubusercontent.com/qing233729-dev/qianli-jiangshan-tu/main/cascade.html)　·　[游览源码](src/cascade/tour)

[![从江面望向木桥和双瀑](docs/tour-overview.jpg)](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html#tour)

从江上出发，越过溪桥，沿水声向上看双瀑。飞过主峰前的山脊，再沿西岸落到水磨前。**自动导览全程 2 分 04 秒**，循环播放。拖动进度条可以重看某一段。随时拖动视角或移动，就能自己走。

想从桥头出发，直接点「溪桥」。走到桥中，向左能看到瀑布，向右是江上的帆船。往西沿土路绕过山脚，可以走上水磨的栈廊。右上角的地图标有当前位置、朝向和路线，点景名即可前往。

| 过桥 | 水磨 |
| --- | --- |
| ![从西侧桥头往东看](docs/tour-walk.jpg) | ![轮叶入水与屋檐](docs/tour-mill.jpg) |

| 操作 | 电脑 | 触屏 |
| --- | --- | --- |
| 移动 | WASD，按住 Shift 加速 | 左侧摇杆 |
| 转向和拉近 | 拖动或方向键转向，滚轮调远近 | 拖动转向，双指缩放 |
| 切换徒步与飞览 | F 切换，飞览时 E 升、Q 降 | 点底部模式，右侧箭头升降 |
| 导览与定位 | 空格暂停或继续，数字 0 至 5 选景 | 点导览、进度条或景名 |
| 地图、净览、返回 | M 看地图，H 隐藏界面，Esc 逐层返回 | 点地图、净览或回卷 |

![双瀑、木桥与桥下跌水](docs/tour-bridge.jpg)

**离线使用**　把 `cascade.html` 单独保存到本机，用浏览器打开后点「入画」或按 T。在画卷里先选一个局部再入画，会到达对应景点。水声默认关闭，可以点右上角的喇叭开启。系统设置了减少动态效果时，进入后视点停在原地，可手动开启导览。三维游览需要 WebGL 2，无法启用时可沿原画作平面导览。

**取景和边界**　三维场景沿用下方局部临摹的构图和设色。画卷未展示的山背、屋侧、岸路以及空间尺度按游览需要补绘。步行限于桥面、栈廊和可通行的岸地，房屋内部未建模。山石、木构、树木、瀑水、船只与飞鸟由 JavaScript 和 WebGL 2 实时绘制，水声由 Web Audio 合成。所有纹理在本地生成，无外部素材或运行时依赖。

### 双瀑溪桥 · 局部临摹

[在线赏画](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html)　·　[下载单文件 HTML](https://raw.githubusercontent.com/qing233729-dev/qianli-jiangshan-tu/main/cascade.html)　·　[绘画源码](src/cascade)

![从主峰到双瀑、溪桥和左岸水磨](docs/cascade.jpg)

双瀑溪桥是本次选段的题名。沿主峰左肩的青色石台往下看，瀑布在两山之间分成两股。木桥上有行人，桥下的水绕过叠石流进江中。往左沿岸找，水磨的轮子半藏在屋檐下，河边还泊着一叶小舟。

| 双瀑与溪桥 | 左岸水磨 |
| --- | --- |
| ![桥上行旅与桥下跌水](docs/cascade-bridge.jpg) | ![水磨、屋舍与岸路](docs/cascade-mill.jpg) |

**取景与画法**　原作见[故宫博物院藏品页](https://www.dpm.org.cn/collection/paint/228354.html)。构图对照[维基共享资源的全卷扫描](https://commons.wikimedia.org/wiki/File:Wang_Ximeng._A_Thousand_Li_of_Rivers_and_Mountains._%28Complete,_51,3x1191,5_cm%29._1113._Palace_museum,_Beijing.jpg)。以该 39,974 × 1,600 版本的左上角为原点，从横坐标 14,600 起取 2,560 × 1,600 的范围。色彩略作提亮，人物与小景有取舍。山体横断线、房屋与桥的位置逐处设定，皴线、点叶、绢丝、颜料颗粒和磨痕用固定种子生成。静态临摹全部由 JavaScript 和 Canvas 2D 绘制，不读取扫描图、贴图或网络资源。`docs/` 里的预览图由画布导出，只供本页展示。

**赏画**　将 [cascade.html](cascade.html) 单独保存到本机，用浏览器打开。滚轮或双指缩放，拖动画面或右下角小图移卷。按 1 至 5 分别看主峰、双瀑、溪桥、水磨、岸林。按 0 回到全景，H 可隐藏和恢复工具栏。手机竖屏先展示画心中段，点“全景”可看完整构图。

**存画**　预览出现后可以先浏览。精绘完成后点“存画”导出整幅 PNG，画面没有工具栏。桌面版为 5,120 × 3,200。小屏触控设备及兼容模式采用 2,560 × 1,600，以减少内存占用。

---

## 三、长桥水亭 · 2D 青绿山水数字长卷 (v2.0)

[在线赏画](https://qing233729-dev.github.io/qianli-jiangshan-tu/scroll.html)　·　[离线单文件](outputs/%E5%8D%83%E9%87%8C%E6%B1%9F%E5%B1%B1%E5%9B%BE.html)

以纯代码（HTML5 Canvas 2D，`4400 × 1280`）还原北宋王希孟《千里江山图》长桥水亭与主峰叠翠选段，提供**五遍设色分层解构**、**自动演示**、**`2.4×` 博物细观镜 (`M`)**、**入画微动**与高清 PNG 导出。

| 数字展陈界面 | 第一遍设色 · 素绢墨稿 |
| :---: | :---: |
| ![2D 数字展陈界面](docs/preview-ui.jpg) | ![2D 素绢墨稿](docs/stage1-ink.jpg) |

| 长桥微距（2.2×） | 渔村微距（2.2×） |
| :---: | :---: |
| ![长桥微距](docs/macro-bridge.jpg) | ![渔村微距](docs/macro-village.jpg) |

---

## 四、本地重建与测试

```bash
# 一键构建全部作品（index.html / scroll.html / cascade.html / outputs/*.html）
node scripts/build.mjs

# 仅重建《双瀑溪桥》单文件
node scripts/build-cascade.mjs

# 启动本地静态预览服务器（默认 http://127.0.0.1:4173）
node scripts/serve.mjs

# 校验脚本（可选，需 Playwright + Chrome/Edge）
node scripts/check-route.mjs
python scripts/check-tour.py
python scripts/check-cascade.py
python scripts/capture_3d_previews.py
python scripts/capture_previews.py
```
