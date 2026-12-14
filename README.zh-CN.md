<div align="center">

# 永恒之境 · AETERNUM

**一座住在书桌玻璃球里的童话山城——既能捧在掌心端详，也能推门走进去慢慢逛。**

<p>
  <a href="https://aeternum-world.pages.dev/"><strong>▶ 在线体验（Live Demo）</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="./README.md"><strong>English</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="#可复用的水晶球平台"><strong>水晶球平台</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="#快速运行"><strong>本地运行</strong></a>
</p>

<p>
  <a href="https://aeternum-world.pages.dev/"><img src="https://img.shields.io/badge/在线体验-点击进镇-e6b973?style=flat-square&labelColor=0d1b2a" alt="在线体验"></a>
  <img src="https://img.shields.io/badge/生产包体-2.21%20MiB%20(~1.35%20MiB%20gzip)-9cd7d6?style=flat-square&labelColor=0d1b2a" alt="生产包体">
  <img src="https://img.shields.io/badge/实心建筑-37%20栋街屋%20%C2%B7%2073%20个楼层-aabfff?style=flat-square&labelColor=0d1b2a" alt="实心建筑">
  <img src="https://img.shields.io/badge/外部3D模型-0%20个文件-ffc27b?style=flat-square&labelColor=0d1b2a" alt="纯代码生成">
  <a href="https://github.com/songyiting2019-art/aeternum/actions/workflows/check.yml"><img src="https://github.com/songyiting2019-art/aeternum/actions/workflows/check.yml/badge.svg" alt="Check Aeternum"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-e8d5b7?style=flat-square&labelColor=0d1b2a" alt="MIT License"></a>
</p>

<a href="https://aeternum-world.pages.dev/">
  <img src="./docs/media/globe-desk.webp" alt="永恒之境 — 书桌玻璃球里的互动微缩山城" width="900" />
</a>

<sub>作者 <strong>syt</strong> · 原生 JavaScript · WebGL 2 · Three.js · 运行零依赖</sub>

</div>

---

## 穿过玻璃，走进掌心里的小镇

第一眼看去，**《永恒之境》**是一颗安放在烛光书桌上的玻璃雪球。拨动底座的上环切换白昼、黄昏与夜晚，拨动下环换来晴朗、落雨或飞雪，轻轻一摇便能看雪花落满整座山城的屋脊。

**双击玻璃，你会直接落到湖畔栈桥。**

- **全城没有贴图空壳**：依山而建的 **37 栋有名有姓的街屋**，连同古堡、钟楼机芯室和东西两座火车站，全都能推门进去。顺着橡木与黄铜旋梯走上二楼、三楼，**73 个独立陈设的楼层空间**各有行当——湖畔咖啡馆、钟表工坊、山谷制琴室、活字印坊、珊瑚玻璃坊、麦穗面包房、松林天文台……
- **动一下，整个世界都记得**：在咖啡馆点亮灯串，退回球外灯依然亮着；在钟表工坊拨停黄铜机芯，沿着 620 米环山铁路行驶的红火车也会跟着停住；等到黄昏，点灯人会沿着石板巷一盏盏划亮街灯，把整片湖湾映成暖金色。
- **古堡书房里的闭环**：顺着鹅卵石坡道过石桥走进古堡书房，桌面上正静静放着一件意想不到的东西——不必刷新页面，世界便在这里首尾相连。

> *港口运来木材与黄铜，木匠车出底座，玻璃匠吹出球壳，制表匠装上走时的机芯——整座小镇都在悄悄制作它自己。*

---

## 实景画面

<table>
  <tr>
    <td width="50%">
      <img src="./docs/media/globe-desk.webp" alt="烛光书桌上的玻璃球" />
      <br /><sub><strong>球外端详</strong> — 黄铜昼夜与天气双环、贴壁水层剖面与烛光书桌。</sub>
    </td>
    <td width="50%">
      <img src="./docs/media/viaduct-train.webp" alt="环山蒸汽火车驶过石拱高架桥" />
      <br /><sub><strong>620 米环山铁路</strong> — 可在东西两站候车上车，穿隧道、过石拱高架桥。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/media/dusk-street.webp" alt="黄昏时分的工匠街与咖啡馆" />
      <br /><sub><strong>可推门的街巷</strong> — 37 栋临街街屋全可进入，顺旋梯漫步上下楼。</sub>
    </td>
    <td width="50%">
      <img src="./docs/media/dusk-panorama.webp" alt="万家灯火倒映湖面的暮色全景" />
      <br /><sub><strong>山谷暮色</strong> — 点灯人巡街、预烘焙遮光与实时湖面灯影。</sub>
    </td>
  </tr>
</table>

---

## 核心参数一览

整座雪山、37 栋街屋、旋梯、钟表齿轮、火车与窗台花箱全部由代码程序化生成——**零 `.glb` / `.gltf` / `.obj` 外部 3D 模型文件**。

| 指标 | 生产构建版（`dist/`） | 源码直跑版（`npm start`） |
| --- | --- | --- |
| 总文件体积（未压缩） | **2.21 MiB**（`2.32 MB`，46 个文件） | 约 5.5 MiB（零依赖直接运行） |
| 实际网络传输（gzip） | **约 1.35 MiB**（`1.42 MB`） | — |
| 全部材质与烘焙光照贴图 | **约 888 KiB**（AVIF / WebP） | WebP 源贴图（`finish/`） |
| 外部 3D 模型文件 | **0** | **0** |
| 可进入建筑与空间 | **37 栋街屋 · 73 个楼层 · 80 段楼梯** | 一致 |
| 自动化校验测试 | **16 项零依赖测试**（`npm test`） | 一致 |

---

## 操作指南

| 想做什么 | 怎么操作 |
| --- | --- |
| **端详玻璃球** | 拖动旋转 · 滚轮/双指（或 `+`/`-`、`0` 复位）缩放 · 晃动或按 `空格` 摇雪 |
| **切换昼夜与天气** | 拨动底座上环切 **白昼 / 黄昏 / 夜晚**（`T`），下环切 **晴 / 雨 / 雪**（`R`） |
| **进镇逛逛** | 双击玻璃或按 `回车` 入镇 · 拖动环顾 · `WASD` / 方向键 / 点地面 / 触屏摇杆行走 |
| **进屋与上下楼** | 点击房门或店铺招牌进屋 · 点击旋转楼梯（或屏幕按钮）切换楼层 |
| **坐火车与游湖** | 点「带路」体验自动沿岸 + 环山乘车游览，也可直接到码头或车站登船/候车 |
| **回到书桌** | 随时点「回到球外」退回桌面，你在镇里改过的昼夜、灯光和火车状态都会保留 |

---

## 快速运行

需要 **Node.js 22.14+** 与支持 **WebGL 2** 的浏览器。本地运行与全部 16 项测试均**无需安装任何 npm 依赖**。

```bash
# 1. 启动本地预览服务（免 npm install）
npm start
# → 浏览器打开 http://127.0.0.1:8127/

# 2. 运行全部 16 项自动校验（布局、楼梯、车厢接缝、齿轮间隙、平台隔离等）
npm test
```

> 请通过 HTTP 打开页面，直接双击 `index.html` 会因浏览器的安全限制导致 ES 模块和 Web Worker 无法加载。<br>
> 实用预览参数：地址后加 `?view=base` 可单独观察地形与铁路；加 `?compare=1` 可在同一机位切换基础与精修材质。

### 构建 ~2.2 MiB 生产发布包

生产构建仅依赖单一开发工具 `esbuild`，自动静态扫描并裁剪 `Three.js` 未用到的符号、压缩程序化几何数据，并切换为 AVIF/WebP 网页贴图：

```bash
npm ci
npm run build
# → 生成完整静态发布目录 dist/（约 2.21 MiB，gzip 后约 1.35 MiB）
```

---

## 可复用的水晶球平台

玻璃球外壳与底层轻量 WebGL 渲染运行时已经和山谷场景彻底解耦。这套 **39 个文件的独立平台**（`src/runtime/` 渲染底座、天空玻璃球、胡桃木铜座与双环音效、昼夜雨雪、手势缩放与体感摇雪、以及独立最小示例）不依赖任何山城业务，山谷只是插进球里的一个“世界”：

```js
globe(scene, world, { cover, evening });
```

```bash
# 校验平台边界隔离（确保平台文件不反向引用山谷业务代码）
npm run check:platform

# 一键导出干净独立的通用水晶球底座到空目录
npm run export:platform ./my-globe
```

详细模块清单、接入方式与导出规范见 [docs/platform.md](./docs/platform.md)。

---

## 实现拆解

- **山路、房屋与铁路** — 先定湖岸、坡道与 620 米环山铁路，再让 37 栋街屋依坡落基；行人带路与火车共享站台坐标。[`valley-plan.js`](./src/valley-plan.js) · [`rail-line.js`](./src/rail-line.js) · [`guide.js`](./src/guide.js)
- **黄昏、点灯与雨夜** — 屋檐遮光与环境反射预先烘焙成轻量图集（`finish/`），运行期实时驱动点灯人巡街、室内暖光与湿石板倒影。[`nightwatch.js`](./src/nightwatch.js) · [`lanterns.js`](./src/look/lanterns.js) · [`wet-street.js`](./src/look/wet-street.js)
- **轻量 3D 运行时（`src/runtime/`）** — 空间分区索引、视锥可见性裁剪、静态合批、阴影过滤、光照网格、Web Worker 后台建模数据包与贴图预解码。[`runtime/`](./src/runtime/)
- **球内外无缝切换** — 书桌相机与镇内相机在穿玻璃瞬间共享落脚点与景深过渡。[`framing.js`](./src/framing.js) · [`desk-globe.js`](./src/look/desk-globe.js) · [`app.js`](./src/app.js)

<details>
<summary><strong>可选的素材与光照制作工具</strong>（日常运行与构建不需要）</summary>

运行所需的全部成品已包含在仓库中，仅在重新制作源素材或重烘光照时使用：

| 工具 | 用途 |
| --- | --- |
| [`tools/build_aeternum_crown.py`](./tools/build_aeternum_crown.py) | 在 Blender 空场景中运行（`--background --factory-startup`），重新生成钟楼八角铜塔顶并写入 `src/crown.js`。 |
| [`tools/build-aeternum-materials.mjs`](./tools/build-aeternum-materials.mjs) | 调用 `curl` 与 `cwebp` 下载转换 8 组 Poly Haven CC0 材质至 `finish/`，如 `node tools/build-aeternum-materials.mjs slate`。 |
| [`tools/aeternum-bake.cjs`](./tools/aeternum-bake.cjs) + [`tools/aeternum-light.cpp`](./tools/aeternum-light.cpp) | C++ 光线追踪离线烘焙器，重算 5 张遮光/间接光图集（`eaves`、`lanes`、`margins`、`return-land`、`return-walls`）。需 Playwright + Chromium、`clang++`、`cwebp`，并保持 `npm start` 运行。 |

</details>

---

## 许可与致谢

- 项目代码与自制程序化场景数据采用 **[MIT 许可](./LICENSE)** © 2026 **syt**。
- 3D 渲染基于 **[Three.js r170](./vendor/three.LICENSE.txt)**（MIT）。
- 8 组表面材质改编自 **[Poly Haven](https://polyhaven.com/license)**（CC0 1.0），逐项来源见 **[NOTICE](./NOTICE)**。
