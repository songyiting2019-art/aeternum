# 永恒之境 · Aeternum

一座山城，住在书桌上。  
*An interactive miniature town inside a glass globe, built with Three.js.*  
**syt** · WebGL 2 · JavaScript

拨动底座的上环，把时间调到黄昏。看点灯人沿街走过，湖面上也会一盏盏亮起来。双击玻璃，走进刚才掌心里的小镇。

## 第一次来

在项目根目录运行 `npm start`，打开 [本地小镇](http://127.0.0.1:8127/)。建议使用 Node.js 22.14 或更高版本，以及支持 WebGL 2 的浏览器。运行和测试都无需安装 npm 依赖。请通过 HTTP 打开页面，直接双击 HTML 会影响模块和后台线程的加载。

| 想做什么 | 操作 |
| --- | --- |
| 端详玻璃球 | 拖动旋转，滚轮或双指缩放，按空格摇雪 |
| 等一场雪 | 上环切换昼夜，下环切换天气。键盘可用 `T` 和 `R` |
| 进镇逛逛 | 双击玻璃或按回车。拖动看四周，按 `WASD`、方向键或用屏幕摇杆移动 |
| 坐一趟火车 | 在镇里点「带路」，沿湖走到西站，乘车到东站。途中可以调速和停下 |
| 自由探索 | 靠近码头、房门或站台，按画面提示操作。点「回到球外」离开小镇 |

## 小镇是怎么搭起来的

- **山路和铁路**　先确定湖岸、街巷和铁路线，再沿坡布置房屋。行人和火车共用车站位置，上下车时镜头跟着乘客过门。[地形](src/valley-plan.js) · [铁路](src/rail-line.js) · [带路](src/guide.js)
- **黄昏和雨夜**　把屋檐与巷道的遮光预先算进贴图。运行时再计算点灯顺序、橱窗光和湿路面的倒影。[点灯人](src/nightwatch.js) · [街灯](src/look/lanterns.js) · [雨街](src/look/wet-street.js)
- **玻璃球内外**　书桌和山城使用不同的相机视角。穿过玻璃时，两边的镜头对准同一处落脚点。[镜头](src/framing.js) · [玻璃球](src/look/desk-globe.js) · [场景入口](src/app.js)

## 修改与测试

运行 `npm test` 检查布局、通行、楼梯、列车、带路和机械运动等。想单独看地形和铁路，在本地地址后加 `?view=base`。加 `?compare=1` 可以在同一机位切换基础材质与完整材质。

发布静态网页只需将 `index.html`、`style.css`、`src/`、`finish/` 和 `vendor/` 放在同级目录，保留 [LICENSE](LICENSE) 和 [NOTICE](NOTICE)。所有运行资源都在本地，支持部署到子目录。

<details>
<summary>可选的素材制作工具</summary>

运行所需的成品已包含在仓库中。以下工具只在修改素材时使用。

| 工具 | 用途 |
| --- | --- |
| [铜塔顶](tools/build_aeternum_crown.py) | 在 Blender 的空场景运行，按截面生成塔顶并写入 `src/crown.js` |
| [表面材质](tools/build-aeternum-materials.mjs) | 调用 curl 和 cwebp 下载并转换 Poly Haven 贴图。运行 `node tools/build-aeternum-materials.mjs slate` 会替换屋顶材质 |
| [光照烘焙](tools/aeternum-bake.cjs) | 需要 Playwright、对应 Chromium、clang++ 和 cwebp。保持本地服务运行，在另一个终端执行 `node tools/aeternum-bake.cjs`。默认输出到 `output/light/`，检查后再替换 `finish/` 中对应的五张贴图 |

</details>

## 许可

项目代码和自制场景数据采用 [MIT](LICENSE)。Three.js r170 保留[原许可](vendor/three.LICENSE.txt)。八组表面材质来自 [Poly Haven](https://polyhaven.com/license)，采用 CC0，逐项来源见 [NOTICE](NOTICE)。
