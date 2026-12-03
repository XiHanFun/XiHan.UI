# 背景层

`@xihan-ui/backgrounds` 把一层会动的 WebGL2 背景铺到任意元素下面，或者把图片、文字、SVG 采样成粒子点云再让它们换形态。框架无关、零第三方依赖。它是可选的：三个适配器都把它声明为可选 peer，放在单独的子入口里，不用视觉效果的应用不会因为装了 `@xihan-ui/vue` 而多出一个 WebGL 引擎。

<BackgroundsSurfaceDiagram caption="效果对象或已注册的名字交给 createBackgroundSurface；有 WebGL2 时跑流动层与粒子层两个通道，没有时退成一层静态 CSS 背景" />

## 概念

### 它画的是什么

一张「画面」（surface）是宿主元素里一块铺满的 `<canvas>`，每帧画两个通道：

- **流动层**：一个片元着色器铺满整块画布，逐像素算颜色。渐变、流体、极光、星云都在这一层。
- **粒子层**：一批点。**程序化**粒子的位置在着色器里由粒子序号现算，不占内存、不需要 CPU 逐帧更新；**点云**粒子的位置来自一份数据（图片、文字采样出来的点），两份点云之间可以过渡。

两个通道共用同一段着色器代码，所以粒子能精确落在流动层的特征位置上，比如火花从闪电边界上迸出。着色器输出的颜色都已预乘透明度，画布可以是半透明的，底下的内容透得出来。

片元着色器、点精灵这些概念见 [MDN：WebGL](https://developer.mozilla.org/zh-CN/docs/Web/API/WebGL_API)；点云的一般含义见[维基百科：点云](https://zh.wikipedia.org/wiki/%E7%82%B9%E4%BA%91)。

### 为什么做成可选的一层

| 做法 | 代价 |
| --- | --- |
| 用视频或动图当背景 | 体积大、分辨率固定、不能跟随主题换色、不能响应指针 |
| 用 CSS 动画堆渐变 | 能做的效果有限，层数一多主线程吃紧 |
| 用 WebGL2（本包） | 需要显卡支持；每张画面占一个 WebGL 上下文，一页不宜开太多 |

本包把代价收住了：没有 WebGL2 时自动降级成静态 CSS 背景，不报错、不留白；滚出视口的画面不画，系统开启「减少动态效果」时时间轴冻结；所有画面共用一条 `requestAnimationFrame` 循环。

### 何时用、何时别用

- 适合：登录页、首页横幅、空状态、卡片的装饰背景、品牌展示、数据大屏的底图、把图标或文字变成粒子的过场。
- 别用：信息密集的业务表格页、需要长时间盯着读的正文区（会动的背景会分散注意力）；对低端设备或电池敏感的场景至少用 `eco` 画质或只放一张。

## 安装

```bash
pnpm add @xihan-ui/backgrounds
```

三个适配器各有一个子入口：`@xihan-ui/vue/backgrounds`、`@xihan-ui/react/backgrounds`、`@xihan-ui/web-components/backgrounds`，用到哪个引哪个。

## 快速开始

::: code-group

```vue [Vue]
<script setup lang="ts">
import { auroraEffect } from "@xihan-ui/backgrounds";
import { XhBackground } from "@xihan-ui/vue/backgrounds";
</script>

<template>
  <XhBackground :effect="auroraEffect" :params="{ speed: 1.4 }" style="min-height: 320px">
    <h1>标题浮在效果之上</h1>
  </XhBackground>
</template>
```

```tsx [React]
import { auroraEffect } from "@xihan-ui/backgrounds";
import { XhBackground } from "@xihan-ui/react/backgrounds";

export function Hero() {
  return (
    <XhBackground effect={auroraEffect} params={{ speed: 1.4 }} style={{ minHeight: 320 }}>
      <h1>标题浮在效果之上</h1>
    </XhBackground>
  );
}
```

```html [Web Components]
<script type="module">
  import { defineXhBackground } from "@xihan-ui/web-components/backgrounds";

  defineXhBackground();
</script>

<xh-background effect="aurora" params='{"speed":1.4}' style="min-height: 320px">
  <h1>标题浮在效果之上</h1>
</xh-background>
```

:::

不经适配器、直接用内核也只要一行：

```ts
import { auroraEffect, createBackgroundSurface } from "@xihan-ui/backgrounds";

const surface = createBackgroundSurface(document.querySelector<HTMLElement>("#hero")!, { effect: auroraEffect });
```

## 详细用法

### 内置效果

15 个：`aurora` `beam` `flow-field` `fluid` `glass` `grain` `mesh` `nebula` `orb` `particles` `plasma` `ripple` `sand` `starfield` `wave`。

| 名字 | 导出名 | 是什么 | 粒子 |
| --- | --- | --- | --- |
| `fluid` | `fluidEffect` | 流体墨色，连续色域缓慢翻涌，颜料微粒悬浮其中 | 程序化 |
| `glass` | `glassEffect` | 同一套流场但整体半透明，带高光与焦散 | 无 |
| `mesh` | `meshEffect` | 网格渐变，最轻的一档，适合大面积常驻背景 | 无 |
| `grain` | `grainEffect` | 胶片颗粒，只叠一层动态噪点，可以压在任何底色上 | 无 |
| `plasma` | `plasmaEffect` | 一道闪电边界把画面切成两半，火花甩向暗区；外部驱动 `progress` 时就是一根发光进度条 | 程序化 |
| `aurora` | `auroraEffect` | 色散的光带与顺着光带流动的光尘 | 程序化 |
| `beam` | `beamEffect` | 几条斜向光带缓慢横扫，比 `aurora` 安静 | 无 |
| `ripple` | `rippleEffect` | 同心波从热点扩散，粒子骑在波前上 | 程序化 |
| `orb` | `orbEffect` | 会呼吸、边缘带毛边的发光球 | 无 |
| `wave` | `waveEffect` | 几条正弦带自下而上层叠推移 | 无 |
| `starfield` | `starfieldEffect` | 三层视差星点，指针移动时近层跟得比远层快 | 程序化 |
| `nebula` | `nebulaEffect` | 厚重的多层云团，中间嵌着亮星 | 程序化 |
| `flow-field` | `flowFieldEffect` | 粒子被噪声流场推着走，画出持续变形的丝状纹理 | 程序化 |
| `particles` | `particlesEffect` | 显示点云，换形态时整体插值；可旋转、带景深 | 点云 |
| `sand` | `sandEffect` | 显示点云，换形态时像沙一样被风吹散、再从上风处飘来聚成 | 点云 |

`builtinEffects` 是这些效果对象组成的数组，`BUILTIN_EFFECT_NAMES` 是名字清单（纯字符串，引用它不会把效果对象带进包），`BuiltinEffectName` 是对应的字符串联合类型。

### 参数

每个效果用 `params` 声明一份参数规格：数值（`min`、`max`、`step`、默认值）、颜色（`#rgb` 或 `#rrggbb`）、布尔、枚举四类，每项带一个中文 `label`。取默认值、钳制越界、生成调参面板三件事都从它推出来：

```ts
import { fluidEffect } from "@xihan-ui/backgrounds";

fluidEffect.params.speed;
// { kind: "number", label: "速度", min: 0, max: 3, step: 0.05, default: 1 }
```

大多数效果都有这几项公共参数：

| 参数 | 名称 | 范围 | 默认 |
| --- | --- | --- | --- |
| `speed` | 速度 | 0 ~ 3 | 1 |
| `intensity` | 强度 | 0 ~ 2 | 1 |
| `opacity` | 不透明度 | 0 ~ 1 | 1 |
| `pointer` | 指针影响 | 0 ~ 2 | 1 |
| `grain` | 噪点 | 0 ~ 1 | 0.2 |
| `seed` | 随机种子 | 0 ~ 999 | 0 |

个别效果改了默认值（如 `mesh` 的 `speed` 为 0.5、`glass` 的 `opacity` 为 0.55），以各自的规格为准。各效果独有的参数：

::: details 全部效果的独有参数（括号里是默认值）

| 效果 | 独有参数 |
| --- | --- |
| `fluid` | `colorA` 主色（#ff2f92）、`colorB` 副色（#ff9a3c）、`colorC` 高光（#ffd2e2）、`colorD` 点缀（#ff5aa5）、`density` 微粒密度（0.5） |
| `glass` | `colorA` 主色（#3aa0ff）、`colorB` 副色（#7b5cff）、`colorC` 高光（#8ffff0）、`colorD` 阴影（#0b1b3a）、`sheen` 镜面高光 0~2（1） |
| `mesh` | 四个颜色同 `fluid`、`softness` 柔和度（0.7） |
| `grain` | `color` 颗粒色（#ffffff）、`scale` 颗粒粗细 0.2~4（1）、`monochrome` 单色（true）；`opacity` 默认 0.12 |
| `plasma` | `fill` 填充色（#7d0f24）、`glow` 辉光色（#ff5a1f）、`background` 底色（#160d10）、`progress` 进度（0.62）、`turbulence` 边界抖动 0~2（1）、`sparks` 火花密度（0.5） |
| `aurora` | `background` 底色（#0a0a0c）、`tint` 主色（#ff7a2a）、`cool` 冷色（#4aa8ff）、`mote` 光尘色（#ffc79a）、`level` 律动（0.6）、`band` 光带宽度 0.5~4（2.5）、`motes` 光尘密度（0.4） |
| `beam` | `background` 底色（#070a16）、`colorA`/`colorB`/`colorC` 三条光带（#4f7cff、#a45cff、#37e0c8）、`count` 光带数量 1~6（3）、`tilt` 倾角 −1.5~1.5（0.5）、`softness` 柔和度 0.05~1（0.45） |
| `ripple` | `background` 底色（#0d0906）、`glow` 辉光色（#ff8a1e）、`pulse` 脉冲（0）、`density` 波纹密度 20~320（150）、`falloff` 衰减 0.5~10（3.6）、`squash` 横向压扁 0.1~1（0.42）、`originX`/`originY` 热点位置（0.62、0.5）、`sparks` 粒子密度（0.5） |
| `orb` | `background` 底色（#05060c）、`core` 核心色（#ffffff）、`glow` 辉光色（#5b8cff）、`rim` 边缘色（#b45cff）、`radius` 半径 0.05~0.9（0.32）、`breath` 呼吸幅度（0.18）、`fuzz` 毛边（0.4） |
| `wave` | `background` 底色（#04121c）、`colorA` 近处（#0ea5b7）、`colorB` 远处（#1e3a8a）、`layers` 层数 1~6（4）、`amplitude` 振幅 0~0.5（0.09）、`frequency` 频率 0.5~12（3）、`baseline` 基线（0.55） |
| `starfield` | `background` 底色（#04050c）、`star` 星点色（#ffffff）、`accent` 点缀色（#8ab4ff）、`density` 星点密度（0.5）、`twinkle` 闪烁（0.6）、`drift` 漂移（0.25）、`parallax` 指针影响 0~2（1） |
| `nebula` | `background` 底色（#050416）、`colorA`/`colorB` 云色（#4c2a86、#0f5fa8）、`colorC` 高光（#ff9ad4）、`star` 星点色（#ffffff）、`density` 星点密度（0.35）、`contrast` 对比 0.2~3（1.2） |
| `flow-field` | `background` 底色（#0a0c14）、`colorA`/`colorB` 粒子色（#7cf6d0、#5b8cff）、`density` 粒子密度（0.6）、`scaleField` 流场尺度 0.4~6（2）、`stride` 步长 0.1~3（1） |
| `particles` | `background` 底色（#05060a）、`backgroundOpacity` 底色不透明度（0）、`pointSize` 点大小 0.2~8（2.2）、`zoom` 缩放 0.2~3（0.85）、`yaw` 水平旋转（0）、`pitch` 俯仰（0）、`autorotate` 自动旋转（true）、`spin` 自转速度 −2~2（0.25）、`depthFade` 景深淡出（0.45）、`turbulence` 湍流 0~2（0.35）、`noiseScale` 湍流尺度 0.2~6（1.7）、`swirl` 涡旋 0~2（0.3）、`breathe` 呼吸（0.25） |
| `sand` | 见下文「沙：吹散与聚成」 |

没写范围的数值参数都是 0~1。

:::

参数常来自界面滑块或持久化配置，所以解析是宽容的：数值越界钳到区间内、不是有限数时回到默认值；颜色不是合法的十六进制写法、枚举不在可选值里时回到默认值；规格里没有的键直接丢掉。一个坏值不会把整张背景打黑。这套解析也导出了：

| 函数 | 作用 |
| --- | --- |
| `defaultParams(specs)` | 取一份规格的全部默认值 |
| `resolveParam(spec, value)` | 按单项规格校正一个值 |
| `resolveParams(specs, values)` | 校正整份参数，丢掉未知键 |
| `isHexColor(value)` / `hexToRgb(value)` | 判断、解析十六进制颜色；解析失败返回黑色 `[0, 0, 0]` |
| `num` / `bool` / `str` / `rgb` | 从已校正的参数里按类型取值，写自定义效果的 `uniforms` 时用 |

`setEffect` 只把**显式设过**的参数带到新效果上，没碰过的项回到新效果自己的默认值。否则从 `mesh` 切到 `grain`，噪点会继承前者的不透明度 1，浓得完全不像它该有的样子。

### 注册与按名字取用

两条路，按场景选：

传效果对象：不经过注册表，没引用的效果会被打包器摇掉。只用少数几个效果时选它。

```ts
import { auroraEffect, createBackgroundSurface, nebulaEffect } from "@xihan-ui/backgrounds";

const surface = createBackgroundSurface(el, { effect: auroraEffect });
surface.setEffect(nebulaEffect);
```

按名字：适合效果名存在配置里、由界面下拉切换。名字要先注册：

```ts
import { auroraEffect, createBackgroundSurface, nebulaEffect, registerBuiltinEffects, registerEffects } from "@xihan-ui/backgrounds";

registerBuiltinEffects(); // 15 个内置效果全部注册
registerEffects([auroraEffect, nebulaEffect]); // 或只注册用到的效果

createBackgroundSurface(el, { effect: "aurora" });
```

这 15 个不自动注册，是因为注册表一旦静态引用它们，任何用到 `createBackgroundSurface` 的应用都会把它们全部打进包：实测约 37 kB（gzip 约 10 kB），占整包四成。

注册表的全部函数：

| 函数 | 作用 |
| --- | --- |
| `registerEffect(effect)` | 注册一个；同名的后注册覆盖先注册 |
| `registerEffects(effects)` | 批量注册 |
| `registerBuiltinEffects()` | 注册全部内置效果 |
| `getEffect(name)` | 按名字取，没有时返回 `undefined` |
| `effectNames()` | 已注册的名字，按注册顺序 |
| `clearEffects()` | 清空注册表 |
| `resolveEffect(effectOrName)` | 对象原样返回，名字查表；没注册时抛错，错误信息会指明该调哪个注册函数、该效果的导出名是什么 |

### 创建画面

`createBackgroundSurface(target, options)` 的 `target` 可以是：

- **容器元素**：库在里面插一块铺满的画布（绝对定位、`z-index: -1`、`pointer-events: none`），并给容器写上 `isolation: isolate`，所以内容照常浮在效果之上，画布永远不挡交互，负层号也逃不出容器。指针事件监听在容器上。
- **`<canvas>` 元素**：直接在它上面画，不插新节点，也不改它的样式。

容器必须是画布的定位祖先：

- 容器已有定位（内联或写在类名里）：不做任何修改；
- 计算出来是 `static`：写一句内联 `position: relative` 兜底；
- 容器还没进入文档：先不挂画布也不写定位（此时算不出样式，贸然写入会盖掉类名里的定位），等它进入文档、有了盒子再判定一次。

所以容器的定位写在类名里是安全的。在服务端调用 `createBackgroundSurface` 会直接抛错，它需要 DOM。

选项：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `effect` | 必填 | 效果对象或已注册的名字 |
| `params` | 无 | 参数，未给的项取默认值 |
| `quality` | `"auto"` | 画质，见下表 |
| `pointer` | `true` | 在容器上监听指针；想自己喂坐标就关掉，改调 `setPointer` |
| `autoplay` | `true` | 创建后立即播放 |
| `respectReducedMotion` | `true` | 尊重「减少动态效果」：时间轴冻结，画面停在当前帧，点云换形态直接落到终态 |
| `pauseOffscreen` | `true` | 滚出视口（外扩 160px 的范围）后不再绘制 |

「减少动态效果」的判定与全站动效一致：先看宿主所在容器上的 `data-motion`，再看系统设置，见[动效](/guide/motion)。

画质 `quality` 四档（`auto` / `high` / `balanced` / `eco`）：

| 档位 | 像素比上限 | 程序化粒子数量 |
| --- | --- | --- |
| `high` | 2 | 100% |
| `balanced` | 1.5 | 70% |
| `eco` | 1 | 40% |
| `auto` | 按设备推断：逻辑核数不超过 4 用 `eco`；核数至少 8 且像素比不超过 2 用 `high`；其余用 `balanced` | |

实际渲染分辨率是「设备像素比与档位上限取小」再乘以效果自己的 `scale`（画面本身柔和的效果把它调低，省掉大半像素）。

### 画面实例

`createBackgroundSurface` 返回的 `BackgroundSurface`：

| 成员 | 说明 |
| --- | --- |
| `canvas` | 画布元素 |
| `backend` | `"webgl2"`，或降级时的 `"css"` |
| `effect` | 当前效果对象 |
| `playing` | 是否在播放 |
| `setEffect(effect)` | 换效果，参数规则见上文 |
| `setParams(patch)` | 合并一部分参数 |
| `getParams()` | 当前生效的整份参数 |
| `setQuality(quality)` | 换画质，会重建着色器程序，别每帧调 |
| `setPointer(x, y, active = true)` | 手动喂指针位置，0~1，原点在左下角 |
| `setCloud(cloud, { duration })` | 换点云，见下文 |
| `play()` / `pause()` | 播放、暂停 |
| `resize()` | 手动触发一次尺寸检查；平时每帧会自动检查 |
| `destroy()` | 释放 GPU 资源、移除画布与监听 |

浏览器对一个页面能同时持有的 WebGL 上下文数量有上限（通常十几个），超出后最早创建的会被丢弃。画面会捕获上下文丢失、发一条诊断警告，并在浏览器恢复上下文后自动重建。用不到的画面要及时 `destroy()`。

没有 WebGL2 时会发一条诊断警告，返回一个 `backend` 为 `"css"` 的降级画面：画布的 CSS 背景写成效果的 `fallback(params)`（多数效果是一张渐变，`grain` 与 `sand` 是透明），`playing` 为 `false`；`setEffect`、`setParams` 会重画这层静态背景，其余方法什么都不做。接口保持一致，调用方不用判断。

### 点云

图片、文字、SVG、参数方程都归一到一种表示 `PointCloud { count, positions, colors, sizes? }`：`positions` 是 xyz 三元组（约定在 −1 ~ 1），`colors` 是 rgb 三元组（0 ~ 1），`sizes` 是每点相对大小（缺省全为 1）。换形态永远只是换一份点云。

<BackgroundsCloudDiagram caption="文字、图片、SVG、内置形状都先采样成 PointCloud，再交给 setCloud；particles 逐点插值，sand 吹散再聚成" />

```ts
import { createBackgroundSurface, particlesEffect, shapeCloud, textToCloud } from "@xihan-ui/backgrounds";

const surface = createBackgroundSurface(el, { effect: particlesEffect });
surface.setCloud(shapeCloud("heart"));
await document.fonts.ready; // 用网页字体时先等字体就绪
surface.setCloud(textToCloud("曦寒", { count: 8000 }), { duration: 1.2 });
```

`setCloud` 只在效果的粒子层是点云模式（`particles`、`sand` 或自定义的点云效果）时有意义，否则发诊断警告。`duration` 是过渡秒数，0 表示立刻切换；不给时，已有形状之间过渡 1.1 秒，第一份点云入场 1.4 秒。`particles` 的第一份点云从一圈球壳上飞来，之后的换形态逐点插值。

采样来源：

| 函数 | 输入 | 同步 / 异步 | 专有选项（缺省） |
| --- | --- | --- | --- |
| `textToCloud(text, options)` | 文字，`\n` 换行 | 同步 | `fontSize`（160）、`fontFamily`（system-ui, sans-serif）、`fontWeight`（700）、`font`（整句字体写法，给了就忽略前三项）、`lineHeight`（1.15）、`padding`、`letterSpacing`；缺省按不透明度采样、统一用 `color` |
| `imageToCloud(source, options)` | 图片地址、`<img>`、`<canvas>`、`<video>`、`ImageBitmap`、`Blob` | 异步 | `resolution` 栅格化长边（320）、`crossOrigin`（`"anonymous"`） |
| `drawableToCloud(source, options)` | 已经能直接绘制的 `<img>`、`<canvas>`、`<video>`、`ImageBitmap` | 同步 | 同上 |
| `pathToCloud(d, options)` | SVG 路径的 `d` 字符串 | 同步 | `viewBox`（[0, 0, 100, 100]）、`resolution`（320）、`mode`：`fill` 或 `stroke`、`strokeWidth`（2）；缺省统一用 `color` |
| `svgToCloud(svg, options)` | 一整段 SVG 标记 | 异步 | 同 `imageToCloud` |
| `shapeCloud(name, options)` | 内置形状名 | 同步 | `count`（9000）、`seed`、`colors`（三色渐变）、`depth`（1） |

`SHAPE_NAMES` 列出全部内置形状：`heart` `sphere` `torus` `ring` `disc` `grid` `spiral` `cube` `wave`；`heartAt(t)` 返回心形曲线上的一点。

除 `shapeCloud` 外，采样都接受这组通用选项：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `count` | 12000 | 目标点数 |
| `channel` | `"alpha"` | 按不透明度（`alpha`）还是亮度（`luminance`）判断「这里有没有东西」 |
| `threshold` | 0.08 | 权重低于它的像素排除 |
| `invert` | `false` | 反相，取暗处；白底黑字的图必须打开 |
| `depth` | 0 | z 轴厚度，0 是纯平面 |
| `jitter` | 1 | 亚像素抖动，避免点排成整齐的网格 |
| `keepColor` | `true` | 保留像素原色；关掉则统一用 `color` |
| `color` | `"#ffffff"` | `keepColor` 关闭时的颜色 |
| `sizeByWeight` | `false` | 亮处的点更大 |
| `seed` | 固定值 | 随机种子，同样输入得到同样的点云 |

跨域图片没有 CORS 授权时画布会被污染、读不出像素，这时得到一份空点云（`count` 为 0），不会抛错。`loadImage(src, crossOrigin?)` 单独加载图片，失败时 reject。

自己造点云或加工已有点云的工具：

| 函数 | 作用 |
| --- | --- |
| `createCloud(positions, colors, sizes?)` | 从数组建一份点云 |
| `normalizeCloud(cloud)` | 居中并等比缩放到边长为 2 的立方体里 |
| `mergeClouds(clouds)` | 拼成一份 |
| `resample(src, srcCount, dstCount, stride)` | 把一组逐点数据重采样成另一个点数 |
| `boundsOf(cloud)` | 包围盒 `{ min, max }` |
| `lerpArrays(a, b, t)` | 两组数据按比例插值 |
| `scatterShell(count, radius, seed?)` | 在球壳上随机撒点 |
| `createRng(seed)` | 可复现的随机数生成器 |
| `sampleImageData(data, width, height, options)` | 从 RGBA 像素直接采样 |
| `rasterize(width, height, draw)` / `fitSize(width, height, limit)` | 离屏画一张图并取回像素；按长边上限等比收缩（不超过 `MAX_RASTER_SIZE`，即 1024） |

### 沙：吹散与聚成

`sand` 效果显示的也是点云，换形态的方式不同：粒子不是整体插值，而是被风吹散、再从上风处飘来落定。迎风一侧的先动，每一颗各走各的，飘散的一路渐渐看不见。粒子画成实心小点、常规叠加，不发光。

空点云在这里是合法的一端。第一份点云从无到有聚成；对着显示中的形状换成空点云，粒子走完退场才消失：

```ts
import { createBackgroundSurface, sandEffect, textToCloud } from "@xihan-ui/backgrounds";

const surface = createBackgroundSurface(el, { effect: sandEffect });

surface.setCloud(textToCloud("曦寒", { count: 12000 }), { duration: 2 }); // 聚成
surface.setCloud({ count: 0, positions: new Float32Array(0), colors: new Float32Array(0) }, { duration: 2.8 }); // 吹散
```

两份都不空时，前半程吹散旧的、后半程聚成新的。一张画面一次只演一段：退场途中再给新形状，新形状从无到有入场，退场的那份随即消失。要让「上一个吹散」与「下一个聚成」交叠，用两张画面轮流上场。

| 参数 | 作用（默认值） |
| --- | --- |
| `windAngle` | 风向，弧度，0 朝右（0） |
| `reach` | 吹出距离，以点云单位计，点云的长边是 2（1.4） |
| `sweep` / `scatter` | 风头从迎风一侧扫到背风一侧占整段时长的比例（0.3）、每颗粒子各自再错开的比例（0.15） |
| `turbulence` / `lift` | 风场的湍流强弱（0.6）、飘散时的上扬（0.3） |
| `zoom` / `originX` / `originY` | 形状大小（0.85）与它的中心落在画布哪里（0.5、0.5，原点在左下角） |
| `pointSize` / `shimmer` | 沙粒大小，CSS 像素（1.8）、落定之后的微颤（0.1） |

### 在 Vue 里用

`@xihan-ui/vue/backgrounds` 提供三种用法，从轻到重：

```vue
<script setup lang="ts">
import { auroraEffect, fluidEffect, nebulaEffect } from "@xihan-ui/backgrounds";
import { XhButton } from "@xihan-ui/vue";
import { useBackground, vBackground, XhBackground } from "@xihan-ui/vue/backgrounds";

const visual = useBackground({ effect: fluidEffect });
</script>

<template>
  <!-- 指令：给任意元素或组件的根元素铺一层背景，不用改组件 -->
  <XhButton v-background="auroraEffect">
    提交
  </XhButton>
  <div v-background="{ effect: auroraEffect, params: { speed: 1.6 } }" />

  <!-- 组件：插槽内容浮在效果之上 -->
  <XhBackground :effect="nebulaEffect" :params="{ density: 0.8 }">
    <h1>标题浮在效果上</h1>
  </XhBackground>

  <!-- 组合式函数：拿到画面实例，接自定义调度或调参面板 -->
  <div :ref="visual.attach" />
</template>
```

- `vBackground` 的值可以是效果对象、名字，或一份完整选项 `{ effect, params, quality, … }`。值变化时只同步 `effect` 与 `params`；元素卸载时销毁画面。指令没有全局注册，在用到的组件里导入即可。
- `XhBackground` 的 props：`effect`（必填）、`params`、`quality`、`cloud`、`morphDuration`、`pointer`、`autoplay`、`respectReducedMotion`、`pauseOffscreen`（后四个缺省 `true`）、`as`（渲染成哪个标签，缺省 `div`）。`effect`、`quality`、`params`、`cloud`、`autoplay` 变化时同步到画面；第一份 `cloud` 直接就位，之后的才走过渡。`pointer`、`respectReducedMotion`、`pauseOffscreen` 只在创建时读取。组件不带 `data-scope`，不归任何皮肤管。用模板 ref 拿到的组件实例上暴露了下面 `useBackground` 的全部成员。
- `useBackground(options)` 返回 `surface`（`ShallowRef`，未挂载时为 `null`）、`attach`（作函数式 ref，同一元素重复交入不会重建）、`setEffect`、`setParams`、`setCloud`、`play`、`pause`、`destroy`。在组件里调用时随组件卸载自动销毁，在 setup 之外调用要自己 `destroy()`。

### 在 React 里用

`@xihan-ui/react/backgrounds` 提供组件与钩子：

```tsx
import { fluidEffect, nebulaEffect } from "@xihan-ui/backgrounds";
import { useBackground, XhBackground } from "@xihan-ui/react/backgrounds";

export function Cover() {
  const visual = useBackground({ effect: fluidEffect });

  return (
    <>
      <XhBackground effect={nebulaEffect} params={{ density: 0.8 }}>
        <h1>标题浮在效果上</h1>
      </XhBackground>
      <div ref={visual.ref} />
    </>
  );
}
```

- `XhBackground` 的 props 与 Vue 同名同义，另外接受 `div` 的全部属性（`className`、`style`、事件等）。
- `useBackground(options)` 返回 `surface`（ref 对象，读 `.current`）、`ref`（回调 ref，身份跨渲染稳定）、`setEffect`、`setParams`、`setCloud`、`play`、`pause`、`destroy`。元素卸载时 React 会把 `null` 交给 `ref`，画面随之销毁，不需要另写清理效应。

React 没有指令；给其他组件加背景，就把 `visual.ref` 交给那个组件，只要它把 `ref` 转发到自己的根元素。

### 在 Web Components 里用

```ts
import { defineXhBackground } from "@xihan-ui/web-components/backgrounds";

defineXhBackground();
```

`defineXhBackground()` 注册 `<xh-background>`，并把内置效果一并注册进注册表，所以 `effect="aurora"` 直接可用；代价是这条入口一定带上全部 15 个效果。

| 属性 | 说明 |
| --- | --- |
| `effect` | 效果名；用 JS 属性赋值时也可以给效果对象 |
| `quality` | 画质档位 |
| `params` | 参数，写成 JSON 对象 |
| `paused` | 暂停绘制 |
| `pointer` / `reduced-motion` / `pause-offscreen` | 对应三个开关，写 `"false"` 关闭 |

方法：`setCloud(cloud, options)`（画面还没建好时先收着，建好后补上）、`getSurface()`（拿底层画面实例）。元素是行内显示时会改成 `display: block`；移出文档时销毁画面。创建失败（比如效果名没注册）只发一条诊断错误，不会抛出。

## 进阶与大型项目建议

- **控制画面数量**。每张画面一个 WebGL 上下文。列表里每张卡片都要背景时，不要每张一个画面：给整个列表区域放一张，或只给悬停中的那张创建。
- **按需引入**。只用一两个效果就传效果对象；效果名存在后端配置里才注册，且只注册配置里可能出现的那几个。Web Components 入口一定带全部效果，对体积敏感的页面改用内核 API。
- **画质分级**。常驻的大面积背景用 `mesh`、`grain` 或 `eco` 画质；需要精致效果的展示页再开 `high`。也可以按设备、按用户的「节能模式」偏好调 `setQuality`。
- **跟随主题**。参数里的颜色就是普通十六进制值，主题切换时把主题色读出来 `setParams` 进去即可；需要深浅两套时各存一份参数。
- **服务端渲染**。画面只能在客户端创建：Vue 的 `useBackground`、`XhBackground` 与 React 的组件都在元素挂载后才创建，服务端只输出空的宿主元素；直接调内核时放进 `onMounted` 或 `useEffect`。渲染方式的取舍见 [CSR 与 SSR](/concepts/rendering)。
- **调度**。所有画面共用一条 `requestAnimationFrame` 循环，帧间隔超过 50ms 时按 50ms 算，切回标签页时动画不会一下跳很远。`scheduledCount()` 可以查此刻有几个在跑，排查泄漏时有用。

## 扩展与二次开发

### 写一个效果

```ts
import type { EffectContext } from "@xihan-ui/backgrounds";
import { colorSpec, defineEffect, num, numberSpec, registerEffect, rgb } from "@xihan-ui/backgrounds";

export const stripesEffect = defineEffect({
  name: "stripes",
  params: {
    // (label, min, max, step, default)
    speed: numberSpec("速度", 0, 3, 0.05, 1),
    tint: colorSpec("主色", "#3b82f6"),
    opacity: numberSpec("不透明度", 0, 1, 0.01, 0.6),
  },
  fragment: `
uniform vec3 u_tint;
uniform float u_speed;
uniform float u_opacity;
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float band = 0.5 + 0.5 * sin((uv.x + uv.y) * 24.0 - u_time * u_speed * 2.0);
  float a = u_opacity * band;
  fragColor = vec4(u_tint * a, a); // 输出预乘 alpha
}`,
  uniforms: (ctx: EffectContext) => ({
    u_tint: rgb(ctx.params, "tint"),
    u_speed: num(ctx.params, "speed"),
    u_opacity: num(ctx.params, "opacity"),
  }),
  fallback: params => `linear-gradient(135deg, ${String(params.tint)}, transparent)`,
  scale: 0.75,
});

registerEffect(stripesEffect);
```

效果对象 `BackgroundEffect` 的字段：

| 字段 | 说明 |
| --- | --- |
| `name` | 注册用的名字 |
| `params` | 参数规格，用 `numberSpec(label, min, max, step, default)`、`colorSpec(label, default)`、`boolSpec(label, default)`、`enumSpec(label, values, default)` 写 |
| `shared` | 两个通道共用的 GLSL：uniform 声明与函数 |
| `fragment` | 流动层的片元着色器主体，含 `main()`，写 `fragColor` |
| `particles` | 粒子层，见下文 |
| `uniforms(ctx)` | 每帧算 uniform；`ctx` 有 `params`、`width`、`height`（物理像素）、`time`（秒，暂停时不走） |
| `fallback(params)` | 没有 WebGL2 时用作画布的 CSS `background` |
| `scale` | 渲染分辨率倍率 |

每帧总会上传这几个 uniform，着色器里直接用：`u_resolution`、`u_time`、`u_pointer`（0~1，原点在左下角）、`u_pointerAmt`（指针在场程度，离开后平滑落到 0）、`u_px`（CSS 像素到物理像素的倍率）。公共片段里还有 `hash13`、`vnoise`、`fbm`、`fbm3`、`curl`、`grain`、`aspectOf` 这几个噪声与工具函数。

### 粒子层

`particles` 有两种模式，都可以用 `blend`（`add` 发光叠加，缺省；`normal` 常规叠加）与 `sprite`（`soft` 软圆点，缺省；`solid` 实心圆点）定外观：

- `{ mode: "procedural", count, body }`：`count` 是数量或 `(params) => 数量`；`body` 实现 `void particle(int id, out vec2 pos, out float size, out vec4 color)`，`pos` 是 0~1 的画布坐标，`size` 是 CSS 像素直径。数量会再乘以画质档位的比例。
- `{ mode: "cloud", body, travel? }`：`body` 实现 `vec3 displace(vec3 p, float seed, float t)`，返回扰动后的位置。不给 `travel` 时全部粒子按同一个进度在两份点云之间插值。

要每颗粒子各走各的，再给一段 `travel`：

```ts
import { defineEffect } from "@xihan-ui/backgrounds";

export const myCloud = defineEffect({
  name: "my-cloud",
  params: {},
  particles: {
    mode: "cloud",
    body: "vec3 displace(vec3 p, float seed, float t) { return p; }",
    // presence.x / presence.y 为 1 表示上一份 / 下一份点云存在；blend 是颜色取到哪，alpha 是可见度
    travel: `
vec3 travel(vec3 from, vec3 to, vec2 presence, float morph, float seed, float t, out float blend, out float alpha) {
  float own = clamp(morph * 1.5 - seed * 0.5, 0.0, 1.0); // 每颗晚出发一点
  blend = own;
  alpha = 1.0;
  return mix(from, to, own);
}`,
  },
});
```

给了 `travel` 的效果，空点云就是合法的一端，哪一端是空的由 `presence` 告知；返回的位置之后照常过一遍 `displace`。

### 做调参面板

参数规格自带 `kind`、`label`、范围与步长，遍历 `effect.params` 就能生成一组滑块、取色器与开关，改动时调 `surface.setParams({ [key]: value })`，读当前值用 `surface.getParams()`。

### 接入自己的动画循环

画面默认挂在共享调度器上。已有自己的循环（比如游戏引擎）时，可以用 `joinScheduler({ tick })` 把别的逐帧任务也挂到同一条循环上，返回的函数用于退出；`tick(dt)` 的 `dt` 单位是秒。

## 常见问题

**按名字创建时报错「没有注册」？**
内置效果不自动注册。在应用入口调一次 `registerBuiltinEffects()`，或只注册用到的；或者改为直接传效果对象。Web Components 的 `defineXhBackground()` 已经替你注册了。

**背景盖住了内容，或者跑到了别的元素上？**
画布绝对定位在宿主里。检查宿主是否被别的样式改成了 `position: static !important`，或者宿主自己设了 `overflow: visible` 又没有尺寸。宿主需要有高度。

**页面上开了很多个，最早的那几个变黑了？**
WebGL 上下文超出了浏览器上限。合并画面，或及时 `destroy()` 不再显示的。

**在某些机器上只看到一张静止的渐变？**
那台机器没有 WebGL2，画面降级成了 CSS 背景，属于预期行为。`surface.backend` 为 `"css"` 时可以据此隐藏调参面板。

**系统开了「减少动态效果」后背景不动了？**
这是 `respectReducedMotion` 的作用。确有必要时传 `false`，但请先想清楚这层动画是否真的必要。

## 延伸阅读

- [动效](/guide/motion)：减少动态效果的判定
- [Vue 适配器](/adapters/vue)、[React 适配器](/adapters/react)、[Web Components 适配器](/adapters/web-components)
- [MDN：WebGL](https://developer.mozilla.org/zh-CN/docs/Web/API/WebGL_API)
- [MDN：prefers-reduced-motion](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media/prefers-reduced-motion)
- [MDN：IntersectionObserver](https://developer.mozilla.org/zh-CN/docs/Web/API/IntersectionObserver)
- [维基百科：点云](https://zh.wikipedia.org/wiki/%E7%82%B9%E4%BA%91)
