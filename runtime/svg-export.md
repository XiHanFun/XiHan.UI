来源：https://ui.docs.xihanfun.com/runtime/svg-export

# SVG 导出

`@xihan-ui/core/svg-export` 把页面上的 SVG 导出成文件：克隆成能单独打开的一份，序列化成文本，再按倍率与底色栅格化成 PNG。用 SVG 画的内容（流程图、图表、示意图）导出图片都可以走这三步，宿主只管把自己的场景画成一份 SVG；流程设计器的导出图片就是这样做的。

只在浏览器里用：克隆要读计算样式，栅格化要用 `Image` 与 `canvas`。零第三方依赖。

```ts
import { rasterizeSvg, serializeSvg, standaloneSvg } from "@xihan-ui/core/svg-export";

const copy = standaloneSvg(chart.querySelector("svg")!, {
  include: element => element.getAttribute("data-part") !== "hit", // 只供命中的透明粗线不导出
});
const svgFile = new Blob([serializeSvg(copy)], { type: "image/svg+xml" });
const pngFile = await rasterizeSvg(copy, { scale: 2, background: "#ffffff" });
```

## 概念

### 解决什么问题

页面上的 SVG 并不是一份完整的图：颜色、线宽、字体来自样式表与设计令牌（CSS 变量、`currentColor`、类选择器），交互靠 `class`、`data-*`、事件属性与 ARIA。直接把 `outerHTML` 存成文件，离开页面打开就只剩黑色的线条与默认字体；带 `oklch()` 这类新写法的颜色，办公软件与矢量编辑器也认不出。

导出要做三件事：

- **把样式落到元素上**：读每个元素此刻的计算样式，把决定外观的那几项写成属性，令牌与继承来的值都换成具体值。
- **去掉对页面的依赖**：样式表、脚本、交互属性一律不带，颜色换成通用的 sRGB 十六进制。
- **按需换成位图**：聊天、文档插图、邮件只认图片时，按倍率画进画布导出 PNG。

### 矢量还是位图

| 格式 | 代价 | 适合 |
| --- | --- | --- |
| `.svg` | 文字按打开它的那台机器上的字体显示，字体不一致时排版会变；元素越多文件越大；少数只认位图的地方放不进去 | 打印、再编辑、放进文档后还要缩放；需要文字可选、可搜索 |
| `.png` | 分辨率在导出时定死，放大会糊；画布有尺寸上限；网页字体换成本机系统字体 | 聊天、邮件、文档插图；需要「看起来和屏幕上一样」的快照 |

两种都给时，先克隆一次，再从同一份克隆分别写 SVG 与 PNG。PNG 给高分屏看时用 `scale: 2`。

**何时用**：内容本身是 SVG（自己画的图表、流程图、示意图），要导出成文件。

**何时别用**：要截取 HTML 画的界面（这个入口只处理 SVG 子树，HTML 部分要自己转成 SVG 元素，见下文[与 HTML 部分拼在一起](#与-html-部分拼在一起)）；要在服务端无界面地出图（克隆依赖浏览器算出的计算样式）。

## 引入

`@xihan-ui/core/svg-export` 在 `@xihan-ui/core` 里，安装任意一个适配器即自动获得。它导出三个函数与两个选项类型：

| 导出 | 作用 |
| --- | --- |
| `standaloneSvg(source, options?)` | 克隆出能单独打开的 SVG 元素，选项类型 `StandaloneSvgOptions` |
| `serializeSvg(svg)` | 把 SVG 元素写成 `.svg` 文本 |
| `rasterizeSvg(svg, options?)` | 把 SVG 元素或文本画成 PNG，返回 `Promise<Blob>`，选项类型 `RasterizeSvgOptions` |

## 导出流程

> 图：先把页面上的 SVG 克隆成独立的一份，再分两路：写成 SVG 文本，或画进画布导出 PNG

三个函数各管一步，可以单独用：已经有一份独立 SVG 文本时，直接把文本交给 `rasterizeSvg`；只要 SVG 文件时不必栅格化。

## 独立的 SVG

`standaloneSvg(source, { include? })` 从 `source` 起逐个元素克隆，返回新的 `<svg>` 元素。`source` 必须在文档里（要读计算样式）；返回的克隆不在文档里，可以再改再拼。

| 选项 | 说明 | 缺省 |
| --- | --- | --- |
| `include` | `(element) => boolean`，返回 `false` 的元素连同子树不进克隆，如只供命中的透明粗线、选中框、拖拽手柄 | 全收 |

### 写成属性的表现属性

逐个元素读计算样式，只抄下面这张白名单，其余计算样式一概不抄：

| 属性 | 初始值 | 会继承 |
| --- | --- | --- |
| `fill` | — | 是 |
| `fill-opacity` | `1` | 是 |
| `stroke` | — | 是 |
| `stroke-width` | — | 是 |
| `stroke-opacity` | `1` | 是 |
| `stroke-dasharray` | `none` | 是 |
| `stroke-linecap` | `butt` | 是 |
| `stroke-linejoin` | `miter` | 是 |
| `opacity` | `1` | 否 |
| `visibility` | `visible` | 是 |
| `font-family` | — | 是 |
| `font-size` | — | 是 |
| `font-style` | `normal` | 是 |
| `font-weight` | — | 是 |
| `text-anchor` | `start` | 是 |
| `dominant-baseline` | `auto` | 否（SVG 1.1 里不继承，逐个照写） |

写哪些、不写哪些：

- **根上**：等于初始值的不写；没有列初始值的（`fill`、`stroke`、`stroke-width`、字体三项）总是写。
- **子元素**：会继承的属性与父元素的值相同时不写，交给继承；与父元素不同时照写，哪怕等于初始值。不继承的两项与初始值比较。一张图里成百上千个文字元素的字体、字号因此不会逐个重复。
- **具体值**：设计令牌、`currentColor` 与继承来的值都换成浏览器算好的具体值。

### 颜色换成 sRGB

`fill` 与 `stroke` 的颜色一律换成 sRGB 的 `#rrggbb`，办公软件与矢量编辑器这类只认 sRGB 的工具也能打开：

- 换算用 `@xihan-ui/core/color` 的 `colorParse`（见[子路径导出](/npm-package-dependency#子路径导出)）：认 `#hex`、`rgb()`、`hsl()`、`oklch()`、`oklab()` 与 `color(srgb …)` / `color(srgb-linear …)`，本库令牌与 `color-mix()` 算出来的颜色都在其中。
- 超出 sRGB 色域的颜色按通道裁剪，每一路夹回 0–255，不做感知映射：`oklch(0.9 0.4 30)` 会裁成 `#ff0000`。
- 颜色自带的透明度乘进 `fill-opacity` / `stroke-opacity`，保留三位小数：`rgba(0, 0, 0, 0.45)` 写成 `#000000` 加透明度 `0.45`。
- 认不出的写法（`lab()`、`lch()`、`color(display-p3 …)` 等）与 `none`、`url(#渐变)` 原样保留。

### 去掉与保留的内容

- **去掉的属性**：`class`、`style`、`data-*`、事件属性（`on*`）、`aria-*`、`role`、`tabindex`，克隆不再依赖页面的样式表与脚本。
- **保留的属性**：其余属性原样抄，几何（`d`、`x`、`viewBox`、`transform`）与引用（`href`）都在；`id` 留着，渐变、裁剪与遮罩靠它引用。
- **去掉的元素**：计算出 `display: none` 的元素与 `include` 返回 `false` 的元素连同子树不进克隆；注释不抄，文字节点照抄。
- **`foreignObject`**：不支持。带它的 SVG 画进画布后导不出 PNG，遇到时抛 `TypeError`，把其中的内容画成 SVG 元素再导出。
- **命名空间**：克隆的元素都用 `createElementNS` 建在 SVG 命名空间里，`xmlns` 由序列化时写出，根上不手写。

只处理 SVG 子树。HTML 画的部分（如节点的方框与文字）要由宿主读它的计算样式，自己画成 SVG 元素，再与克隆拼在一起。

## 序列化

`serializeSvg(svg)` 用 `XMLSerializer` 把 SVG 写成能单独存成 `.svg` 文件的文本，`xmlns` 由序列化器按命名空间写出一份。

- 只收 SVG 命名空间里的元素，别的（如 HTML 元素，或用 `createElement` 建的 `svg`）抛 `TypeError`。
- 自己拼 SVG 时用 `createElementNS` 在 SVG 命名空间里建元素，不要手写 `xmlns` 属性：有的序列化器会因此写出两份，得到的文本不是合法的 XML。
- 它不做克隆与样式内联：直接序列化页面上的 SVG，得到的仍是依赖样式表的那一份。导出前先过 `standaloneSvg`。

## 栅格化成 PNG

`rasterizeSvg(svg, options?)` 把 SVG 元素或文本画成 PNG，返回 `Promise<Blob>`（类型 `image/png`）。传元素时先经 `serializeSvg` 写成文本；传文本时按 `image/svg+xml` 解析。

| 选项 | 说明 | 缺省 |
| --- | --- | --- |
| `width` / `height` | 输出图在 SVG 坐标里的宽高 | 取根的 `viewBox` 宽高，没有 `viewBox` 再取根的 `width` / `height` 属性 |
| `scale` | 倍率：PNG 的像素宽高是宽高乘它，向下取整，至少 1 像素 | `1` |
| `background` | 先铺满的底色，任何 CSS 颜色 | 不铺，透明 |
| `oversize` | 宽高乘倍率超过浏览器画布上限时怎么办：`error` 以 `RangeError` 拒绝；`shrink` 把倍率降到正好放得下，图按比例缩小 | `error` |

画布上限是单边 32767 像素、总数 268435456 像素。`shrink` 取的倍率是 `min(scale, 32767 / 宽, 32767 / 高, √(268435456 / (宽 × 高)))`：

| 宽 × 高 | 给的倍率 | 实际倍率 | PNG 像素 |
| --- | --- | --- | --- |
| 1200 × 800 | 3 | 3 | 3600 × 2400 |
| 20000 × 10000 | 2 | 约 1.1585 | 23170 × 11585 |
| 3000 × 3000 | 8 | 约 5.4613 | 16384 × 16384 |

- **字体**：SVG 当作图片画，不加载外部资源与网页字体。文字按 `font-family` 用本机的系统字体画，页面上用网页字体的文字在 PNG 里会换成系统字体；`<image>` 引用的外部图片也画不出来。
- **宽高**：根的 `width` / `height` 按数字读，写成百分比时 `100%` 会被当成 100。根上没有 `viewBox` 时显式传 `width` / `height`。
- **底色**：`background` 交给画布的 `fillStyle`。画布不认的颜色会被忽略，铺出来的是 `fillStyle` 的初始值黑色，所以只传确定合法的颜色。

出错时：

| 情况 | 拒绝的错误 |
| --- | --- |
| 宽高算不出（`NaN`）、宽高或倍率不是正数 | `RangeError` |
| 超过画布上限且 `oversize` 不是 `shrink` | `RangeError`，消息里带算出的像素宽高 |
| 带 `foreignObject` | `TypeError` |
| 图载不进来（`image.decode()` 失败）、拿不到 2d 画布、画布导不出 | 对应的错误，不返回空白图 |

## 下载与复用

这个入口只产出 `Blob`，存成文件由宿主做。浏览器里常用的写法：

```ts
import { rasterizeSvg, serializeSvg, standaloneSvg } from "@xihan-ui/core/svg-export";

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

export async function exportChart(svg: SVGSVGElement, name: string, format: "svg" | "png"): Promise<void> {
  const copy = standaloneSvg(svg);
  if (format === "svg")
    download(new Blob([serializeSvg(copy)], { type: "image/svg+xml" }), `${name}.svg`);
  else
    download(await rasterizeSvg(copy, { scale: window.devicePixelRatio, background: "#ffffff", oversize: "shrink" }), `${name}.png`);
}
```

- 同时要两种格式时，同一份克隆既写 SVG 又画 PNG，不必克隆两次。
- 在组件里用时，三端写法相同：拿到组件渲染出的 `<svg>` 元素（Vue 的模板引用、React 的 `ref`、Web Components 的 `querySelector`），交给 `standaloneSvg`。

## 大型项目建议

- **导出放在用户操作之后。** 克隆要对每个元素调一次 `getComputedStyle`，元素多时会占住主线程一段时间。在点击「导出」后执行，期间给按钮加载态；不要在每次渲染后预先导出。
- **大图用 `shrink`。** 画布上限与内存都有限，宽高不可控的图（长流程、长时间轴）一律传 `oversize: "shrink"`；需要保证分辨率时改为拆成几张导出。
- **字体要一致时导出 SVG，或者改用系统字体。** PNG 里的文字只能用本机字体，要求导出图与屏幕完全一致时，图里的文字改用各平台都有的字体族，或者导出 SVG 交给有同样字体的环境查看。
- **不导出的东西用 `include` 排除，而不是在页面上临时隐藏。** 命中区、选中态、拖拽手柄这类元素给一个可判断的标记（如自己的 `data-*`），导出时按标记排除，不必改动页面状态。
- **SVG 文本不要再交给 `innerHTML`。** 导出的 SVG 是给文件与图片用的；要在页面上回显，直接把克隆的元素插回文档。

更多大型项目的组织方式见[大型项目](/practice/large-project)。

## 扩展与二次开发

### 与 HTML 部分拼在一起

流程图、看板这类界面常是「连线用 SVG 画，节点用 HTML 画」。`standaloneSvg` 只处理 SVG 子树，HTML 部分要自己读计算样式画成 SVG 元素，再拼进克隆。拼进来的元素不会再经过颜色换算，颜色用 `@xihan-ui/core/color` 自己换成 sRGB：

```ts
import { colorParse, colorRgbaToHex } from "@xihan-ui/core/color";
import { standaloneSvg } from "@xihan-ui/core/svg-export";

const SVG_NS = "http://www.w3.org/2000/svg";

function paint(element: SVGElement, name: "fill" | "stroke", color: string): void {
  const rgba = colorParse(color);
  element.setAttribute(name, rgba === null ? color : colorRgbaToHex(rgba));
  if (rgba !== null && rgba.a < 1)
    element.setAttribute(`${name}-opacity`, String(Math.round(rgba.a * 1000) / 1000));
}

function boxToSvg(box: HTMLElement, origin: DOMRect): SVGGElement {
  const style = getComputedStyle(box);
  const rect = box.getBoundingClientRect();
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("transform", `translate(${rect.left - origin.left} ${rect.top - origin.top})`);

  const frame = document.createElementNS(SVG_NS, "rect");
  frame.setAttribute("width", String(rect.width));
  frame.setAttribute("height", String(rect.height));
  frame.setAttribute("rx", String(Number.parseFloat(style.borderTopLeftRadius) || 0));
  paint(frame, "fill", style.backgroundColor);
  paint(frame, "stroke", style.borderTopColor);

  const label = document.createElementNS(SVG_NS, "text");
  label.setAttribute("x", String(rect.width / 2));
  label.setAttribute("y", String(rect.height / 2));
  label.setAttribute("text-anchor", "middle");
  label.setAttribute("dominant-baseline", "central");
  label.setAttribute("font-family", style.fontFamily);
  label.setAttribute("font-size", style.fontSize);
  paint(label, "fill", style.color);
  label.textContent = box.textContent ?? "";

  group.append(frame, label);
  return group;
}

export function exportBoard(edges: SVGSVGElement, boxes: readonly HTMLElement[]): SVGSVGElement {
  const copy = standaloneSvg(edges);
  const origin = edges.getBoundingClientRect();
  copy.append(...boxes.map(box => boxToSvg(box, origin)));
  return copy;
}
```

- 坐标以 SVG 层的左上角为原点；SVG 层自己有 `viewBox` 缩放时，还要把屏幕尺寸除以缩放倍率换回 SVG 坐标。
- 用 `createElementNS` 建元素，拼好后照常交给 `serializeSvg` 与 `rasterizeSvg`。
- 这只是最小骨架：图标、多行文字、内边距都要按自己的界面补。

### 自己的出口

`serializeSvg` 得到的是普通文本，可以接着做别的事：上传到服务端存档、塞进剪贴板、嵌入导出的文档。`rasterizeSvg` 也接受文本，服务端或别处生成的独立 SVG 文本可以直接拿来栅格化。

## 常见问题

::: details 导出的 SVG 打开后颜色全黑或没有颜色？
多半是直接序列化了页面上的 SVG。先过 `standaloneSvg`，它把计算样式写成属性；`source` 必须还在文档里，不在文档里的元素读不到计算样式。
:::

::: details PNG 里的字体和屏幕上不一样？
SVG 当作图片画时不加载网页字体，文字按 `font-family` 用本机系统字体画。需要完全一致时导出 SVG，或图里改用系统字体。
:::

::: details 报 `RangeError`，说画布超过浏览器上限？
宽高乘倍率超过了单边 32767 或总数 268435456 像素。调小 `scale`，或传 `oversize: "shrink"` 让倍率自动降到放得下。
:::

::: details 报 `RangeError`，说需要正的宽高？
根上既没有 `viewBox`，也没有数字形式的 `width` / `height`。给根加 `viewBox`，或者给 `rasterizeSvg` 传 `width` / `height`。
:::

::: details 图里有 `foreignObject`，为什么不让导出？
带 `foreignObject` 的 SVG 画进画布后导不出 PNG，`standaloneSvg` 与 `rasterizeSvg` 遇到它都抛 `TypeError`。把其中的 HTML 内容画成 SVG 元素，见[与 HTML 部分拼在一起](#与-html-部分拼在一起)。
:::

## 延伸阅读

- [SVG](https://developer.mozilla.org/zh-CN/docs/Web/SVG)：MDN 上的 SVG 教程与元素、属性参考。
- [getComputedStyle()](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/getComputedStyle)：克隆时读取的计算样式。
- [XMLSerializer](https://developer.mozilla.org/zh-CN/docs/Web/API/XMLSerializer)、[HTMLCanvasElement.toBlob()](https://developer.mozilla.org/zh-CN/docs/Web/API/HTMLCanvasElement/toBlob)：序列化与导出 PNG 用到的浏览器接口。
- [sRGB](https://zh.wikipedia.org/wiki/SRGB%E8%89%B2%E5%BD%A9%E7%A9%BA%E9%97%B4)：导出颜色统一换成的色彩空间。
- [富文本模型](./rich-text)、[表格导出](./xlsx)。
