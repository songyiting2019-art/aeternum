# 水晶球平台

平台提供玻璃球、表盘、天气和渲染工具。示例用草地、塔楼和九座小屋演示如何接入自己的场景。下文的模块路径相对于 `src/`。

## 一句话

玻璃球本身（天空、玻璃、胡桃木铜座、两圈铜表盘、昼夜、雨雪、摇雪）和底层的造型/渲染工具，已经不认识山谷里的任何东西。山谷是插在球里的一个"世界"。

## 哪些算平台

清单写在 `tools/aeternum-platform.mjs` 的 `core` 里，以它为准。大致分四组：

| 组 | 文件 | 管什么 |
|---|---|---|
| 造型和渲染 | `runtime/` 全部、`atelier.js`、`math.js`、`chamfer.js`、`batch-areas.js`、`polyline.js`、`mirror-plane.js`、`ripples.js` | 合批、几何缓存、可见性裁剪、阴影、分级、后台建模的数据包 |
| 玻璃球 | `globe.js`、`globe-size.js`、`movement.js`、`chimes.js`、`look/brass.js`、`look/carving.js`、`look/dial-*.js`、`look/snowstorm.js`、`look/daylight.js` | 天空和云、玻璃、铜座、表盘转动和声音、昼夜雨雪、摇雪、精修版的日光 |
| 手势 | `zoom.js`、`touch.js`、`motion.js` | 放大镜缩放、摇杆、手机体感摇雪 |
| 最小场景 | `platform-demo.html`、`platform-demo.js` | 只用平台文件跑起来的空球，验证平台能独立工作 |

## 世界怎么插进球里

`globe(scene, world, 选项)`，选项都可以不给：

- `cover`：雨雪被什么挡住。山谷给的是屋顶、站台、隧道和行驶中的车厢（`shelter.js` 的 `precipitationCover()`）。不给就到处都落。
- `evening(state)`：黄昏点灯时额外压暗多少。山谷给的是守夜人巡灯的进度。

球的尺寸在 `globe-size.js`。`layout.js` 从那里转出这几个数，山谷里的老代码不用改。

精修版的外观（`look/materials.js` 里的 `art`）是山谷这边的总调色板，它把 `brassFoot`、`illuminate`、`snowstorm` 这几样平台部件接到球上。新世界要么写自己的调色板，要么像最小场景那样先用 `painted()` 的朴素材质。

## 还没拆的，和为什么

- **书房里的桌上球**（`look/desk-globe.js`、`look/crystal.js`、`reveal.js`、`look/probes.js`、`framing.js`）：精修版从球外看到的，其实是古堡书房桌上的那颗球，里面就是同一个山谷。这是"球里有球"的设定本身，绑在古堡上。新世界的"球外"放在哪个房间、要不要也有一颗桌上球，是游戏设计的事，定了再拆。
- **走路和带路**（`walk.js` 和它带的 `tour.js`、`guide.js`、`paths.js` 等）：路线、地名、楼梯全是山谷的。
- **`look/materials.js`**：精修版调色板，引了五十来个山谷专用的外观文件。

这几样不影响平台本身，新世界可以先不要。

## 规矩

1. 平台文件只能引用平台文件和 `vendor/three.module.min.js`。
2. 改了平台文件跑一次：`node tools/aeternum-platform.mjs check`。
3. 要单独拿走平台（开源、做新球）：`node tools/aeternum-platform.mjs export <目录>`。导出的目录保持原来的相对路径，用任何静态服务器打开 `index.html` 就能跑。
