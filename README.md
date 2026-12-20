# 千里江山图 · 青绿山水数字展馆

本仓库收录两组零外部素材、零运行时依赖的纯代码北宋《千里江山图》互动作品，均支持**离线单文件打开**与 **GitHub Pages 在线直连游览**：

| 作品 | 在线体验 | 离线单文件 |
| :--- | :--- | :--- |
| **长桥水亭 · 3D 实时入画游览 (v4.0)** | [进入 3D 漫游](https://qing233729-dev.github.io/qianli-jiangshan-tu/) | [`outputs/千里江山图-3D漫游.html`](outputs/%E5%8D%83%E9%87%8C%E6%B1%9F%E5%B1%B1%E5%9B%BE-3D%E6%BC%AB%E6%B8%B8.html) |
| **长桥水亭 · 2D 青绿数字长卷 (v2.0)** | [展卷赏析](https://qing233729-dev.github.io/qianli-jiangshan-tu/scroll.html) | [`outputs/千里江山图.html`](outputs/%E5%8D%83%E9%87%8C%E6%B1%9F%E5%B1%B1%E5%9B%BE.html) |
| **双瀑溪桥 · 实时游览与局部临摹** | [走进画里](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html#tour) · [回看临摹](https://qing233729-dev.github.io/qianli-jiangshan-tu/cascade.html) | [`cascade.html`](cascade.html) |

---

## 一、长桥水亭 · 3D 实时入画游览 (v4.0 重制版)

[在线游览](https://qing233729-dev.github.io/qianli-jiangshan-tu/)　·　[平远望桥](https://qing233729-dev.github.io/qianli-jiangshan-tu/?vista=handscroll)　·　[2D 古卷](https://qing233729-dev.github.io/qianli-jiangshan-tu/scroll.html)　·　[游览源码](src/tour3d)　·　[历史版本 v4.0.0](https://github.com/qing233729-dev/qianli-jiangshan-tu/releases/tag/v4.0.0)

![3D 实时入画游览界面](docs/tour3d-ui.jpg)

展馆用 WebGL2 和 Canvas 2D 在浏览器内绘制山水和建筑。长桥三维单文件约 **215 KiB**，无需外部贴图、模型或 CDN。仓库里 `docs` 下的图片是浏览器截图，游览时不会读取。

[**拖动查看优化前后**](https://qing233729-dev.github.io/qianli-jiangshan-tu/docs/compare.html)　可以在长桥全景、水亭近景、桥上漫步、江上泛舟和双瀑溪桥之间切换。两版绘制同一时刻的画面，分界线左侧是旧版，右侧是新版。对照页也可以[单独保存](docs/compare.html)后离线打开。

**平远望桥**　[从瀑口回望长桥](https://qing233729-dev.github.io/qianli-jiangshan-tu/?vista=handscroll)。桥面横贯两岸，江心是十字重檐水亭，远处的篷船在水面拖出两道细纹。构图与设色参考[故宫博物院藏《千里江山图》卷](https://www.dpm.org.cn/collection/paint/228354.html)与[原卷长桥局部](https://cdn.shuge.org/uploads/2017/03/qian-li-jiang-shan-tu05.jpg)。为支持自由游览，山背、桥下和建筑侧面的空间关系由程序补绘。

[![平远望桥](docs/tour3d-handscroll.jpg)](https://qing233729-dev.github.io/qianli-jiangshan-tu/?vista=handscroll)

**操作**　拖动环顾，WASD 或方向键移动，按住 Shift 加速。飞行时 E 上升，Q 下降。空格进入自动巡游，再按一次接管镜头。触屏可用左侧摇杆移动，右手拖动画面转向。选「长桥漫步」从西端上桥，经过十字水亭即可到达东岸。选「一叶扁舟」可沿江环游。

**性能与离线使用**　持续低帧率时会降低三维画面的渲染分辨率并减少倒影重绘。截图仍按原始画布尺寸生成。可用 [固定画质入口](https://qing233729-dev.github.io/qianli-jiangshan-tu/?quality=full) 关闭自适应。三维文件可独立运行。如需在 WebGL2 不可用时切换到二维古卷，请把 `outputs` 中的两个 HTML 文件保存在同一目录。

- **山石与绢纹**　两座场景在启动时用[同一段代码](src/brushwork.js)绘制一张 `1024×1024` 的四通道纹理，分别保存颜料浓淡、皴笔、水纹和绢丝。笔触沿山体转折，绢丝留在画面上。长桥可以切换墨稿、赭石、石绿、石青和完整设色。
- **江水与舟楫**　浅水颜色依据岸石高度渐变，五艘船依据航线切线调整朝向与尾波。倒影使用独立相机，镜头小幅移动时，按原相机矩阵重新投影上一次的倒影。转向、移位或变焦超过阈值便刷新。
- **远近景绘制**　[视野裁剪](src/scene-chunks.js)按三角形分区，主画面和水中倒影分别判断哪些区域可见。相邻小区合并绘制，共用边缘的顶点和法线。
- **工笔界画建筑与草木人物图集**：运行时绘制杉木桥板（含拼缝与铁钉卯眼）、筒瓦瓦垄、宋式格扇花窗、切石驳岸、茅草屋顶、「千里江山」描金匾额、工笔描线松针/丹枫/金杏/杏白夹叶/垂柳丝帘与四类宋代行旅人物；暮色与月夜下格扇窗棂自动从内透出暖黄灯火。
- **4 种实时游览模式 & 古韵音景**：`自由飞游`（`WASD` + `Q/E` + 雷达小图点击传送）、`长桥漫步`（踏杉木桥板直入「千里江山」十字水亭）、`一叶扁舟`（泛舟澄江仰观双瀑长桥）、`自动巡游`，搭配 **`青绿正午` / `晨岚微熹` / `暮霭金辉` / `月夜寒江`** 与 Web Audio 实时合成古琴流泉。

| 长桥水亭 · 双瀑倒影与十字重檐亭 | 长桥漫步 · 杉木桥板与「千里江山」金匾 |
| :---: | :---: |
| ![长桥近景](docs/tour3d-bridge.jpg) | ![长桥漫步](docs/tour3d-walk.jpg) |

| 水磨叠嶂 · 24 辐大水车、引水木槽与石拱桥 | 主峰飞瀑 · 双瀑峡谷与半山五层古塔 |
| :---: | :---: |
| ![水磨叠嶂](docs/tour3d-mill.jpg) | ![主峰飞瀑](docs/tour3d-peak.jpg) |

| 渔村沙汀 · 格扇茅舍、木栈码头与竹架渔罾 | 一叶扁舟 · 泛舟镜波仰观长桥飞瀑 |
| :---: | :---: |
| ![渔村沙汀](docs/tour3d-village.jpg) | ![一叶扁舟](docs/tour3d-boat.jpg) |

| 月夜寒江 · 格扇透光与亭灯映波 | 实时 3D 第一遍 · 素绢墨稿 |
| :---: | :---: |
| ![月夜寒江](docs/tour3d-moon.jpg) | ![素绢墨稿](docs/tour3d-stage1.jpg) |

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

# 可选，更新前后对照页。需要 Git 历史中包含优化前的 df093d6
node scripts/build-comparison.mjs

# 仅重建《双瀑溪桥》单文件
node scripts/build-cascade.mjs

# 启动本地静态预览服务器（默认 http://127.0.0.1:4173）
node scripts/serve.mjs

# 三维模型与路线检查，仅需 Node.js
node scripts/check-route.mjs
node scripts/check-navigation.mjs

# 离线交互与导出检查，使用 Python Playwright 和 Chrome
# 追加 --channel msedge 可改用 Edge
python scripts/check-gallery.py
python scripts/check-tour.py
python scripts/check-cascade.py

# 按浏览器时钟各走一整圈，正常约需 5 分钟
python scripts/check-loops.py

# 使用 Chromium 的 SwiftShader 检查低帧率下的导览计时与截图
python scripts/check-software.py

# 用 SwiftShader 逐像素比较开启与关闭视野裁剪的画面
python scripts/check-rendering.py

# 用浏览器默认显卡或 SwiftShader 测量固定机位的单帧耗时
python scripts/check-rendering.py --bench
python scripts/check-rendering.py --bench --software

# 可选的预览图生成脚本，另需 Pillow，会更新 docs 下的 JPG
python scripts/capture_3d_previews.py
python scripts/capture_previews.py
```

`check-navigation.mjs` 读取实际绘制的地形和建筑三角面，检查桥面、两端桥门、护栏、屋顶和山峰。长桥的空中巡游、泛舟和五条背景船路线各采样 4,000 次。背景船还会检查船头、船尾和船舷是否搁浅。

`check-gallery.py` 覆盖两个长桥页面和双瀑游览之间的跳转、12 组视口尺寸、拖动与多点触控、WebGL2 初始化失败和运行中断。触控使用浏览器模拟。帧率与显卡、驱动和分辨率有关。

`check-rendering.py --bench` 在 1920×1080 视口中，逐帧将动画时间推进 1/60 秒，预热 10 帧，再测 100 帧。每帧读取一个像素，等待 GPU 完成绘制。结果包含读回与同步开销，不含浏览器合成、显示器刷新和输入延迟。加 `--software` 改用 SwiftShader、800×450 视口与 16 帧采样。可用 `--root` 指向另一份构建目录，按相同条件对比。
